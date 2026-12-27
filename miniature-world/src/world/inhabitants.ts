import type { World } from "../core/world";
import {
  isGridPosition,
  isInsideMap,
  isWalkable,
  INHABITANT_ACTION_KINDS,
  PERSONAL_CARRY_CAPACITY,
  type ActiveActionState,
  type GridPosition,
  type Inhabitant,
  type InhabitantActionKind,
  type InhabitantActionTarget,
  type InhabitantActivity,
  type InhabitantMemory,
  type InhabitantNeeds,
  type InhabitantTraits,
  type WorldMap
} from "./model";
import { validateWorldMap } from "./validation";

const STARTER_NAMES = [
  "Ada",
  "Ben",
  "Cora",
  "Emil",
  "Frida",
  "Gustav",
  "Hana",
  "Ivo",
  "Juna",
  "Kian",
  "Leni",
  "Milo"
] as const;

const ACTIVITIES: readonly InhabitantActivity[] = [
  "idle",
  "walking",
  "working",
  "resting",
  "socializing",
  "building"
];

const MEMORY_KINDS: readonly InhabitantMemory["kind"][] = [
  "resource-found",
  "resource-consumed",
  "social-encounter",
  "help-given",
  "help-received",
  "building-completed",
  "place-discovered"
];

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function rounded(value: number, digits = 3): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function makeTraits(world: World): InhabitantTraits {
  const trait = () => rounded(0.12 + world.random.next() * 0.76);
  return {
    curiosity: trait(),
    sociability: trait(),
    diligence: trait(),
    caution: trait(),
    independence: trait()
  };
}

function makeNeeds(world: World): InhabitantNeeds {
  return {
    hunger: world.random.integer(35, 66),
    energy: world.random.integer(58, 96),
    community: world.random.integer(32, 72),
    shelter: world.random.integer(55, 86),
    belonging: world.random.integer(28, 68)
  };
}

function findStartingPositions(map: WorldMap, count: number): GridPosition[] {
  const originX = map.settlementOrigin.x;
  const originY = map.settlementOrigin.y;
  const candidates = map.cells
    .filter((cell) => cell.walkable)
    .sort((a, b) => {
      const distanceA = (a.x - originX) ** 2 + (a.y - originY) ** 2;
      const distanceB = (b.x - originX) ** 2 + (b.y - originY) ** 2;
      return distanceA - distanceB || a.y - b.y || a.x - b.x;
    });

  if (candidates.length < count) {
    throw new RangeError("Map does not contain enough distinct walkable starting cells");
  }
  return candidates.slice(0, count).map(({ x, y }) => ({ x, y }));
}

/**
 * Creates 8–12 distinct starter inhabitants. The world's seeded PRNG and
 * entity-ID sequence make the result reproducible and snapshot-friendly.
 */
export function createInitialInhabitants(
  world: World,
  map: WorldMap,
  requestedCount?: number
): Inhabitant[] {
  validateWorldMap(map);
  if (map.seed !== world.seed) {
    throw new RangeError("World and map must use the same seed");
  }

  const count = requestedCount ?? world.random.integer(8, 13);
  if (!Number.isSafeInteger(count) || count < 8 || count > 12) {
    throw new RangeError("Starter population must contain between 8 and 12 inhabitants");
  }

  const positions = findStartingPositions(map, count);
  return positions.map((position, index) => {
    const restStartTick = world.random.integer(
      Math.floor(world.clock.ticksPerDay * 0.68),
      Math.max(
        Math.floor(world.clock.ticksPerDay * 0.69) + 1,
        Math.floor(world.clock.ticksPerDay * 0.86)
      )
    );
    const restDurationTicks = world.random.integer(
      Math.max(1, Math.floor(world.clock.ticksPerDay * 0.18)),
      Math.max(2, Math.floor(world.clock.ticksPerDay * 0.32))
    );

    return {
      id: world.createId("person"),
      name: STARTER_NAMES[index],
      position,
      traits: makeTraits(world),
      needs: makeNeeds(world),
      inventory: { food: 0, wood: 0, stone: 0, water: 0 },
      homeBuildingId: null,
      activity: "idle",
      goal: null,
      targetPosition: null,
      activeAction: null,
      memories: [],
      relationships: [],
      schedule: {
        restStartTick,
        restDurationTicks,
        daylightPreference: rounded(0.35 + world.random.next() * 0.6)
      }
    };
  });
}

