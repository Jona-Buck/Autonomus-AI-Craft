import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { findPath } from "../src/world/pathfinding";
import { isWalkable, type GridPosition } from "../src/world/model";
import { beginAction } from "../src/world/behavior/execution";
import type { ScoredAction } from "../src/world/behavior/types";
import { buildActionOptions } from "../src/world/behavior/candidates";
import { evaluateBuildingSites } from "../src/world/settlement/site-evaluation";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import { createPlannedBuilding } from "../src/world/settlement/factory";

interface ConstructionFixture {
  world: ReturnType<typeof createInitialWorld>;
  actorId: string;
  nodeId: string;
  projectId: string;
}

function adjacentWalkablePositions(
  world: ReturnType<typeof createInitialWorld>,
  position: GridPosition
): GridPosition[] {
  return [
    { x: position.x, y: position.y - 1 },
    { x: position.x + 1, y: position.y },
    { x: position.x, y: position.y + 1 },
    { x: position.x - 1, y: position.y }
  ].filter((candidate) =>
    isWalkable(world.map!, candidate) &&
    !world.inhabitants.some((person) =>
      person.position.x === candidate.x && person.position.y === candidate.y
    )
  );
}

function makeConstructionFixture(): ConstructionFixture {
  for (let seed = 9300; seed < 9400; seed += 1) {
    const world = createInitialWorld(seed);
    const actor = world.inhabitants[0];
    const occupiedByOthers = new Set(world.inhabitants.slice(1).map((person) =>
      `${person.position.x},${person.position.y}`
    ));

    const source = world.resourceNodes
      .filter((node) =>
        node.kind === "wood" &&
        node.amount > 0 &&
        Math.abs(node.position.x - world.storage!.position.x) +
          Math.abs(node.position.y - world.storage!.position.y) <= 8
      )
      .map((node) => ({
        node,
        positions: adjacentWalkablePositions(world, node.position)
      }))
      .filter(({ node, positions }) =>
        !occupiedByOthers.has(`${node.position.x},${node.position.y}`) &&
        positions.some((position) =>
          findPath(world.map!, position, node.position) !== null &&
          findPath(world.map!, position, world.storage!.position) !== null
        )
      )[0];

    if (!source) continue;
    const actorPosition = source.positions.find((position) =>
      findPath(world.map!, position, source.node.position) !== null &&
      findPath(world.map!, position, world.storage!.position) !== null
    )!;

    const population = world.inhabitants.map((person, index) =>
      index === 0
        ? {
            ...person,
            position: actorPosition,
            needs: {
              ...person.needs,
              hunger: 100,
              energy: 100,
              community: 100,
              shelter: 100,
              belonging: 100
            },
            traits: { ...person.traits, curiosity: 0, diligence: 1 },
            inventory: { food: 0, wood: 0, stone: 0, water: 0 }
          }
        : person
    );
    world.replaceInhabitants(population);

    const siteEvaluations = evaluateBuildingSites({
      map: world.map!,
      buildingType: "shelter",
      demand: 1,
      storage: world.storage!,
      resourceNodes: world.resourceNodes,
      buildings: world.buildings,
      inhabitants: world.inhabitants
    });
    const site = siteEvaluations.find((evaluation) =>
      getConstructionWorkPositions(world.map!, { position: evaluation.position })
        .some((workPosition) => {
          const distance = Math.abs(actorPosition.x - workPosition.x) +
            Math.abs(actorPosition.y - workPosition.y);
          const storageDistance =
            Math.abs(world.storage!.position.x - workPosition.x) +
            Math.abs(world.storage!.position.y - workPosition.y);
          return distance <= 13 &&
            storageDistance <= 13 &&
            findPath(world.map!, actorPosition, workPosition) !== null &&
            findPath(world.map!, world.storage!.position, workPosition) !== null &&
            !world.inhabitants.some((person) =>
              person.position.x === workPosition.x && person.position.y === workPosition.y
            ) &&
            !world.resourceNodes.some((node) =>
              node.position.x === workPosition.x && node.position.y === workPosition.y
            );
        })
    );
    if (!site) continue;

    const project = createPlannedBuilding(
      world.createId("building"),
      "shelter",
      site.position
    );
    world.replaceEconomyState(
      world.resourceNodes.map((node) =>
        node.id === source.node.id
          ? { ...node, amount: 1 }
          : { ...node, amount: 0 }
      ),
      {
        ...world.storage!,
        inventory: { food: 0, wood: 3, stone: 2, water: 0 }
      }
    );
    world.setBuildings([...world.buildings, project]);

    const heldPopulation = world.inhabitants.map((person, index) => {
      if (index === 0) return person;
      const holdingIdle: ScoredAction = {
        option: { kind: "idle", target: null, durationTicks: 1_000, effort: 0 },
        score: -20,
        reason: "Remain available for the deterministic single-builder fixture."
      };
      return beginAction(
        person,
        holdingIdle,
        world.map!,
        world.clock.currentTick,
        world.clock.ticksPerDay
      )!;
    });
    world.replaceInhabitants(heldPopulation);

    return {
      world,
      actorId: actor.id,
      nodeId: source.node.id,
      projectId: project.id
    };
  }
  throw new Error("Could not create a reachable resource, storage and construction-site fixture");
}

