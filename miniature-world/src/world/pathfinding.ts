import {
  isGridPosition,
  isInsideMap,
  type GridPosition,
  type GridCell,
  type WorldMap
} from "./model";
import { validateWorldMap } from "./validation";

export interface PathResult {
  /** Ordered grid positions, including both start and goal. */
  readonly positions: readonly GridPosition[];
  readonly totalCost: number;
  /** Number of unique nodes removed from the open queue and expanded. */
  readonly expandedNodes: number;
}

interface HeapEntry {
  readonly index: number;
  readonly g: number;
  readonly h: number;
  readonly f: number;
  readonly sequence: number;
}

const NEIGHBORS = [
  { x: 0, y: -1 }, // north
  { x: 1, y: 0 },  // east
  { x: 0, y: 1 },  // south
  { x: -1, y: 0 }  // west
] as const;

const STALE_EPSILON = 1e-10;

function compareEntries(a: HeapEntry, b: HeapEntry): number {
  if (a.f !== b.f) return a.f - b.f;
  if (a.h !== b.h) return a.h - b.h;
  if (a.index !== b.index) return a.index - b.index;
  return a.sequence - b.sequence;
}

/** Binary min-heap with a fully deterministic total ordering. */
class MinHeap {
  private readonly values: HeapEntry[] = [];

  get size(): number {
    return this.values.length;
  }

  push(value: HeapEntry): void {
    this.values.push(value);
    let index = this.values.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (compareEntries(this.values[index], this.values[parent]) >= 0) break;
      [this.values[index], this.values[parent]] = [this.values[parent], this.values[index]];
      index = parent;
    }
  }

  pop(): HeapEntry | undefined {
    if (this.values.length === 0) return undefined;
    const first = this.values[0];
    const last = this.values.pop()!;
    if (this.values.length > 0) {
      this.values[0] = last;
      let index = 0;
      while (true) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;

        if (
          left < this.values.length &&
          compareEntries(this.values[left], this.values[smallest]) < 0
        ) {
          smallest = left;
        }
        if (
          right < this.values.length &&
          compareEntries(this.values[right], this.values[smallest]) < 0
        ) {
          smallest = right;
        }
        if (smallest === index) break;
        [this.values[index], this.values[smallest]] = [this.values[smallest], this.values[index]];
        index = smallest;
      }
    }
    return first;
  }
}

function indexOf(width: number, position: GridPosition): number {
  return position.y * width + position.x;
}

function positionOf(width: number, index: number): GridPosition {
  return { x: index % width, y: Math.floor(index / width) };
}

