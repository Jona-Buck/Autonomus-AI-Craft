import { createRandom } from "./heightfield.js";

/**
 * Simplified deterministic droplet erosion.
 * Heights are normalized [0,1]. Each droplet carries sediment; material
 * leaving the terrain is deposited at its last valid cell (closed boundary).
 */
export function erodeHydraulic(field, {
  seed = 1, droplets = 12000, maxSteps = 40,
  inertia = 0.25, capacity = 3, erosionRate = 0.25,
  depositionRate = 0.25, evaporation = 0.02, minSlope = 0.001,
} = {}) {
  if (!field || !(field.data instanceof Float32Array) ||
      !Number.isInteger(field.width) || !Number.isInteger(field.height) ||
      field.width < 2 || field.height < 2 ||
      field.data.length !== field.width * field.height) throw new TypeError("invalid heightfield");
  const bounded = (v, lo, hi, name) => {
    if (!Number.isFinite(v) || v < lo || v > hi) throw new RangeError(name + " out of range");
    return v;
  };
  bounded(seed, -2147483648, 4294967295, "seed");
  bounded(droplets, 1, 200000, "droplets");
  bounded(maxSteps, 1, 512, "maxSteps");
  bounded(inertia, 0, 0.95, "inertia");
  bounded(capacity, 0.01, 20, "capacity");
  bounded(erosionRate, 0, 1, "erosionRate");
  bounded(depositionRate, 0, 1, "depositionRate");
  bounded(evaporation, 0, 0.5, "evaporation");
  bounded(minSlope, 0, 0.1, "minSlope");

  const { width, height } = field;
  const terrain = Float64Array.from(field.data);
  for (const h of terrain) if (!Number.isFinite(h) || h < 0 || h > 1) throw new RangeError("heights must be finite and normalized");
  const random = createRandom(seed);
  let eroded = 0, deposited = 0, steps = 0;
  const initialMass = terrain.reduce((a, b) => a + b, 0);
  const dirs = [[-1,-1], [0,-1], [1,-1], [-1,0], [1,0], [-1,1], [0,1], [1,1]];

  for (let d = 0; d < droplets; d++) {
    let x = 1 + random() * (width - 2), y = 1 + random() * (height - 2);
    let dx = 0, dy = 0, water = 1, sediment = 0;
    for (let step = 0; step < maxSteps && water > 0.01; step++) {
      steps++;
      const ix = Math.max(0, Math.min(width - 1, Math.round(x)));
      const iy = Math.max(0, Math.min(height - 1, Math.round(y)));
      const index = iy * width + ix, current = terrain[index];
      let best = current, bx = ix, by = iy;
      for (const [ox, oy] of dirs) {
        const nx = ix + ox, ny = iy + oy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const h = terrain[ny * width + nx];
        if (h < best) { best = h; bx = nx; by = ny; }
      }
      const gx = bx - ix, gy = by - iy;
      dx = dx * inertia + gx * (1 - inertia);
      dy = dy * inertia + gy * (1 - inertia);
      const length = Math.hypot(dx, dy) || 1;
      dx /= length; dy /= length;
      const nextX = x + dx, nextY = y + dy;
      const nx = Math.max(0, Math.min(width - 1, Math.round(nextX)));
      const ny = Math.max(0, Math.min(height - 1, Math.round(nextY)));
      const nextIndex = ny * width + nx;
      const drop = current - terrain[nextIndex];
      const slope = Math.max(minSlope, Math.abs(drop));
      const desired = Math.max(0, Math.min(0.25, capacity * slope * water));
      if (sediment > desired || drop <= 0) {
        const amount = Math.min(sediment, drop <= 0 ? sediment * depositionRate : (sediment - desired) * depositionRate);
        terrain[index] += amount; sediment -= amount; deposited += amount;
      } else {
        const amount = Math.min(current, (desired - sediment) * erosionRate);
        terrain[index] -= amount; sediment += amount; eroded += amount;
      }
      x = nextX; y = nextY;
      if (nx === 0 || ny === 0 || nx === width - 1 || ny === height - 1 || drop <= 0) {
        terrain[index] += sediment; deposited += sediment; sediment = 0;
        break;
      }
      water *= 1 - evaporation;
    }
    if (sediment > 0) {
      const ix = Math.max(0, Math.min(width - 1, Math.round(x)));
      const iy = Math.max(0, Math.min(height - 1, Math.round(y)));
      terrain[iy * width + ix] += sediment; deposited += sediment;
    }
  }
  const data = Float32Array.from(terrain, h => Math.max(0, Math.min(1, h)));
  const finalMass = data.reduce((a, b) => a + b, 0);
  return {
    field: { width, height, data, seed: field.seed },
    stats: { droplets, steps, eroded, deposited, initialMass,
      finalMass, massDrift: finalMass - initialMass }
  };
}
