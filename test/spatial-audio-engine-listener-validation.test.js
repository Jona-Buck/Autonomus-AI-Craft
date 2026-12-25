import test from "node:test";
import assert from "node:assert/strict";
import { SpatialAudioEngine } from "../spatial-audio/core/audio-engine.js";

test("invalid listener position does not initialize an AudioContext", () => {
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => {
      factoryCalls += 1;
      throw new Error("AudioContext must not be created");
    }
  });

  assert.throws(
    () => engine.setListener({ position: { x: Infinity, y: 0, z: 0 } }),
    /listener.position/
  );
  assert.equal(factoryCalls, 0);
});

test("invalid listener orientation does not initialize an AudioContext", () => {
  let factoryCalls = 0;
  const engine = new SpatialAudioEngine({
    audioContextFactory: () => {
      factoryCalls += 1;
      throw new Error("AudioContext must not be created");
    }
  });

  assert.throws(
    () => engine.setListener({ forward: { x: 0, y: 0, z: 0 } }),
    /listener.forward/
  );
  assert.throws(
    () => engine.setListener({ up: { x: NaN, y: 1, z: 0 } }),
    /listener.up/
  );
  assert.equal(factoryCalls, 0);
});
