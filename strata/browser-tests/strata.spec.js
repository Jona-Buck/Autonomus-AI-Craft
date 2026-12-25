import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/strata.html");
  await expect(page.locator("#status")).toContainText("Generated seed 481516");
  await expect(page.locator("#terrain")).toBeVisible();
});

test("exposes accessible names for every interactive control", async ({ page }) => {
  await expect(page.getByRole("link", { name: "STRATA home" })).toBeVisible();
  await expect(page.getByRole("spinbutton", { name: "Landscape seed" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Random seed" })).toBeVisible();
  await expect(page.getByRole("slider", { name: /Terrain scale/ })).toBeVisible();
  await expect(page.getByRole("slider", { name: /Detail layers/ })).toBeVisible();
  await expect(page.getByRole("slider", { name: /Water droplets/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Run erosion/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset to original terrain" })).toBeVisible();
  const layerGroup = page.getByRole("group", { name: "Map layer" });
  await expect(layerGroup.getByRole("button", { name: "HEIGHT" })).toBeVisible();
  await expect(layerGroup.getByRole("button", { name: "SLOPE" })).toBeVisible();
  await expect(layerGroup.getByRole("button", { name: "FLOW" })).toBeVisible();
  await expect(page.locator("#terrain")).toBeVisible();
  await expect(page.locator("#terrain")).toHaveAttribute("aria-label", /Interactive terrain map/);
  await expect(page.getByRole("button", { name: "EXPORT PNG" })).toBeVisible();
});

test("exposes the terrain workspace as a named region landmark", async ({ page }) => {
  const region = page.getByRole("region", { name: "Terrain visualization" });
  await expect(region).toBeVisible();
  await expect(region.locator("#terrain")).toBeVisible();
  await expect(region.locator("#terrain")).toHaveAttribute("aria-label", /Interactive terrain map/);
});

test("renders a non-empty terrain canvas and initial diagnostics", async ({ page }) => {
  const pixels = await page.locator("#terrain").evaluate(canvas => {
    const ctx = canvas.getContext("2d");
    return [...ctx.getImageData(0, 0, canvas.width, canvas.height).data.slice(0, 64)];
  });
  expect(pixels.some(value => value !== 0)).toBeTruthy();
  await expect(page.locator("#range")).not.toHaveText("—");
  await expect(page.locator("#mean")).not.toHaveText("—");
});

test("switches diagnostic layers and keeps pressed state synchronized", async ({ page }) => {
  await page.getByRole("button", { name: "SLOPE" }).click();
  await expect(page.locator("#layer-title")).toHaveText("Slope magnitude");
  await expect(page.getByRole("button", { name: "SLOPE" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "FLOW" }).click();
  await expect(page.locator("#layer-title")).toHaveText("D8 flow accumulation");
});

test("rejects an invalid seed without replacing the current terrain", async ({ page }) => {
  const before = await page.locator("#terrain").evaluate(c => c.toDataURL());
  await page.locator("#seed").fill("4294967296");
  await page.locator("#seed").dispatchEvent("change");
  await expect(page.locator("#seed")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#status")).toContainText("Generated seed 481516");
  await expect(page.locator("#seed-error")).toContainText("previous terrain is preserved");
  const after = await page.locator("#terrain").evaluate(c => c.toDataURL());
  expect(after).toBe(before);
});

test("regenerates valid seeds and updates the reported seed", async ({ page }) => {
  await page.locator("#seed").fill("12345");
  await page.locator("#seed").dispatchEvent("change");
  await expect(page.locator("#status")).toContainText("Generated seed 12345");
  await expect(page.locator("#seed")).not.toHaveAttribute("aria-invalid", "true");
});

test("runs erosion and reset restores the original terrain", async ({ page }) => {
  const before = await page.locator("#terrain").evaluate(c => c.toDataURL());
  await page.getByRole("button", { name: /Run erosion/ }).click();
  await expect(page.locator("#status")).toContainText("Completed 6,000 droplets", { timeout: 20_000 });
  await expect(page.locator("#drift")).not.toHaveText("—");
  await page.getByRole("button", { name: "Reset to original terrain" }).click();
  await expect(page.locator("#status")).toHaveText("Restored original terrain.");
  expect(await page.locator("#terrain").evaluate(c => c.toDataURL())).toBe(before);
});

test("exports the visible layer as a PNG download", async ({ page }) => {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("strata-481516-elevation.png");
});

test("remains within the viewport on a narrow mobile screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#terrain")).toBeVisible();
  const dimensions = await page.locator("body").evaluate(el => ({
    scroll: el.scrollWidth,
    client: el.clientWidth
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client + 1);
});

test("terrain samples can be inspected with the keyboard", async ({ page }) => {
  const map = page.locator("#terrain");
  await expect(map).toHaveAttribute("tabindex", "0");
  await expect(page.locator("#terrain-help")).toContainText("arrow keys");
  await map.focus();
  const before = await map.getAttribute("aria-label");
  await page.keyboard.press("ArrowRight");
  const after = await map.getAttribute("aria-label");
  expect(after).not.toBe(before);
  await expect(page.locator("#coordinates")).toContainText("X 129 / Y 128");
  await expect(page.locator("#terrain-announcement")).toContainText("X 129 / Y 128");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.locator("#coordinates")).toContainText("X 129 / Y 138");
  await page.keyboard.press("Home");
  await expect(page.locator("#coordinates")).toContainText("X 128 / Y 128");
});

test("associates seed validation feedback with the seed field and clears it on correction", async ({ page }) => {
  const seed = page.locator("#seed");
  await expect(seed).toHaveAttribute("aria-describedby", "seed-help seed-error");
  await seed.fill("4294967296");
  await seed.dispatchEvent("change");
  await expect(seed).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#seed-error")).toContainText("Seed must be an integer");
  await expect(page.locator("#seed-error")).toBeVisible();
  await seed.fill("481517");
  await seed.dispatchEvent("change");
  await expect(seed).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#seed-error")).toBeHidden();
});

test("rejects an empty seed instead of silently treating it as zero", async ({ page }) => {
  const seed = page.locator("#seed");
  const before = await page.locator("#terrain").evaluate(c => c.toDataURL());
  await seed.fill("");
  await seed.dispatchEvent("change");
  await expect(seed).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#seed-error")).toContainText("Enter a seed");
  expect(await page.locator("#terrain").evaluate(c => c.toDataURL())).toBe(before);
});

test("keeps a logical tab order across simulation controls, layers, map, and export", async ({ page }) => {
  const expected = [
    { id: "seed" }, { id: "random-seed" }, { id: "scale" },
    { id: "octaves" }, { id: "droplets" }, { id: "erode" },
    { id: "reset" }, { layer: "elevation" }, { layer: "slope" },
    { layer: "flow" }, { id: "terrain" }, { id: "export" }
  ];
  await page.locator(".brand").focus();
  for (const target of expected) {
    await page.keyboard.press("Tab");
    const active = page.locator(":focus");
    if (target.id) await expect(active).toHaveAttribute("id", target.id);
    else await expect(active).toHaveAttribute("data-layer", target.layer);
  }
  await expect(page.locator("#terrain")).toHaveAttribute("aria-describedby", "terrain-help");
  await expect(page.locator("#seed")).toHaveAttribute("aria-describedby", "seed-help seed-error");
});

test("renders at the device pixel ratio and keeps the logical terrain resolution", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  try {
    await page.goto("http://127.0.0.1:4173/strata.html");
    await expect(page.locator("#status")).toContainText("Generated seed 481516");
    const dimensions = await page.locator("#terrain").evaluate(canvas => ({
      backingWidth: canvas.width,
      backingHeight: canvas.height,
      cssWidth: canvas.getBoundingClientRect().width,
      ratio: window.devicePixelRatio
    }));
    expect(dimensions.ratio).toBe(2);
    expect(dimensions.backingWidth).toBe(Math.round(dimensions.cssWidth * 2));
    expect(dimensions.backingHeight).toBe(Math.round(dimensions.cssWidth * 2));
    expect(dimensions.backingWidth).toBeGreaterThan(256);
    const pixels = await page.locator("#terrain").evaluate(canvas => {
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      return data.some((value, index) => index % 4 !== 3 && value !== 0);
    });
    expect(pixels).toBeTruthy();
  } finally {
    await context.close();
  }
});

test("shows a visible focus indicator through the complete keyboard tab sequence", async ({ page }) => {
  const sequence = [
    "#seed", "#random-seed", "#scale", "#octaves", "#droplets",
    "#erode", "#reset", ".layer[data-layer='elevation']",
    ".layer[data-layer='slope']", ".layer[data-layer='flow']", "#terrain", "#export"
  ];
  await page.locator(".brand").focus();
  for (const selector of sequence) {
    await page.keyboard.press("Tab");
    const element = page.locator(selector);
    await expect(element).toBeFocused();
    const outline = await element.evaluate(node => {
      const style = getComputedStyle(node);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth), color: style.outlineColor };
    });
    expect(outline.style).toBe("solid");
    expect(outline.width).toBeGreaterThanOrEqual(2);
    expect(outline.color).not.toBe("rgba(0, 0, 0, 0)");
  }
});

test("shows a high-contrast focus indicator on the STRATA home link", async ({ page }) => {
  await page.keyboard.press("Tab");
  const brand = page.locator(".brand");
  await expect(brand).toBeFocused();
  const focus = await brand.evaluate(element => {
    const style = getComputedStyle(element);
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
      outlineColor: style.outlineColor
    };
  });
  expect(focus.outlineStyle).toBe("solid");
  expect(focus.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(focus.outlineColor).toBe("rgb(213, 141, 98)");
});

test("updates the Canvas backing store after a responsive viewport resize", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.locator("#terrain").evaluate(canvas =>
    canvas.width === Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio)
  )).toBeTruthy();
  const dimensions = await page.locator("#terrain").evaluate(canvas => ({
    backing: canvas.width,
    css: canvas.getBoundingClientRect().width,
    ratio: window.devicePixelRatio
  }));
  expect(dimensions.backing).toBe(Math.round(dimensions.css * dimensions.ratio));
});

