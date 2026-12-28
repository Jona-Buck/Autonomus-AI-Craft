import * as THREE from "three";
import type { InhabitantActivity } from "../world/model";

export interface ResidentAnimationPose {
  readonly leftLegSwing: number;
  readonly rightLegSwing: number;
  readonly leftArmSwing: number;
  readonly rightArmSwing: number;
  readonly torsoBob: number;
  readonly bodySway: number;
  readonly markerScale: number;
}

const STATIC_POSE: ResidentAnimationPose = Object.freeze({
  leftLegSwing: 0,
  rightLegSwing: 0,
  leftArmSwing: 0,
  rightArmSwing: 0,
  torsoBob: 0,
  bodySway: 0,
  markerScale: 1
});

/** True only for activities with visible motion; idle residents do not keep RAF alive. */
export function isResidentAnimationActive(activity: InhabitantActivity): boolean {
  return activity !== "idle";
}

/** Pure, time-based poses; these values never feed back into the simulation. */
export function getResidentAnimationPose(
  activity: InhabitantActivity,
  elapsedSeconds: number,
  phase = 0
): ResidentAnimationPose {
  if (!Number.isFinite(elapsedSeconds) || !Number.isFinite(phase)) {
    throw new RangeError("Animation time and phase must be finite");
  }
  if (activity === "idle") return STATIC_POSE;

  const time = Math.max(0, elapsedSeconds);
  switch (activity) {
    case "walking": {
      const step = Math.sin(time * 8 + phase);
      const bounce = Math.abs(Math.cos(time * 16 + phase)) * 0.024;
      return {
        leftLegSwing: step * 0.42,
        rightLegSwing: -step * 0.42,
        leftArmSwing: -step * 0.26,
        rightArmSwing: step * 0.26,
        torsoBob: bounce,
        bodySway: Math.sin(time * 4 + phase) * 0.014,
        markerScale: 1 + Math.abs(step) * 0.055
      };
    }
    case "working": {
      const stroke = Math.sin(time * 4.8 + phase);
      return {
        leftLegSwing: 0,
        rightLegSwing: 0,
        leftArmSwing: -0.12 + stroke * 0.11,
        rightArmSwing: -0.18 + Math.max(0, stroke) * 0.62,
        torsoBob: Math.max(0, stroke) * 0.014,
        bodySway: stroke * 0.018,
        markerScale: 1 + Math.max(0, stroke) * 0.12
      };
    }
    case "building": {
      const hammer = Math.sin(time * 6.2 + phase);
      return {
        leftLegSwing: 0,
        rightLegSwing: 0,
        leftArmSwing: -0.1 + hammer * 0.16,
        rightArmSwing: -0.28 + Math.max(0, hammer) * 0.82,
        torsoBob: Math.max(0, hammer) * 0.018,
        bodySway: hammer * 0.025,
        markerScale: 1 + Math.max(0, hammer) * 0.18
      };
    }
    case "resting": {
      const breath = Math.sin(time * 1.15 + phase);
      return {
        leftLegSwing: 0,
        rightLegSwing: 0,
        leftArmSwing: 0,
        rightArmSwing: 0,
        torsoBob: breath * 0.009,
        bodySway: breath * 0.012,
        markerScale: 1
      };
    }
    case "socializing": {
      const wave = Math.sin(time * 2.8 + phase);
      return {
        leftLegSwing: 0,
        rightLegSwing: 0,
        leftArmSwing: -0.28 + wave * 0.22,
        rightArmSwing: -0.28 - wave * 0.22,
        torsoBob: Math.abs(wave) * 0.006,
        bodySway: wave * 0.032,
        markerScale: 1 + Math.abs(wave) * 0.08
      };
    }
    default:
      return STATIC_POSE;
  }
}

function residentRoots(root: THREE.Object3D): THREE.Object3D[] {
  return root.children.filter(child =>
    typeof child.userData.inhabitantId === "string" &&
    typeof child.userData.activity === "string"
  );
}

export function hasActiveResidentAnimations(root: THREE.Object3D): boolean {
  return residentRoots(root).some(resident =>
    isResidentAnimationActive(resident.userData.activity as InhabitantActivity)
  );
}

function applyResidentPose(
  resident: THREE.Object3D,
  pose: ResidentAnimationPose
): void {
  for (const child of resident.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const baseY = child.userData.animationBaseY;
    if (typeof baseY === "number") {
      child.position.y = baseY + (
        child.name === "resident-torso" ||
        child.name === "resident-neck" ||
        child.name === "resident-head" ||
        child.name === "resident-hair" ||
        child.name === "resident-eye" ||
        child.name === "resident-activity-marker"
          ? pose.torsoBob
          : 0
      );
    }

    const side = child.userData.animationSide;
    const baseRotation = child.userData.animationBaseRotationZ;
    if (typeof side === "number" && typeof baseRotation === "number") {
      if (child.name.startsWith("resident-leg")) {
        child.rotation.z = baseRotation + (side < 0
          ? pose.leftLegSwing
          : pose.rightLegSwing);
      } else if (child.name.startsWith("resident-arm")) {
        child.rotation.z = baseRotation + (side < 0
          ? pose.leftArmSwing
          : pose.rightArmSwing);
      }
    }

    if (child.name === "resident-torso") {
      child.rotation.z = pose.bodySway;
    } else if (child.name === "resident-head") {
      child.rotation.z = -pose.bodySway * 0.55;
    } else if (child.name === "resident-activity-marker") {
      child.scale.setScalar(pose.markerScale);
    }
  }
}

/** Applies one pure animation frame to render objects and returns whether motion is active. */
export function updateResidentAnimations(
  root: THREE.Object3D,
  elapsedSeconds: number
): boolean {
  if (!Number.isFinite(elapsedSeconds)) {
    throw new RangeError("Animation time must be finite");
  }

  let active = false;
  for (const resident of residentRoots(root)) {
    const activity = resident.userData.activity as InhabitantActivity;
    const phase = typeof resident.userData.animationPhase === "number"
      ? resident.userData.animationPhase
      : 0;
    const pose = getResidentAnimationPose(activity, elapsedSeconds, phase);
    applyResidentPose(resident, pose);
    if (isResidentAnimationActive(activity)) active = true;
  }
  return active;
}
