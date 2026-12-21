export const SCENE_MIN = -1;
export const SCENE_MAX = 1;

function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be a finite number`);
}

export function clamp(value, min = SCENE_MIN, max = SCENE_MAX) {
  finite(value, "value");
  if (!(Number.isFinite(min) && Number.isFinite(max) && min <= max)) {
    throw new RangeError("invalid clamp bounds");
  }
  return Math.max(min, Math.min(max, value));
}

export function validatePosition(position, name = "position") {
  if (!position || typeof position !== "object") throw new TypeError(`${name} must be an object`);
  for (const axis of ["x", "y", "z"]) {
    finite(position[axis], `${name}.${axis}`);
    if (position[axis] < SCENE_MIN || position[axis] > SCENE_MAX) {
      throw new RangeError(`${name}.${axis} must be between -1 and 1`);
    }
  }
  return { x: position.x, y: position.y, z: position.z };
}

export function clampPosition(position) {
  if (!position || typeof position !== "object") throw new TypeError("position must be an object");
  return {
    x: clamp(position.x),
    y: clamp(position.y),
    z: clamp(position.z)
  };
}

/** Convert a normalized stage position to Web Audio world units (metres). */
export function sceneToAudioPosition(position, radius = 10) {
  const point = validatePosition(position);
  finite(radius, "radius");
  if (radius <= 0 || radius > 1000) throw new RangeError("radius must be greater than 0 and at most 1000");
  return { x: point.x * radius, y: point.y * radius, z: point.z * radius };
}

/** Map a pointer location inside a stage rectangle to normalized X/Y coordinates. */
export function pointerToScene(clientX, clientY, rect, z = 0) {
  finite(clientX, "clientX");
  finite(clientY, "clientY");
  finite(z, "z");
  if (!rect || !Number.isFinite(rect.left) || !Number.isFinite(rect.top) ||
      !Number.isFinite(rect.width) || !Number.isFinite(rect.height) ||
      rect.width <= 0 || rect.height <= 0) throw new RangeError("rect must have positive finite dimensions");
  return clampPosition({
    x: ((clientX - rect.left) / rect.width) * 2 - 1,
    y: 1 - ((clientY - rect.top) / rect.height) * 2,
    z
  });
}

export function distance3D(a, b) {
  const p = validatePosition(a, "a");
  const q = validatePosition(b, "b");
  return Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
}
