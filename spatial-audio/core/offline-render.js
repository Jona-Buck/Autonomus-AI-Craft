import { sceneToAudioPosition } from "./coordinates.js";
import { evaluateMotion } from "./motion.js";
import { validateArrangement } from "./arrangement.js";

export const OFFLINE_EXPORT_SAMPLE_RATE = 48000;
export const MAX_OFFLINE_EXPORT_SECONDS = 180;

/**
 * Render a validated arrangement into a stereo OfflineAudioContext.
 * HRTF is requested exactly as selected; unsupported offline HRTF is surfaced
 * as an error rather than silently changing the spatialization model.
 */
export async function renderSpatialArrangement({
  tracks, clips, duration, panningModel = "HRTF", radius = 8,
  sampleRate = OFFLINE_EXPORT_SAMPLE_RATE, OfflineContext = globalThis.OfflineAudioContext
} = {}) {
  if (typeof OfflineContext !== "function") throw new Error("OfflineAudioContext is not available in this browser.");
  if (!(tracks instanceof Map) || tracks.size === 0) throw new TypeError("At least one imported track is required.");
  const arrangement = validateArrangement({ trackIds: [...tracks.keys()], clips });
  const renderDuration = duration ?? arrangement.duration;
  if (!Number.isFinite(renderDuration) || renderDuration <= 0 || renderDuration > MAX_OFFLINE_EXPORT_SECONDS) {
    throw new RangeError(`Export duration must be between 0 and ${MAX_OFFLINE_EXPORT_SECONDS} seconds.`);
  }
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 96000) {
    throw new RangeError("sampleRate must be an integer between 8000 and 96000 Hz.");
  }
  const frameCount = Math.ceil(renderDuration * sampleRate);
  const context = new OfflineContext(2, frameCount, sampleRate);
  const trackNodes = new Map();
  for (const [id, track] of tracks) {
    const panner = context.createPanner();
    panner.panningModel = panningModel;
    panner.distanceModel = "inverse";
    panner.refDistance = 1;
    panner.maxDistance = radius * 4;
    panner.rolloffFactor = 1;
    const gain = context.createGain();
    gain.gain.value = track.muted ? 0 : (track.gain ?? 1);
    panner.connect(gain);
    gain.connect(context.destination);
    const base = track.motionBasePosition ?? track.position ?? { x: 0, y: 0, z: 0 };
    const motion = track.motion ?? { type: "stationary" };
    const initial = sceneToAudioPosition(evaluateMotion(motion, base, 0), radius);
    for (const axis of ["x", "y", "z"]) panner[`position${axis.toUpperCase()}`].setValueAtTime(initial[axis], 0);
    if (motion.type !== "stationary") {
      const step = 1 / 30;
      for (let time = step; time < renderDuration; time += step) {
        const position = sceneToAudioPosition(evaluateMotion(motion, base, time), radius);
        for (const axis of ["x", "y", "z"]) panner[`position${axis.toUpperCase()}`].linearRampToValueAtTime(position[axis], time);
      }
      const finalPosition = sceneToAudioPosition(evaluateMotion(motion, base, renderDuration), radius);
      for (const axis of ["x", "y", "z"]) panner[`position${axis.toUpperCase()}`].linearRampToValueAtTime(finalPosition[axis], renderDuration);
    }
    trackNodes.set(id, { panner, buffer: track.buffer });
  }
  for (const clip of arrangement.clips) {
    const track = tracks.get(clip.trackId);
    const nodes = trackNodes.get(clip.trackId);
    if (!track || !nodes) throw new Error(`Missing source for clip ${clip.id}.`);
    if (clip.timelineStart >= renderDuration) continue;
    const playDuration = Math.min(clip.duration, renderDuration - clip.timelineStart);
    if (playDuration <= 0) continue;
    const source = context.createBufferSource();
    const clipGain = context.createGain();
    source.buffer = track.buffer;
    clipGain.gain.value = clip.gain;
    source.connect(clipGain);
    clipGain.connect(nodes.panner);
    source.start(clip.timelineStart, clip.sourceIn, playDuration);
  }
  try {
    return await context.startRendering();
  } catch (error) {
    throw new Error(`Offline spatial rendering failed (${panningModel}): ${error.message}`, { cause: error });
  }
}
