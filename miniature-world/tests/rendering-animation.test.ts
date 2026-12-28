import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createInitialWorld } from "../src/world/factory";
import { createResidentModels } from "../src/rendering/residents";
import {
  getResidentAnimationPose,
  hasActiveResidentAnimations,
  isResidentAnimationActive,
  updateResidentAnimations
} from "../src/rendering/animation";
import type { InhabitantActivity } from "../src/world/model";

describe("resident animation system", () => {
  it("keeps idle residents completely static and excludes them from the animation loop", () => {
    const idle = getResidentAnimationPose("idle", 12.5, 0.4);
    expect(idle).toEqual({
      leftLegSwing: 0,
      rightLegSwing: 0,
      leftArmSwing: 0,
      rightArmSwing: 0,
      torsoBob: 0,
      bodySway: 0,
      markerScale: 1
    });
    expect(isResidentAnimationActive("idle")).toBe(false);
    expect(isResidentAnimationActive("walking")).toBe(true);
    expect(isResidentAnimationActive("working")).toBe(true);
    expect(isResidentAnimationActive("building")).toBe(true);
    expect(isResidentAnimationActive("resting")).toBe(true);
    expect(isResidentAnimationActive("socializing")).toBe(true);

    const world = createInitialWorld(1847, 240);
    const residents = createResidentModels(
      world.map!,
      world.inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );
    expect(hasActiveResidentAnimations(residents.group)).toBe(false);
    dispose(residents.group);
  });

  it("alternates walking limbs and repeats its pose at the same time and phase", () => {
    const first = getResidentAnimationPose("walking", Math.PI / 16, 0.2);
    const repeated = getResidentAnimationPose("walking", Math.PI / 16, 0.2);
    const opposite = getResidentAnimationPose("walking", (3 * Math.PI) / 16, 0.2);

    expect(first).toEqual(repeated);
    expect(first.leftLegSwing).toBeGreaterThan(0);
    expect(first.rightLegSwing).toBeLessThan(0);
    expect(first.leftArmSwing).toBeLessThan(0);
    expect(first.rightArmSwing).toBeGreaterThan(0);
    expect(opposite.leftLegSwing).toBeLessThan(0);
    expect(opposite.rightLegSwing).toBeGreaterThan(0);
    expect(first.torsoBob).toBeGreaterThanOrEqual(0);
  });

  it("gives work and building activities distinct arm/tool rhythms", () => {
    const working = getResidentAnimationPose("working", 0.35, 0);
    const building = getResidentAnimationPose("building", 0.25, 0);
    expect(working.rightArmSwing).not.toBe(0);
    expect(building.rightArmSwing).not.toBe(0);
    expect(Math.abs(building.rightArmSwing)).toBeGreaterThan(
      Math.abs(working.rightArmSwing)
    );
    expect(building.markerScale).toBeGreaterThanOrEqual(1);
    expect(working.markerScale).toBeGreaterThanOrEqual(1);
  });

  it("adds gentle breathing for rest and a paired gesture for socializing", () => {
    const resting = getResidentAnimationPose("resting", 0.7, 0.2);
    const social = getResidentAnimationPose("socializing", 0.55, 0.2);
    expect(resting.torsoBob).not.toBe(0);
    expect(resting.bodySway).not.toBe(0);
    expect(social.leftArmSwing).not.toBe(social.rightArmSwing);
    expect(social.markerScale).toBeGreaterThan(1);
  });

  it("updates only render transforms, resets idle poses and preserves simulation data", () => {
    const world = createInitialWorld(1847, 240);
    const before = canonicalStringify(world.inhabitants);
    const projection = createResidentModels(
      world.map!,
      world.inhabitants,
      world.clock.ticksPerDay,
      world.clock.currentTick
    );
    const first = projection.group.children[0];
    first.userData.activity = "walking" satisfies InhabitantActivity;
    expect(hasActiveResidentAnimations(projection.group)).toBe(true);
    expect(updateResidentAnimations(projection.group, 0.2)).toBe(true);

    const leftLeg = first.getObjectByName("resident-leg-left") as THREE.Mesh;
    const rightLeg = first.getObjectByName("resident-leg-right") as THREE.Mesh;
    const torso = first.getObjectByName("resident-torso") as THREE.Mesh;
    expect(leftLeg.rotation.z).not.toBe(0);
    expect(rightLeg.rotation.z).not.toBe(0);
    expect(torso.position.y).not.toBe(0.315);

    first.userData.activity = "idle";
    expect(updateResidentAnimations(projection.group, 0.4)).toBe(false);
    expect(leftLeg.rotation.z).toBe(0);
    expect(rightLeg.rotation.z).toBe(0);
    expect(torso.position.y).toBe(0.315);
    expect(canonicalStringify(world.inhabitants)).toBe(before);
    dispose(projection.group);
  });

  it("rejects non-finite frame times rather than spreading NaN into transforms", () => {
    expect(() => getResidentAnimationPose("walking", Number.NaN)).toThrow(RangeError);
    expect(() => updateResidentAnimations(new THREE.Group(), Number.POSITIVE_INFINITY))
      .toThrow(RangeError);
  });
});

function dispose(root: THREE.Object3D): void {
  root.traverse(object => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach(material => material.dispose());
    }
  });
}
