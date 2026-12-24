import { test, expect } from "@playwright/test";

test("a rejected audio decode reports an import failure instead of engine ready", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "broken.wav",
    mimeType: "audio/wav",
    buffer: Buffer.from("not a valid WAV file")
  });

  await expect(page.locator("#engine-status")).toHaveText("IMPORT FEHLGESCHLAGEN");
  await expect(page.locator("#announcer")).toContainText("broken.wav:");
  await expect(page.locator("#announcer")).toContainText("Could not decode this audio file.");
  await expect(page.locator("#track-count")).toHaveText("00");
});

function createValidWav() {
  const sampleRate = 8000;
  const frameCount = 800;
  const dataBytes = frameCount * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);
  return buffer;
}

test("a mixed import batch announces both the successful and failed outcomes", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles([
    { name: "valid.wav", mimeType: "audio/wav", buffer: createValidWav() },
    { name: "broken.wav", mimeType: "audio/wav", buffer: Buffer.from("not a valid WAV file") }
  ]);

  await expect(page.locator("#engine-status")).toHaveText("IMPORT TEILWEISE FEHLGESCHLAGEN");
  await expect(page.locator("#track-count")).toHaveText("01");
  await expect(page.locator("#announcer")).toContainText("Import teilweise fehlgeschlagen: 1 importiert, 1 fehlgeschlagen.");
  await expect(page.locator("#announcer")).toContainText("broken.wav:");
});
