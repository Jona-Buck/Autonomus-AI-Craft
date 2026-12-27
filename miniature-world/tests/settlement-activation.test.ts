import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { createPlannedBuilding } from "../src/world/settlement/factory";
import { deriveOperationalSettlement } from "../src/world/settlement/activation";
import type { Building, BuildingType } from "../src/world/model";

function finish(building: Building, assigned: readonly string[] = []): Building {
  return {
    ...building,
    status: "completed",
    constructionProgress: 100,
    workCompleted: building.workRequired,
    reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
    builderIds: [],
    assignedInhabitantIds: [...assigned]
  };
}

function start(building: Building, builderId: string): Building {
  return {
    ...building,
    status: "under-construction",
    reservedMaterials: { ...building.requiredMaterials },
    builderIds: [builderId]
  };
}

describe("completed settlement building activation", () => {
  it("only exposes completed buildings as operational facilities", () => {
    const world = createInitialWorld(9811);
    const origin = world.storage!.position;
    const plannedShelter = createPlannedBuilding(
      "building-900001", "shelter", { x: 8, y: 8 }
    );
    const underConstructionWell = start(
      createPlannedBuilding("building-900002", "well", { x: 12, y: 8 }),
      "person-000001"
    );
    const completedShelter = finish(
      createPlannedBuilding("building-900003", "shelter", { x: 16, y: 8 }),
      ["person-000001", "person-000002"]
    );
    const completedHall = finish(
      createPlannedBuilding("building-900004", "gathering-hall", { x: 20, y: 8 })
    );
    const completedWell = finish(
      createPlannedBuilding("building-900005", "well", { x: 24, y: 8 })
    );
    const completedFirepit = finish(
      createPlannedBuilding("building-900006", "firepit", { x: 28, y: 8 })
    );
    const result = deriveOperationalSettlement([
      ...world.buildings,
      plannedShelter,
      underConstructionWell,
      completedShelter,
      completedHall,
      completedWell,
      completedFirepit
    ]);

    expect(result.storage).toMatchObject({
      id: world.storage!.id,
      type: "storage",
      position: origin
    });
    expect(result.completedBuildingIds).toEqual([
      world.storage!.id,
      completedShelter.id,
      completedHall.id,
      completedWell.id,
      completedFirepit.id
    ].sort());
    expect(result.completedShelters.map((building) => building.id))
      .toEqual([completedShelter.id]);
    expect(result.gatheringHalls.map((building) => building.id))
      .toEqual([completedHall.id]);
    expect(result.wells.map((building) => building.id))
      .toEqual([completedWell.id]);
    expect(result.firepits.map((building) => building.id))
      .toEqual([completedFirepit.id]);
    expect(result.completedBuildingIds).not.toContain(plannedShelter.id);
    expect(result.completedBuildingIds).not.toContain(underConstructionWell.id);
  });

  it("derives total, assigned and available shelter capacity from completed shelters only", () => {
    const first = finish(
      createPlannedBuilding("building-900011", "shelter", { x: 8, y: 8 }),
      ["person-000001", "person-000002"]
    );
    const second = finish(
      createPlannedBuilding("building-900012", "shelter", { x: 12, y: 8 }),
      ["person-000003"]
    );
    const planned = createPlannedBuilding(
      "building-900013", "shelter", { x: 16, y: 8 }
    );
    const result = deriveOperationalSettlement([first, second, planned]);

    expect(result.totalShelterCapacity).toBe(8);
    expect(result.assignedShelterPlaces).toBe(3);
    expect(result.availableShelterPlaces).toBe(5);
  });

  it("returns defensive operational descriptors without mutating building data", () => {
    const shelter = finish(
      createPlannedBuilding("building-900021", "shelter", { x: 8, y: 8 })
    );
    const before = { ...shelter.position };
    const result = deriveOperationalSettlement([shelter]);
    const exposed = result.completedShelters[0].position as { x: number; y: number };
    exposed.x = 999;
    expect(shelter.position).toEqual(before);
    expect(deriveOperationalSettlement([shelter]).completedShelters[0].position).toEqual(before);
  });

  it("keeps operational output stable regardless of input order", () => {
    const buildings: Building[] = [
      finish(createPlannedBuilding("building-900031", "well", { x: 8, y: 8 })),
      finish(createPlannedBuilding("building-900032", "firepit", { x: 12, y: 8 })),
      finish(createPlannedBuilding("building-900033", "gathering-hall", { x: 16, y: 8 }))
    ];
    expect(deriveOperationalSettlement(buildings))
      .toEqual(deriveOperationalSettlement([...buildings].reverse()));
  });
});
