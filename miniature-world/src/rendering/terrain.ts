import * as THREE from "three";
import { validateWorldMap } from "../world/validation";
import type { TerrainType, WorldMap } from "../world/model";

/** Height zero is aligned with the generator's water/shore threshold. */
export const TERRAIN_WATERLINE_ELEVATION = 0.39;
export const TERRAIN_HEIGHT_SCALE = 10;

/** Deliberately separate, low-saturation colors suited to the diorama lighting. */
export const TERRAIN_PALETTE: Readonly<Record<TerrainType, string>> = Object.freeze({
  grass: "#8eaa6b",
  forest: "#496b4d",
  water: "#4d899b",
  rock: "#858781",
  sand: "#c5ad78"
});

function gridVertexIndex(width: number, x: number, y: number): number {
  return y * (width + 1) + x;
}

/**
 * Samples the cells sharing a grid corner. Adjacent cell meshes therefore
 * receive exactly the same corner elevation and cannot open visible cracks.
 */
export function sampleSharedVertexElevation(
  map: WorldMap,
  vertexX: number,
  vertexY: number
): number {
  if (!Number.isSafeInteger(vertexX) || vertexX < 0 || vertexX > map.width ||
      !Number.isSafeInteger(vertexY) || vertexY < 0 || vertexY > map.height) {
    throw new RangeError("Terrain vertex must be inside the map grid");
  }

  let sum = 0;
  let count = 0;
  for (let cellY = vertexY - 1; cellY <= vertexY; cellY += 1) {
    for (let cellX = vertexX - 1; cellX <= vertexX; cellX += 1) {
      if (cellX < 0 || cellX >= map.width || cellY < 0 || cellY >= map.height) {
        continue;
      }
      sum += map.cells[cellY * map.width + cellX].elevation;
      count += 1;
    }
  }

  if (count === 0) {
    throw new RangeError("Terrain vertex has no adjacent map cells");
  }
  return sum / count;
}

/** Maps normalized domain elevation to a readable Three.js vertical scale. */
export function terrainElevationToHeight(elevation: number): number {
  if (!Number.isFinite(elevation) || elevation < 0 || elevation > 1) {
    throw new RangeError("Terrain elevation must be finite and between 0 and 1");
  }
  return (elevation - TERRAIN_WATERLINE_ELEVATION) * TERRAIN_HEIGHT_SCALE;
}

function buildSharedVertexGrid(map: WorldMap): Float32Array {
  const values = new Float32Array((map.width + 1) * (map.height + 1));
  for (let y = 0; y <= map.height; y += 1) {
    for (let x = 0; x <= map.width; x += 1) {
      values[gridVertexIndex(map.width, x, y)] = terrainElevationToHeight(
        sampleSharedVertexElevation(map, x, y)
      );
    }
  }
  return values;
}

/** Smooth normals use the same height grid for every duplicate cell corner. */
function sharedVertexNormal(
  heights: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number
): THREE.Vector3 {
  const left = Math.max(0, x - 1);
  const right = Math.min(width, x + 1);
  const top = Math.max(0, y - 1);
  const bottom = Math.min(height, y + 1);

  const dx = (
    heights[gridVertexIndex(width, right, y)] -
    heights[gridVertexIndex(width, left, y)]
  ) / (right - left);
  const dz = (
    heights[gridVertexIndex(width, x, bottom)] -
    heights[gridVertexIndex(width, x, top)]
  ) / (bottom - top);

  return new THREE.Vector3(-dx, 1, -dz).normalize();
}

/**
 * Builds a deterministic, crack-free terrain surface from validated row-major
 * domain cells. Each cell has its own vertices so its biome color is unambiguous;
 * duplicate vertices share both their height and smoothed normal.
 */
export function createTerrainGeometry(map: WorldMap): THREE.BufferGeometry {
  validateWorldMap(map);

  const vertexCount = map.cells.length * 4;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];
  const sharedHeights = buildSharedVertexGrid(map);

  for (let cellIndex = 0; cellIndex < map.cells.length; cellIndex += 1) {
    const cell = map.cells[cellIndex];
    const left = cell.x;
    const right = cell.x + 1;
    const top = cell.y;
    const bottom = cell.y + 1;
    const vertex = cellIndex * 4;
    const positionOffset = vertex * 3;
    const uvOffset = vertex * 2;
    const color = new THREE.Color(TERRAIN_PALETTE[cell.terrain]);

    // Counter-clockwise from above: left/top, left/bottom, right/bottom, right/top.
    const corners = [
      { x: left, y: top, sceneX: cell.x - 0.5, sceneZ: cell.y - 0.5 },
      { x: left, y: bottom, sceneX: cell.x - 0.5, sceneZ: cell.y + 0.5 },
      { x: right, y: bottom, sceneX: cell.x + 0.5, sceneZ: cell.y + 0.5 },
      { x: right, y: top, sceneX: cell.x + 0.5, sceneZ: cell.y - 0.5 }
    ];

    for (let cornerIndex = 0; cornerIndex < corners.length; cornerIndex += 1) {
      const corner = corners[cornerIndex];
      const target = vertex + cornerIndex;
      const targetPosition = target * 3;
      const targetColor = target * 3;
      const heightIndex = gridVertexIndex(map.width, corner.x, corner.y);
      const normal = sharedVertexNormal(
        sharedHeights,
        map.width,
        map.height,
        corner.x,
        corner.y
      );

      positions.set([
        corner.sceneX,
        sharedHeights[heightIndex],
        corner.sceneZ
      ], targetPosition);
      normals.set([normal.x, normal.y, normal.z], targetPosition);
      colors.set([color.r, color.g, color.b], targetColor);
    }

    const u = cell.x / map.width;
    const v = cell.y / map.height;
    const uStep = 1 / map.width;
    const vStep = 1 / map.height;
    uvs.set([
      u, v,
      u, v + vStep,
      u + uStep, v + vStep,
      u + uStep, v
    ], uvOffset);

    indices.push(
      vertex, vertex + 1, vertex + 2,
      vertex, vertex + 2, vertex + 3
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.name = "world-map-cell-surface";
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createTerrainMesh(map: WorldMap): THREE.Mesh<
  THREE.BufferGeometry,
  THREE.MeshStandardMaterial
> {
  const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 1,
    metalness: 0
  });
  const mesh = new THREE.Mesh(createTerrainGeometry(map), material);
  mesh.name = "map-derived-terrain";
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
