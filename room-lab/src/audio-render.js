import { convolveMono } from "./convolution.js";

/**
 * Render a deterministic sine test tone through a mono impulse response.
 * A short cosine fade avoids discontinuities. Peak limiting is transparent
 * scalar normalization; it does not emulate an analogue compressor.
 */
export function renderRoomTone({
  impulseResponse, sampleRate, frequency = 440, duration = 2,
  wet = 1, peakLimit = 0.95
}) {
  if (!(impulseResponse instanceof Float32Array) || impulseResponse.length === 0) {
    throw new TypeError("A non-empty Float32 impulse response is required.");
  }
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) {
    throw new RangeError("Sample rate must be an integer between 8000 and 192000 Hz.");
  }
  if (!Number.isFinite(frequency) || frequency < 20 || frequency >= sampleRate / 2) {
    throw new RangeError("Frequency must be at least 20 Hz and below Nyquist.");
  }
  if (!Number.isFinite(duration) || duration <= 0 || duration > 10) {
    throw new RangeError("Duration must be greater than 0 and at most 10 seconds.");
  }
  if (!Number.isFinite(peakLimit) || peakLimit <= 0 || peakLimit > 1) {
    throw new RangeError("Peak limit must be greater than 0 and at most 1.");
  }
  const toneLength = Math.floor(sampleRate * duration);
  if (toneLength < 2) throw new RangeError("Tone duration is too short.");
  const tone = new Float32Array(toneLength);
  const fadeLength = Math.min(Math.floor(sampleRate * 0.01), Math.floor(toneLength / 2));
  for (let i = 0; i < toneLength; i++) {
    let envelope = 1;
    if (fadeLength > 0 && i < fadeLength) {
      envelope = 0.5 - 0.5 * Math.cos(Math.PI * i / fadeLength);
    } else if (fadeLength > 0 && i >= toneLength - fadeLength) {
      envelope = 0.5 - 0.5 * Math.cos(Math.PI * (toneLength - 1 - i) / fadeLength);
    }
    tone[i] = Math.sin(2 * Math.PI * frequency * i / sampleRate) * envelope * 0.25;
  }
  const rendered = convolveMono(tone, impulseResponse, { wet });
  let peak = 0;
  for (const sample of rendered) peak = Math.max(peak, Math.abs(sample));
  const gain = peak > peakLimit ? peakLimit / peak : 1;
  if (gain !== 1) {
    for (let i = 0; i < rendered.length; i++) rendered[i] *= gain;
  }
  return Object.freeze({ samples: rendered, sampleRate, frequency, duration,
    wet, peakBeforeNormalization: peak, normalizationGain: gain });
}
