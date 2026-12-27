import type {
  Building,
  GridPosition,
  Inhabitant,
  WorldMap
} from "../model";
import type { ResourceNodeState } from "../economy/types";
import { findPath } from "../pathfinding";
import { getConstructionWorkPositions } from "./placement";

export interface ShelterAssignment {
  readonly residentId: string;
  readonly shelterId: string;
  readonly shelterPosition: GridPosition;
  /** Reachable adjacent tile used as the shelter's access point. */
  readonly accessPosition: GridPosition;
  readonly pathCost: number;
  readonly shelterNeedBefore: number;
  readonly shelterNeedAfter: number;
  readonly assignedResidentCount: number;
  readonly shelterCapacity: number;
}

export interface ShelterAssignmentResult {
  readonly inhabitants: Inhabitant[];
  readonly buildings: Building[];
  readonly assignments: readonly ShelterAssignment[];
}

interface ReachableShelter {
  readonly shelterId: string;
  readonly shelterIndex: number;
  readonly shelterPosition: GridPosition;
  readonly accessPosition: GridPosition;
  readonly pathCost: number;
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareReachableShelters(a: ReachableShelter, b: ReachableShelter): number {
  if (Math.abs(a.pathCost - b.pathCost) > 1e-9) {
    return a.pathCost - b.pathCost;
  }
  return compareIds(a.shelterId, b.shelterId) ||
    a.accessPosition.y - b.accessPosition.y ||
    a.accessPosition.x - b.accessPosition.x;
}

function findReachableShelter(
  map: WorldMap,
  resident: Inhabitant,
  buildings: readonly Building[],
  resourceNodes: readonly ResourceNodeState[]
): ReachableShelter | null {
  const blockedBuildingPositions = new Set(
    buildings
      .filter((building) => building.id !== resident.homeBuildingId)
      .map((building) => positionKey(building.position))
  );
  const blockedResourcePositions = new Set(
    resourceNodes.map((node) => positionKey(node.position))
  );

  const candidates: ReachableShelter[] = [];
  for (let shelterIndex = 0; shelterIndex < buildings.length; shelterIndex += 1) {
    const shelter = buildings[shelterIndex];
    if (shelter.type !== "shelter" || shelter.status !== "completed" ||
        shelter.assignedInhabitantIds.length >= shelter.capacity) {
      continue;
    }

    for (const accessPosition of getConstructionWorkPositions(map, shelter)) {
      const key = positionKey(accessPosition);
      if (blockedBuildingPositions.has(key) || blockedResourcePositions.has(key)) {
        continue;
      }

      const path = findPath(map, resident.position, accessPosition);
      if (path === null) continue;
      const crossesObstacle = path.positions.slice(1).some((position) => {
        const pathKey = positionKey(position);
        return blockedBuildingPositions.has(pathKey) || blockedResourcePositions.has(pathKey);
      });
      if (crossesObstacle) continue;

      candidates.push({
        shelterId: shelter.id,
        shelterIndex,
        shelterPosition: { ...shelter.position },
        accessPosition: { ...accessPosition },
        pathCost: path.totalCost
      });
    }
  }

  return candidates.sort(compareReachableShelters)[0] ?? null;
}

/**
 * Assigns homeless residents to reachable completed shelters.
 *
 * The most unsatisfied shelter need is served first; ties use stable resident
 * IDs. Each assignment updates both the resident's homeBuildingId and the
 * shelter's assignedInhabitantIds in returned copies. The function never
 * mutates caller-owned inputs and never exceeds shelter capacity.
 */
export function assignHomelessResidentsToShelters(
  map: WorldMap,
  buildings: readonly Building[],
  inhabitants: readonly Inhabitant[],
  resourceNodes: readonly ResourceNodeState[]
): ShelterAssignmentResult {
  const nextBuildings = buildings.map((building) => ({
    ...building,
    position: { ...building.position },
    requiredMaterials: { ...building.requiredMaterials },
    reservedMaterials: { ...building.reservedMaterials },
    assignedInhabitantIds: [...building.assignedInhabitantIds],
    builderIds: [...building.builderIds]
  }));
  const nextInhabitants = inhabitants.map((resident) => ({
    ...resident,
    position: { ...resident.position },
    needs: { ...resident.needs },
    inventory: { ...resident.inventory },
    memories: [...resident.memories],
    relationships: [...resident.relationships]
  }));

  const homeless = nextInhabitants
    .map((resident, index) => ({ resident, index }))
    .filter(({ resident }) => resident.homeBuildingId === null)
    .sort((a, b) =>
      a.resident.needs.shelter - b.resident.needs.shelter ||
      compareIds(a.resident.id, b.resident.id)
    );

  const assignments: ShelterAssignment[] = [];
  for (const entry of homeless) {
    const currentResident = nextInhabitants[entry.index];
    const reachable = findReachableShelter(
      map,
      currentResident,
      nextBuildings,
      resourceNodes
    );
    if (reachable === null) continue;

    const shelter = nextBuildings[reachable.shelterIndex];
    if (shelter.assignedInhabitantIds.length >= shelter.capacity) {
      // Capacity may have changed due to an earlier resident in this pass.
      continue;
    }

    const shelterNeedBefore = currentResident.needs.shelter;
    const shelterNeedAfter = Math.min(100, shelterNeedBefore + 45);
    const assignedResidentIds = [...shelter.assignedInhabitantIds, currentResident.id];
    nextBuildings[reachable.shelterIndex] = {
      ...shelter,
      assignedInhabitantIds: assignedResidentIds
    };
    nextInhabitants[entry.index] = {
      ...currentResident,
      homeBuildingId: shelter.id,
      needs: {
        ...currentResident.needs,
        shelter: shelterNeedAfter
      }
    };

    assignments.push({
      residentId: currentResident.id,
      shelterId: shelter.id,
      shelterPosition: { ...shelter.position },
      accessPosition: { ...reachable.accessPosition },
      pathCost: reachable.pathCost,
      shelterNeedBefore,
      shelterNeedAfter,
      assignedResidentCount: assignedResidentIds.length,
      shelterCapacity: shelter.capacity
    });
  }

  return {
    inhabitants: nextInhabitants,
    buildings: nextBuildings,
    assignments
  };
}
