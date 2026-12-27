import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { findPath } from "../src/world/pathfinding";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import { createPlannedBuilding } from "../src/world/settlement/factory";
import { assignHomelessResidentsToShelters } from "../src/world/settlement/housing";
import type { Building, GridPosition, WorldMap } from "../src/world/model";

function finishShelter(
  id: string,
  position: GridPosition,
  assignedInhabitantIds: readonly string[] = []
): Building {
  const planned = createPlannedBuilding(id, "shelter", position);
  return {
    ...planned,
    status: "completed",
    constructionProgress: 100,
    workCompleted: planned.workRequired,
    assignedInhabitantIds: [...assignedInhabitantIds]
  };
}

function freeReachableSite(
  world: ReturnType<typeof createInitialWorld>,
  residents = world.inhabitants,
  additionalBuildings: readonly Building[] = []
): GridPosition {
  const existingBuildings = [...world.buildings, ...additionalBuildings];
  const occupied = new Set([
    ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
    ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
    ...existingBuildings.map((building) => `${building.position.x},${building.position.y}`)
  ]);
  const resourceCells = new Set(world.resourceNodes.map((node) =>
    `${node.position.x},${node.position.y}`
  ));
  const buildingCells = new Set(existingBuildings.map((building) =>
    `${building.position.x},${building.position.y}`
  ));

  const site = world.map!.cells.find((cell) => {
    if (!cell.buildable || occupied.has(`${cell.x},${cell.y}`)) return false;
    if (existingBuildings.some((building) =>
      Math.max(Math.abs(cell.x - building.position.x), Math.abs(cell.y - building.position.y)) < 2
    )) return false;

    const access = getConstructionWorkPositions(world.map!, { position: { x: cell.x, y: cell.y } })
      .filter((position) =>
        !resourceCells.has(`${position.x},${position.y}`) &&
        !buildingCells.has(`${position.x},${position.y}`)
      );
    return residents.every((resident) => access.some((destination) => {
      const path = findPath(world.map!, resident.position, destination);
      return path !== null && path.positions.slice(1).every((position) =>
        !resourceCells.has(`${position.x},${position.y}`) &&
        !buildingCells.has(`${position.x},${position.y}`)
      );
    }));
  });
  if (!site) throw new Error("Could not find a reachable free shelter site");
  return { x: site.x, y: site.y };
}

