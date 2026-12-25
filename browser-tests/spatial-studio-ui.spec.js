import { test, expect } from "@playwright/test";

function makeWav() {
  const sampleRate = 48000;
  const frames = 144000;
  const buffer = Buffer.alloc(44 + frames * 2);
  buffer.write("RIFF", 0); buffer.writeUInt32LE(36 + frames * 2, 4);
  buffer.write("WAVE", 8); buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22); buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28); buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34); buffer.write("data", 36);
  buffer.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) buffer.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 4000), 44 + i * 2);
  return buffer;
}

async function expectPlaybackStarted(page) {
  await expect.poll(async () => {
    const title = await page.locator("#transport-title").textContent();
    const detail = await page.locator("#transport-detail").textContent();
    return title === "Wiedergabe nicht möglich" ? `${title}: ${detail}` : title;
  }).toBe("Wiedergabe läuft");
}

async function expectButtonStarted(page, selector) {
  await expect.poll(async () => {
    const button = page.locator(selector);
    if (await button.getAttribute("data-started") === "true") return "started";
    const error = await button.getAttribute("data-error");
    return error ? `start failed: ${error}` : "pending";
  }).toBe("started");
}

test("spatial studio imports a local source and supports keyboard, drag, mute and transport", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await expect(page.locator("#transport-title")).toHaveAttribute("role", "status");
  await expect(page.getByRole("heading", { name: "Spatial field" })).toBeVisible();
  await expect(page.getByText("Dein Raum ist noch leer.")).toBeVisible();

  await page.locator("#audio-files").setInputFiles({
    name: "orbit-fixture.wav",
    mimeType: "audio/wav",
    buffer: makeWav()
  });
  await expect(page.locator("#announcer")).toContainText("wurde importiert");
  const marker = page.getByRole("button", { name: /orbit-fixture, Position/ });
  await expect(marker).toBeVisible();
  await marker.focus();
  await page.keyboard.press("Enter");
  await expect(marker).toBeFocused();
  await expect(page.locator(".track-row")).toHaveCount(1);
  await expect(page.locator("#track-count")).toHaveText("01");

  await marker.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#source-x")).toHaveValue("0.03");
  await expect(page.locator("#position-readout")).toContainText("X 0.03");

  const box = await marker.boundingBox();
  const stage = await page.locator("#spatial-stage").boundingBox();
  expect(box).not.toBeNull();
  expect(stage).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.78, stage.y + stage.height * 0.32, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator("#source-x")).toHaveValue("0.56");
  await expect(page.locator("#source-y")).toHaveValue("0.36");

  await page.getByRole("checkbox", { name: "Quelle stummschalten" }).check();
  await expect(page.locator(".track-action[aria-pressed=true]")).toHaveCount(1);
  await page.getByRole("checkbox", { name: "Quelle stummschalten" }).uncheck();

  // Toggling the track-list mute button rebuilds its row; keyboard focus must
  // move to the replacement button so repeated Space presses remain usable.
  const trackMute = page.getByRole("button", { name: "orbit-fixture stummschalten" });
  await trackMute.focus();
  await page.keyboard.press("Space");
  const unmute = page.getByRole("button", { name: "orbit-fixture Stummschaltung aufheben" });
  await expect(unmute).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "orbit-fixture stummschalten" })).toBeFocused();

  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.getByRole("button", { name: "Wiedergabe pausieren" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe pausiert");
  await expect(page.getByRole("button", { name: "Wiedergabe fortsetzen" })).toBeEnabled();
  await page.locator("#timeline-scrub").evaluate((input) => { input.value = "0.1"; input.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect(page.locator("#timeline-current")).toHaveText("0:00");
  await page.getByRole("button", { name: "Wiedergabe fortsetzen" }).click();
  await expectPlaybackStarted(page);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");

  await page.locator("#motion-type").selectOption("linear");
  await expect(page.locator("#motion-type")).toHaveValue("linear");
  await expect(page.locator("#motion-targets")).toBeVisible();
  await page.locator("#motion-duration").fill("1");
  await page.locator("#motion-target-x").fill("-0.8");
  await page.locator("#motion-target-y").fill("0.36");
  await page.locator("#motion-target-z").fill("0");
  await page.getByRole("button", { name: "Bewegung übernehmen" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Bewegung konfiguriert");
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.waitForFunction(() => Number(document.querySelector("#source-x").value) < 0.4);
  const movingPosition = Number(await page.locator("#source-x").inputValue());
  expect(movingPosition).toBeLessThan(0.4);
  await page.getByRole("button", { name: "Wiedergabe pausieren" }).click();
  const frozenPosition = await page.locator("#source-x").inputValue();
  await page.waitForTimeout(120);
  await expect(page.locator("#source-x")).toHaveValue(frozenPosition);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect(page.locator("#source-x")).toHaveValue("0.56");

  // Orbit controls must preserve the selected plane and direction and move
  // the actual source on the matching axes, not only change the UI labels.
  await page.locator("#motion-type").selectOption("orbit");
  await expect(page.locator("#motion-orbit-controls")).toBeVisible();
  await page.locator("#motion-duration").fill("1");
  await page.locator("#motion-radius").fill("0.35");
  await page.locator("#motion-plane").selectOption("yz");
  await page.locator("#motion-clockwise").check();
  await page.getByRole("button", { name: "Bewegung übernehmen" }).click();
  await expect(page.locator("#motion-plane")).toHaveValue("yz");
  await expect(page.locator("#motion-clockwise")).toBeChecked();
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.waitForFunction(() => Number(document.querySelector("#source-z").value) < -0.2);
  expect(Number(await page.locator("#source-z").inputValue())).toBeLessThan(-0.2);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect.poll(async () => Number(await page.locator("#source-z").inputValue())).toBeCloseTo(0, 5);
  expect(pageErrors).toEqual([]);
});

test("studio keeps transport valid when a moving track and then the final track are removed", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles([
    { name: "steady.wav", mimeType: "audio/wav", buffer: makeWav() },
    { name: "moving.wav", mimeType: "audio/wav", buffer: makeWav() }
  ]);
  await expect(page.locator("#track-count")).toHaveText("02");

  await page.locator("#motion-type").selectOption("linear");
  await page.locator("#motion-duration").fill("1");
  await page.locator("#motion-target-x").fill("-0.8");
  await page.locator("#motion-target-y").fill("0");
  await page.locator("#motion-target-z").fill("0");
  await page.getByRole("button", { name: "Bewegung übernehmen" }).click();
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.waitForFunction(() => Number(document.querySelector("#source-x").value) < -0.1);

  await page.locator("#remove-source").click();
  await expect(page.locator("#track-count")).toHaveText("01");
  await expectPlaybackStarted(page);
  await expect(page.locator(".track-row")).toHaveCount(1);

  await page.locator("#remove-source").click();
  await expect(page.locator("#track-count")).toHaveText("00");
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");
  await expect(page.locator("#play-button")).toBeDisabled();
  expect(pageErrors).toEqual([]);
});

test("removing arrangement clips preserves keyboard focus", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "clip-focus-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await expect(page.locator(".clip-card")).toHaveCount(1);
  await page.locator("#add-clip").click();
  await expect(page.locator(".clip-card")).toHaveCount(2);

  const firstRemove = page.locator(".clip-card").first().getByRole("button", { name: /entfernen/ });
  await firstRemove.focus();
  await firstRemove.click();
  await expect(page.locator(".clip-card")).toHaveCount(1);
  await expect(page.locator(".clip-card").first().getByRole("button", { name: /entfernen/ })).toBeFocused();
  await expect(page.locator("#announcer")).toContainText("entfernt.");

  const lastRemove = page.locator(".clip-card").first().getByRole("button", { name: /entfernen/ });
  await lastRemove.focus();
  await lastRemove.click();
  await expect(page.locator(".clip-card")).toHaveCount(0);
  await expect(page.locator("#add-clip")).toBeFocused();
  await expect(page.locator("#announcer")).toContainText("entfernt.");
});

test("studio can seek near the end of a motion and finish playback cleanly", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "seek-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await page.locator("#motion-type").selectOption("linear");
  await page.locator("#motion-duration").fill("1");
  await page.locator("#motion-target-x").fill("-0.8");
  await page.locator("#motion-target-y").fill("0");
  await page.locator("#motion-target-z").fill("0");
  await page.getByRole("button", { name: "Bewegung übernehmen" }).click();
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);

  await page.locator("#timeline-scrub").evaluate(input => {
    input.value = "0.95";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.locator("#transport-title")).toHaveText("Position vorgemerkt");
  expect(Number(await page.locator("#source-x").inputValue())).toBeLessThan(-0.65);

  await page.getByRole("button", { name: "Wiedergabe fortsetzen" }).click();
  await expectPlaybackStarted(page);
  await page.locator("#timeline-scrub").evaluate(input => {
    input.value = "2.95";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.locator("#transport-title")).toHaveText("Position vorgemerkt");
  await page.getByRole("button", { name: "Wiedergabe fortsetzen" }).click();
  await expectPlaybackStarted(page);
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe abgeschlossen", { timeout: 1500 });
  expect(pageErrors).toEqual([]);
});



test("studio edits keyframe sequences, validates frames, and previews the shared motion model", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "keyframe-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await page.locator("#motion-type").selectOption("sequence");
  await expect(page.locator("#sequence-editor")).toBeVisible();
  await page.locator("#motion-duration").fill("2");
  await page.locator("#add-keyframe").click();
  await expect(page.locator(".keyframe-row")).toHaveCount(3);

  // Add then remove an intermediate point to exercise ordered CRUD.
  await page.locator("#add-keyframe").click();
  await expect(page.locator(".keyframe-row")).toHaveCount(4);
  await page.getByRole("button", { name: "Keyframe 3 entfernen" }).click();
  await expect(page.locator(".keyframe-row")).toHaveCount(3);
  await expect(page.locator(".keyframe-row").nth(2).locator('[data-field="time"]')).toBeFocused();
  await expect(page.locator("#announcer")).toHaveText("Keyframe 3 entfernt.");

  const middle = page.locator(".keyframe-row").nth(1);
  await middle.locator('[data-field="time"]').fill("1");
  await middle.locator('[data-field="x"]').fill("0.2");
  await middle.locator('[data-field="y"]').fill("0.3");
  await middle.locator('[data-field="z"]').fill("0.1");
  await page.locator(".keyframe-row").nth(2).locator('[data-field="time"]').fill("2");

  await middle.locator('[data-field="time"]').fill("0");
  await page.locator("#preview-sequence").click();
  await expect(page.locator("#sequence-error")).toContainText("strictly increasing");
  await middle.locator('[data-field="time"]').fill("1");
  await page.locator("#sequence-preview-time").fill("1");
  await page.locator("#preview-sequence").click();
  await expect.poll(async () => Number(await page.locator("#source-x").inputValue())).toBeCloseTo(0.2, 5);
  await expect.poll(async () => Number(await page.locator("#source-y").inputValue())).toBeCloseTo(0.3, 5);
  await expect.poll(async () => Number(await page.locator("#source-z").inputValue())).toBeCloseTo(0.1, 5);

  await page.locator("#apply-motion").click();
  await expect(page.locator("#transport-title")).toHaveText("Bewegung konfiguriert");
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.locator("#timeline-scrub").evaluate(input => {
    input.value = "1";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(page.locator("#transport-title")).toHaveText("Position vorgemerkt");
  await expect.poll(async () => Number(await page.locator("#source-x").inputValue())).toBeCloseTo(0.2, 5);
  await expect.poll(async () => Number(await page.locator("#source-y").inputValue())).toBeCloseTo(0.3, 5);
  expect(pageErrors).toEqual([]);
});


test("studio arranges multiple clips on one spatial track and plays the shared arrangement", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "arrangement-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await expect(page.locator(".arrangement-lane")).toHaveCount(1);
  await expect(page.getByRole("group", { name: "Timeline arrangement-fixture" })).toBeVisible();
  await expect(page.locator(".clip-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Clip hinzufügen" }).click();
  await expect(page.locator(".clip-card")).toHaveCount(2);
  await expect(page.locator(".clip-block")).toHaveCount(2);
  const second = page.locator(".clip-card").nth(1);
  await expect(second.locator('[data-field="timelineStart"]')).toHaveValue("3.25");
  await second.locator('[data-field="timelineStart"]').fill("1.5");
  await second.locator('[data-field="timelineStart"]').dispatchEvent("change");
  const leftPercent = await page.locator(".clip-block").nth(1).evaluate(node => Number.parseFloat(node.style.left));
  expect(leftPercent).toBeCloseTo(33.333, 2);
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await expect(page.locator("#transport-detail")).toContainText("2 Clip(s)");
  await page.getByRole("button", { name: "Wiedergabe pausieren" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe pausiert");
  await page.getByRole("button", { name: "Wiedergabe fortsetzen" }).click();
  await expectPlaybackStarted(page);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");
  await page.getByRole("button", { name: "clip-2 entfernen" }).click();
  await expect(page.locator(".clip-card")).toHaveCount(1);
  expect(pageErrors).toEqual([]);
});


test("studio supports pointer clip moves, trim handles, and keyboard trim controls", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "direct-edit-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  const card = page.locator(".clip-card").first();
  const start = card.locator('[data-field="timelineStart"]');
  await expect(start).toHaveValue("0");

  const block = page.locator(".clip-block").first();
  // Ensure the document and then the clip are scrolled into the visible viewport
  // before using Playwright's viewport-relative mouse coordinates.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await block.evaluate(element => element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
  const box = await block.boundingBox();
  const timeline = await block.locator("..").boundingBox();
  expect(box).not.toBeNull();
  expect(timeline).not.toBeNull();
  const geometry = await block.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const target = document.elementFromPoint(x, y);
    return {
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      viewport: { width: innerWidth, height: innerHeight, scrollY },
      target: target ? { tag: target.tagName, className: typeof target.className === "string" ? target.className : String(target.className) } : null,
      hitsClip: Boolean(target?.closest(".clip-block"))
    };
  });
  expect(geometry.hitsClip, JSON.stringify(geometry)).toBe(true);

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(block).toHaveClass(/is-dragging/);
  await page.mouse.move(box.x + box.width / 2 + timeline.width * 0.12, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  const movedStart = Number(await page.locator(".clip-card").first().locator('[data-field="timelineStart"]').inputValue());
  expect(movedStart).toBeGreaterThan(0.1);

  const sourceOut = card.locator('[data-field="sourceOut"]');
  const beforeTrim = Number(await sourceOut.inputValue());
  const rightHandle = page.getByRole("button", { name: "clip-1 Ende trimmen" });
  await rightHandle.focus();
  await page.keyboard.press("ArrowLeft");
  const afterKeyboardTrim = Number(await card.locator('[data-field="sourceOut"]').inputValue());
  expect(afterKeyboardTrim).toBeLessThan(beforeTrim);

  const freshRightHandle = page.getByRole("button", { name: "clip-1 Ende trimmen" });
  const handleBox = await freshRightHandle.boundingBox();
  const laneBox = await page.locator(".clip-timeline").first().boundingBox();
  const oldOut = Number(await card.locator('[data-field="sourceOut"]').inputValue());
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + handleBox.width / 2 - laneBox.width * 0.05, handleBox.y + handleBox.height / 2, { steps: 4 });
  await page.mouse.up();
  const draggedOut = Number(await page.locator(".clip-card").first().locator('[data-field="sourceOut"]').inputValue());
  expect(draggedOut).toBeLessThan(oldOut);
  expect(pageErrors).toEqual([]);
});


test("studio safely applies clip additions and removals requested during playback", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles([
    { name: "structure-a.wav", mimeType: "audio/wav", buffer: makeWav() },
    { name: "structure-b.wav", mimeType: "audio/wav", buffer: makeWav() }
  ]);
  await expect(page.locator("#track-count")).toHaveText("02");
  await expect(page.locator(".arrangement-lane")).toHaveCount(2);
  await expect(page.locator(".clip-card")).toHaveCount(2);

  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);

  // The editor deliberately stops and cleans up transport before changing
  // the clip graph, rather than mutating a live scheduled arrangement.
  await page.locator("#add-clip").click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");
  await expect(page.locator(".clip-card")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "clip-3 entfernen" })).toBeVisible();

  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.getByRole("button", { name: "clip-3 entfernen" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");
  await expect(page.locator(".clip-card")).toHaveCount(2);

  // The arrangement remains playable after both structural edits.
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect(page.locator("#transport-title")).toHaveText("Wiedergabe gestoppt");
  expect(pageErrors).toEqual([]);
});

