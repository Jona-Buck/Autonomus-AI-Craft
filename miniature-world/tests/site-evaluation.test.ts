import { describe, expect, it } from "vitest";
import {
  MAP_GENERATOR_VERSION,
  type Building,
  type GridCell,
  type Inhabitant,
  type WorldMap
} from "../src/world/model";
import type { ResourceNodeState, SharedStorageState } from "../src/world/economy/types";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import {
  evaluateBuildingSites,
  type BuildingSiteEvaluationInput
} from "../src/world/settlement/site-evaluation";

function makeInput(): BuildingSiteEvaluationInput {
  const width = 16;
  const height = 16;
  const cells: GridCell[] = Array.from({ length: width * height }, (_, index) => {
    const x = index % width;
    const y = Math.floor(index / width);
    return {
      x,
      y,
      elevation: 0.3 + ((x * 3 + y * 5) % 7) * 0.015,
      terrain: "grass",
      walkable: true,
      buildable: true
    };
  });
  const map: WorldMap = {
    generatorVersion: MAP_GENERATOR_VERSION,
    seed: 7351,
    width,
    height,
    cells,
    settlementOrigin: { x: 1, y: 1 }
  };
  const storage: SharedStorageState = {
    id: "storage-1",
    position: { x: 1, y: 1 },
    inventory: { food: 4, wood: 8, stone: 5, water: 3 },
    capacity: 100
  };
  const resourceNodes: ResourceNodeState[] = [
    {
      id: "wood-1",
      kind: "wood",
      position: { x: 4, y: 4 },
      amount: 8,
      capacity: 10,
      regenerationPerDay: 1,
      lastRegeneratedTick: 0
    },
    {
      id: "stone-1",
      kind: "stone",
      position: { x: 11, y: 10 },
      amount: 8,
      capacity: 10,
      regenerationPerDay: 1,
      lastRegeneratedTick: 0
    }
  ];
  const residents = [
    { id: "resident-1", position: { x: 7, y: 7 } },
    { id: "resident-2", position: { x: 8, y: 8 } }
  ] as unknown as Inhabitant[];
  return {
    map,
    buildingType: "shelter",
    demand: 1,
    storage,
    resourceNodes,
    buildings: [],
    inhabitants: residents
  };
}

