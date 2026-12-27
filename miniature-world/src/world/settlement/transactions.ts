import type { Building } from "../model";
import type { SharedStorageState } from "../economy/types";
import { RESOURCE_KINDS } from "../economy/types";
import { getBuildingConstructionSpec, isConstructibleBuildingType } from "./materials";

function assertInventory(inventory: SharedStorageState["inventory"], label: string): void {
  for (const kind of RESOURCE_KINDS) {
    if (!Number.isSafeInteger(inventory[kind]) || inventory[kind] < 0) {
      throw new RangeError(`${label}.${kind} must be a non-negative safe integer`);
    }
  }
}

export interface ConstructionReservation {
  readonly building: Building;
  readonly storage: SharedStorageState;
}

/**
 * Atomically reserves the complete bill for a planned building and assigns its
 * first builder. Insufficient stock returns null without changing either input.
 */
export function reserveConstructionMaterials(
  storage: SharedStorageState,
  building: Building,
  builderId: string
): ConstructionReservation | null {
  if (building.status !== "planned") {
    throw new RangeError("Only a planned building can reserve construction materials");
  }
  if (!isConstructibleBuildingType(building.type)) {
    throw new RangeError("The shared storage fixture or unknown building type cannot be constructed");
  }
  if (!/^building-[0-9]{6,}$/.test(building.id)) {
    throw new TypeError("Construction project requires a stable building ID");
  }
  if (typeof builderId !== "string" || !/^person-[0-9]{6,}$/.test(builderId)) {
    throw new TypeError("Construction requires a stable builder ID");
  }
  const spec = getBuildingConstructionSpec(building.type);
  if (building.workRequired !== spec.workRequired ||
      building.capacity !== spec.capacity ||
      RESOURCE_KINDS.some((kind) =>
        building.requiredMaterials[kind] !== spec.requiredMaterials[kind]
      )) {
    throw new RangeError("Building does not match its canonical construction specification");
  }
  if (building.workCompleted !== 0 || building.constructionProgress !== 0 ||
      RESOURCE_KINDS.some((kind) => building.reservedMaterials[kind] !== 0) ||
      building.builderIds.length !== 0) {
    throw new RangeError("A planned building must not already have work or reserved construction state");
  }
  assertInventory(storage.inventory, "Shared storage inventory");
  if (!Number.isSafeInteger(storage.capacity) || storage.capacity < 0) {
    throw new RangeError("Shared storage capacity must be a non-negative safe integer");
  }
  const total = RESOURCE_KINDS.reduce((sum, kind) => sum + storage.inventory[kind], 0);
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Shared storage inventory total exceeds the safe integer range");
  }
  if (total > storage.capacity) {
    throw new RangeError("Shared storage inventory exceeds capacity");
  }

  for (const kind of RESOURCE_KINDS) {
    if (!Number.isSafeInteger(building.requiredMaterials[kind]) ||
        building.requiredMaterials[kind] < 0) {
      throw new RangeError(`Building required material ${kind} must be a non-negative safe integer`);
    }
    if (storage.inventory[kind] < building.requiredMaterials[kind]) return null;
  }

  const nextInventory = {
    food: storage.inventory.food - building.requiredMaterials.food,
    wood: storage.inventory.wood - building.requiredMaterials.wood,
    stone: storage.inventory.stone - building.requiredMaterials.stone,
    water: storage.inventory.water - building.requiredMaterials.water
  };
  const reservedMaterials = { ...building.requiredMaterials };
  const started: Building = {
    ...building,
    status: "under-construction",
    reservedMaterials,
    builderIds: [builderId]
  };
  return {
    building: started,
    storage: {
      ...storage,
      inventory: nextInventory
    }
  };
}