test("rebuilds the high-DPI backing store when device pixel ratio changes", async ({ page }) => {
  const canvas = page.locator("#terrain");
  const initial = await canvas.evaluate(node => ({
    width: node.width,
    css: node.getBoundingClientRect().width
  }));
  await page.evaluate(() => {
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, value: 3 });
    window.dispatchEvent(new Event("resize"));
  });
  await expect.poll(() => canvas.evaluate(node => node.width)).toBe(Math.round(initial.css * 3));
  const exported = await canvas.evaluate(async node => {
    const image = new Image();
    image.src = node.toDataURL("image/png");
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  });
  expect(exported.width).toBe(Math.round(initial.css * 3));
  expect(exported.height).toBe(Math.round(initial.css * 3));
  expect(exported.width).toBeGreaterThan(initial.width);
});

test("does not announce pointer tracking but announces keyboard inspection", async ({ page }) => {
  const map = page.locator("#terrain");
  const announcement = page.locator("#terrain-announcement");
  await expect(announcement).toHaveText("");
  const box = await map.boundingBox();
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.25);
  await expect(page.locator("#coordinates")).toContainText("X 192 / Y 64");
  await expect(announcement).toHaveText("");
  await map.focus();
  await page.keyboard.press("Home");
  await expect(announcement).toContainText("X 128 / Y 128");
  await page.keyboard.press("ArrowRight");
  await expect(announcement).toContainText("X 129 / Y 128");
});

