import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { BUILDING_SCHEMA_VERSION, type Building, type ResourceInventory } from "../src/world/model";
import { validateBuilding, validateBuildings } from "../src/world/settlement/validation";

const ZERO: ResourceInventory = { food: 0, wood: 0, stone: 0, water: 0 };

function storageBuilding(world: ReturnType<typeof createInitialWorld>): Building {
  return {
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id: world.storage!.id,
    type: "storage",
    position: world.storage!.position,
    status: "completed",
    constructionProgress: 100,
    workRequired: 0,
    workCompleted: 0,
    requiredMaterials: ZERO,
    reservedMaterials: ZERO,
    capacity: 0,
    assignedInhabitantIds: [],
    builderIds: []
  };
}

function plannedShelter(
  world: ReturnType<typeof createInitialWorld>,
  position: { x: number; y: number }
): Building {
  return {
    schemaVersion: BUILDING_SCHEMA_VERSION,
    id: "building-999999",
    type: "shelter",
    position,
    status: "planned",
    constructionProgress: 0,
    workRequired: 20,
    workCompleted: 0,
    requiredMaterials: { food: 0, wood: 3, stone: 2, water: 0 },
    reservedMaterials: ZERO,
    capacity: 4,
    assignedInhabitantIds: [],
    builderIds: []
  };
}

function freeBuildableSite(
  world: ReturnType<typeof createInitialWorld>,
  additionallyOccupied: readonly { x: number; y: number }[] = []
) {
  const occupied = new Set([
    ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
    ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
    `${world.storage!.position.x},${world.storage!.position.y}`,
    ...additionallyOccupied.map((position) => `${position.x},${position.y}`)
  ]);
  const cell = world.map!.cells.find((candidate) =>
    candidate.buildable && !occupied.has(`${candidate.x},${candidate.y}`)
  );
  if (!cell) throw new Error("Seeded map did not produce a free buildable cell");
  return { x: cell.x, y: cell.y };
}

describe("settlement building domain validation", () => {
  it("accepts the shared storage fixture and a planned shelter on free buildable land", () => {
    const world = createInitialWorld(4312);
    const store = storageBuilding(world);
    const shelter = plannedShelter(world, freeBuildableSite(world));

    expect(() => validateBuilding(store, world.map!)).not.toThrow();
    expect(() => validateBuilding(shelter, world.map!)).not.toThrow();
    expect(() => validateBuildings(
      [store, shelter],
      world.map!,
      world.inhabitants,
      world.resourceNodes,
      world.storage!
    )).not.toThrow();
  });

  it("rejects buildings on non-buildable terrain and duplicate building positions", () => {
    const world = createInitialWorld(4313);
    const store = storageBuilding(world);
    const invalidSite = world.map!.cells.find((cell) =>
      !cell.buildable && cell.walkable &&
      !world.resourceNodes.some((node) =>
        node.position.x === cell.x && node.position.y === cell.y
      )
    );
    expect(invalidSite).toBeDefined();
    const invalid = plannedShelter(world, { x: invalidSite!.x, y: invalidSite!.y });
    expect(() => validateBuilding(invalid, world.map!)).toThrow(/buildable map cell/);

    const shelter = plannedShelter(world, freeBuildableSite(world));
    const duplicatePosition = { ...shelter, position: store.position };
    expect(() => validateBuildings(
      [store, duplicatePosition],
      world.map!,
      world.inhabitants,
      world.resourceNodes,
      world.storage!
    )).toThrow(/positions must be unique/);
  });

  it("rejects invalid construction counters, material reservations and shelter occupancy", () => {
    const world = createInitialWorld(4314);
    const shelter = plannedShelter(world, freeBuildableSite(world));
    expect(() => validateBuilding({
      ...shelter,
      constructionProgress: 35
    }, world.map!)).toThrow(/percentage must match/);

    expect(() => validateBuilding({
      ...shelter,
      reservedMaterials: { food: 0, wood: 1, stone: 0, water: 0 }
    }, world.map!)).toThrow(/planned building cannot have progress or reserved materials/);

    expect(() => validateBuilding({
      ...shelter,
      assignedInhabitantIds: [world.inhabitants[0].id]
    }, world.map!)).toThrow(/Only completed shelters/);

    const completed = {
      ...shelter,
      status: "completed" as const,
      constructionProgress: 100,
      workCompleted: 20,
      assignedInhabitantIds: world.inhabitants.slice(0, 5).map((person) => person.id)
    };
    expect(() => validateBuilding(completed, world.map!)).toThrow(/assignments exceed its capacity/);
  });

  it("requires exactly one shared-storage building matching the economic storage", () => {
    const world = createInitialWorld(4315);
    const shelter = plannedShelter(world, freeBuildableSite(world));
    expect(() => validateBuildings(
      [shelter],
      world.map!,
      world.inhabitants,
      world.resourceNodes,
      world.storage!
    )).toThrow(/exactly one shared-storage building/);

    const store = storageBuilding(world);
    const mismatchedStore = { ...store, position: freeBuildableSite(world, [shelter.position]) };
    expect(() => validateBuildings(
      [mismatchedStore, shelter],
      world.map!,
      world.inhabitants,
      world.resourceNodes,
      world.storage!
    )).toThrow(/must match the shared-storage state/);
  });
});
