import { describe, expect, it } from "vitest";
import {
  MAP_GENERATOR_VERSION,
  type GridCell,
  type GridPosition,
  type TerrainType,
  type WorldMap
} from "../src/world/model";
import { findPath, findReachablePathCosts } from "../src/world/pathfinding";
import { generateWorldMap } from "../src/world/map-generator";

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

function expectCardinalPath(path: readonly GridPosition[]): void {
  for (let index = 1; index < path.length; index += 1) {
    const distance =
      Math.abs(path[index].x - path[index - 1].x) +
      Math.abs(path[index].y - path[index - 1].y);
    expect(distance).toBe(1);
  }
}



function referenceDijkstra(
  map: WorldMap,
  start: GridPosition,
  goal: GridPosition
): number | null {
  const size = map.width * map.height;
  const distance = new Float64Array(size);
  distance.fill(Number.POSITIVE_INFINITY);
  const visited = new Uint8Array(size);
  const startIndex = start.y * map.width + start.x;
  const goalIndex = goal.y * map.width + goal.x;
  distance[startIndex] = 0;

  const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
  while (true) {
    let current = -1;
    let best = Number.POSITIVE_INFINITY;
    for (let index = 0; index < size; index += 1) {
      if (visited[index] === 0 && distance[index] < best) {
        best = distance[index];
        current = index;
      }
    }
    if (current < 0) return null;
    if (current === goalIndex) return best;
    visited[current] = 1;

    const x = current % map.width;
    const y = Math.floor(current / map.width);
    const from = map.cells[current];
    for (const [dx, dy] of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
      const next = ny * map.width + nx;
      const to = map.cells[next];
      if (!to.walkable || visited[next] === 1) continue;
      const terrainCost = to.terrain === "grass" ? 1 :
        to.terrain === "sand" ? 1.25 :
        to.terrain === "forest" ? 1.8 : Number.POSITIVE_INFINITY;
      const edgeCost = terrainCost + Math.abs(to.elevation - from.elevation) * 4;
      const candidate = best + edgeCost;
      if (candidate < distance[next]) distance[next] = candidate;
    }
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

  it("routes around explicitly blocked settlement cells without trapping its start", () => {
    const map = makeMap();
    const start = { x: 1, y: 3 };
    const goal = { x: 5, y: 3 };
    const blocked = { x: 3, y: 3 };
    const result = findPath(map, start, goal, [blocked]);

    expect(result).not.toBeNull();
    expect(result!.positions).not.toContainEqual(blocked);
    expect(result!.totalCost).toBeGreaterThan(findPath(map, start, goal)!.totalCost);
    expectCardinalPath(result!.positions);
    expect(findPath(map, start, blocked, [blocked])).toBeNull();
    expect(findPath(map, blocked, goal, [blocked])).not.toBeNull();
    expect(() => findPath(map, start, goal, [{ x: 99, y: 99 }]))
      .toThrow(/inside the map/);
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

  it("matches an independent Dijkstra reference across seeded terrain maps", () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const map = generateWorldMap(seed, 12, 12);
      const start = map.settlementOrigin;
      const possibleGoals = map.cells
        .filter((cell) => cell.walkable &&
          Math.abs(cell.x - start.x) + Math.abs(cell.y - start.y) >= 3)
        .sort((a, b) => b.y - a.y || b.x - a.x)
        .slice(0, 5);

      for (const cell of possibleGoals) {
        const goal = { x: cell.x, y: cell.y };
        const expected = referenceDijkstra(map, start, goal);
        const actual = findPath(map, start, goal);
        if (expected === null) {
          expect(actual).toBeNull();
        } else {
          expect(actual).not.toBeNull();
          expect(actual!.totalCost).toBeCloseTo(expected, 8);
        }
      }
    }
  });

  it("computes one deterministic weighted distance field matching A* route costs", () => {
    const map = makeMap(8, 8, new Map([
      ["4,0", { terrain: "rock", walkable: false, buildable: false }],
      ["4,1", { terrain: "rock", walkable: false, buildable: false }],
      ["4,2", { terrain: "rock", walkable: false, buildable: false }],
      ["4,3", { terrain: "rock", walkable: false, buildable: false }],
      ["4,4", { terrain: "rock", walkable: false, buildable: false }],
      ["4,5", { terrain: "rock", walkable: false, buildable: false }],
      ["4,6", { terrain: "rock", walkable: false, buildable: false }]
    ]));
    const start = { x: 1, y: 1 };
    const costs = findReachablePathCosts(map, start);
    expect(costs[start.y * map.width + start.x]).toBe(0);

    const goals = [{ x: 6, y: 2 }, { x: 6, y: 6 }, { x: 2, y: 7 }];
    for (const goal of goals) {
      const path = findPath(map, start, goal);
      expect(path).not.toBeNull();
      expect(costs[goal.y * map.width + goal.x]).toBeCloseTo(path!.totalCost);
    }
    expect(costs[4 * map.width + 4]).toBe(Number.POSITIVE_INFINITY);
    expect(() => findReachablePathCosts(
      makeMap(8, 8, new Map([["2,2", { walkable: false, buildable: false }]])),
      { x: 2, y: 2 }
    )).toThrow(/walkable cell/);
  });

  it("returns the same path and cost for identical requests", () => {
    const map = makeMap();
    const start = { x: 1, y: 6 };
    const goal = { x: 6, y: 1 };
    expect(findPath(map, start, goal)).toEqual(findPath(map, start, goal));
  });
});
