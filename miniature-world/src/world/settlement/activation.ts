import type { Building, BuildingType, GridPosition } from "../model";

export interface ActiveFacility {
  readonly id: string;
  readonly type: BuildingType;
  readonly position: GridPosition;
}

export interface OperationalSettlement {
  /** All currently completed building IDs in deterministic ID order. */
  readonly completedBuildingIds: readonly string[];
  readonly completedShelters: readonly ActiveFacility[];
  readonly gatheringHalls: readonly ActiveFacility[];
  readonly wells: readonly ActiveFacility[];
  readonly firepits: readonly ActiveFacility[];
  readonly storage: ActiveFacility | null;
  readonly totalShelterCapacity: number;
  readonly assignedShelterPlaces: number;
  readonly availableShelterPlaces: number;
}

function byId(a: Building, b: Building): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function facility(building: Building): ActiveFacility {
  return {
    id: building.id,
    type: building.type,
    position: { ...building.position }
  };
}

/**
 * Derives the operational facilities from a validated settlement snapshot.
 * Planned and under-construction projects are deliberately invisible to
 * residents until their status becomes completed.
 */
export function deriveOperationalSettlement(
  buildings: readonly Building[]
): OperationalSettlement {
  const completed = buildings
    .filter((building) => building.status === "completed")
    .slice()
    .sort(byId);

  const shelters = completed.filter((building) => building.type === "shelter");
  const storage = completed.find((building) => building.type === "storage") ?? null;
  const totalShelterCapacity = shelters.reduce(
    (total, building) => total + building.capacity,
    0
  );
  const assignedShelterPlaces = shelters.reduce(
    (total, building) => total + building.assignedInhabitantIds.length,
    0
  );

  return {
    completedBuildingIds: completed.map((building) => building.id),
    completedShelters: shelters.map(facility),
    gatheringHalls: completed
      .filter((building) => building.type === "gathering-hall")
      .map(facility),
    wells: completed
      .filter((building) => building.type === "well")
      .map(facility),
    firepits: completed
      .filter((building) => building.type === "firepit")
      .map(facility),
    storage: storage === null ? null : facility(storage),
    totalShelterCapacity,
    assignedShelterPlaces,
    availableShelterPlaces: Math.max(0, totalShelterCapacity - assignedShelterPlaces)
  };
}
