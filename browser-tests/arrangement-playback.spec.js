import { test, expect } from "@playwright/test";

async function expectButtonStarted(page, selector) {
  await expect.poll(async () => {
    const button = page.locator(selector);
    if (await button.getAttribute("data-started") === "true") return "started";
    const error = await button.getAttribute("data-error");
    return error ? `start failed: ${error}` : "pending";
  }).toBe("started");
}

test("ArrangementPlayback schedules overlapping real Web Audio clip instances and supports pause, seek, resume, and stop", async ({ page }) => {
  await page.goto("/strata.html");
  await page.evaluate(async () => {
    const { SpatialAudioEngine } = await import("/spatial-audio/core/audio-engine.js");
    const { ArrangementPlayback } = await import("/spatial-audio/core/arrangement-playback.js");
    const context = new AudioContext();
    const engine = new SpatialAudioEngine({ audioContextFactory: () => context, panningModel: "HRTF", radius: 8 });
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(2 * Math.PI * 330 * i / context.sampleRate) * 0.08;
    engine.addTrack({ id: "lane-a", name: "Lane A", gain: 0.8, position: { x: 0.25, y: 0.1, z: -0.2 } }, buffer);
    const playback = new ArrangementPlayback(engine, { leadTime: 0.08 });
    const arrangement = {
      trackIds: ["lane-a"],
      clips: [
        { id: "clip-a", trackId: "lane-a", sourceDuration: 4, sourceIn: 0, sourceOut: 2, timelineStart: 0, gain: 0.7 },
        { id: "clip-b", trackId: "lane-a", sourceDuration: 4, sourceIn: 1, sourceOut: 3, timelineStart: 1, gain: 0.5 }
      ]
    };
    const button = document.createElement("button");
    button.id = "start-arrangement";
    button.textContent = "Start arrangement";
    button.addEventListener("click", async () => {
      try {
        await playback.play(arrangement, 0);
        button.dataset.started = "true";
      } catch (error) {
        button.dataset.error = error.message;
      }
    });
    document.body.append(button);
    window.__arrangementPlaybackTest = { context, engine, playback, arrangement };
  });

  await page.getByRole("button", { name: "Start arrangement" }).click();
  await expectButtonStarted(page, "#start-arrangement");
  const started = await page.evaluate(() => {
    const { context, engine, playback } = window.__arrangementPlaybackTest;
    const entry = engine.tracks.get("lane-a");
    return {
      contextState: context.state,
      playing: playback.playing,
      scheduled: playback.active.length,
      sourceCount: entry.clipSources.size,
      hasIndependentNodes: new Set([...entry.clipSources.values()].map(item => item.source)).size === 2,
      allNodesUseTrackPanner: [...entry.clipSources.values()].every(item => item.source.numberOfOutputs === 1)
    };
  });
  expect(started.contextState).toBe("running");
  expect(started.playing).toBe(true);
  expect(started.scheduled).toBe(2);
  expect(started.sourceCount).toBe(2);
  expect(started.hasIndependentNodes).toBe(true);

  await page.waitForTimeout(220);
  const pausedAt = await page.evaluate(() => window.__arrangementPlaybackTest.playback.pause());
  expect(pausedAt).toBeGreaterThan(0);
  const paused = await page.evaluate(() => {
    const { engine, playback } = window.__arrangementPlaybackTest;
    return { playing: playback.playing, playhead: playback.currentTime, sourceCount: engine.tracks.get("lane-a").clipSources.size };
  });
  expect(paused.playing).toBe(false);
  expect(paused.sourceCount).toBe(0);
  expect(paused.playhead).toBeCloseTo(pausedAt, 4);

  await page.evaluate(async () => {
    const { playback } = window.__arrangementPlaybackTest;
    await playback.seek(1.2, { resume: true });
  });
  const resumed = await page.evaluate(() => {
    const { engine, playback } = window.__arrangementPlaybackTest;
    return {
      playing: playback.playing,
      playhead: playback.currentTime,
      active: playback.active.length,
      sourceCount: engine.tracks.get("lane-a").clipSources.size
    };
  });
  expect(resumed.playing).toBe(true);
  expect(resumed.active).toBe(2);
  expect(resumed.sourceCount).toBe(2);
  expect(resumed.playhead).toBeGreaterThanOrEqual(1.2);

  await page.evaluate(() => {
    const { engine, playback } = window.__arrangementPlaybackTest;
    playback.stop();
    window.__arrangementPlaybackTest.stopSnapshot = {
      playing: playback.playing,
      playhead: playback.currentTime,
      sourceCount: engine.tracks.get("lane-a").clipSources.size
    };
  });
  const stopped = await page.evaluate(() => window.__arrangementPlaybackTest.stopSnapshot);
  expect(stopped.playing).toBe(false);
  expect(stopped.playhead).toBe(0);
  expect(stopped.sourceCount).toBe(0);
  await page.evaluate(async () => window.__arrangementPlaybackTest.engine.dispose());
});


