import { SeededRandom } from "./random";
import { WorldClock } from "./clock";
import { validateLegacyWorldState, validateWorldState } from "./serialize";
import { validateInhabitants } from "../world/inhabitants";
import { validateWorldMap } from "../world/validation";
import type { Inhabitant, WorldMap } from "../world/model";

export interface LegacyWorldState {
  schemaVersion: 1;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  inhabitants: unknown[];
}

export interface WorldState {
  schemaVersion: 2;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  map: WorldMap | null;
  inhabitants: Inhabitant[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function largestEntitySequence(inhabitants: readonly Inhabitant[]): number {
  return inhabitants.reduce((largest, inhabitant) => {
    const sequence = Number(inhabitant.id.slice("person-".length));
    return Math.max(largest, sequence);
  }, 0);
}

export class World {
  readonly random: SeededRandom;
  readonly clock: WorldClock;
  readonly seed: number;
  private nextId = 1;
  private worldMap: WorldMap | null = null;
  private population: Inhabitant[] = [];

  constructor(seed: number, ticksPerDay = 240) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new RangeError("Seed must be an unsigned 32-bit integer");
    }
    this.seed = seed;
    this.random = new SeededRandom(seed);
    this.clock = new WorldClock(ticksPerDay);
  }

  /** Replaces the domain state atomically after validating map and population. */
  setDomainState(map: unknown, inhabitants: unknown): void {
    validateWorldMap(map);
    if (map.seed !== this.seed) {
      throw new RangeError("World and map seeds must match");
    }
    validateInhabitants(inhabitants, map, this.clock.ticksPerDay);
    if (this.nextId <= largestEntitySequence(inhabitants)) {
      throw new RangeError("World entity ID sequence would collide with an inhabitant ID");
    }

    this.worldMap = structuredClone(map);
    this.population = structuredClone(inhabitants);
  }

  /** Read-only copies prevent callers from mutating authoritative world data. */
  get map(): WorldMap | null {
    return this.worldMap === null ? null : structuredClone(this.worldMap);
  }

  get inhabitants(): Inhabitant[] {
    return structuredClone(this.population);
  }

  get populationCount(): number {
    return this.population.length;
  }

  /**
   * Restores both the deterministic core and the complete v2 domain state.
   * Core-only v1 saves are migrated forward; v1 saves with inhabitants are
   * rejected because they had no map against which positions could be checked.
   */
  static restore(input: unknown): World {
    if (!isRecord(input)) {
      throw new TypeError("World save must be an object");
    }

    const version = input.schemaVersion;
    if (version === 1) {
      validateLegacyWorldState(input);
    } else {
      validateWorldState(input);
    }

    const world = new World(input.seed as number, input.ticksPerDay as number);
    world.clock.advance(input.tick as number);
    world.random.setState(input.randomState as number);
    world.nextId = input.nextEntityId as number;

    if (version === 2 && input.map !== null) {
      world.setDomainState(input.map, input.inhabitants);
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
      schemaVersion: 2,
      seed: this.seed,
      tick: this.clock.currentTick,
      ticksPerDay: this.clock.ticksPerDay,
      randomState: this.random.getState(),
      nextEntityId: this.nextId,
      map: this.map,
      inhabitants: this.inhabitants
    };
  }
}
