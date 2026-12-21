import test from "node:test";
import assert from "node:assert/strict";
import { ArrangementPlayback } from "../spatial-audio/core/arrangement-playback.js";

function fakeEngine() {
  return {
    currentTime: 10,
    calls: [],
    stopped: [],
    async preparePlayback() { return this.currentTime; },
    async startClip(trackId, clipId, options) {
      this.calls.push({ trackId, clipId, ...options });
    },
    stopClip(trackId, clipId) {
      this.stopped.push({ trackId, clipId });
      return true;
    }
  };
}

const clips = {
  trackIds: ["a", "b"],
  clips: [
    { id: "early", trackId: "a", sourceDuration: 20, timelineStart: 0, sourceIn: 2, sourceOut: 8 },
    { id: "later", trackId: "a", sourceDuration: 20, timelineStart: 5, sourceIn: 4, sourceOut: 9, gain: 0.5 },
    { id: "other-lane", trackId: "b", sourceDuration: 10, timelineStart: 2, sourceIn: 1, sourceOut: 4 }
  ]
};

test("arrangement playback schedules all active and future clips against one clock", async () => {
  const engine = fakeEngine();
  const playback = new ArrangementPlayback(engine, { leadTime: 0.1 });
  const result = await playback.play(clips, 3);
  assert.equal(result.scheduled, 3);
  assert.deepEqual(engine.calls.map(call => call.when), [10.1, 12.1, 10.1]);
  assert.deepEqual(engine.calls.map(call => call.offset), [5, 4, 2]);
  assert.deepEqual(engine.calls.map(call => call.duration), [3, 5, 2]);
  assert.equal(engine.calls[1].gain, 0.5);
});

test("overlapping clips on the same lane remain separate playback instances", async () => {
  const engine = fakeEngine();
  const playback = new ArrangementPlayback(engine);
  const result = await playback.play(clips, 5.5);
  assert.equal(result.scheduled, 2);
  assert.deepEqual(engine.calls.map(call => call.clipId), ["early", "later"]);
  assert.deepEqual(engine.calls.map(call => call.offset), [7.5, 4.5]);
});

test("pause captures the shared playhead and stops every clip instance", async () => {
  const engine = fakeEngine();
  const playback = new ArrangementPlayback(engine, { leadTime: 0 });
  await playback.play(clips, 1);
  engine.currentTime = 12.25;
  assert.equal(playback.pause(), 3.25);
  assert.equal(playback.playing, false);
  assert.equal(engine.stopped.length, 3);
});

test("seek and resume reconstruct clips from the requested playhead", async () => {
  const engine = fakeEngine();
  const playback = new ArrangementPlayback(engine);
  await playback.play(clips, 0);
  await playback.seek(6, { resume: true });
  assert.equal(engine.calls.length, 4);
  assert.equal(engine.calls[3].clipId, "later");
  assert.equal(engine.calls[3].offset, 5);
  assert.equal(engine.calls[3].duration, 3);
});

test("stop is idempotent and seeking to arrangement end schedules nothing", async () => {
  const engine = fakeEngine();
  const playback = new ArrangementPlayback(engine);
  await playback.play(clips, 0);
  playback.stop();
  playback.stop();
  assert.equal(engine.stopped.length, 3);
  const result = await playback.play(clips, 10);
  assert.equal(result.scheduled, 0);
  assert.equal(playback.playing, false);
});

test("failed scheduling stops partial instances and leaves playback inactive", async () => {
  const engine = fakeEngine();
  engine.startClip = async (trackId, clipId, options) => {
    engine.calls.push({ trackId, clipId, ...options });
    if (clipId === "later") throw new Error("source scheduling failed");
  };
  const playback = new ArrangementPlayback(engine);
  await assert.rejects(playback.play(clips, 0), /source scheduling failed/);
  assert.equal(playback.playing, false);
  assert.equal(engine.stopped.length, 3);
});

test("failed scheduling waits for every pending start before cleaning up", async () => {
  const engine = fakeEngine();
  let releaseOther;
  const otherPending = new Promise(resolve => { releaseOther = resolve; });
  engine.active = new Set();
  engine.startClip = async (trackId, clipId, options) => {
    if (clipId === "other-lane") await otherPending;
    if (clipId === "later") throw new Error("source scheduling failed");
    engine.active.add(clipId);
    engine.calls.push({ trackId, clipId, ...options });
  };
  engine.stopClip = (trackId, clipId) => {
    engine.stopped.push({ trackId, clipId });
    engine.active.delete(clipId);
    return true;
  };

  const playback = new ArrangementPlayback(engine);
  const pendingPlay = playback.play(clips, 0);
  await Promise.resolve();
  releaseOther();
  await assert.rejects(pendingPlay, /source scheduling failed/);
  assert.equal(playback.playing, false);
  assert.equal(engine.active.size, 0);
  assert.equal(engine.stopped.length, 3);
});
