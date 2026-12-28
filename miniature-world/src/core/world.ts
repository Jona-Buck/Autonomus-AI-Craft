import { SeededRandom } from "./random";
import { WorldClock } from "./clock";
import {
  validateLegacyWorldState,
  validateWorldState,
  validateWorldStateV2,
  validateWorldStateV4,
  validateWorldStateV3
} from "./serialize";
import { validateInhabitants } from "../world/inhabitants";
import { validateWorldMap } from "../world/validation";
import { validateResourceNodes, validateSharedStorage } from "../world/economy/validation";
import type { ResourceNodeState, SharedStorageState } from "../world/economy/types";
import { createInitialEconomy } from "../world/economy/generator";
import { validateBuildings } from "../world/settlement/validation";
import { createInitialBuildings } from "../world/settlement/factory";
import type { Building, Inhabitant, WorldMap } from "../world/model";

export interface LegacyWorldState {
  schemaVersion: 1;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  inhabitants: unknown[];
}

export interface Version2WorldState {
  schemaVersion: 2;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  map: WorldMap | null;
  inhabitants: Array<Record<string, unknown>>;
}

export interface Version3WorldState {
  schemaVersion: 3;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  map: WorldMap | null;
  inhabitants: Inhabitant[];
}

export interface Version4WorldState {
  schemaVersion: 4;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  map: WorldMap | null;
  inhabitants: Inhabitant[];
  resourceNodes: ResourceNodeState[];
  storage: SharedStorageState | null;
}

export interface WorldState {
  schemaVersion: 5;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  map: WorldMap | null;
  inhabitants: Inhabitant[];
  resourceNodes: ResourceNodeState[];
  storage: SharedStorageState | null;
  buildings: Building[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function largestEntitySequence(
  inhabitants: readonly Inhabitant[],
  resourceNodes: readonly ResourceNodeState[] = [],
  storage: SharedStorageState | null = null,
  buildings: readonly Building[] = []
): number {
  let largest = 0;
  for (const inhabitant of inhabitants) {
    largest = Math.max(largest, Number(inhabitant.id.slice("person-".length)));
    for (const memory of inhabitant.memories) {
      largest = Math.max(largest, Number(memory.id.slice("memory-".length)));
    }
  }
  for (const node of resourceNodes) {
    largest = Math.max(largest, Number(node.id.slice("resource-".length)));
  }
  if (storage !== null) {
    largest = Math.max(largest, Number(storage.id.slice("storage-".length)));
  }
  for (const building of buildings) {
    const prefix = building.type === "storage" ? "storage-" : "building-";
    largest = Math.max(largest, Number(building.id.slice(prefix.length)));
  }
  return largest;
}

function validateNextId(
  nextId: number,
  inhabitants: readonly Inhabitant[],
  resourceNodes: readonly ResourceNodeState[] = [],
  storage: SharedStorageState | null = null,
  buildings: readonly Building[] = []
): void {
  if (nextId <= largestEntitySequence(inhabitants, resourceNodes, storage, buildings)) {
    throw new RangeError("World entity ID sequence would collide with a saved entity or memory ID");
  }
}

export class World {
  readonly random: SeededRandom;
  readonly clock: WorldClock;
  readonly seed: number;
  private nextId = 1;
  private worldMap: WorldMap | null = null;
  private population: Inhabitant[] = [];
  private nodes: ResourceNodeState[] = [];
  private sharedStorage: SharedStorageState | null = null;
  private settlementBuildings: Building[] = [];

  constructor(seed: number, ticksPerDay = 240) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new RangeError("Seed must be an unsigned 32-bit integer");
    }
    this.seed = seed;
    this.random = new SeededRandom(seed);
    this.clock = new WorldClock(ticksPerDay);
  }

  /** Validates and atomically installs map and inhabitants. */
  setDomainState(map: unknown, inhabitants: unknown): void {
    validateWorldMap(map);
    if (map.seed !== this.seed) {
      throw new RangeError("World and map seeds must match");
    }
    validateInhabitants(inhabitants, map, this.clock.ticksPerDay, this.clock.currentTick);
    validateNextId(this.nextId, inhabitants, this.nodes, this.sharedStorage, this.settlementBuildings);
    if (this.settlementBuildings.length > 0) {
      validateBuildings(this.settlementBuildings, map, inhabitants as Inhabitant[], this.nodes, this.sharedStorage!);
    }

    // Check active action references against the current economy before commit.
    this.assertActionReferences(inhabitants as Inhabitant[], this.nodes, this.sharedStorage);
    this.worldMap = structuredClone(map);
    this.population = structuredClone(inhabitants);
  }