test("keeps essential control boundaries above 3:1 non-text contrast", async ({ page }) => {
  const readColors = element => {
    const style = getComputedStyle(element);
    const toRgba = color => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    return { border: toRgba(style.borderTopColor), background: toRgba(style.backgroundColor) };
  };
  const luminance = ([r, g, b]) => {
    const channels = [r, g, b].map(value => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const contrast = (foreground, background) => {
    const alpha = foreground[3] / 255;
    const rendered = foreground.slice(0, 3).map((value, index) =>
      value * alpha + background[index] * (1 - alpha)
    );
    const a = luminance(rendered);
    const b = luminance(background);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };

  const seedColors = await page.locator("#seed").evaluate(readColors);
  const activeLayerColors = await page.locator(".layer.active").evaluate(readColors);

  expect(contrast(seedColors.border, seedColors.background)).toBeGreaterThanOrEqual(3);
  expect(contrast(activeLayerColors.border, activeLayerColors.background)).toBeGreaterThanOrEqual(3);
});


test("checks focus-ring contrast during keyboard navigation", async ({ page }) => {
  const targets = [
    "#seed", "#random-seed", "#scale", "#octaves", "#droplets",
    "#erode", "#reset", ".layer[data-layer='elevation']",
    ".layer[data-layer='slope']", ".layer[data-layer='flow']",
    "#terrain", "#export"
  ];
  const result = [];
  // Enter keyboard modality, then visit each target through the real Tab sequence.
  await page.locator(".brand").focus();
  for (const selector of targets) {
    await page.keyboard.press("Tab");
    const element = page.locator(selector);
    await expect(element).toBeFocused();
    const metrics = await element.evaluate(node => {
      const colorPixel = color => {
        const sample = document.createElement("canvas");
        sample.width = sample.height = 1;
        const ctx = sample.getContext("2d", { willReadFrequently: true });
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      };
      const composite = (front, back) => {
        const a = front[3] / 255;
        // The previously composited surface is opaque RGB (three channels).
        const ba = (back[3] ?? 255) / 255;
        const outA = a + ba * (1 - a);
        return front.slice(0, 3).map((v, i) =>
          outA ? (v * a + back[i] * ba * (1 - a)) / outA : 0
        );
      };
      const luminance = rgb => {
        const c = rgb.map(v => v / 255).map(v =>
          v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        );
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      const style = getComputedStyle(node);
      const surface = node.closest(".controls, .visual-panel, .canvas-wrap, footer");
      const surfaceStyle = surface ? getComputedStyle(surface) : getComputedStyle(document.body);
      const bodyColor = colorPixel(getComputedStyle(document.body).backgroundColor);
      const surfaceColor = colorPixel(surfaceStyle.backgroundColor);
      const renderedSurface = composite(surfaceColor, bodyColor);
      const ring = colorPixel(style.outlineColor);
      const ringColor = composite(ring, renderedSurface);
      const a = luminance(ringColor);
      const b = luminance(renderedSurface.slice(0, 3));
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      };
    });
    result.push({ selector, ...metrics });
  }
  for (const item of result) {
    expect(item.outlineStyle, item.selector).toBe("solid");
    expect(item.outlineWidth, item.selector).toBeGreaterThanOrEqual(2);
    expect(item.ratio, item.selector).toBeGreaterThanOrEqual(3);
  }
});


test("exports the full high-DPI backing store after responsive resize", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 900, height: 900 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();
  const readPngSize = async download => {
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const bytes = await readFile(filePath);
    expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  };

  try {
    await page.goto("http://127.0.0.1:4173/strata.html");
    await expect(page.locator("#status")).toContainText("Generated seed 481516");
    const exportAtCurrentSize = async () => {
      const expected = await page.locator("#terrain").evaluate(canvas => ({
        width: canvas.width,
        height: canvas.height
      }));
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "EXPORT PNG" }).click();
      const actual = await readPngSize(await downloadPromise);
      expect(actual).toEqual(expected);
      expect(actual.width).toBeGreaterThan(256);
      expect(actual.height).toBeGreaterThan(256);
    };

    await exportAtCurrentSize();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => page.locator("#terrain").evaluate(canvas =>
      canvas.width === Math.round(canvas.getBoundingClientRect().width * window.devicePixelRatio)
    )).toBeTruthy();
    await exportAtCurrentSize();
  } finally {
    await context.close();
  }
});

