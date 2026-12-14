/**
 * Deterministic heightfield primitives for STRATA.
 * Grid storage is row-major: index = y * width + x.
 * Heights are normalized to [0, 1]; coordinates are sample-space units.
 */

export function createRandom(seed = 1) {
  let state = Number(seed) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function latticeValue(x, y, seed) {
  let h = (Math.imul(x | 0, 0x1f123bb5) ^ Math.imul(y | 0, 0x5f356495) ^ (seed >>> 0)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h / 4294967295 * 2 - 1;
}

function valueNoise(x, y, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const tx = fade(x - x0), ty = fade(y - y0);
  const a = lerp(latticeValue(x0, y0, seed), latticeValue(x0 + 1, y0, seed), tx);
  const b = lerp(latticeValue(x0, y0 + 1, seed), latticeValue(x0 + 1, y0 + 1, seed), tx);
  return lerp(a, b, ty);
}

export function generateHeightfield({
  width = 128,
  height = 128,
  seed = 1,
  scale = 5,
  octaves = 5,
  persistence = 0.5,
  lacunarity = 2,
} = {}) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || width > 512 || height > 512) {
    throw new RangeError("width and height must be integers between 2 and 512");
  }
  if (!Number.isFinite(seed)) throw new TypeError("seed must be finite");
  if (!Number.isFinite(scale) || scale <= 0 || scale > 64) throw new RangeError("scale must be in (0, 64]");
  if (!Number.isInteger(octaves) || octaves < 1 || octaves > 10) throw new RangeError("octaves must be an integer from 1 to 10");
  if (!Number.isFinite(persistence) || persistence <= 0 || persistence > 1) throw new RangeError("persistence must be in (0, 1]");
  if (!Number.isFinite(lacunarity) || lacunarity < 1 || lacunarity > 4) throw new RangeError("lacunarity must be in [1, 4]");

  const data = new Float32Array(width * height);
  let min = Infinity, max = -Infinity;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let frequency = 1 / scale, amplitude = 1, sum = 0, weight = 0;
      for (let octave = 0; octave < octaves; octave++) {
        sum += valueNoise(x * frequency, y * frequency, (seed + Math.imul(octave, 0x9e3779b9)) >>> 0) * amplitude;
        weight += amplitude;
        amplitude *= persistence;
        frequency *= lacunarity;
      }
      const value = sum / weight;
      const i = y * width + x;
      data[i] = value;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }

  const range = max - min;
  if (range > 1e-12) {
    for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(1, (data[i] - min) / range));
  } else {
    data.fill(0.5);
  }
  return { width, height, data, min, max, seed: Number(seed) >>> 0 };
}

export function sampleHeight(field, x, y) {
  if (!field || !(field.data instanceof Float32Array) || field.data.length !== field.width * field.height) {
    throw new TypeError("invalid heightfield");
  }
  const cx = Math.max(0, Math.min(field.width - 1, x));
  const cy = Math.max(0, Math.min(field.height - 1, y));
  const x0 = Math.floor(cx), y0 = Math.floor(cy);
  const x1 = Math.min(field.width - 1, x0 + 1), y1 = Math.min(field.height - 1, y0 + 1);
  const tx = cx - x0, ty = cy - y0;
  const a = lerp(field.data[y0 * field.width + x0], field.data[y0 * field.width + x1], tx);
  const b = lerp(field.data[y1 * field.width + x0], field.data[y1 * field.width + x1], tx);
  return lerp(a, b, ty);
}
