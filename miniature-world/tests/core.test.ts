import { describe, expect, it } from "vitest";
import { SeededRandom } from "../src/core/random";
import { WorldClock } from "../src/core/clock";
import { World } from "../src/core/world";
import { canonicalStringify, validateWorldState } from "../src/core/serialize";

describe("deterministic foundation", () => {
  it("replays the same random sequence from the same seed", () => {
    const a = new SeededRandom(42), b = new SeededRandom(42);
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()));
  });

  it("restores PRNG state exactly", () => {
    const rng = new SeededRandom(12);
    rng.next();
    const saved = rng.getState();
    const expected = rng.next();
    rng.setState(saved);
    expect(rng.next()).toBe(expected);
  });

  it("rejects seeds outside the unsigned 32-bit range", () => {
    expect(() => new World(-1)).toThrow();
    expect(() => new World(0x1_0000_0000)).toThrow();
  });

  it("keeps day and day-progress consistent at boundaries", () => {
    const clock = new WorldClock(10);
    clock.advance(9);
    expect(clock.day).toBe(1);
    expect(clock.dayProgress).toBe(0.9);
    clock.advance();
    expect(clock.day).toBe(2);
    expect(clock.tickOfDay).toBe(0);
  });

  it("rejects negative and fractional time", () => {
    const clock = new WorldClock();
    expect(() => clock.advance(-1)).toThrow();
    expect(() => clock.advance(0.5)).toThrow();
  });

  it("assigns stable sequential entity identifiers", () => {
    const world = new World(8);
    expect(world.createId()).toBe("person-000001");
    expect(world.createId("building")).toBe("building-000002");
    expect(() => world.createId("Invalid Prefix")).toThrow();
  });

  it("replays identical world commands to identical canonical snapshots", () => {
    const run = () => {
      const world = new World(1847, 24);
      world.random.next();
      world.createId();
      world.step(73);
      return canonicalStringify(world.snapshot());
    };
    expect(run()).toBe(run());
  });

  it("validates the world schema and rejects unsupported versions", () => {
    const state = new World(1847).snapshot();
    expect(() => validateWorldState(state)).not.toThrow();
    expect(() => validateWorldState({ ...state, schemaVersion: 99 })).toThrow();
    expect(() => validateWorldState({ ...state, ticksPerDay: 0 })).toThrow();
  });

  it("rejects non-finite canonical state", () => {
    expect(() => canonicalStringify({ value: Number.NaN })).toThrow();
  });
});
