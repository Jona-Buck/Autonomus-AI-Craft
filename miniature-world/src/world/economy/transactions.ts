import { PERSONAL_CARRY_CAPACITY, type Inventory } from "../model";
import { RESOURCE_KINDS, type DepositResult, type ResourceNodeState, type SharedStorageState, type HarvestResult } from "./types";
import { inventoryTotal } from "./validation";

export { PERSONAL_CARRY_CAPACITY };

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer`);
  }
}

function assertInventory(inventory: Inventory, label: string, enforceCarryCapacity = false): void {
  for (const kind of RESOURCE_KINDS) {
    assertNonNegativeInteger(inventory[kind], `${label}.${kind}`);
  }
  if (enforceCarryCapacity && inventoryTotal(inventory) > PERSONAL_CARRY_CAPACITY) {
    throw new RangeError(`${label} exceeds carry capacity of ${PERSONAL_CARRY_CAPACITY} units`);
  }
}

/** Atomically harvests one unit into an inhabitant's personal inventory. */
export function harvestOne(
  node: ResourceNodeState,
  inventory: Inventory
): HarvestResult | null {
  if (!(RESOURCE_KINDS as readonly unknown[]).includes(node.kind)) {
    throw new TypeError("Unsupported resource node kind");
  }
  assertNonNegativeInteger(node.amount, "Resource node amount");
  assertNonNegativeInteger(node.capacity, "Resource node capacity");
  assertInventory(inventory, "Personal inventory", true);
  if (node.amount > node.capacity) throw new RangeError("Resource node amount exceeds capacity");
  if (node.amount <= 0 || inventoryTotal(inventory) >= PERSONAL_CARRY_CAPACITY) {
    return null;
  }

  const nextNode: ResourceNodeState = {
    ...node,
    amount: node.amount - 1
  };
  const nextInventory: Inventory = {
    ...inventory,
    [node.kind]: inventory[node.kind] + 1
  };
  return { node: nextNode, inventory: nextInventory };
}

/** Atomically moves as much as possible into shared storage without exceeding capacity. */
export function depositInventory(
  inventory: Inventory,
  storage: SharedStorageState
): DepositResult {
  assertInventory(inventory, "Personal inventory", true);
  assertInventory(storage.inventory, "Shared storage inventory");
  assertNonNegativeInteger(storage.capacity, "Shared storage capacity");
  if (inventoryTotal(storage.inventory) > storage.capacity) {
    throw new RangeError("Shared storage inventory exceeds capacity");
  }
  const free = storage.capacity - inventoryTotal(storage.inventory);
  if (free <= 0) {
    return {
      inventory,
      storage,
      transferred: 0
    };
  }

  let remaining = free;
  let transferred = 0;
  const nextInventory = { ...inventory };
  const nextStorageInventory = { ...storage.inventory };

  for (const kind of RESOURCE_KINDS) {
    const amount = Math.min(nextInventory[kind], remaining);
    if (amount <= 0) continue;
    nextInventory[kind] -= amount;
    nextStorageInventory[kind] += amount;
    remaining -= amount;
    transferred += amount;
    if (remaining === 0) break;
  }

  return {
    inventory: nextInventory,
    storage: {
      ...storage,
      inventory: nextStorageInventory
    },
    transferred
  };
}

/** Consumes one carried food unit; no state is changed when none is available. */
export function consumeFood(inventory: Inventory): Inventory | null {
  assertInventory(inventory, "Personal inventory", true);
  if (inventory.food <= 0) return null;
  return { ...inventory, food: inventory.food - 1 };
}

/** Withdraws one shared food unit; returns null if the pantry is empty. */
export function consumeStoredFood(
  storage: SharedStorageState
): SharedStorageState | null {
  assertInventory(storage.inventory, "Shared storage inventory");
  assertNonNegativeInteger(storage.capacity, "Shared storage capacity");
  if (inventoryTotal(storage.inventory) > storage.capacity) {
    throw new RangeError("Shared storage inventory exceeds capacity");
  }
  if (storage.inventory.food <= 0) return null;
  return {
    ...storage,
    inventory: {
      ...storage.inventory,
      food: storage.inventory.food - 1
    }
  };
}

/** Applies whole-day node regeneration, retaining fractional elapsed time. */
export function regenerateResourceNodes(
  nodes: readonly ResourceNodeState[],
  currentTick: number,
  ticksPerDay: number
): ResourceNodeState[] {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError("Current tick must be a non-negative safe integer");
  }
  if (!Number.isSafeInteger(ticksPerDay) || ticksPerDay <= 0) {
    throw new RangeError("Ticks per day must be a positive safe integer");
  }

  return nodes.map((node) => {
    if (currentTick < node.lastRegeneratedTick) {
      throw new RangeError("Resource regeneration cannot run backwards in time");
    }
    assertNonNegativeInteger(node.amount, "Resource node amount");
    assertNonNegativeInteger(node.capacity, "Resource node capacity");
    assertNonNegativeInteger(node.regenerationPerDay, "Resource regeneration rate");
    assertNonNegativeInteger(node.lastRegeneratedTick, "Last resource regeneration tick");
    if (node.amount > node.capacity) throw new RangeError("Resource node amount exceeds capacity");
    const elapsedTicks = currentTick - node.lastRegeneratedTick;
    const completeDays = Math.floor(elapsedTicks / ticksPerDay);
    if (completeDays === 0) return node;

    const remainingCapacity = node.capacity - node.amount;
    const daysUntilFull = node.regenerationPerDay === 0
      ? Number.POSITIVE_INFINITY
      : Math.ceil(remainingCapacity / node.regenerationPerDay);
    const effectiveDays = Math.min(completeDays, daysUntilFull);
    const regenerated = effectiveDays * node.regenerationPerDay;
    const amount = Math.min(node.capacity, node.amount + regenerated);
    return {
      ...node,
      amount,
      lastRegeneratedTick: node.lastRegeneratedTick + completeDays * ticksPerDay
    };
  });
}
