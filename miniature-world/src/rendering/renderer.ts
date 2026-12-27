import * as THREE from "three";
import { projectMapTerrain, projectMapWater, projectMapProps, projectMapBuildings, projectMapInhabitants, createDioramaScene, disposeDioramaScene } from "./scene";
import { hasActiveResidentAnimations, updateResidentAnimations } from "./animation";
import type { Building, Inhabitant, WorldMap } from "../world/model";

const MAX_DEVICE_PIXEL_RATIO = 2;

export function limitDevicePixelRatio(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  return Math.min(MAX_DEVICE_PIXEL_RATIO, Math.max(1, value));
}

export function updateCameraViewport(
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  return true;
}

export class DioramaRenderer {
  readonly view: ReturnType<typeof createDioramaScene>;
  readonly renderer: THREE.WebGLRenderer;

  private readonly container: HTMLElement;
  private resizeObserver: ResizeObserver | null = null;
  private listeningToWindow = false;
  private disposed = false;
  private currentMap: WorldMap | null = null;
  private currentTicksPerDay = 240;
  private currentTick = 0;
  private started = false;
  private animationFrame: number | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    const bounds = container.getBoundingClientRect();
    this.view = createDioramaScene(bounds.width, bounds.height);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor("#192923", 1);
    this.renderer.domElement.setAttribute("aria-label", "Gerenderte 3D-Miniaturwelt");
    this.renderer.domElement.setAttribute("role", "img");
    this.renderer.domElement.className = "world-canvas__surface";
    this.container.replaceChildren(this.renderer.domElement);

    this.resize();
    this.observeContainer();
  }

  setTerrain(
    map: WorldMap,
    buildings: readonly Building[] = [],
    inhabitants: readonly Inhabitant[] = [],
    ticksPerDay = 240,
    currentTick = 0
  ): void {
    if (this.disposed) return;
    this.currentMap = map;
    this.currentTicksPerDay = ticksPerDay;
    this.currentTick = currentTick;
    projectMapTerrain(this.view, map);
    projectMapWater(this.view, map);
    projectMapProps(this.view, map);
    projectMapBuildings(this.view, map, buildings);
    projectMapInhabitants(this.view, map, inhabitants, ticksPerDay, currentTick);
    this.renderFrame();
    this.syncAnimationLoop();
  }

  /** Reprojects live inhabitants after a simulation tick without rebuilding terrain. */
  setInhabitants(inhabitants: readonly Inhabitant[], currentTick = this.currentTick): void {
    if (this.disposed || this.currentMap === null) return;
    this.currentTick = currentTick;
    projectMapInhabitants(
      this.view,
      this.currentMap,
      inhabitants,
      this.currentTicksPerDay,
      currentTick
    );
    this.renderFrame();
    this.syncAnimationLoop();
  }

  start(): void {
    if (this.disposed) return;
    this.started = true;
    this.renderFrame();
    this.syncAnimationLoop();
  }

  resize(): void {
    if (this.disposed) return;
    const bounds = this.container.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;

    const pixelRatio = typeof window === "undefined"
      ? 1
      : limitDevicePixelRatio(window.devicePixelRatio || 1);

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(Math.round(bounds.width), Math.round(bounds.height), false);
    updateCameraViewport(this.view.camera, bounds.width, bounds.height);
    this.renderFrame();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.started = false;
    this.cancelAnimationLoop();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.listeningToWindow && typeof window !== "undefined") {
      window.removeEventListener("resize", this.handleWindowResize);
      this.listeningToWindow = false;
    }

    disposeDioramaScene(this.view.scene);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private readonly handleAnimationFrame = (timestampMs: number): void => {
    this.animationFrame = null;
    if (this.disposed || !this.started) return;

    const residents = this.view.worldRoot.getObjectByName("map-resident-models");
    const active = residents !== undefined &&
      updateResidentAnimations(residents, timestampMs / 1000);

    this.renderFrame();
    if (active && typeof requestAnimationFrame !== "undefined") {
      this.animationFrame = requestAnimationFrame(this.handleAnimationFrame);
    }
  };

  private syncAnimationLoop(): void {
    const residents = this.view.worldRoot.getObjectByName("map-resident-models");
    const shouldAnimate =
      this.started &&
      !this.disposed &&
      residents !== undefined &&
      hasActiveResidentAnimations(residents) &&
      typeof requestAnimationFrame !== "undefined";

    if (!shouldAnimate) {
      this.cancelAnimationLoop();
      return;
    }
    if (this.animationFrame === null) {
      this.animationFrame = requestAnimationFrame(this.handleAnimationFrame);
    }
  }

  private cancelAnimationLoop(): void {
    if (this.animationFrame === null) return;
    if (typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.animationFrame);
    }
    this.animationFrame = null;
  }

  private readonly handleWindowResize = (): void => this.resize();

  private readonly renderFrame = (): void => {
    if (this.disposed) return;
    this.renderer.render(this.view.scene, this.view.camera);
  };

  private observeContainer(): void {
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
      return;
    }

    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.handleWindowResize);
      this.listeningToWindow = true;
    }
  }
}
