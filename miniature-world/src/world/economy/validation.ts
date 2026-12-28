import { isGridPosition, isWalkable, type Inventory, type WorldMap } from "../model";
import { RESOURCE_KINDS, type ResourceNodeState, type SharedStorageState } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateInventory(value: unknown, label: string): asserts value is Inventory {
  if (!isRecord(value)) throw new TypeError(`${label} must be an object`);
  for (const kind of RESOURCE_KINDS) {
    if (!Number.isSafeInteger(value[kind]) || (value[kind] as number) < 0) {
      throw new RangeError(`${label}.${kind} must be a non-negative safe integer`);
    }
  }
}

export function inventoryTotal(inventory: Inventory): number {
  const total = RESOURCE_KINDS.reduce((sum, kind) => sum + inventory[kind], 0);
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Total inventory quantity exceeds the safe integer range");
  }
  return total;
}

export function validateResourceNode(
  value: unknown,
  map: WorldMap,
  currentTick: number
): asserts value is ResourceNodeState {
  if (!isRecord(value)) throw new TypeError("Resource node must be an object");
  if (typeof value.id !== "string" || !/^resource-[0-9]{6,}$/.test(value.id)) {
    throw new TypeError("Resource node ID must use the stable resource-ID format");
  }
  if (!(RESOURCE_KINDS as readonly unknown[]).includes(value.kind)) {
    throw new TypeError("Unsupported resource node kind");
  }
  if (!isGridPosition(value.position) || !isWalkable(map, value.position)) {
    throw new RangeError("Resource node must occupy a walkable map position");
  }
  for (const field of ["amount", "capacity", "regenerationPerDay", "lastRegeneratedTick"]) {
    if (!Number.isSafeInteger(value[field]) || (value[field] as number) < 0) {
      throw new RangeError(`Resource node ${field} must be a non-negative safe integer`);
    }
  }
  if ((value.capacity as number) <= 0 || (value.amount as number) > (value.capacity as number)) {
    throw new RangeError("Resource node amount must be within its positive capacity");
  }
  if ((value.lastRegeneratedTick as number) > currentTick) {
    throw new RangeError("Resource node regeneration tick cannot be in the future");
  }
}

export function validateResourceNodes(
  value: unknown,
  map: WorldMap,
  currentTick: number
): asserts value is ResourceNodeState[] {
  if (!Array.isArray(value)) throw new TypeError("Resource nodes must be an array");
  const ids = new Set<string>();
  const positions = new Set<string>();
  for (const node of value) {
    validateResourceNode(node, map, currentTick);
    if (ids.has(node.id)) throw new RangeError("Resource node IDs must be unique");
    ids.add(node.id);
    const key = `${node.position.x},${node.position.y}`;
    if (positions.has(key)) throw new RangeError("Resource node positions must be unique");
    positions.add(key);
  }
}

export function validateSharedStorage(
  value: unknown,
  map: WorldMap
): asserts value is SharedStorageState {
  if (!isRecord(value)) throw new TypeError("Shared storage must be an object");
  if (typeof value.id !== "string" || !/^storage-[0-9]{6,}$/.test(value.id)) {
    throw new TypeError("Storage ID must use the stable storage-ID format");
  }
  if (!isGridPosition(value.position) || !isWalkable(map, value.position)) {
    throw new RangeError("Shared storage must occupy a walkable map position");
  }
  validateInventory(value.inventory, "Shared storage inventory");
  if (!Number.isSafeInteger(value.capacity) || (value.capacity as number) <= 0) {
    throw new RangeError("Storage capacity must be a positive safe integer");
  }
  if (inventoryTotal(value.inventory) > (value.capacity as number)) {
    throw new RangeError("Shared storage inventory exceeds its total capacity");
  }
}

export function validateEconomyState(
  nodes: unknown,
  storage: unknown,
  map: WorldMap,
  currentTick: number
): asserts nodes is ResourceNodeState[] {
  validateResourceNodes(nodes, map, currentTick);
  validateSharedStorage(storage, map);
}
