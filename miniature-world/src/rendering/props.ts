import * as THREE from "three";
import { validateWorldMap } from "../world/validation";
import type { GridCell, WorldMap } from "../world/model";
import { sampleSharedVertexElevation, terrainElevationToHeight } from "./terrain";

const TREE_DENSITY = 0.58;
const SHRUB_DENSITY = 0.075;
const ROCK_DENSITY = 0.72;
const SAND_ROCK_DENSITY = 0.12;
const TREE_SALT = 0x4f1bbcdc;
const SHRUB_SALT = 0x7a143589;
const ROCK_SALT = 0x2c9277b5;

export interface NaturalPropPlacement {
  readonly kind: "tree" | "shrub" | "rock";
  readonly cellX: number;
  readonly cellY: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly rotation: number;
}

export interface WorldProps {
  readonly group: THREE.Group;
  readonly placements: readonly NaturalPropPlacement[];
  readonly counts: Readonly<{
    trees: number;
    shrubs: number;
    rocks: number;
  }>;
}

function coordinateHash(seed: number, x: number, y: number, salt: number): number {
  let value = (
    seed ^
    Math.imul(x + 1, 0x9e3779b1) ^
    Math.imul(y + 1, 0x85ebca77) ^
    salt
  ) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return value >>> 0;
}

function unitHash(seed: number, x: number, y: number, salt: number): number {
  return coordinateHash(seed, x, y, salt) / 0x1_0000_0000;
}

function cellCenterHeight(map: WorldMap, cell: GridCell): number {
  const x = cell.x;
  const y = cell.y;
  const corners = [
    sampleSharedVertexElevation(map, x, y),
    sampleSharedVertexElevation(map, x + 1, y),
    sampleSharedVertexElevation(map, x, y + 1),
    sampleSharedVertexElevation(map, x + 1, y + 1)
  ];
  const average = corners.reduce((sum, elevation) => sum + elevation, 0) / 4;
  return terrainElevationToHeight(average);
}

function createPlacements(map: WorldMap): NaturalPropPlacement[] {
  const placements: NaturalPropPlacement[] = [];

  for (const cell of map.cells) {
    // Preserve open construction plots and settlement space for future buildings.
    if (cell.buildable) continue;
    const baseY = cellCenterHeight(map, cell);

    if (cell.terrain === "forest") {
      const density = unitHash(map.seed, cell.x, cell.y, TREE_SALT);
      if (density < TREE_DENSITY) {
        const offsetX = (unitHash(map.seed, cell.x, cell.y, TREE_SALT + 1) - 0.5) * 0.42;
        const offsetZ = (unitHash(map.seed, cell.x, cell.y, TREE_SALT + 2) - 0.5) * 0.42;
        placements.push({
          kind: "tree",
          cellX: cell.x,
          cellY: cell.y,
          x: cell.x + offsetX,
          y: baseY,
          z: cell.y + offsetZ,
          scale: 0.82 + unitHash(map.seed, cell.x, cell.y, TREE_SALT + 3) * 0.5,
          rotation: unitHash(map.seed, cell.x, cell.y, TREE_SALT + 4) * Math.PI * 2
        });
      }

      // Low undergrowth adds variety below the canopy without filling open plots.
      if (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT) < SHRUB_DENSITY) {
        const offsetX = (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 1) - 0.5) * 0.5;
        const offsetZ = (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 2) - 0.5) * 0.5;
        placements.push({
          kind: "shrub",
          cellX: cell.x,
          cellY: cell.y,
          x: cell.x + offsetX,
          y: baseY,
          z: cell.y + offsetZ,
          scale: 0.72 + unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 3) * 0.58,
          rotation: unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 4) * Math.PI * 2
        });
      }
    } else if (cell.terrain === "grass") {
      if (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT) < SHRUB_DENSITY) {
        const offsetX = (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 1) - 0.5) * 0.5;
        const offsetZ = (unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 2) - 0.5) * 0.5;
        placements.push({
          kind: "shrub",
          cellX: cell.x,
          cellY: cell.y,
          x: cell.x + offsetX,
          y: baseY,
          z: cell.y + offsetZ,
          scale: 0.72 + unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 3) * 0.58,
          rotation: unitHash(map.seed, cell.x, cell.y, SHRUB_SALT + 4) * Math.PI * 2
        });
      }
    } else if (cell.terrain === "rock") {
      if (unitHash(map.seed, cell.x, cell.y, ROCK_SALT) < ROCK_DENSITY) {
        const offsetX = (unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 1) - 0.5) * 0.28;
        const offsetZ = (unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 2) - 0.5) * 0.28;
        placements.push({
          kind: "rock",
          cellX: cell.x,
          cellY: cell.y,
          x: cell.x + offsetX,
          y: baseY,
          z: cell.y + offsetZ,
          scale: 0.72 + unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 3) * 0.72,
          rotation: unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 4) * Math.PI * 2
        });
      }
    } else if (cell.terrain === "sand") {
      if (unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 11) < SAND_ROCK_DENSITY) {
        const offsetX = (unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 12) - 0.5) * 0.3;
        const offsetZ = (unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 13) - 0.5) * 0.3;
        placements.push({
          kind: "rock",
          cellX: cell.x,
          cellY: cell.y,
          x: cell.x + offsetX,
          y: baseY,
          z: cell.y + offsetZ,
          scale: 0.48 + unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 14) * 0.46,
          rotation: unitHash(map.seed, cell.x, cell.y, ROCK_SALT + 15) * Math.PI * 2
        });
      }
    }
  }

  return placements;
}