function heuristic(a: GridPosition, b: GridPosition): number {
  // Manhattan distance is admissible because every cardinal step costs >= 1.
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function terrainCost(cell: GridCell): number {
  switch (cell.terrain) {
    case "grass": return 1;
    case "sand": return 1.25;
    case "forest": return 1.8;
    case "water":
    case "rock": return Number.POSITIVE_INFINITY;
  }
}

function movementCost(from: GridCell, to: GridCell): number {
  // Steep terrain is meaningfully slower than a modest detour around a ridge.
  // The minimum edge cost remains 1, so Manhattan distance stays admissible.
  const uphillAndSlope = Math.abs(to.elevation - from.elevation) * 4;
  return terrainCost(to) + uphillAndSlope;
}

function reconstructPath(
  cameFrom: Int32Array,
  width: number,
  startIndex: number,
  goalIndex: number
): GridPosition[] {
  const reversed: GridPosition[] = [];
  let current = goalIndex;
  while (current !== -1) {
    reversed.push(positionOf(width, current));
    if (current === startIndex) break;
    current = cameFrom[current];
  }
  if (reversed[reversed.length - 1].x !== startIndex % width ||
      reversed[reversed.length - 1].y !== Math.floor(startIndex / width)) {
    throw new Error("Path reconstruction did not reach the start node");
  }
  reversed.reverse();
  return reversed;
}

/**
 * Finds a deterministic lowest-cost path across cardinally adjacent walkable
 * map cells. Returns null when either endpoint is blocked or no route exists.
 * Invalid coordinates and malformed maps throw before the search begins.
 */
export function findPath(
  map: WorldMap,
  start: GridPosition,
  goal: GridPosition,
  blockedPositions: readonly GridPosition[] = []
): PathResult | null {
  validateWorldMap(map);
  if (!isGridPosition(start) || !isInsideMap(map, start)) {
    throw new RangeError("Path start must be an integer position inside the map");
  }
  if (!isGridPosition(goal) || !isInsideMap(map, goal)) {
    throw new RangeError("Path goal must be an integer position inside the map");
  }

  if (!Array.isArray(blockedPositions)) {
    throw new TypeError("Blocked path positions must be an array");
  }
  const totalCells = map.width * map.height;
  const blocked = new Uint8Array(totalCells);
  const startIndex = indexOf(map.width, start);
  for (const position of blockedPositions) {
    if (!isGridPosition(position) || !isInsideMap(map, position)) {
      throw new RangeError("Every blocked path position must be inside the map");
    }
    const blockedIndex = indexOf(map.width, position);
    if (blockedIndex !== startIndex) blocked[blockedIndex] = 1;
  }

  const startCell = map.cells[startIndex];
  const goalCell = map.cells[indexOf(map.width, goal)];
  const goalIndex = indexOf(map.width, goal);
  if (!startCell.walkable || !goalCell.walkable || blocked[goalIndex] === 1) return null;
  if (startIndex === goalIndex) {
    return { positions: [{ x: start.x, y: start.y }], totalCost: 0, expandedNodes: 0 };
  }

  const totalCells = map.width * map.height;
  const gScore = new Float64Array(totalCells);
  gScore.fill(Number.POSITIVE_INFINITY);
  const cameFrom = new Int32Array(totalCells);
  cameFrom.fill(-1);
  const closed = new Uint8Array(totalCells);
  const open = new MinHeap();
  let sequence = 0;
  let expandedNodes = 0;

  const initialH = heuristic(start, goal);
  gScore[startIndex] = 0;
  open.push({
    index: startIndex,
    g: 0,
    h: initialH,
    f: initialH,
    sequence: sequence++
  });

  while (open.size > 0) {
    const currentEntry = open.pop()!;
    const currentIndex = currentEntry.index;

    if (closed[currentIndex] === 1) continue;
    if (currentEntry.g > gScore[currentIndex] + STALE_EPSILON) continue;

    closed[currentIndex] = 1;
    expandedNodes += 1;

    if (currentIndex === goalIndex) {
      return {
        positions: reconstructPath(cameFrom, map.width, startIndex, goalIndex),
        totalCost: gScore[goalIndex],
        expandedNodes
      };
    }

    const currentPosition = positionOf(map.width, currentIndex);
    const currentCell = map.cells[currentIndex];

    for (const offset of NEIGHBORS) {
      const nextPosition = {
        x: currentPosition.x + offset.x,
        y: currentPosition.y + offset.y
      };
      if (!isInsideMap(map, nextPosition)) continue;

      const nextIndex = indexOf(map.width, nextPosition);
      if (closed[nextIndex] === 1) continue;

      const nextCell = map.cells[nextIndex];
      if (!nextCell.walkable || blocked[nextIndex] === 1) continue;

      const tentativeG = gScore[currentIndex] + movementCost(currentCell, nextCell);
      if (tentativeG + STALE_EPSILON >= gScore[nextIndex]) continue;

      cameFrom[nextIndex] = currentIndex;
      gScore[nextIndex] = tentativeG;
      const h = heuristic(nextPosition, goal);
      open.push({
        index: nextIndex,
        g: tentativeG,
        h,
        f: tentativeG + h,
        sequence: sequence++
      });
    }
  }

  return null;
}


/**
 * Computes weighted path costs from one walkable origin to every reachable
 * cell in a single deterministic Dijkstra traversal. Useful when ranking
 * many destinations against the same origin.
 */
export function findReachablePathCosts(
  map: WorldMap,
  start: GridPosition,
  blockedPositions: readonly GridPosition[] = []
): Float64Array {
  validateWorldMap(map);
  if (!isGridPosition(start) || !isInsideMap(map, start)) {
    throw new RangeError("Path start must be an integer position inside the map");
  }
  const startCell = map.cells[indexOf(map.width, start)];
  if (!startCell.walkable) {
    throw new RangeError("Path start must be on a walkable cell");
  }

  if (!Array.isArray(blockedPositions)) {
    throw new TypeError("Blocked path positions must be an array");
  }
  const totalCells = map.width * map.height;
  const blocked = new Uint8Array(totalCells);
  for (const position of blockedPositions) {
    if (!isGridPosition(position) || !isInsideMap(map, position)) {
      throw new RangeError("Every blocked path position must be inside the map");
    }
    const blockedIndex = indexOf(map.width, position);
    if (blockedIndex !== indexOf(map.width, start)) blocked[blockedIndex] = 1;
  }

  const costs = new Float64Array(totalCells);
  costs.fill(Number.POSITIVE_INFINITY);
  const closed = new Uint8Array(totalCells);
  const open = new MinHeap();
  let sequence = 0;
  const startIndex = indexOf(map.width, start);
  costs[startIndex] = 0;
  open.push({ index: startIndex, g: 0, h: 0, f: 0, sequence: sequence++ });

  while (open.size > 0) {
    const currentEntry = open.pop()!;
    const currentIndex = currentEntry.index;
    if (closed[currentIndex] === 1 ||
        currentEntry.g > costs[currentIndex] + STALE_EPSILON) continue;
    closed[currentIndex] = 1;

    const currentPosition = positionOf(map.width, currentIndex);
    const currentCell = map.cells[currentIndex];
    for (const offset of NEIGHBORS) {
      const nextPosition = {
        x: currentPosition.x + offset.x,
        y: currentPosition.y + offset.y
      };
      if (!isInsideMap(map, nextPosition)) continue;
      const nextIndex = indexOf(map.width, nextPosition);
      if (closed[nextIndex] === 1) continue;
      const nextCell = map.cells[nextIndex];
      if (!nextCell.walkable || blocked[nextIndex] === 1) continue;

      const nextCost = costs[currentIndex] + movementCost(currentCell, nextCell);
      if (nextCost + STALE_EPSILON >= costs[nextIndex]) continue;
      costs[nextIndex] = nextCost;
      open.push({
        index: nextIndex,
        g: nextCost,
        h: 0,
        f: nextCost,
        sequence: sequence++
      });
    }
  }

  return costs;
}
