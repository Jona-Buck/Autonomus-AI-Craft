import * as THREE from "three";
import { createTerrainMesh } from "./terrain";
import { createWaterMeshes, type WaterMeshes } from "./water";
import { createWorldProps, type WorldProps } from "./props";
import { createBuildingModels, type BuildingProjection } from "./buildings";
import { createResidentModels, type ResidentProjection } from "./residents";
import type { Building, Inhabitant } from "../world/model";
import type { WorldMap } from "../world/model";

export interface DioramaScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly worldRoot: THREE.Group;
  placeholderGround: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial> | null;
  readonly platform: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
}

const WORLD_SIZE = 48;
const WORLD_CENTER = (WORLD_SIZE - 1) / 2;

export function createDioramaScene(width = 1, height = 1): DioramaScene {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 1;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#192923");
  scene.fog = new THREE.Fog("#192923", 78, 155);

  const camera = new THREE.PerspectiveCamera(36, safeWidth / safeHeight, 0.1, 190);
  camera.position.set(65, 58, 74);
  camera.lookAt(WORLD_CENTER, 0, WORLD_CENTER);

  const hemisphere = new THREE.HemisphereLight("#e4edcf", "#26382f", 1.75);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight("#fff0d3", 2.45);
  keyLight.position.set(28, 62, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -48;
  keyLight.shadow.camera.right = 48;
  keyLight.shadow.camera.top = 48;
  keyLight.shadow.camera.bottom = -48;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 135;
  keyLight.shadow.normalBias = 0.035;
  keyLight.shadow.bias = -0.00008;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#b5d7d0", 0.62);
  fillLight.position.set(-34, 24, -18);
  scene.add(fillLight);

  const worldRoot = new THREE.Group();
  worldRoot.name = "world-render-projection";

  const platformMaterial = new THREE.MeshStandardMaterial({
    color: "#2b4538",
    roughness: 0.92,
    metalness: 0.02
  });
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(37, 39, 2.4, 96, 1, false),
    platformMaterial
  );
  platform.name = "temporary-world-platform";
  // Keep the full normalized elevation range above the platform surface.
  platform.position.set(WORLD_CENTER, -5.45, WORLD_CENTER);
  platform.castShadow = true;
  platform.receiveShadow = true;
  worldRoot.add(platform);

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: "#718b60",
    roughness: 1,
    metalness: 0
  });
  const placeholderGround = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 1, 1),
    groundMaterial
  );
  placeholderGround.name = "placeholder-ground-replaced-by-terrain";
  placeholderGround.rotation.x = -Math.PI / 2;
  placeholderGround.position.set(WORLD_CENTER, -0.22, WORLD_CENTER);
  placeholderGround.receiveShadow = true;
  worldRoot.add(placeholderGround);

  scene.add(worldRoot);
  return { scene, camera, worldRoot, placeholderGround, platform };
}

/** Replaces the temporary flat ground with a projection of the validated domain map. */
export function projectMapTerrain(view: DioramaScene, map: WorldMap): THREE.Mesh<
  THREE.BufferGeometry,
  THREE.MeshStandardMaterial
> {
  const terrain = createTerrainMesh(map);
  const previousTerrain = view.worldRoot.getObjectByName("map-derived-terrain");
  if (previousTerrain instanceof THREE.Mesh) {
    view.worldRoot.remove(previousTerrain);
    disposeObjectResources(previousTerrain);
  }

  if (view.placeholderGround !== null) {
    view.worldRoot.remove(view.placeholderGround);
    disposeObjectResources(view.placeholderGround);
    view.placeholderGround = null;
  }

  view.worldRoot.add(terrain);
  return terrain;
}

/** Replaces the water and littoral layers with a projection of the validated map. */
export function projectMapWater(view: DioramaScene, map: WorldMap): WaterMeshes {
  const projection = createWaterMeshes(map);

  for (const name of ["map-water-surface", "map-shoreline"]) {
    const previous = view.worldRoot.getObjectByName(name);
    if (previous instanceof THREE.Mesh) {
      view.worldRoot.remove(previous);
      disposeObjectResources(previous);
    }
  }

  if (projection.surface !== null) view.worldRoot.add(projection.surface);
  if (projection.shoreline !== null) view.worldRoot.add(projection.shoreline);
  return projection;
}

/** Adds deterministic natural props derived from the validated map biomes. */
export function projectMapProps(view: DioramaScene, map: WorldMap): WorldProps {
  const projection = createWorldProps(map);
  const previous = view.worldRoot.getObjectByName("map-natural-props");
  if (previous !== undefined) {
    view.worldRoot.remove(previous);
    disposeDioramaScene(previous);
  }
  view.worldRoot.add(projection.group);
  return projection;
}

/** Projects validated settlement building records into disposable render-only models. */
export function projectMapBuildings(
  view: DioramaScene,
  map: WorldMap,
  buildings: readonly Building[]
): BuildingProjection {
  const projection = createBuildingModels(map, buildings);
  const previous = view.worldRoot.getObjectByName("map-building-models");
  if (previous !== undefined) {
    view.worldRoot.remove(previous);
    disposeDioramaScene(previous);
  }
  view.worldRoot.add(projection.group);
  return projection;
}

/** Projects the current validated population into replaceable resident figures. */
export function projectMapInhabitants(
  view: DioramaScene,
  map: WorldMap,
  inhabitants: readonly Inhabitant[],
  ticksPerDay = 240,
  currentTick?: number
): ResidentProjection {
  const projection = createResidentModels(map, inhabitants, ticksPerDay, currentTick);
  const previous = view.worldRoot.getObjectByName("map-resident-models");
  if (previous !== undefined) {
    view.worldRoot.remove(previous);
    disposeDioramaScene(previous);
  }
  view.worldRoot.add(projection.group);
  return projection;
}

function disposeObjectResources(object: THREE.Object3D): void {
  const mesh = object as THREE.Mesh;
  if (mesh.geometry) mesh.geometry.dispose();
  if (mesh.material) {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) material.dispose();
  }
}

export function disposeDioramaScene(root: THREE.Object3D): void {
  root.traverse(disposeObjectResources);
}
