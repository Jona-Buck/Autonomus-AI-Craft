import test from "node:test";
import assert from "node:assert/strict";
import { SpatialAudioEngine } from "../spatial-audio/core/audio-engine.js";

class FakeParam {
  constructor(value = 0) { this.value = value; this.events = []; }
  setValueAtTime(value, time) { this.value = value; this.events.push({ value, time }); }
}
class FakeNode {
  constructor() { this.connections = []; this.disconnected = false; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.disconnected = true; this.connections = []; }
}
class FakePanner extends FakeNode {
  constructor() {
    super();
    this.positionX = new FakeParam(); this.positionY = new FakeParam(); this.positionZ = new FakeParam();
    this.panningModel = "equalpower";
  }
}
class FakeGain extends FakeNode { constructor() { super(); this.gain = new FakeParam(1); } }
class FakeAnalyser extends FakeNode {
  constructor() { super(); this.fftSize = 2048; }
  getFloatTimeDomainData(target) { target.fill(0); }
}
class FakeSource extends FakeNode {
  start(...args) { this.startArgs = args; }
  stop() { this.stopped = true; this.onended?.(); }
}
class FakeContext {
  constructor(state = "suspended") {
    this.state = state; this.currentTime = 3; this.destination = new FakeNode();
    this.listener = {
      positionX: new FakeParam(), positionY: new FakeParam(), positionZ: new FakeParam(),
      forwardX: new FakeParam(), forwardY: new FakeParam(), forwardZ: new FakeParam(),
      upX: new FakeParam(), upY: new FakeParam(), upZ: new FakeParam()
    };
    this.sources = []; this.panners = []; this.gains = []; this.resumeCount = 0; this.closeCount = 0;
  }
  createGain() { const node = new FakeGain(); this.gains.push(node); return node; }
  createAnalyser() { this.analyser = new FakeAnalyser(); return this.analyser; }
  createPanner() { const node = new FakePanner(); this.panners.push(node); return node; }
  createBufferSource() { const node = new FakeSource(); this.sources.push(node); return node; }
  async resume() { this.resumeCount += 1; this.state = "running"; }
  async close() { this.closeCount += 1; this.state = "closed"; }
  async decodeAudioData(bytes) {
    if (!bytes.byteLength) throw new Error("empty");
    return { duration: 4, sampleRate: 48000, numberOfChannels: 2 };
  }
}
const track = (id = "a") => ({ id, name: id, position: { x: 0.5, y: -0.25, z: 0 }, gain: 0.8 });
const buffer = { duration: 4 };

test("creates the context lazily and resumes it only on playback", async () => {
  const context = new FakeContext();
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  assert.equal(engine.context, null);
  engine.addTrack(track(), buffer);
  assert.equal(context.resumeCount, 0);
  await engine.startTrack("a");
  assert.equal(context.resumeCount, 1);
  assert.equal(context.sources[0].startArgs[0], 3);
});

test("rejects invalid files before allocating an audio context", async () => {
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => { factoryCalls += 1; return new FakeContext("running"); }
  });

  await assert.rejects(() => engine.decodeFile(null), /arrayBuffer/);
  await assert.rejects(() => engine.decodeFile({ size: 0, arrayBuffer: async () => new ArrayBuffer(0) }), /between 1 byte/);
  await assert.rejects(() => engine.decodeFile({ size: 1, arrayBuffer: async () => new ArrayBuffer(0) }), /empty/);
  assert.equal(factoryCalls, 0);
  assert.equal(engine.context, null);
});

test("decodes a local file through the browser context and rejects empty/oversized files", async () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  const decoded = await engine.decodeFile({ size: 4, arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer });
  assert.equal(decoded.duration, 4);
  await assert.rejects(() => engine.decodeFile({ size: 0, arrayBuffer: async () => new ArrayBuffer(0) }), /between 1 byte/);
  await assert.rejects(() => engine.decodeFile({ size: 4, arrayBuffer: async () => new ArrayBuffer(0) }), /empty/);
});

test("creates a per-track panner and gain graph and maps normalized position", () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context, radius: 8 });
  engine.addTrack(track(), buffer);
  assert.equal(context.panners[0].panningModel, "HRTF");
  assert.equal(context.panners[0].positionX.value, 4);
  assert.equal(context.panners[0].positionY.value, -2);
  assert.equal(context.panners[0].connections[0], context.gains[1]);
  assert.equal(context.gains[1].connections[0], context.gains[0]);
  assert.equal(context.gains[0].connections[0], context.analyser);
  assert.equal(context.analyser.connections[0], context.destination);
  assert.equal(engine.getMasterAnalyser(), context.analyser);
});

test("updates position, gain, mute and panning model safely", () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  engine.setTrackPosition("a", { x: -1, y: 1, z: 0.5 });
  assert.equal(context.panners[0].positionX.value, -10);
  engine.setTrackGain("a", 1.2);
  assert.equal(context.gains[1].gain.value, 1.2);
  engine.setTrackMuted("a", true);
  assert.equal(context.gains[1].gain.value, 0);
  engine.setTrackMuted("a", false);
  assert.equal(context.gains[1].gain.value, 1.2);
  engine.setPanningModel("equalpower");
  assert.equal(context.panners[0].panningModel, "equalpower");
  assert.throws(() => engine.setTrackGain("a", 3), /between 0 and 2/);
});

