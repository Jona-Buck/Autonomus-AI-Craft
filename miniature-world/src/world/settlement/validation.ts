import {
  BUILDING_SCHEMA_VERSION,
  isBuildable,
  isGridPosition,
  type Building,
  type BuildingType,
  type Inhabitant,
  type ResourceInventory,
  type WorldMap
} from "../model";
import type { SharedStorageState, ResourceNodeState as EconomyResourceNode } from "../economy/types";
import { RESOURCE_KINDS } from "../economy/types";
import { getConstructionWorkPositions, MAX_BUILDERS_PER_PROJECT } from "./placement";
import {
  getBuildingConstructionSpec,
  isConstructibleBuildingType
} from "./materials";

export const MIN_BUILDING_CHEBYSHEV_DISTANCE = 2;

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isId(value: unknown, prefix: string): value is string {
  return typeof value === "string" && new RegExp(`^${prefix}-[0-9]{6,}$`).test(value);
}

function zeroInventory(): ResourceInventory {
  return { food: 0, wood: 0, stone: 0, water: 0 };
}

function inventoryTotal(inventory: ResourceInventory): number {
  return RESOURCE_KINDS.reduce((sum, kind) => sum + inventory[kind], 0);
}

function validateInventory(value: unknown, label: string): asserts value is ResourceInventory {
  if (!isRecord(value)) throw new TypeError(`${label} must be an object`);
  for (const kind of RESOURCE_KINDS) {
    if (!Number.isSafeInteger(value[kind]) || (value[kind] as number) < 0) {
      throw new RangeError(`${label}.${kind} must be a non-negative safe integer`);
    }
  }
  if (!Number.isSafeInteger(inventoryTotal(value as unknown as ResourceInventory))) {
    throw new RangeError(`${label} total exceeds the safe integer range`);
  }
}

function sameInventory(a: ResourceInventory, b: ResourceInventory): boolean {
  return RESOURCE_KINDS.every((kind) => a[kind] === b[kind]);
}

