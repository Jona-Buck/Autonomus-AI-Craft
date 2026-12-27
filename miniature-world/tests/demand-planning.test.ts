import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";

describe("demand-driven shelter planning", () => {
  it("plans one shelter when projected capacity is below population", () => {
    const world = createInitialWorld(11101);
    const result = advanceWorldTick(world);
    const plannedShelters = world.buildings.filter((building) =>
      building.type === "shelter" && building.status === "planned"
    );

    expect(plannedShelters).toHaveLength(1);
    expect(result.settlementEvents.filter((event) =>
      event.kind === "building-planned"
    )).toHaveLength(1);
    expect(result.settlementEvents.find((event) =>
      event.kind === "building-planned"
    )).toMatchObject({
      kind: "building-planned",
      buildingId: plannedShelters[0].id,
      buildingType: "shelter",
      capacityDeficit: world.inhabitants.length,
      housingPriority: 1
    });
    expect(result.settlementDemand.housing.hasPendingShelterProject).toBe(true);
    expect(result.settlementDemand.housing.shouldPlanShelter).toBe(false);
    expect(result.settlementDemand.resources.wood.target).toBe(4);
    expect(result.settlementDemand.resources.stone.target).toBe(2);
  });

  it("does not create duplicate shelter projects on later ticks", () => {
    const world = createInitialWorld(11102);
    const first = advanceWorldTick(world);
    expect(first.settlementEvents.some((event) => event.kind === "building-planned")).toBe(true);
    const existingProjectIds = world.buildings
      .filter((building) => building.type === "shelter")
      .map((building) => building.id);

    for (let index = 0; index < 8; index += 1) {
      const result = advanceWorldTick(world);
      expect(result.settlementEvents.some((event) => event.kind === "building-planned"))
        .toBe(false);
    }

    expect(world.buildings.filter((building) => building.type === "shelter"))
      .toHaveLength(existingProjectIds.length);
  });

  it("starts the next project only after the first shelter is completed and filled", () => {
    const world = createInitialWorld(11103);
    const firstTick = advanceWorldTick(world);
    const firstPlan = firstTick.settlementEvents.find((event) =>
      event.kind === "building-planned"
    );
    expect(firstPlan).toBeDefined();
    const plannedShelter = world.buildings.find((building) =>
      building.id === firstPlan!.buildingId
    )!;
    const assignedResidentIds = world.inhabitants
      .slice(0, plannedShelter.capacity)
      .map((person) => person.id);
    const completedShelter = {
      ...plannedShelter,
      status: "completed" as const,
      constructionProgress: 100,
      workCompleted: plannedShelter.workRequired,
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      builderIds: [],
      assignedInhabitantIds: assignedResidentIds
    };
    const assignedResidents = world.inhabitants.map((person) =>
      assignedResidentIds.includes(person.id)
        ? { ...person, homeBuildingId: completedShelter.id }
        : person
    );
    world.replaceSimulationState(
      assignedResidents,
      world.resourceNodes,
      world.storage,
      world.buildings.map((building) =>
        building.id === completedShelter.id ? completedShelter : building
      )
    );

    const nextTick = advanceWorldTick(world);
    const secondPlan = nextTick.settlementEvents.find((event) =>
      event.kind === "building-planned"
    );
    expect(secondPlan).toBeDefined();
    expect(secondPlan?.buildingId).not.toBe(completedShelter.id);
    expect(nextTick.settlementDemand.housing.capacityDeficit)
      .toBe(world.inhabitants.length - completedShelter.capacity - 4);
    expect(world.buildings.filter((building) =>
      building.type === "shelter" && building.status === "planned"
    )).toHaveLength(1);
  });

  it("does not plan housing when completed shelter capacity already covers the population", () => {
    const world = createInitialWorld(11104);
    const initialPopulation = world.inhabitants;
    const count = initialPopulation.length;
    const shelters = [];
    let remaining = count;
    let nextX = 12;
    let sequence = 1;

    while (remaining > 0) {
      const planned = {
        schemaVersion: 1 as const,
        id: `building-${(120000 + sequence).toString().padStart(6, "0")}`,
        type: "shelter" as const,
        position: { x: nextX, y: 12 },
        status: "completed" as const,
        constructionProgress: 100,
        workRequired: 20,
        workCompleted: 20,
        requiredMaterials: { food: 0, wood: 4, stone: 2, water: 0 },
        reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
        capacity: 4,
        assignedInhabitantIds: [] as string[],
        builderIds: [] as string[]
      };
      shelters.push(planned);
      nextX += 6;
      sequence += 1;
      remaining -= 4;
    }

    const assignedPopulation = initialPopulation.map((person, index) => {
      const shelterIndex = Math.floor(index / 4);
      const shelter = shelters[shelterIndex];
      shelter.assignedInhabitantIds.push(person.id);
      return { ...person, homeBuildingId: shelter.id };
    });
    world.replaceSimulationState(
      assignedPopulation,
      world.resourceNodes,
      world.storage,
      [...world.buildings, ...shelters]
    );

    const result = advanceWorldTick(world);
    expect(result.settlementEvents.some((event) => event.kind === "building-planned"))
      .toBe(false);
    expect(result.settlementDemand.housing.capacityDeficit).toBe(0);
    expect(result.settlementDemand.housing.shouldPlanShelter).toBe(false);
    expect(world.buildings.filter((building) =>
      building.type === "shelter" && building.status === "planned"
    )).toHaveLength(0);
  });
});
