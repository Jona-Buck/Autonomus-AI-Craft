const finite = (value, name) => {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
};

/**
 * Maps room-space coordinates into a padded 2D plan view.
 * The view is intentionally a projection, not a perspective renderer.
 */
export function projectRoom(room, source, receiver, width, height, padding = 24) {
  for (const [name, vector] of [["room", room], ["source", source], ["receiver", receiver]]) {
    if (!Array.isArray(vector) || vector.length !== 3) throw new TypeError(`${name} must contain three coordinates`);
    vector.forEach((v, i) => finite(v, `${name}[${i}]`));
  }
  finite(width, "width"); finite(height, "height"); finite(padding, "padding");
  if (room.some(v => v <= 0) || width <= 0 || height <= 0 || padding < 0 ||
      padding * 2 >= width || padding * 2 >= height) {
    throw new RangeError("Invalid room dimensions or drawing bounds");
  }
  for (const point of [source, receiver]) {
    if (point.some((v, i) => v < 0 || v > room[i])) throw new RangeError("Point lies outside room");
  }
  const scale = Math.min((width - 2 * padding) / room[0], (height - 2 * padding) / room[1]);
  const offsetX = (width - room[0] * scale) / 2;
  const offsetY = (height - room[1] * scale) / 2;
  const map = ([x, y]) => ({ x: offsetX + x * scale, y: offsetY + (room[1] - y) * scale });
  return {
    bounds: { x: offsetX, y: offsetY, width: room[0] * scale, height: room[1] * scale },
    source: map(source), receiver: map(receiver),
    scale, width, height
  };
}

/** Converts response samples to a bounded, renderer-independent waveform polyline. */
export function buildWaveform(response, width, height, options = {}) {
  if (!(response instanceof Float32Array) && !Array.isArray(response)) {
    throw new TypeError("response must be a Float32Array or number array");
  }
  finite(width, "width"); finite(height, "height");
  if (width <= 0 || height <= 0) throw new RangeError("Waveform dimensions must be positive");
  const { maxPoints = 1200, padding = 8 } = options;
  if (!Number.isInteger(maxPoints) || maxPoints < 2) throw new RangeError("maxPoints must be an integer >= 2");
  finite(padding, "padding");
  if (padding < 0 || padding * 2 >= height) throw new RangeError("Invalid waveform padding");
  if (response.length === 0) return [];
  let peak = 0;
  for (const value of response) {
    finite(value, "response sample");
    peak = Math.max(peak, Math.abs(value));
  }
  const count = Math.min(response.length, maxPoints);
  const mid = height / 2;
  const amplitudeScale = peak === 0 ? 0 : (height / 2 - padding) / peak;
  const points = [];
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * response.length / count);
    const end = Math.max(start + 1, Math.floor((i + 1) * response.length / count));
    let sample = 0;
    for (let j = start; j < Math.min(end, response.length); j++) {
      if (Math.abs(response[j]) > Math.abs(sample)) sample = response[j];
    }
    const x = count === 1 ? width / 2 : i * width / (count - 1);
    points.push({ x, y: mid - sample * amplitudeScale });
  }
  return points;
}
