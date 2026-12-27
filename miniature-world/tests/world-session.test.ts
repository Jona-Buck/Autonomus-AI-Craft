import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { canonicalSha256, canonicalStringify, validateLegacyWorldState, validateWorldState } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { generateWorldMap } from "../src/world/map-generator";
import { createInitialInhabitants } from "../src/world/inhabitants";
import { BUILDING_SCHEMA_VERSION } from "../src/world/model";
import { beginAction } from "../src/world/behavior/execution";
import { findPath } from "../src/world/pathfinding";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import type { ScoredAction } from "../src/world/behavior/types";

function removeActiveAction(person: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(person).filter(([key]) => key !== "activeAction"));
}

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

  it("persists the complete map and inhabitant population in a version-5 snapshot", () => {
    const world = createInitialWorld(2718);
    world.step(37);
    const snapshot = world.snapshot();
    expect(snapshot.schemaVersion).toBe(5);
    expect(snapshot.inhabitants.every((inhabitant) => inhabitant.activeAction === null)).toBe(true);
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

  it("stores the shared store as a settlement building and persists planned shelters", () => {
    const world = createInitialWorld(5682);
    const initial = world.snapshot();
    expect(initial.schemaVersion).toBe(5);
    expect(initial.buildings).toHaveLength(1);
    expect(initial.buildings[0]).toMatchObject({
      id: initial.storage!.id,
      type: "storage",
      status: "completed",
      constructionProgress: 100
    });

    const occupied = new Set([
      ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
      ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
      ...world.buildings.map((building) => `${building.position.x},${building.position.y}`)
    ]);
    const site = world.map!.cells.find((cell) =>
      cell.buildable &&
      !occupied.has(`${cell.x},${cell.y}`) &&
      world.buildings.every((building) =>
        Math.max(
          Math.abs(cell.x - building.position.x),
          Math.abs(cell.y - building.position.y)
        ) >= 2
      ) &&
      findPath(world.map!, world.inhabitants[0].position, { x: cell.x, y: cell.y }) !== null
    );
    expect(site).toBeDefined();
    const shelterId = world.createId("building");
    world.setBuildings([
      ...world.buildings,
      {
        schemaVersion: BUILDING_SCHEMA_VERSION,
        id: shelterId,
        type: "shelter",
        position: { x: site!.x, y: site!.y },
        status: "planned",
        constructionProgress: 0,
        workRequired: 16,
        workCompleted: 0,
        requiredMaterials: { food: 0, wood: 2, stone: 1, water: 0 },
        reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
        capacity: 4,
        assignedInhabitantIds: [],
        builderIds: []
      }
    ]);

    const saved = world.snapshot();
    expect(saved.buildings).toHaveLength(2);
    const restored = World.restore(saved);
    expect(restored.buildings).toEqual(saved.buildings);
    expect(canonicalStringify(restored.snapshot())).toBe(canonicalStringify(saved));

    const exposed = world.buildings;
    exposed[0] = { ...exposed[0], type: "firepit" };
    expect(world.buildings[0].type).toBe("storage");
    expect(() => validateWorldState({ ...saved, buildings: [] }))
      .toThrow(/exactly one shared-storage building/);
  });

  it("commits builder assignment and active construction action atomically", () => {
    const world = createInitialWorld(5683);
    const occupied = new Set([
      ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
      ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
      ...world.buildings.map((building) => `${building.position.x},${building.position.y}`)
    ]);
    const site = world.map!.cells.find((cell) =>
      cell.buildable &&
      !occupied.has(`${cell.x},${cell.y}`) &&
      world.buildings.every((building) =>
        Math.max(
          Math.abs(cell.x - building.position.x),
          Math.abs(cell.y - building.position.y)
        ) >= 2
      )
    );
    expect(site).toBeDefined();

    const projectId = world.createId("building");
    const planned = {
      schemaVersion: BUILDING_SCHEMA_VERSION,
      id: projectId,
      type: "shelter" as const,
      position: { x: site!.x, y: site!.y },
      status: "planned" as const,
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: { food: 0, wood: 2, stone: 1, water: 0 },
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    };
    world.setBuildings([...world.buildings, planned]);
    const workPosition = getConstructionWorkPositions(world.map!, planned).find((position) =>
      !world.inhabitants.some((person) =>
        person.position.x === position.x && person.position.y === position.y
      ) &&
      !world.resourceNodes.some((node) =>
        node.position.x === position.x && node.position.y === position.y
      ) &&
      findPath(world.map!, world.inhabitants[0].position, position) !== null
    );
    expect(workPosition).toBeDefined();

    const actor = world.inhabitants[0];
    const buildAction: ScoredAction = {
      option: {
        kind: "build",
        target: {
          position: workPosition!,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: projectId
        },
        durationTicks: 8,
        effort: 0.5
      },
      score: 90,
      reason: "A shelter project is ready and this resident is available to build."
    };
    const activeBuilder = beginAction(
      actor,
      buildAction,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const population = world.inhabitants.map((person) =>
      person.id === activeBuilder.id ? activeBuilder : person
    );
    const underConstruction = {
      ...planned,
      status: "under-construction" as const,
      reservedMaterials: planned.requiredMaterials,
      builderIds: [actor.id]
    };
    const buildings = world.buildings.map((building) =>
      building.id === projectId ? underConstruction : building
    );

    world.replaceSimulationState(population, world.resourceNodes, world.storage, buildings);
    expect(world.buildings.find((building) => building.id === projectId)?.status)
      .toBe("under-construction");
    expect(world.inhabitants.find((person) => person.id === actor.id)?.activeAction?.target?.buildingId)
      .toBe(projectId);

    const actorAtSite = {
      ...world.inhabitants.find((person) => person.id === actor.id)!,
      position: workPosition!,
      activity: "idle" as const,
      goal: null,
      targetPosition: null,
      activeAction: null
    };
    const workingOnSite = beginAction(
      actorAtSite,
      buildAction,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const onSitePopulation = world.inhabitants.map((person) =>
      person.id === actor.id ? workingOnSite : person
    );
    world.replaceSimulationState(
      onSitePopulation,
      world.resourceNodes,
      world.storage,
      world.buildings
    );
    expect(world.inhabitants.find((person) => person.id === actor.id)?.position)
      .toEqual(planned.position);

    const invalidPlacementId = world.createId("building");
    const beforeInvalidPlacement = canonicalStringify(world.snapshot());
    expect(() => world.setBuildings([
      ...world.buildings,
      { ...planned, id: invalidPlacementId, position: world.storage!.position }
    ])).toThrow(/positions must be unique/);
    expect(canonicalStringify(world.snapshot())).toBe(beforeInvalidPlacement);

    const before = canonicalStringify(world.snapshot());
    const brokenPopulation = world.inhabitants.map((person) =>
      person.id === actor.id
        ? {
            ...person,
            activeAction: {
              ...person.activeAction!,
              target: { ...person.activeAction!.target!, buildingId: "building-999998" }
            }
          }
        : person
    );
    expect(() => world.replaceSimulationState(
      brokenPopulation,
      world.resourceNodes,
      world.storage,
      world.buildings
    )).toThrow(/Active construction action must reserve a unique, free adjacent work station/);
    expect(canonicalStringify(world.snapshot())).toBe(before);
  });

  it("creates stable state hashes before and after restoring a complete world", async () => {
    const world = createInitialWorld(1234);
    world.step(19);
    const saved = world.snapshot();
    const restored = World.restore(saved);
    expect(await canonicalSha256(restored.snapshot())).toBe(await canonicalSha256(saved));
  });

  it("migrates valid core-only version-1 saves to version 5", () => {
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
      schemaVersion: 5,
      seed: 7,
      tick: 5,
      map: null,
      inhabitants: []
    });
  });

  it("migrates a valid version-4 economy snapshot by adding its storage building", () => {
    const source = createInitialWorld(5681);
    source.step(23);
    const current = source.snapshot();
    const version4 = {
      schemaVersion: 4 as const,
      seed: current.seed,
      tick: current.tick,
      ticksPerDay: current.ticksPerDay,
      randomState: current.randomState,
      nextEntityId: current.nextEntityId,
      map: current.map,
      inhabitants: current.inhabitants,
      resourceNodes: current.resourceNodes,
      storage: current.storage
    };
    const restored = World.restore(version4);
    expect(restored.snapshot().schemaVersion).toBe(5);
    expect(restored.buildings).toHaveLength(1);
    expect(restored.buildings[0].type).toBe("storage");
    expect(restored.buildings[0].id).toBe(restored.storage!.id);
    expect(restored.inhabitants).toEqual(version4.inhabitants);
    expect(restored.resourceNodes).toEqual(version4.resourceNodes);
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

  it("rejects a saved ID counter that would reuse an existing memory ID", () => {
    const snapshot = createInitialWorld(8181).snapshot();
    const inhabitants = snapshot.inhabitants.map((person, index) =>
      index === 0
        ? {
            ...person,
            memories: [{
              id: "memory-000099",
              tick: snapshot.tick,
              kind: "place-discovered" as const,
              summary: "A saved memory with a later global sequence.",
              relatedInhabitantId: null,
              location: snapshot.map!.settlementOrigin
            }]
          }
        : person
    );
    expect(() => validateWorldState({ ...snapshot, inhabitants }))
      .toThrow(/greater than every saved entity and memory ID/);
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

  it("commits population and economy atomically when any resource component is invalid", () => {
    const world = createInitialWorld(10031);
    world.step(5);
    const before = canonicalStringify(world.snapshot());
    const invalidNodes = world.resourceNodes.map((node, index) =>
      index === 0 ? { ...node, amount: node.capacity + 1 } : node
    );

    expect(() => world.replaceSimulationState(
      world.inhabitants,
      invalidNodes,
      world.storage
    )).toThrow(/capacity/);
    expect(canonicalStringify(world.snapshot())).toBe(before);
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


  it("migrates idle version-2 world snapshots to v5 without changing world data", () => {
    const source = createInitialWorld(4312);
    source.step(17);
    const v3 = source.snapshot();
    const v2 = {
      ...v3,
      schemaVersion: 2 as const,
      inhabitants: v3.inhabitants.map((inhabitant) =>
        removeActiveAction(inhabitant as unknown as Record<string, unknown>)
      )
    };
    delete (v2 as unknown as Record<string, unknown>).resourceNodes;
    delete (v2 as unknown as Record<string, unknown>).storage;
    delete (v2 as unknown as Record<string, unknown>).buildings;
    const restored = World.restore(v2);
    expect(restored.snapshot().schemaVersion).toBe(5);
    expect(restored.snapshot().tick).toBe(v2.tick);
    expect(restored.snapshot().map).toEqual(v2.map);
    expect(restored.inhabitants).toHaveLength(v2.inhabitants.length);
    expect(restored.inhabitants.every((inhabitant) => inhabitant.activeAction === null)).toBe(true);
    expect(restored.inhabitants.map(({ id, name, position, traits, needs }) =>
      ({ id, name, position, traits, needs })
    )).toEqual(v2.inhabitants.map(({ id, name, position, traits, needs }) =>
      ({ id, name, position, traits, needs })
    ));
  });

  it("rejects version-2 saves whose in-progress activity cannot be resumed safely", () => {
    const source = createInitialWorld(4313).snapshot();
    const v2 = {
      ...source,
      schemaVersion: 2 as const,
      inhabitants: source.inhabitants.map((inhabitant) =>
        removeActiveAction(inhabitant as unknown as Record<string, unknown>)
      )
    };
    delete (v2 as unknown as Record<string, unknown>).resourceNodes;
    delete (v2 as unknown as Record<string, unknown>).storage;
    delete (v2 as unknown as Record<string, unknown>).buildings;
    const active = v2.inhabitants.map((inhabitant, index) =>
      index === 0 ? { ...inhabitant, activity: "walking", goal: "explore", targetPosition: { x: 10, y: 10 } } : inhabitant
    );
    expect(() => World.restore({ ...v2, inhabitants: active })).toThrow(/cannot be migrated safely/);
  });
