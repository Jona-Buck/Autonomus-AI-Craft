import { describe, expect, it } from "vitest";
import type { Building } from "../src/world/model";
import type { SharedStorageState } from "../src/world/economy/types";
import { reserveConstructionMaterials } from "../src/world/settlement/transactions";

function fixtures(): { building: Building; storage: SharedStorageState } {
  return {
    building: {
      schemaVersion: 1,
      id: "building-000101",
      type: "shelter",
      position: { x: 8, y: 8 },
      status: "planned",
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: { food: 0, wood: 4, stone: 2, water: 0 },
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    },
    storage: {
      id: "storage-000001",
      position: { x: 1, y: 1 },
      inventory: { food: 3, wood: 5, stone: 4, water: 2 },
      capacity: 100
    }
  };
}

describe("atomic construction material reservation", () => {
  it("reserves the complete bill and starts the project without mutating inputs", () => {
    const { building, storage } = fixtures();
    const result = reserveConstructionMaterials(storage, building, "person-000001");
    expect(result).not.toBeNull();
    expect(result!.building.status).toBe("under-construction");
    expect(result!.building.reservedMaterials).toEqual(building.requiredMaterials);
    expect(result!.building.builderIds).toEqual(["person-000001"]);
    expect(result!.storage.inventory).toEqual({
      food: 3,
      wood: 1,
      stone: 2,
      water: 2
    });
    expect(building.status).toBe("planned");
    expect(building.reservedMaterials).toEqual({
      food: 0, wood: 0, stone: 0, water: 0
    });
    expect(storage.inventory).toEqual({
      food: 3, wood: 5, stone: 4, water: 2
    });
  });

  it("rejects an incomplete bill without partially consuming any resource", () => {
    const { building, storage } = fixtures();
    const shortStorage = {
      ...storage,
      inventory: { ...storage.inventory, stone: 0 }
    };
    expect(reserveConstructionMaterials(shortStorage, building, "person-000001"))
      .toBeNull();
    expect(shortStorage.inventory.stone).toBe(0);
    expect(shortStorage.inventory.wood).toBe(5);
    expect(building.status).toBe("planned");
    expect(building.reservedMaterials.wood).toBe(0);
  });

  it("rejects invalid reservation states and builder identities", () => {
    const { building, storage } = fixtures();
    expect(() => reserveConstructionMaterials(
      { ...storage, capacity: 1 },
      building,
      "person-000001"
    )).toThrow(/exceeds capacity/);
    expect(() => reserveConstructionMaterials(storage, {
      ...building,
      status: "under-construction"
    }, "person-000001")).toThrow(/planned building/);
    expect(() => reserveConstructionMaterials(storage, building, ""))
      .toThrow(/builder ID/);
    expect(() => reserveConstructionMaterials(storage, building, "resident-01"))
      .toThrow(/stable builder ID/);
    expect(() => reserveConstructionMaterials(storage, {
      ...building,
      requiredMaterials: { ...building.requiredMaterials, wood: 3 }
    }, "person-000001")).toThrow(/canonical construction specification/);
    expect(() => reserveConstructionMaterials(storage, {
      ...building,
      workRequired: 18
    }, "person-000001")).toThrow(/canonical construction specification/);
  });
});