test("studio renders cached clip waveforms and a live master peak meter", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await expect(page.locator("#master-meter")).toHaveAttribute("aria-valuenow", "-60");
  await page.locator("#audio-files").setInputFiles({
    name: "meter-waveform-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  const waveform = page.locator(".clip-waveform");
  await expect(waveform).toHaveCount(1);
  const renderedPixels = await waveform.evaluate(canvas => {
    const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let visible = 0;
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 0) visible += 1;
    return visible;
  });
  expect(renderedPixels).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Alle Spuren abspielen" }).click();
  await expectPlaybackStarted(page);
  await expect.poll(async () => Number(await page.locator("#master-meter").getAttribute("aria-valuenow"))).toBeGreaterThan(-60);
  await page.getByRole("button", { name: "Wiedergabe pausieren" }).click();
  await expect(page.locator("#master-meter")).toHaveAttribute("aria-valuenow", "-60");
  await page.getByRole("button", { name: "Wiedergabe fortsetzen" }).click();
  await expect.poll(async () => Number(await page.locator("#master-meter").getAttribute("aria-valuenow"))).toBeGreaterThan(-60);
  await page.getByRole("button", { name: "Wiedergabe stoppen" }).click();
  await expect(page.locator("#master-meter")).toHaveAttribute("aria-valuenow", "-60");
  expect(pageErrors).toEqual([]);
});

