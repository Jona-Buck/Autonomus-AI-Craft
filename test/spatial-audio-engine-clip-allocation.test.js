import test from "node:test";
import assert from "node:assert/strict";
import { SpatialAudioEngine } from "../spatial-audio/core/audio-engine.js";

class FakeNode {
  constructor({ failConnect = false } = {}) {
    this.disconnected = false;
    this.connections = [];
    this.failConnect = failConnect;
  }
  connect(node) {
    if (this.failConnect) throw new Error("connection failed");
    this.connections.push(node);
    return node;
  }
  disconnect() {
    this.disconnected = true;
    this.connections = [];
  }
}

class FakeParam {
  constructor(value = 0) { this.value = value; }
  setValueAtTime(value) { this.value = value; }
}

class FakeGain extends FakeNode {
  constructor() {
    super();
    this.gain = new FakeParam(1);
  }
}

class FakePanner extends FakeNode {
  constructor() {
    super();
    this.positionX = new FakeParam();
    this.positionY = new FakeParam();
    this.positionZ = new FakeParam();
  }
}

class FakeSource extends FakeNode {
  constructor(options = {}) {
    super(options);
    this.onended = null;
    this.startCalls = [];
  }
  start(...args) { this.startCalls.push(args); }
  stop() {}
}

class FakeContext {
  constructor({ failClipGain = false, failSourceConnect = false } = {}) {
    this.state = "running";
    this.currentTime = 0;
    this.destination = new FakeNode();
    this.gains = [];
    this.sources = [];
    this.failClipGain = failClipGain;
    this.failSourceConnect = failSourceConnect;
    this.createGain = () => {
      if (this.failClipGain && this.gains.length === 2) {
        throw new Error("clip gain allocation failed");
      }
      const node = new FakeGain();
      this.gains.push(node);
      return node;
    };
    this.createPanner = () => new FakePanner();
    this.createBufferSource = () => {
      const source = new FakeSource({ failConnect: this.failSourceConnect });
      this.sources.push(source);
      return source;
    };
  }
}

function createEngine(context) {
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });
  engine.addTrack(
    { id: "track", gain: 1, position: { x: 0, y: 0, z: 0 } },
    { duration: 10 }
  );
  return engine;
}

test("clip gain allocation failure disconnects the already-created source", async () => {
  const context = new FakeContext({ failClipGain: true });
  const engine = createEngine(context);

  await assert.rejects(
    engine.startClip("track", "clip", { offset: 0, duration: 2 }),
    /clip gain allocation failed/
  );

  assert.equal(context.sources.length, 1);
  assert.equal(context.sources[0].disconnected, true);
  assert.equal(engine.tracks.get("track").clipSources.size, 0);
});

test("clip source connection failure disconnects both partially-created nodes", async () => {
  const context = new FakeContext({ failSourceConnect: true });
  const engine = createEngine(context);

  await assert.rejects(
    engine.startClip("track", "clip", { offset: 0, duration: 2 }),
    /connection failed/
  );

  assert.equal(context.sources.length, 1);
  assert.equal(context.sources[0].disconnected, true);
  assert.equal(context.gains.length, 3);
  assert.equal(context.gains[2].disconnected, true);
  assert.equal(engine.tracks.get("track").clipSources.size, 0);
});


test("legacy track source connection failure disconnects the replacement and preserves current playback", async () => {
  const context = new FakeContext();
  const engine = createEngine(context);
  await engine.startTrack("track", { offset: 0 });
  const entry = engine.tracks.get("track");
  const previous = entry.source;

  context.failSourceConnect = true;
  await assert.rejects(engine.startTrack("track", { offset: 1 }), /connection failed/);

  assert.equal(context.sources.length, 2);
  assert.equal(context.sources[1].disconnected, true);
  assert.equal(entry.source, previous);
  assert.equal(previous.disconnected, false);
});
