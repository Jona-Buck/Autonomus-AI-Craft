import type { Building } from "../model";
import type { SharedStorageState } from "../economy/types";
import { RESOURCE_KINDS } from "../economy/types";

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
  if (building.type === "storage") {
    throw new RangeError("The shared storage fixture cannot be constructed as a new project");
  }
  if (typeof builderId !== "string" || builderId.length === 0) {
    throw new TypeError("Construction requires a valid first builder ID");
  }
  assertInventory(storage.inventory, "Shared storage inventory");
  if (!Number.isSafeInteger(storage.capacity) || storage.capacity < 0) {
    throw new RangeError("Shared storage capacity must be a non-negative safe integer");
  }
  const total = RESOURCE_KINDS.reduce((sum, kind) => sum + storage.inventory[kind], 0);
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
