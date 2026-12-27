import * as THREE from "three";
import { validateWorldMap } from "../world/validation";
import type { WorldMap } from "../world/model";
import {
  sampleSharedVertexElevation,
  terrainElevationToHeight
} from "./terrain";

/** Slightly above the terrain datum to avoid z-fighting at the waterline. */
export const WATER_SURFACE_HEIGHT = 0.025;

export interface WaterMeshes {
  readonly surface: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> | null;
  readonly shoreline: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null;
}

interface ShorePoint {
  readonly sceneX: number;
  readonly sceneZ: number;
  readonly gridX: number;
  readonly gridY: number;
}

interface ShoreEdge {
  readonly neighborX: number;
  readonly neighborY: number;
  readonly start: ShorePoint;
  readonly end: ShorePoint;
}

function sharedEdgeHeight(map: WorldMap, point: ShorePoint): number {
  return terrainElevationToHeight(
    sampleSharedVertexElevation(map, point.gridX, point.gridY)
  );
}

/**
 * Produces one flat quad for each water cell. Adjacent water cells share the
 * same water height and exact grid boundaries, so their surface has no gaps.
 */
export function createWaterSurfaceGeometry(map: WorldMap): THREE.BufferGeometry {
  validateWorldMap(map);
  const waterCells = map.cells.filter(cell => cell.terrain === "water");
  const vertexCount = waterCells.length * 4;
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  waterCells.forEach((cell, cellIndex) => {
    const vertex = cellIndex * 4;
    const positionOffset = vertex * 3;
    const uvOffset = vertex * 2;
    const left = cell.x - 0.5;
    const right = cell.x + 0.5;
    const top = cell.y - 0.5;
    const bottom = cell.y + 0.5;

    positions.set([
      left, WATER_SURFACE_HEIGHT, top,
      left, WATER_SURFACE_HEIGHT, bottom,
      right, WATER_SURFACE_HEIGHT, bottom,
      right, WATER_SURFACE_HEIGHT, top
    ], positionOffset);
    uvs.set([0, 0, 0, 1, 1, 1, 1, 0], uvOffset);
    indices.push(
      vertex, vertex + 1, vertex + 2,
      vertex, vertex + 2, vertex + 3
    );
  });

  const geometry = new THREE.BufferGeometry();
  geometry.name = "map-water-surface-geometry";
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Creates one vertical littoral quad for each water/land boundary edge.
 * Edge endpoints reuse the same shared terrain heights as the land mesh.
 */
export function createShorelineGeometry(map: WorldMap): THREE.BufferGeometry {
  validateWorldMap(map);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const cell of map.cells) {
    if (cell.terrain !== "water") continue;

    const x = cell.x;
    const y = cell.y;
    const edges: readonly ShoreEdge[] = [
      {
        neighborX: x,
        neighborY: y - 1,
        start: { sceneX: x - 0.5, sceneZ: y - 0.5, gridX: x, gridY: y },
        end: { sceneX: x + 0.5, sceneZ: y - 0.5, gridX: x + 1, gridY: y }
      },
      {
        neighborX: x,
        neighborY: y + 1,
        start: { sceneX: x - 0.5, sceneZ: y + 0.5, gridX: x, gridY: y + 1 },
        end: { sceneX: x + 0.5, sceneZ: y + 0.5, gridX: x + 1, gridY: y + 1 }
      },
      {
        neighborX: x - 1,
        neighborY: y,
        start: { sceneX: x - 0.5, sceneZ: y - 0.5, gridX: x, gridY: y },
        end: { sceneX: x - 0.5, sceneZ: y + 0.5, gridX: x, gridY: y + 1 }
      },
      {
        neighborX: x + 1,
        neighborY: y,
        start: { sceneX: x + 0.5, sceneZ: y - 0.5, gridX: x + 1, gridY: y },
        end: { sceneX: x + 0.5, sceneZ: y + 0.5, gridX: x + 1, gridY: y + 1 }
      }
    ];

    for (const edge of edges) {
      if (edge.neighborX < 0 || edge.neighborX >= map.width ||
          edge.neighborY < 0 || edge.neighborY >= map.height) {
        continue;
      }

      const neighbor = map.cells[edge.neighborY * map.width + edge.neighborX];
      if (neighbor.terrain === "water") continue;

      const startHeight = sharedEdgeHeight(map, edge.start);
      const endHeight = sharedEdgeHeight(map, edge.end);
      const firstVertex = positions.length / 3;

      // Water edge, second water edge point, matching land heights, first land height.
      positions.push(
        edge.start.sceneX, WATER_SURFACE_HEIGHT, edge.start.sceneZ,
        edge.end.sceneX, WATER_SURFACE_HEIGHT, edge.end.sceneZ,
        edge.end.sceneX, endHeight, edge.end.sceneZ,
        edge.start.sceneX, startHeight, edge.start.sceneZ
      );
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(
        firstVertex, firstVertex + 1, firstVertex + 2,
        firstVertex, firstVertex + 2, firstVertex + 3
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.name = "map-shoreline-geometry";
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Creates independent water and shoreline meshes; empty layers are represented by null. */
export function createWaterMeshes(map: WorldMap): WaterMeshes {
  const surfaceGeometry = createWaterSurfaceGeometry(map);
  const shorelineGeometry = createShorelineGeometry(map);

  let surface: WaterMeshes["surface"] = null;
  if (surfaceGeometry.getAttribute("position").count > 0) {
    const material = new THREE.MeshPhysicalMaterial({
      color: "#4b899c",
      roughness: 0.28,
      metalness: 0.02,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18
    });
    surface = new THREE.Mesh(surfaceGeometry, material);
    surface.name = "map-water-surface";
    surface.receiveShadow = true;
    surface.castShadow = false;
    surface.renderOrder = 1;
  } else {
    surfaceGeometry.dispose();
  }

  let shoreline: WaterMeshes["shoreline"] = null;
  if (shorelineGeometry.getAttribute("position").count > 0) {
    const material = new THREE.MeshStandardMaterial({
      color: "#c5ad78",
      roughness: 1,
      metalness: 0,
      side: THREE.DoubleSide
    });
    shoreline = new THREE.Mesh(shorelineGeometry, material);
    shoreline.name = "map-shoreline";
    shoreline.receiveShadow = true;
    shoreline.castShadow = true;
    shoreline.renderOrder = 2;
  } else {
    shorelineGeometry.dispose();
  }

  return { surface, shoreline };
}