test("keeps text contrast above 4.5:1 on the solid diagnostic and action surfaces", async ({ page }) => {
  const pairs = [
    { selector: "#range", surface: "parent" },
    { selector: "#mean", surface: "parent" },
    { selector: "#max-flow", surface: "parent" },
    { selector: "#drift", surface: "parent" },
    { selector: ".readouts strong", surface: "parent" },
    { selector: ".readouts span", surface: "parent" },
    { selector: ".map-caption span", surface: "parent" },
    { selector: "#erode", surface: "self" },
    { selector: "#reset", surface: "self" },
    { selector: "#random-seed", surface: "self" },
    { selector: ".layer.active", surface: "self" }
  ];
  const results = [];
  for (const pair of pairs) {
    const ratios = await page.locator(pair.selector).evaluateAll((elements, surfaceMode) => Promise.all(elements.map(element => {
      const backgroundElement = surfaceMode === "self" ? element : element.parentElement;
      const parse = color => {
        const sample = document.createElement("canvas");
        sample.width = sample.height = 1;
        const context = sample.getContext("2d", { willReadFrequently: true });
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const foreground = parse(getComputedStyle(element).color);
      const background = parse(getComputedStyle(backgroundElement).backgroundColor);
      if (foreground[3] !== 255 || background[3] !== 255) {
        return { ratio: 0, foregroundAlpha: foreground[3], backgroundAlpha: background[3] };
      }
      const luminance = rgba => {
        const channels = rgba.slice(0, 3).map(value => value / 255).map(value =>
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
        );
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      };
      const a = luminance(foreground);
      const b = luminance(background);
      return { ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), foreground: getComputedStyle(element).color, background: getComputedStyle(backgroundElement).backgroundColor };
    })), pair.surface);
    results.push(...ratios.map((ratio, index) => ({ selector: pair.selector, index, ...ratio })));
  }
  for (const result of results) {
    expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5);
  }
});

