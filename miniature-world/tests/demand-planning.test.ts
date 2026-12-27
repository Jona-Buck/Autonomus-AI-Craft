import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { createPlannedBuilding } from "../src/world/settlement/factory";
import { evaluateBuildingSites } from "../src/world/settlement/site-evaluation";
import type { Building } from "../src/world/model";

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
    const requiredShelters = Math.ceil(initialPopulation.length / 4);
    const sites = evaluateBuildingSites({
      map: world.map!,
      buildingType: "shelter",
      demand: 1,
      storage: world.storage!,
      resourceNodes: world.resourceNodes,
      buildings: world.buildings,
      inhabitants: initialPopulation
    });
    const shelters: Building[] = [];
    for (const site of sites) {
      if (shelters.length >= requiredShelters) break;
      if (shelters.some((shelter) =>
        Math.max(
          Math.abs(site.position.x - shelter.position.x),
          Math.abs(site.position.y - shelter.position.y)
        ) < 2
      )) continue;
      const planned = createPlannedBuilding(
        world.createId("building"),
        "shelter",
        site.position
      );
      const assignedResidentIds = initialPopulation
        .slice(shelters.length * 4, shelters.length * 4 + 4)
        .map((person) => person.id);
      shelters.push({
        ...planned,
        status: "completed",
        constructionProgress: 100,
        workCompleted: planned.workRequired,
        assignedInhabitantIds: assignedResidentIds
      });
    }
    expect(shelters).toHaveLength(requiredShelters);

    const shelterByResident = new Map<string, string>();
    for (const shelter of shelters) {
      for (const residentId of shelter.assignedInhabitantIds) {
        shelterByResident.set(residentId, shelter.id);
      }
    }
    const assignedPopulation = initialPopulation.map((person) => ({
      ...person,
      homeBuildingId: shelterByResident.get(person.id) ?? null
    }));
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
