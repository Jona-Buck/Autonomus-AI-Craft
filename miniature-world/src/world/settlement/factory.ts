import {
  BUILDING_SCHEMA_VERSION,
  type Building,
  type ResourceInventory
} from "../model";
import type { SharedStorageState } from "../economy/types";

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
