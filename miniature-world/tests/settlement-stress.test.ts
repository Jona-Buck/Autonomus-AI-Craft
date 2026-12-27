import { describe, expect, it } from "vitest";
import { canonicalStringify, validateWorldState } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { beginAction } from "../src/world/behavior/execution";
import { evaluateBuildingSites } from "../src/world/settlement/site-evaluation";
import { createPlannedBuilding } from "../src/world/settlement/factory";
import { getConstructionWorkPositions, MAX_BUILDERS_PER_PROJECT } from "../src/world/settlement/placement";
import { findPath } from "../src/world/pathfinding";
import type { GridPosition, Inhabitant } from "../src/world/model";
import type { ScoredAction } from "../src/world/behavior/types";
import type { World } from "../src/core/world";

const TICKS_PER_DAY = 240;
const STRESS_TICKS = TICKS_PER_DAY * 2;

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function assertValidSettlement(world: World): void {
  const snapshot = world.snapshot();
  expect(() => validateWorldState(snapshot)).not.toThrow();

  const inhabitantIds = snapshot.inhabitants.map((person) => person.id);
  expect(new Set(inhabitantIds).size).toBe(inhabitantIds.length);

  for (const node of snapshot.resourceNodes) {
    expect(node.amount).toBeGreaterThanOrEqual(0);
    expect(node.amount).toBeLessThanOrEqual(node.capacity);
  }

  for (const building of snapshot.buildings) {
    expect(building.workCompleted).toBeLessThanOrEqual(building.workRequired);
    expect(building.builderIds.length).toBeLessThanOrEqual(MAX_BUILDERS_PER_PROJECT);
    expect(new Set(building.builderIds).size).toBe(building.builderIds.length);
  }
}

function findFreeWalkablePosition(world: World): GridPosition {
  const occupied = new Set([
    ...world.inhabitants.map((person) => positionKey(person.position)),
    ...world.resourceNodes.map((node) => positionKey(node.position)),
    ...world.buildings.map((building) => positionKey(building.position))
  ]);
  const cell = world.map!.cells.find((candidate) =>
    candidate.walkable && !occupied.has(positionKey(candidate))
  );
  if (!cell) throw new Error("No free walkable position available for the arriving resident");
  return { x: cell.x, y: cell.y };
}

function createCompetingBuilderFixture(seed: number): {
  world: World;
  projectId: string;
  initialBuilderIds: readonly string[];
} {
  const world = createInitialWorld(seed);
  const map = world.map!;
  const evaluations = evaluateBuildingSites({
    map,
    buildingType: "shelter",
    demand: 1,
    storage: world.storage!,
    resourceNodes: world.resourceNodes,
    buildings: world.buildings,
    inhabitants: world.inhabitants
  });

  let selected: {
    position: GridPosition;
    builders: Array<{ person: Inhabitant; workPosition: GridPosition }>;
  } | null = null;

  for (const evaluation of evaluations) {
    const stations = getConstructionWorkPositions(map, { position: evaluation.position })
      .filter((station) =>
        !world.inhabitants.some((person) => positionKey(person.position) === positionKey(station)) &&
        !world.resourceNodes.some((node) => positionKey(node.position) === positionKey(station))
      );
    const builders: Array<{ person: Inhabitant; workPosition: GridPosition }> = [];
    const usedIds = new Set<string>();

    for (const workPosition of stations) {
      const person = world.inhabitants.find((candidate) =>
        !usedIds.has(candidate.id) &&
        findPath(map, candidate.position, workPosition) !== null
      );
      if (!person) continue;
      builders.push({ person, workPosition });
      usedIds.add(person.id);
      if (builders.length === 2) break;
    }

    if (builders.length === 2) {
      selected = { position: evaluation.position, builders };
      break;
    }
  }

  if (!selected) {
    throw new Error(`Seed ${seed} did not provide two reachable construction workstations`);
  }

  const project = createPlannedBuilding(
    world.createId("building"),
    "shelter",
    selected.position
  );
  world.setBuildings([...world.buildings, project]);

  const builderIds = selected.builders.map(({ person }) => person.id);
  const activePopulation = world.inhabitants.map((person) => {
    const assignment = selected!.builders.find((entry) => entry.person.id === person.id);
    if (!assignment) return person;

    const kind = assignment === selected!.builders[0] ? "build" as const : "help" as const;
    const action: ScoredAction = {
      option: {
        kind,
        target: {
          position: assignment.workPosition,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: project.id
        },
        durationTicks: 8,
        effort: 0.4
      },
      score: 85,
      reason: kind === "build"
        ? "The shelter has a complete material reservation and a free workstation."
        : "A second resident contributes at a distinct free workstation."
    };
    const begun = beginAction(
      person,
      action,
      map,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      [
        selected!.position,
        ...selected!.builders
          .filter((other) => other.person.id !== person.id)
          .map((other) => other.workPosition)
      ]
    );
    if (!begun) throw new Error(`Could not route builder ${person.id} to the work site without crossing the project footprint or another reserved workstation`);
    return begun;
  });

  const activeProject = {
    ...project,
    status: "under-construction" as const,
    reservedMaterials: { ...project.requiredMaterials },
    builderIds
  };
  const depletedStorage = {
    ...world.storage!,
    inventory: { food: 0, wood: 0, stone: 0, water: 0 }
  };

  world.replaceSimulationState(
    activePopulation,
    world.resourceNodes,
    depletedStorage,
    world.buildings.map((building) =>
      building.id === project.id ? activeProject : building
    )
  );

  return { world, projectId: project.id, initialBuilderIds: builderIds };
}

