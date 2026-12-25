import test from "node:test";
import assert from "node:assert/strict";
import { calculateImpulseResponse, estimateSabineT60, DEFAULT_ABSORPTION } from "../src/image-source.js";

const room = [6, 5, 3];
const source = [2, 2, 1.5];
const receiver = [3, 2, 1.5];

test("direct path has correct distance, time and unit reflection factor", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 0, speedOfSound: 10, sampleRate: 100, durationSeconds: 1
  });
  assert.equal(result.paths.length, 1);
  assert.equal(result.paths[0].distance, 1);
  assert.equal(result.paths[0].arrivalSeconds, 0.1);
  assert.equal(result.paths[0].amplitude, 1);
  assert.ok(Math.abs(result.response[10] - 1) < 1e-7);
});

test("first reflection at xMax has expected mirrored distance and pressure factor", () => {
  const absorption = { ...DEFAULT_ABSORPTION, xMax: 0.36 };
  const result = calculateImpulseResponse(room, source, receiver, absorption, {
    maxOrder: 1, speedOfSound: 10, sampleRate: 100, durationSeconds: 1
  });
  const path = result.paths.find(p => p.image[0] === 10 && p.image[1] === 2 && p.image[2] === 1.5);
  assert.ok(path);
  assert.equal(path.distance, 7);
  assert.equal(path.amplitude, Math.sqrt(0.64) / 7);
});

test("greater absorption cannot increase any matching path magnitude", () => {
  const low = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, { maxOrder: 3 });
  const high = calculateImpulseResponse(room, source, receiver, {
    xMin: .8, xMax: .8, yMin: .8, yMax: .8, zMin: .8, zMax: .8
  }, { maxOrder: 3 });
  const byImage = new Map(high.paths.map(p => [p.image.join(","), p.amplitude]));
  for (const path of low.paths) assert.ok(byImage.get(path.image.join(",")) <= path.amplitude + 1e-12);
});

test("zero absorption area produces infinite Sabine estimate", () => {
  assert.equal(estimateSabineT60(room, {
    xMin: 0, xMax: 0, yMin: 0, yMax: 0, zMin: 0, zMax: 0
  }), Infinity);
});

test("fixed input is deterministic", () => {
  const a = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, { maxOrder: 3 });
  const b = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, { maxOrder: 3 });
  assert.deepEqual(a.response, b.response);
});

test("invalid positions and unsafe reflection order are rejected", () => {
  assert.throws(() => calculateImpulseResponse(room, [0, 2, 1], receiver, DEFAULT_ABSORPTION), /strictly inside/);
  assert.throws(() => calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, { maxOrder: 13 }), /maxOrder/);
});
