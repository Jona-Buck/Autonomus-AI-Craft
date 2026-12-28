import * as THREE from "three";
import { validateInhabitants } from "../world/inhabitants";
import type { Inhabitant, WorldMap, InhabitantActivity } from "../world/model";
import {
  sampleSharedVertexElevation,
  terrainElevationToHeight
} from "./terrain";

export interface ResidentModelRecord {
  readonly id: string;
  readonly name: string;
  readonly activity: InhabitantActivity;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ResidentProjection {
  readonly group: THREE.Group;
  readonly residents: readonly ResidentModelRecord[];
}

const COAT_PALETTE = [
  "#6e8b79",
  "#a87855",
  "#657d99",
  "#9a8758",
  "#816c8e",
  "#527f83"
] as const;

const SKIN_PALETTE = [
  "#d9ad8b",
  "#c58e6b",
  "#e0bd9b",
  "#a97052"
] as const;

const HAIR_PALETTE = [
  "#48392f",
  "#786047",
  "#a58b60",
  "#514c45"
] as const;

export const RESIDENT_ACTIVITY_COLORS: Readonly<Record<InhabitantActivity, string>> = Object.freeze({
  idle: "#a7bd9b",
  walking: "#8ebbd0",
  working: "#d4a36a",
  resting: "#9e9cbd",
  socializing: "#c58fa9",
  building: "#d7b96a"
});

function hashText(value: string, salt: number): number {
  let hash = (0x811c9dc5 ^ salt) >>> 0;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return hash >>> 0;
}

function paletteColor<T extends readonly string[]>(
  palette: T,
  id: string,
  salt: number
): T[number] {
  return palette[hashText(id, salt) % palette.length];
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

function facingAngle(inhabitant: Inhabitant): number {
  const target = inhabitant.targetPosition;
  if (target === null) return (hashText(inhabitant.id, 0x2394) % 4) * Math.PI / 2;
  const dx = target.x - inhabitant.position.x;
  const dz = target.y - inhabitant.position.y;
  if (dx === 0 && dz === 0) return 0;
  return Math.atan2(dx, dz);
}

function makeMaterial(color: string, roughness = 0.9): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

function addResidentMesh(
  group: THREE.Group,
  name: string,
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.inhabitantId = group.userData.inhabitantId;
  mesh.userData.inhabitantName = group.userData.inhabitantName;
  mesh.userData.animationBaseY = y;
  group.add(mesh);
  return mesh;
}

function createResidentModel(
  map: WorldMap,
  inhabitant: Inhabitant
): THREE.Group {
  const group = new THREE.Group();
  group.name = "resident-model-" + inhabitant.id;
  group.position.set(
    inhabitant.position.x,
    centerHeight(map, inhabitant.position.x, inhabitant.position.y) + 0.025,
    inhabitant.position.y
  );
  group.rotation.y = facingAngle(inhabitant);
  group.userData.inhabitantId = inhabitant.id;
  group.userData.inhabitantName = inhabitant.name;
  group.userData.activity = inhabitant.activity;
  group.userData.activeActionKind = inhabitant.activeAction?.kind ?? null;
  group.userData.goal = inhabitant.goal;
  group.userData.homeBuildingId = inhabitant.homeBuildingId;
  group.userData.animationPhase = (hashText(inhabitant.id, 0x7f4a) % 6283) / 1000;

  const coat = paletteColor(COAT_PALETTE, inhabitant.id, 0x1441);
  const skin = paletteColor(SKIN_PALETTE, inhabitant.id, 0x2813);
  const hair = paletteColor(HAIR_PALETTE, inhabitant.id, 0x3a15);

  // Compact low-poly humanoid: legs, torso, arms, neck, head and simple hair.
  for (const [index, x] of [-0.052, 0.052].entries()) {
    const leg = addResidentMesh(
      group,
      index === 0 ? "resident-leg-left" : "resident-leg-right",
      new THREE.CylinderGeometry(0.032, 0.04, 0.19, 6),
      makeMaterial("#554d45"),
      x,
      0.105,
      0
    );
    leg.userData.animationSide = index === 0 ? -1 : 1;
    leg.userData.animationBaseRotationZ = leg.rotation.z;
  }

  addResidentMesh(
    group,
    "resident-torso",
    new THREE.CylinderGeometry(0.085, 0.12, 0.27, 7),
    makeMaterial(coat),
    0,
    0.315,
    0
  );

  for (const side of [-1, 1]) {
    const arm = addResidentMesh(
      group,
      side < 0 ? "resident-arm-left" : "resident-arm-right",
      new THREE.CylinderGeometry(0.026, 0.035, 0.21, 6),
      makeMaterial(coat),
      side * 0.135,
      0.32,
      0
    );
    arm.rotation.z = side * -0.32;
    arm.userData.animationSide = side;
    arm.userData.animationBaseRotationZ = arm.rotation.z;
  }

  addResidentMesh(
    group,
    "resident-neck",
    new THREE.CylinderGeometry(0.035, 0.04, 0.07, 6),
    makeMaterial(skin),
    0,
    0.48,
    0
  );

  addResidentMesh(
    group,
    "resident-head",
    new THREE.SphereGeometry(0.095, 8, 6),
    makeMaterial(skin),
    0,
    0.58,
    0.005
  );

  addResidentMesh(
    group,
    "resident-hair",
    new THREE.SphereGeometry(0.097, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    makeMaterial(hair),
    0,
    0.59,
    0
  );

  const eyeMaterial = makeMaterial("#38332f", 0.65);
  for (const x of [-0.031, 0.031]) {
    addResidentMesh(
      group,
      "resident-eye",
      new THREE.SphereGeometry(0.009, 5, 4),
      eyeMaterial,
      x,
      0.585,
      0.094
    );
  }

  addResidentMesh(
    group,
    "resident-activity-marker",
    new THREE.SphereGeometry(0.036, 7, 5),
    makeMaterial(RESIDENT_ACTIVITY_COLORS[inhabitant.activity], 0.55),
    0,
    0.78,
    0
  );

  group.userData.coatColor = coat;
  group.userData.activityColor = RESIDENT_ACTIVITY_COLORS[inhabitant.activity];
  return group;
}

/** Creates one stable render-only figure for each validated inhabitant. */
export function createResidentModels(
  map: WorldMap,
  inhabitants: readonly Inhabitant[],
  ticksPerDay = 240,
  currentTick?: number
): ResidentProjection {
  validateInhabitants(inhabitants, map, ticksPerDay, currentTick);

  const ids = new Set<string>();
  const group = new THREE.Group();
  group.name = "map-resident-models";
  const records: ResidentModelRecord[] = [];

  for (const inhabitant of inhabitants) {
    if (ids.has(inhabitant.id)) throw new RangeError("Inhabitant IDs must be unique");
    ids.add(inhabitant.id);
    const model = createResidentModel(map, inhabitant);
    group.add(model);
    records.push(Object.freeze({
      id: inhabitant.id,
      name: inhabitant.name,
      activity: inhabitant.activity,
      x: model.position.x,
      y: model.position.y,
      z: model.position.z
    }));
  }

  return { group, residents: Object.freeze(records) };
}
