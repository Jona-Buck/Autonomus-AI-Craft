import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createDioramaScene, disposeDioramaScene, projectMapTerrain, projectMapWater } from "../src/rendering/scene";
import {
  createShorelineGeometry,
  createWaterMeshes,
  createWaterSurfaceGeometry,
  WATER_SURFACE_HEIGHT
} from "../src/rendering/water";
import { generateWorldMap } from "../src/world/map-generator";
import type { WorldMap } from "../src/world/model";

function createPondMap(withWater = true): WorldMap {
  const source = generateWorldMap(1847, 12, 12);
  const waterCells = new Set(
    withWater ? [2 * source.width + 2, 2 * source.width + 3,
      3 * source.width + 2, 3 * source.width + 3] : []
  );
  const cells = source.cells.map((cell, index) => {
    if (cell.x === source.settlementOrigin.x && cell.y === source.settlementOrigin.y) {
      return cell;
    }
    const isWater = waterCells.has(index);
    return {
      ...cell,
      terrain: isWater ? "water" as const : "grass" as const,
      walkable: !isWater,
      buildable: false
    };
  });
  return { ...source, cells };
}

describe("map-derived water and shoreline projection", () => {
  it("creates one level water quad for every water cell", () => {
    const map = createPondMap();
    const waterCellCount = map.cells.filter(cell => cell.terrain === "water").length;
    const geometry = createWaterSurfaceGeometry(map);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");

    expect(positions.count).toBe(waterCellCount * 4);
    expect(geometry.index?.count).toBe(waterCellCount * 6);
    expect(geometry.boundingBox?.min.y).toBeCloseTo(WATER_SURFACE_HEIGHT);
    expect(geometry.boundingBox?.max.y).toBeCloseTo(WATER_SURFACE_HEIGHT);

    for (let vertex = 0; vertex < positions.count; vertex += 1) {
      expect(positions.getY(vertex)).toBeCloseTo(WATER_SURFACE_HEIGHT);
      expect(Number.isFinite(normals.getY(vertex))).toBe(true);
    }
    expect(normals.getY(0)).toBeCloseTo(1);
    geometry.dispose();
  });

  it("creates shoreline quads only on water-to-land edges, not between water cells", () => {
    const map = createPondMap();
    const geometry = createShorelineGeometry(map);
    const positions = geometry.getAttribute("position");

    // A compact 2×2 pond has eight outer boundary edges.
    expect(positions.count).toBe(8 * 4);
    expect(geometry.index?.count).toBe(8 * 6);

    for (let vertex = 0; vertex < positions.count; vertex += 4) {
      expect(positions.getY(vertex)).toBeCloseTo(WATER_SURFACE_HEIGHT);
      expect(positions.getY(vertex + 1)).toBeCloseTo(WATER_SURFACE_HEIGHT);
      expect(Number.isFinite(positions.getY(vertex + 2))).toBe(true);
      expect(Number.isFinite(positions.getY(vertex + 3))).toBe(true);
    }
    geometry.dispose();
  });

  it("keeps water and shoreline data separate from the authoritative map", () => {
    const map = createPondMap();
    const before = canonicalStringify(map);
    const projection = createWaterMeshes(map);

    expect(projection.surface).not.toBeNull();
    expect(projection.shoreline).not.toBeNull();
    expect(projection.surface!.material.transparent).toBe(true);
    expect(projection.surface!.material.opacity).toBe(0.9);
    expect(projection.shoreline!.material.side).toBe(THREE.DoubleSide);
    expect(canonicalStringify(map)).toBe(before);

    projection.surface!.geometry.dispose();
    projection.surface!.material.dispose();
    projection.shoreline!.geometry.dispose();
    projection.shoreline!.material.dispose();
  });

  it("replaces previous water layers and removes them when the map has no water", () => {
    const view = createDioramaScene(800, 600);
    const pond = createPondMap();
    projectMapTerrain(view, pond);
    const first = projectMapWater(view, pond);

    expect(first.surface).not.toBeNull();
    expect(first.shoreline).not.toBeNull();
    expect(view.worldRoot.getObjectByName("map-water-surface")).toBe(first.surface);
    expect(view.worldRoot.getObjectByName("map-shoreline")).toBe(first.shoreline);

    const second = projectMapWater(view, pond);
    expect(second.surface).not.toBe(first.surface);
    expect(second.shoreline).not.toBe(first.shoreline);
    expect(view.worldRoot.children.filter(child =>
      child.name === "map-water-surface"
    )).toHaveLength(1);
    expect(view.worldRoot.children.filter(child =>
      child.name === "map-shoreline"
    )).toHaveLength(1);

    const empty = projectMapWater(view, createPondMap(false));
    expect(empty.surface).toBeNull();
    expect(empty.shoreline).toBeNull();
    expect(view.worldRoot.getObjectByName("map-water-surface")).toBeUndefined();
    expect(view.worldRoot.getObjectByName("map-shoreline")).toBeUndefined();
    disposeDioramaScene(view.scene);
  });

  it("rejects malformed maps before producing water geometry", () => {
    const map = createPondMap();
    const malformed = { ...map, cells: [...map.cells].reverse() };
    expect(() => createWaterSurfaceGeometry(malformed)).toThrow(/row-major/);
    expect(() => createShorelineGeometry(malformed)).toThrow(/row-major/);
  });
});
