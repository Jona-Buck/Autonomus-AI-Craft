import { SeededRandom } from "../core/random";
import {
  MAP_GENERATOR_VERSION,
  MAX_MAP_SIZE,
  MIN_MAP_SIZE,
  type GridCell,
  type GridPosition,
  type WorldMap
} from "./model";
import { validateWorldMap } from "./validation";

export const DEFAULT_MAP_SIZE = 48;
const NOISE_GRID_SIZE = 9;

function smoothstep(value: number): number {
  return value * value * (3 - 2 * value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createNoiseGrid(random: SeededRandom): number[][] {
  return Array.from({ length: NOISE_GRID_SIZE }, () =>
    Array.from({ length: NOISE_GRID_SIZE }, () => random.next())
  );
}

/** Bilinear value noise with smooth interpolation and no runtime randomness. */
function sampleNoise(grid: readonly (readonly number[])[], u: number, v: number): number {
  const gx = u * (NOISE_GRID_SIZE - 1);
  const gy = v * (NOISE_GRID_SIZE - 1);
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(NOISE_GRID_SIZE - 1, x0 + 1);
  const y1 = Math.min(NOISE_GRID_SIZE - 1, y0 + 1);
  const tx = smoothstep(gx - x0);
  const ty = smoothstep(gy - y0);
  const top = grid[y0][x0] * (1 - tx) + grid[y0][x1] * tx;
  const bottom = grid[y1][x0] * (1 - tx) + grid[y1][x1] * tx;
  return top * (1 - ty) + bottom * ty;
}

function terrainFor(elevation: number, vegetationNoise: number): GridCell["terrain"] {
  if (elevation < 0.39) return "water";
  if (elevation < 0.47) return "sand";
  if (elevation > 0.84) return "rock";
  if (elevation < 0.79 && vegetationNoise > 0.48) return "forest";
  return "grass";
}

function chooseSettlementOrigin(cells: readonly GridCell[], width: number, height: number): GridPosition {
  const centerX = (width - 1) / 2;
  const centerY = (height - 1) / 2;
  let best: GridCell | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const cell of cells) {
    if (!cell.walkable || !cell.buildable) continue;
    const dx = cell.x - centerX;
    const dy = cell.y - centerY;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      best = cell;
      bestDistance = distance;
    }
  }

  if (!best) {
    throw new Error("Generated map has no valid settlement origin");
  }
  return { x: best.x, y: best.y };
}

/**
 * Creates a reproducible island/valley map from a 32-bit seed.
 * The 48×48 default keeps V1 deliberately compact while supporting tests
 * and custom maps from 8×8 to 128×128.
 */
export function generateWorldMap(
  seed: number,
  width = DEFAULT_MAP_SIZE,
  height = DEFAULT_MAP_SIZE
): WorldMap {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("Map seed must be an unsigned 32-bit integer");
  }
  if (!Number.isSafeInteger(width) || width < MIN_MAP_SIZE || width > MAX_MAP_SIZE) {
    throw new RangeError(`Map width must be an integer from ${MIN_MAP_SIZE} to ${MAX_MAP_SIZE}`);
  }
  if (!Number.isSafeInteger(height) || height < MIN_MAP_SIZE || height > MAX_MAP_SIZE) {
    throw new RangeError(`Map height must be an integer from ${MIN_MAP_SIZE} to ${MAX_MAP_SIZE}`);
  }

  const random = new SeededRandom(seed);
  const noise = createNoiseGrid(random);
  const elevations: number[][] = [];
  const terrainNoise: number[][] = [];

  for (let y = 0; y < height; y += 1) {
    const rowElevations: number[] = [];
    const rowNoise: number[] = [];
    const v = y / (height - 1);

    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const radialDistance = Math.sqrt(dx * dx * 0.82 + dy * dy * 0.82);
      const broadNoise = sampleNoise(noise, u, v);
      const microVariation = (random.next() - 0.5) * 0.025;
      const elevation = clamp(
        0.42 + (0.88 - radialDistance) * 0.48 +
        (broadNoise - 0.5) * 0.15 + microVariation,
        0,
        1
      );
      rowElevations.push(elevation);
      rowNoise.push(broadNoise);
    }
    elevations.push(rowElevations);
    terrainNoise.push(rowNoise);
  }

  // A small, gently flattened meadow ensures the first settlement has
  // a guaranteed valid location and a coherent starter building area.
  const cells: GridCell[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = (x - (width - 1) / 2) / width;
      const dy = (y - (height - 1) / 2) / height;
      const inStarterMeadow = dx * dx + dy * dy < 0.012;
      const elevation = inStarterMeadow
        ? clamp(0.72 + (terrainNoise[y][x] - 0.5) * 0.035, 0.68, 0.76)
        : elevations[y][x];
      const terrain = inStarterMeadow
        ? "grass"
        : terrainFor(elevation, terrainNoise[y][x]);

      const left = elevations[y][Math.max(0, x - 1)];
      const right = elevations[y][Math.min(width - 1, x + 1)];
      const up = elevations[Math.max(0, y - 1)][x];
      const down = elevations[Math.min(height - 1, y + 1)][x];
      const slope = Math.max(
        Math.abs(elevation - left),
        Math.abs(elevation - right),
        Math.abs(elevation - up),
        Math.abs(elevation - down)
      );
      const walkable = terrain !== "water" && terrain !== "rock";
      const buildable = terrain === "grass" && (inStarterMeadow || slope < 0.085);

      cells.push({ x, y, elevation, terrain, walkable, buildable });
    }
  }

  const map: WorldMap = {
    generatorVersion: MAP_GENERATOR_VERSION,
    seed,
    width,
    height,
    cells,
    settlementOrigin: chooseSettlementOrigin(cells, width, height)
  };

  validateWorldMap(map);
  return map;
}