function validatePositionOnMap(
  value: unknown,
  map: WorldMap,
  fieldName: string,
  requireWalkable: boolean
): asserts value is GridPosition {
  if (!isGridPosition(value) || !isInsideMap(map, value)) {
    throw new RangeError(`${fieldName} must be a valid position inside the map`);
  }
  if (requireWalkable && !isWalkable(map, value)) {
    throw new RangeError(`${fieldName} must be on walkable terrain`);
  }
}

function validateTraits(value: unknown): asserts value is InhabitantTraits {
  if (!isRecord(value)) throw new TypeError("Inhabitant traits must be an object");
  for (const key of ["curiosity", "sociability", "diligence", "caution", "independence"]) {
    if (!isFiniteInRange(value[key], 0, 1)) {
      throw new RangeError(`Trait ${key} must be between 0 and 1`);
    }
  }
}

function validateNeeds(value: unknown): asserts value is InhabitantNeeds {
  if (!isRecord(value)) throw new TypeError("Inhabitant needs must be an object");
  for (const key of ["hunger", "energy", "community", "shelter", "belonging"]) {
    if (!isFiniteInRange(value[key], 0, 100)) {
      throw new RangeError(`Need ${key} must be between 0 and 100`);
    }
  }
}

function validateInventory(value: unknown): void {
  if (!isRecord(value)) throw new TypeError("Inhabitant inventory must be an object");
  let total = 0;
  for (const key of ["food", "wood", "stone", "water"]) {
    if (!Number.isSafeInteger(value[key]) || (value[key] as number) < 0) {
      throw new RangeError(`Inventory ${key} must be a non-negative safe integer`);
    }
    total += value[key] as number;
  }
  if (!Number.isSafeInteger(total)) {
    throw new RangeError("Personal inventory total exceeds the safe integer range");
  }
  if (total > PERSONAL_CARRY_CAPACITY) {
    throw new RangeError(`Personal inventory exceeds carry capacity of ${PERSONAL_CARRY_CAPACITY} units`);
  }
}

function validateMemory(value: unknown, map: WorldMap): asserts value is InhabitantMemory {
  if (!isRecord(value)) throw new TypeError("Inhabitant memory must be an object");
  if (typeof value.id !== "string" || !/^memory-[0-9]{6,}$/.test(value.id)) {
    throw new TypeError("Memory ID must use the stable memory-ID format");
  }
  if (!Number.isSafeInteger(value.tick) || (value.tick as number) < 0) {
    throw new RangeError("Memory tick must be a non-negative safe integer");
  }
  if (!(MEMORY_KINDS as readonly unknown[]).includes(value.kind)) {
    throw new TypeError("Unsupported memory kind");
  }
  if (typeof value.summary !== "string" || value.summary.trim().length === 0) {
    throw new TypeError("Memory summary must not be empty");
  }
  if (value.relatedInhabitantId !== null &&
      (typeof value.relatedInhabitantId !== "string" || value.relatedInhabitantId.length === 0)) {
    throw new TypeError("Memory related inhabitant ID must be a string or null");
  }
  if (value.location !== null) {
    validatePositionOnMap(value.location, map, "Memory location", false);
  }
}

function validateActionTarget(
  value: unknown,
  kind: InhabitantActionKind,
  selfId: string,
  map: WorldMap
): asserts value is InhabitantActionTarget | null {
  const requiresTarget = kind === "socialize" || kind === "explore" ||
    kind === "gather-food" || kind === "gather-wood" ||
    kind === "gather-stone" || kind === "fetch-water" ||
    kind === "build" || kind === "help" || kind === "deposit";
  if (value === null) {
    if (requiresTarget) throw new TypeError(`${kind} action requires a target`);
    return;
  }
  if (!isRecord(value)) throw new TypeError("Active action target must be an object or null");

  const position = value.position;
  const inhabitantId = value.inhabitantId;
  const resourceNodeId = value.resourceNodeId;
  const buildingId = value.buildingId;
  if (position !== null) {
    validatePositionOnMap(position, map, "Active action target position", true);
  }
  for (const [field, fieldValue] of [
    ["inhabitantId", inhabitantId],
    ["resourceNodeId", resourceNodeId],
    ["buildingId", buildingId]
  ] as const) {
    if (fieldValue !== null &&
        (typeof fieldValue !== "string" || fieldValue.trim().length === 0)) {
      throw new TypeError(`Active action target ${field} must be a non-empty string or null`);
    }
  }

  if (kind === "eat") {
    if (position === null || typeof buildingId !== "string" ||
        inhabitantId !== null || resourceNodeId !== null) {
      throw new TypeError("Eat-from-storage action requires the storage position and ID");
    }
  } else if (kind === "socialize") {
    if (typeof inhabitantId !== "string" || inhabitantId === selfId || position === null) {
      throw new TypeError("Social action requires another inhabitant and a target position");
    }
    if (resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Social action cannot reference a resource or building");
    }
  } else if (kind === "explore") {
    if (position === null || inhabitantId !== null ||
        resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Explore action requires only a target position");
    }
  } else if (
    kind === "gather-food" || kind === "gather-wood" ||
    kind === "gather-stone" || kind === "fetch-water"
  ) {
    if (typeof resourceNodeId !== "string" || position === null ||
        inhabitantId !== null || buildingId !== null) {
      throw new TypeError("Gathering action requires a resource-node reference and its map position");
    }
  } else if (kind === "build" || kind === "help") {
    if (position === null || inhabitantId !== null ||
        resourceNodeId !== null || typeof buildingId !== "string") {
      throw new TypeError("Construction action requires a project ID and its site position");
    }
  } else if (kind === "deposit") {
    if (position === null || typeof buildingId !== "string" ||
        inhabitantId !== null || resourceNodeId !== null) {
      throw new TypeError("Deposit action requires the shared storage position and ID");
    }
  } else {
    throw new TypeError(`${kind} action must not contain a target`);
  }
}

