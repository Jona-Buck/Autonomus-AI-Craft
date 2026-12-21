const MAX_TIMELINE_SECONDS = 86400;
const MAX_ID_LENGTH = 128;

function validateId(value, label) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > MAX_ID_LENGTH) {
    throw new TypeError(`${label} must be a non-empty string of at most ${MAX_ID_LENGTH} characters`);
  }
  return value.trim();
}

function finiteRange(value, label, min, max, inclusiveMin = true) {
  if (!Number.isFinite(value) || (inclusiveMin ? value < min : value <= min) || value > max) {
    const lower = inclusiveMin ? "[" : "(";
    throw new RangeError(`${label} must be in ${lower}${min}, ${max}]`);
  }
  return value;
}

/**
 * Validate a clip's source window and its placement on the global timeline.
 * Timeline intervals are half-open: [timelineStart, timelineEnd).
 */
export function validateClip(clip) {
  if (!clip || typeof clip !== "object") throw new TypeError("clip must be an object");
  const id = validateId(clip.id, "clip id");
  const trackId = validateId(clip.trackId, "clip trackId");
  const sourceDuration = finiteRange(clip.sourceDuration, "sourceDuration", 0, MAX_TIMELINE_SECONDS, false);
  const timelineStart = finiteRange(clip.timelineStart ?? 0, "timelineStart", 0, MAX_TIMELINE_SECONDS);
  const sourceIn = finiteRange(clip.sourceIn ?? 0, "sourceIn", 0, sourceDuration);
  const sourceOut = finiteRange(clip.sourceOut ?? sourceDuration, "sourceOut", 0, sourceDuration);
  if (sourceOut <= sourceIn) throw new RangeError("sourceOut must be greater than sourceIn");
  const gain = finiteRange(clip.gain ?? 1, "clip gain", 0, 2);
  const duration = sourceOut - sourceIn;
  const timelineEnd = timelineStart + duration;
  if (!Number.isFinite(timelineEnd) || timelineEnd > MAX_TIMELINE_SECONDS) {
    throw new RangeError("clip timeline end must not exceed 86400 seconds");
  }
  return { id, trackId, sourceDuration, timelineStart, sourceIn, sourceOut, duration, timelineEnd, gain };
}

export function createClip(options = {}) {
  return validateClip(options);
}

export function clipContainsTime(clipInput, playhead) {
  const clip = validateClip(clipInput);
  if (!Number.isFinite(playhead) || playhead < 0) throw new RangeError("playhead must be non-negative and finite");
  return playhead >= clip.timelineStart && playhead < clip.timelineEnd;
}

/** Return the source-buffer offset at a playhead, or null outside the clip. */
export function sourceOffsetAtPlayhead(clipInput, playhead) {
  const clip = validateClip(clipInput);
  if (!Number.isFinite(playhead) || playhead < 0) throw new RangeError("playhead must be non-negative and finite");
  if (playhead < clip.timelineStart || playhead >= clip.timelineEnd) return null;
  return clip.sourceIn + (playhead - clip.timelineStart);
}

export function arrangementDuration(clipsInput) {
  if (!Array.isArray(clipsInput)) throw new TypeError("clips must be an array");
  if (clipsInput.length === 0) return 0;
  return Math.max(...clipsInput.map(clip => validateClip(clip).timelineEnd));
}

/**
 * Validate a lane/clip collection. Multiple clips may overlap on one track;
 * mixing policy is intentionally left to the playback layer.
 */
export function validateArrangement({ trackIds, clips } = {}) {
  if (!Array.isArray(trackIds) || !Array.isArray(clips)) {
    throw new TypeError("arrangement requires trackIds and clips arrays");
  }
  const normalizedTrackIds = trackIds.map((id, index) => validateId(id, `trackIds[${index}]`));
  if (new Set(normalizedTrackIds).size !== normalizedTrackIds.length) {
    throw new RangeError("track ids must be unique");
  }
  const knownTracks = new Set(normalizedTrackIds);
  const normalizedClips = clips.map(validateClip);
  const clipIds = new Set();
  for (const clip of normalizedClips) {
    if (!knownTracks.has(clip.trackId)) throw new RangeError(`clip references unknown track: ${clip.trackId}`);
    if (clipIds.has(clip.id)) throw new RangeError(`duplicate clip id: ${clip.id}`);
    clipIds.add(clip.id);
  }
  return {
    trackIds: normalizedTrackIds,
    clips: normalizedClips,
    duration: arrangementDuration(normalizedClips)
  };
}

export { MAX_TIMELINE_SECONDS };