test("keeps muted hero text readable at the brightest hero-gradient stop", async ({ page }) => {
  const result = await page.locator(".top-meta").evaluate(element => {
    const css = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const parse = color => {
      const sample = document.createElement("canvas");
      sample.width = sample.height = 1;
      const context = sample.getContext("2d", { willReadFrequently: true });
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = rgba => {
      const channels = rgba.slice(0, 3).map(value => value / 255).map(value =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      );
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const foreground = parse(getComputedStyle(element).color);
    const gradientStop = parse(css.getPropertyValue("--glow").trim());
    const ratio = (Math.max(luminance(foreground), luminance(gradientStop)) + 0.05) /
      (Math.min(luminance(foreground), luminance(gradientStop)) + 0.05);
    return {
      ratio,
      usesGradientToken: body.backgroundImage.includes(`rgb(${gradientStop.slice(0, 3).join(", ")})`),
      foreground: getComputedStyle(element).color,
      gradientStop: css.getPropertyValue("--glow").trim()
    };
  });
  expect(result.usesGradientToken).toBeTruthy();
  expect(result.ratio, JSON.stringify(result)).toBeGreaterThanOrEqual(4.5);
});

test("checks muted explanatory text against its rendered solid and gradient surfaces", async ({ page }) => {
  const result = await page.evaluate(() => {
    const luminance = color => {
      const sample = document.createElement("canvas");
      sample.width = sample.height = 1;
      const ctx = sample.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      const linear = [r, g, b].map(value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const ratio = (foreground, background) => {
      const a = luminance(foreground), b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const notes = [...document.querySelectorAll(".controls .note")].map(element => ({
      color: getComputedStyle(element).color,
      surface: getComputedStyle(element.closest(".controls")).backgroundColor
    }));
    const intro = document.querySelector(".intro-copy");
    const introColor = getComputedStyle(intro).color;
    const root = getComputedStyle(document.documentElement);
    const gradientStops = [root.getPropertyValue("--bg").trim(), root.getPropertyValue("--glow").trim()];
    return {
      notes: notes.map(item => ({ ratio: ratio(item.color, item.surface), ...item })),
      intro: gradientStops.map(stop => ({ stop, ratio: ratio(introColor, stop) }))
    };
  });
  for (const note of result.notes) expect(note.ratio, JSON.stringify(note)).toBeGreaterThanOrEqual(4.5);
  for (const stop of result.intro) expect(stop.ratio, JSON.stringify(stop)).toBeGreaterThanOrEqual(4.5);
});


test("checks muted copy against the composited translucent panels", async ({ page }) => {
  const result = await page.evaluate(() => {
    const parse = value => {
      const match = value.match(/[\d.]+/g);
      return match ? match.slice(0, 3).map(Number) : null;
    };
    const composite = (front, back, alpha) =>
      front.map((channel, index) => Math.round(channel * alpha + back[index] * (1 - alpha)));
    const luminance = color => {
      const channels = color.map(value => value / 255).map(value =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      );
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const ratio = (a, b) => {
      const first = luminance(a), second = luminance(b);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const root = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const panel = parse(getComputedStyle(document.querySelector(".controls")).backgroundColor);
    const panelAlpha = Number(getComputedStyle(document.querySelector(".controls")).backgroundColor.match(/,\s*([\d.]+)\s*\)/)?.[1]);
    const backgroundEndpoints = [root.getPropertyValue("--bg").trim(), root.getPropertyValue("--glow").trim()].map(value => {
      const hex = value.replace("#", "");
      return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16));
    });
    const samples = [".controls .note", ".visual-panel .status"].map(selector => {
      const foreground = parse(getComputedStyle(document.querySelector(selector)).color);
      return {
        selector,
        ratios: backgroundEndpoints.map(background => ratio(foreground, composite(panel, background, panelAlpha)))
      };
    });
    return { panel, panelAlpha, bodyBackground: body.backgroundImage, samples };
  });
  expect(result.panel).not.toBeNull();
  expect(result.panelAlpha).toBeGreaterThan(0);
  expect(result.panelAlpha).toBeLessThan(1);
  expect(result.bodyBackground).toContain("radial-gradient");
  for (const sample of result.samples) {
    for (const contrast of sample.ratios) expect(contrast).toBeGreaterThanOrEqual(4.5);
  }
});


test("keeps the terrain focus indicator inside its clipped map frame", async ({ page }) => {
  const map = page.locator("#terrain");
  const frameOverflow = await map.evaluate(element => getComputedStyle(element.parentElement).overflow);
  expect(frameOverflow).toBe("hidden");
  await map.focus();
  const focusStyle = await map.evaluate(element => {
    const style = getComputedStyle(element);
    return { outlineStyle: style.outlineStyle, outlineWidth: parseFloat(style.outlineWidth), outlineOffset: parseFloat(style.outlineOffset) };
  });
  expect(focusStyle.outlineStyle).toBe("solid");
  expect(focusStyle.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(focusStyle.outlineOffset).toBeLessThan(0);
});

test("keeps the accessible terrain sample description synchronized after terrain changes", async ({ page }) => {
  const map = page.locator("#terrain");
  const expectDescriptionToMatchReadout = async () => {
    const summary = await page.locator("#coordinates").innerText();
    const label = await map.getAttribute("aria-label");
    expect(label).toContain(summary);
  };

  await page.locator("#seed").fill("12345");
  await page.locator("#seed").dispatchEvent("change");
  await expect(page.locator("#status")).toContainText("Generated seed 12345");
  await expectDescriptionToMatchReadout();

  await page.getByRole("button", { name: /Run erosion/ }).click();
  await expect(page.locator("#status")).toContainText("Completed 6,000 droplets", { timeout: 20_000 });
  await expectDescriptionToMatchReadout();

  await page.getByRole("button", { name: "Reset to original terrain" }).click();
  await expect(page.locator("#status")).toHaveText("Restored original terrain.");
  await expectDescriptionToMatchReadout();
});


test("provides an honest fallback when the offscreen raster canvas is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (!this.id && type === "2d") return null;
      return originalGetContext.call(this, type, ...args);
    };
  });
  await page.reload();
  await expect(page.locator("#canvas-error")).toBeVisible();
  await expect(page.locator("#range")).not.toHaveText("—");
  const downloadPromise = page.waitForEvent("download", { timeout: 500 }).catch(() => null);
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  expect(await downloadPromise).toBeNull();
  await expect(page.locator("#status")).toHaveText(
    "Canvas image processing is unavailable; PNG export cannot be created."
  );
});

test("provides an honest fallback when Canvas 2D rendering is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (this.id === "terrain" && type === "2d") return null;
      return originalGetContext.call(this, type, ...args);
    };
  });
  await page.reload();
  await expect(page.locator("#canvas-error")).toBeVisible();
  await expect(page.locator("#canvas-error")).toContainText("Canvas rendering is unavailable");
  await expect(page.locator("#range")).not.toHaveText("—");
  const downloadPromise = page.waitForEvent("download", { timeout: 500 }).catch(() => null);
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  expect(await downloadPromise).toBeNull();
  await expect(page.locator("#status")).toHaveText(
    "Canvas image processing is unavailable; PNG export cannot be created."
  );
});


