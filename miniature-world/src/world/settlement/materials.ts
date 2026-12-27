import type { BuildingType, ResourceInventory } from "../model";

/** The shared storage is a permanent fixture, never a new construction project. */
export type ConstructibleBuildingType = Exclude<BuildingType, "storage">;

export interface BuildingConstructionSpec {
  readonly requiredMaterials: ResourceInventory;
  readonly workRequired: number;
  readonly capacity: number;
}

const ZERO: ResourceInventory = Object.freeze({
  food: 0,
  wood: 0,
  stone: 0,
  water: 0
});

/**
 * V1 material bills use only durable construction resources. Food and water
 * remain settlement supplies and are not consumed as building materials.
 */
export const BUILDING_CONSTRUCTION_SPECS: Readonly<
  Record<ConstructibleBuildingType, BuildingConstructionSpec>
> = Object.freeze({
  shelter: Object.freeze({
    requiredMaterials: Object.freeze({ ...ZERO, wood: 4, stone: 2 }),
    workRequired: 20,
    capacity: 4
  }),
  "gathering-hall": Object.freeze({
    requiredMaterials: Object.freeze({ ...ZERO, wood: 7, stone: 4 }),
    workRequired: 32,
    capacity: 0
  }),
  well: Object.freeze({
    requiredMaterials: Object.freeze({ ...ZERO, wood: 2, stone: 6 }),
    workRequired: 26,
    capacity: 0
  }),
  firepit: Object.freeze({
    requiredMaterials: Object.freeze({ ...ZERO, wood: 3, stone: 2 }),
    workRequired: 12,
    capacity: 0
  })
});

export function isConstructibleBuildingType(
  value: unknown
): value is ConstructibleBuildingType {
  return typeof value === "string" && value in BUILDING_CONSTRUCTION_SPECS;
}

export function getBuildingConstructionSpec(
  type: ConstructibleBuildingType
): BuildingConstructionSpec {
  const spec = BUILDING_CONSTRUCTION_SPECS[type];
  return {
    requiredMaterials: { ...spec.requiredMaterials },
    workRequired: spec.workRequired,
    capacity: spec.capacity
  };
}

export function getBuildingMaterialBill(
  type: ConstructibleBuildingType
): ResourceInventory {
  return { ...BUILDING_CONSTRUCTION_SPECS[type].requiredMaterials };
}
