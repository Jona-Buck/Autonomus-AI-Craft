import { test, expect } from "@playwright/test";

function makeWavDataUrl() {
  const sampleRate = 48000;
  const frames = 144000;
  const bytes = new ArrayBuffer(44 + frames * 2);
  const view = new DataView(bytes);
  const write = (offset, value) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  write(0, "RIFF");
  view.setUint32(4, 36 + frames * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, frames * 2, true);
  for (let i = 0; i < frames; i++) {
    const sample = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.15;
    view.setInt16(44 + i * 2, sample * 32767, true);
  }
  return bytes;
}

test("real Web Audio AudioContext decodes a local WAV and runs the spatial track lifecycle", async ({ page }) => {
  await page.goto("/strata.html");
  await page.evaluate(async () => {
    const { SpatialAudioEngine } = await import("/spatial-audio/core/audio-engine.js");
    window.__spatialAudioTest = { engine: new SpatialAudioEngine({ panningModel: "HRTF", radius: 8 }) };
  });

  await page.evaluate(() => {
    const { engine } = window.__spatialAudioTest;
    const sampleRate = 48000;
    const frames = 96000; // 2 seconds: long enough to inspect source lifecycle in slower browsers.
    const bytes = new ArrayBuffer(44 + frames * 2);
    const view = new DataView(bytes);
    const write = (offset, value) => {
      for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
    };
    write(0, "RIFF"); view.setUint32(4, 36 + frames * 2, true);
    write(8, "WAVE"); write(12, "fmt "); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    write(36, "data"); view.setUint32(40, frames * 2, true);
    for (let i = 0; i < frames; i++) view.setInt16(44 + i * 2, Math.sin(2 * Math.PI * 440 * i / sampleRate) * 3276, true);
    const file = new File([bytes], "browser-fixture.wav", { type: "audio/wav" });
    window.__spatialAudioTest.file = file;
  });

  const decoded = await page.evaluate(async () => {
    const { engine, file } = window.__spatialAudioTest;
    const buffer = await engine.decodeFile(file);
    engine.addTrack({ id: "fixture", name: "Browser fixture", gain: 0.5, position: { x: 0.5, y: -0.25, z: 0 } }, buffer);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Start spatial fixture";
    button.id = "start-spatial-fixture";
    button.addEventListener("click", async () => {
      try {
        await engine.startTrack("fixture");
        button.dataset.started = "true";
      } catch (error) {
        button.dataset.error = error.message;
      }
    });
    document.body.append(button);
    return {
      duration: buffer.duration,
      channels: buffer.numberOfChannels,
      sourceCreated: Boolean(engine.tracks.get("fixture").source)
    };
  });

  expect(decoded.duration).toBeGreaterThan(0.09);
  expect(decoded.channels).toBe(1);
  // Chromium may start AudioContext immediately in headless CI; the portable
  // autoplay invariant is that decoding/import alone must not create playback.
  expect(decoded.sourceCreated).toBe(false);

  await page.getByRole("button", { name: "Start spatial fixture" }).click();
  await expect.poll(async () => {
    const button = page.locator("#start-spatial-fixture");
    if (await button.getAttribute("data-started") === "true") return "started";
    const error = await button.getAttribute("data-error");
    return error ? `start failed: ${error}` : "pending";
  }).toBe("started");
  const running = await page.evaluate(() => {
    const { engine } = window.__spatialAudioTest;
    const entry = engine.tracks.get("fixture");
    return {
      state: engine.context.state,
      sourceCreated: Boolean(entry.source),
      panningModel: entry.panner.panningModel,
      positionX: entry.panner.positionX.value,
      positionY: entry.panner.positionY.value
    };
  });
  expect(running.state).toBe("running");
  expect(running.sourceCreated).toBe(true);
  expect(running.panningModel).toBe("HRTF");
  expect(running.positionX).toBe(4);
  expect(running.positionY).toBe(-2);

  await page.evaluate(() => window.__spatialAudioTest.engine.stopTrack("fixture"));
  const stopped = await page.evaluate(() => {
    const entry = window.__spatialAudioTest.engine.tracks.get("fixture");
    return { source: entry.source, count: window.__spatialAudioTest.engine.getTrackCount() };
  });
  expect(stopped.source).toBeNull();
  expect(stopped.count).toBe(1);

  await page.evaluate(async () => window.__spatialAudioTest.engine.dispose());
});