describe("autonomous construction material delivery and progress", () => {
  it("collects a missing material, deposits it, reserves the complete bill, and finishes the building", () => {
    const { world, actorId, nodeId, projectId } = makeConstructionFixture();
    const planned = world.buildings.find((building) => building.id === projectId)!;
    const bill = planned.requiredMaterials;
    expect(bill).toEqual({ food: 0, wood: 4, stone: 2, water: 0 });
    expect(world.storage!.inventory.wood).toBe(3);
    expect(world.storage!.inventory.stone).toBe(2);

    const actor = world.inhabitants.find((person) => person.id === actorId)!;
    const context = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      actor,
      population: world.inhabitants,
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings
    };
    expect(buildActionOptions(context).some((option) =>
      option.kind === "build" && option.target?.buildingId === projectId
    )).toBe(false);

    let gathered = false;
    let deposited = false;
    let constructionStarted = false;
    let constructionCompletions = 0;
    let reservedBillAtStart = false;
    let completed = false;
    const settlementEvents: Array<
      ReturnType<typeof advanceWorldTick>["settlementEvents"][number]
    > = [];
    let completedOperationalSnapshot:
      | ReturnType<typeof advanceWorldTick>["operationalSettlement"]
      | undefined;

    for (let tick = 0; tick < 600; tick += 1) {
      const result = advanceWorldTick(world);
      settlementEvents.push(...result.settlementEvents);

      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "gather-wood"
      )) {
        gathered = true;
        expect(world.resourceNodes.find((node) => node.id === nodeId)?.amount).toBe(0);
        expect(world.inhabitants.find((person) => person.id === actorId)?.inventory.wood)
          .toBe(1);
        expect(world.buildings.find((building) => building.id === projectId)?.status)
          .toBe("planned");
        expect(world.buildings.find((building) => building.id === projectId)?.workCompleted)
          .toBe(0);
      }

      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "deposit"
      )) {
        deposited = true;
        expect(world.inhabitants.find((person) => person.id === actorId)?.inventory.wood)
          .toBe(0);
        // Delivery and construction reservation can occur in the same logical
        // tick. The full bill must be reserved even if it is no longer visible
        // as free stock in the shared store after this tick commits.
        const deliveredProject = world.buildings.find((building) => building.id === projectId)!;
        expect(deliveredProject.status).toBe("under-construction");
        expect(deliveredProject.reservedMaterials).toEqual(bill);
        expect(world.storage!.inventory.wood).toBe(0);
      }

      if (result.started.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "build"
      )) {
        constructionStarted = true;
        const building = world.buildings.find((entry) => entry.id === projectId)!;
        expect(building.status).toBe("under-construction");
        expect(building.reservedMaterials).toEqual(bill);
        expect(building.builderIds).toEqual([actorId]);
        expect(world.storage!.inventory).toEqual({ food: 0, wood: 0, stone: 0, water: 0 });
        reservedBillAtStart = true;
        expect(world.inhabitants.find((person) => person.id === actorId)?.activeAction?.kind)
          .toBe("build");
      }

      constructionCompletions += result.completed.filter((entry) =>
        entry.inhabitantId === actorId &&
        (entry.kind === "build" || entry.kind === "help")
      ).length;

      const current = world.buildings.find((building) => building.id === projectId)!;
      if (current.status === "completed") {
        completed = true;
        completedOperationalSnapshot = result.operationalSettlement;
        expect(current.constructionProgress).toBe(100);
        expect(current.workCompleted).toBe(current.workRequired);
        expect(current.reservedMaterials).toEqual({ food: 0, wood: 0, stone: 0, water: 0 });
        expect(current.builderIds).toEqual([]);
        break;
      }
    }

    expect(gathered).toBe(true);
    expect(deposited).toBe(true);
    expect(constructionStarted).toBe(true);
    expect(reservedBillAtStart).toBe(true);
    expect(constructionCompletions).toBe(5);
    expect(completed).toBe(true);
    const startedEvents = settlementEvents.filter((event) =>
      event.kind === "building-started" && event.buildingId === projectId
    );
    const completedEvents = settlementEvents.filter((event) =>
      event.kind === "building-completed" && event.buildingId === projectId
    );
    const shelterAssignedEvents = settlementEvents.filter((event) =>
      event.kind === "shelter-assigned" && event.shelterId === projectId
    );
    expect(startedEvents).toHaveLength(1);
    expect(startedEvents[0]).toMatchObject({
      kind: "building-started",
      buildingType: "shelter",
      builderId: actorId,
      reservedMaterials: bill
    });
    expect(completedEvents).toHaveLength(1);
    expect(completedEvents[0]).toMatchObject({
      kind: "building-completed",
      buildingType: "shelter",
      builderIds: [actorId],
      completedBy: actorId,
      workCompleted: 20
    });
    expect(completedOperationalSnapshot?.completedBuildingIds).toContain(projectId);
    expect(completedOperationalSnapshot?.completedShelters.map((shelter) => shelter.id))
      .toContain(projectId);
    expect(completedOperationalSnapshot?.totalShelterCapacity).toBe(4);
    expect(completedOperationalSnapshot?.assignedShelterPlaces).toBe(4);
    expect(completedOperationalSnapshot?.availableShelterPlaces).toBe(0);
    expect(shelterAssignedEvents).toHaveLength(4);
    const completedShelter = world.buildings.find((building) => building.id === projectId)!;
    expect(completedShelter.assignedInhabitantIds).toHaveLength(4);
    for (const residentId of completedShelter.assignedInhabitantIds) {
      expect(world.inhabitants.find((person) => person.id === residentId)?.homeBuildingId)
        .toBe(projectId);
    }
    expect(world.inhabitants.find((person) => person.id === actorId)!.memories.some((memory) =>
      memory.kind === "building-completed" && memory.summary.includes("shelter")
    )).toBe(true);
  }, 20_000);

  it("does not advance construction when the material bill is incomplete", () => {
    const { world, projectId } = makeConstructionFixture();
    const original = world.buildings.find((building) => building.id === projectId)!;
    const shortStorage = {
      ...world.storage!,
      inventory: { food: 0, wood: original.requiredMaterials.wood - 1, stone: original.requiredMaterials.stone, water: 0 }
    };
    world.replaceEconomyState(world.resourceNodes, shortStorage);
    expect(world.buildings.find((building) => building.id === projectId)?.status).toBe("planned");
    expect(world.buildings.find((building) => building.id === projectId)?.workCompleted).toBe(0);

    const actor = world.inhabitants.find((person) => person.id === world.inhabitants[0].id)!;
    const context = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      actor,
      population: world.inhabitants,
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings
    };
    expect(buildActionOptions(context).some((option) =>
      option.kind === "build" && option.target?.buildingId === projectId
    )).toBe(false);
  });
});
