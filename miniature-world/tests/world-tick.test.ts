import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { canonicalStringify } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { validateInhabitants } from "../src/world/inhabitants";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { beginAction } from "../src/world/behavior/execution";
import { findPath } from "../src/world/pathfinding";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import type { ScoredAction } from "../src/world/behavior/types";

function runTicks(world: World, count: number): void {
  for (let index = 0; index < count; index += 1) {
    advanceWorldTick(world);
  }
}

describe("autonomous world tick", () => {
  it("starts valid actions for the complete initial population on the first tick", () => {
    const world = createInitialWorld(1847);
    const result = advanceWorldTick(world);
    expect(result.tick).toBe(1);
    expect(result.started).toHaveLength(world.populationCount);
    expect(result.started.every((entry) => entry.reason.trim().length > 0)).toBe(true);
    expect(world.inhabitants.every((person) => person.activeAction !== null)).toBe(true);
    expect(() => validateInhabitants(
      world.inhabitants,
      world.map!,
      world.clock.ticksPerDay,
      world.clock.currentTick
    )).not.toThrow();
  });

  it("replays the same world tick sequence exactly for the same seed", () => {
    const first = createInitialWorld(2391);
    const second = createInitialWorld(2391);
    runTicks(first, 240);
    runTicks(second, 240);
    expect(canonicalStringify(first.snapshot())).toBe(canonicalStringify(second.snapshot()));
  }, 20_000);

  it("changes locations and creates memories through autonomous actions", () => {
    const world = createInitialWorld(3517);
    const initial = new Map(world.inhabitants.map((person) => [
      person.id,
      { ...person.position }
    ]));
    runTicks(world, 300);

    const moved = world.inhabitants.filter((person) => {
      const start = initial.get(person.id)!;
      return person.position.x !== start.x || person.position.y !== start.y;
    });
    const withMemories = world.inhabitants.filter((person) => person.memories.length > 0);
    expect(moved.length).toBeGreaterThan(0);
    expect(withMemories.length).toBeGreaterThan(0);
    expect(world.clock.day).toBeGreaterThan(1);
  });

  it("resolves social encounters symmetrically and updates both inhabitants", () => {
    const world = createInitialWorld(4117);
    runTicks(world, 480);
    const population = world.inhabitants;
    const socialMemories = population.flatMap((person) =>
      person.memories.filter((memory) => memory.kind === "social-encounter")
    );
    expect(socialMemories.length).toBeGreaterThan(0);

    for (const person of population) {
      for (const relationship of person.relationships) {
        const other = population.find((candidate) =>
          candidate.id === relationship.otherInhabitantId
        );
        expect(other).toBeDefined();
        const reciprocal = other!.relationships.find((entry) =>
          entry.otherInhabitantId === person.id
        );
        expect(reciprocal).toBeDefined();
        expect(reciprocal!.interactionCount).toBe(relationship.interactionCount);
        expect(reciprocal!.trust).toBe(relationship.trust);
        expect(reciprocal!.affinity).toBe(relationship.affinity);
      }
    }
  }, 20_000);

  it("starts a funded planned project and reserves its materials atomically", () => {
    const world = createInitialWorld(6802);
    const builder = world.inhabitants[0];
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
      getConstructionWorkPositions(world.map!, { position: { x: cell.x, y: cell.y } })
        .some((position) =>
          !world.inhabitants.some((person) =>
            person.id !== builder.id &&
            person.position.x === position.x && person.position.y === position.y
          ) &&
          !world.resourceNodes.some((node) =>
            node.position.x === position.x && node.position.y === position.y
          )
        )
    );
    expect(site).toBeDefined();
    const station = getConstructionWorkPositions(world.map!, {
      position: { x: site!.x, y: site!.y }
    }).find((position) =>
      !world.inhabitants.some((person) =>
        person.id !== builder.id &&
        person.position.x === position.x && person.position.y === position.y
      ) &&
      !world.resourceNodes.some((node) =>
        node.position.x === position.x && node.position.y === position.y
      )
    )!;
    const projectId = world.createId("building");
    const bill = { food: 0, wood: 4, stone: 2, water: 0 };
    const planned = {
      schemaVersion: 1 as const,
      id: projectId,
      type: "shelter" as const,
      position: { x: site!.x, y: site!.y },
      status: "planned" as const,
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: bill,
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    };
    const readyBuilder = {
      ...builder,
      position: station,
      needs: { ...builder.needs, hunger: 100, energy: 90, community: 100, belonging: 100 },
      traits: { ...builder.traits, curiosity: 0, diligence: 1 },
      inventory: { food: 0, wood: 0, stone: 0, water: 0 }
    };
    const rest: ScoredAction = {
      option: { kind: "rest", target: null, durationTicks: 200, effort: 0.1 },
      score: 80,
      reason: "This resident is resting while the builder starts the project."
    };
    const population = world.inhabitants.map((person) =>
      person.id === builder.id
        ? readyBuilder
        : beginAction(
            person,
            rest,
            world.map!,
            world.clock.currentTick,
            world.clock.ticksPerDay
          )!
    );
    const storageBefore = {
      ...world.storage!,
      inventory: { ...bill }
    };
    world.replaceSimulationState(
      population,
      world.resourceNodes,
      storageBefore,
      [...world.buildings, planned]
    );

    const result = advanceWorldTick(world);
    expect(result.started.some((entry) =>
      entry.inhabitantId === builder.id && entry.kind === "build"
    )).toBe(true);
    const startedProject = world.buildings.find((building) => building.id === projectId)!;
    expect(startedProject.status).toBe("under-construction");
    expect(startedProject.builderIds).toEqual([builder.id]);
    expect(startedProject.reservedMaterials).toEqual(bill);
    expect(world.inhabitants.find((person) => person.id === builder.id)?.activeAction?.target?.buildingId)
      .toBe(projectId);
    expect(world.storage!.inventory).toEqual({
      food: storageBefore.inventory.food - bill.food,
      wood: storageBefore.inventory.wood - bill.wood,
      stone: storageBefore.inventory.stone - bill.stone,
      water: storageBefore.inventory.water - bill.water
    });
  });

  it("executes a helper action and records help for both project participants", () => {
    const world = createInitialWorld(6801);
    const helper = world.inhabitants[0];
    const builder = world.inhabitants[1];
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
      Math.abs(cell.x - helper.position.x) + Math.abs(cell.y - helper.position.y) <= 12 &&
      findPath(world.map!, helper.position, { x: cell.x, y: cell.y }) !== null &&
      findPath(world.map!, builder.position, { x: cell.x, y: cell.y }) !== null &&
      getConstructionWorkPositions(world.map!, { position: { x: cell.x, y: cell.y } })
        .filter((position) =>
          !world.inhabitants.some((person) =>
            person.position.x === position.x && person.position.y === position.y
          ) &&
          !world.resourceNodes.some((node) =>
            node.position.x === position.x && node.position.y === position.y
          )
        ).length >= 2
    );
    expect(site).toBeDefined();

    const projectId = world.createId("building");
    const required = { food: 0, wood: 4, stone: 2, water: 0 };
    const planned = {
      schemaVersion: 1 as const,
      id: projectId,
      type: "shelter" as const,
      position: { x: site!.x, y: site!.y },
      status: "planned" as const,
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: required,
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    };
    world.setBuildings([...world.buildings, planned]);
    const workPositions = getConstructionWorkPositions(world.map!, planned).filter((position) =>
      !world.inhabitants.some((person) =>
        person.position.x === position.x && person.position.y === position.y
      ) &&
      !world.resourceNodes.some((node) =>
        node.position.x === position.x && node.position.y === position.y
      )
    );
    expect(workPositions.length).toBeGreaterThanOrEqual(2);
    const builderWorkPosition = workPositions[0];
    const helperWorkPosition = workPositions[1];

    const build: ScoredAction = {
      option: {
        kind: "build",
        target: {
          position: builderWorkPosition,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: projectId
        },
        durationTicks: 120,
        effort: 0.5
      },
      score: 90,
      reason: "This resident is the primary builder for the shelter project."
    };
    const builderReady = { ...builder, position: builderWorkPosition };
    const activeBuilder = beginAction(
      builderReady,
      build,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const helperReady = {
      ...helper,
      position: helperWorkPosition,
      needs: {
        ...helper.needs,
        hunger: 100,
        energy: 80,
        community: 100,
        belonging: 100
      },
      traits: {
        ...helper.traits,
        diligence: 1,
        sociability: 0,
        curiosity: 0
      }
    };
    const rest: ScoredAction = {
      option: { kind: "rest", target: null, durationTicks: 120, effort: 0.1 },
      score: 70,
      reason: "The resident is resting while the shelter is under construction."
    };
    const population = world.inhabitants.map((person) => {
      if (person.id === builder.id) return activeBuilder;
      if (person.id === helper.id) return helperReady;
      return beginAction(
        person,
        rest,
        world.map!,
        world.clock.currentTick,
        world.clock.ticksPerDay
      )!;
    });
    const project = {
      ...planned,
      status: "under-construction" as const,
      reservedMaterials: required,
      builderIds: [builder.id]
    };
    const buildings = world.buildings.map((building) =>
      building.id === projectId ? project : building
    );
    world.replaceSimulationState(population, world.resourceNodes, world.storage, buildings);

    let helpCompletion: ReturnType<typeof advanceWorldTick> | undefined;
    const lifecycleEvents: Array<
      ReturnType<typeof advanceWorldTick>["settlementEvents"][number]
    > = [];
    for (let count = 0; count < 40 && helpCompletion === undefined; count += 1) {
      const result = advanceWorldTick(world);
      lifecycleEvents.push(...result.settlementEvents);
      if (result.completed.some((entry) =>
        entry.inhabitantId === helper.id && entry.kind === "help"
      )) helpCompletion = result;
    }

    expect(helpCompletion).toBeDefined();
    const joined = lifecycleEvents.filter((event) =>
      event.kind === "builder-joined" && event.buildingId === projectId
    );
    expect(joined).toHaveLength(1);
    expect(joined[0]).toMatchObject({
      kind: "builder-joined",
      buildingType: "shelter",
      builderId: helper.id,
      totalBuilders: 2
    });
    const updatedProject = world.buildings.find((building) => building.id === projectId)!;
    expect(updatedProject.workCompleted).toBe(4);
    expect(updatedProject.status).toBe("under-construction");
    expect(world.inhabitants.find((person) => person.id === helper.id)!.memories.some((memory) =>
      memory.kind === "help-given" && memory.summary.includes("construction project")
    )).toBe(true);
    expect(world.inhabitants.find((person) => person.id === builder.id)!.memories.some((memory) =>
      memory.kind === "help-received" && memory.relatedInhabitantId === helper.id
    )).toBe(true);
  });

  it("does not resolve a social encounter with a resident who is busy resting", () => {
    let setup: { world: World; actorId: string; targetId: string } | null = null;
    for (let seed = 1; seed <= 100 && setup === null; seed += 1) {
      const candidate = createInitialWorld(seed);
      const people = candidate.inhabitants;
      for (let left = 0; left < people.length && setup === null; left += 1) {
        for (let right = left + 1; right < people.length; right += 1) {
          const distance =
            Math.abs(people[left].position.x - people[right].position.x) +
            Math.abs(people[left].position.y - people[right].position.y);
          if (distance === 1) {
            setup = {
              world: candidate,
              actorId: people[left].id,
              targetId: people[right].id
            };
            break;
          }
        }
      }
    }
    expect(setup).not.toBeNull();

    const { world, actorId, targetId } = setup!;
    const actor = world.inhabitants.find((person) => person.id === actorId)!;
    const target = world.inhabitants.find((person) => person.id === targetId)!;
    const social: ScoredAction = {
      option: {
        kind: "socialize",
        target: {
          position: { ...target.position },
          inhabitantId: target.id,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 1,
        effort: 0.1
      },
      score: 90,
      reason: "The target is nearby, but its current commitment must be respected."
    };
    const rest: ScoredAction = {
      option: { kind: "rest", target: null, durationTicks: 20, effort: 0.1 },
      score: 85,
      reason: "The target is occupied with a rest action."
    };
    const activeActor = beginAction(
      actor,
      social,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const activeTarget = beginAction(
      target,
      rest,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    world.replaceInhabitants(world.inhabitants.map((person) => {
      if (person.id === actorId) return activeActor;
      if (person.id === targetId) return activeTarget;
      return person;
    }));

    const result = advanceWorldTick(world);
    expect(result.completed.some((entry) =>
      entry.inhabitantId === actorId && entry.kind === "socialize"
    )).toBe(true);
    expect(result.socialEncounters).toBe(0);
    expect(world.inhabitants.find((person) => person.id === targetId)?.activeAction?.kind)
      .toBe("rest");
    expect(world.inhabitants.every((person) =>
      !person.memories.some((memory) => memory.kind === "social-encounter")
    )).toBe(true);
  });

  it("restores a world mid-simulation and continues to an identical state", () => {
    const original = createInitialWorld(5129);
    runTicks(original, 37);
    const restored = World.restore(original.snapshot());
    runTicks(original, 203);
    runTicks(restored, 203);
    expect(canonicalStringify(restored.snapshot())).toBe(canonicalStringify(original.snapshot()));
  });

  it("keeps all inhabitant and action invariants over multiple days", () => {
    const world = createInitialWorld(6173);
    runTicks(world, 720);
    expect(world.clock.day).toBe(4);
    expect(() => validateInhabitants(
      world.inhabitants,
      world.map!,
      world.clock.ticksPerDay,
      world.clock.currentTick
    )).not.toThrow();

    for (const person of world.inhabitants) {
      expect(person.position.x).toBeGreaterThanOrEqual(0);
      expect(person.position.x).toBeLessThan(world.map!.width);
      expect(person.position.y).toBeGreaterThanOrEqual(0);
      expect(person.position.y).toBeLessThan(world.map!.height);
      expect(world.map!.cells[person.position.y * world.map!.width + person.position.x].walkable)
        .toBe(true);
      expect(person.needs.hunger).toBeGreaterThanOrEqual(0);
      expect(person.needs.hunger).toBeLessThanOrEqual(100);
      expect(person.needs.energy).toBeGreaterThanOrEqual(0);
      expect(person.needs.energy).toBeLessThanOrEqual(100);
      expect(person.needs.community).toBeGreaterThanOrEqual(0);
      expect(person.needs.community).toBeLessThanOrEqual(100);
      expect(person.needs.belonging).toBeGreaterThanOrEqual(0);
      expect(person.needs.belonging).toBeLessThanOrEqual(100);
    }
  }, 30_000);

  it("does not mutate the source world when taking a snapshot", () => {
    const world = createInitialWorld(7129);
    const before = canonicalStringify(world.snapshot());
    const snapshot = world.snapshot();
    const detachedMemories = snapshot.inhabitants[0].memories as unknown as unknown[];
    detachedMemories.push({ id: "external-mutation" });
    const detachedCells = snapshot.map!.cells as unknown as Array<{ terrain: string }>;
    detachedCells[0] = { terrain: "externally-mutated" };
    expect(canonicalStringify(world.snapshot())).toBe(before);
  });

  it("reports completed and started actions in stable deterministic order", () => {
    const first = createInitialWorld(8911);
    const second = createInitialWorld(8911);
    const startedA = advanceWorldTick(first);
    const startedB = advanceWorldTick(second);
    expect(startedA.started).toEqual(startedB.started);
    expect(startedA.started.map((entry) => entry.inhabitantId)).toEqual(
      [...startedA.started.map((entry) => entry.inhabitantId)].sort()
    );
    expect(startedA.settlementEvents).toEqual(startedB.settlementEvents);
    expect(startedA.operationalSettlement).toEqual(startedB.operationalSettlement);
    const completionsA = [];
    const completionsB = [];
    const settlementEventsA = [...startedA.settlementEvents];
    const settlementEventsB = [...startedB.settlementEvents];
    for (let index = 0; index < 80; index += 1) {
      const resultA = advanceWorldTick(first);
      const resultB = advanceWorldTick(second);
      completionsA.push(resultA.completed);
      completionsB.push(resultB.completed);
      settlementEventsA.push(...resultA.settlementEvents);
      settlementEventsB.push(...resultB.settlementEvents);
      expect(resultA.operationalSettlement).toEqual(resultB.operationalSettlement);
    }
    expect(completionsA).toEqual(completionsB);
    expect(settlementEventsA).toEqual(settlementEventsB);
    const eventKeys = settlementEventsA.map((event) =>
      `${event.tick}|${event.kind}|${"buildingId" in event ? event.buildingId : ""}|${"builderId" in event ? event.builderId : ""}|${"residentId" in event ? event.residentId : ""}`
    );
    expect(new Set(eventKeys).size).toBe(eventKeys.length);
  });
});