function expectedActivity(
  kind: InhabitantActionKind,
  isMoving: boolean
): InhabitantActivity {
  if (isMoving) return "walking";
  switch (kind) {
    case "rest": return "resting";
    case "socialize": return "socializing";
    case "build":
    case "help": return "building";
    case "deposit": return "working";
    case "eat":
    case "gather-food":
    case "gather-wood":
    case "gather-stone":
    case "fetch-water":
    case "explore": return "working";
    case "idle": return "idle";
  }
}

function validateActiveAction(
  value: unknown,
  inhabitant: Record<string, unknown>,
  map: WorldMap,
  currentTick?: number
): asserts value is ActiveActionState {
  if (!isRecord(value)) throw new TypeError("Active action must be an object or null");
  if (!(INHABITANT_ACTION_KINDS as readonly unknown[]).includes(value.kind)) {
    throw new TypeError("Unsupported active action kind");
  }
  const kind = value.kind as InhabitantActionKind;
  validateActionTarget(value.target, kind, inhabitant.id as string, map);

  for (const field of ["startedAtTick", "plannedDurationTicks", "durationTicks", "elapsedTicks"]) {
    if (!Number.isSafeInteger(value[field]) || (value[field] as number) < 0) {
      throw new RangeError(`Active action ${field} must be a non-negative safe integer`);
    }
  }
  if ((value.plannedDurationTicks as number) <= 0 ||
      (value.durationTicks as number) <= 0 ||
      (value.elapsedTicks as number) >= (value.durationTicks as number)) {
    throw new RangeError("Active action duration/progress is inconsistent");
  }
  if ((value.durationTicks as number) < (value.plannedDurationTicks as number)) {
    throw new RangeError("Effective action duration cannot be shorter than its planned duration");
  }
  if (typeof value.effort !== "number" || !Number.isFinite(value.effort) || value.effort < 0) {
    throw new RangeError("Active action effort must be finite and non-negative");
  }
  if (typeof value.score !== "number" || !Number.isFinite(value.score) ||
      value.score < -100 || value.score > 100) {
    throw new RangeError("Active action score must be finite and between -100 and 100");
  }
  if (typeof value.reason !== "string" || value.reason.trim().length === 0) {
    throw new TypeError("Active action must preserve a decision explanation");
  }
  if (currentTick !== undefined &&
      (value.startedAtTick as number) + (value.elapsedTicks as number) !== currentTick) {
    throw new RangeError("Active action elapsed time must match the logical world tick");
  }
  if (!Array.isArray(value.path)) throw new TypeError("Active action path must be an array");
  if (typeof value.pathCost !== "number" || !Number.isFinite(value.pathCost) || value.pathCost < 0) {
    throw new RangeError("Active action path cost must be finite and non-negative");
  }
  if (!Number.isSafeInteger(value.pathIndex) ||
      (value.pathIndex as number) < 0 ||
      (value.pathIndex as number) > value.path.length) {
    throw new RangeError("Active action path index is out of range");
  }

  if (value.path.length === 0) {
    if (value.pathIndex !== 0 || value.target !== null || value.pathCost !== 0) {
      throw new RangeError("An action without a route cannot contain path progress or a target");
    }
  } else {
    const target = value.target as InhabitantActionTarget;
    if (target.position === null || (value.pathIndex as number) < 1) {
      throw new RangeError("A routed action requires a target position and an origin");
    }
    const unique = new Set<string>();
    let measuredPathCost = 0;
    for (let index = 0; index < value.path.length; index += 1) {
      const position = value.path[index];
      validatePositionOnMap(position, map, "Active action path position", true);
      const key = `${position.x},${position.y}`;
      if (unique.has(key)) throw new RangeError("Active action path cannot revisit a cell");
      unique.add(key);
      if (index > 0) {
        const previous = value.path[index - 1] as GridPosition;
        const distance = Math.abs(position.x - previous.x) + Math.abs(position.y - previous.y);
        if (distance !== 1) throw new RangeError("Active action path must use cardinal adjacent cells");

        const fromCell = map.cells[previous.y * map.width + previous.x];
        const toCell = map.cells[position.y * map.width + position.x];
        const terrainCost = toCell.terrain === "grass" ? 1 :
          toCell.terrain === "sand" ? 1.25 :
          toCell.terrain === "forest" ? 1.8 : Number.POSITIVE_INFINITY;
        measuredPathCost += terrainCost + Math.abs(toCell.elevation - fromCell.elevation) * 4;
      }
    }

    const first = value.path[0] as GridPosition;
    const last = value.path[value.path.length - 1] as GridPosition;
    const currentPathPosition = value.path[(value.pathIndex as number) - 1] as GridPosition;
    if (last.x !== target.position.x || last.y !== target.position.y) {
      throw new RangeError("Active action path must end at its target position");
    }
    if (currentPathPosition.x !== (inhabitant.position as GridPosition).x ||
        currentPathPosition.y !== (inhabitant.position as GridPosition).y) {
      throw new RangeError("Inhabitant position must match active action path progress");
    }
    if (Math.abs(measuredPathCost - (value.pathCost as number)) > 1e-8) {
      throw new RangeError("Active action path cost does not match the stored route");
    }
    const pathSteps = value.path.length - 1;
    if ((value.durationTicks as number) < pathSteps) {
      throw new RangeError("Active action duration must allow at least one tick per path step");
    }
    const expectedIndex = 1 + Math.floor(
      (value.elapsedTicks as number) * pathSteps / (value.durationTicks as number)
    );
    if (value.pathIndex !== expectedIndex) {
      throw new RangeError("Active action path index does not match elapsed time");
    }
    if (!isWalkable(map, first)) {
      throw new RangeError("Active action path origin must be walkable");
    }
    if (value.path.length > 1 && (value.pathCost as number) <= 0) {
      throw new RangeError("A multi-cell active route must have positive traversal cost");
    }
  }

  if (inhabitant.goal !== kind) {
    throw new RangeError("Inhabitant goal must match its active action kind");
  }
  const targetPosition = (value.target as InhabitantActionTarget | null)?.position ?? null;
  const storedTarget = inhabitant.targetPosition as GridPosition | null;
  if (JSON.stringify(targetPosition) !== JSON.stringify(storedTarget)) {
    throw new RangeError("Inhabitant target position must match its active action");
  }
  const isMoving = value.path.length > 1 && (value.pathIndex as number) < value.path.length;
  if (inhabitant.activity !== expectedActivity(kind, isMoving)) {
    throw new RangeError("Inhabitant activity does not match its active action state");
  }
}

