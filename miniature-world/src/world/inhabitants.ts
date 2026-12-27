import type { World } from "../core/world";
import {
  isGridPosition,
  isInsideMap,
  isWalkable,
  type GridPosition,
  type Inhabitant,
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
  for (const key of ["food", "wood", "stone", "water"]) {
    if (!Number.isSafeInteger(value[key]) || (value[key] as number) < 0) {
      throw new RangeError(`Inventory ${key} must be a non-negative safe integer`);
    }
  }
}

function validateMemory(value: unknown, map: WorldMap): asserts value is InhabitantMemory {
  if (!isRecord(value)) throw new TypeError("Inhabitant memory must be an object");
  if (typeof value.id !== "string" || value.id.length === 0) {
    throw new TypeError("Memory ID must be a non-empty string");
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
  ticksPerDay: number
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
  ticksPerDay: number
): asserts input is Inhabitant[] {
  if (!Array.isArray(input)) throw new TypeError("Inhabitants must be an array");

  const ids = new Set<string>();
  for (const inhabitant of input) {
    validateInhabitant(inhabitant, map, ticksPerDay);
    if (ids.has(inhabitant.id)) throw new RangeError("Inhabitant IDs must be unique");
    ids.add(inhabitant.id);
  }

  for (const inhabitant of input) {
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
  }
}
