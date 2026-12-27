import {
  MAP_GENERATOR_VERSION,
  MAX_MAP_SIZE,
  MIN_MAP_SIZE,
  isGridPosition,
  isTerrainType,
  type GridCell,
  type GridPosition,
  type WorldMap
} from "./model";

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function readPosition(value: unknown, fieldName: string): GridPosition {
  if (!isGridPosition(value)) {
    throw new TypeError(`${fieldName} must contain non-negative integer x/y coordinates`);
  }
  return value;
}

function validateCell(value: unknown, index: number, width: number): asserts value is GridCell {
  if (!isRecord(value)) {
    throw new TypeError(`Map cell ${index} must be a plain object`);
  }

  const expectedX = index % width;
  const expectedY = Math.floor(index / width);
  if (value.x !== expectedX || value.y !== expectedY) {
    throw new RangeError(`Map cell ${index} is not in canonical row-major position`);
  }
  if (typeof value.elevation !== "number" ||
      !Number.isFinite(value.elevation) ||
      value.elevation < 0 ||
      value.elevation > 1) {
    throw new RangeError(`Map cell ${index} elevation must be finite and between 0 and 1`);
  }
  if (!isTerrainType(value.terrain)) {
    throw new TypeError(`Map cell ${index} has an unsupported terrain type`);
  }
  if (typeof value.walkable !== "boolean" || typeof value.buildable !== "boolean") {
    throw new TypeError(`Map cell ${index} walkable/buildable flags must be booleans`);
  }

  if (value.buildable && !value.walkable) {
    throw new RangeError(`Map cell ${index} cannot be buildable when it is not walkable`);
  }
  if (value.terrain === "water" && (value.walkable || value.buildable)) {
    throw new RangeError(`Map cell ${index} water must not be walkable or buildable`);
  }
  if (value.terrain === "rock" && (value.walkable || value.buildable)) {
    throw new RangeError(`Map cell ${index} rock must not be walkable or buildable in V1`);
  }
  if (value.buildable && value.terrain !== "grass") {
    throw new RangeError(`Map cell ${index} only grass terrain may be buildable in V1`);
  }
}

/**
 * Validates all structural and gameplay invariants for a world map.
 * This is the single boundary used by generation, loading and test fixtures.
 */
export function validateWorldMap(input: unknown): asserts input is WorldMap {
  if (!isRecord(input)) {
    throw new TypeError("World map must be a plain object");
  }

  if (input.generatorVersion !== MAP_GENERATOR_VERSION) {
    throw new RangeError("Unsupported map generator version");
  }
  if (!Number.isSafeInteger(input.seed) ||
      (input.seed as number) < 0 ||
      (input.seed as number) > 0xffffffff) {
    throw new RangeError("Map seed must be an unsigned 32-bit integer");
  }
  if (!Number.isSafeInteger(input.width) ||
      (input.width as number) < MIN_MAP_SIZE ||
      (input.width as number) > MAX_MAP_SIZE) {
    throw new RangeError(`Map width must be an integer from ${MIN_MAP_SIZE} to ${MAX_MAP_SIZE}`);
  }
  if (!Number.isSafeInteger(input.height) ||
      (input.height as number) < MIN_MAP_SIZE ||
      (input.height as number) > MAX_MAP_SIZE) {
    throw new RangeError(`Map height must be an integer from ${MIN_MAP_SIZE} to ${MAX_MAP_SIZE}`);
  }
  if (!Array.isArray(input.cells)) {
    throw new TypeError("Map cells must be an array");
  }

  const width = input.width as number;
  const height = input.height as number;
  if (input.cells.length !== width * height) {
    throw new RangeError("Map cell count must equal width × height");
  }

  for (let index = 0; index < input.cells.length; index += 1) {
    validateCell(input.cells[index], index, width);
  }

  const origin = readPosition(input.settlementOrigin, "Settlement origin");
  if (origin.x >= width || origin.y >= height) {
    throw new RangeError("Settlement origin must be inside the map");
  }
  const originCell = input.cells[origin.y * width + origin.x] as GridCell;
  if (!originCell.walkable || !originCell.buildable) {
    throw new RangeError("Settlement origin must be on walkable, buildable terrain");
  }
}
