import type { GridCell, WorldMap } from "../model";
import type { World } from "../../core/world";
import type { ResourceKind, ResourceNodeState, SharedStorageState } from "./types";

function compareNumber(a: number, b: number): number {
  return a - b;
}

/** Seed-keyed ordering without consuming the authoritative simulation PRNG. */
function cellHash(seed: number, kind: ResourceKind, cell: GridCell): number {
  const input = `${seed >>> 0}|${kind}|${cell.x}|${cell.y}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function isAdjacentToTerrain(
  map: WorldMap,
  cell: GridCell,
  terrain: GridCell["terrain"]
): boolean {
  const neighbors = [
    { x: cell.x, y: cell.y - 1 },
    { x: cell.x + 1, y: cell.y },
    { x: cell.x, y: cell.y + 1 },
    { x: cell.x - 1, y: cell.y }
  ];
  return neighbors.some((position) => {
    if (position.x < 0 || position.y < 0 ||
        position.x >= map.width || position.y >= map.height) return false;
    return map.cells[position.y * map.width + position.x].terrain === terrain;
  });
}

function candidatesFor(
  map: WorldMap,
  kind: ResourceKind
): GridCell[] {
  const cells = map.cells.filter((cell) => {
    if (!cell.walkable) return false;
    switch (kind) {
      case "food": return cell.terrain === "grass";
      case "wood": return cell.terrain === "forest";
      case "stone": return isAdjacentToTerrain(map, cell, "rock");
      case "water": return isAdjacentToTerrain(map, cell, "water");
    }
  });

  // Small maps or unusual seeds may have few matching tiles. Expand to nearby
  // walkable ground rather than producing a resource-free starter world.
  if (cells.length >= 4) return cells;
  return map.cells.filter((cell) => cell.walkable);
}

const NODE_CONFIG: Record<ResourceKind, {
  count: number;
  amount: number;
  capacity: number;
  regenerationPerDay: number;
}> = {
  food: { count: 8, amount: 4, capacity: 6, regenerationPerDay: 2 },
  wood: { count: 7, amount: 5, capacity: 8, regenerationPerDay: 1 },
  stone: { count: 6, amount: 4, capacity: 8, regenerationPerDay: 0 },
  water: { count: 5, amount: 6, capacity: 10, regenerationPerDay: 4 }
};

export function createInitialEconomy(
  world: World,
  map: WorldMap
): { nodes: ResourceNodeState[]; storage: SharedStorageState } {
  const usedPositions = new Set<string>([
    `${map.settlementOrigin.x},${map.settlementOrigin.y}`,
    ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`)
  ]);
  const nodes: ResourceNodeState[] = [];

  for (const kind of ["food", "wood", "stone", "water"] as const) {
    const config = NODE_CONFIG[kind];
    const candidates = candidatesFor(map, kind)
      .filter((cell) => !usedPositions.has(`${cell.x},${cell.y}`))
      .sort((a, b) => {
        const hashA = cellHash(world.seed, kind, a);
        const hashB = cellHash(world.seed, kind, b);
        return compareNumber(hashA, hashB) ||
          compareNumber(a.y, b.y) ||
          compareNumber(a.x, b.x);
      });

    let created = 0;
    for (const cell of candidates) {
      if (created >= config.count) break;
      const key = `${cell.x},${cell.y}`;
      if (usedPositions.has(key)) continue;
      usedPositions.add(key);
      nodes.push({
        id: world.createId("resource"),
        kind,
        position: { x: cell.x, y: cell.y },
        amount: config.amount,
        capacity: config.capacity,
        regenerationPerDay: config.regenerationPerDay,
        lastRegeneratedTick: world.clock.currentTick
      });
      created += 1;
    }
    if (created === 0) {
      throw new Error(`The generated map has no valid location for ${kind} resources`);
    }
  }

  const storage: SharedStorageState = {
    id: world.createId("storage"),
    position: { ...map.settlementOrigin },
    inventory: { food: 0, wood: 0, stone: 0, water: 0 },
    capacity: 120
  };
  return { nodes, storage };
}
