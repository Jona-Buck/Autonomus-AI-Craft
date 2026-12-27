import * as THREE from "three";
import { validateWorldMap } from "../world/validation";
import { validateBuilding, MIN_BUILDING_CHEBYSHEV_DISTANCE } from "../world/settlement/validation";
import type { Building, BuildingType, WorldMap } from "../world/model";
import { sampleSharedVertexElevation, terrainElevationToHeight } from "./terrain";

export interface BuildingModelRecord {
  readonly id: string;
  readonly type: BuildingType;
  readonly status: Building["status"];
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface BuildingProjection {
  readonly group: THREE.Group;
  readonly models: readonly BuildingModelRecord[];
}

function centerHeight(map: WorldMap, x: number, y: number): number {
  const values = [
    sampleSharedVertexElevation(map, x, y),
    sampleSharedVertexElevation(map, x + 1, y),
    sampleSharedVertexElevation(map, x, y + 1),
    sampleSharedVertexElevation(map, x + 1, y + 1)
  ];
  return terrainElevationToHeight(values.reduce((sum, value) => sum + value, 0) / 4);
}

function quarterTurn(id: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) % 4) * (Math.PI / 2);
}

function makeMaterial(
  color: string,
  options: Partial<THREE.MeshStandardMaterialParameters> = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.94,
    metalness: 0,
    ...options
  });
}

function addMesh(
  group: THREE.Group,
  name: string,
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.userData.buildingId = group.userData.buildingId;
  mesh.userData.buildingType = group.userData.buildingType;
  mesh.userData.buildingStatus = group.userData.buildingStatus;
  group.add(mesh);
  return mesh;
}

function addBox(
  group: THREE.Group,
  name: string,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  color: string,
  castShadow = true
): THREE.Mesh {
  return addMesh(
    group,
    name,
    new THREE.BoxGeometry(width, height, depth),
    makeMaterial(color),
    x,
    y,
    z,
    castShadow
  );
}

function addFoundation(group: THREE.Group, width: number, depth: number): void {
  addBox(group, "stone-foundation", width, 0.1, depth, 0, 0.05, 0, "#777a70");
}

function addRoof(
  group: THREE.Group,
  name: string,
  width: number,
  depth: number,
  y: number,
  color: string
): void {
  const angle = Math.atan2(0.38, width / 2);
  const halfWidth = width / 2;
  for (const side of [-1, 1]) {
    const roof = addBox(
      group,
      name + (side < 0 ? "-left" : "-right"),
      width * 0.58,
      0.09,
      depth,
      side * halfWidth * 0.25,
      y + 0.17,
      0,
      color
    );
    roof.rotation.z = side * angle;
  }
}

function addScaffold(group: THREE.Group, width: number, depth: number, height: number): void {
  const scaffold = new THREE.Group();
  scaffold.name = "construction-scaffold";
  const x = width / 2 - 0.05;
  const z = depth / 2 - 0.05;
  const wood = makeMaterial("#956d45");
  for (const [px, pz] of [[-x, -z], [-x, z], [x, -z], [x, z]] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, height, 0.045), wood);
    post.position.set(px, 0.1 + height / 2, pz);
    post.castShadow = true;
    post.userData.buildingId = group.userData.buildingId;
    scaffold.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.045), wood);
  beam.position.set(0, 0.1 + height, -z);
  beam.castShadow = true;
  beam.userData.buildingId = group.userData.buildingId;
  scaffold.add(beam);
  group.add(scaffold);
}

function addPlannedFootprint(group: THREE.Group, width: number, depth: number): void {
  const geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, 0.025, depth));
  const outline = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: "#e1e4d1",
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    })
  );
  outline.name = "planned-footprint";
  outline.position.y = 0.05;
  outline.userData.buildingId = group.userData.buildingId;
  group.add(outline);
}

