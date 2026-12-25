import test from "node:test";
import assert from "node:assert/strict";
import { generateHeightfield } from "../src/heightfield.js";
import { erodeHydraulic } from "../src/erosion.js";

test("erosion is deterministic for equal seed and settings", () => {
  const field = generateHeightfield({ width: 24, height: 24, seed: 7 });
  const a = erodeHydraulic(field, { seed: 19, droplets: 300, maxSteps: 20 });
  const b = erodeHydraulic(field, { seed: 19, droplets: 300, maxSteps: 20 });
  assert.deepEqual(a.field.data, b.field.data);
  assert.deepEqual(a.stats, b.stats);
});

test("erosion keeps normalized finite heights and reports mass drift", () => {
  const field = generateHeightfield({ width: 20, height: 20, seed: 4 });
  const result = erodeHydraulic(field, { droplets: 250, maxSteps: 18 });
  for (const h of result.field.data) assert.ok(Number.isFinite(h) && h >= 0 && h <= 1);
  assert.ok(Number.isFinite(result.stats.massDrift));
  assert.ok(Math.abs(result.stats.massDrift) < 1e-4, `mass drift ${result.stats.massDrift} exceeds tolerance`);
  assert.ok(result.stats.steps > 0);
});

test("erosion validates limits and field data", () => {
  const field = generateHeightfield({ width: 8, height: 8 });
  assert.throws(() => erodeHydraulic(field, { droplets: 0 }), RangeError);
  assert.throws(() => erodeHydraulic(field, { maxSteps: 513 }), RangeError);
  assert.throws(() => erodeHydraulic({ width: 2, height: 2, data: [] }), TypeError);
  assert.throws(() => erodeHydraulic({ width: 2, height: 2, data: new Float32Array([0,0,0,2]) }), RangeError);
});
