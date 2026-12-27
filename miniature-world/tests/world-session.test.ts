import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { canonicalSha256, canonicalStringify, validateLegacyWorldState, validateWorldState } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { generateWorldMap } from "../src/world/map-generator";
import { createInitialInhabitants } from "../src/world/inhabitants";

describe("complete world sessions and snapshots", () => {
  it("creates a complete deterministic world from one seed", () => {
    const first = createInitialWorld(1847);
    const second = createInitialWorld(1847);
    expect(first.snapshot()).toEqual(second.snapshot());
    expect(first.map?.cells).toHaveLength(48 * 48);
    expect(first.populationCount).toBeGreaterThanOrEqual(8);
    expect(first.populationCount).toBeLessThanOrEqual(12);
    expect(() => validateWorldState(first.snapshot())).not.toThrow();
  });

  it("persists the complete map and inhabitant population in a version-2 snapshot", () => {
    const world = createInitialWorld(2718);
    world.step(37);
    const snapshot = world.snapshot();
    expect(snapshot.schemaVersion).toBe(2);
    expect(snapshot.map).not.toBeNull();
    expect(snapshot.inhabitants).toHaveLength(world.populationCount);
    expect(snapshot.inhabitants[0].traits).toBeDefined();
    expect(snapshot.inhabitants[0].needs).toBeDefined();
    expect(snapshot.inhabitants[0].schedule).toBeDefined();
    expect(() => validateWorldState(snapshot)).not.toThrow();
  });

  it("restores the complete world and continues random and ID sequences exactly", () => {
    const world = createInitialWorld(9123, 32);
    world.step(89);
    world.random.next();
    const snapshot = world.snapshot();
    const expectedRandom = world.random.next();
    const expectedId = world.createId("building");

    const restored = World.restore(snapshot);
    expect(canonicalStringify(restored.snapshot())).toBe(canonicalStringify(snapshot));
    expect(restored.random.next()).toBe(expectedRandom);
    expect(restored.createId("building")).toBe(expectedId);
    expect(restored.clock.currentTick).toBe(snapshot.tick);
    expect(restored.map).toEqual(snapshot.map);
    expect(restored.inhabitants).toEqual(snapshot.inhabitants);
  });

  it("creates stable state hashes before and after restoring a complete world", async () => {
    const world = createInitialWorld(1234);
    world.step(19);
    const saved = world.snapshot();
    const restored = World.restore(saved);
    expect(await canonicalSha256(restored.snapshot())).toBe(await canonicalSha256(saved));
  });

  it("migrates valid core-only version-1 saves to version 2", () => {
    const legacy = {
      schemaVersion: 1 as const,
      seed: 7,
      tick: 5,
      ticksPerDay: 20,
      randomState: 123,
      nextEntityId: 3,
      inhabitants: []
    };
    expect(() => validateLegacyWorldState(legacy)).not.toThrow();
    const restored = World.restore(legacy);
    expect(restored.snapshot()).toMatchObject({
      schemaVersion: 2,
      seed: 7,
      tick: 5,
      map: null,
      inhabitants: []
    });
  });

  it("rejects unsafe legacy saves and invalid domain snapshots", () => {
    const legacy = {
      schemaVersion: 1,
      seed: 7,
      tick: 5,
      ticksPerDay: 20,
      randomState: 123,
      nextEntityId: 3,
      inhabitants: [{ id: "unknown" }]
    };
    expect(() => World.restore(legacy)).toThrow(/cannot be migrated safely/);

    const snapshot = createInitialWorld(56).snapshot();
    expect(() => World.restore({ ...snapshot, nextEntityId: 1 })).toThrow();
    expect(() => World.restore({ ...snapshot, map: { ...snapshot.map, seed: 57 } })).toThrow();
  });

  it("does not expose mutable references to the world's stored domain state", () => {
    const world = createInitialWorld(88);
    const initialTerrain = world.map!.cells[0].terrain;
    const exposedMap = world.map!;
    const cells = exposedMap.cells as unknown as Array<{ terrain: string }>;
    cells[0] = { terrain: "grass" };
    expect(world.map!.cells[0].terrain).toBe(initialTerrain);

    const exposedPopulation = world.inhabitants;
    exposedPopulation[0] = { ...exposedPopulation[0], name: "tampered" };
    expect(world.inhabitants[0].name).not.toBe("tampered");
  });

  it("does not replace existing domain state when a new state fails validation", () => {
    const world = createInitialWorld(99);
    const before = canonicalStringify(world.snapshot());
    const wrongMap = generateWorldMap(100);
    const wrongPeople = createInitialInhabitants(new World(100), wrongMap);
    expect(() => world.setDomainState(wrongMap, wrongPeople)).toThrow(/seeds must match/);
    expect(canonicalStringify(world.snapshot())).toBe(before);
  });
});
