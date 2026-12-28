import { describe, expect, it } from "vitest";
import type { BuildingType } from "../src/world/model";
import {
  BUILDING_CONSTRUCTION_SPECS,
  getBuildingConstructionSpec,
  getBuildingMaterialBill,
  isConstructibleBuildingType
} from "../src/world/settlement/materials";
import { createPlannedBuilding } from "../src/world/settlement/factory";

describe("building construction material bills", () => {
  it("defines a positive, finite work requirement and a material bill for every constructible type", () => {
    const types = ["shelter", "gathering-hall", "well", "firepit"] as const;
    expect(Object.keys(BUILDING_CONSTRUCTION_SPECS).sort()).toEqual([...types].sort());
    for (const type of types) {
      const spec = getBuildingConstructionSpec(type);
      const total = spec.requiredMaterials.food + spec.requiredMaterials.wood +
        spec.requiredMaterials.stone + spec.requiredMaterials.water;
      expect(spec.workRequired).toBeGreaterThan(0);
      expect(Number.isSafeInteger(spec.workRequired)).toBe(true);
      expect(total).toBeGreaterThan(0);
      expect(spec.capacity).toBe(type === "shelter" ? 4 : 0);
      expect(spec.requiredMaterials.food).toBe(0);
      expect(spec.requiredMaterials.water).toBe(0);
    }
  });

  it("provides independent bill copies so callers cannot mutate canonical costs", () => {
    const first = getBuildingMaterialBill("shelter");
    const second = getBuildingMaterialBill("shelter");
    (first as unknown as { wood: number }).wood = 999;
    expect(second.wood).toBe(4);
    expect(getBuildingMaterialBill("shelter").wood).toBe(4);
  });

  it("marks the permanent shared storage as non-constructible", () => {
    expect(isConstructibleBuildingType("storage")).toBe(false);
    expect(isConstructibleBuildingType("shelter")).toBe(true);
    expect(isConstructibleBuildingType("unknown")).toBe(false);
  });

  it("creates a planned shelter with its canonical bill and a clean reservation state", () => {
    const building = createPlannedBuilding(
      "building-000101",
      "shelter",
      { x: 8, y: 9 }
    );
    expect(building).toMatchObject({
      schemaVersion: 1,
      id: "building-000101",
      type: "shelter",
      position: { x: 8, y: 9 },
      status: "planned",
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: { food: 0, wood: 4, stone: 2, water: 0 },
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    });
  });

  it("creates the correct bills and work requirements for the other building types", () => {
    const gatheringHall = createPlannedBuilding(
      "building-000102", "gathering-hall", { x: 9, y: 9 }
    );
    const well = createPlannedBuilding(
      "building-000103", "well", { x: 10, y: 9 }
    );
    const firepit = createPlannedBuilding(
      "building-000104", "firepit", { x: 11, y: 9 }
    );
    expect(gatheringHall.requiredMaterials).toEqual({ food: 0, wood: 7, stone: 4, water: 0 });
    expect(gatheringHall.workRequired).toBe(32);
    expect(well.requiredMaterials).toEqual({ food: 0, wood: 2, stone: 6, water: 0 });
    expect(well.workRequired).toBe(26);
    expect(firepit.requiredMaterials).toEqual({ food: 0, wood: 3, stone: 2, water: 0 });
    expect(firepit.workRequired).toBe(12);
  });

  it("rejects invalid IDs, the non-constructible storage type, and invalid positions", () => {
    expect(() => createPlannedBuilding("bad-id", "shelter", { x: 1, y: 1 })).toThrow(/stable building ID/);
    expect(() => createPlannedBuilding(
      "building-000105",
      "storage" as BuildingType,
      { x: 1, y: 1 }
    )).toThrow(/not constructible/);
    expect(() => createPlannedBuilding(
      "building-000106",
      "shelter",
      { x: 1.5, y: 1 }
    )).toThrow(/integer grid position/);
  });
});
