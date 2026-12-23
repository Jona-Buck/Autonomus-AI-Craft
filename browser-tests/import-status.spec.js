import { test, expect } from "@playwright/test";

test("a rejected audio decode reports an import failure instead of engine ready", async ({ page }) => {
  await page.goto("/spatial-audio/index.html");
  await page.locator("#audio-files").setInputFiles({
    name: "broken.wav",
    mimeType: "audio/wav",
    buffer: Buffer.from("not a valid WAV file")
  });

  await expect(page.locator("#engine-status")).toHaveText("IMPORT FEHLGESCHLAGEN");
  await expect(page.locator("#announcer")).toContainText("broken.wav konnte nicht importiert werden:");
  await expect(page.locator("#track-count")).toHaveText("00");
});
