import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createDioramaScene, disposeDioramaScene, projectMapTerrain } from "../src/rendering/scene";
import { createTerrainGeometry, createTerrainMesh } from "../src/rendering/terrain";
import { generateWorldMap } from "../src/world/map-generator";

describe("map-derived terrain projection", () => {
  it("creates two upward-facing triangles for every validated map cell", () => {
    const map = generateWorldMap(1847, 8, 9);
    const geometry = createTerrainGeometry(map);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    const uvs = geometry.getAttribute("uv");

    expect(positions.count).toBe(map.cells.length * 4);
    expect(uvs.count).toBe(map.cells.length * 4);
    expect(geometry.index?.count).toBe(map.cells.length * 6);
    expect(geometry.boundingBox?.min.x).toBe(-0.5);
    expect(geometry.boundingBox?.max.x).toBe(map.width - 0.5);
    expect(geometry.boundingBox?.min.z).toBe(-0.5);
    expect(geometry.boundingBox?.max.z).toBe(map.height - 0.5);

    expect(positions.getX(0)).toBe(-0.5);
    expect(positions.getY(0)).toBe(0);
    expect(positions.getZ(0)).toBe(-0.5);
    expect(normals.getY(0)).toBeCloseTo(1);

    const finalCellVertex = (map.cells.length - 1) * 4;
    expect(positions.getX(finalCellVertex)).toBe(map.width - 1.5);
    expect(positions.getZ(finalCellVertex)).toBe(map.height - 1.5);

    geometry.dispose();
  });

  it("does not mutate the source map while constructing the render projection", () => {
    const map = generateWorldMap(99213, 12, 10);
    const before = canonicalStringify(map);
    const mesh = createTerrainMesh(map);

    expect(canonicalStringify(map)).toBe(before);
    expect(mesh.name).toBe("map-derived-terrain");
    expect(mesh.receiveShadow).toBe(true);
    expect(mesh.castShadow).toBe(false);

    mesh.geometry.dispose();
    mesh.material.dispose();
  });

  it("rejects malformed or reordered map cells before producing geometry", () => {
    const map = generateWorldMap(321, 8, 8);
    const reorderedCells = [...map.cells];
    [reorderedCells[4], reorderedCells[5]] = [reorderedCells[5], reorderedCells[4]];
    const malformed = { ...map, cells: reorderedCells };

    expect(() => createTerrainGeometry(malformed)).toThrow(/row-major/);
  });

  it("replaces the placeholder with exactly one map surface and supports deterministic replacement", () => {
    const view = createDioramaScene(800, 600);
    const placeholder = view.placeholderGround;
    const map = generateWorldMap(1847, 8, 8);

    expect(placeholder).not.toBeNull();
    const first = projectMapTerrain(view, map);
    expect(view.placeholderGround).toBeNull();
    expect(view.worldRoot.children).not.toContain(placeholder);
    expect(view.worldRoot.children.filter((child) =>
      child.name === "map-derived-terrain"
    )).toHaveLength(1);

    const second = projectMapTerrain(view, map);
    expect(second).not.toBe(first);
    expect(first.geometry.attributes.position).toBeDefined();
    expect(view.worldRoot.children.filter((child) =>
      child.name === "map-derived-terrain"
    )).toHaveLength(1);

    disposeDioramaScene(view.scene);
  });
});
