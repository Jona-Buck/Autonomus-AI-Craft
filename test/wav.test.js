import test from "node:test";
import assert from "node:assert/strict";
import { encodeMonoPcm16Wav } from "../src/wav.js";

const ascii = (view, offset, length) =>
  String.fromCharCode(...new Uint8Array(view.buffer, offset, length));

test("writes a valid mono PCM16 RIFF/WAVE header", () => {
  const buffer = encodeMonoPcm16Wav(new Float32Array([0, 0.5, -0.5]), 16000);
  const view = new DataView(buffer);
  assert.equal(buffer.byteLength, 50);
  assert.equal(ascii(view, 0, 4), "RIFF");
  assert.equal(view.getUint32(4, true), 42);
  assert.equal(ascii(view, 8, 4), "WAVE");
  assert.equal(ascii(view, 12, 4), "fmt ");
  assert.equal(view.getUint32(16, true), 16);
  assert.equal(view.getUint16(20, true), 1);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 16000);
  assert.equal(view.getUint32(28, true), 32000);
  assert.equal(view.getUint16(32, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(ascii(view, 36, 4), "data");
  assert.equal(view.getUint32(40, true), 6);
});

test("encodes signed PCM endpoints and scales interior samples", () => {
  const view = new DataView(encodeMonoPcm16Wav(new Float32Array([-1, 0, 1, 0.5, -0.5]), 8000));
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(46, true), 0);
  assert.equal(view.getInt16(48, true), 32767);
  assert.equal(view.getInt16(50, true), 16384);
  assert.equal(view.getInt16(52, true), -16384);
});

test("clips finite samples outside the normalized range", () => {
  const view = new DataView(encodeMonoPcm16Wav(new Float32Array([-2, 2]), 44100));
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(46, true), 32767);
});

test("supports an empty signal", () => {
  const buffer = encodeMonoPcm16Wav(new Float32Array(), 48000);
  assert.equal(buffer.byteLength, 44);
  assert.equal(new DataView(buffer).getUint32(40, true), 0);
});

test("rejects invalid signal types, sample rates, and non-finite samples", () => {
  assert.throws(() => encodeMonoPcm16Wav([0, 1], 48000), /Float32Array/);
  assert.throws(() => encodeMonoPcm16Wav(new Float32Array([0]), 0), /sampleRate/);
  assert.throws(() => encodeMonoPcm16Wav(new Float32Array([NaN]), 48000), /must be finite/);
  assert.throws(() => encodeMonoPcm16Wav(new Float32Array([Infinity]), 48000), /must be finite/);
});