test("waveform module bounds its per-buffer cache in Chromium", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  const result = await page.evaluate(async () => {
    const { waveformPeaks } = await import("/spatial-audio/core/waveform.js");
    const samples = Float32Array.from({ length: 200 }, (_, index) => Math.sin(index));
    const buffer = {
      duration: 2, length: 200, sampleRate: 100, numberOfChannels: 1,
      getChannelData() { return samples; }
    };
    const first = waveformPeaks(buffer, { sourceIn: 0, sourceOut: 0.5, buckets: 8 });
    for (let index = 1; index <= 64; index++) {
      const start = index / 100;
      waveformPeaks(buffer, { sourceIn: start, sourceOut: start + 0.5, buckets: 8 });
    }
    const refreshed = waveformPeaks(buffer, { sourceIn: 0, sourceOut: 0.5, buckets: 8 });
    return { evicted: first !== refreshed, peak: Math.max(...refreshed) };
  });
  expect(result.evicted).toBe(true);
  expect(result.peak).toBeGreaterThan(0);
});


test("studio exports the current spatial arrangement as a local stereo PCM16 WAV and revokes its download URL", async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateObjectURL = URL.createObjectURL.bind(URL);
    const nativeRevokeObjectURL = URL.revokeObjectURL.bind(URL);
    window.__successfulDownloadAudit = { created: [], revoked: [] };
    URL.createObjectURL = blob => {
      const url = nativeCreateObjectURL(blob);
      window.__successfulDownloadAudit.created.push(url);
      return url;
    };
    URL.revokeObjectURL = url => {
      window.__successfulDownloadAudit.revoked.push(url);
      nativeRevokeObjectURL(url);
    };
  });

  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await expect(page.locator("#export-mix")).toBeDisabled();
  await page.locator("#audio-files").setInputFiles({
    name: "export-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  const button = page.locator("#export-mix");
  await expect(button).toBeEnabled();
  const downloadPromise = page.waitForEvent("download");
  await button.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orbit-spatial-mix.wav");
  expect(await download.failure()).toBeNull();
  await expect(page.locator("#transport-title")).toHaveText("Stereo-WAV exportiert");
  await expect(page.locator("#transport-detail")).toContainText("48000 Hz · PCM 16 Bit · HRTF");
  await expect.poll(async () => page.evaluate(() => window.__successfulDownloadAudit.revoked.length)).toBe(1);
  const audit = await page.evaluate(() => window.__successfulDownloadAudit);
  expect(audit.created).toHaveLength(1);
  expect(audit.revoked).toEqual(audit.created);
  await expect(page.locator('a[download="orbit-spatial-mix.wav"]')).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});



