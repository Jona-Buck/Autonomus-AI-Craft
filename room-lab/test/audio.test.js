import test from "node:test";
import assert from "node:assert/strict";
import { createAudioEngine } from "../src/audio.js";

class FakeNode {
  constructor() { this.connections = []; this.disconnected = false; this.gain = { value: 1 }; this.frequency = { value: 440 }; }
  connect(node) { this.connections.push(node); }
  disconnect() { this.disconnected = true; }
  start() { this.started = true; }
  stop() { if (this.stopped) throw new Error("already stopped"); this.stopped = true; }
  finish() { this.onended?.(); }
}
class FakeContext {
  static instances = [];
  constructor() {
    this.state = "suspended"; this.sampleRate = 16000; this.currentTime = 0; this.destination = new FakeNode();
    this.nodes = []; FakeContext.instances.push(this);
  }
  async resume() { this.state = "running"; }
  async close() { this.state = "closed"; }
  createBuffer(channels, length, rate) {
    this.buffer = { channels, length, rate, copyToChannel(data) { this.data = new Float32Array(data); } };
    return this.buffer;
  }
  createConvolver() { const n = new FakeNode(); this.nodes.push(n); return n; }
  createOscillator() { const n = new FakeNode(); n.type = ""; this.nodes.push(n); return n; }
  createGain() { const n = new FakeNode(); this.nodes.push(n); return n; }
}

test("starts a local oscillator through a convolver with the supplied impulse", async () => {
  FakeContext.instances.length = 0;
  const engine = createAudioEngine({ AudioContextCtor: FakeContext });
  const result = await engine.start({ impulseResponse: new Float32Array([1, .5]), sampleRate: 16000, wet: .75 });
  const context = FakeContext.instances[0];
  assert.equal(result.wet, .75);
  assert.equal(context.state, "running");
  assert.deepEqual(Array.from(context.buffer.data), [1, .5]);
  assert.equal(context.buffer.rate, 16000);
  assert.equal(context.nodes.length, 4);
  assert.equal(context.nodes[2].gain.value, .25);
  assert.equal(context.nodes[3].gain.value, .75);
  await engine.dispose();
  assert.equal(context.state, "closed");
});

test("repeated stop and dispose calls are safe", async () => {
  FakeContext.instances.length = 0;
  const engine = createAudioEngine({ AudioContextCtor: FakeContext });
  await engine.start({ impulseResponse: new Float32Array([1]), sampleRate: 16000 });
  engine.stop(); engine.stop();
  await engine.dispose(); await engine.dispose();
  await assert.rejects(() => engine.start({ impulseResponse: new Float32Array([1]), sampleRate: 16000 }), /disposed/);
});

test("rejects invalid signal and settings before creating an audio context", async () => {
  FakeContext.instances.length = 0;
  const engine = createAudioEngine({ AudioContextCtor: FakeContext });
  await assert.rejects(() => engine.start({ impulseResponse: [], sampleRate: 16000 }), /Float32/);
  await assert.rejects(() => engine.start({ impulseResponse: new Float32Array([1]), sampleRate: 16000, wet: 2 }), /Wet mix/);
  await assert.rejects(() => engine.start({ impulseResponse: new Float32Array([1]), sampleRate: 16000, frequency: 0 }), /frequency/);
  assert.equal(FakeContext.instances.length, 0);
});

test("updates dry and wet gains while playback is active", async () => {
  FakeContext.instances.length = 0;
  const engine = createAudioEngine({ AudioContextCtor: FakeContext });
  assert.equal(engine.setWet(0.4), false);
  await engine.start({ impulseResponse: new Float32Array([1]), sampleRate: 16000, wet: 0.75 });
  const nodes = FakeContext.instances[0].nodes;
  assert.equal(engine.setWet(0.2), true);
  assert.equal(nodes[2].gain.value, 0.8);
  assert.equal(nodes[3].gain.value, 0.2);
  assert.throws(() => engine.setWet(1.1), /Wet mix/);
  // AudioBufferSourceNode.stop(when) schedules an end; it does not fire onended synchronously.
  assert.equal(engine.setWet(0.5), true);
  nodes[1].finish(); // simulate the browser's later natural end event
  assert.equal(engine.setWet(0.5), false);
  assert.ok(nodes.every(node => node.disconnected));
  engine.stop();
  await engine.dispose();
});
