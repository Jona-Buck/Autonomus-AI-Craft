import test from "node:test";
import assert from "node:assert/strict";
import { encodeStereoPcm16Wav } from "../spatial-audio/core/wav.js";

test("rejects a stereo sample rate whose byte rate overflows the RIFF uint32 field", () => {
  const empty = new Float32Array();
  assert.throws(
    () => encodeStereoPcm16Wav(empty, empty, 0x40000000),
    /byte rate that exceeds RIFF\/WAV limits/
  );
});

test("accepts the highest stereo sample rate whose byte rate fits RIFF uint32", () => {
  const empty = new Float32Array();
  const view = new DataView(encodeStereoPcm16Wav(empty, empty, 0x3fffffff));
  assert.equal(view.getUint32(24, true), 0x3fffffff);
  assert.equal(view.getUint32(28, true), 0xfffffffc);
});
