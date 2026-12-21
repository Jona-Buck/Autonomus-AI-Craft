import { validatePosition } from "./coordinates.js";
import { validateMotion } from "./motion.js";

export function createTrack({
  id, name = "Untitled source", position = { x: 0, y: 0, z: 0 },
  gain = 1, muted = false, solo = false, startAt = 0, duration = null,
  motion = { type: "stationary" }
} = {}) {
  if (typeof id !== "string" || id.trim().length === 0 || id.length > 128) {
    throw new TypeError("track id must be a non-empty string of at most 128 characters");
  }
  if (typeof name !== "string" || name.trim().length === 0 || name.length > 160) {
    throw new TypeError("track name must be a non-empty string of at most 160 characters");
  }
  if (!Number.isFinite(gain) || gain < 0 || gain > 2) throw new RangeError("gain must be between 0 and 2");
  if (!Number.isFinite(startAt) || startAt < 0 || startAt > 86400) throw new RangeError("startAt must be between 0 and 86400 seconds");
  if (duration !== null && (!Number.isFinite(duration) || duration <= 0 || duration > 86400)) {
    throw new RangeError("duration must be null or in (0, 86400] seconds");
  }
  return {
    id: id.trim(),
    name: name.trim(),
    position: validatePosition(position),
    gain,
    muted: Boolean(muted),
    solo: Boolean(solo),
    startAt,
    duration,
    motion: validateMotion(motion)
  };
}

export function effectiveTrackGain(track, hasSoloTrack = false) {
  if (!track || typeof track !== "object") throw new TypeError("track must be an object");
  if (!Number.isFinite(track.gain) || track.gain < 0 || track.gain > 2) throw new RangeError("track gain is invalid");
  return track.muted || (hasSoloTrack && !track.solo) ? 0 : track.gain;
}

export function trackIsAudible(track, hasSoloTrack = false) {
  return effectiveTrackGain(track, hasSoloTrack) > 0;
}
