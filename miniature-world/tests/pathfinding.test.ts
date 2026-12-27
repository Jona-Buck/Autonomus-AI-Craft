import { describe, expect, it } from "vitest";
import {
  MAP_GENERATOR_VERSION,
  type GridCell,
  type GridPosition,
  type TerrainType,
  type WorldMap
} from "../src/world/model";
import { findPath } from "../src/world/pathfinding";

type CellOverride = Partial<Pick<GridCell, "terrain" | "elevation" | "walkable" | "buildable">>;

function makeMap(
  width = 8,
  height = 8,
  overrides: ReadonlyMap<string, CellOverride> = new Map()
): WorldMap {
  const cells: GridCell[] = Array.from({ length: width * height }, (_, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    const override = overrides.get(`${x},${y}`);
    const terrain: TerrainType = override?.terrain ?? "grass";
    const walkable = override?.walkable ?? (terrain !== "water" && terrain !== "rock");
    const buildable = override?.buildable ?? (terrain === "grass");
    return {
      x,
      y,
      elevation: override?.elevation ?? 0.5,
      terrain,
      walkable,
      buildable
    };
  });

  return {
    generatorVersion: MAP_GENERATOR_VERSION,
    seed: 777,
    width,
    height,
    cells,
    settlementOrigin: { x: 1, y: 1 }
  };
}

function key(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function expectCardinalPath(path: readonly GridPosition[]): void {
  for (let index = 1; index < path.length; index += 1) {
    const distance =
      Math.abs(path[index].x - path[index - 1].x) +
      Math.abs(path[index].y - path[index - 1].y);
    expect(distance).toBe(1);
  }
}

describe("deterministic A-star pathfinding", () => {
  it("finds a shortest cardinal path on uniform open terrain", () => {
    const map = makeMap();
    const start = { x: 1, y: 1 };
    const goal = { x: 5, y: 4 };
    const result = findPath(map, start, goal);

    expect(result).not.toBeNull();
    expect(result!.positions[0]).toEqual(start);
    expect(result!.positions.at(-1)).toEqual(goal);
    expect(result!.positions).toHaveLength(8);
    expect(result!.totalCost).toBe(7);
    expectCardinalPath(result!.positions);
  });

  it("never moves diagonally or visits non-walkable cells", () => {
    const map = makeMap(8, 8, new Map([
      ["3,2", { terrain: "water", walkable: false, buildable: false }],
      ["3,3", { terrain: "rock", walkable: false, buildable: false }]
    ]));
    const result = findPath(map, { x: 1, y: 2 }, { x: 5, y: 2 });
    expect(result).not.toBeNull();
    expectCardinalPath(result!.positions);
    for (const position of result!.positions) {
      const cell = map.cells[position.y * map.width + position.x];
      expect(cell.walkable).toBe(true);
    }
  });

  it("routes through the only opening in a water barrier", () => {
    const overrides = new Map<string, CellOverride>();
    for (let y = 0; y < 8; y += 1) {
      if (y !== 6) overrides.set(`3,${y}`, {
        terrain: "water", walkable: false, buildable: false
      });
    }
    const map = makeMap(8, 8, overrides);
    const result = findPath(map, { x: 1, y: 1 }, { x: 5, y: 1 });
    expect(result).not.toBeNull();
    expect(result!.positions.some((position) => position.x === 3 && position.y === 6)).toBe(true);
    expect(result!.positions.filter((position) => position.x === 3).every((position) => position.y === 6))
      .toBe(true);
  });

  it("returns null when a complete impassable barrier separates the endpoints", () => {
    const overrides = new Map<string, CellOverride>();
    for (let y = 0; y < 8; y += 1) {
      overrides.set(`3,${y}`, {
        terrain: "water", walkable: false, buildable: false
      });
    }
    expect(findPath(makeMap(8, 8, overrides), { x: 1, y: 1 }, { x: 5, y: 1 })).toBeNull();
  });

  it("prefers a longer grass route over a shorter but expensive forest corridor", () => {
    const overrides = new Map<string, CellOverride>();
    for (let x = 2; x <= 5; x += 1) {
      overrides.set(`${x},3`, { terrain: "forest", walkable: true, buildable: false });
    }
    const result = findPath(makeMap(8, 8, overrides), { x: 1, y: 3 }, { x: 6, y: 3 });
    expect(result).not.toBeNull();
    expect(result!.positions.some((position) => position.y !== 3)).toBe(true);
    expect(result!.totalCost).toBe(7);
  });

  it("accounts for elevation changes in movement cost", () => {
    const overrides = new Map<string, CellOverride>();
    for (let x = 2; x <= 5; x += 1) {
      overrides.set(`${x},3`, { elevation: 1 });
    }
    const result = findPath(makeMap(8, 8, overrides), { x: 1, y: 3 }, { x: 6, y: 3 });
    expect(result).not.toBeNull();
    expect(result!.positions.some((position) => position.y !== 3)).toBe(true);
  });

  it("returns null when either endpoint is blocked", () => {
    const map = makeMap(8, 8, new Map([
      ["0,0", { terrain: "water", walkable: false, buildable: false }],
      ["7,7", { terrain: "rock", walkable: false, buildable: false }]
    ]));
    expect(findPath(map, { x: 0, y: 0 }, { x: 5, y: 5 })).toBeNull();
    expect(findPath(map, { x: 1, y: 1 }, { x: 7, y: 7 })).toBeNull();
  });

  it("rejects fractional and out-of-map coordinates", () => {
    const map = makeMap();
    expect(() => findPath(map, { x: 1.5, y: 1 }, { x: 5, y: 5 })).toThrow(/start/);
    expect(() => findPath(map, { x: 1, y: 1 }, { x: 8, y: 5 })).toThrow(/goal/);
    expect(() => findPath(map, { x: -1, y: 1 }, { x: 5, y: 5 })).toThrow(/start/);
  });

  it("returns a zero-cost singleton when start and goal are identical", () => {
    const result = findPath(makeMap(), { x: 4, y: 4 }, { x: 4, y: 4 });
    expect(result).toEqual({
      positions: [{ x: 4, y: 4 }],
      totalCost: 0,
      expandedNodes: 0
    });
  });

  it("returns the same path and cost for identical requests", () => {
    const map = makeMap();
    const start = { x: 1, y: 6 };
    const goal = { x: 6, y: 1 };
    expect(findPath(map, start, goal)).toEqual(findPath(map, start, goal));
  });
});
