import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import {
  createDioramaScene,
  disposeDioramaScene,
  projectMapInhabitants,
  projectMapTerrain
} from "../src/rendering/scene";
import {
  createResidentModels,
  RESIDENT_ACTIVITY_COLORS
} from "../src/rendering/residents";
import {
  sampleSharedVertexElevation,
  terrainElevationToHeight
} from "../src/rendering/terrain";

describe("inhabitant model projection", () => {
  it("creates one readable low-poly figure for every current inhabitant", () => {
    const world = createInitialWorld(1847, 240);
    const map = world.map!;
    const inhabitants = world.inhabitants;
    const projection = createResidentModels(
      map,
      inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );

    expect(projection.group.name).toBe("map-resident-models");
    expect(projection.residents).toHaveLength(inhabitants.length);
    expect(projection.group.children).toHaveLength(inhabitants.length);

    for (const inhabitant of inhabitants) {
      const model = projection.group.getObjectByName("resident-model-" + inhabitant.id);
      expect(model).toBeInstanceOf(THREE.Group);
      expect(model!.userData.inhabitantId).toBe(inhabitant.id);
      expect(model!.userData.inhabitantName).toBe(inhabitant.name);
      expect(model!.userData.activity).toBe(inhabitant.activity);
      expect(model!.getObjectByName("resident-head")).toBeDefined();
      expect(model!.getObjectByName("resident-torso")).toBeDefined();
      expect(model!.getObjectByName("resident-activity-marker")).toBeDefined();
      expect(model!.children.length).toBeGreaterThanOrEqual(8);
    }

    expect(new Set(projection.residents.map(resident => resident.id)).size)
      .toBe(inhabitants.length);
    disposeDioramaScene(projection.group);
  });

  it("maps residents to their real grid cells and deterministic terrain heights", () => {
    const firstWorld = createInitialWorld(1847, 240);
    const repeatedWorld = createInitialWorld(1847, 240);
    const first = createResidentModels(
      firstWorld.map!,
      firstWorld.inhabitants,
      firstWorld.clock.ticksPerDay,
      firstWorld.clock.currentTick
    );
    const repeated = createResidentModels(
      repeatedWorld.map!,
      repeatedWorld.inhabitants,
      repeatedWorld.clock.ticksPerDay,
      repeatedWorld.clock.currentTick
    );

    expect(canonicalStringify(first.residents)).toBe(canonicalStringify(repeated.residents));
    for (const record of first.residents) {
      const inhabitant = firstWorld.inhabitants.find(item => item.id === record.id)!;
      const model = first.group.getObjectByName("resident-model-" + record.id)!;
      const x = inhabitant.position.x;
      const y = inhabitant.position.y;
      const corners = [
        sampleSharedVertexElevation(firstWorld.map!, x, y),
        sampleSharedVertexElevation(firstWorld.map!, x + 1, y),
        sampleSharedVertexElevation(firstWorld.map!, x, y + 1),
        sampleSharedVertexElevation(firstWorld.map!, x + 1, y + 1)
      ];
      const expectedHeight = terrainElevationToHeight(
        corners.reduce((sum, value) => sum + value, 0) / 4
      ) + 0.025;

      expect(record.x).toBe(x);
      expect(record.z).toBe(y);
      expect(record.y).toBeCloseTo(expectedHeight);
      expect(model.position.x).toBe(x);
      expect(model.position.z).toBe(y);
    }

    disposeDioramaScene(first.group);
    disposeDioramaScene(repeated.group);
  });

  it("retains six distinct activity marker colors for later live-state updates", () => {
    const values = Object.values(RESIDENT_ACTIVITY_COLORS);
    expect(values).toHaveLength(6);
    expect(new Set(values).size).toBe(6);

    const world = createInitialWorld(1847, 240);
    const projection = createResidentModels(
      world.map!,
      world.inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );
    for (const inhabitant of world.inhabitants) {
      const model = projection.group.getObjectByName("resident-model-" + inhabitant.id)!;
      const marker = model.getObjectByName("resident-activity-marker") as THREE.Mesh;
      const material = marker.material as THREE.MeshStandardMaterial;
      expect("#" + material.color.getHexString()).toBe(model.userData.activityColor);
    }
    disposeDioramaScene(projection.group);
  });

  it("keeps the authoritative world unchanged and replaces or clears resident projections", () => {
    const world = createInitialWorld(1847, 240);
    const mapBefore = canonicalStringify(world.map);
    const inhabitantsBefore = canonicalStringify(world.inhabitants);
    const view = createDioramaScene(800, 600);
    projectMapTerrain(view, world.map!);

    const first = projectMapInhabitants(
      view,
      world.map!,
      world.inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );
    expect(view.worldRoot.getObjectByName("map-resident-models")).toBe(first.group);

    const second = projectMapInhabitants(
      view,
      world.map!,
      world.inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );
    expect(second.group).not.toBe(first.group);
    expect(view.worldRoot.children.filter(child => child.name === "map-resident-models"))
      .toHaveLength(1);
    expect(canonicalStringify(world.map)).toBe(mapBefore);
    expect(canonicalStringify(world.inhabitants)).toBe(inhabitantsBefore);

    const empty = projectMapInhabitants(view, world.map!, [], world.clock.ticksPerDay);
    expect(empty.residents).toHaveLength(0);
    expect(empty.group.children).toHaveLength(0);
    expect(view.worldRoot.getObjectByName("map-resident-models")).toBe(empty.group);
    disposeDioramaScene(view.scene);
  });

  it("rejects duplicate IDs, invalid positions and malformed inhabitants", () => {
    const world = createInitialWorld(1847, 240);
    const inhabitants = world.inhabitants;
    const first = inhabitants[0];
    const second = inhabitants[1];

    expect(() => createResidentModels(
      world.map!,
      [...inhabitants, { ...first }],
      world.clock.ticksPerDay,
      world.clock.currentTick
    )).toThrow(/unique/);

    const blocked = world.map!.cells.find(cell => !cell.walkable)!;
    const invalidPosition = inhabitants.map((inhabitant, index) =>
      index === 0
        ? { ...inhabitant, position: { x: blocked.x, y: blocked.y } }
        : inhabitant
    );
    expect(() => createResidentModels(
      world.map!,
      invalidPosition,
      world.clock.ticksPerDay,
      world.clock.currentTick
    )).toThrow(/walkable terrain/);

    const malformed = inhabitants.map((inhabitant, index) =>
      index === 0 ? { ...inhabitant, id: "resident-invalid" } : inhabitant
    );
    expect(() => createResidentModels(
      world.map!,
      malformed,
      world.clock.ticksPerDay,
      world.clock.currentTick
    )).toThrow(/person-ID/);
    expect(second.id).not.toBe(first.id);
  });
});