function addShelter(group: THREE.Group, progress: number, completed: boolean): void {
  const width = 0.76;
  const depth = 0.72;
  const wallHeight = 0.52 * progress;
  addFoundation(group, 0.88, 0.84);
  addBox(group, "shelter-walls", width, wallHeight, depth,
    0, 0.1 + wallHeight / 2, 0, "#b99b6e");
  addBox(group, "shelter-door", 0.17, wallHeight * 0.72, 0.035,
    0, 0.1 + wallHeight * 0.36, depth / 2 + 0.02, "#5d4431");
  addBox(group, "shelter-window-left", 0.12, 0.13, 0.025,
    -0.22, 0.1 + wallHeight * 0.62, depth / 2 + 0.02, "#5d8584", false);
  addBox(group, "shelter-window-right", 0.12, 0.13, 0.025,
    0.22, 0.1 + wallHeight * 0.62, depth / 2 + 0.02, "#5d8584", false);
  if (completed) addRoof(group, "shelter-roof", 0.96, 0.91, 0.62, "#5b5147");
}

function addStorage(group: THREE.Group, progress: number, completed: boolean): void {
  addFoundation(group, 0.82, 0.74);
  const bodyHeight = 0.48 * progress;
  addBox(group, "storage-crate", 0.68, bodyHeight, 0.59,
    0, 0.1 + bodyHeight / 2, 0, "#936b45");
  addBox(group, "storage-front-plank", 0.58, 0.06, 0.035,
    0, 0.1 + bodyHeight * 0.58, 0.31, "#66482f");
  if (completed) {
    addBox(group, "storage-lid", 0.74, 0.1, 0.64, 0, 0.64, 0, "#755137");
    for (const x of [-0.2, 0.2]) {
      addBox(group, "storage-metal-band", 0.035, 0.5, 0.62, x, 0.38, 0, "#8b8b7e");
    }
  }
}

function addGatheringHall(group: THREE.Group, progress: number, completed: boolean): void {
  addFoundation(group, 0.98, 0.94);
  const wallHeight = 0.58 * progress;
  addBox(group, "gathering-hall-walls", 0.88, wallHeight, 0.82,
    0, 0.1 + wallHeight / 2, 0, "#b9a17c");
  addBox(group, "gathering-hall-entry", 0.2, wallHeight * 0.82, 0.035,
    0, 0.1 + wallHeight * 0.41, 0.43, "#594633");
  if (completed) {
    addRoof(group, "gathering-hall-roof", 1.02, 0.98, 0.68, "#45564b");
    for (const x of [-0.36, 0.36]) {
      addBox(group, "gathering-hall-porch-post", 0.055, 0.6, 0.055,
        x, 0.4, 0.43, "#73533b");
    }
  }
}

function addWell(group: THREE.Group, progress: number, completed: boolean): void {
  const ringHeight = 0.38 * progress;
  addMesh(
    group,
    "well-stone-ring",
    new THREE.CylinderGeometry(0.34, 0.39, ringHeight, 12, 1),
    makeMaterial("#888981"),
    0,
    0.1 + ringHeight / 2,
    0
  );
  if (!completed) return;
  const rim = addMesh(
    group,
    "well-rim",
    new THREE.TorusGeometry(0.34, 0.055, 6, 12),
    makeMaterial("#aaa99d"),
    0,
    0.49,
    0
  );
  rim.rotation.x = Math.PI / 2;
  const water = addMesh(
    group,
    "well-water",
    new THREE.CircleGeometry(0.24, 16),
    makeMaterial("#4b858b", { roughness: 0.25, metalness: 0.05 }),
    0,
    0.48,
    0,
    false
  );
  water.rotation.x = -Math.PI / 2;
  for (const x of [-0.27, 0.27]) {
    addMesh(
      group,
      "well-support",
      new THREE.CylinderGeometry(0.035, 0.045, 0.78, 6),
      makeMaterial("#755136"),
      x,
      0.68,
      0
    );
  }
  addBox(group, "well-crossbeam", 0.68, 0.055, 0.055, 0, 1.07, 0, "#694a32");
  addMesh(
    group,
    "well-bucket",
    new THREE.CylinderGeometry(0.07, 0.055, 0.12, 8),
    makeMaterial("#896644"),
    0,
    0.76,
    0
  );
}

