const DEFAULTS = Object.freeze({
  speedOfSound: 343.0,
  sampleRate: 48000,
  durationSeconds: 1.0,
  maxOrder: 4,
  minDistance: 0.05
});

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
}

function validateVector(v, name) {
  if (!Array.isArray(v) || v.length !== 3) throw new TypeError(`${name} must contain three coordinates`);
  v.forEach((x, i) => finite(x, `${name}[${i}]`));
}

function validateRoom(room, source, receiver, absorption, options) {
  validateVector(room, "room");
  validateVector(source, "source");
  validateVector(receiver, "receiver");
  room.forEach((length, i) => {
    if (length <= 0) throw new RangeError("Room dimensions must be positive");
    if (source[i] <= 0 || source[i] >= length || receiver[i] <= 0 || receiver[i] >= length) {
      throw new RangeError("Source and receiver must lie strictly inside the room");
    }
  });
  if (!absorption || typeof absorption !== "object") throw new TypeError("absorption must define six wall coefficients");
  for (const key of ["xMin", "xMax", "yMin", "yMax", "zMin", "zMax"]) {
    finite(absorption[key], key);
    if (absorption[key] < 0 || absorption[key] > 1) throw new RangeError(`${key} must be between 0 and 1`);
  }
  finite(options.speedOfSound, "speedOfSound");
  finite(options.sampleRate, "sampleRate");
  finite(options.durationSeconds, "durationSeconds");
  finite(options.maxOrder, "maxOrder");
  finite(options.minDistance, "minDistance");
  if (options.speedOfSound <= 0 || options.sampleRate <= 0 || options.durationSeconds <= 0 || options.minDistance <= 0) {
    throw new RangeError("Speed, sample rate, duration and minimum distance must be positive");
  }
  if (!Number.isInteger(options.maxOrder) || options.maxOrder < 0 || options.maxOrder > 12) {
    throw new RangeError("maxOrder must be an integer from 0 to 12");
  }
  if (options.durationSeconds * options.sampleRate > 10_000_000) throw new RangeError("Impulse response exceeds the 10-million-sample safety limit");
}

function axisImage(source, length, n) {
  return n * length + (Math.abs(n) % 2 === 0 ? source : length - source);
}

function axisWallFactor(n, lowAlpha, highAlpha) {
  let factor = 1;
  const count = Math.abs(n);
  for (let hit = 0; hit < count; hit++) {
    const firstIsHigh = n > 0;
    const isHigh = hit % 2 === 0 ? firstIsHigh : !firstIsHigh;
    factor *= Math.sqrt(1 - (isHigh ? highAlpha : lowAlpha));
  }
  return factor;
}

/**
 * Deterministic 3-D shoebox image-source response.
 * Absorption values are energy fractions; returned path amplitudes are pressure amplitudes.
 * The 1/r spreading convention is relative to the direct-path distance.
 * Only arrivals whose complete linear-interpolation support fits in the response
 * buffer are included; late arrivals are omitted rather than partially deposited.
 */
export function calculateImpulseResponse(room, source, receiver, absorption, inputOptions = {}) {
  const options = { ...DEFAULTS, ...inputOptions };
  validateRoom(room, source, receiver, absorption, options);
  const [lx, ly, lz] = room;
  const [sx, sy, sz] = source;
  const [rx, ry, rz] = receiver;
  const sampleCount = Math.ceil(options.durationSeconds * options.sampleRate);
  const response = new Float32Array(sampleCount);
  const paths = [];
  const directDistance = Math.hypot(sx - rx, sy - ry, sz - rz);
  // Normalize relative spreading against the same finite reference distance.
  // This keeps the response finite and the direct-path amplitude at unity even
  // when source and receiver coincide in a deliberately degenerate test case.
  const referenceDistance = Math.max(directDistance, options.minDistance);

  for (let nx = -options.maxOrder; nx <= options.maxOrder; nx++) {
    for (let ny = -options.maxOrder; ny <= options.maxOrder; ny++) {
      for (let nz = -options.maxOrder; nz <= options.maxOrder; nz++) {
        const order = Math.abs(nx) + Math.abs(ny) + Math.abs(nz);
        if (order > options.maxOrder) continue;
        const image = [
          axisImage(sx, lx, nx),
          axisImage(sy, ly, ny),
          axisImage(sz, lz, nz)
        ];
        const distance = Math.hypot(image[0] - rx, image[1] - ry, image[2] - rz);
        const arrivalSeconds = distance / options.speedOfSound;
        const samplePosition = arrivalSeconds * options.sampleRate;

        // A fractional arrival needs both floor(q) and floor(q)+1.
        // Exclude the whole path if either tap would fall outside the finite buffer.
        if (samplePosition > sampleCount - 1) continue;

        const wallFactor =
          axisWallFactor(nx, absorption.xMin, absorption.xMax) *
          axisWallFactor(ny, absorption.yMin, absorption.yMax) *
          axisWallFactor(nz, absorption.zMin, absorption.zMax);
        const amplitude = wallFactor * referenceDistance / Math.max(distance, options.minDistance);
        const path = { image, order, distance, arrivalSeconds, samplePosition, amplitude };
        paths.push(path);

        const lo = Math.floor(samplePosition);
        const fraction = samplePosition - lo;
        response[lo] += amplitude * (1 - fraction);
        if (fraction > 0) response[lo + 1] += amplitude * fraction;
      }
    }
  }
  paths.sort((a, b) => a.arrivalSeconds - b.arrivalSeconds || a.order - b.order);
  return { response, paths, sampleRate: options.sampleRate, durationSeconds: options.durationSeconds };
}

export function estimateSabineT60(room, absorption) {
  validateVector(room, "room");
  if (room.some(x => x <= 0)) throw new RangeError("Room dimensions must be positive");
  const [x, y, z] = room;
  const areas = {
    xMin: y * z, xMax: y * z,
    yMin: x * z, yMax: x * z,
    zMin: x * y, zMax: x * y
  };
  let equivalentAbsorptionArea = 0;
  for (const key of Object.keys(areas)) {
    finite(absorption?.[key], key);
    if (absorption[key] < 0 || absorption[key] > 1) throw new RangeError(`${key} must be between 0 and 1`);
    equivalentAbsorptionArea += areas[key] * absorption[key];
  }
  if (equivalentAbsorptionArea === 0) return Infinity;
  return 0.161 * x * y * z / equivalentAbsorptionArea;
}

export const DEFAULT_ABSORPTION = Object.freeze({
  xMin: 0.2, xMax: 0.2, yMin: 0.2, yMax: 0.2, zMin: 0.2, zMax: 0.2
});