describe("deterministic resident shelter assignment", () => {
  it("prioritizes the most unmet shelter need and fills capacity without over-assigning", () => {
    const world = createInitialWorld(99101);
    const residents = world.inhabitants.map((person, index) => ({
      ...person,
      homeBuildingId: null,
      needs: {
        ...person.needs,
        shelter: index === 4 ? 8 :
          index === 2 ? 10 :
          index === 3 ? 10 :
          25 + index
      }
    }));
    const site = freeReachableSite(world, residents);
    const shelter = finishShelter("building-991001", site);
    const buildings = [...world.buildings, shelter];
    const before = JSON.stringify({ buildings, residents, nodes: world.resourceNodes });

    const result = assignHomelessResidentsToShelters(
      world.map!,
      buildings,
      residents,
      world.resourceNodes
    );

    expect(result.assignments).toHaveLength(4);
    expect(result.assignments.map((entry) => entry.residentId)).toEqual([
      residents[4].id,
      residents[2].id,
      residents[3].id,
      residents[0].id
    ]);
    const assigned = result.buildings.find((building) => building.id === shelter.id)!;
    expect(assigned.assignedInhabitantIds).toEqual(result.assignments.map((entry) => entry.residentId));
    expect(assigned.assignedInhabitantIds).toHaveLength(assigned.capacity);

    for (const assignment of result.assignments) {
      const resident = result.inhabitants.find((person) => person.id === assignment.residentId)!;
      expect(resident.homeBuildingId).toBe(shelter.id);
      expect(resident.needs.shelter).toBe(Math.min(100, assignment.shelterNeedBefore + 45));
      expect(assignment.pathCost).toBeGreaterThanOrEqual(0);
      expect(assignment.shelterNeedAfter).toBeGreaterThanOrEqual(assignment.shelterNeedBefore);
    }
    expect(result.inhabitants.filter((person) => person.homeBuildingId === shelter.id)).toHaveLength(4);
    expect(JSON.stringify({ buildings, residents, nodes: world.resourceNodes })).toBe(before);
  });

  it("does not reassign residents who already have a valid home", () => {
    const world = createInitialWorld(99102);
    const residents = world.inhabitants.map((person) => ({
      ...person,
      homeBuildingId: null
    }));
    const site = freeReachableSite(world, residents);
    const first = residents[0];
    const shelter = finishShelter("building-991002", site, [first.id]);
    const alreadyHomed = {
      ...first,
      homeBuildingId: shelter.id,
      needs: { ...first.needs, shelter: 95 }
    };
    const people = [alreadyHomed, ...residents.slice(1)];
    const result = assignHomelessResidentsToShelters(
      world.map!,
      [...world.buildings, shelter],
      people,
      world.resourceNodes
    );

    expect(result.inhabitants[0].homeBuildingId).toBe(shelter.id);
    expect(result.assignments.some((entry) => entry.residentId === first.id)).toBe(false);
    expect(result.buildings.find((building) => building.id === shelter.id)?.assignedInhabitantIds)
      .toContain(first.id);
  });

  it("does not assign residents when there is no completed shelter capacity", () => {
    const world = createInitialWorld(99103);
    const site = freeReachableSite(world);
    const planned = createPlannedBuilding("building-991003", "shelter", site);
    const underConstruction = {
      ...planned,
      status: "under-construction" as const,
      reservedMaterials: { ...planned.requiredMaterials },
      builderIds: [world.inhabitants[0].id]
    };
    const result = assignHomelessResidentsToShelters(
      world.map!,
      [...world.buildings, planned, underConstruction],
      world.inhabitants,
      world.resourceNodes
    );
    expect(result.assignments).toHaveLength(0);
    expect(result.inhabitants.every((person) => person.homeBuildingId === null)).toBe(true);
  });

  it("skips a completed shelter separated by an impassable terrain barrier", () => {
    const world = createInitialWorld(99104);
    const resident = {
      ...world.inhabitants[0],
      position: { x: 18, y: 24 },
      homeBuildingId: null
    };
    const cells = world.map!.cells.map((cell) => {
      if (cell.x === 24) {
        return { ...cell, terrain: "water" as const, walkable: false, buildable: false };
      }
      if (cell.x === 34 && cell.y === 24) {
        return { ...cell, terrain: "grass" as const, walkable: true, buildable: true };
      }
      return cell;
    });
    const dividedMap: WorldMap = { ...world.map!, cells };
    const shelter = finishShelter("building-991004", { x: 34, y: 24 });
    const result = assignHomelessResidentsToShelters(
      dividedMap,
      [shelter],
      [resident],
      []
    );
    expect(result.assignments).toHaveLength(0);
    expect(result.inhabitants[0].homeBuildingId).toBeNull();
  });

  it("produces the same assignments regardless of inhabitant or shelter input ordering", () => {
    const world = createInitialWorld(99105);
    const residents = world.inhabitants.map((person) => ({
      ...person,
      homeBuildingId: null
    }));
    const siteA = freeReachableSite(world, residents);
    const shelterA = finishShelter("building-991005", siteA);
    const siteB = freeReachableSite(world, residents, [shelterA]);
    const shelterB = finishShelter("building-991006", siteB);
    const buildings = [...world.buildings, shelterA, shelterB];

    const forward = assignHomelessResidentsToShelters(
      world.map!, buildings, residents, world.resourceNodes
    );
    const reverse = assignHomelessResidentsToShelters(
      world.map!, [...buildings].reverse(), [...residents].reverse(), world.resourceNodes
    );
    expect(forward.assignments).toEqual(reverse.assignments);
    expect(forward.inhabitants.map((person) => [person.id, person.homeBuildingId]).sort())
      .toEqual(reverse.inhabitants.map((person) => [person.id, person.homeBuildingId]).sort());
  });
});
