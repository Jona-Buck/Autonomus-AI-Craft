import * as THREE from "three";
import { validateWorldMap } from "../world/validation";
import type { WorldMap } from "../world/model";

/**
 * Builds a flat, cell-accurate surface from the row-major domain map.
 * Elevation and biome styling are intentionally deferred to M6.3.
 */
export function createTerrainGeometry(map: WorldMap): THREE.BufferGeometry {
  validateWorldMap(map);

  const vertexCount = map.cells.length * 4;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  for (let cellIndex = 0; cellIndex < map.cells.length; cellIndex += 1) {
    const cell = map.cells[cellIndex];
    const left = cell.x - 0.5;
    const right = cell.x + 0.5;
    const top = cell.y - 0.5;
    const bottom = cell.y + 0.5;
    const vertex = cellIndex * 4;
    const positionOffset = vertex * 3;
    const uvOffset = vertex * 2;

    // Counter-clockwise from above so the generated face normal points upward.
    positions.set([
      left, 0, top,
      left, 0, bottom,
      right, 0, bottom,
      right, 0, top
    ], positionOffset);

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
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createTerrainMesh(map: WorldMap): THREE.Mesh<
  THREE.BufferGeometry,
  THREE.MeshStandardMaterial
> {
  const material = new THREE.MeshStandardMaterial({
    color: "#718b60",
    roughness: 1,
    metalness: 0
  });
  const mesh = new THREE.Mesh(createTerrainGeometry(map), material);
  mesh.name = "map-derived-terrain";
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
