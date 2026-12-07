import test from "node:test";
import assert from "node:assert/strict";
import { calculateImpulseResponse, DEFAULT_ABSORPTION } from "../src/image-source.js";

const room = [6, 5, 3];
const source = [2, 2, 1.5];
const receiver = [3, 2, 1.5];

test("fractional arrival is linearly split and preserves amplitude", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 0, speedOfSound: 10, sampleRate: 15, durationSeconds: 1
  });
  assert.equal(result.paths[0].samplePosition, 1.5);
  assert.ok(Math.abs(result.response[1] - 0.5) < 1e-7);
  assert.ok(Math.abs(result.response[2] - 0.5) < 1e-7);
  assert.ok(Math.abs(result.response.reduce((sum, value) => sum + value, 0) - 1) < 1e-7);
});

test("a fully absorbing wall removes paths that reflect from it", () => {
  const absorption = { ...DEFAULT_ABSORPTION, xMax: 1 };
  const result = calculateImpulseResponse(room, source, receiver, absorption, {
    maxOrder: 1, speedOfSound: 10, sampleRate: 100, durationSeconds: 1
  });
  const xMaxReflection = result.paths.find(path =>
    path.image[0] === 10 && path.image[1] === 2 && path.image[2] === 1.5
  );
  assert.ok(xMaxReflection);
  assert.equal(xMaxReflection.amplitude, 0);
});

test("second positive-x image alternates high then low wall absorption", () => {
  const absorption = { ...DEFAULT_ABSORPTION, xMin: 0.25, xMax: 0.64 };
  const result = calculateImpulseResponse(room, source, receiver, absorption, {
    maxOrder: 2, speedOfSound: 10, sampleRate: 100, durationSeconds: 2
  });
  const path = result.paths.find(item =>
    item.image[0] === 14 && item.image[1] === 2 && item.image[2] === 1.5
  );
  assert.ok(path);
  const expectedWallFactor = Math.sqrt(1 - 0.64) * Math.sqrt(1 - 0.25);
  assert.ok(Math.abs(path.amplitude - expectedWallFactor / 11) < 1e-12);
});

test("zero reflection order contains only the direct path", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 0
  });
  assert.equal(result.paths.length, 1);
  assert.deepEqual(result.paths[0].image, source);
});

test("fractional arrival beyond final sample is omitted without partial energy", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 0, speedOfSound: 10, sampleRate: 95, durationSeconds: 0.1
  });
  assert.equal(result.response.length, 10);
  assert.equal(result.paths.length, 0);
  assert.equal(result.response.reduce((sum, value) => sum + value, 0), 0);
});

test("arrival exactly on final sample is retained", () => {
  const result = calculateImpulseResponse(room, source, receiver, DEFAULT_ABSORPTION, {
    maxOrder: 0, speedOfSound: 10, sampleRate: 90, durationSeconds: 0.1
  });
  assert.equal(result.response.length, 9);
  assert.equal(result.paths.length, 1);
  assert.equal(result.paths[0].samplePosition, 9);
  assert.equal(result.response[8], 0);
  assert.equal(result.response[8], 0); // last valid index is 8; q=9 is outside this buffer
});