  /** Validates and atomically installs resource nodes and shared storage. */
  setEconomyState(nodes: unknown, storage: unknown): void {
    if (this.worldMap === null) {
      if (!Array.isArray(nodes) || nodes.length !== 0 || storage !== null) {
        throw new RangeError("A world without a map cannot contain resource nodes or storage");
      }
      this.nodes = [];
      this.sharedStorage = null;
      this.settlementBuildings = [];
      return;
    }

    validateResourceNodes(nodes, this.worldMap, this.clock.currentTick);
    validateSharedStorage(storage, this.worldMap);
    validateNextId(this.nextId, this.population, nodes, storage, this.settlementBuildings);
    this.assertActionReferences(this.population, nodes, storage);
    if (this.settlementBuildings.length > 0) {
      validateBuildings(this.settlementBuildings, this.worldMap, this.population, nodes as ResourceNodeState[], storage as SharedStorageState);
    }

    this.nodes = structuredClone(nodes);
    this.sharedStorage = structuredClone(storage);
  }

  /** Validates and atomically restores map, population, economy and settlement together. */
  setCompleteState(
    map: unknown,
    inhabitants: unknown,
    nodes: unknown,
    storage: unknown,
    buildings: unknown
  ): void {
    validateWorldMap(map);
    if (map.seed !== this.seed) throw new RangeError("World and map seeds must match");
    validateInhabitants(inhabitants, map, this.clock.ticksPerDay, this.clock.currentTick);
    validateResourceNodes(nodes, map, this.clock.currentTick);
    validateSharedStorage(storage, map);
    validateBuildings(buildings, map, inhabitants as Inhabitant[], nodes as ResourceNodeState[], storage as SharedStorageState);
    validateNextId(this.nextId, inhabitants, nodes, storage, buildings as Building[]);
    this.assertActionReferences(inhabitants as Inhabitant[], nodes, storage);

    this.worldMap = structuredClone(map);
    this.population = structuredClone(inhabitants);
    this.nodes = structuredClone(nodes);
    this.sharedStorage = structuredClone(storage);
    this.settlementBuildings = structuredClone(buildings);
  }

  /** Validates and atomically installs settlement buildings. */
  setBuildings(buildings: unknown): void {
    if (this.worldMap === null || this.sharedStorage === null) {
      if (!Array.isArray(buildings) || buildings.length !== 0) {
        throw new RangeError("A world without a map and shared storage cannot contain buildings");
      }
      this.settlementBuildings = [];
      return;
    }
    validateBuildings(buildings, this.worldMap, this.population, this.nodes, this.sharedStorage);
    validateNextId(this.nextId, this.population, this.nodes, this.sharedStorage, buildings as Building[]);
    this.settlementBuildings = structuredClone(buildings);
  }

  /** Atomically commits population, economy and settlement construction state together. */
  replaceSimulationState(
    inhabitants: unknown,
    nodes: unknown,
    storage: unknown,
    buildings: unknown = this.settlementBuildings
  ): void {
    if (this.worldMap === null) {
      throw new Error("Cannot replace simulation state without a world map");
    }
    validateInhabitants(inhabitants, this.worldMap, this.clock.ticksPerDay, this.clock.currentTick);
    validateResourceNodes(nodes, this.worldMap, this.clock.currentTick);
    validateSharedStorage(storage, this.worldMap);
    validateBuildings(buildings, this.worldMap, inhabitants as Inhabitant[], nodes as ResourceNodeState[], storage as SharedStorageState);
    validateNextId(this.nextId, inhabitants, nodes, storage, buildings as Building[]);
    this.assertActionReferences(inhabitants as Inhabitant[], nodes, storage);

    this.population = structuredClone(inhabitants);
    this.nodes = structuredClone(nodes);
    this.sharedStorage = structuredClone(storage);
    this.settlementBuildings = structuredClone(buildings);
  }

  /** Replaces dynamic economy data after a simulation transaction. */
  replaceEconomyState(nodes: unknown, storage: unknown): void {
    this.setEconomyState(nodes, storage);
  }

  /** Replaces the population atomically after validating all current actions. */
  replaceInhabitants(inhabitants: unknown): void {
    if (this.worldMap === null) {
      if (!Array.isArray(inhabitants) || inhabitants.length !== 0) {
        throw new RangeError("A world without a map cannot contain inhabitants");
      }
      this.population = [];
      return;
    }
    validateInhabitants(inhabitants, this.worldMap, this.clock.ticksPerDay, this.clock.currentTick);
    validateNextId(this.nextId, inhabitants, this.nodes, this.sharedStorage, this.settlementBuildings);
    this.assertActionReferences(inhabitants as Inhabitant[], this.nodes, this.sharedStorage);
    if (this.settlementBuildings.length > 0) {
      validateBuildings(this.settlementBuildings, this.worldMap, inhabitants as Inhabitant[], this.nodes, this.sharedStorage!);
    }
    this.population = structuredClone(inhabitants);
  }

