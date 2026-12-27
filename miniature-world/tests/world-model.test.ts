import { describe, expect, it } from "vitest";
import {
  BUILDING_TYPES,
  MAP_GENERATOR_VERSION,
  NEED_TYPES,
  RESOURCE_TYPES,
  TERRAIN_TYPES,
  cellIndex,
  getCellAt,
  isBuildable,
  isBuildingType,
  isGridPosition,
  isInsideMap,
  isResourceType,
  isTerrainType,
  isWalkable,
  type GridCell,
  type WorldMap
} from "../src/world/model";

function makeMap(): WorldMap {
  const width = 8;
  const height = 8;
  const cells: GridCell[] = Array.from({ length: width * height }, (_, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    if (x === 0 && y === 0) {
      return { x, y, elevation: 0.1, terrain: "water", walkable: false, buildable: false };
    }
    if (x === 1 && y === 0) {
      return { x, y, elevation: 0.8, terrain: "rock", walkable: false, buildable: false };
    }
    return { x, y, elevation: 0.5, terrain: "grass", walkable: true, buildable: true };
  });
  return {
    generatorVersion: MAP_GENERATOR_VERSION,
    seed: 1847,
    width,
    height,
    cells,
    settlementOrigin: { x: 3, y: 3 }
  };
}

describe("world domain model helpers", () => {
  it("defines the V1 terrain, resource, need, and building vocabularies", () => {
    expect(TERRAIN_TYPES).toEqual(["grass", "forest", "water", "rock", "sand"]);
    expect(RESOURCE_TYPES).toEqual(["food", "wood", "stone", "water"]);
    expect(NEED_TYPES).toEqual(["hunger", "energy", "community", "shelter", "belonging"]);
    expect(BUILDING_TYPES).toEqual(["shelter", "storage", "gathering-hall", "well", "firepit"]);
  });

  it("uses a stable row-major cell index", () => {
    const map = makeMap();
    expect(cellIndex(map, { x: 3, y: 4 })).toBe(35);
    expect(() => cellIndex(map, { x: 8, y: 4 })).toThrow(RangeError);
  });

  it("recognizes map bounds without accepting negative or fractional coordinates", () => {
    const map = makeMap();
    expect(isInsideMap(map, { x: 0, y: 0 })).toBe(true);
    expect(isInsideMap(map, { x: 7, y: 7 })).toBe(true);
    expect(isInsideMap(map, { x: 8, y: 7 })).toBe(false);
    expect(isInsideMap(map, { x: -1, y: 2 })).toBe(false);
    expect(isInsideMap(map, { x: 1.5, y: 2 })).toBe(false);
    expect(isGridPosition({ x: 1, y: 2 })).toBe(true);
    expect(isGridPosition({ x: Number.NaN, y: 2 })).toBe(false);
    expect(isGridPosition({ x: -1, y: 2 })).toBe(false);
    expect(isGridPosition(null)).toBe(false);
  });

  it("returns cells only for coordinates inside the map", () => {
    const map = makeMap();
    expect(getCellAt(map, { x: 2, y: 3 })).toMatchObject({
      x: 2,
      y: 3,
      terrain: "grass"
    });
    expect(getCellAt(map, { x: 8, y: 3 })).toBeNull();
  });

  it("uses cell passability and buildability as explicit domain rules", () => {
    const map = makeMap();
    expect(isWalkable(map, { x: 3, y: 3 })).toBe(true);
    expect(isWalkable(map, { x: 0, y: 0 })).toBe(false);
    expect(isWalkable(map, { x: 1, y: 0 })).toBe(false);
    expect(isBuildable(map, { x: 3, y: 3 })).toBe(true);
    expect(isBuildable(map, { x: 0, y: 0 })).toBe(false);
    expect(isBuildable(map, { x: 9, y: 9 })).toBe(false);
  });

  it("keeps runtime type guards closed over the declared vocabularies", () => {
    expect(isTerrainType("grass")).toBe(true);
    expect(isTerrainType("lava")).toBe(false);
    expect(isResourceType("wood")).toBe(true);
    expect(isResourceType("gold")).toBe(false);
    expect(isBuildingType("shelter")).toBe(true);
    expect(isBuildingType("castle")).toBe(false);
  });
});