test("studio supports consecutive exports and revokes each download URL independently", async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateObjectURL = URL.createObjectURL.bind(URL);
    const nativeRevokeObjectURL = URL.revokeObjectURL.bind(URL);
    window.__repeatExportAudit = { created: [], revoked: [] };
    URL.createObjectURL = blob => {
      const url = nativeCreateObjectURL(blob);
      window.__repeatExportAudit.created.push(url);
      return url;
    };
    URL.revokeObjectURL = url => {
      window.__repeatExportAudit.revoked.push(url);
      nativeRevokeObjectURL(url);
    };
  });

  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "repeat-export-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });

  const button = page.locator("#export-mix");
  for (let index = 0; index < 2; index += 1) {
    await expect(button).toBeEnabled();
    const downloadPromise = page.waitForEvent("download");
    await button.click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("orbit-spatial-mix.wav");
    expect(await download.failure()).toBeNull();
    await expect(page.locator("#transport-title")).toHaveText("Stereo-WAV exportiert");
  }

  await expect.poll(async () => page.evaluate(() => window.__repeatExportAudit.revoked.length)).toBe(2);
  const audit = await page.evaluate(() => window.__repeatExportAudit);
  expect(audit.created).toHaveLength(2);
  expect(new Set(audit.created).size).toBe(2);
  expect(audit.revoked).toEqual(audit.created);
  await expect(page.locator('a[download="orbit-spatial-mix.wav"]')).toHaveCount(0);
  await expect(button).toBeEnabled();
});

