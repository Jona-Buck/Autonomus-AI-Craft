import test from "node:test";
import assert from "node:assert/strict";
import { SpatialAudioEngine } from "../spatial-audio/core/audio-engine.js";

class FakeParam {
  constructor() { this.value = 0; }
  setValueAtTime(value) { this.value = value; }
}

class FakeNode {
  constructor() { this.connections = []; }
  connect(node) { this.connections.push(node); return node; }
  disconnect() { this.connections = []; }
}

class FakeContext {
  constructor() {
    this.state = "running";
    this.currentTime = 0;
    this.destination = new FakeNode();
    this.listener = {};
    for (const axis of ["X", "Y", "Z"]) {
      this.listener[`position${axis}`] = new FakeParam();
      this.listener[`forward${axis}`] = new FakeParam();
      this.listener[`up${axis}`] = new FakeParam();
    }
  }
  createGain() {
    const node = new FakeNode();
    node.gain = new FakeParam();
    return node;
  }
}

test("setListener rejects parallel and antiparallel orientation vectors before context creation", () => {
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => { factoryCalls += 1; return new FakeContext(); }
  });

  assert.throws(
    () => engine.setListener({ forward: { x: 0, y: 1, z: 0 }, up: { x: 0, y: 2, z: 0 } }),
    /linearly independent/
  );
  assert.throws(
    () => engine.setListener({ forward: { x: 0, y: 1, z: 0 }, up: { x: 0, y: -1, z: 0 } }),
    /linearly independent/
  );
  assert.equal(factoryCalls, 0);
  assert.equal(engine.context, null);
});

test("setListener rejects nearly collinear orientation vectors before context creation", () => {
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => { factoryCalls += 1; return new FakeContext(); }
  });

  assert.throws(
    () => engine.setListener({
      forward: { x: 1, y: 0, z: 0 },
      up: { x: 1, y: 1e-10, z: 0 }
    }),
    /linearly independent/
  );
  assert.equal(factoryCalls, 0);
});

test("setListener accepts independent non-orthogonal orientation vectors", () => {
  const context = new FakeContext();
  const engine = new SpatialAudioEngine({ audioContextFactory: () => context });

  const result = engine.setListener({
    forward: { x: 1, y: 0, z: 0 },
    up: { x: 1, y: 1, z: 0 }
  });

  assert.equal(result.forward.x, 1);
  assert.equal(result.up.x, 1);
  assert.equal(context.listener.forwardX.value, 1);
  assert.equal(context.listener.upY.value, 1);
});
