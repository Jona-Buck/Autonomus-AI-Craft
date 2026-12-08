import test from "node:test";
import assert from "node:assert/strict";
import { convolveMono } from "../src/convolution.js";

const close = (actual, expected) => {
  assert.equal(actual.length, expected.length);
  expected.forEach((value, index) => assert.ok(Math.abs(actual[index] - value) < 1e-6,
    `sample ${index}: expected ${value}, received ${actual[index]}`));
};

test("unit impulse reproduces the input without changing its samples", () => {
  close(convolveMono(new Float32Array([0.25, -0.5, 1]), new Float32Array([1])),
    [0.25, -0.5, 1]);
});

test("computes full linear convolution including the response tail", () => {
  close(convolveMono(new Float32Array([1, 2]), new Float32Array([1, 0.5])),
    [1, 2.5, 1]);
});

test("wet=0 returns the dry signal padded to full convolution length", () => {
  close(convolveMono(new Float32Array([1, 2]), new Float32Array([0, 1]), { wet: 0 }),
    [1, 2, 0]);
});

test("wet mix combines aligned dry signal and delayed wet response", () => {
  close(convolveMono(new Float32Array([1, 2]), new Float32Array([0, 1]), { wet: 0.5 }),
    [0.5, 1.5, 1]);
});

test("rejects invalid buffers, mix values, and non-finite samples", () => {
  assert.throws(() => convolveMono([1], new Float32Array([1])), /Float32Array/);
  assert.throws(() => convolveMono(new Float32Array(), new Float32Array([1])), /must not be empty/);
  assert.throws(() => convolveMono(new Float32Array([1]), new Float32Array([1]), { wet: 1.1 }), /between 0 and 1/);
  assert.throws(() => convolveMono(new Float32Array([NaN]), new Float32Array([1])), /must be finite/);
  assert.throws(() => convolveMono(new Float32Array([1]), new Float32Array([Infinity])), /must be finite/);
});