test("studio recovers after offline rendering fails and allows a later export", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeOfflineAudioContext = window.OfflineAudioContext;
    let failNextRender = true;
    window.OfflineAudioContext = function (...args) {
      if (failNextRender) {
        failNextRender = false;
        throw new Error("Injected offline renderer failure");
      }
      return new NativeOfflineAudioContext(...args);
    };
    window.OfflineAudioContext.prototype = NativeOfflineAudioContext.prototype;
  });

  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "export-recovery-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });

  const button = page.locator("#export-mix");
  await expect(button).toBeEnabled();
  await button.click();

  await expect(page.locator("#transport-title")).toHaveText("Export nicht möglich");
  await expect(page.locator("#transport-detail")).toContainText("Injected offline renderer failure");
  await expect(page.locator("#announcer")).toContainText("Stereo-Export fehlgeschlagen");
  await expect(button).toBeEnabled();

  const downloadPromise = page.waitForEvent("download");
  await button.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("orbit-spatial-mix.wav");
  expect(await download.failure()).toBeNull();
  await expect(page.locator("#transport-title")).toHaveText("Stereo-WAV exportiert");
  await expect(button).toBeEnabled();
});


test("studio cleans up a failed download anchor and revokes its object URL", async ({ page }) => {
  await page.addInitScript(() => {
    const nativeCreateObjectURL = URL.createObjectURL.bind(URL);
    const nativeRevokeObjectURL = URL.revokeObjectURL.bind(URL);
    const nativeSetTimeout = window.setTimeout.bind(window);
    window.__downloadAudit = { created: [], revoked: [] };
    URL.createObjectURL = blob => {
      const url = nativeCreateObjectURL(blob);
      window.__downloadAudit.created.push(url);
      return url;
    };
    URL.revokeObjectURL = url => {
      window.__downloadAudit.revoked.push(url);
      nativeRevokeObjectURL(url);
    };
    HTMLAnchorElement.prototype.click = function () {
      if (this.hasAttribute("download")) throw new Error("Injected download click failure");
    };
    window.setTimeout = (callback, delay, ...args) => {
      if (delay === 1500) {
        callback(...args);
        return 0;
      }
      return nativeSetTimeout(callback, delay, ...args);
    };
  });

  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "download-cleanup-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });

  const button = page.locator("#export-mix");
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.locator("#transport-title")).toHaveText("Export nicht möglich");
  await expect(page.locator("#transport-detail")).toContainText("Injected download click failure");
  await expect(button).toBeEnabled();
  await expect(page.locator('a[download="orbit-spatial-mix.wav"]')).toHaveCount(0);

  const audit = await page.evaluate(() => window.__downloadAudit);
  expect(audit.created).toHaveLength(1);
  expect(audit.revoked).toEqual(audit.created);
});


