import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import { evaluateBuildingSites } from "../src/world/settlement/site-evaluation";

describe("deterministic construction site evaluation", () => {
  it("ranks only legal, reachable and unoccupied sites in stable order", () => {
    const world = createInitialWorld(7351);
    const input = {
      map: world.map!,
      buildingType: "shelter" as const,
      demand: 1,
      storage: world.storage!,
      resourceNodes: world.resourceNodes,
      buildings: world.buildings,
      inhabitants: world.inhabitants
    };
    const sites = evaluateBuildingSites(input);
    expect(sites.length).toBeGreaterThan(0);
    expect(evaluateBuildingSites(input)).toEqual(sites);
    expect(sites).toEqual([...sites].sort((a, b) =>
      b.score - a.score ||
      a.position.y - b.position.y ||
      a.position.x - b.position.x
    ));

    for (const site of sites) {
      expect(world.map!.cells[site.position.y * world.map!.width + site.position.x].buildable)
        .toBe(true);
      expect(world.inhabitants.some((person) =>
        person.position.x === site.position.x && person.position.y === site.position.y
      )).toBe(false);
      expect(world.resourceNodes.some((node) =>
        node.position.x === site.position.x && node.position.y === site.position.y
      )).toBe(false);
      expect(world.buildings.every((building) =>
        Math.max(
          Math.abs(site.position.x - building.position.x),
          Math.abs(site.position.y - building.position.y)
        ) >= 2
      )).toBe(true);
      const freeStations = getConstructionWorkPositions(world.map!, { position: site.position })
        .filter((station) =>
          !world.inhabitants.some((person) =>
            person.position.x === station.x && person.position.y === station.y
          ) &&
          !world.resourceNodes.some((node) =>
            node.position.x === station.x && node.position.y === station.y
          ) &&
          !world.buildings.some((building) =>
            building.position.x === station.x && building.position.y === station.y
          )
        );
      expect(freeStations.length).toBeGreaterThan(0);
      expect(site.supplyPathLength).toBeGreaterThanOrEqual(0);
      expect(site.score).toBeGreaterThan(0);
    }
  });

  it("excludes sites beside an existing building and occupied resource positions", () => {
    const world = createInitialWorld(7352);
    const input = {
      map: world.map!,
      buildingType: "gathering-hall" as const,
      demand: 0.8,
      storage: world.storage!,
      resourceNodes: world.resourceNodes,
      buildings: world.buildings,
      inhabitants: world.inhabitants
    };
    const baseline = evaluateBuildingSites(input);
    expect(baseline.length).toBeGreaterThan(0);
    const selected = baseline[0].position;
    const blockingBuilding = {
      ...world.buildings[0],
      id: "building-site-evaluation-blocker",
      position: selected
    };
    const blocked = evaluateBuildingSites({
      ...input,
      buildings: [...input.buildings, blockingBuilding]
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

  it("makes current settlement demand explicit and rejects invalid demand values", () => {
    const world = createInitialWorld(7353);
    const base = {
      map: world.map!,
      buildingType: "shelter" as const,
      storage: world.storage!,
      resourceNodes: world.resourceNodes,
      buildings: world.buildings,
      inhabitants: world.inhabitants
    };
    expect(evaluateBuildingSites({ ...base, demand: 0 })).toEqual([]);
    const moderate = evaluateBuildingSites({ ...base, demand: 0.5 });
    const high = evaluateBuildingSites({ ...base, demand: 1 });
    expect(moderate.length).toBeGreaterThan(0);
    expect(high.length).toBe(moderate.length);
    const matchingModerate = moderate.find((site) =>
      site.position.x === high[0].position.x && site.position.y === high[0].position.y
    );
    expect(matchingModerate).toBeDefined();
    expect(high[0].score).toBeGreaterThan(matchingModerate!.score);
    expect(() => evaluateBuildingSites({
      ...base,
      buildingType: "unknown" as never,
      demand: 0.5
    })).toThrow(/Unsupported building type/);
    expect(() => evaluateBuildingSites({ ...base, demand: -0.1 })).toThrow(/between zero and one/);
    expect(() => evaluateBuildingSites({ ...base, demand: 1.1 })).toThrow(/between zero and one/);
  });
});
