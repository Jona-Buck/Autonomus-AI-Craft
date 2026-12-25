import test from "node:test";
import assert from "node:assert/strict";
import { createRandom, generateHeightfield, sampleHeight } from "../src/heightfield.js";

test("seeded PRNG is reproducible and stays in [0,1)", () => {
  const a = createRandom(42), b = createRandom(42);
  for (let i = 0; i < 1000; i++) {
    const x = a(), y = b();
    assert.equal(x, y);
    assert.ok(x >= 0 && x < 1);
  }
});

test("heightfield is deterministic for equal settings", () => {
  const settings = { width: 48, height: 37, seed: 812, scale: 7, octaves: 4 };
  const a = generateHeightfield(settings), b = generateHeightfield(settings);
  assert.deepEqual(a.data, b.data);
  assert.equal(a.width, 48);
  assert.equal(a.height, 37);
});

test("heightfield is normalized and finite", () => {
  const field = generateHeightfield({ width: 64, height: 40, seed: 9 });
  for (const value of field.data) {
    assert.ok(Number.isFinite(value));
    assert.ok(value >= 0 && value <= 1);
  }
  assert.ok(Math.max(...field.data) - Math.min(...field.data) > 0.5);
});

test("generation rejects unsafe or invalid settings", () => {
  assert.throws(() => generateHeightfield({ width: 1 }), RangeError);
  assert.throws(() => generateHeightfield({ width: 513 }), RangeError);
  assert.throws(() => generateHeightfield({ octaves: 0 }), RangeError);
  assert.throws(() => generateHeightfield({ scale: 0 }), RangeError);
  assert.throws(() => generateHeightfield({ persistence: 2 }), RangeError);
  assert.throws(() => generateHeightfield({ seed: Infinity }), TypeError);
});

test("sampling is bilinear and clamps at the field boundary", () => {
  const field = { width: 2, height: 2, data: new Float32Array([0, 1, 1, 0]) };
  assert.equal(sampleHeight(field, 0, 0), 0);
  assert.equal(sampleHeight(field, 1, 0), 1);
  assert.equal(sampleHeight(field, 0.5, 0.5), 0.5);
  assert.equal(sampleHeight(field, -10, -10), 0);
  assert.equal(sampleHeight(field, 10, 10), 0);
  assert.throws(() => sampleHeight({}, 0, 0), TypeError);
});