test("configures listener position and orientation", () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context, radius: 5 });
  engine.setListener({ position: { x: 0.2, y: 0, z: -0.4 } });
  assert.equal(context.listener.positionX.value, 1);
  assert.equal(context.listener.positionZ.value, -2);
  assert.equal(context.listener.forwardZ.value, -1);
  assert.throws(() => engine.setListener({ forward: { x: 0, y: 0, z: 0 } }), /non-zero/);
});

test("master analyser observes the output without bypassing the destination", () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  const analyser = engine.getMasterAnalyser();
  assert.equal(analyser.fftSize, 1024);
  assert.equal(context.gains[0].connections[0], analyser);
  assert.equal(analyser.connections[0], context.destination);
  engine.dispose();
  assert.equal(analyser.disconnected, true);
});

test("restarting a track stops and disconnects the previous one", async () => {
  const context = new FakeContext();
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  await engine.startTrack("a");
  const first = context.sources[0];
  await engine.startTrack("a", { offset: 1 });
  assert.equal(first.stopped, true);
  assert.equal(first.disconnected, true);
  assert.deepEqual(context.sources[1].startArgs, [3, 1]);
});

test("stop, remove and dispose are idempotent and clean up nodes", async () => {
  const context = new FakeContext();
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  await engine.startTrack("a");
  assert.equal(engine.stopTrack("a"), true);
  assert.equal(engine.stopTrack("a"), false);
  await engine.startTrack("a");
  const panner = context.panners[0];
  assert.equal(engine.removeTrack("a"), true);
  assert.equal(engine.removeTrack("a"), false);
  assert.equal(panner.disconnected, true);
  await engine.dispose();
  await engine.dispose();
  assert.equal(context.closeCount, 1);
  assert.throws(() => engine.addTrack(track("b"), buffer), /disposed/);
});

test("rejects invalid track configuration before allocating an audio context or track nodes", () => {
  const context = new FakeContext("running");
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => { factoryCalls += 1; return context; }
  });

  assert.throws(
    () => engine.addTrack({ ...track("bad-gain"), gain: 4 }, buffer),
    /track gain must be between 0 and 2/
  );
  assert.throws(
    () => engine.addTrack({ ...track("bad-position"), position: { x: 2, y: 0, z: 0 } }, buffer),
    /between -1 and 1/
  );

  assert.equal(factoryCalls, 0);
  assert.equal(context.panners.length, 0);
  assert.equal(context.gains.length, 0);
  assert.equal(engine.getTrackCount(), 0);
});

test("rejects duplicate tracks, invalid offsets and unknown identifiers", async () => {
  const context = new FakeContext();
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  assert.throws(() => engine.addTrack({ ...track("bad"), gain: 4 }, buffer), /track gain must be between 0 and 2/);
  assert.throws(() => engine.addTrack(track(), buffer), /already exists/);
  await assert.rejects(() => engine.startTrack("missing"), /unknown track/);
  await assert.rejects(() => engine.startTrack("a", { offset: 4 }), /within the audio buffer/);
  assert.throws(() => engine.setTrackPosition("a", { x: 2, y: 0, z: 0 }), /between -1 and 1/);
});

test("surfaces audio decode errors with a user-facing message", async () => {
  const context = new FakeContext("running");
  context.decodeAudioData = async () => { throw new Error("codec failure"); };
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  await assert.rejects(() => engine.decodeFile({
    size: 1, arrayBuffer: async () => new Uint8Array([1]).buffer
  }), /Could not decode this audio file/);
});


test("invalid clip requests are rejected before resuming or allocating sources", async () => {
  const context = new FakeContext("suspended");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);

  await assert.rejects(() => engine.startClip("a", "", { offset: 0, duration: 1 }), /clipId/);
  await assert.rejects(() => engine.startClip("a", "bad-offset", { offset: -1, duration: 1 }), /offset/);
  await assert.rejects(() => engine.startClip("a", "bad-duration", { offset: 0, duration: 0 }), /duration/);
  await assert.rejects(() => engine.startClip("a", "bad-gain", { offset: 0, duration: 1, gain: 3 }), /gain/);
  await assert.rejects(() => engine.startClip("a", "past", { when: -1, offset: 0, duration: 1 }), /past/);

  assert.equal(context.resumeCount, 0);
  assert.equal(context.sources.length, 0);
  assert.equal(engine.context, context);
});

test("invalid track offsets are rejected before resuming or allocating a source", async () => {
  const context = new FakeContext("suspended");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);

  await assert.rejects(() => engine.startTrack("a", { offset: 4 }), /within the audio buffer/);

  assert.equal(context.resumeCount, 0);
  assert.equal(context.sources.length, 0);
});

test("a past track start does not stop or replace currently playing audio", async () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  await engine.startTrack("a");
  const current = context.sources[0];
  context.currentTime = 4;

  await assert.rejects(() => engine.startTrack("a", { when: 3 }), /past/);

  assert.equal(current.stopped, undefined);
  assert.equal(current.disconnected, false);
  assert.equal(context.sources.length, 1);
});

test("a failed replacement start preserves the currently playing source", async () => {
  const context = new FakeContext("running");
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(track(), buffer);
  await engine.startTrack("a");
  const current = context.sources[0];
  const originalCreate = context.createBufferSource.bind(context);
  context.createBufferSource = () => {
    const source = originalCreate();
    source.start = () => { throw new Error("scheduled start failed"); };
    return source;
  };

  await assert.rejects(() => engine.startTrack("a", { offset: 1 }), /scheduled start failed/);

  assert.equal(current.stopped, undefined);
  assert.equal(current.disconnected, false);
  assert.equal(context.sources[1].disconnected, true);
});
