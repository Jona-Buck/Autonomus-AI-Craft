import { SeededRandom } from "./random";
import { WorldClock } from "./clock";
import { validateWorldState } from "./serialize";

export interface WorldState {
  schemaVersion: 1;
  seed: number;
  tick: number;
  ticksPerDay: number;
  randomState: number;
  nextEntityId: number;
  inhabitants: unknown[];
}

export class World {
  readonly random: SeededRandom;
  readonly clock: WorldClock;
  readonly seed: number;
  private nextId = 1;
  private inhabitants: unknown[] = [];

  constructor(seed: number, ticksPerDay = 240) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new RangeError("Seed must be an unsigned 32-bit integer");
    }
    this.seed = seed;
    this.random = new SeededRandom(seed);
    this.clock = new WorldClock(ticksPerDay);
  }

  /**
   * Recreates a world from a validated snapshot, including the exact random
   * generator position and the next entity identifier.
   */
  static restore(input: unknown): World {
    validateWorldState(input);
    const world = new World(input.seed, input.ticksPerDay);
    world.clock.advance(input.tick);
    world.random.setState(input.randomState);
    world.nextId = input.nextEntityId;
    world.inhabitants = structuredClone(input.inhabitants);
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
      schemaVersion: 1,
      seed: this.seed,
      tick: this.clock.currentTick,
      ticksPerDay: this.clock.ticksPerDay,
      randomState: this.random.getState(),
      nextEntityId: this.nextId,
      inhabitants: structuredClone(this.inhabitants)
    };
  }
}
