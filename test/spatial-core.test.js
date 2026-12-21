import test from "node:test";
import assert from "node:assert/strict";
import { clamp, clampPosition, distance3D, pointerToScene, sceneToAudioPosition, validatePosition } from "../spatial-audio/core/coordinates.js";
import { evaluateMotion, validateMotion } from "../spatial-audio/core/motion.js";
import { createTrack, effectiveTrackGain, trackIsAudible } from "../spatial-audio/core/track.js";

const origin = { x: 0, y: 0, z: 0 };

test("scene coordinates validate and map to Web Audio metres", () => {
  assert.deepEqual(sceneToAudioPosition({ x: 0.5, y: -0.25, z: 1 }, 8), { x: 4, y: -2, z: 8 });
  assert.deepEqual(validatePosition(origin), origin);
  assert.throws(() => validatePosition({ x: 2, y: 0, z: 0 }), RangeError);
  assert.throws(() => validatePosition({ x: NaN, y: 0, z: 0 }), TypeError);
});

test("clamping and pointer conversion preserve stage orientation", () => {
  assert.deepEqual(clampPosition({ x: 4, y: -3, z: 0.2 }), { x: 1, y: -1, z: 0.2 });
  assert.equal(clamp(7, -2, 2), 2);
  const rect = { left: 10, top: 20, width: 200, height: 100 };
  assert.deepEqual(pointerToScene(110, 70, rect), origin);
  assert.deepEqual(pointerToScene(10, 20, rect), { x: -1, y: 1, z: 0 });
  assert.deepEqual(pointerToScene(210, 120, rect), { x: 1, y: -1, z: 0 });
  assert.throws(() => pointerToScene(1, 1, { left: 0, top: 0, width: 0, height: 10 }), RangeError);
});

test("3D distance is Euclidean", () => {
  assert.equal(distance3D(origin, { x: 1, y: 1, z: 1 }), Math.sqrt(3));
});

test("stationary motion returns a copy of the base position", () => {
  const base = { x: 0.2, y: -0.3, z: 0.4 };
  const result = evaluateMotion({ type: "stationary" }, base, 12);
  assert.deepEqual(result, base);
  assert.notEqual(result, base);
});

test("linear motion interpolates, holds at end, and loops deterministically", () => {
  const path = { type: "linear", from: { x: -1, y: 0, z: 0 }, to: { x: 1, y: 0, z: 0 }, duration: 10 };
  assert.deepEqual(evaluateMotion(path, origin, 0), path.from);
  assert.deepEqual(evaluateMotion(path, origin, 5), origin);
  assert.deepEqual(evaluateMotion(path, origin, 10), path.to);
  assert.deepEqual(evaluateMotion(path, origin, 20), path.to);
  const looped = evaluateMotion({ ...path, loop: true }, origin, 12);
  assert.ok(Math.abs(looped.x + 0.6) < 1e-12);
  assert.equal(looped.y, 0);
  assert.equal(looped.z, 0);
});

test("orbit motion completes a deterministic revolution in each plane", () => {
  for (const plane of ["xy", "xz", "yz"]) {
    const path = { type: "orbit", center: origin, radius: 0.5, duration: 8, plane };
    assert.deepEqual(evaluateMotion(path, origin, 0), plane === "xy" ? { x: 0.5, y: 0, z: 0 } : plane === "xz" ? { x: 0.5, y: 0, z: 0 } : { x: 0, y: 0.5, z: 0 });
    assert.deepEqual(evaluateMotion(path, origin, 8), evaluateMotion(path, origin, 0));
  }
});

test("orbit phase and direction are respected", () => {
  const path = { type: "orbit", center: origin, radius: 0.5, duration: 8, plane: "xz", phase: Math.PI / 2, clockwise: true };
  assert.ok(Math.abs(evaluateMotion(path, origin, 0).z - 0.5) < 1e-12);
  assert.ok(Math.abs(evaluateMotion(path, origin, 2).x - 0.5) < 1e-12);
});

test("motion validation rejects invalid types, ranges, and durations", () => {
  assert.throws(() => validateMotion(null), TypeError);
  assert.throws(() => validateMotion({ type: "unknown" }), RangeError);
  assert.throws(() => validateMotion({ type: "linear", from: origin, to: origin, duration: 0 }), RangeError);
  assert.throws(() => validateMotion({ type: "orbit", center: origin, radius: 3, duration: 2 }), RangeError);
  assert.throws(() => validateMotion({ type: "orbit", center: origin, radius: 1, duration: 2, plane: "bad" }), RangeError);
});

test("track factory validates and normalizes track state", () => {
  const track = createTrack({ id: "  source-1 ", name: "  Rain  ", gain: 1.5, muted: true });
  assert.equal(track.id, "source-1");
  assert.equal(track.name, "Rain");
  assert.equal(track.gain, 1.5);
  assert.equal(track.muted, true);
  assert.deepEqual(track.position, origin);
  assert.throws(() => createTrack({ id: "" }), TypeError);
  assert.throws(() => createTrack({ id: "x", gain: 2.1 }), RangeError);
});