export function validateBuilding(
  value: unknown,
  map: WorldMap
): asserts value is Building {
  if (!isRecord(value)) throw new TypeError("Building must be a plain object");
  if (value.schemaVersion !== BUILDING_SCHEMA_VERSION) {
    throw new RangeError("Unsupported building schema version");
  }
  const allowedFields = new Set([
    "schemaVersion", "id", "type", "position", "status", "constructionProgress",
    "workRequired", "workCompleted", "requiredMaterials", "reservedMaterials",
    "capacity", "assignedInhabitantIds", "builderIds"
  ]);
  const unknownFields = Object.keys(value).filter((key) => !allowedFields.has(key));
  if (unknownFields.length > 0) {
    throw new TypeError(`Building contains unsupported fields: ${unknownFields.join(", ")}`);
  }

  const type = value.type;
  const validTypes: readonly BuildingType[] = [
    "shelter", "storage", "gathering-hall", "well", "firepit"
  ];
  if (typeof type !== "string" || !validTypes.includes(type as BuildingType)) {
    throw new TypeError("Unsupported building type");
  }

  if (!isId(value.id, type === "storage" ? "storage" : "building")) {
    throw new TypeError("Building ID must use its stable building-ID format");
  }
  if (!isGridPosition(value.position) || !isBuildable(map, value.position)) {
    throw new RangeError("Building site must be on a buildable map cell");
  }

  if (value.status !== "planned" &&
      value.status !== "under-construction" &&
      value.status !== "completed") {
    throw new TypeError("Unsupported building construction status");
  }

  for (const field of ["constructionProgress", "workRequired", "workCompleted", "capacity"]) {
    if (!Number.isSafeInteger(value[field]) || (value[field] as number) < 0) {
      throw new RangeError(`Building ${field} must be a non-negative safe integer`);
    }
  }
  if ((value.constructionProgress as number) > 100) {
    throw new RangeError("Building construction progress cannot exceed 100 percent");
  }
  if ((value.workCompleted as number) > (value.workRequired as number)) {
    throw new RangeError("Building work completed cannot exceed required work");
  }

  validateInventory(value.requiredMaterials, "Building required materials");
  validateInventory(value.reservedMaterials, "Building reserved materials");
  const requiredMaterials = value.requiredMaterials as ResourceInventory;
  const reservedMaterials = value.reservedMaterials as ResourceInventory;

  if (type !== "storage") {
    if (!isConstructibleBuildingType(type)) {
      throw new TypeError("Building type has no construction specification");
    }
    const constructionSpec = getBuildingConstructionSpec(type);
    if (!sameInventory(requiredMaterials, constructionSpec.requiredMaterials)) {
      throw new RangeError("Building required materials do not match its canonical construction bill");
    }
    if (value.workRequired !== constructionSpec.workRequired) {
      throw new RangeError("Building work requirement does not match its canonical construction specification");
    }
    if (value.capacity !== constructionSpec.capacity) {
      throw new RangeError("Building capacity does not match its canonical construction specification");
    }
  }

  const expectedProgress = (value.workRequired as number) === 0
    ? 100
    : Math.floor((value.workCompleted as number) * 100 / (value.workRequired as number));
  if (value.constructionProgress !== expectedProgress) {
    throw new RangeError("Building construction percentage must match its work counters");
  }

  const emptyReserved = sameInventory(reservedMaterials, zeroInventory());
  if (value.status === "planned") {
    if (value.workCompleted !== 0 || value.constructionProgress !== 0 ||
        !emptyReserved) {
      throw new RangeError("A planned building cannot have progress or reserved materials");
    }
    if (!emptyReserved && inventoryTotal(reservedMaterials) > 0) {
      throw new RangeError("A planned building cannot reserve construction materials");
    }
  } else if (value.status === "under-construction") {
    if ((value.workRequired as number) <= 0 ||
        (value.workCompleted as number) >= (value.workRequired as number)) {
      throw new RangeError("An active construction project must have unfinished work");
    }
    if (!sameInventory(reservedMaterials, requiredMaterials)) {
      throw new RangeError("An active construction project must hold its complete material reservation");
    }
  } else {
    if (value.constructionProgress !== 100 ||
        value.workCompleted !== value.workRequired ||
        !emptyReserved) {
      throw new RangeError("A completed building must have full progress and no reserved materials");
    }
  }

  if (!Array.isArray(value.assignedInhabitantIds)) {
    throw new TypeError("Building assigned inhabitants must be an array");
  }
  if (!Array.isArray(value.builderIds)) {
    throw new TypeError("Building builders must be an array");
  }

  if (type !== "storage" && (value.workRequired as number) <= 0) {
    throw new RangeError("A non-storage building must require positive construction work");
  }

  if (type === "storage") {
    if (value.status !== "completed" || value.capacity !== 0 ||
        value.assignedInhabitantIds.length !== 0 ||
        value.builderIds.length !== 0) {
      throw new RangeError("The shared storage building is a completed economic fixture, not a construction project");
    }
  } else if (type === "shelter") {
    if ((value.capacity as number) <= 0) {
      throw new RangeError("A shelter must have a positive resident capacity");
    }
  } else if (value.capacity !== 0) {
    throw new RangeError("Only shelters may have resident capacity");
  }

  const assigned = new Set<string>();
  for (const id of value.assignedInhabitantIds) {
    if (!isId(id, "person")) throw new TypeError("Assigned resident ID is invalid");
    if (assigned.has(id)) throw new RangeError("A building cannot assign one resident more than once");
    assigned.add(id);
  }
  if (assigned.size > (value.capacity as number)) {
    throw new RangeError("Building resident assignments exceed its capacity");
  }
  if (assigned.size > 0 && (type !== "shelter" || value.status !== "completed")) {
    throw new RangeError("Only completed shelters may have assigned residents");
  }

  if (value.builderIds.length > MAX_BUILDERS_PER_PROJECT) {
    throw new RangeError("Construction project exceeds its maximum builder count");
  }
  const builders = new Set<string>();
  for (const id of value.builderIds) {
    if (!isId(id, "person")) throw new TypeError("Builder ID is invalid");
    if (builders.has(id)) throw new RangeError("A building cannot assign one builder more than once");
    builders.add(id);
  }
  if (builders.size > 0 && value.status !== "under-construction") {
    throw new RangeError("Only an active construction project may have builders");
  }
}