function validateRelationship(value: unknown, selfId: string): void {
  if (!isRecord(value)) throw new TypeError("Inhabitant relationship must be an object");
  if (typeof value.otherInhabitantId !== "string" ||
      value.otherInhabitantId.length === 0 ||
      value.otherInhabitantId === selfId) {
    throw new TypeError("Relationship must reference another inhabitant");
  }
  if (!isFiniteInRange(value.trust, 0, 1) || !isFiniteInRange(value.affinity, 0, 1)) {
    throw new RangeError("Relationship trust and affinity must be between 0 and 1");
  }
  if (!Number.isSafeInteger(value.interactionCount) || (value.interactionCount as number) < 0) {
    throw new RangeError("Relationship interaction count must be a non-negative integer");
  }
  if (value.lastInteractionTick !== null &&
      (!Number.isSafeInteger(value.lastInteractionTick) || (value.lastInteractionTick as number) < 0)) {
    throw new RangeError("Relationship last interaction tick must be a non-negative integer or null");
  }
}

export function validateInhabitant(
  input: unknown,
  map: WorldMap,
  ticksPerDay: number,
  currentTick?: number
): asserts input is Inhabitant {
  if (!isRecord(input)) throw new TypeError("Inhabitant must be a plain object");
  if (typeof input.id !== "string" || !/^person-[0-9]{6,}$/.test(input.id)) {
    throw new TypeError("Inhabitant ID must use the stable person-ID format");
  }
  if (typeof input.name !== "string" || input.name.trim().length === 0) {
    throw new TypeError("Inhabitant name must not be empty");
  }

  validatePositionOnMap(input.position, map, "Inhabitant position", true);
  validateTraits(input.traits);
  validateNeeds(input.needs);
  validateInventory(input.inventory);

  if (input.homeBuildingId !== null &&
      (typeof input.homeBuildingId !== "string" || input.homeBuildingId.length === 0)) {
    throw new TypeError("Home building ID must be a non-empty string or null");
  }
  if (!(ACTIVITIES as readonly unknown[]).includes(input.activity)) {
    throw new TypeError("Unsupported inhabitant activity");
  }
  if (input.goal !== null && typeof input.goal !== "string") {
    throw new TypeError("Inhabitant goal must be a string or null");
  }
  if (input.targetPosition !== null) {
    validatePositionOnMap(input.targetPosition, map, "Inhabitant target position", true);
  }
  if (input.activeAction === null) {
    if (input.goal !== null || input.targetPosition !== null || input.activity !== "idle") {
      throw new RangeError("An inhabitant without an active action must be idle and have no target");
    }
  } else {
    validateActiveAction(input.activeAction, input, map, currentTick);
  }

  if (!Array.isArray(input.memories)) throw new TypeError("Inhabitant memories must be an array");
  const memoryIds = new Set<string>();
  for (const memory of input.memories) {
    validateMemory(memory, map);
    if (memoryIds.has(memory.id)) throw new RangeError("Inhabitant memory IDs must be unique");
    memoryIds.add(memory.id);
  }

  if (!Array.isArray(input.relationships)) {
    throw new TypeError("Inhabitant relationships must be an array");
  }
  const relatedIds = new Set<string>();
  for (const relationship of input.relationships) {
    validateRelationship(relationship, input.id);
    const relatedId = (relationship as { otherInhabitantId: string }).otherInhabitantId;
    if (relatedIds.has(relatedId)) {
      throw new RangeError("An inhabitant may only have one relationship entry per person");
    }
    relatedIds.add(relatedId);
  }

  if (!Number.isSafeInteger(ticksPerDay) || ticksPerDay <= 0) {
    throw new RangeError("ticksPerDay must be a positive safe integer");
  }
  if (!isRecord(input.schedule)) throw new TypeError("Inhabitant schedule must be an object");
  if (!Number.isSafeInteger(input.schedule.restStartTick) ||
      (input.schedule.restStartTick as number) < 0 ||
      (input.schedule.restStartTick as number) >= ticksPerDay) {
    throw new RangeError("Rest start must be inside the world day");
  }
  if (!Number.isSafeInteger(input.schedule.restDurationTicks) ||
      (input.schedule.restDurationTicks as number) <= 0 ||
      (input.schedule.restDurationTicks as number) > ticksPerDay) {
    throw new RangeError("Rest duration must be from 1 to ticksPerDay");
  }
  if (!isFiniteInRange(input.schedule.daylightPreference, 0, 1)) {
    throw new RangeError("Daylight preference must be between 0 and 1");
  }
}

