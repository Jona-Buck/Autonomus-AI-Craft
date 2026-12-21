import { test, expect } from "@playwright/test";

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
  await expect(page.locator("#start-arrangement")).toHaveAttribute("data-started", "true");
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
