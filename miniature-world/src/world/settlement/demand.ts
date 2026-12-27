import type { Building, Inhabitant } from "../model";
import type { ResourceKind, SharedStorageState } from "../economy/types";
import { getBuildingConstructionSpec } from "./materials";

export interface ResourceStockDemand {
  readonly current: number;
  readonly target: number;
  readonly shortage: number;
  /** 0 means the target is met; 1 means none of the target is available. */
  readonly urgency: number;
}

export interface HousingDemand {
  readonly population: number;
  readonly housedResidents: number;
  readonly unhousedResidents: number;
  readonly completedCapacity: number;
  readonly completedOccupancy: number;
  readonly availableCompletedPlaces: number;
  readonly plannedCapacity: number;
  readonly underConstructionCapacity: number;
  readonly projectedCapacity: number;
  readonly capacityDeficit: number;
  readonly priority: number;
  readonly hasPendingShelterProject: boolean;
  readonly shouldPlanShelter: boolean;
}

export interface SettlementDemand {
  readonly housing: HousingDemand;
  readonly resources: Readonly<Record<ResourceKind, ResourceStockDemand>>;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function safeTarget(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Settlement resource target must be a non-negative safe integer");
  }
  return value;
}

function resourceCurrentStock(
  kind: ResourceKind,
  population: readonly Inhabitant[],
  storage: SharedStorageState
): number {
  let total = storage.inventory[kind];
  for (const resident of population) {
    total += resident.inventory[kind];
    const action = resident.activeAction?.kind;
    const pendingResource = action === "gather-food" ? "food" :
      action === "gather-wood" ? "wood" :
      action === "gather-stone" ? "stone" :
      action === "fetch-water" ? "water" : null;
    if (pendingResource === kind) total += 1;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError(`Settlement ${kind} stock exceeds the safe integer range`);
  }
  return total;
}

/**
 * Derives settlement pressure exclusively from the current authoritative
 * population, buildings and shared-store snapshot. It is pure and does not
 * mutate world state or consume the simulation PRNG.
 *
 * Shelter demand uses total completed and committed capacity. Only one new
 * shelter may be planned at a time; planned and active projects reserve
 * future capacity so the settlement does not create duplicate projects.
 *
 * Food reserve targets scale with population and average hunger. Durable
 * construction materials are targeted only for planned projects or the next
 * justified shelter. Water has no reserve target until a resident need
 * actually consumes it.
 */
export function calculateSettlementDemand(
  population: readonly Inhabitant[],
  buildings: readonly Building[],
  storage: SharedStorageState
): SettlementDemand {
  if (!Array.isArray(population) || !Array.isArray(buildings)) {
    throw new TypeError("Settlement demand requires population and building arrays");
  }

  const housedResidents = population.filter((resident) =>
    resident.homeBuildingId !== null
  ).length;
  const unhousedResidents = population.length - housedResidents;

  const shelters = buildings.filter((building) => building.type === "shelter");
  const completedShelters = shelters.filter((building) => building.status === "completed");
  const plannedShelters = shelters.filter((building) => building.status === "planned");
  const activeShelters = shelters.filter((building) => building.status === "under-construction");

  const completedCapacity = completedShelters.reduce((sum, shelter) =>
    sum + shelter.capacity, 0);
  const completedOccupancy = completedShelters.reduce((sum, shelter) =>
    sum + shelter.assignedInhabitantIds.length, 0);
  const availableCompletedPlaces = Math.max(0, completedCapacity - completedOccupancy);
  const plannedCapacity = plannedShelters.reduce((sum, shelter) => sum + shelter.capacity, 0);
  const underConstructionCapacity = activeShelters.reduce(
    (sum, shelter) => sum + shelter.capacity, 0
  );
  const projectedCapacity = completedCapacity + plannedCapacity + underConstructionCapacity;
  const capacityDeficit = Math.max(0, population.length - projectedCapacity);
  const hasPendingShelterProject = plannedShelters.length + activeShelters.length > 0;
  const priority = population.length === 0
    ? 0
    : clamp01(capacityDeficit / population.length);
  const housing: HousingDemand = {
    population: population.length,
    housedResidents,
    unhousedResidents,
    completedCapacity,
    completedOccupancy,
    availableCompletedPlaces,
    plannedCapacity,
    underConstructionCapacity,
    projectedCapacity,
    capacityDeficit,
    priority,
    hasPendingShelterProject,
    shouldPlanShelter: capacityDeficit > 0 && !hasPendingShelterProject
  };

  const averageHunger = population.length === 0
    ? 100
    : population.reduce((sum, resident) => sum + resident.needs.hunger, 0) /
      population.length;
  const foodPerResident = 0.55 + (100 - averageHunger) / 200;
  const foodReserveTarget = population.length === 0
    ? 0
    : Math.max(2, Math.ceil(population.length * foodPerResident));

  const plannedMaterialTargets: Record<ResourceKind, number> = {
    food: 0,
    wood: 0,
    stone: 0,
    water: 0
  };
  for (const building of buildings) {
    if (building.status !== "planned") continue;
    for (const kind of ["food", "wood", "stone", "water"] as const) {
      plannedMaterialTargets[kind] += Math.max(
        0,
        building.requiredMaterials[kind] - building.reservedMaterials[kind]
      );
    }
  }

  if (housing.shouldPlanShelter) {
    const nextShelter = getBuildingConstructionSpec("shelter").requiredMaterials;
    plannedMaterialTargets.wood += nextShelter.wood;
    plannedMaterialTargets.stone += nextShelter.stone;
  }

  const targets: Record<ResourceKind, number> = {
    food: Math.max(foodReserveTarget, plannedMaterialTargets.food),
    wood: plannedMaterialTargets.wood,
    stone: plannedMaterialTargets.stone,
    water: plannedMaterialTargets.water
  };

  const resources = {} as Record<ResourceKind, ResourceStockDemand>;
  for (const kind of ["food", "wood", "stone", "water"] as const) {
    const current = resourceCurrentStock(kind, population, storage);
    const target = safeTarget(targets[kind]);
    const shortage = Math.max(0, target - current);
    resources[kind] = {
      current,
      target,
      shortage,
      urgency: target === 0 ? 0 : clamp01(shortage / target)
    };
  }

  return { housing, resources };
}
