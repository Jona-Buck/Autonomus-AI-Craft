import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { canonicalStringify, validateWorldState } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { generateWorldMap } from "../src/world/map-generator";
import { beginAction } from "../src/world/behavior/execution";
import type { ScoredAction } from "../src/world/behavior/types";
import { createInitialEconomy } from "../src/world/economy/generator";
import { validateEconomyState } from "../src/world/economy/validation";

describe("seeded world resource economy", () => {
  it("creates every resource kind at unique walkable positions away from storage", () => {
    const world = createInitialWorld(1847);
    const nodes = world.resourceNodes;
    const kinds = new Set(nodes.map((node) => node.kind));
    expect(kinds).toEqual(new Set(["food", "wood", "stone", "water"]));
    expect(new Set(nodes.map((node) => node.id)).size).toBe(nodes.length);
    expect(new Set(nodes.map((node) => `${node.position.x},${node.position.y}`)).size).toBe(nodes.length);
    expect(nodes.some((node) =>
      node.position.x === world.storage!.position.x &&
      node.position.y === world.storage!.position.y
    )).toBe(false);
    const occupiedByInhabitants = new Set(world.inhabitants.map((person) =>
      `${person.position.x},${person.position.y}`
    ));
    expect(nodes.every((node) =>
      !occupiedByInhabitants.has(`${node.position.x},${node.position.y}`)
    )).toBe(true);
    expect(() => validateEconomyState(nodes, world.storage, world.map!, world.clock.currentTick)).not.toThrow();
  });

  it("generates identical nodes and storage from the same world seed", () => {
    const a = createInitialWorld(2401);
    const b = createInitialWorld(2401);
    expect(a.resourceNodes).toEqual(b.resourceNodes);
    expect(a.storage).toEqual(b.storage);
    expect(a.snapshot()).toEqual(b.snapshot());
  });

  it("uses different positions or node amounts for a different seed", () => {
    const a = createInitialWorld(2402);
    const b = createInitialWorld(2403);
    expect(a.resourceNodes).not.toEqual(b.resourceNodes);
  });

  it("does not consume the world PRNG when generating economy placement", () => {
    const independent = new World(8123);
    const manualMap = generateWorldMap(8123);
    const expectedState = independent.random.getState();
    const economy = createInitialEconomy(independent, manualMap);
    expect(independent.random.getState()).toBe(expectedState);
    expect(economy.nodes.length).toBeGreaterThan(0);
    expect(economy.storage.position).toEqual(manualMap.settlementOrigin);
  });

  it("stores resource nodes and shared storage in version-5 snapshots", () => {
    const world = createInitialWorld(8124);
    const snapshot = world.snapshot();
    expect(snapshot.schemaVersion).toBe(5);
    expect(snapshot.resourceNodes.length).toBeGreaterThan(0);
    expect(snapshot.storage).not.toBeNull();
    expect(snapshot.buildings).toHaveLength(1);
    expect(snapshot.buildings[0].id).toBe(snapshot.storage!.id);
    expect(() => validateWorldState(snapshot)).not.toThrow();
  });

  it("restores resource nodes and storage without changing deterministic world state", () => {
    const world = createInitialWorld(8125);
    world.step(37);
    const snapshot = world.snapshot();
    const restored = World.restore(snapshot);
    expect(canonicalStringify(restored.snapshot())).toBe(canonicalStringify(snapshot));
    expect(restored.resourceNodes).toEqual(world.resourceNodes);
    expect(restored.storage).toEqual(world.storage);
    expect(restored.random.getState()).toBe(world.random.getState());
  });

  it("migrates idle version-3 snapshots to v5 by deterministic economy generation", () => {
    const world = createInitialWorld(8126);
    world.step(29);
    const current = world.snapshot();
    const v3 = {
      schemaVersion: 3 as const,
      seed: current.seed,
      tick: current.tick,
      ticksPerDay: current.ticksPerDay,
      randomState: current.randomState,
      nextEntityId: current.nextEntityId,
      map: current.map,
      inhabitants: current.inhabitants
    };
    const restored = World.restore(v3);
    expect(restored.snapshot().schemaVersion).toBe(5);
    expect(restored.snapshot().tick).toBe(v3.tick);
    expect(restored.map).toEqual(v3.map);
    expect(restored.inhabitants).toEqual(v3.inhabitants);
    expect(restored.resourceNodes.length).toBeGreaterThan(0);
    expect(restored.storage).not.toBeNull();
    expect(restored.random.getState()).toBe(v3.randomState);
  });

  it("rejects a legacy v3 save containing an active eat-from-storage route", () => {
    const world = createInitialWorld(8129);
    const actor = world.inhabitants[0];
    const storage = world.storage!;
    const meal: ScoredAction = {
      option: {
        kind: "eat",
        target: {
          position: storage.position,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: storage.id
        },
        durationTicks: 8,
        effort: 0.1
      },
      score: 75,
      reason: "Shared food is available but the legacy format cannot preserve its pantry."
    };
    const active = beginAction(
      actor,
      meal,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const snapshot = world.snapshot();
    const v3 = {
      schemaVersion: 3 as const,
      seed: snapshot.seed,
      tick: snapshot.tick,
      ticksPerDay: snapshot.ticksPerDay,
      randomState: snapshot.randomState,
      nextEntityId: snapshot.nextEntityId,
      map: snapshot.map,
      inhabitants: snapshot.inhabitants.map((person) =>
        person.id === active.id ? active : person
      )
    };
    expect(() => World.restore(v3)).toThrow(/active economy actions cannot be migrated safely/);
  });

  it("rejects malformed or out-of-range resource data before restoring a world", () => {
    const snapshot = createInitialWorld(8127).snapshot();
    const invalidAmount = {
      ...snapshot,
      resourceNodes: snapshot.resourceNodes.map((node, index) =>
        index === 0 ? { ...node, amount: node.capacity + 1 } : node
      )
    };
    expect(() => World.restore(invalidAmount)).toThrow(/capacity/);

    const duplicatePosition = {
      ...snapshot,
      resourceNodes: snapshot.resourceNodes.map((node, index) =>
        index === 1 ? { ...node, position: snapshot.resourceNodes[0].position } : node
      )
    };
    expect(() => World.restore(duplicatePosition)).toThrow(/unique/);
  });

  it("rejects a v3 in-progress resource action because the old save has no resource targets", () => {
    const world = createInitialWorld(8128);
    const snapshot = world.snapshot();
    const v3 = {
      schemaVersion: 3 as const,
      seed: snapshot.seed,
      tick: snapshot.tick,
      ticksPerDay: snapshot.ticksPerDay,
      randomState: snapshot.randomState,
      nextEntityId: snapshot.nextEntityId,
      map: snapshot.map,
      inhabitants: snapshot.inhabitants.map((person, index) =>
        index === 0
          ? { ...person, activeAction: {
              kind: "gather-food",
              target: {
                position: { x: 1, y: 1 },
                inhabitantId: null,
                resourceNodeId: "resource-999999",
                buildingId: null
              },
              startedAtTick: 0,
              plannedDurationTicks: 1,
              durationTicks: 1,
              elapsedTicks: 0,
              effort: 0,
              score: 1,
              reason: "Legacy resource action.",
              path: [{ x: person.position.x, y: person.position.y }, { x: 1, y: 1 }],
              pathIndex: 1,
              pathCost: 1
            } }
          : person
      )
    };
    expect(() => World.restore(v3)).toThrow();
  });
});
