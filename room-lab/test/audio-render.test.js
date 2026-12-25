import test from "node:test";
import assert from "node:assert/strict";
import { renderRoomTone } from "../src/audio-render.js";

test("renders a deterministic tone through a unit impulse", () => {
  const options = { impulseResponse: new Float32Array([1]), sampleRate: 8000, duration: 0.1, frequency: 440, wet: 1 };
  const a = renderRoomTone(options);
  const b = renderRoomTone(options);
  assert.equal(a.samples.length, 800);
  assert.deepEqual(a.samples, b.samples);
  assert.equal(a.normalizationGain, 1);
  assert.ok(a.samples.some(sample => Math.abs(sample) > 0.01));
});

test("includes the complete convolution tail and reports peak normalization", () => {
  const result = renderRoomTone({
    impulseResponse: new Float32Array([4, 2, 1]), sampleRate: 8000,
    duration: 0.1, frequency: 440, wet: 1, peakLimit: 0.8
  });
  assert.equal(result.samples.length, 802);
  assert.ok(result.normalizationGain < 1);
  assert.ok(Math.max(...result.samples.map(Math.abs)) <= 0.800001);
});

test("wet zero returns a dry tone with the full response-length padding", () => {
  const result = renderRoomTone({
    impulseResponse: new Float32Array([1, 0.5]), sampleRate: 8000,
    duration: 0.1, frequency: 440, wet: 0
  });
  assert.equal(result.samples.length, 801);
  assert.equal(result.samples[800], 0);
});

test("rejects invalid rate, frequency, duration, impulse, and peak limit", () => {
  const base = { impulseResponse: new Float32Array([1]), sampleRate: 8000, duration: 0.1 };
  assert.throws(() => renderRoomTone({ ...base, sampleRate: 1000 }), /Sample rate/);
  assert.throws(() => renderRoomTone({ ...base, frequency: 4000 }), /Nyquist/);
  assert.throws(() => renderRoomTone({ ...base, duration: 11 }), /at most 10/);
  assert.throws(() => renderRoomTone({ ...base, impulseResponse: new Float32Array() }), /non-empty/);
  assert.throws(() => renderRoomTone({ ...base, peakLimit: 0 }), /Peak limit/);
});
