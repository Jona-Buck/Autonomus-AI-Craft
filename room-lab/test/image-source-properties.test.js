import test from "node:test";
import assert from "node:assert/strict";
import { calculateImpulseResponse, DEFAULT_ABSORPTION } from "../src/image-source.js";

const room = [6, 5, 3];
const source = [2, 2, 1.5];
const receiver = [3, 2, 1.5];

test("all response samples and path metrics remain finite at maximum reflection order", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 12,
    durationSeconds: 0.25,
    sampleRate: 8000
  });
  for (const sample of result.response) assert.ok(Number.isFinite(sample));
  for (const path of result.paths) {
    for (const value of [...path.image, path.order, path.distance, path.arrivalSeconds, path.samplePosition, path.amplitude]) {
      assert.ok(Number.isFinite(value));
    }
  }
});

test("paths are chronologically sorted with reflection order as stable tie-breaker", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 6,
    durationSeconds: 1.5
  });
  for (let i = 1; i < result.paths.length; i++) {
    const previous = result.paths[i - 1];
    const current = result.paths[i];
    assert.ok(previous.arrivalSeconds <= current.arrivalSeconds);
    if (previous.arrivalSeconds === current.arrivalSeconds) {
      assert.ok(previous.order <= current.order);
    }
  }
});

test("maximum reflection order respects the documented L1 path bound", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 12,
    durationSeconds: 10
  });
  const n = 12;
  const latticeBound = 1 + (4 * n * (n + 1) * (n + 2)) / 3;
  assert.ok(result.paths.length <= latticeBound);
});
