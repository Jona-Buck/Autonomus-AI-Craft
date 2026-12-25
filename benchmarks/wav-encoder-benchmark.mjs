#!/usr/bin/env node
/**
 * Reproducible stereo PCM16 encoder comparison.
 *
 * Run from the repository root:
 *   node benchmarks/wav-encoder-benchmark.mjs
 *
 * Each measurement runs in a fresh Node process. The baseline reproduces the
 * former per-frame [left, right] allocation; the candidate imports production
 * encodeStereoPcm16Wav(). SHA-256 equality is required for every duration.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { encodeStereoPcm16Wav } from "../spatial-audio/core/wav.js";

const scriptPath = fileURLToPath(import.meta.url);
const durations = [1, 60, 180];
const repetitions = 5;

function writeAscii(view, offset, value) {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}

function encodeBaseline(left, right, sampleRate) {
  if (!(left instanceof Float32Array) || !(right instanceof Float32Array)) {
    throw new TypeError("channels must be Float32Array instances");
  }
  for (let index = 0; index < left.length; index += 1) {
    if (!Number.isFinite(left[index]) || !Number.isFinite(right[index])) {
      throw new TypeError("samples must be finite");
    }
  }
  if (left.length !== right.length) throw new RangeError("channel lengths differ");
  const blockAlign = 4;
  const byteRate = sampleRate * blockAlign;
  const dataBytes = left.length * blockAlign;
  if (!Number.isInteger(sampleRate) || sampleRate < 1 || byteRate > 0xffffffff ||
      !Number.isSafeInteger(dataBytes) || dataBytes > 0xffffffff - 36) {
    throw new RangeError("invalid WAV dimensions");
  }
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  for (let index = 0; index < left.length; index += 1) {
    for (const sample of [left[index], right[index]]) {
      const clipped = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, clipped < 0
        ? Math.round(clipped * 32768)
        : Math.round(clipped * 32767), true);
      offset += 2;
    }
  }
  return buffer;
}

function runWorker(seconds, mode) {
  const sampleRate = 48000;
  const frameCount = seconds * sampleRate;
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);
  for (let index = 0; index < frameCount; index += 1) {
    left[index] = ((index * 17 % 2001) - 1000) / 1000;
    right[index] = ((index * 29 % 1801) - 900) / 900;
  }

  const before = process.memoryUsage();
  const start = process.hrtime.bigint();
  const output = mode === "baseline"
    ? encodeBaseline(left, right, sampleRate)
    : encodeStereoPcm16Wav(left, right, sampleRate);
  const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
  const hash = createHash("sha256").update(Buffer.from(output)).digest("hex");
  const after = process.memoryUsage();
  const peakRss = process.resourceUsage().maxRSS;
  const peakRssMiB = process.platform === "darwin"
    ? peakRss / (1024 * 1024)
    : peakRss / 1024;

  process.stdout.write(JSON.stringify({
    mode, seconds, frameCount, elapsedMs, bytes: output.byteLength, hash,
    rssBeforeMiB: before.rss / (1024 * 1024),
    rssAfterMiB: after.rss / (1024 * 1024),
    arrayBuffersBeforeMiB: before.arrayBuffers / (1024 * 1024),
    arrayBuffersAfterMiB: after.arrayBuffers / (1024 * 1024),
    peakRssMiB
  }));
}

function runMeasurement(seconds, mode) {
  const child = spawnSync(process.execPath, [scriptPath, "--worker", String(seconds), mode], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024
  });
  if (child.status !== 0) {
    throw new Error(child.stderr || `Benchmark worker exited with ${child.status}`);
  }
  return JSON.parse(child.stdout);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

if (process.argv[2] === "--worker") {
  runWorker(Number(process.argv[3]), process.argv[4]);
} else {
  const raw = [];
  for (const seconds of durations) {
    for (let repetition = 0; repetition < repetitions; repetition += 1) {
      const order = repetition % 2 === 0
        ? ["baseline", "candidate"]
        : ["candidate", "baseline"];
      for (const mode of order) {
        raw.push({ ...runMeasurement(seconds, mode), repetition });
      }
    }
  }

  const summary = durations.map(seconds => {
    const baseline = raw.filter(item => item.seconds === seconds && item.mode === "baseline");
    const candidate = raw.filter(item => item.seconds === seconds && item.mode === "candidate");
    const hashes = new Set([...baseline, ...candidate].map(item => item.hash));
    if (hashes.size !== 1) {
      throw new Error(`WAV bytes differ between baseline and candidate at ${seconds}s`);
    }
    const baselineMs = median(baseline.map(item => item.elapsedMs));
    const candidateMs = median(candidate.map(item => item.elapsedMs));
    return {
      seconds,
      frames: baseline[0].frameCount,
      bytes: baseline[0].bytes,
      baselineMedianMs: Number(baselineMs.toFixed(2)),
      candidateMedianMs: Number(candidateMs.toFixed(2)),
      speedup: Number((baselineMs / candidateMs).toFixed(3)),
      timeSavedMs: Number((baselineMs - candidateMs).toFixed(2)),
      baselinePeakRssMiB: Number(Math.max(...baseline.map(item => item.peakRssMiB)).toFixed(1)),
      candidatePeakRssMiB: Number(Math.max(...candidate.map(item => item.peakRssMiB)).toFixed(1)),
      identicalSha256: baseline[0].hash
    };
  });

  console.log(JSON.stringify({
    runtime: process.version,
    platform: process.platform,
    architecture: process.arch,
    repetitions,
    summary,
    raw
  }, null, 2));
}
