import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import {
  createDioramaScene,
  disposeDioramaScene,
  projectMapBuildings,
  projectMapTerrain
} from "../src/rendering/scene";
import { createBuildingModels } from "../src/rendering/buildings";
import { createInitialBuildings, createPlannedBuilding } from "../src/world/settlement/factory";
import { validateBuildings } from "../src/world/settlement/validation";
import { generateWorldMap } from "../src/world/map-generator";
import type {
  Building,
  BuildingType,
  ResourceInventory,
  WorldMap
} from "../src/world/model";

const EMPTY: ResourceInventory = { food: 0, wood: 0, stone: 0, water: 0 };

function completeBuilding(building: Building): Building {
  return {
    ...building,
    status: "completed",
    constructionProgress: 100,
    workCompleted: building.workRequired,
    reservedMaterials: { ...EMPTY }
  };
}

function activeBuilding(building: Building): Building {
  const workCompleted = Math.max(1, Math.floor(building.workRequired * 0.4));
  return {
    ...building,
    status: "under-construction",
    workCompleted,
    constructionProgress: Math.floor(workCompleted * 100 / building.workRequired),
    reservedMaterials: { ...building.requiredMaterials }
  };
}

function buildingFixture(seed = 1847): { map: WorldMap; buildings: Building[] } {
  const map = generateWorldMap(seed, 48, 48);
  const storageState = {
    id: "storage-000001",
    position: { ...map.settlementOrigin },
    inventory: { ...EMPTY },
    capacity: 120
  };
  const buildings = createInitialBuildings(storageState);
  const selected: Array<{ x: number; y: number }> = [{ ...map.settlementOrigin }];

  for (const cell of map.cells) {
    if (!cell.buildable) continue;
    if (selected.some(site => Math.max(
      Math.abs(site.x - cell.x),
      Math.abs(site.y - cell.y)
    ) < 2)) continue;
    selected.push({ x: cell.x, y: cell.y });
    if (selected.length === 5) break;
  }
  if (selected.length !== 5) {
    throw new Error("Test map must contain at least four separated build sites");
  }

  const projectTypes: readonly BuildingType[] = [
    "shelter", "gathering-hall", "well", "firepit"
  ];
  const projects = projectTypes.map((type, index) =>
    createPlannedBuilding(
      "building-" + String(900001 + index).padStart(6, "0"),
      type,
      selected[index + 1]
    )
  );
  buildings.push(
    completeBuilding(projects[0]),
    activeBuilding(projects[1]),
    projects[2],
    completeBuilding(projects[3])
  );
  validateBuildings(buildings, map, [], [], storageState);
  return { map, buildings };
}

