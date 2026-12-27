import {
  BUILDING_SCHEMA_VERSION,
  isGridPosition,
  type Building,
  type BuildingType,
  type GridPosition,
  type ResourceInventory
} from "../model";
import type { SharedStorageState } from "../economy/types";
import {
  getBuildingConstructionSpec,
  isConstructibleBuildingType
} from "./materials";

const EMPTY_INVENTORY: ResourceInventory = Object.freeze({
  food: 0,
  wood: 0,
  stone: 0,
  water: 0
});

/** Represents the already-existing communal store as the settlement's first building. */
export function createInitialBuildings(storage: SharedStorageState): Building[] {
  return [{
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id: storage.id,
    type: "storage",
    position: { ...storage.position },
    status: "completed",
    constructionProgress: 100,
    workRequired: 0,
    workCompleted: 0,
    requiredMaterials: { ...EMPTY_INVENTORY },
    reservedMaterials: { ...EMPTY_INVENTORY },
    capacity: 0,
    assignedInhabitantIds: [],
    builderIds: []
  }];
}


/**
 * Creates a planned project using the canonical material bill and work cost
 * for its type. Project IDs are allocated by the authoritative World caller.
 */
export function createPlannedBuilding(
  id: string,
  type: BuildingType,
  position: GridPosition
): Building {
  if (typeof id !== "string" || !/^building-[0-9]{6,}$/.test(id)) {
    throw new TypeError("Planned building requires a stable building ID");
  }
  if (!isConstructibleBuildingType(type)) {
    throw new TypeError("The requested building type is not constructible");
  }
  if (!isGridPosition(position)) {
    throw new TypeError("Planned building position must be an integer grid position");
  }

  const spec = getBuildingConstructionSpec(type);
  return {
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id,
    type,
    position: { ...position },
    status: "planned",
    constructionProgress: 0,
    workRequired: spec.workRequired,
    workCompleted: 0,
    requiredMaterials: { ...spec.requiredMaterials },
    reservedMaterials: {
      food: 0,
      wood: 0,
      stone: 0,
      water: 0
    },
    capacity: spec.capacity,
    assignedInhabitantIds: [],
    builderIds: []
  };
}
