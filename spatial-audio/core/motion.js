import { clampPosition, validatePosition } from "./coordinates.js";

const PLANES = new Set(["xy", "xz", "yz"]);

export function validateMotion(motion) {
  if (!motion || typeof motion !== "object") throw new TypeError("motion must be an object");
  if (motion.type === "stationary") return { type: "stationary" };

  if (motion.type === "linear") {
    const from = validatePosition(motion.from, "motion.from");
    const to = validatePosition(motion.to, "motion.to");
    if (!Number.isFinite(motion.duration) || motion.duration <= 0 || motion.duration > 86400) {
      throw new RangeError("linear duration must be in (0, 86400] seconds");
    }
    return { type: "linear", from, to, duration: motion.duration, loop: Boolean(motion.loop) };
  }

  if (motion.type === "orbit") {
    const center = validatePosition(motion.center, "motion.center");
    if (!Number.isFinite(motion.radius) || motion.radius < 0 || motion.radius > 2) {
      throw new RangeError("orbit radius must be between 0 and 2");
    }
    if (!Number.isFinite(motion.duration) || motion.duration <= 0 || motion.duration > 86400) {
      throw new RangeError("orbit duration must be in (0, 86400] seconds");
    }
    const phase = motion.phase ?? 0;
    if (!Number.isFinite(phase)) throw new TypeError("orbit phase must be finite");
    const plane = motion.plane ?? "xz";
    if (!PLANES.has(plane)) throw new RangeError("orbit plane must be xy, xz, or yz");
    return {
      type: "orbit", center, radius: motion.radius, duration: motion.duration,
      phase, plane, clockwise: Boolean(motion.clockwise)
    };
  }

  throw new RangeError("unsupported motion type");
}

export function evaluateMotion(motionInput, basePosition, timeSeconds) {
  const motion = validateMotion(motionInput);
  const base = validatePosition(basePosition, "basePosition");
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0) throw new RangeError("timeSeconds must be non-negative and finite");
  if (motion.type === "stationary") return { ...base };

  if (motion.type === "linear") {
    const raw = timeSeconds / motion.duration;
    const progress = motion.loop ? raw - Math.floor(raw) : Math.min(1, raw);
    return clampPosition({
      x: motion.from.x + (motion.to.x - motion.from.x) * progress,
      y: motion.from.y + (motion.to.y - motion.from.y) * progress,
      z: motion.from.z + (motion.to.z - motion.from.z) * progress
    });
  }

  const direction = motion.clockwise ? -1 : 1;
  const rawAngle = motion.phase + direction * (timeSeconds / motion.duration) * Math.PI * 2;
  const angle = ((rawAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const u = Math.cos(angle) * motion.radius;
  const v = Math.sin(angle) * motion.radius;
  const point = { ...motion.center };
  if (motion.plane === "xy") { point.x += u; point.y += v; }
  if (motion.plane === "xz") { point.x += u; point.z += v; }
  if (motion.plane === "yz") { point.y += u; point.z += v; }
  return clampPosition(point);
}
