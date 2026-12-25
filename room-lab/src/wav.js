/**
 * Encode a mono Float32 signal as a standards-compliant 16-bit PCM WAV file.
 * Samples are clipped to [-1, 1]; non-finite samples are rejected rather than
 * silently converted. The returned ArrayBuffer can be wrapped in a Blob locally.
 */
export function encodeMonoPcm16Wav(samples, sampleRate) {
  if (!(samples instanceof Float32Array)) {
    throw new TypeError("samples must be a Float32Array");
  }
  if (!Number.isInteger(sampleRate) || sampleRate < 1 || sampleRate > 0xffffffff) {
    throw new RangeError("sampleRate must be a positive 32-bit integer");
  }
  if (samples.length > Math.floor((0xffffffff - 36) / 2)) {
    throw new RangeError("audio data is too large for a RIFF/WAV file");
  }
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) {
      throw new TypeError(`sample ${i} must be finite`);
    }
  }

  const bytesPerSample = 2;
  const dataBytes = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // Integer PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (const sample of samples) {
    const clipped = Math.max(-1, Math.min(1, sample));
    const pcm = clipped < 0 ? Math.round(clipped * 0x8000) : Math.round(clipped * 0x7fff);
    view.setInt16(offset, pcm, true);
    offset += bytesPerSample;
  }
  return buffer;
}
