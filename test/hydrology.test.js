import test from "node:test";
import assert from "node:assert/strict";
import { deriveSlope, deriveFlowAccumulation } from "../src/hydrology.js";

test("slope is zero on a flat field", () => {
  const field = { width: 3, height: 3, data: new Float32Array(9).fill(0.4) };
  assert.deepEqual([...deriveSlope(field).data], Array(9).fill(0));
});

test("slope reports the gradient magnitude of a plane", () => {
  const data = new Float32Array(25);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) data[y * 5 + x] = x * 0.1 + y * 0.2;
  const slope = deriveSlope({ width: 5, height: 5, data }, { cellSize: 1 });
  assert.ok(Math.abs(slope.data[12] - Math.hypot(0.1, 0.2)) < 1e-6);
});

test("D8 accumulation routes each monotonic row to its outlet", () => {
  const field = { width: 4, height: 3, data: new Float32Array([
    3, 2, 1, 0,
    3, 2, 1, 0,
    3, 2, 1, 0
  ]) };
  const result = deriveFlowAccumulation(field);
  assert.equal(result.data[3], 4);
  assert.equal(result.data[7], 4);
  assert.equal(result.data[11], 4);
});

test("flat cells and pits remain deterministic sinks", () => {
  const field = { width: 3, height: 3, data: new Float32Array(9).fill(1) };
  const a = deriveFlowAccumulation(field), b = deriveFlowAccumulation(field);
  assert.deepEqual(a.receiver, b.receiver);
  assert.deepEqual(a.data, b.data);
  assert.ok([...a.receiver].every(v => v === -1));
  assert.ok([...a.data].every(v => v === 1));
});

test("hydrology rejects invalid fields and cell sizes", () => {
  assert.throws(() => deriveSlope({}, {}), TypeError);
  assert.throws(() => deriveSlope({ width: 2, height: 2, data: new Float32Array(4) }, { cellSize: 0 }), RangeError);
  assert.throws(() => deriveFlowAccumulation({ width: 2, height: 2, data: new Float32Array([0, NaN, 0, 0]) }), RangeError);
});
