import { clampPosition, validatePosition } from "./coordinates.js";

const PLANES = new Set(["xy", "xz", "yz"]);
const MAX_DURATION = 86400;
const MAX_KEYFRAMES = 64;

function validateDuration(duration, label) {
  if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_DURATION) {
    throw new RangeError(`${label} must be in (0, 86400] seconds`);
  }
}

export function validateMotion(motion) {
  if (!motion || typeof motion !== "object") throw new TypeError("motion must be an object");
  if (motion.type === "stationary") return { type: "stationary" };

  if (motion.type === "linear") {
    const from = validatePosition(motion.from, "motion.from");
    const to = validatePosition(motion.to, "motion.to");
    validateDuration(motion.duration, "linear duration");
    return { type: "linear", from, to, duration: motion.duration, loop: Boolean(motion.loop) };
  }

  if (motion.type === "orbit") {
    const center = validatePosition(motion.center, "motion.center");
    if (!Number.isFinite(motion.radius) || motion.radius < 0 || motion.radius > 2) {
      throw new RangeError("orbit radius must be between 0 and 2");
    }
    validateDuration(motion.duration, "orbit duration");
    const phase = motion.phase ?? 0;
    if (!Number.isFinite(phase)) throw new TypeError("orbit phase must be finite");
    const plane = motion.plane ?? "xz";
    if (!PLANES.has(plane)) throw new RangeError("orbit plane must be xy, xz, or yz");
    return {
      type: "orbit", center, radius: motion.radius, duration: motion.duration,
      phase, plane, clockwise: Boolean(motion.clockwise)
    };
  }

  if (motion.type === "sequence") {
    validateDuration(motion.duration, "sequence duration");
    if (!Array.isArray(motion.keyframes) || motion.keyframes.length < 2 || motion.keyframes.length > MAX_KEYFRAMES) {
      throw new RangeError(`sequence must contain between 2 and ${MAX_KEYFRAMES} keyframes`);
    }
    const keyframes = motion.keyframes.map((frame, index) => {
      if (!frame || typeof frame !== "object" || !Number.isFinite(frame.time)) {
        throw new TypeError(`keyframes[${index}].time must be finite`);
      }
      return { time: frame.time, position: validatePosition(frame.position, `keyframes[${index}].position`) };
    });
    if (keyframes[0].time !== 0) throw new RangeError("sequence must start at time 0");
    for (let index = 1; index < keyframes.length; index += 1) {
      if (keyframes[index].time <= keyframes[index - 1].time) {
        throw new RangeError("sequence keyframe times must be strictly increasing");
      }
    }
    if (keyframes.at(-1).time !== motion.duration) {
      throw new RangeError("last keyframe time must equal sequence duration");
    }
    return { type: "sequence", duration: motion.duration, loop: Boolean(motion.loop), keyframes };
  }

  throw new RangeError("unsupported motion type");
}

function evaluateSequence(motion, timeSeconds) {
  const localTime = motion.loop
    ? timeSeconds % motion.duration
    : Math.min(timeSeconds, motion.duration);
  if (localTime <= 0) return { ...motion.keyframes[0].position };
  if (localTime >= motion.duration) return { ...motion.keyframes.at(-1).position };

  let nextIndex = motion.keyframes.findIndex((frame) => frame.time >= localTime);
  if (nextIndex < 1) nextIndex = 1;
  const from = motion.keyframes[nextIndex - 1];
  const to = motion.keyframes[nextIndex];
  const progress = (localTime - from.time) / (to.time - from.time);
  return clampPosition({
    x: from.position.x + (to.position.x - from.position.x) * progress,
    y: from.position.y + (to.position.y - from.position.y) * progress,
    z: from.position.z + (to.position.z - from.position.z) * progress
  });
}

export function evaluateMotion(motionInput, basePosition, timeSeconds) {
  const motion = validateMotion(motionInput);
  const base = validatePosition(basePosition, "basePosition");
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0) throw new RangeError("timeSeconds must be non-negative and finite");
  if (motion.type === "stationary") return { ...base };
  if (motion.type === "sequence") return evaluateSequence(motion, timeSeconds);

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