test("track solo and mute state calculate effective gain", () => {
  const normal = createTrack({ id: "a", gain: 0.7 });
  const solo = createTrack({ id: "b", gain: 0.9, solo: true });
  const muted = createTrack({ id: "c", gain: 1, muted: true });
  assert.equal(effectiveTrackGain(normal), 0.7);
  assert.equal(effectiveTrackGain(normal, true), 0);
  assert.equal(effectiveTrackGain(solo, true), 0.9);
  assert.equal(effectiveTrackGain(muted), 0);
  assert.equal(trackIsAudible(solo, true), true);
});

test("motion sampling is deterministic when the playhead seeks backward and forward", () => {
  const path = {
    type: "linear",
    from: { x: -0.8, y: 0.2, z: 0 },
    to: { x: 0.8, y: -0.2, z: 0.4 },
    duration: 6,
    loop: true
  };
  const atTwo = evaluateMotion(path, origin, 2);
  const atFive = evaluateMotion(path, origin, 5);
  const backToTwo = evaluateMotion(path, origin, 2);
  assert.deepEqual(backToTwo, atTwo);
  assert.notDeepEqual(atFive, atTwo);
});

test("linear loop wraps exactly at each duration boundary", () => {
  const path = {
    type: "linear", from: { x: -0.8, y: 0.2, z: 0.1 },
    to: { x: 0.8, y: -0.2, z: -0.1 }, duration: 4, loop: true
  };
  assert.deepEqual(evaluateMotion(path, origin, 0), path.from);
  assert.deepEqual(evaluateMotion(path, origin, 4), path.from);
  assert.deepEqual(evaluateMotion(path, origin, 8), path.from);
  const justBefore = evaluateMotion(path, origin, 4 - 1e-6);
  assert.ok(justBefore.x > 0.799999);
});

test("orbit positions remain inside scene bounds when the path crosses an edge", () => {
  const center = { x: 0.9, y: -0.9, z: 0.9 };
  for (const plane of ["xy", "xz", "yz"]) {
    const path = { type: "orbit", center, radius: 0.5, duration: 8, plane };
    for (const time of [0, 2, 4, 6, 8, 10.25]) {
      const point = evaluateMotion(path, center, time);
      for (const coordinate of [point.x, point.y, point.z]) {
        assert.ok(coordinate >= -1 && coordinate <= 1, `out-of-bounds ${plane} orbit at ${time}s`);
      }
    }
  }
});

test("non-looping linear motion holds its exact endpoint after completion", () => {
  const path = { type: "linear", from: origin, to: { x: 1, y: -1, z: 0.5 }, duration: 2 };
  assert.deepEqual(evaluateMotion(path, origin, 2), path.to);
  assert.deepEqual(evaluateMotion(path, origin, 200), path.to);
});



test("sequence motion interpolates through multiple keyframes in 3D", () => {
  const path = {
    type: "sequence", duration: 10,
    keyframes: [
      { time: 0, position: { x: -1, y: 0, z: 0 } },
      { time: 4, position: { x: 0, y: 1, z: 0 } },
      { time: 10, position: { x: 1, y: 0, z: -1 } }
    ]
  };
  assert.deepEqual(evaluateMotion(path, origin, 0), path.keyframes[0].position);
  assert.deepEqual(evaluateMotion(path, origin, 4), path.keyframes[1].position);
  assert.deepEqual(evaluateMotion(path, origin, 7), { x: 0.5, y: 0.5, z: -0.5 });
  assert.deepEqual(evaluateMotion(path, origin, 10), path.keyframes[2].position);
});

test("sequence motion holds its last keyframe and loops at the exact duration", () => {
  const path = {
    type: "sequence", duration: 5, loop: true,
    keyframes: [
      { time: 0, position: { x: -1, y: 0, z: 0 } },
      { time: 2, position: { x: 0, y: 1, z: 0 } },
      { time: 5, position: { x: 1, y: 0, z: 0 } }
    ]
  };
  assert.deepEqual(evaluateMotion(path, origin, 5), path.keyframes[0].position);
  assert.deepEqual(evaluateMotion(path, origin, 10), path.keyframes[0].position);
  assert.deepEqual(evaluateMotion({ ...path, loop: false }, origin, 50), path.keyframes[2].position);
});

test("sequence motion is deterministic for backward and forward timeline seeks", () => {
  const path = {
    type: "sequence", duration: 6,
    keyframes: [
      { time: 0, position: { x: -1, y: 0, z: 0 } },
      { time: 3, position: { x: 1, y: 0, z: 0 } },
      { time: 6, position: { x: 0, y: 1, z: 0 } }
    ]
  };
  const atFive = evaluateMotion(path, origin, 5);
  evaluateMotion(path, origin, 1);
  assert.deepEqual(evaluateMotion(path, origin, 5), atFive);
});

