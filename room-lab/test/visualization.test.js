import test from "node:test";
import assert from "node:assert/strict";
import { projectRoom, buildWaveform } from "../src/visualization.js";

test("room projection preserves aspect ratio and places source and receiver", () => {
  const view = projectRoom([6, 3, 2], [1, 1, 1], [5, 2, 1], 600, 400, 20);
  assert.equal(view.bounds.width / view.bounds.height, 2);
  assert.ok(view.source.x < view.receiver.x);
  assert.ok(view.source.y > view.receiver.y);
});

test("room projection rejects points outside the room and invalid bounds", () => {
  assert.throws(() => projectRoom([6, 3, 2], [-1, 1, 1], [5, 2, 1], 600, 400), /outside room/);
  assert.throws(() => projectRoom([6, 3, 2], [1, 1, 1], [5, 2, 1], 20, 20, 10), /Invalid/);
});

test("waveform output is bounded and retains positive and negative peaks", () => {
  const points = buildWaveform(new Float32Array([0, .5, 0, -.25, 0]), 100, 40, { maxPoints: 3 });
  assert.equal(points.length, 3);
  assert.ok(points.every(p => p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 40));
  assert.ok(points.some(p => p.y < 20));
  assert.ok(points.some(p => p.y > 20));
});

test("waveform handles empty and silent responses", () => {
  assert.deepEqual(buildWaveform([], 100, 40), []);
  const silent = buildWaveform(new Float32Array(10), 100, 40);
  assert.ok(silent.every(p => p.y === 20));
});

test("waveform rejects non-finite samples", () => {
  assert.throws(() => buildWaveform([0, Infinity], 100, 40), /finite/);
});