test("spatial listener indicator exposes its accessible image name", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await expect(page.getByRole("img", { name: "Hörposition" })).toBeVisible();
});

test("keyboard source movement updates its accessible name without a live coordinate stream", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "keyboard-position-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  const marker = page.locator(".source-marker");
  await expect(marker).toBeVisible();
  await expect(page.locator("#position-readout")).toHaveAttribute("aria-live", "off");
  await marker.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => marker.getAttribute("aria-label")).toContain("Position X 0.03, Y 0.00");
});


test("studio stage heading remains usable without horizontal overflow on narrow phones", async ({ page }) => {
  for (const width of [320, 360, 375, 414]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/spatial-audio/index.html");
    const layout = await page.evaluate(() => {
      const heading = document.querySelector(".stage-panel > .panel-heading");
      const title = heading.querySelector("h1");
      const mode = heading.querySelector(".mode-control");
      const headingRect = heading.getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      const modeRect = mode.getBoundingClientRect();
      const overflow = [...document.querySelectorAll("body *")].map(element => {
        const rect = element.getBoundingClientRect();
        return { tag: element.tagName, className: typeof element.className === "string" ? element.className : "", id: element.id, right: rect.right };
      }).filter(item => item.right > document.documentElement.clientWidth + 1).slice(0, 8);
      return {
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        headingRight: headingRect.right,
        titleRight: titleRect.right,
        modeLeft: modeRect.left,
        modeRight: modeRect.right,
        titleBottom: titleRect.bottom,
        modeRectTop: modeRect.top,
        overflow
      };
    });
    expect(layout.documentWidth, JSON.stringify(layout)).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.modeRectTop, JSON.stringify(layout)).toBeGreaterThanOrEqual(layout.titleBottom);
    expect(layout.modeRight, JSON.stringify(layout)).toBeLessThanOrEqual(layout.headingRight);
  }
});