test("sequence validation rejects malformed, unordered, and excessive keyframes", () => {
  const valid = {
    type: "sequence", duration: 2,
    keyframes: [
      { time: 0, position: origin },
      { time: 2, position: { x: 1, y: 0, z: 0 } }
    ]
  };
  assert.throws(() => validateMotion({ ...valid, keyframes: [] }), RangeError);
  assert.throws(() => validateMotion({ ...valid, keyframes: [
    { time: 0, position: origin }, { time: 1, position: origin }, { time: 1, position: origin }, { time: 2, position: origin }
  ] }), RangeError);
  assert.throws(() => validateMotion({ ...valid, keyframes: [
    { time: 0, position: origin }, { time: 1, position: { x: 2, y: 0, z: 0 } }, { time: 2, position: origin }
  ] }), RangeError);
  assert.throws(() => validateMotion({ ...valid, keyframes: [
    { time: 0, position: origin }, { time: 1, position: origin }
  ] }), RangeError);
});


import {
  arrangementDuration, clipContainsTime, createClip, sourceOffsetAtPlayhead, validateArrangement, validateClip
} from "../spatial-audio/core/arrangement.js";

test("clip factory derives duration and timeline end from a source window", () => {
  const clip = createClip({ id: "c1", trackId: "a", sourceDuration: 12, timelineStart: 5, sourceIn: 2, sourceOut: 8 });
  assert.equal(clip.duration, 6);
  assert.equal(clip.timelineEnd, 11);
  assert.equal(clip.gain, 1);
});

test("clip source offsets map playhead positions and use a half-open end", () => {
  const clip = createClip({ id: "c1", trackId: "a", sourceDuration: 10, timelineStart: 4, sourceIn: 3, sourceOut: 7 });
  assert.equal(sourceOffsetAtPlayhead(clip, 3.99), null);
  assert.equal(sourceOffsetAtPlayhead(clip, 4), 3);
  assert.equal(sourceOffsetAtPlayhead(clip, 6.5), 5.5);
  assert.equal(sourceOffsetAtPlayhead(clip, 8), null);
  assert.equal(clipContainsTime(clip, 7.999), true);
  assert.equal(clipContainsTime(clip, 8), false);
});

test("clip validation rejects invalid IDs, source ranges, gains, and timeline overflow", () => {
  const valid = { id: "c", trackId: "t", sourceDuration: 10 };
  assert.throws(() => validateClip({ ...valid, id: " " }), TypeError);
  assert.throws(() => validateClip({ ...valid, sourceIn: -1 }), RangeError);
  assert.throws(() => validateClip({ ...valid, sourceOut: 11 }), RangeError);
  assert.throws(() => validateClip({ ...valid, sourceIn: 5, sourceOut: 5 }), RangeError);
  assert.throws(() => validateClip({ ...valid, gain: 2.1 }), RangeError);
  assert.throws(() => validateClip({ ...valid, timelineStart: 86400 }), RangeError);
});

test("arrangement duration uses clip timeline ends, not source file duration", () => {
  const clips = [
    createClip({ id: "a", trackId: "one", sourceDuration: 30, timelineStart: 2, sourceIn: 5, sourceOut: 10 }),
    createClip({ id: "b", trackId: "two", sourceDuration: 12, timelineStart: 20, sourceIn: 1, sourceOut: 8 })
  ];
  assert.equal(arrangementDuration(clips), 27);
  assert.equal(arrangementDuration([]), 0);
});

test("arrangement permits overlapping clips on one lane and validates track references", () => {
  const result = validateArrangement({
    trackIds: ["lane-a", "lane-b"],
    clips: [
      { id: "first", trackId: "lane-a", sourceDuration: 8, timelineStart: 0, sourceOut: 5 },
      { id: "second", trackId: "lane-a", sourceDuration: 8, timelineStart: 3, sourceIn: 1, sourceOut: 6 },
      { id: "third", trackId: "lane-b", sourceDuration: 4, timelineStart: 1 }
    ]
  });
  assert.equal(result.clips.length, 3);
  assert.equal(result.duration, 8);
  assert.throws(() => validateArrangement({ trackIds: ["lane-a"], clips: [
    { id: "x", trackId: "missing", sourceDuration: 2 }
  ] }), /unknown track/);
  assert.throws(() => validateArrangement({ trackIds: ["lane-a", "lane-a"], clips: [] }), /unique/);
  assert.throws(() => validateArrangement({ trackIds: ["lane-a"], clips: [
    { id: "x", trackId: "lane-a", sourceDuration: 2 },
    { id: "x", trackId: "lane-a", sourceDuration: 2 }
  ] }), /duplicate clip id/);
});

test("playhead and clip validation reject non-finite timing values", () => {
  const clip = { id: "c", trackId: "t", sourceDuration: 5 };
  assert.throws(() => sourceOffsetAtPlayhead(clip, Infinity), RangeError);
  assert.throws(() => clipContainsTime(clip, -0.1), RangeError);
  assert.throws(() => arrangementDuration(null), TypeError);
});