test("blocks PNG export during visible Canvas context loss and redraws after restoration", async ({ page }) => {
  const map = page.locator("#terrain");
  await map.evaluate(canvas => {
    const lost = new Event("contextlost", { cancelable: true });
    canvas.dispatchEvent(lost);
    canvas.dataset.contextLossPrevented = String(lost.defaultPrevented);
  });
  await expect(map).toBeVisible();
  await expect(page.locator("#canvas-error")).toBeVisible();
  await expect(page.locator("#status")).toContainText("temporarily unavailable");
  await expect(map).toHaveAttribute("data-context-loss-prevented", "true");

  const downloadPromise = page.waitForEvent("download", { timeout: 500 }).catch(() => null);
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  expect(await downloadPromise).toBeNull();
  await expect(page.locator("#status")).toHaveText(
    "Canvas image processing is unavailable; PNG export cannot be created."
  );

  await map.evaluate(canvas => canvas.dispatchEvent(new Event("contextrestored")));
  await expect(page.locator("#canvas-error")).toBeHidden();
  await expect(page.locator("#status")).toHaveText("Canvas rendering restored.");
  const downloadPromiseAfterRestore = page.waitForEvent("download");
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  const download = await downloadPromiseAfterRestore;
  expect(download.suggestedFilename()).toBe("strata-481516-elevation.png");
});

