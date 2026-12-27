import { describe, expect, it } from "vitest";
import type { Inventory } from "../src/world/model";
import type { ResourceNodeState, SharedStorageState } from "../src/world/economy/types";
import {
  consumeFood,
  consumeStoredFood,
  depositInventory,
  harvestOne,
  PERSONAL_CARRY_CAPACITY,
  regenerateResourceNodes
} from "../src/world/economy/transactions";

const emptyInventory = (): Inventory => ({
  food: 0,
  wood: 0,
  stone: 0,
  water: 0
});

function node(overrides: Partial<ResourceNodeState> = {}): ResourceNodeState {
  return {
    id: "resource-000001",
    kind: "food",
    position: { x: 4, y: 5 },
    amount: 3,
    capacity: 6,
    regenerationPerDay: 2,
    lastRegeneratedTick: 0,
    ...overrides
  };
}

function storage(overrides: Partial<SharedStorageState> = {}): SharedStorageState {
  return {
    id: "storage-000020",
    position: { x: 2, y: 2 },
    inventory: emptyInventory(),
    capacity: 20,
    ...overrides
  };
}

describe("atomic resource transactions", () => {
  it("harvests one unit into personal inventory without mutating inputs", () => {
    const source = node();
    const inventory = emptyInventory();
    const result = harvestOne(source, inventory);
    expect(result).not.toBeNull();
    expect(result!.node.amount).toBe(2);
    expect(result!.inventory.food).toBe(1);
    expect(source.amount).toBe(3);
    expect(inventory.food).toBe(0);
  });

  it("does not harvest from an empty node or over personal carry capacity", () => {
    expect(harvestOne(node({ amount: 0 }), emptyInventory())).toBeNull();
    const full: Inventory = { food: 2, wood: 2, stone: 1, water: 1 };
    expect(harvestOne(node(), full)).toBeNull();
    expect(PERSONAL_CARRY_CAPACITY).toBe(6);

    const overweight: Inventory = { food: 3, wood: 2, stone: 2, water: 0 };
    expect(() => harvestOne(node(), overweight)).toThrow(/carry capacity/);
    expect(() => depositInventory(overweight, storage())).toThrow(/carry capacity/);
    expect(() => consumeFood(overweight)).toThrow(/carry capacity/);
  });

  it("preserves resource kind when harvesting wood, stone, or water", () => {
    for (const kind of ["wood", "stone", "water"] as const) {
      const result = harvestOne(node({ kind }), emptyInventory());
      expect(result!.inventory[kind]).toBe(1);
      expect(result!.inventory.food).toBe(0);
    }
  });

  it("deposits the complete inventory when shared storage has enough capacity", () => {
    const carried: Inventory = { food: 1, wood: 2, stone: 1, water: 1 };
    const result = depositInventory(carried, storage());
    expect(result.transferred).toBe(5);
    expect(result.inventory).toEqual(emptyInventory());
    expect(result.storage.inventory).toEqual(carried);
    expect(carried.wood).toBe(2);
  });

  it("deposits only the available capacity and leaves the remainder with the inhabitant", () => {
    const carried: Inventory = { food: 2, wood: 2, stone: 1, water: 1 };
    const current: SharedStorageState = {
      ...storage(),
      inventory: { food: 3, wood: 10, stone: 2, water: 4 }
    };
    const result = depositInventory(carried, current);
    expect(result.transferred).toBe(1);
    expect(result.inventory).toEqual({ food: 1, wood: 2, stone: 1, water: 1 });
    expect(result.storage.inventory).toEqual({ food: 4, wood: 10, stone: 2, water: 4 });
  });

  it("does not deposit when storage is full", () => {
    const carried: Inventory = { food: 1, wood: 1, stone: 0, water: 0 };
    const full = storage({
      inventory: { food: 5, wood: 5, stone: 5, water: 5 },
      capacity: 20
    });
    const result = depositInventory(carried, full);
    expect(result.transferred).toBe(0);
    expect(result.inventory).toEqual(carried);
    expect(result.storage).toEqual(full);
  });

  it("consumes exactly one food unit and leaves other resources unchanged", () => {
    const carried: Inventory = { food: 2, wood: 1, stone: 3, water: 0 };
    expect(consumeFood(carried)).toEqual({ food: 1, wood: 1, stone: 3, water: 0 });
    expect(consumeFood({ ...carried, food: 0 })).toBeNull();
    expect(carried.food).toBe(2);
  });

  it("withdraws one food unit from shared storage atomically", () => {
    const stocked = storage({
      inventory: { food: 2, wood: 3, stone: 1, water: 4 }
    });
    const first = consumeStoredFood(stocked);
    expect(first?.inventory).toEqual({ food: 1, wood: 3, stone: 1, water: 4 });
    expect(stocked.inventory.food).toBe(2);

    const second = consumeStoredFood(first!);
    expect(second?.inventory.food).toBe(0);
    expect(consumeStoredFood(second!)).toBeNull();
    expect(second!.inventory.food).toBe(0);
  });

  it("regenerates only complete days and retains partial elapsed time", () => {
    const original = node({ amount: 1, regenerationPerDay: 2 });
    const first = regenerateResourceNodes([original], 239, 240);
    expect(first[0].amount).toBe(1);
    expect(first[0].lastRegeneratedTick).toBe(0);

    const second = regenerateResourceNodes(first, 240, 240);
    expect(second[0].amount).toBe(3);
    expect(second[0].lastRegeneratedTick).toBe(240);

    const third = regenerateResourceNodes(second, 719, 240);
    expect(third[0].amount).toBe(5);
    expect(third[0].lastRegeneratedTick).toBe(480);
  });

  it("never regenerates above node capacity", () => {
    const result = regenerateResourceNodes(
      [node({ amount: 5, capacity: 6, regenerationPerDay: 8 })],
      480,
      240
    );
    expect(result[0].amount).toBe(6);
    expect(result[0].lastRegeneratedTick).toBe(480);
  });

  it("rejects regeneration that moves backwards or uses invalid clock values", () => {
    expect(() => regenerateResourceNodes([node({ lastRegeneratedTick: 10 })], 9, 240)).toThrow(/backwards/);
    expect(() => regenerateResourceNodes([node()], 10, 0)).toThrow(/Ticks per day/);
  });
});
