import test from "node:test";
import assert from "node:assert/strict";
import { encodeStereoPcm16Wav } from "../spatial-audio/core/wav.js";

const ascii = (view, offset, length) => String.fromCharCode(...new Uint8Array(view.buffer, offset, length));

test("encodes interleaved stereo PCM16 with correct RIFF metadata", () => {
  const buffer = encodeStereoPcm16Wav(new Float32Array([-1, 0.5]), new Float32Array([1, -0.5]), 48000);
  const view = new DataView(buffer);
  assert.equal(buffer.byteLength, 52);
  assert.equal(ascii(view, 0, 4), "RIFF");
  assert.equal(view.getUint32(4, true), 44);
  assert.equal(ascii(view, 8, 4), "WAVE");
  assert.equal(view.getUint16(22, true), 2);
  assert.equal(view.getUint32(24, true), 48000);
  assert.equal(view.getUint32(28, true), 192000);
  assert.equal(view.getUint16(32, true), 4);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(ascii(view, 36, 4), "data");
  assert.equal(view.getUint32(40, true), 8);
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(46, true), 32767);
  assert.equal(view.getInt16(48, true), 16384);
  assert.equal(view.getInt16(50, true), -16384);
});

test("clips out-of-range values and rejects invalid channel data", () => {
  const view = new DataView(encodeStereoPcm16Wav(new Float32Array([-2]), new Float32Array([2]), 44100));
  assert.equal(view.getInt16(44, true), -32768);
  assert.equal(view.getInt16(46, true), 32767);
  assert.throws(() => encodeStereoPcm16Wav(new Float32Array([0]), new Float32Array(), 44100), /equal lengths/);
  assert.throws(() => encodeStereoPcm16Wav(new Float32Array([NaN]), new Float32Array([0]), 44100), /must be finite/);
  assert.throws(() => encodeStereoPcm16Wav(new Float32Array([0]), new Float32Array([0]), 0), /sampleRate/);
});
