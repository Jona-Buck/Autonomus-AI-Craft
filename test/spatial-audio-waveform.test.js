import test from "node:test";
import assert from "node:assert/strict";
import { waveformPeaks } from "../spatial-audio/core/waveform.js";

function buffer(channels, sampleRate = 8) {
  const length = channels[0].length;
  return {
    duration: length / sampleRate, length, sampleRate, numberOfChannels: channels.length,
    getChannelData(index) { return channels[index]; }
  };
}

test("waveform peaks capture positive and negative transients across all channels", () => {
  const audio = buffer([
    Float32Array.from([0, 0.2, 0, -0.8, 0, 0, 0.1, 0]),
    Float32Array.from([0, 0, 0.6, 0, 0, -0.95, 0, 0])
  ]);
  const peaks = waveformPeaks(audio, { buckets: 8 });
  assert.equal(peaks.length, 8);
  assert.ok(Math.abs(peaks[3] - 0.8) < 1e-6);
  assert.ok(Math.abs(peaks[5] - 0.95) < 1e-6);
});

test("waveform windows respect clip source-in/source-out", () => {
  const audio = buffer([Float32Array.from([0.9, 0.1, 0.2, 0.3, 0.8, 0.4, 0.1, 0.7])]);
  const peaks = waveformPeaks(audio, { sourceIn: 0.25, sourceOut: 0.75, buckets: 8 });
  assert.equal(peaks.length, 8);
  assert.ok(Math.abs(Math.max(...peaks) - 0.8) < 1e-6);
  assert.throws(() => waveformPeaks(audio, { sourceIn: -1 }), /outside the buffer/);
});

test("waveform computation is cached per decoded buffer window and resolution", () => {
  const audio = buffer([Float32Array.from([0.1, 0.2, 0.3, 0.4])]);
  const first = waveformPeaks(audio, { buckets: 8 });
  const second = waveformPeaks(audio, { buckets: 8 });
  const otherWindow = waveformPeaks(audio, { sourceIn: 0.125, buckets: 8 });
  assert.equal(first, second);
  assert.notEqual(first, otherWindow);
});


test("waveform ignores non-finite samples and clamps malformed peaks to full scale", () => {
  const audio = buffer([Float32Array.from([Number.NaN, Number.POSITIVE_INFINITY, 2, -0.4])]);
  const peaks = waveformPeaks(audio, { buckets: 8 });
  assert.equal(peaks[0], 0);
  assert.equal(peaks[1], 0);
  assert.equal(peaks[4], 1);
  assert.ok(Math.abs(peaks[6] - 0.4) < 1e-6);
});


test("waveform cache bounds per-buffer windows and evicts the least recently used entry", () => {
  const audio = buffer([Float32Array.from({ length: 200 }, (_, index) => Math.sin(index))], 100);
  const first = waveformPeaks(audio, { sourceIn: 0, sourceOut: 0.5, buckets: 8 });
  for (let index = 1; index <= 64; index++) {
    const start = index / 100;
    waveformPeaks(audio, { sourceIn: start, sourceOut: start + 0.5, buckets: 8 });
  }
  const recomputed = waveformPeaks(audio, { sourceIn: 0, sourceOut: 0.5, buckets: 8 });
  assert.notEqual(first, recomputed);
});