describe("deterministic construction site evaluation", () => {
  it("ranks only legal, reachable and unoccupied sites in stable order", () => {
    const input = makeInput();
    const sites = evaluateBuildingSites(input);
    expect(sites.length).toBeGreaterThan(0);
    expect(evaluateBuildingSites(input)).toEqual(sites);
    expect(sites).toEqual([...sites].sort((a, b) =>
      b.score - a.score ||
      a.position.y - b.position.y ||
      a.position.x - b.position.x
    ));

    for (const site of sites.slice(0, 20)) {
      expect(input.map.cells[site.position.y * input.map.width + site.position.x].buildable)
        .toBe(true);
      expect(input.inhabitants.some((person) =>
        person.position.x === site.position.x && person.position.y === site.position.y
      )).toBe(false);
      expect(input.resourceNodes.some((node) =>
        node.position.x === site.position.x && node.position.y === site.position.y
      )).toBe(false);
      expect(input.buildings.every((building) =>
        Math.max(
          Math.abs(site.position.x - building.position.x),
          Math.abs(site.position.y - building.position.y)
        ) >= 2
      )).toBe(true);
      const freeStations = getConstructionWorkPositions(input.map, { position: site.position })
        .filter((station) =>
          !input.inhabitants.some((person) =>
            person.position.x === station.x && person.position.y === station.y
          ) &&
          !input.resourceNodes.some((node) =>
            node.position.x === station.x && node.position.y === station.y
          ) &&
          !input.buildings.some((building) =>
            building.position.x === station.x && building.position.y === station.y
          )
        );
      expect(freeStations.length).toBeGreaterThan(0);
      expect(site.supplyPathCost).toBeGreaterThanOrEqual(0);
      expect(site.score).toBeGreaterThan(0);
    }
  });

  it("excludes sites beside an existing building and occupied resource positions", () => {
    const input = makeInput();
    const baseline = evaluateBuildingSites(input);
    const selected = baseline[0].position;
    const blockingBuilding = {
      schemaVersion: 1,
      id: "building-site-evaluation-blocker",
      type: "shelter",
      position: selected,
      status: "completed",
      constructionProgress: 100,
      workRequired: 20,
      workCompleted: 20,
      requiredMaterials: { food: 0, wood: 4, stone: 2, water: 0 },
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    } as Building;
    const blocked = evaluateBuildingSites({
      ...input,
      buildings: [blockingBuilding]
    });
    expect(blocked.some((site) =>
      site.position.x === selected.x && site.position.y === selected.y
    )).toBe(false);
    expect(blocked.some((site) =>
      Math.max(
        Math.abs(site.position.x - selected.x),
        Math.abs(site.position.y - selected.y)
      ) < 2
    )).toBe(false);
  });

  it("responds to terrain quality, supply access and nearby construction materials", () => {
    const input = makeInput();
    const baseline = evaluateBuildingSites(input);

    const resourceSite = baseline.find((site) => site.nearbyRelevantResources > 0)!;
    expect(resourceSite).toBeDefined();
    const withoutResources = evaluateBuildingSites({
      ...input,
      resourceNodes: []
    }).find((site) =>
      site.position.x === resourceSite.position.x &&
      site.position.y === resourceSite.position.y
    )!;
    expect(resourceSite.resourceScore).toBeGreaterThan(withoutResources.resourceScore);
    expect(withoutResources.resourceScore).toBe(0);

    const supplySite = [...baseline].sort((a, b) =>
      a.supplyPathCost - b.supplyPathCost
    )[0];
    const distantSupply = evaluateBuildingSites({
      ...input,
      storage: { ...input.storage, position: { x: 14, y: 14 } }
    }).find((site) =>
      site.position.x === supplySite.position.x &&
      site.position.y === supplySite.position.y
    )!;
    expect(distantSupply.supplyPathCost).toBeGreaterThan(supplySite.supplyPathCost);

    const unevenSite = baseline.find((site) => site.terrainScore < 25)!;
    expect(unevenSite).toBeDefined();
    const flatMap: WorldMap = {
      ...input.map,
      cells: input.map.cells.map((cell) => ({ ...cell, elevation: 0.5 }))
    };
    const flatSite = evaluateBuildingSites({
      ...input,
      map: flatMap
    }).find((site) =>
      site.position.x === unevenSite.position.x &&
      site.position.y === unevenSite.position.y
    )!;
    expect(flatSite.terrainScore).toBeGreaterThan(unevenSite.terrainScore);
  });

  it("makes current settlement demand explicit and rejects invalid demand values", () => {
    const base = makeInput();
    const moderate = evaluateBuildingSites({ ...base, demand: 0.5 });
    const high = evaluateBuildingSites({ ...base, demand: 1 });
    expect(moderate.length).toBeGreaterThan(0);
    expect(high.length).toBe(moderate.length);
    const matchingModerate = moderate.find((site) =>
      site.position.x === high[0].position.x && site.position.y === high[0].position.y
    );
    expect(matchingModerate).toBeDefined();
    expect(high[0].score).toBeGreaterThan(matchingModerate!.score);
    expect(evaluateBuildingSites({ ...base, demand: 0 })).toEqual([]);
    expect(() => evaluateBuildingSites({ ...base, demand: -0.1 })).toThrow(/between zero and one/);
    expect(() => evaluateBuildingSites({ ...base, demand: 1.1 })).toThrow(/between zero and one/);
    expect(() => evaluateBuildingSites({
      ...base,
      buildingType: "unknown" as never,
      demand: 0.5
    })).toThrow(/Unsupported building type/);
  });
});
