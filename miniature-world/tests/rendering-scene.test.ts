import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createDioramaScene, disposeDioramaScene } from "../src/rendering/scene";
import { limitDevicePixelRatio, updateCameraViewport } from "../src/rendering/renderer";

describe("Three.js diorama rendering foundation", () => {
  it("creates a perspective scene with a stable world projection root and neutral stage", () => {
    const view = createDioramaScene(1280, 720);

    expect(view.scene).toBeInstanceOf(THREE.Scene);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.camera.aspect).toBeCloseTo(1280 / 720);
    expect(view.camera.fov).toBe(36);
    expect(view.worldRoot.name).toBe("world-render-projection");
    const placeholder = view.placeholderGround;
    expect(placeholder).not.toBeNull();
    if (placeholder === null) throw new Error("Initial scene must contain its temporary ground.");
    expect(view.worldRoot.children).toContain(placeholder);
    expect(view.worldRoot.children).toContain(view.platform);
    expect(placeholder.name).toContain("placeholder");
    expect(view.platform.castShadow).toBe(true);
    expect(placeholder.receiveShadow).toBe(true);

    const lights = view.scene.children.filter((child) =>
      child instanceof THREE.Light
    );
    expect(lights).toHaveLength(3);
    expect(lights.some((light) => light instanceof THREE.HemisphereLight)).toBe(true);
    expect(lights.some((light) =>
      light instanceof THREE.DirectionalLight && light.castShadow
    )).toBe(true);

    disposeDioramaScene(view.scene);
  });

  it("uses safe dimensions when the initial host has no measurable layout", () => {
    const view = createDioramaScene(0, Number.NaN);
    expect(view.camera.aspect).toBe(1);
    disposeDioramaScene(view.scene);
  });

  it("updates the camera only for finite, positive viewport dimensions", () => {
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    expect(updateCameraViewport(camera, 1600, 900)).toBe(true);
    expect(camera.aspect).toBeCloseTo(1600 / 900);

    const previousAspect = camera.aspect;
    expect(updateCameraViewport(camera, 0, 900)).toBe(false);
    expect(updateCameraViewport(camera, 900, Number.POSITIVE_INFINITY)).toBe(false);
    expect(camera.aspect).toBe(previousAspect);
  });

  it("caps high-density displays without rendering below native CSS resolution", () => {
    expect(limitDevicePixelRatio(0.75)).toBe(1);
    expect(limitDevicePixelRatio(1)).toBe(1);
    expect(limitDevicePixelRatio(1.5)).toBe(1.5);
    expect(limitDevicePixelRatio(3)).toBe(2);
    expect(limitDevicePixelRatio(Number.NaN)).toBe(1);
    expect(limitDevicePixelRatio(0)).toBe(1);
  });
});