test("ArrangementPlayback keeps cross-track overlaps independent and cleans up structural edits during playback", async ({ page }) => {
  await page.goto("/strata.html");
  await page.evaluate(async () => {
    const { SpatialAudioEngine } = await import("/spatial-audio/core/audio-engine.js");
    const { ArrangementPlayback } = await import("/spatial-audio/core/arrangement-playback.js");
    const context = new AudioContext();
    const engine = new SpatialAudioEngine({ audioContextFactory: () => context, panningModel: "HRTF", radius: 8 });
    const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(2 * Math.PI * 220 * i / context.sampleRate) * 0.06;
    engine.addTrack({ id: "lane-a", name: "Lane A", gain: 0.8, position: { x: -0.5, y: 0, z: 0 } }, buffer);
    engine.addTrack({ id: "lane-b", name: "Lane B", gain: 0.8, position: { x: 0.5, y: 0, z: 0 } }, buffer);
    const playback = new ArrangementPlayback(engine, { leadTime: 0.08 });
    const arrangement = {
      trackIds: ["lane-a", "lane-b"],
      clips: [
        { id: "a-1", trackId: "lane-a", sourceDuration: 4, sourceIn: 0, sourceOut: 2, timelineStart: 0, gain: 0.7 },
        { id: "a-2", trackId: "lane-a", sourceDuration: 4, sourceIn: 1, sourceOut: 3, timelineStart: 1, gain: 0.5 },
        { id: "b-1", trackId: "lane-b", sourceDuration: 4, sourceIn: 0, sourceOut: 2, timelineStart: 0.5, gain: 0.6 },
        { id: "b-2", trackId: "lane-b", sourceDuration: 4, sourceIn: 1, sourceOut: 3, timelineStart: 1.5, gain: 0.4 }
      ]
    };
    const button = document.createElement("button");
    button.id = "start-cross-track";
    button.textContent = "Start cross-track arrangement";
    button.addEventListener("click", async () => {
      try {
        await playback.play(arrangement, 0);
        button.dataset.started = "true";
        button.dataset.error = "";
      } catch (error) {
        button.dataset.error = error.message;
      }
    });
    document.body.append(button);
    window.__crossTrackTest = { context, engine, playback, arrangement, buffer };
  });

  await page.getByRole("button", { name: "Start cross-track arrangement" }).click();
  await expectButtonStarted(page, "#start-cross-track");
  const initial = await page.evaluate(() => {
    const { engine, playback } = window.__crossTrackTest;
    return {
      playing: playback.playing,
      active: playback.active.length,
      laneA: engine.tracks.get("lane-a").clipSources.size,
      laneB: engine.tracks.get("lane-b").clipSources.size
    };
  });
  expect(initial.playing).toBe(true);
  expect(initial.active).toBe(4);
  expect(initial.laneA).toBe(2);
  expect(initial.laneB).toBe(2);

  // Removing one lane while scheduled clips are active must stop only that
  // lane's sources. The other lane must remain playable and stoppable.
  await page.waitForTimeout(160);
  const afterRemoval = await page.evaluate(() => {
    const { engine, playback } = window.__crossTrackTest;
    engine.removeTrack("lane-a");
    return {
      playing: playback.playing,
      removedLaneExists: engine.tracks.has("lane-a"),
      remainingLaneSources: engine.tracks.get("lane-b").clipSources.size,
      remainingLaneStillPresent: engine.tracks.has("lane-b")
    };
  });
  expect(afterRemoval.playing).toBe(true);
  expect(afterRemoval.removedLaneExists).toBe(false);
  expect(afterRemoval.remainingLaneStillPresent).toBe(true);
  expect(afterRemoval.remainingLaneSources).toBe(2);

  await page.evaluate(() => window.__crossTrackTest.playback.stop());
  const cleaned = await page.evaluate(() => {
    const { engine, playback } = window.__crossTrackTest;
    return {
      playing: playback.playing,
      active: playback.active.length,
      remainingLaneSources: engine.tracks.get("lane-b").clipSources.size
    };
  });
  expect(cleaned.playing).toBe(false);
  expect(cleaned.active).toBe(0);
  expect(cleaned.remainingLaneSources).toBe(0);

  // Rebuild the arrangement after a structural edit and ensure a fresh
  // playback session schedules the new track layout without stale references.
  await page.evaluate(() => {
    const { context, engine, playback, arrangement, buffer } = window.__crossTrackTest;
    engine.addTrack({ id: "lane-c", name: "Lane C", gain: 0.9, position: { x: 0, y: 0.5, z: 0 } }, buffer);
    arrangement.trackIds = ["lane-b", "lane-c"];
    arrangement.clips = [
      { id: "b-1", trackId: "lane-b", sourceDuration: 4, sourceIn: 0, sourceOut: 2, timelineStart: 0, gain: 0.6 },
      { id: "b-2", trackId: "lane-b", sourceDuration: 4, sourceIn: 1, sourceOut: 3, timelineStart: 1, gain: 0.4 },
      { id: "c-1", trackId: "lane-c", sourceDuration: 4, sourceIn: 0, sourceOut: 2, timelineStart: 0.25, gain: 0.6 },
      { id: "c-2", trackId: "lane-c", sourceDuration: 4, sourceIn: 1, sourceOut: 3, timelineStart: 1.25, gain: 0.4 }
    ];
  });
  await page.getByRole("button", { name: "Start cross-track arrangement" }).click();
  const rebuilt = await page.evaluate(() => {
    const { engine, playback } = window.__crossTrackTest;
    return {
      playing: playback.playing,
      active: playback.active.length,
      laneB: engine.tracks.get("lane-b").clipSources.size,
      laneC: engine.tracks.get("lane-c").clipSources.size
    };
  });
  expect(rebuilt.playing).toBe(true);
  expect(rebuilt.active).toBe(4);
  expect(rebuilt.laneB).toBe(2);
  expect(rebuilt.laneC).toBe(2);

  await page.evaluate(async () => {
    const { engine, playback } = window.__crossTrackTest;
    playback.stop();
    await engine.dispose();
  });
});
