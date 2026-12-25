const cache = new WeakMap();
const MAX_CACHED_WINDOWS_PER_BUFFER = 64;

/**
 * Return cached absolute-peak samples for a decoded AudioBuffer window.
 * Work is performed once per buffer/window/resolution, never per animation frame.
 */
export function waveformPeaks(buffer, { sourceIn = 0, sourceOut = buffer?.duration, buckets = 160 } = {}) {
  if (!buffer || !Number.isFinite(buffer.duration) || !Number.isFinite(buffer.sampleRate) ||
      !Number.isInteger(buffer.numberOfChannels) || typeof buffer.getChannelData !== "function") {
    throw new TypeError("buffer must be a decoded AudioBuffer");
  }
  if (!Number.isInteger(buckets) || buckets < 8 || buckets > 2048) {
    throw new RangeError("buckets must be an integer between 8 and 2048");
  }
  if (!Number.isFinite(sourceIn) || !Number.isFinite(sourceOut) ||
      sourceIn < 0 || sourceOut > buffer.duration || sourceOut <= sourceIn) {
    throw new RangeError("waveform source window is outside the buffer");
  }
  let windows = cache.get(buffer);
  if (!windows) { windows = new Map(); cache.set(buffer, windows); }
  const start = Math.min(buffer.length ?? Math.ceil(buffer.duration * buffer.sampleRate), Math.floor(sourceIn * buffer.sampleRate));
  const end = Math.min(buffer.length ?? Math.ceil(buffer.duration * buffer.sampleRate), Math.ceil(sourceOut * buffer.sampleRate));
  const key = `${start}:${end}:${buckets}`;
  if (windows.has(key)) {
    const cached = windows.get(key);
    windows.delete(key);
    windows.set(key, cached);
    return cached;
  }

  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  const peaks = new Float32Array(buckets);
  const span = end - start;
  for (let bucket = 0; bucket < buckets; bucket++) {
    const from = start + Math.floor(bucket * span / buckets);
    const to = Math.max(from + 1, start + Math.floor((bucket + 1) * span / buckets));
    let peak = 0;
    for (let frame = from; frame < Math.min(to, end); frame++) {
      for (const channel of channels) {
        const sample = Math.abs(channel[frame] ?? 0);
        if (Number.isFinite(sample) && sample > peak) peak = Math.min(1, sample);
      }
    }
    peaks[bucket] = peak;
  }
  windows.set(key, peaks);
  while (windows.size > MAX_CACHED_WINDOWS_PER_BUFFER) {
    windows.delete(windows.keys().next().value);
  }
  return peaks;
}

export function drawWaveform(canvas, buffer, sourceIn = 0, sourceOut = buffer.duration) {
  if (!canvas || typeof canvas.getContext !== "function") return false;
  const context = canvas.getContext("2d");
  if (!context) return false;
  const width = canvas.width || 240;
  const height = canvas.height || 36;
  const peaks = waveformPeaks(buffer, { sourceIn, sourceOut, buckets: width });
  const middle = height / 2;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#b9f1dc";
  for (let x = 0; x < peaks.length; x++) {
    const amplitude = Math.max(1, peaks[x] * (height * 0.43));
    context.fillRect(x, middle - amplitude, 1, amplitude * 2);
  }
  return true;
}