describe("domain building model projection", () => {
  it("creates distinct low-poly models for all five supported building types", () => {
    const { map, buildings } = buildingFixture();
    const projection = createBuildingModels(map, buildings);

    expect(projection.group.name).toBe("map-building-models");
    expect(projection.models).toHaveLength(5);
    expect(projection.models.map(item => item.type).sort()).toEqual(
      ["firepit", "gathering-hall", "shelter", "storage", "well"].sort()
    );

    for (const building of buildings) {
      const model = projection.group.getObjectByName("building-model-" + building.id);
      expect(model).toBeInstanceOf(THREE.Group);
      expect(model!.userData.buildingId).toBe(building.id);
      expect(model!.userData.buildingType).toBe(building.type);
      expect(model!.userData.buildingStatus).toBe(building.status);
      expect(model!.children.length).toBeGreaterThan(0);
    }

    expect(projection.group.getObjectByName("building-model-storage-000001")!
      .getObjectByName("storage-lid")).not.toBeUndefined();
    expect(projection.group.getObjectByName("building-model-building-900001")!
      .getObjectByName("shelter-roof-left")).not.toBeUndefined();
    disposeDioramaScene(projection.group);
  });

  it("distinguishes planned, under-construction and completed building states", () => {
    const { map, buildings } = buildingFixture();
    const projection = createBuildingModels(map, buildings);
    const active = buildings.find(building => building.status === "under-construction")!;
    const planned = buildings.find(building => building.status === "planned")!;
    const completed = buildings.find(building => building.type === "shelter")!;

    const activeModel = projection.group.getObjectByName("building-model-" + active.id)!;
    const plannedModel = projection.group.getObjectByName("building-model-" + planned.id)!;
    const completeModel = projection.group.getObjectByName("building-model-" + completed.id)!;

    expect(plannedModel.children.map(child => child.name)).toEqual(["planned-footprint"]);
    expect(activeModel.getObjectByName("construction-scaffold")).toBeDefined();
    expect(activeModel.getObjectByName("gathering-hall-roof-left")).toBeUndefined();
    expect(completeModel.getObjectByName("shelter-roof-left")).toBeDefined();
    expect(activeModel.userData.constructionProgress).toBe(active.constructionProgress);
    disposeDioramaScene(projection.group);
  });

  it("uses shared terrain heights and stable grid coordinates for model placement", () => {
    const { map, buildings } = buildingFixture();
    const first = createBuildingModels(map, buildings);
    const repeated = createBuildingModels(map, buildings);

    expect(canonicalStringify(first.models)).toBe(canonicalStringify(repeated.models));
    for (const record of first.models) {
      const domainBuilding = buildings.find(item => item.id === record.id)!;
      expect(record.x).toBe(domainBuilding.position.x);
      expect(record.z).toBe(domainBuilding.position.y);
      expect(Number.isFinite(record.y)).toBe(true);
      expect(first.group.getObjectByName("building-model-" + record.id)!.rotation.y)
        .toBe(repeated.group.getObjectByName("building-model-" + record.id)!.rotation.y);
    }
    disposeDioramaScene(first.group);
    disposeDioramaScene(repeated.group);
  });

  it("rejects unbuildable sites, duplicate IDs and overlapping positions", () => {
    const { map, buildings } = buildingFixture();
    const valid = createBuildingModels(map, buildings);
    disposeDioramaScene(valid.group);

    const duplicateId = [...buildings, { ...buildings[1] }];
    expect(() => createBuildingModels(map, duplicateId)).toThrow(/Building IDs must be unique/);

    const duplicateSite = [
      ...buildings,
      { ...buildings[1], id: "building-900099" }
    ];
    expect(() => createBuildingModels(map, duplicateSite))
      .toThrow(/Building models require distinct/);

    const unbuildable = map.cells.find(cell => !cell.buildable)!;
    const invalid = [{
      ...buildings[1],
      position: { x: unbuildable.x, y: unbuildable.y }
    }];
    expect(() => createBuildingModels(map, invalid)).toThrow(/buildable map cell/);
  });

  it("keeps map and building records immutable and safely replaces model layers", () => {
    const { map, buildings } = buildingFixture();
    const beforeMap = canonicalStringify(map);
    const beforeBuildings = canonicalStringify(buildings);
    const view = createDioramaScene(800, 600);
    projectMapTerrain(view, map);

    const first = projectMapBuildings(view, map, buildings);
    expect(view.worldRoot.getObjectByName("map-building-models")).toBe(first.group);

    const second = projectMapBuildings(view, map, buildings);
    expect(second.group).not.toBe(first.group);
    expect(view.worldRoot.children.filter(child => child.name === "map-building-models"))
      .toHaveLength(1);
    expect(canonicalStringify(map)).toBe(beforeMap);
    expect(canonicalStringify(buildings)).toBe(beforeBuildings);

    const empty = projectMapBuildings(view, map, []);
    expect(empty.models).toHaveLength(0);
    expect(view.worldRoot.getObjectByName("map-building-models")).toBe(empty.group);
    expect(empty.group.children).toHaveLength(0);
    disposeDioramaScene(view.scene);
  });
});