/** Validates the population and all cross-inhabitant references. */
export function validateInhabitants(
  input: unknown,
  map: WorldMap,
  ticksPerDay: number,
  currentTick?: number
): asserts input is Inhabitant[] {
  if (!Array.isArray(input)) throw new TypeError("Inhabitants must be an array");

  const ids = new Set<string>();
  for (const inhabitant of input) {
    validateInhabitant(inhabitant, map, ticksPerDay, currentTick);
    if (ids.has(inhabitant.id)) throw new RangeError("Inhabitant IDs must be unique");
    ids.add(inhabitant.id);
  }

  const globalMemoryIds = new Set<string>();
  for (const inhabitant of input) {
    for (const memory of inhabitant.memories) {
      if (globalMemoryIds.has(memory.id)) {
        throw new RangeError("Memory IDs must be unique across the entire population");
      }
      globalMemoryIds.add(memory.id);
    }
    for (const relationship of inhabitant.relationships) {
      if (!ids.has(relationship.otherInhabitantId)) {
        throw new RangeError("Relationship references an unknown inhabitant");
      }
    }
    for (const memory of inhabitant.memories) {
      if (memory.relatedInhabitantId !== null && !ids.has(memory.relatedInhabitantId)) {
        throw new RangeError("Memory references an unknown inhabitant");
      }
    }
    const actionTarget = inhabitant.activeAction?.target;
    if (actionTarget?.inhabitantId !== null && actionTarget?.inhabitantId !== undefined &&
        !ids.has(actionTarget.inhabitantId)) {
      throw new RangeError("Active action references an unknown inhabitant");
    }
  }
}