test("blocks PNG export during offscreen raster context loss and redraws after restoration", async ({ page }) => {
  await page.addInitScript(() => {
    const originalAddEventListener = HTMLCanvasElement.prototype.addEventListener;
    HTMLCanvasElement.prototype.addEventListener = function(type, ...args) {
      if (!this.id && type === "contextlost") window.__strataRasterCanvas = this;
      return originalAddEventListener.call(this, type, ...args);
    };
  });
  await page.reload();
  const raster = await page.evaluate(() => {
    const canvas = window.__strataRasterCanvas;
    if (!canvas) throw new Error("Offscreen raster canvas was not captured.");
    const lost = new Event("contextlost", { cancelable: true });
    canvas.dispatchEvent(lost);
    return { prevented: lost.defaultPrevented };
  });
  expect(raster.prevented).toBe(true);
  await expect(page.locator("#canvas-error")).toBeVisible();
  await expect(page.locator("#status")).toContainText("Canvas image processing is temporarily unavailable");

  const downloadDuringLoss = page.waitForEvent("download", { timeout: 500 }).catch(() => null);
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  expect(await downloadDuringLoss).toBeNull();

  await page.evaluate(() => window.__strataRasterCanvas.dispatchEvent(new Event("contextrestored")));
  await expect(page.locator("#canvas-error")).toBeHidden();
  await expect(page.locator("#status")).toHaveText("Canvas image processing restored.");
  const downloadAfterRestore = page.waitForEvent("download");
  await page.getByRole("button", { name: "EXPORT PNG" }).click();
  const download = await downloadAfterRestore;
  expect(download.suggestedFilename()).toBe("strata-481516-elevation.png");
});


