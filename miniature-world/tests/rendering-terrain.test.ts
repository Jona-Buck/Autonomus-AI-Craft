import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createDioramaScene, disposeDioramaScene, projectMapTerrain } from "../src/rendering/scene";
import {
  createTerrainGeometry,
  createTerrainMesh,
  sampleSharedVertexElevation,
  TERRAIN_HEIGHT_SCALE,
  TERRAIN_PALETTE,
  TERRAIN_WATERLINE_ELEVATION,
  terrainElevationToHeight
} from "../src/rendering/terrain";
import { generateWorldMap } from "../src/world/map-generator";
import type { TerrainType, WorldMap } from "../src/world/model";

function mapWithEveryTerrainType(): WorldMap {
  const source = generateWorldMap(1847, 8, 8);
  const types: readonly TerrainType[] = ["grass", "forest", "water", "rock", "sand"];
  const selected = source.cells
    .map((cell, index) => ({ cell, index }))
    .filter(({ cell }) =>
      cell.x !== source.settlementOrigin.x || cell.y !== source.settlementOrigin.y
    )
    .slice(0, types.length);
  const replacements = new Map<number, TerrainType>();
  selected.forEach(({ index }, position) => replacements.set(index, types[position]));

  const cells = source.cells.map((cell, index) => {
    const terrain = replacements.get(index);
    if (!terrain) return cell;
    const blocked = terrain === "water" || terrain === "rock";
    return {
      ...cell,
      terrain,
      walkable: !blocked,
      buildable: false
    };
  });

  return { ...source, cells };
}

