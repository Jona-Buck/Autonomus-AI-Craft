import { sceneToAudioPosition, validatePosition } from "./coordinates.js";

const PAN_MODELS = new Set(["HRTF", "equalpower"]);
const MAX_FILE_BYTES = 128 * 1024 * 1024;

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
}

function setParam(param, value, time = 0) {
  if (!param) return;
  if (typeof param.setValueAtTime === "function") param.setValueAtTime(value, time);
  else param.value = value;
}

function setVector(target, prefix, vector, time) {
  for (const axis of ["x", "y", "z"]) {
    setParam(target[`${prefix}${axis.toUpperCase()}`], vector[axis], time);
  }
}

/**
 * Browser-native multi-source spatial audio engine.
 * AudioContext creation and resume happen only when a public operation is
 * called from an explicit user action (import/play). No file leaves the browser.
 */
export class SpatialAudioEngine {
  constructor({ audioContextFactory, radius = 10, panningModel = "HRTF" } = {}) {
    if (!Number.isFinite(radius) || radius <= 0 || radius > 1000) {
      throw new RangeError("radius must be greater than 0 and at most 1000");
    }
    if (!PAN_MODELS.has(panningModel)) throw new RangeError("unsupported panning model");
    this.audioContextFactory = audioContextFactory ?? (() => {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) throw new Error("Web Audio API is not available in this browser");
      return new Context();
    });
    this.radius = radius;
    this.panningModel = panningModel;
    this.context = null;
    this.masterGain = null;
    this.masterAnalyser = null;
    this.tracks = new Map();
    this.disposed = false;
  }

  _assertActive() {
    if (this.disposed) throw new Error("audio engine has been disposed");
  }

  _closeUncommittedContext(context) {
    try {
      const closing = context?.close?.();
      closing?.catch?.(() => {});
    } catch {}
  }

  _ensureContext() {
    this._assertActive();
    if (!this.context) {
      const context = this.audioContextFactory();
      if (!context || typeof context.createGain !== "function") {
        this._closeUncommittedContext(context);
        throw new Error("audioContextFactory did not return a valid AudioContext");
      }
      if (context.state === "closed") {
        throw new Error("AudioContext is closed");
      }

      let masterGain = null;
      let masterAnalyser = null;
      try {
        masterGain = context.createGain();
        masterGain.gain.value = 1;

        if (typeof context.createAnalyser === "function") {
          try {
            masterAnalyser = context.createAnalyser();
            masterAnalyser.fftSize = 1024;
            masterGain.connect(masterAnalyser);
            masterAnalyser.connect(context.destination);
          } catch {
            // Metering is optional. If analyser setup is unsupported, keep audio
            // usable by reconnecting the master gain directly to the destination.
            try { masterAnalyser?.disconnect(); } catch {}
            try { masterGain.disconnect(); } catch {}
            masterAnalyser = null;
            masterGain.connect(context.destination);
          }
        } else {
          masterGain.connect(context.destination);
        }
      } catch (error) {
        try { masterAnalyser?.disconnect(); } catch {}
        try { masterGain?.disconnect(); } catch {}
        this._closeUncommittedContext(context);
        throw error;
      }

      // Publish the context only after the complete output graph is ready.
      // A failed initialization can therefore be retried with a fresh context.
      this.context = context;
      this.masterGain = masterGain;
      this.masterAnalyser = masterAnalyser;
    }
    if (this.context.state === "closed") throw new Error("AudioContext is closed");
    return this.context;
  }

  async _activate() {
    const context = this._ensureContext();
    if (context.state === "suspended" && typeof context.resume === "function") {
      await context.resume();
    }
    if (context.state === "closed") throw new Error("AudioContext is closed");
    return context;
  }

  async decodeFile(file) {
    this._assertActive();
    if (!file || typeof file.arrayBuffer !== "function") {
      throw new TypeError("file must provide arrayBuffer()");
    }
    if (Number.isFinite(file.size) && (file.size <= 0 || file.size > MAX_FILE_BYTES)) {
      throw new RangeError("audio file must be between 1 byte and 128 MiB");
    }
    const bytes = await file.arrayBuffer();
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength === 0 || bytes.byteLength > MAX_FILE_BYTES) {
      throw new RangeError("audio file data is empty or exceeds 128 MiB");
    }
    const context = this._ensureContext();
    try {
      return await context.decodeAudioData(bytes.slice(0));
    } catch (error) {
      throw new Error("Could not decode this audio file. Try a supported audio format.", { cause: error });
    }
  }

  addTrack(track, audioBuffer) {
    this._assertActive();
    if (!track || typeof track.id !== "string" || !track.id.trim()) {
      throw new TypeError("track must have a non-empty id");
    }
    if (!audioBuffer || !Number.isFinite(audioBuffer.duration) || audioBuffer.duration <= 0) {
      throw new TypeError("audioBuffer must be a decoded AudioBuffer");
    }
    if (this.tracks.has(track.id)) throw new Error(`track already exists: ${track.id}`);

    const trackGain = track.gain ?? 1;
    if (!Number.isFinite(trackGain) || trackGain < 0 || trackGain > 2) {
      throw new RangeError("track gain must be between 0 and 2");
    }
    const normalized = validatePosition(track.position ?? { x: 0, y: 0, z: 0 });
    const context = this._ensureContext();

    let panner = null;
    let gainNode = null;
    try {
      panner = context.createPanner();
      panner.panningModel = this.panningModel;
      panner.distanceModel = "inverse";
      panner.refDistance = 1;
      panner.maxDistance = this.radius * 4;
      panner.rolloffFactor = 1;
      gainNode = context.createGain();
      panner.connect(gainNode);
      gainNode.connect(this.masterGain);
      const position = sceneToAudioPosition(normalized, this.radius);
      setVector(panner, "position", position, context.currentTime);
      gainNode.gain.value = track.muted ? 0 : trackGain;
      this.tracks.set(track.id, {
        id: track.id,
        buffer: audioBuffer,
        panner,
        gainNode,
        source: null,
        clipSources: new Map(),
        track: { ...track, position: normalized }
      });
    } catch (error) {
      try { gainNode?.disconnect(); } catch {}
      try { panner?.disconnect(); } catch {}
      throw error;
    }
    return track.id;
  }

  async preparePlayback() {
    const context = await this._activate();
    return context.currentTime;
  }

  get currentTime() {
    return this.context?.currentTime ?? 0;
  }

  getMasterAnalyser() {
    return this.masterAnalyser;
  }

  async startClip(trackId, clipId, { when, offset = 0, duration, gain = 1 } = {}) {
    // Validate before creating or resuming expensive audio resources.
    const entry = this._getTrack(trackId);
    if (typeof clipId !== "string" || !clipId.trim()) throw new TypeError("clipId must be a non-empty string");
    if (entry.clipSources.has(clipId)) throw new Error(`clip already playing: ${clipId}`);
    finite(offset, "offset");
    finite(duration, "duration");
    finite(gain, "gain");
    if (offset < 0 || offset >= entry.buffer.duration) throw new RangeError("offset must be within the audio buffer duration");
    if (duration <= 0 || offset + duration > entry.buffer.duration + 1e-7) {
      throw new RangeError("clip duration must fit within the remaining audio buffer");
    }
    if (gain < 0 || gain > 2) throw new RangeError("clip gain must be between 0 and 2");
    if (when !== undefined) {
      finite(when, "when");
      if (when < 0 || (this.context && when < this.context.currentTime)) {
        throw new RangeError("when cannot be in the past");
      }
    }

    const context = await this._activate();
    this._assertActive();
    if (this.tracks.get(trackId) !== entry) throw new RangeError(`unknown track: ${trackId}`);
    const startAt = when === undefined ? context.currentTime : when;
    if (startAt < context.currentTime) throw new RangeError("when cannot be in the past");

    // Node creation and every connection are one allocation transaction.
    // A browser can throw from create/connect (for example during teardown or
    // resource exhaustion); no partially connected node may escape that path.
    let source = null;
    let clipGain = null;
    let instance = null;
    try {
      source = context.createBufferSource();
      clipGain = context.createGain();
      source.buffer = entry.buffer;
      clipGain.gain.value = gain;
      source.connect(clipGain);
      clipGain.connect(entry.panner);
      instance = { source, gainNode: clipGain };
      entry.clipSources.set(clipId, instance);
      source.onended = () => {
        if (entry.clipSources.get(clipId) === instance) entry.clipSources.delete(clipId);
        try { source.disconnect(); } catch {}
        try { clipGain.disconnect(); } catch {}
      };
      source.start(startAt, offset, duration);
    } catch (error) {
      if (instance && entry.clipSources.get(clipId) === instance) entry.clipSources.delete(clipId);
      if (source) source.onended = null;
      try { source?.disconnect(); } catch {}
      try { clipGain?.disconnect(); } catch {}
      throw error;
    }
    return { clipId, startAt, offset, duration };
  }

  stopClip(trackId, clipId) {
    const entry = this._getTrack(trackId);
    const instance = entry.clipSources.get(clipId);
    if (!instance) return false;
    entry.clipSources.delete(clipId);
    instance.source.onended = null;
    try { instance.source.stop(); } catch {}
    try { instance.source.disconnect(); } catch {}
    try { instance.gainNode.disconnect(); } catch {}
    return true;
  }

  async startTrack(id, { when, offset = 0 } = {}) {
    const entry = this._getTrack(id);
    finite(offset, "offset");
    if (offset < 0 || offset >= entry.buffer.duration) {
      throw new RangeError("offset must be within the audio buffer duration");
    }
    if (when !== undefined) {
      finite(when, "when");
      if (when < 0 || (this.context && when < this.context.currentTime)) {
        throw new RangeError("when cannot be in the past");
      }
    }

    const context = await this._activate();
    this._assertActive();
    if (this.tracks.get(id) !== entry) throw new RangeError(`unknown track: ${id}`);
    const startAt = when === undefined ? context.currentTime : when;
    if (startAt < context.currentTime) throw new RangeError("when cannot be in the past");

    // Build and schedule the replacement transactionally. A failure at
    // allocation, connection, or start must leave the current source untouched.
    let source = null;
    try {
      source = context.createBufferSource();
      source.buffer = entry.buffer;
      source.connect(entry.panner);
      source.onended = () => {
        if (entry.source === source) {
          entry.source = null;
          try { source.disconnect(); } catch {}
        }
      };
      source.start(startAt, offset);
    } catch (error) {
      if (source) source.onended = null;
      try { source?.disconnect(); } catch {}
      throw error;
    }

    const previous = entry.source;
    entry.source = source;
    if (previous) {
      previous.onended = null;
      try { previous.stop(); } catch {}
      try { previous.disconnect(); } catch {}
    }
    return { startAt, offset };
  }

  stopTrack(id) {
    const entry = this._getTrack(id);
    let stopped = false;
    const source = entry.source;
    if (source) {
      entry.source = null;
      source.onended = null;
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
      stopped = true;
    }
    for (const clipId of [...entry.clipSources.keys()]) {
      if (this.stopClip(id, clipId)) stopped = true;
    }
    return stopped;
  }

  stopAll() {
    let stopped = 0;
    for (const id of this.tracks.keys()) if (this.stopTrack(id)) stopped += 1;
    return stopped;
  }

  setTrackPosition(id, position, atTime) {
    const entry = this._getTrack(id);
    const context = this._ensureContext();
    const normalized = validatePosition(position);
    const world = sceneToAudioPosition(normalized, this.radius);
    const time = atTime ?? context.currentTime;
    finite(time, "atTime");
    if (time < 0) throw new RangeError("atTime cannot be negative");
    setVector(entry.panner, "position", world, time);
    entry.track.position = normalized;
    return normalized;
  }

  setTrackGain(id, gain) {
    const entry = this._getTrack(id);
    if (!Number.isFinite(gain) || gain < 0 || gain > 2) {
      throw new RangeError("gain must be between 0 and 2");
    }
    entry.track.gain = gain;
    setParam(entry.gainNode.gain, entry.track.muted ? 0 : gain, this.context.currentTime);
    return gain;
  }

  setTrackMuted(id, muted) {
    const entry = this._getTrack(id);
    entry.track.muted = Boolean(muted);
    setParam(entry.gainNode.gain, entry.track.muted ? 0 : (entry.track.gain ?? 1), this.context.currentTime);
    return entry.track.muted;
  }

  setPanningModel(model) {
    if (!PAN_MODELS.has(model)) throw new RangeError("panning model must be HRTF or equalpower");
    this.panningModel = model;
    for (const entry of this.tracks.values()) entry.panner.panningModel = model;
    return model;
  }

  setListener({ position = { x: 0, y: 0, z: 0 }, forward = { x: 0, y: 0, z: -1 }, up = { x: 0, y: 1, z: 0 } } = {}) {
    // Reject invalid listener state before creating an AudioContext or graph.
    const normalizedPosition = validatePosition(position, "listener.position");
    for (const [name, vector] of [["forward", forward], ["up", up]]) {
      if (!vector || !["x", "y", "z"].every(axis => Number.isFinite(vector[axis])) ||
          Math.hypot(vector.x, vector.y, vector.z) === 0) {
        throw new TypeError(`listener.${name} must be a finite non-zero vector`);
      }
    }
    // The Web Audio listener orientation requires independent forward/up axes.
    // Normalize before the cross product to keep the check stable for very
    // large or very small finite input vectors.
    const forwardLength = Math.hypot(forward.x, forward.y, forward.z);
    const upLength = Math.hypot(up.x, up.y, up.z);
    const fx = forward.x / forwardLength;
    const fy = forward.y / forwardLength;
    const fz = forward.z / forwardLength;
    const ux = up.x / upLength;
    const uy = up.y / upLength;
    const uz = up.z / upLength;
    const independence = Math.hypot(fy * uz - fz * uy, fz * ux - fx * uz, fx * uy - fy * ux);
    if (independence <= 1e-8) {
      throw new TypeError("listener.forward and listener.up must be linearly independent");
    }
    const pos = sceneToAudioPosition(normalizedPosition, this.radius);
    const context = this._ensureContext();
    const listener = context.listener;
    const time = context.currentTime;
    if (listener.positionX) {
      setVector(listener, "position", pos, time);
      setVector(listener, "forward", forward, time);
      setVector(listener, "up", up, time);
    } else {
      listener.setPosition?.(pos.x, pos.y, pos.z);
      listener.setOrientation?.(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
    return { position: pos, forward: { ...forward }, up: { ...up } };
  }

  removeTrack(id) {
    const entry = this.tracks.get(id);
    if (!entry) return false;
    this.stopTrack(id);
    try { entry.panner.disconnect(); } catch {}
    try { entry.gainNode.disconnect(); } catch {}
    this.tracks.delete(id);
    return true;
  }

  getTrackCount() {
    return this.tracks.size;
  }

  _getTrack(id) {
    this._assertActive();
    const entry = this.tracks.get(id);
    if (!entry) throw new RangeError(`unknown track: ${id}`);
    return entry;
  }

  async dispose() {
    if (this.disposed) return;
    this.stopAll();
    for (const entry of this.tracks.values()) {
      try { entry.panner.disconnect(); } catch {}
      try { entry.gainNode.disconnect(); } catch {}
    }
    this.tracks.clear();
    try { this.masterAnalyser?.disconnect(); } catch {}
    try { this.masterGain?.disconnect(); } catch {}
    const context = this.context;
    this.disposed = true;
    if (context && context.state !== "closed" && typeof context.close === "function") {
      await context.close();
    }
  }
}

export { MAX_FILE_BYTES };