describe("M5.12 settlement stress validation", () => {
  it("keeps multi-day settlements valid and exact replays identical across multiple seeds", () => {
    for (const seed of [1847, 0x5eed1234, 0xffffffff]) {
      const world = createInitialWorld(seed);
      const replay = createInitialWorld(seed);

      expect(canonicalStringify(world.snapshot())).toBe(
        canonicalStringify(replay.snapshot())
      );

      for (let tick = 1; tick <= STRESS_TICKS; tick += 1) {
        const firstResult = advanceWorldTick(world);
        const replayResult = advanceWorldTick(replay);
        expect(replayResult).toEqual(firstResult);

        if (tick % 40 === 0 || tick === STRESS_TICKS) {
          assertValidSettlement(world);
          assertValidSettlement(replay);
          expect(canonicalStringify(world.snapshot())).toBe(
            canonicalStringify(replay.snapshot())
          );
        }
      }

      expect(world.clock.currentTick).toBe(STRESS_TICKS);
      expect(world.snapshot().tick).toBe(STRESS_TICKS);
      expect(world.populationCount).toBeGreaterThanOrEqual(8);
      expect(world.populationCount).toBeLessThanOrEqual(12);
    }
  }, 120_000);

  it("accepts a resident arrival and departure only through validated atomic state replacement", () => {
    const world = createInitialWorld(73192);
    const originalPopulation = world.inhabitants;
    const host = originalPopulation[0];
    const arrivingId = world.createId("person");
    const arrivingPosition = findFreeWalkablePosition(world);
    const memoryId = world.createId("memory");
    const tick = world.clock.currentTick;

    const arrivalRelationship = {
      otherInhabitantId: host.id,
      trust: 0.62,
      affinity: 0.67,
      interactionCount: 1,
      lastInteractionTick: tick
    };
    const hostRelationship = {
      otherInhabitantId: arrivingId,
      trust: 0.62,
      affinity: 0.67,
      interactionCount: 1,
      lastInteractionTick: tick
    };

    const arrivingResident: Inhabitant = {
      ...host,
      id: arrivingId,
      name: "New Arrival",
      position: arrivingPosition,
      homeBuildingId: null,
      activity: "idle",
      goal: null,
      targetPosition: null,
      activeAction: null,
      inventory: { food: 0, wood: 0, stone: 0, water: 0 },
      memories: [],
      relationships: [arrivalRelationship]
    };
    const withArrival = originalPopulation.map((person) =>
      person.id === host.id
        ? {
            ...person,
            relationships: [...person.relationships, hostRelationship],
            memories: [...person.memories, {
              id: memoryId,
              tick,
              kind: "social-encounter" as const,
              summary: "Welcomed a new resident.",
              relatedInhabitantId: arrivingId,
              location: { ...arrivingPosition }
            }]
          }
        : person
    );

    world.replaceSimulationState(
      [...withArrival, arrivingResident],
      world.resourceNodes,
      world.storage,
      world.buildings
    );
    expect(world.populationCount).toBe(originalPopulation.length + 1);
    expect(world.inhabitants.find((person) => person.id === arrivingId)).toBeDefined();
    assertValidSettlement(world);

    const beforeInvalidReplacement = canonicalStringify(world.snapshot());
    expect(() => world.replaceSimulationState(
      [...world.inhabitants, { ...arrivingResident, id: host.id, name: "Duplicate ID" }],
      world.resourceNodes,
      world.storage,
      world.buildings
    )).toThrow();
    expect(canonicalStringify(world.snapshot())).toBe(beforeInvalidReplacement);

    const afterDeparture = world.inhabitants
      .filter((person) => person.id !== arrivingId)
      .map((person) => ({
        ...person,
        relationships: person.relationships.filter(
          (relationship) => relationship.otherInhabitantId !== arrivingId
        ),
        memories: person.memories.filter(
          (memory) => memory.relatedInhabitantId !== arrivingId
        )
      }));

    world.replaceSimulationState(
      afterDeparture,
      world.resourceNodes,
      world.storage,
      world.buildings
    );

    expect(world.populationCount).toBe(originalPopulation.length);
    expect(world.inhabitants.some((person) =>
      person.relationships.some((relationship) =>
        relationship.otherInhabitantId === arrivingId
      )
    )).toBe(false);
    expect(world.inhabitants.some((person) =>
      person.memories.some((memory) => memory.relatedInhabitantId === arrivingId)
    )).toBe(false);
    assertValidSettlement(world);
  });

  it("keeps two competing builders on distinct workstations and completes one shelter exactly once across seeds", () => {
    for (const seed of [81231, 81232, 81233]) {
      const { world, projectId, initialBuilderIds } = createCompetingBuilderFixture(seed);
      expect(new Set(initialBuilderIds).size).toBe(2);

      let completionEvents = 0;
      let completedActions = 0;
      let completed = false;
      let previousWork = 0;

      for (let tick = 0; tick < 240; tick += 1) {
        const result = advanceWorldTick(world);
        completionEvents += result.settlementEvents.filter((event) =>
          event.kind === "building-completed" && event.buildingId === projectId
        ).length;
        completedActions += result.completed.filter((entry) =>
          initialBuilderIds.includes(entry.inhabitantId) &&
          (entry.kind === "build" || entry.kind === "help")
        ).length;

        const project = world.buildings.find((building) => building.id === projectId)!;
        expect(project.workCompleted).toBeGreaterThanOrEqual(previousWork);
        expect(project.workCompleted).toBeLessThanOrEqual(project.workRequired);
        expect(project.builderIds.length).toBeLessThanOrEqual(MAX_BUILDERS_PER_PROJECT);
        expect(new Set(project.builderIds).size).toBe(project.builderIds.length);

        for (const builderId of project.builderIds) {
          const builder = world.inhabitants.find((person) => person.id === builderId);
          expect(builder?.activeAction?.kind === "build" || builder?.activeAction?.kind === "help")
            .toBe(true);
          expect(builder?.activeAction?.target?.buildingId).toBe(projectId);
        }

        previousWork = project.workCompleted;
        if (tick % 8 === 0 || project.status === "completed") {
          assertValidSettlement(world);
        }
        if (project.status === "completed") {
          completed = true;
          break;
        }
      }

      expect(completed).toBe(true);
      expect(completionEvents).toBe(1);
      expect(completedActions).toBeGreaterThanOrEqual(2);
      const finalProject = world.buildings.find((building) => building.id === projectId)!;
      expect(finalProject.status).toBe("completed");
      expect(finalProject.builderIds).toEqual([]);
      expect(finalProject.reservedMaterials).toEqual({ food: 0, wood: 0, stone: 0, water: 0 });
      expect(finalProject.workCompleted).toBe(finalProject.workRequired);
    }
  }, 120_000);
});