test("studio returns keyboard focus to import when the final source is removed", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "focus-removal-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await expect(page.locator("#track-count")).toHaveText("01");
  const remove = page.locator("#remove-source");
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#empty-state")).toBeVisible();
  await expect(page.locator("#import-button")).toBeFocused();
  expect(pageErrors).toEqual([]);
});


test("clip keyboard edits preserve focus after the arrangement rerenders", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "clip-edit-focus-fixture.wav", mimeType: "audio/wav", buffer: makeWav()
  });
  await expect(page.locator(".clip-card")).toHaveCount(1);

  const rightHandle = page.getByRole("button", { name: "clip-1 Ende trimmen" });
  await rightHandle.focus();
  await page.keyboard.press("ArrowLeft");
  const refreshedHandle = page.getByRole("button", { name: "clip-1 Ende trimmen" });
  await expect(refreshedHandle).toBeFocused();

  const start = page.locator(".clip-card").first().locator('[data-field="timelineStart"]');
  await start.focus();
  await start.fill("0.5");
  await start.press("Enter");
  const refreshedStart = page.locator(".clip-card").first().locator('[data-field="timelineStart"]');
  await expect(refreshedStart).toHaveValue("0.5");
  await expect(refreshedStart).toBeFocused();

  const sourceOut = page.locator(".clip-card").first().locator('[data-field="sourceOut"]');
  await sourceOut.focus();
  await sourceOut.fill("999");
  await sourceOut.press("Enter");
  const refreshedSourceOut = page.locator(".clip-card").first().locator('[data-field="sourceOut"]');
  await expect(refreshedSourceOut).toBeFocused();
  await expect(page.locator("#announcer")).toContainText("Clip ungültig:");
});
