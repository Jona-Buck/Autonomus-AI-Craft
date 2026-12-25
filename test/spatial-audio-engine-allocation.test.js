import test from "node:test";
import assert from "node:assert/strict";
import { SpatialAudioEngine } from "../spatial-audio/core/audio-engine.js";

class FakeParam {
  constructor(value = 0) { this.value = value; }
  setValueAtTime(value) { this.value = value; }
}
class FakeNode {
  constructor() { this.connections = []; this.disconnected = false; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.disconnected = true; this.connections = []; }
}
class FakePanner extends FakeNode {
  constructor() {
    super();
    this.positionX = new FakeParam();
    this.positionY = new FakeParam();
    this.positionZ = new FakeParam();
  }
}
class FakeGain extends FakeNode {
  constructor() { super(); this.gain = new FakeParam(1); }
}
class FakeAnalyser extends FakeNode {
  constructor() { super(); this.fftSize = 2048; }
}
class FakeContext {
  constructor() {
    this.state = "running";
    this.currentTime = 0;
    this.destination = new FakeNode();
    this.closeCount = 0;
    this.panners = [];
    this.gains = [];
    this.createGain = () => {
      const node = new FakeGain();
      this.gains.push(node);
      return node;
    };
    this.createPanner = () => {
      const node = new FakePanner();
      this.panners.push(node);
      return node;
    };
    this.createAnalyser = () => new FakeAnalyser();
    this.close = async () => { this.closeCount += 1; this.state = "closed"; };
  }
}
const track = (id = "test") => ({ id, gain: 1, position: { x: 0, y: 0, z: 0 } });
const buffer = { duration: 1 };

test("failed master graph initialization closes the uncommitted context and can be retried", () => {
  const broken = new FakeContext();
  broken.createGain = () => { throw new Error("master allocation failed"); };
  const healthy = new FakeContext();
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => (++factoryCalls === 1 ? broken : healthy)
  });

  assert.throws(() => engine.addTrack(track("first"), buffer), /master allocation failed/);
  assert.equal(engine.context, null);
  assert.equal(engine.masterGain, null);
  assert.equal(broken.closeCount, 1);

  assert.equal(engine.addTrack(track("retry"), buffer), "retry");
  assert.equal(engine.context, healthy);
  assert.equal(engine.getTrackCount(), 1);
});

test("failed per-track node allocation disconnects partial nodes and leaves no track", () => {
  const context = new FakeContext();
  const originalCreateGain = context.createGain;
  let calls = 0;
  context.createGain = () => {
    calls += 1;
    if (calls === 2) throw new Error("track gain allocation failed");
    return originalCreateGain();
  };
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });

  assert.throws(() => engine.addTrack(track(), buffer), /track gain allocation failed/);
  assert.equal(context.panners.length, 1);
  assert.equal(context.panners[0].disconnected, true);
  assert.equal(engine.getTrackCount(), 0);

  assert.equal(engine.addTrack(track("retry"), buffer), "retry");
  assert.equal(engine.getTrackCount(), 1);
});

test("analyser initialization failure falls back to a working direct output graph", () => {
  const context = new FakeContext();
  context.createAnalyser = () => { throw new Error("meter unavailable"); };
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });

  assert.equal(engine.addTrack(track(), buffer), "test");
  assert.equal(engine.masterAnalyser, null);
  assert.equal(engine.masterGain.connections[0], context.destination);
  assert.equal(engine.getTrackCount(), 1);
});