function addFirepit(group: THREE.Group, progress: number, completed: boolean): void {
  const stoneScale = 0.09 * progress;
  for (let index = 0; index < 8; index += 1) {
    const angle = index / 8 * Math.PI * 2;
    addMesh(
      group,
      "firepit-stone",
      new THREE.IcosahedronGeometry(stoneScale, 0),
      makeMaterial(index % 2 === 0 ? "#89887f" : "#74766f"),
      Math.cos(angle) * 0.29,
      0.09 + stoneScale * 0.55,
      Math.sin(angle) * 0.29
    );
  }
  if (completed) {
    addMesh(
      group,
      "firepit-embers",
      new THREE.CylinderGeometry(0.18, 0.21, 0.07, 10),
      makeMaterial("#9b492d", {
        emissive: "#c75b25",
        emissiveIntensity: 0.45
      }),
      0,
      0.11,
      0
    );
  }
}

function addBuildingModel(group: THREE.Group, building: Building): void {
  if (building.status === "planned") {
    const footprint = building.type === "gathering-hall" ? 0.98 : 0.86;
    addPlannedFootprint(group, footprint, footprint);
    return;
  }

  const progress = building.status === "completed"
    ? 1
    : 0.22 + 0.78 * (building.constructionProgress / 100);

  switch (building.type) {
    case "shelter":
      addShelter(group, progress, building.status === "completed");
      break;
    case "storage":
      addStorage(group, progress, building.status === "completed");
      break;
    case "gathering-hall":
      addGatheringHall(group, progress, building.status === "completed");
      break;
    case "well":
      addWell(group, progress, building.status === "completed");
      break;
    case "firepit":
      addFirepit(group, progress, building.status === "completed");
      break;
  }

  if (building.status === "under-construction") {
    addScaffold(group, 0.86, 0.84, 0.54 * progress);
  }
}

function createBuildingModel(map: WorldMap, building: Building): THREE.Group {
  const group = new THREE.Group();
  group.name = "building-model-" + building.id;
  group.position.set(
    building.position.x,
    centerHeight(map, building.position.x, building.position.y),
    building.position.y
  );
  group.rotation.y = quarterTurn(building.id);
  group.userData.buildingId = building.id;
  group.userData.buildingType = building.type;
  group.userData.buildingStatus = building.status;
  group.userData.constructionProgress = building.constructionProgress;
  addBuildingModel(group, building);
  return group;
}

/** Creates independent low-poly render models from validated domain buildings. */
export function createBuildingModels(
  map: WorldMap,
  buildings: readonly Building[]
): BuildingProjection {
  validateWorldMap(map);
  if (!Array.isArray(buildings)) throw new TypeError("Buildings must be an array");

  const ids = new Set<string>();
  const sites: Array<{ x: number; y: number }> = [];
  const records: BuildingModelRecord[] = [];
  const group = new THREE.Group();
  group.name = "map-building-models";

  for (const building of buildings) {
    validateBuilding(building, map);
    if (ids.has(building.id)) throw new RangeError("Building IDs must be unique");
    ids.add(building.id);

    for (const site of sites) {
      const distance = Math.max(
        Math.abs(building.position.x - site.x),
        Math.abs(building.position.y - site.y)
      );
      if (distance < MIN_BUILDING_CHEBYSHEV_DISTANCE) {
        throw new RangeError("Building models require distinct, separated build sites");
      }
    }
    sites.push({ x: building.position.x, y: building.position.y });

    const model = createBuildingModel(map, building);
    group.add(model);
    records.push(Object.freeze({
      id: building.id,
      type: building.type,
      status: building.status,
      x: model.position.x,
      y: model.position.y,
      z: model.position.z
    }));
  }

  return { group, models: Object.freeze(records) };
}
