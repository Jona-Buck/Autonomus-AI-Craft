import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { createPlannedBuilding } from "../src/world/settlement/factory";
import { calculateSettlementDemand } from "../src/world/settlement/demand";
import { beginAction } from "../src/world/behavior/execution";
import type { ScoredAction } from "../src/world/behavior/types";
import type { Building, Inhabitant } from "../src/world/model";

function plannedShelter(id: string, x: number): Building {
  return createPlannedBuilding(id, "shelter", { x, y: 8 });
}

function completedShelter(
  id: string,
  x: number,
  residents: readonly string[]
): Building {
  const planned = plannedShelter(id, x);
  return {
    ...planned,
    status: "completed",
    constructionProgress: 100,
    workCompleted: planned.workRequired,
    assignedInhabitantIds: [...residents]
  };
}

describe("deterministic settlement demand", () => {
  it("requests one shelter and exactly its material bill when population exceeds projected capacity", () => {
    const world = createInitialWorld(10101);
    const demand = calculateSettlementDemand(
      world.inhabitants,
      world.buildings,
      world.storage!
    );

    expect(demand.housing).toMatchObject({
      population: world.inhabitants.length,
      housedResidents: 0,
      unhousedResidents: world.inhabitants.length,
      completedCapacity: 0,
      plannedCapacity: 0,
      underConstructionCapacity: 0,
      projectedCapacity: 0,
      capacityDeficit: world.inhabitants.length,
      priority: 1,
      hasPendingShelterProject: false,
      shouldPlanShelter: true
    });
    expect(demand.resources.wood.target).toBe(4);
    expect(demand.resources.stone.target).toBe(2);
    expect(demand.resources.wood.shortage).toBe(4);
    expect(demand.resources.stone.shortage).toBe(2);
    expect(demand.resources.water.target).toBe(0);
    expect(demand.resources.food.target).toBeGreaterThan(0);
  });

  it("counts a planned shelter once and does not create duplicate housing demand", () => {
    const world = createInitialWorld(10102);
    const project = plannedShelter("building-101002", 18);
    const demand = calculateSettlementDemand(
      world.inhabitants,
      [...world.buildings, project],
      world.storage!
    );

    expect(demand.housing.hasPendingShelterProject).toBe(true);
    expect(demand.housing.plannedCapacity).toBe(4);
    expect(demand.housing.capacityDeficit).toBe(world.inhabitants.length - 4);
    expect(demand.housing.shouldPlanShelter).toBe(false);
    expect(demand.resources.wood.target).toBe(4);
    expect(demand.resources.stone.target).toBe(2);
  });

  it("does not ask for reserved materials again while a shelter is under construction", () => {
    const world = createInitialWorld(10103);
    const planned = plannedShelter("building-101003", 18);
    const active: Building = {
      ...planned,
      status: "under-construction",
      reservedMaterials: { ...planned.requiredMaterials },
      builderIds: [world.inhabitants[0].id]
    };
    const demand = calculateSettlementDemand(
      world.inhabitants,
      [...world.buildings, active],
      world.storage!
    );

    expect(demand.housing.underConstructionCapacity).toBe(4);
    expect(demand.housing.hasPendingShelterProject).toBe(true);
    expect(demand.housing.shouldPlanShelter).toBe(false);
    expect(demand.resources.wood.target).toBe(0);
    expect(demand.resources.stone.target).toBe(0);
  });

  it("stops housing demand when completed shelter capacity covers the population", () => {
    const world = createInitialWorld(10104);
    const shelters: Building[] = [];
    const residents: Inhabitant[] = [];
    for (let start = 0, index = 0; start < world.inhabitants.length; start += 4, index += 1) {
      const group = world.inhabitants.slice(start, start + 4);
      const shelterId = `building-${(101004 + index).toString().padStart(6, "0")}`;
      const shelter = completedShelter(
        shelterId,
        18 + index * 6,
        group.map((person) => person.id)
      );
      shelters.push(shelter);
      residents.push(...group.map((person) => ({
        ...person,
        homeBuildingId: shelterId
      })));
    }
    const demand = calculateSettlementDemand(
      residents,
      [...world.buildings, ...shelters],
      world.storage!
    );

    expect(demand.housing.housedResidents).toBe(world.inhabitants.length);
    expect(demand.housing.completedCapacity).toBeGreaterThanOrEqual(world.inhabitants.length);
    expect(demand.housing.capacityDeficit).toBe(0);
    expect(demand.housing.priority).toBe(0);
    expect(demand.housing.shouldPlanShelter).toBe(false);
  });

  it("scales food reserves with population hunger and aggregates carried stock", () => {
    const world = createInitialWorld(10105);
    const population = world.inhabitants.map((person, index) => ({
      ...person,
      needs: { ...person.needs, hunger: index % 2 === 0 ? 20 : 80 },
      inventory: { ...person.inventory, food: index === 0 ? 2 : 0 }
    }));
    const storage = {
      ...world.storage!,
      inventory: { food: 1, wood: 0, stone: 0, water: 0 }
    };
    const demand = calculateSettlementDemand(population, world.buildings, storage);
    const averageHunger = population.reduce((sum, person) => sum + person.needs.hunger, 0) /
      population.length;
    const expectedTarget = Math.max(
      2,
      Math.ceil(population.length * (0.55 + (100 - averageHunger) / 200))
    );

    expect(demand.resources.food.target).toBe(expectedTarget);
    expect(demand.resources.food.current).toBe(3);
    expect(demand.resources.food.shortage).toBe(Math.max(0, expectedTarget - 3));
    expect(demand.resources.food.urgency).toBe(
      demand.resources.food.shortage / expectedTarget
    );
  });

  it("counts an in-flight gathering unit so residents do not over-collect the same shortage", () => {
    const world = createInitialWorld(10106);
    const actor = world.inhabitants[0];
    const node = world.resourceNodes.find((entry) => entry.kind === "food")!;
    const gather: ScoredAction = {
      option: {
        kind: "gather-food",
        target: {
          position: { ...node.position },
          inhabitantId: null,
          resourceNodeId: node.id,
          buildingId: null
        },
        durationTicks: 8,
        effort: 0.3
      },
      score: 50,
      reason: "A food reserve is needed by the settlement."
    };
    const gatheringResident = beginAction(
      actor,
      gather,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const population = world.inhabitants.map((person) =>
      person.id === actor.id ? gatheringResident : person
    );
    const storage = {
      ...world.storage!,
      inventory: { food: 0, wood: 0, stone: 0, water: 0 }
    };
    const demand = calculateSettlementDemand(population, world.buildings, storage);
    const withoutPending = calculateSettlementDemand(
      population.map((person) => person.id === actor.id
        ? { ...person, activeAction: null, activity: "idle" as const, goal: null, targetPosition: null }
        : person
      ),
      world.buildings,
      storage
    );

    expect(demand.resources.food.current).toBe(withoutPending.resources.food.current + 1);
    expect(demand.resources.food.shortage).toBe(
      Math.max(0, withoutPending.resources.food.shortage - 1)
    );
  });

  it("returns no artificial resource demand for an empty settlement", () => {
    const world = createInitialWorld(10107);
    const demand = calculateSettlementDemand([], world.buildings, world.storage!);
    expect(demand.housing).toMatchObject({
      population: 0,
      capacityDeficit: 0,
      priority: 0,
      shouldPlanShelter: false
    });
    expect(demand.resources).toEqual({
      food: { current: 0, target: 0, shortage: 0, urgency: 0 },
      wood: { current: 0, target: 0, shortage: 0, urgency: 0 },
      stone: { current: 0, target: 0, shortage: 0, urgency: 0 },
      water: { current: 0, target: 0, shortage: 0, urgency: 0 }
    });
  });
});
