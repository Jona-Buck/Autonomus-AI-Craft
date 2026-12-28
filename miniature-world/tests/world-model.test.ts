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
import { validateWorldMap } from "../src/world/validation";
import { generateWorldMap } from "../src/world/map-generator";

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


describe("world map validation", () => {
  it("accepts a structurally valid starter map", () => {
    expect(() => validateWorldMap(makeMap())).not.toThrow();
  });

  it("rejects dimensions outside the supported integer range", () => {
    const tooSmall = { ...makeMap(), width: 7 };
    const tooLarge = { ...makeMap(), height: 129 };
    const fractional = { ...makeMap(), width: 8.5 };
    expect(() => validateWorldMap(tooSmall)).toThrow();
    expect(() => validateWorldMap(tooLarge)).toThrow();
    expect(() => validateWorldMap(fractional)).toThrow();
  });

  it("rejects invalid seeds and unsupported generator versions", () => {
    expect(() => validateWorldMap({ ...makeMap(), seed: -1 })).toThrow();
    expect(() => validateWorldMap({ ...makeMap(), seed: 0x1_0000_0000 })).toThrow();
    expect(() => validateWorldMap({ ...makeMap(), generatorVersion: 999 })).toThrow();
  });

  it("rejects missing cells and cells in the wrong row-major position", () => {
    const missing = makeMap();
    expect(() => validateWorldMap({ ...missing, cells: missing.cells.slice(1) })).toThrow();

    const reordered = makeMap();
    const cells = [...reordered.cells];
    [cells[10], cells[11]] = [cells[11], cells[10]];
    expect(() => validateWorldMap({ ...reordered, cells })).toThrow(/row-major/);
  });

  it("rejects invalid terrain names and out-of-range elevations", () => {
    const base = makeMap();
    const invalidTerrain = [...base.cells];
    invalidTerrain[10] = { ...invalidTerrain[10], terrain: "lava" as never };
    expect(() => validateWorldMap({ ...base, cells: invalidTerrain })).toThrow();

    const invalidElevation = [...base.cells];
    invalidElevation[10] = { ...invalidElevation[10], elevation: Number.NaN };
    expect(() => validateWorldMap({ ...base, cells: invalidElevation })).toThrow();

    const highElevation = [...base.cells];
    highElevation[10] = { ...highElevation[10], elevation: 1.1 };
    expect(() => validateWorldMap({ ...base, cells: highElevation })).toThrow();
  });

  it("rejects inconsistent terrain passability and buildability flags", () => {
    const base = makeMap();
    const waterWalkable = [...base.cells];
    waterWalkable[0] = { ...waterWalkable[0], walkable: true };
    expect(() => validateWorldMap({ ...base, cells: waterWalkable })).toThrow(/water/);

    const rockBuildable = [...base.cells];
    rockBuildable[1] = { ...rockBuildable[1], buildable: true };
    expect(() => validateWorldMap({ ...base, cells: rockBuildable })).toThrow();

    const grassOnImpassable = [...base.cells];
    grassOnImpassable[10] = { ...grassOnImpassable[10], walkable: false, buildable: true };
    expect(() => validateWorldMap({ ...base, cells: grassOnImpassable })).toThrow(/buildable/);
  });

  it("requires a valid, walkable and buildable settlement origin", () => {
    const base = makeMap();
    expect(() => validateWorldMap({ ...base, settlementOrigin: { x: 8, y: 3 } })).toThrow();
    expect(() => validateWorldMap({ ...base, settlementOrigin: { x: 0, y: 0 } })).toThrow();
    expect(() => validateWorldMap({ ...base, settlementOrigin: { x: 3.5, y: 3 } })).toThrow();
  });
});


describe("seeded world map generation", () => {
  it("creates a complete, valid 48×48 map with a safe settlement origin", () => {
    const map = generateWorldMap(1847);
    expect(map.width).toBe(48);
    expect(map.height).toBe(48);
    expect(map.cells).toHaveLength(48 * 48);
    expect(() => validateWorldMap(map)).not.toThrow();
    expect(isWalkable(map, map.settlementOrigin)).toBe(true);
    expect(isBuildable(map, map.settlementOrigin)).toBe(true);
  });

  it("generates exactly the same map for the same seed", () => {
    const first = generateWorldMap(12345);
    const second = generateWorldMap(12345);
    expect(first).toEqual(second);
  });

  it("changes the generated world when the seed changes", () => {
    expect(generateWorldMap(12345)).not.toEqual(generateWorldMap(54321));
  });

  it("contains multiple terrain regions rather than a uniform flat grid", () => {
    const map = generateWorldMap(1847);
    const terrainTypes = new Set(map.cells.map((cell) => cell.terrain));
    expect(terrainTypes.size).toBeGreaterThanOrEqual(3);
    expect(map.cells.some((cell) => cell.terrain === "water")).toBe(true);
    expect(map.cells.some((cell) => cell.terrain === "grass" && cell.buildable)).toBe(true);
  });

  it("supports bounded custom dimensions and rejects invalid generation requests", () => {
    expect(generateWorldMap(7, 8, 12).cells).toHaveLength(96);
    expect(() => generateWorldMap(-1)).toThrow();
    expect(() => generateWorldMap(1, 7, 8)).toThrow();
    expect(() => generateWorldMap(1, 8, 129)).toThrow();
  });
});