describe("map-derived terrain projection", () => {
  it("creates an elevated indexed surface with upward-facing smooth normals", () => {
    const map = generateWorldMap(1847, 8, 9);
    const geometry = createTerrainGeometry(map);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    const uvs = geometry.getAttribute("uv");

    expect(positions.count).toBe(map.cells.length * 4);
    expect(normals.count).toBe(map.cells.length * 4);
    expect(uvs.count).toBe(map.cells.length * 4);
    expect(geometry.index?.count).toBe(map.cells.length * 6);
    expect(geometry.boundingBox?.min.x).toBe(-0.5);
    expect(geometry.boundingBox?.max.x).toBe(map.width - 0.5);
    expect(geometry.boundingBox?.min.z).toBe(-0.5);
    expect(geometry.boundingBox?.max.z).toBe(map.height - 0.5);
    expect(geometry.boundingBox!.min.y).toBeLessThan(geometry.boundingBox!.max.y);

    const cornerElevation = sampleSharedVertexElevation(map, 0, 0);
    expect(positions.getX(0)).toBe(-0.5);
    expect(positions.getY(0)).toBeCloseTo(terrainElevationToHeight(cornerElevation));
    expect(positions.getZ(0)).toBe(-0.5);
    expect(normals.getY(0)).toBeGreaterThan(0);

    const finalCellVertex = (map.cells.length - 1) * 4;
    expect(positions.getX(finalCellVertex)).toBe(map.width - 1.5);
    expect(positions.getZ(finalCellVertex)).toBe(map.height - 1.5);

    geometry.dispose();
  });

  it("uses identical heights and normals across horizontal and vertical shared edges", () => {
    const map = generateWorldMap(77123, 12, 10);
    const geometry = createTerrainGeometry(map);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");

    for (let y = 0; y < map.height; y += 1) {
      for (let x = 0; x < map.width - 1; x += 1) {
        const leftCellVertex = (y * map.width + x) * 4;
        const rightCellVertex = leftCellVertex + 4;

        // Right/top of the left cell == left/top of the right cell.
        expect(positions.getY(leftCellVertex + 3)).toBe(positions.getY(rightCellVertex));
        expect(normals.getX(leftCellVertex + 3)).toBe(normals.getX(rightCellVertex));
        expect(normals.getY(leftCellVertex + 3)).toBe(normals.getY(rightCellVertex));
        expect(normals.getZ(leftCellVertex + 3)).toBe(normals.getZ(rightCellVertex));

        // Right/bottom of the left cell == left/bottom of the right cell.
        expect(positions.getY(leftCellVertex + 2)).toBe(positions.getY(rightCellVertex + 1));
      }
    }

    for (let y = 0; y < map.height - 1; y += 1) {
      for (let x = 0; x < map.width; x += 1) {
        const upperCellVertex = (y * map.width + x) * 4;
        const lowerCellVertex = upperCellVertex + map.width * 4;

        // Bottom/left of the upper cell == top/left of the lower cell.
        expect(positions.getY(upperCellVertex + 1)).toBe(positions.getY(lowerCellVertex));
        expect(normals.getX(upperCellVertex + 1)).toBe(normals.getX(lowerCellVertex));
        expect(normals.getY(upperCellVertex + 1)).toBe(normals.getY(lowerCellVertex));
        expect(normals.getZ(upperCellVertex + 1)).toBe(normals.getZ(lowerCellVertex));

        // Bottom/right of the upper cell == top/right of the lower cell.
        expect(positions.getY(upperCellVertex + 2)).toBe(positions.getY(lowerCellVertex + 3));
      }
    }

    geometry.dispose();
  });

  it("maps normalized elevation monotonically around the declared waterline", () => {
    expect(terrainElevationToHeight(0)).toBeCloseTo(
      -TERRAIN_WATERLINE_ELEVATION * TERRAIN_HEIGHT_SCALE
    );
    expect(terrainElevationToHeight(TERRAIN_WATERLINE_ELEVATION)).toBe(0);
    expect(terrainElevationToHeight(1)).toBeCloseTo(
      (1 - TERRAIN_WATERLINE_ELEVATION) * TERRAIN_HEIGHT_SCALE
    );
    expect(terrainElevationToHeight(0.8)).toBeGreaterThan(
      terrainElevationToHeight(0.4)
    );
    expect(() => terrainElevationToHeight(-0.01)).toThrow(RangeError);
    expect(() => terrainElevationToHeight(Number.NaN)).toThrow(RangeError);
  });

  it("projects all five terrain types to distinct cell colors without mutating the map", () => {
    const map = mapWithEveryTerrainType();
    const before = canonicalStringify(map);
    const geometry = createTerrainGeometry(map);
    const colors = geometry.getAttribute("color");
    const seen = new Set<string>();

    for (const [index, cell] of map.cells.entries()) {
      const expected = new THREE.Color(TERRAIN_PALETTE[cell.terrain]);
      const firstVertex = index * 4;
      expect(colors.getX(firstVertex)).toBeCloseTo(expected.r, 5);
      expect(colors.getY(firstVertex)).toBeCloseTo(expected.g, 5);
      expect(colors.getZ(firstVertex)).toBeCloseTo(expected.b, 5);
      seen.add(cell.terrain);
    }

    expect([...seen].sort()).toEqual(["forest", "grass", "rock", "sand", "water"]);
    expect(new Set(Object.values(TERRAIN_PALETTE)).size).toBe(5);
    expect(canonicalStringify(map)).toBe(before);
    geometry.dispose();
  });

  it("does not mutate the source map while constructing the render mesh", () => {
    const map = generateWorldMap(99213, 12, 10);
    const before = canonicalStringify(map);
    const mesh = createTerrainMesh(map);

    expect(canonicalStringify(map)).toBe(before);
    expect(mesh.name).toBe("map-derived-terrain");
    expect(mesh.receiveShadow).toBe(true);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.material.vertexColors).toBe(true);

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
    expect(view.platform.position.y + 1.2).toBeLessThan(
      first.geometry.boundingBox!.min.y
    );

    const second = projectMapTerrain(view, map);
    expect(second).not.toBe(first);
    expect(first.geometry.attributes.position).toBeDefined();
    expect(view.worldRoot.children.filter((child) =>
      child.name === "map-derived-terrain"
    )).toHaveLength(1);

    disposeDioramaScene(view.scene);
  });
});
