function validateChannel(channel, name) {
  if (!(channel instanceof Float32Array)) throw new TypeError(`${name} must be a Float32Array`);
  for (let index = 0; index < channel.length; index += 1) {
    if (!Number.isFinite(channel[index])) throw new TypeError(`${name} sample ${index} must be finite`);
  }
}
function writeAscii(view, offset, value) {
  for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
}

/** Encode two equally sized float channels as interleaved stereo PCM16 RIFF/WAVE. */
export function encodeStereoPcm16Wav(left, right, sampleRate) {
  validateChannel(left, "left");
  validateChannel(right, "right");
  if (left.length !== right.length) throw new RangeError("stereo channels must have equal lengths");
  if (!Number.isInteger(sampleRate) || sampleRate < 1 || sampleRate > 0xffffffff) {
    throw new RangeError("sampleRate must be a positive 32-bit integer");
  }
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample * 2;
  const byteRate = sampleRate * blockAlign;
  if (byteRate > 0xffffffff) {
    throw new RangeError("sampleRate produces a byte rate that exceeds RIFF/WAV limits");
  }
  const dataBytes = left.length * blockAlign;
  if (!Number.isSafeInteger(dataBytes) || dataBytes > 0xffffffff - 36) {
    throw new RangeError("audio data is too large for a RIFF/WAV file");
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
    let sample = Math.max(-1, Math.min(1, left[index]));
    view.setInt16(offset, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true);
    sample = Math.max(-1, Math.min(1, right[index]));
    view.setInt16(offset + 2, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true);
    offset += 4;
  }
  return buffer;
}