  private assertActionReferences(
    inhabitants: readonly Inhabitant[],
    nodes: readonly ResourceNodeState[],
    storage: SharedStorageState | null
  ): void {
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    for (const person of inhabitants) {
      const action = person.activeAction;
      if (action === null || action.target === null) continue;
      const target = action.target;
      if (target.resourceNodeId !== null) {
        const node = nodeById.get(target.resourceNodeId);
        if (!node) throw new RangeError("Active action references an unknown resource node");
        if (target.position === null ||
            target.position.x !== node.position.x ||
            target.position.y !== node.position.y) {
          throw new RangeError("Active resource action position must match its resource node");
        }
        const expectedKind: Record<string, string> = {
          "gather-food": "food",
          "gather-wood": "wood",
          "gather-stone": "stone",
          "fetch-water": "water"
        };
        if (expectedKind[action.kind] !== node.kind) {
          throw new RangeError("Active gathering action kind does not match the resource node");
        }
      }
      if (action.kind === "deposit" ||
          (action.kind === "eat" && target.buildingId !== null)) {
        if (storage === null || target.buildingId !== storage.id ||
            target.position === null ||
            target.position.x !== storage.position.x ||
            target.position.y !== storage.position.y) {
          throw new RangeError("Active storage action must target the shared storage");
        }
      }
    }
  }

  /** Defensive copies keep callers from mutating authoritative world state. */
  get map(): WorldMap | null {
    return this.worldMap === null ? null : structuredClone(this.worldMap);
  }

  get inhabitants(): Inhabitant[] {
    return structuredClone(this.population);
  }

  get resourceNodes(): ResourceNodeState[] {
    return structuredClone(this.nodes);
  }

  get storage(): SharedStorageState | null {
    return this.sharedStorage === null ? null : structuredClone(this.sharedStorage);
  }

  get buildings(): Building[] {
    return structuredClone(this.settlementBuildings);
  }

  get populationCount(): number {
    return this.population.length;
  }

  static restore(input: unknown): World {
    if (!isRecord(input)) {
      throw new TypeError("World save must be an object");
    }

    const version = input.schemaVersion;
    if (version === 1) {
      validateLegacyWorldState(input);
    } else if (version === 2) {
      validateWorldStateV2(input);
    } else if (version === 3) {
      validateWorldStateV3(input);
    } else if (version === 4) {
      validateWorldStateV4(input);
    } else {
      validateWorldState(input);
    }

    const world = new World(input.seed as number, input.ticksPerDay as number);
    world.clock.advance(input.tick as number);
    world.random.setState(input.randomState as number);
    world.nextId = input.nextEntityId as number;

    if (version === 2 && input.map !== null) {
      const legacy = input as unknown as Version2WorldState;
      const legacyMap = legacy.map;
      if (legacyMap === null) {
        throw new RangeError("Version-2 map presence changed after validation");
      }
      const migrated = legacy.inhabitants.map((inhabitant) => ({
        ...inhabitant,
        activeAction: null
      }));
      world.setDomainState(legacyMap, migrated);
      const economy = createInitialEconomy(world, legacyMap);
      world.setEconomyState(economy.nodes, economy.storage);
      world.setBuildings(createInitialBuildings(economy.storage));
    } else if (version === 3 && input.map !== null) {
      const legacy = input as unknown as Version3WorldState;
      const legacyMap = legacy.map;
      if (legacyMap === null) {
        throw new RangeError("Version-3 map presence changed after validation");
      }
      const incompatible = legacy.inhabitants.find((person) =>
        person.activeAction !== null && (
          ["gather-food", "gather-wood", "gather-stone", "fetch-water", "build", "deposit"]
            .includes(person.activeAction.kind) ||
          (person.activeAction.kind === "eat" &&
            person.activeAction.target?.buildingId !== null &&
            person.activeAction.target?.buildingId !== undefined)
        )
      );
      if (incompatible) {
        throw new RangeError("Version-3 saves with active economy actions cannot be migrated safely");
      }
      world.setDomainState(legacyMap, legacy.inhabitants);
      const economy = createInitialEconomy(world, legacyMap);
      world.setEconomyState(economy.nodes, economy.storage);
      world.setBuildings(createInitialBuildings(economy.storage));
    } else if (version === 4 && input.map !== null) {
      const current = input as unknown as Version4WorldState;
      world.setCompleteState(
        current.map,
        current.inhabitants,
        current.resourceNodes,
        current.storage,
        createInitialBuildings(current.storage!)
      );
    } else if (version === 5 && input.map !== null) {
      const current = input as unknown as WorldState;
      world.setCompleteState(
        current.map,
        current.inhabitants,
        current.resourceNodes,
        current.storage,
        current.buildings
      );
    }
    return world;
  }

  createId(prefix = "person"): string {
    if (!/^[a-z][a-z0-9-]*$/.test(prefix)) {
      throw new TypeError("Invalid entity prefix");
    }
    if (!Number.isSafeInteger(this.nextId + 1)) {
      throw new RangeError("Entity identifier sequence exhausted");
    }
    const id = `${prefix}-${this.nextId.toString().padStart(6, "0")}`;
    this.nextId += 1;
    return id;
  }

  step(steps = 1): void {
    this.clock.advance(steps);
  }

  snapshot(): WorldState {
    return {
      schemaVersion: 5,
      seed: this.seed,
      tick: this.clock.currentTick,
      ticksPerDay: this.clock.ticksPerDay,
      randomState: this.random.getState(),
      nextEntityId: this.nextId,
      map: this.map,
      inhabitants: this.inhabitants,
      resourceNodes: this.resourceNodes,
      storage: this.storage,
      buildings: this.buildings
    };
  }
}
