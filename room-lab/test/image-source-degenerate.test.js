import test from "node:test";
import assert from "node:assert/strict";
import { calculateImpulseResponse, DEFAULT_ABSORPTION } from "../src/image-source.js";

test("coincident source and receiver remain finite under the minimum-distance convention", () => {
  const result = calculateImpulseResponse(
    [6, 5, 3],
    [2, 2, 1.5],
    [2, 2, 1.5],
    DEFAULT_ABSORPTION,
    { maxOrder: 0, speedOfSound: 10, sampleRate: 100, durationSeconds: 1, minDistance: 0.05 }
  );
  assert.equal(result.paths.length, 1);
  assert.equal(result.paths[0].distance, 0);
  assert.equal(result.paths[0].amplitude, 1);
  assert.ok([...result.response].every(Number.isFinite));
  assert.equal(result.response[0], 1);
});