function placeInstances(
  mesh: THREE.InstancedMesh,
  placements: readonly NaturalPropPlacement[],
  buildTransform: (placement: NaturalPropPlacement) => THREE.Matrix4,
  tint: (placement: NaturalPropPlacement) => THREE.Color
): void {
  placements.forEach((placement, index) => {
    mesh.setMatrixAt(index, buildTransform(placement));
    mesh.setColorAt(index, tint(placement));
  });
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  mesh.receiveShadow = false;
}

function createTreeMeshes(
  group: THREE.Group,
  placements: readonly NaturalPropPlacement[]
): void {
  if (placements.length === 0) return;

  const trunkGeometry = new THREE.CylinderGeometry(0.075, 0.11, 0.78, 6, 1);
  const lowerCanopyGeometry = new THREE.ConeGeometry(0.58, 1.35, 7, 1);
  const upperCanopyGeometry = new THREE.ConeGeometry(0.43, 1.1, 7, 1);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: "#76533a", roughness: 1 });
  const canopyMaterial = new THREE.MeshStandardMaterial({ color: "#47734a", roughness: 1 });
  const upperMaterial = new THREE.MeshStandardMaterial({ color: "#5b8754", roughness: 1 });

  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, placements.length);
  const lowerCanopies = new THREE.InstancedMesh(lowerCanopyGeometry, canopyMaterial, placements.length);
  const upperCanopies = new THREE.InstancedMesh(upperCanopyGeometry, upperMaterial, placements.length);

  placeInstances(trunks, placements, p => {
    const matrix = new THREE.Matrix4();
    matrix.compose(
      new THREE.Vector3(p.x, p.y + p.scale * 0.39, p.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotation),
      new THREE.Vector3(p.scale, p.scale, p.scale)
    );
    return matrix;
  }, p => new THREE.Color("#76533a").multiplyScalar(0.88 + unitHash(p.cellX, p.cellY, 0, TREE_SALT + 5) * 0.22));

  placeInstances(lowerCanopies, placements, p => {
    const matrix = new THREE.Matrix4();
    matrix.compose(
      new THREE.Vector3(p.x, p.y + p.scale * 1.08, p.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotation),
      new THREE.Vector3(p.scale, p.scale, p.scale)
    );
    return matrix;
  }, p => new THREE.Color("#47734a").multiplyScalar(0.84 + unitHash(p.cellX, p.cellY, 0, TREE_SALT + 6) * 0.28));

  placeInstances(upperCanopies, placements, p => {
    const matrix = new THREE.Matrix4();
    matrix.compose(
      new THREE.Vector3(p.x, p.y + p.scale * 1.66, p.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotation),
      new THREE.Vector3(p.scale, p.scale, p.scale)
    );
    return matrix;
  }, p => new THREE.Color("#5b8754").multiplyScalar(0.84 + unitHash(p.cellX, p.cellY, 0, TREE_SALT + 7) * 0.28));

  trunks.name = "forest-tree-trunks";
  lowerCanopies.name = "forest-tree-lower-canopies";
  upperCanopies.name = "forest-tree-upper-canopies";
  group.add(trunks, lowerCanopies, upperCanopies);
}

function createShrubMesh(
  group: THREE.Group,
  placements: readonly NaturalPropPlacement[]
): void {
  if (placements.length === 0) return;
  const geometry = new THREE.DodecahedronGeometry(0.26, 1);
  const material = new THREE.MeshStandardMaterial({ color: "#6f9257", roughness: 1 });
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  mesh.name = "natural-shrubs";
  placeInstances(mesh, placements, p => {
    const matrix = new THREE.Matrix4();
    matrix.compose(
      new THREE.Vector3(p.x, p.y + p.scale * 0.18, p.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotation),
      new THREE.Vector3(p.scale * 1.2, p.scale * 0.72, p.scale)
    );
    return matrix;
  }, p => new THREE.Color("#6f9257").multiplyScalar(
    0.82 + unitHash(p.cellX, p.cellY, 0, SHRUB_SALT + 5) * 0.32
  ));
  group.add(mesh);
}

function createRockMesh(
  group: THREE.Group,
  placements: readonly NaturalPropPlacement[]
): void {
  if (placements.length === 0) return;
  const geometry = new THREE.IcosahedronGeometry(0.34, 0);
  const material = new THREE.MeshStandardMaterial({
    color: "#8a8b86",
    roughness: 0.98,
    metalness: 0
  });
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  mesh.name = "rock-formations";
  placeInstances(mesh, placements, p => {
    const matrix = new THREE.Matrix4();
    matrix.compose(
      new THREE.Vector3(p.x, p.y + p.scale * 0.22, p.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(
        unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 5) * 0.55,
        p.rotation,
        unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 6) * 0.55
      )),
      new THREE.Vector3(
        p.scale * (0.82 + unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 7) * 0.5),
        p.scale * (0.58 + unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 8) * 0.42),
        p.scale * (0.78 + unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 9) * 0.5)
      )
    );
    return matrix;
  }, p => new THREE.Color("#8a8b86").multiplyScalar(
    0.8 + unitHash(p.cellX, p.cellY, 0, ROCK_SALT + 10) * 0.28
  ));
  group.add(mesh);
}

/** Builds deterministic render-only tree, shrub and rock instances from map biomes. */
export function createWorldProps(map: WorldMap): WorldProps {
  validateWorldMap(map);
  const placements = createPlacements(map);
  const trees = placements.filter(p => p.kind === "tree");
  const shrubs = placements.filter(p => p.kind === "shrub");
  const rocks = placements.filter(p => p.kind === "rock");

  const group = new THREE.Group();
  group.name = "map-natural-props";
  createTreeMeshes(group, trees);
  createShrubMesh(group, shrubs);
  createRockMesh(group, rocks);

  return {
    group,
    placements,
    counts: Object.freeze({
      trees: trees.length,
      shrubs: shrubs.length,
      rocks: rocks.length
    })
  };
}