test("keeps the recovery status accurate when visible and raster contexts restore in either order", async ({ page }) => {
  await page.addInitScript(() => {
    const originalAddEventListener = HTMLCanvasElement.prototype.addEventListener;
    HTMLCanvasElement.prototype.addEventListener = function(type, ...args) {
      if (!this.id && type === "contextlost") window.__strataRasterCanvas = this;
      return originalAddEventListener.call(this, type, ...args);
    };
  });
  await page.reload();
  const map = page.locator("#terrain");
  const loseBoth = () => page.evaluate(() => {
    const raster = window.__strataRasterCanvas;
    if (!raster) throw new Error("Offscreen raster canvas was not captured.");
    document.querySelector("#terrain").dispatchEvent(new Event("contextlost", { cancelable: true }));
    raster.dispatchEvent(new Event("contextlost", { cancelable: true }));
  });
  const restoreVisible = () => map.evaluate(canvas => canvas.dispatchEvent(new Event("contextrestored")));
  const restoreRaster = () => page.evaluate(() => window.__strataRasterCanvas.dispatchEvent(new Event("contextrestored")));

  await loseBoth();
  await expect(page.locator("#canvas-error")).toBeVisible();
  await restoreVisible();
  await expect(page.locator("#status")).toContainText("image processing is temporarily unavailable");
  await expect(page.locator("#canvas-error")).toBeVisible();
  await restoreRaster();
  await expect(page.locator("#canvas-error")).toBeHidden();
  await expect(page.locator("#status")).toHaveText("Canvas image processing restored.");

  await loseBoth();
  await restoreRaster();
  await expect(page.locator("#status")).toContainText("rendering is temporarily unavailable");
  await expect(page.locator("#canvas-error")).toBeVisible();
  await restoreVisible();
  await expect(page.locator("#canvas-error")).toBeHidden();
  await expect(page.locator("#status")).toHaveText("Canvas rendering restored.");
});

test("supports legacy MediaQueryList listeners for device-pixel-ratio changes", async ({ page }) => {
  await page.addInitScript(() => {
    window.__legacyMediaQueryRegistrations = 0;
    window.matchMedia = media => {
      const listeners = new Set();
      const query = {
        media,
        matches: false,
        addListener(listener) {
          listeners.add(listener);
          window.__legacyMediaQueryRegistrations += 1;
          window.__legacyMediaQuery = {
            fire() {
              for (const callback of [...listeners]) callback({ matches: true, media });
            }
          };
        },
        removeListener(listener) {
          listeners.delete(listener);
        }
      };
      return query;
    };
  });
  await page.goto("/strata.html");
  await expect(page.locator("#status")).toContainText("Generated seed 481516");
  const canvas = page.locator("#terrain");
  const before = await canvas.evaluate(node => ({
    width: node.width,
    css: node.getBoundingClientRect().width
  }));
  expect(await page.evaluate(() => window.__legacyMediaQueryRegistrations)).toBe(1);

  await page.evaluate(() => {
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, value: 2 });
    window.__legacyMediaQuery.fire();
  });
  await expect.poll(() => canvas.evaluate(node => node.width)).toBe(Math.round(before.css * 2));
  expect(await page.evaluate(() => window.__legacyMediaQueryRegistrations)).toBe(2);
});