export function validateBuildings(
  value: unknown,
  map: WorldMap,
  inhabitants: readonly Inhabitant[],
  resourceNodes: readonly EconomyResourceNode[],
  storage: SharedStorageState
): asserts value is Building[] {
  if (!Array.isArray(value)) throw new TypeError("Buildings must be an array");
  const buildingIds = new Set<string>();
  const buildingPositions = new Set<string>();
  const inhabitantById = new Map(inhabitants.map((person) => [person.id, person]));
  const assignedResidents = new Set<string>();
  const builders = new Map<string, string>();
  const reservedWorkPositions = new Set<string>();

  for (const building of value) {
    validateBuilding(building, map);
    if (buildingIds.has(building.id)) throw new RangeError("Building IDs must be unique");
    buildingIds.add(building.id);

    const positionKey = `${building.position.x},${building.position.y}`;
    if (buildingPositions.has(positionKey)) {
      throw new RangeError("Building positions must be unique");
    }
    buildingPositions.add(positionKey);

    if (building.status !== "completed" && inhabitants.some((person) =>
      person.position.x === building.position.x &&
      person.position.y === building.position.y
    )) {
      throw new RangeError("An active building site cannot be occupied by an inhabitant");
    }

    for (const personId of building.assignedInhabitantIds) {
      if (!inhabitantById.has(personId)) {
        throw new RangeError("Building assignment references an unknown inhabitant");
      }
      if (assignedResidents.has(personId)) {
        throw new RangeError("An inhabitant cannot be assigned to more than one shelter");
      }
      assignedResidents.add(personId);
    }

    for (const builderId of building.builderIds) {
      if (!inhabitantById.has(builderId)) {
        throw new RangeError("Construction project references an unknown builder");
      }
      if (builders.has(builderId)) {
        throw new RangeError("A builder cannot work on multiple projects at once");
      }
      builders.set(builderId, building.id);
    }
  }

  const allBuildings = value as Building[];
  for (let left = 0; left < allBuildings.length; left += 1) {
    for (let right = left + 1; right < allBuildings.length; right += 1) {
      const a = allBuildings[left].position;
      const b = allBuildings[right].position;
      const distance = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      if (distance < MIN_BUILDING_CHEBYSHEV_DISTANCE) {
        throw new RangeError("Buildings must have at least one clear tile between them");
      }
    }
  }

  const nodePositions = new Set(resourceNodes.map((node) =>
    `${node.position.x},${node.position.y}`
  ));
  for (const building of value as Building[]) {
    const key = `${building.position.x},${building.position.y}`;
    if (nodePositions.has(key)) {
      throw new RangeError("A building site cannot overlap a resource node");
    }
  }

  const storageBuildings = (value as Building[]).filter((building) => building.type === "storage");
  if (storageBuildings.length !== 1) {
    throw new RangeError("A world with a map must contain exactly one shared-storage building");
  }
  const storeBuilding = storageBuildings[0];
  if (storeBuilding.id !== storage.id ||
      storeBuilding.position.x !== storage.position.x ||
      storeBuilding.position.y !== storage.position.y) {
    throw new RangeError("The storage building must match the shared-storage state");
  }

  for (const inhabitant of inhabitants) {
    if (inhabitant.homeBuildingId === null) {
      if (assignedResidents.has(inhabitant.id)) {
        throw new RangeError("Building assignment and resident home reference disagree");
      }
    } else {
      const home = (value as Building[]).find((building) =>
        building.id === inhabitant.homeBuildingId
      );
      if (!home || home.type !== "shelter" || home.status !== "completed" ||
          !home.assignedInhabitantIds.includes(inhabitant.id)) {
        throw new RangeError("Resident home must reference a completed shelter with a matching assignment");
      }
      if (!assignedResidents.has(inhabitant.id)) {
        throw new RangeError("Resident home assignment is missing from its shelter");
      }
    }

    const active = inhabitant.activeAction;
    if (active?.kind === "build" || active?.kind === "help") {
      const targetId = active.target?.buildingId;
      if (targetId === null || targetId === undefined) {
        throw new RangeError("Construction action must reference a building project");
      }
      const project = (value as Building[]).find((building) => building.id === targetId);
      const workPosition = active.target?.position;
      const validWorkPositions = project
        ? getConstructionWorkPositions(map, project)
        : [];
      const workPositionKey = workPosition === null || workPosition === undefined
        ? ""
        : `${workPosition.x},${workPosition.y}`;
      const workPositionOccupiedByOther = workPosition !== null &&
        workPosition !== undefined &&
        inhabitants.some((person) =>
          person.id !== inhabitant.id &&
          person.position.x === workPosition.x &&
          person.position.y === workPosition.y
        );
      if (!project) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: referenced building project is missing");
      }
      if (project.status !== "under-construction") {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: target project is not under construction");
      }
      if (!project.builderIds.includes(inhabitant.id)) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: resident is not listed as a project builder");
      }
      if (workPosition === null || workPosition === undefined) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: work position is missing");
      }
      if (!validWorkPositions.some((position) =>
        position.x === workPosition.x && position.y === workPosition.y
      )) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: work position is not adjacent and walkable");
      }
      if (buildingPositions.has(workPositionKey)) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: work position overlaps a building");
      }
      if (nodePositions.has(workPositionKey)) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: work position overlaps a resource node");
      }
      if (workPositionOccupiedByOther) {
        const occupyingResident = inhabitants.find((person) =>
          person.id !== inhabitant.id &&
          person.position.x === workPosition.x &&
          person.position.y === workPosition.y
        )!;
        throw new RangeError(
          `Active construction action must reserve a unique, free adjacent work station for its project: builder ${inhabitant.id} on project ${project.id} has station ${workPositionKey} occupied by ${occupyingResident.id}; occupant action ${occupyingResident.activeAction?.kind ?? "idle"}, target ${occupyingResident.targetPosition === null ? "none" : `${occupyingResident.targetPosition.x},${occupyingResident.targetPosition.y}`}`
        );
      }
      if (reservedWorkPositions.has(workPositionKey)) {
        throw new RangeError("Active construction action must reserve a unique, free adjacent work station for its project: work position is already reserved by another builder");
      }
      reservedWorkPositions.add(workPositionKey);
    }

    const projectId = builders.get(inhabitant.id);
    if (projectId !== undefined &&
        ((active?.kind !== "build" && active?.kind !== "help") ||
         active.target?.buildingId !== projectId)) {
      throw new RangeError("Every assigned builder must have a matching active construction action");
    }
  }

  // Every under-construction project's builder list is checked above; this
  // final count guards against hidden builder references or duplicate IDs.
  const expectedBuilderCount = (value as Building[]).reduce(
    (count, building) => count + building.builderIds.length,
    0
  );
  if (builders.size !== expectedBuilderCount) {
    throw new RangeError("Construction builder references are inconsistent");
  }
}

export function emptyBuildingInventory(): ResourceInventory {
  return zeroInventory();
}