test("Firefox diagnostic: trusted click settles AudioContext.resume for a pre-created context", async ({ page, browserName }) => {
  test.skip(browserName !== "firefox", "Focused diagnostic for the Firefox playback startup issue.");
  await page.goto("/strata.html");
  await page.evaluate(() => {
    const context = new AudioContext();
    const button = document.createElement("button");
    button.id = "resume-diagnostic";
    button.textContent = "Resume audio context";
    button.addEventListener("click", () => {
      const activation = navigator.userActivation;
      const snapshot = {
        stateBefore: context.state,
        activationSupported: Boolean(activation),
        activationActive: activation?.isActive ?? null,
        activationHasBeenActive: activation?.hasBeenActive ?? null
      };
      button.dataset.snapshot = JSON.stringify(snapshot);
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          button.dataset.outcome = JSON.stringify({
            ...snapshot,
            stateAfter: context.state,
            resume: "pending-after-1000ms"
          });
        }
      }, 1000);
      try {
        const promise = context.resume();
        Promise.resolve(promise).then(() => {
          settled = true;
          clearTimeout(timeout);
          button.dataset.outcome = JSON.stringify({
            ...snapshot,
            stateAfter: context.state,
            resume: "resolved"
          });
        }, error => {
          settled = true;
          clearTimeout(timeout);
          button.dataset.outcome = JSON.stringify({
            ...snapshot,
            stateAfter: context.state,
            resume: "rejected",
            error: String(error?.name || error)
          });
        });
      } catch (error) {
        settled = true;
        clearTimeout(timeout);
        button.dataset.outcome = JSON.stringify({
          ...snapshot,
          stateAfter: context.state,
          resume: "threw",
          error: String(error?.name || error)
        });
      }
    });
    document.body.append(button);
    window.__resumeDiagnosticContext = context;
  });
  await page.getByRole("button", { name: "Resume audio context" }).click();
  await expect(page.locator("#resume-diagnostic")).toHaveAttribute("data-outcome", /.+/, { timeout: 2500 });
  const result = await page.locator("#resume-diagnostic").getAttribute("data-outcome");
  console.log("FIREFOX_AUDIO_CONTEXT_RESUME_DIAGNOSTIC", result);
  await page.evaluate(async () => {
    const context = window.__resumeDiagnosticContext;
    if (context.state !== "closed") await context.close();
  });
});


test("Firefox diagnostic: creating and resuming AudioContext inside the trusted click", async ({ page, browserName }) => {
  test.skip(browserName !== "firefox", "Focused diagnostic for Firefox audio output initialization.");
  await page.goto("/strata.html");
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.id = "create-resume-diagnostic";
    button.textContent = "Create and resume audio context";
    button.addEventListener("click", () => {
      const activation = navigator.userActivation;
      const context = new AudioContext();
      const snapshot = {
        stateAtCreation: context.state,
        activationActive: activation?.isActive ?? null,
        activationHasBeenActive: activation?.hasBeenActive ?? null,
        sampleRate: context.sampleRate,
        baseLatency: Number.isFinite(context.baseLatency) ? context.baseLatency : null,
        outputLatency: Number.isFinite(context.outputLatency) ? context.outputLatency : null
      };
      const states = [];
      context.addEventListener("statechange", () => states.push(context.state));
      button.dataset.snapshot = JSON.stringify(snapshot);
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) button.dataset.outcome = JSON.stringify({
          ...snapshot, stateAfter: context.state, states,
          resume: "pending-after-1500ms"
        });
      }, 1500);
      try {
        Promise.resolve(context.resume()).then(() => {
          settled = true;
          clearTimeout(timeout);
          button.dataset.outcome = JSON.stringify({
            ...snapshot, stateAfter: context.state, states, resume: "resolved"
          });
        }, error => {
          settled = true;
          clearTimeout(timeout);
          button.dataset.outcome = JSON.stringify({
            ...snapshot, stateAfter: context.state, states,
            resume: "rejected", error: String(error?.name || error)
          });
        });
      } catch (error) {
        settled = true;
        clearTimeout(timeout);
        button.dataset.outcome = JSON.stringify({
          ...snapshot, stateAfter: context.state, states,
          resume: "threw", error: String(error?.name || error)
        });
      }
      window.__createResumeDiagnosticContext = context;
    });
    document.body.append(button);
  });
  await page.getByRole("button", { name: "Create and resume audio context" }).click();
  await expect(page.locator("#create-resume-diagnostic")).toHaveAttribute("data-outcome", /.+/, { timeout: 3000 });
  const result = await page.locator("#create-resume-diagnostic").getAttribute("data-outcome");
  let outputs = [];
  try {
    outputs = await page.evaluate(async () => (await navigator.mediaDevices.enumerateDevices())
      .filter(device => device.kind === "audiooutput")
      .map(device => ({ kind: device.kind, labelPresent: Boolean(device.label) })));
  } catch (error) {
    outputs = [{ error: String(error?.name || error) }];
  }
  console.log("FIREFOX_AUDIO_CONTEXT_CREATE_RESUME_DIAGNOSTIC", result);
  console.log("FIREFOX_AUDIO_OUTPUT_DEVICES", JSON.stringify(outputs));
  await page.evaluate(async () => {
    const context = window.__createResumeDiagnosticContext;
    if (context && context.state !== "closed") await context.close();
  });
});
