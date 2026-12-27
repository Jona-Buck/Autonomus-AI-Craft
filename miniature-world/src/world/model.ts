/**
 * Pure domain types for Miniature World.
 *
 * These structures deliberately contain no Three.js objects or browser state.
 * They are the authoritative data model consumed by simulation, persistence,
 * UI inspectors, and the renderer.
 */

export const WORLD_SCHEMA_VERSION = 5 as const;
export const BUILDING_SCHEMA_VERSION = 1 as const;
export const MAP_GENERATOR_VERSION = 1 as const;
export const MIN_MAP_SIZE = 8;
export const MAX_MAP_SIZE = 128;
export const NEED_MIN = 0;
export const NEED_MAX = 100;
export const TRAIT_MIN = 0;
export const TRAIT_MAX = 1;

export const TERRAIN_TYPES = [
  "grass",
  "forest",
  "water",
  "rock",
  "sand"
] as const;
export type TerrainType = (typeof TERRAIN_TYPES)[number];

export const RESOURCE_TYPES = ["food", "wood", "stone", "water"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const NEED_TYPES = [
  "hunger",
  "energy",
  "community",
  "shelter",
  "belonging"
] as const;
export type NeedType = (typeof NEED_TYPES)[number];

export const BUILDING_TYPES = [
  "shelter",
  "storage",
  "gathering-hall",
  "well",
  "firepit"
] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

export interface GridPosition {
  readonly x: number;
  readonly y: number;
}

export interface GridCell {
  readonly x: number;
  readonly y: number;
  /** Normalized terrain height in the inclusive range 0..1. */
  readonly elevation: number;
  readonly terrain: TerrainType;
  readonly walkable: boolean;
  readonly buildable: boolean;
}

export interface WorldMap {
  readonly generatorVersion: number;
  readonly seed: number;
  readonly width: number;
  readonly height: number;
  /** Row-major cell order: index = y * width + x. */
  readonly cells: readonly GridCell[];
  readonly settlementOrigin: GridPosition;
}

export interface InhabitantTraits {
  /** Tendency to seek unfamiliar places and experiences. */
  readonly curiosity: number;
  /** Tendency to seek social contact. */
  readonly sociability: number;
  /** Tendency to prefer productive tasks. */
  readonly diligence: number;
  /** Tendency to prefer safe and familiar options. */
  readonly caution: number;
  /** Tendency to act without relying on group direction. */
  readonly independence: number;
}

export interface InhabitantNeeds {
  readonly hunger: number;
  readonly energy: number;
  readonly community: number;
  readonly shelter: number;
  readonly belonging: number;
}

export interface ResourceInventory {
  readonly food: number;
  readonly wood: number;
  readonly stone: number;
  readonly water: number;
}

export type Inventory = ResourceInventory;

export const PERSONAL_CARRY_CAPACITY = 6;

export type InhabitantActivity =
  | "idle"
  | "walking"
  | "working"
  | "resting"
  | "socializing"
  | "building";

export interface InhabitantMemory {
  readonly id: string;
  readonly tick: number;
  readonly kind:
    | "resource-found"
    | "resource-consumed"
    | "social-encounter"
    | "help-given"
    | "help-received"
    | "building-completed"
    | "place-discovered";
  readonly summary: string;
  readonly relatedInhabitantId: string | null;
  readonly location: GridPosition | null;
}

export interface InhabitantRelationship {
  readonly otherInhabitantId: string;
  /** Neutral at 0.5; bounded to 0..1. */
  readonly trust: number;
  /** Neutral at 0.5; bounded to 0..1. */
  readonly affinity: number;
  readonly interactionCount: number;
  readonly lastInteractionTick: number | null;
}

export interface DailySchedule {
  /** Preferred sleep start as a tick within the world day. */
  readonly restStartTick: number;
  /** Preferred rest duration in ticks. */
  readonly restDurationTicks: number;
  /** Relative preference for activity during daylight, bounded 0..1. */
  readonly daylightPreference: number;
}

export const INHABITANT_ACTION_KINDS = [
  "eat",
  "gather-food",
  "gather-wood",
  "gather-stone",
  "fetch-water",
  "rest",
  "socialize",
  "explore",
  "build",
  "help",
  "deposit",
  "idle"
] as const;
export type InhabitantActionKind = (typeof INHABITANT_ACTION_KINDS)[number];

export interface InhabitantActionTarget {
  readonly position: GridPosition | null;
  readonly inhabitantId: string | null;
  readonly resourceNodeId: string | null;
  readonly buildingId: string | null;
}

/** Persisted action, including deterministic route progress for resume after reload. */
export interface ActiveActionState {
  readonly kind: InhabitantActionKind;
  readonly target: InhabitantActionTarget | null;
  readonly startedAtTick: number;
  readonly plannedDurationTicks: number;
  /** Effective duration may be extended to guarantee at least one tick per path step. */
  readonly durationTicks: number;
  readonly elapsedTicks: number;
  readonly effort: number;
  readonly score: number;
  readonly reason: string;
  /** Full route including origin and destination. */
  readonly path: readonly GridPosition[];
  /** Number of route positions already occupied; 0 when there is no route. */
  readonly pathIndex: number;
  readonly pathCost: number;
}

export interface Inhabitant {
  readonly id: string;
  readonly name: string;
  readonly position: GridPosition;
  readonly traits: InhabitantTraits;
  readonly needs: InhabitantNeeds;
  readonly inventory: ResourceInventory;
  readonly homeBuildingId: string | null;
  readonly activity: InhabitantActivity;
  readonly goal: string | null;
  readonly targetPosition: GridPosition | null;
  readonly activeAction: ActiveActionState | null;
  readonly memories: readonly InhabitantMemory[];
  readonly relationships: readonly InhabitantRelationship[];
  readonly schedule: DailySchedule;
}

export type BuildingStatus = "planned" | "under-construction" | "completed";

export interface Building {
  readonly schemaVersion: typeof BUILDING_SCHEMA_VERSION;
  readonly id: string;
  readonly type: BuildingType;
  readonly position: GridPosition;
  readonly status: BuildingStatus;
  /** Integer percentage in the inclusive range 0..100. */
  readonly constructionProgress: number;
  readonly workRequired: number;
  readonly workCompleted: number;
  /** Required construction bill. */
  readonly requiredMaterials: ResourceInventory;
  /** Materials already reserved from shared storage for this project. */
  readonly reservedMaterials: ResourceInventory;
  /** Maximum residents for shelters; zero for other building types. */
  readonly capacity: number;
  readonly assignedInhabitantIds: readonly string[];
  /** Residents currently contributing construction work. */
  readonly builderIds: readonly string[];
}

export interface ResourceNode {
  readonly id: string;
  readonly resource: ResourceType;
  readonly position: GridPosition;
  readonly amount: number;
  readonly capacity: number;
  readonly regenerationPerDay: number;
}

export interface WorldDomainState {
  readonly map: WorldMap;
  readonly inhabitants: readonly Inhabitant[];
  readonly buildings: readonly Building[];
  readonly resourceNodes: readonly ResourceNode[];
}

export function isTerrainType(value: unknown): value is TerrainType {
  return typeof value === "string" &&
    (TERRAIN_TYPES as readonly string[]).includes(value);
}

export function isResourceType(value: unknown): value is ResourceType {
  return typeof value === "string" &&
    (RESOURCE_TYPES as readonly string[]).includes(value);
}

export function isBuildingType(value: unknown): value is BuildingType {
  return typeof value === "string" &&
    (BUILDING_TYPES as readonly string[]).includes(value);
}

export function isBuildingStatus(value: unknown): value is BuildingStatus {
  return value === "planned" || value === "under-construction" || value === "completed";
}


export function isGridPosition(value: unknown): value is GridPosition {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const position = value as Record<string, unknown>;
  return Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y) &&
    (position.x as number) >= 0 &&
    (position.y as number) >= 0;
}

export function isInsideMap(map: Pick<WorldMap, "width" | "height">, position: GridPosition): boolean {
  return Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y) &&
    position.x >= 0 &&
    position.y >= 0 &&
    position.x < map.width &&
    position.y < map.height;
}

export function cellIndex(map: Pick<WorldMap, "width" | "height">, position: GridPosition): number {
  if (!isInsideMap(map, position)) {
    throw new RangeError("Grid position is outside the map");
  }
  return position.y * map.width + position.x;
}

export function getCellAt(map: WorldMap, position: GridPosition): GridCell | null {
  if (!isInsideMap(map, position)) return null;
  return map.cells[cellIndex(map, position)] ?? null;
}

export function isWalkable(map: WorldMap, position: GridPosition): boolean {
  return getCellAt(map, position)?.walkable === true;
}

export function isBuildable(map: WorldMap, position: GridPosition): boolean {
  return getCellAt(map, position)?.buildable === true;
}
