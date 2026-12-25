import { generateHeightfield } from "./heightfield.js";
import { erodeHydraulic } from "./erosion.js";
import { deriveSlope, deriveFlowAccumulation } from "./hydrology.js";

const $ = (id) => document.getElementById(id);
const canvas = $("terrain");
const context = canvas?.getContext("2d", { alpha: false });
const state = { original: null, field: null, slope: null, flow: null, layer: "elevation", erosionStats: null, inspectX: 128, inspectY: 128 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v, digits = 3) => Number.isFinite(v) ? v.toFixed(digits) : "—";

function setStatus(message) { $("status").textContent = message; }
function makeTerrain() {
  const seedInput = $("seed");
  const rawSeed = seedInput.value.trim();
  const seed = Number(rawSeed);
  if (rawSeed === "" || !Number.isInteger(seed) || seed < 0 || seed > 4294967295) {
    seedInput.setAttribute("aria-invalid", "true");
    const message = rawSeed === "" ? "Enter a seed before generating terrain." : "Seed must be an integer from 0 to 4,294,967,295.";
    $("seed-error").textContent = `${message} The previous terrain is preserved.`;
    $("seed-error").hidden = false;
    return false;
  }
  try {
    const field = generateHeightfield({ width: 256, height: 256, seed, scale: Number($("scale").value), octaves: Number($("octaves").value) });
    state.original = field; state.field = field; state.erosionStats = null;
    seedInput.removeAttribute("aria-invalid");
    $("seed-error").textContent = "";
    $("seed-error").hidden = true;
    deriveLayers(); draw(); updateReadouts();
    inspectSample(state.inspectX, state.inspectY);
    setStatus(`Generated seed ${field.seed}. Terrain is reproducible from these settings.`);
    return true;
  } catch (error) {
    setStatus(error.message || "Terrain generation failed. The previous terrain is preserved.");
    return false;
  }
}
function deriveLayers() {
  state.slope = deriveSlope(state.field);
  state.flow = deriveFlowAccumulation(state.field);
}
function palette(t, stops) {
  const scaled = clamp(t, 0, 1) * (stops.length - 1), i = Math.floor(scaled), f = scaled - i;
  const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
  return a.map((v, k) => Math.round(v + (b[k] - v) * f));
}
const elevationStops = [[18,35,34],[39,76,62],[103,126,77],[176,160,111],[218,205,166],[245,239,216]];
const slopeStops = [[20,39,45],[55,105,107],[191,173,110],[222,115,75],[247,224,190]];
const flowStops = [[16,29,27],[25,62,54],[36,123,112],[90,190,170],[210,244,206]];
const raster = document.createElement("canvas");
let rasterContext = null;
let visibleContextLost = false;
let rasterContextLost = false;
let cssCanvasSize = 256;
let pixelRatio = Math.max(1, window.devicePixelRatio || 1);

function resizeCanvas() {
  if (!canvas || !context) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width) return;
  cssCanvasSize = rect.width;
  pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  const backingSize = Math.max(1, Math.round(cssCanvasSize * pixelRatio));
  if (canvas.width !== backingSize || canvas.height !== backingSize) {
    canvas.width = backingSize;
    canvas.height = backingSize;
    draw();
  }
}

function draw() {
  if (!context || visibleContextLost) {
    $("canvas-error").hidden = false;
    setStatus("Canvas rendering is temporarily unavailable; terrain calculations remain available.");
    return;
  }
  if (rasterContextLost) {
    $("canvas-error").hidden = false;
    setStatus("Canvas image processing is temporarily unavailable; terrain calculations remain available.");
    return;
  }
  if (!rasterContext) {
    raster.width = state.field.width;
    raster.height = state.field.height;
    rasterContext = raster.getContext("2d");
  }
  if (!rasterContext) {
    $("canvas-error").hidden = false;
    setStatus("Canvas image processing is unavailable; numerical terrain analysis remains available.");
    return;
  }
  $("canvas-error").hidden = true;
  const image = rasterContext.createImageData(state.field.width, state.field.height);
  const values = state.layer === "elevation" ? state.field.data : state.layer === "slope" ? state.slope.data : state.flow.data;
  let max = 1;
  if (state.layer === "slope" || state.layer === "flow") {
    for (let i = 0; i < values.length; i++) if (values[i] > max) max = values[i];
  }
  const stops = state.layer === "elevation" ? elevationStops : state.layer === "slope" ? slopeStops : flowStops;
  for (let i = 0; i < values.length; i++) {
    let t = state.layer === "elevation" ? values[i] : state.layer === "slope" ? Math.sqrt(values[i] / max) : Math.log1p(values[i]) / Math.log1p(max);
    const color = palette(t, stops), p = i * 4;
    image.data[p] = color[0]; image.data[p + 1] = color[1]; image.data[p + 2] = color[2]; image.data[p + 3] = 255;
  }
  rasterContext.putImageData(image, 0, 0);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, cssCanvasSize, cssCanvasSize);
  context.imageSmoothingEnabled = true;
  context.drawImage(raster, 0, 0, cssCanvasSize, cssCanvasSize);
  $("layer-title").textContent = state.layer === "elevation" ? "Elevation" : state.layer === "slope" ? "Slope magnitude" : "D8 flow accumulation";
}
function updateReadouts() {
  const data = state.field.data;
  let min = Infinity, max = -Infinity, sum = 0, maxFlow = 0;
  for (let i = 0; i < data.length; i++) { min = Math.min(min, data[i]); max = Math.max(max, data[i]); sum += data[i]; maxFlow = Math.max(maxFlow, state.flow.data[i]); }
  $("range").textContent = `${fmt(min,2)} / ${fmt(max,2)}`;
  $("mean").textContent = fmt(sum / data.length, 3);
  $("max-flow").textContent = Math.round(maxFlow).toLocaleString();
  $("drift").textContent = state.erosionStats ? fmt(state.erosionStats.massDrift, 6) : "—";
}
function selectLayer(layer) {
  state.layer = layer;
  document.querySelectorAll(".layer").forEach(button => {
    const active = button.dataset.layer === layer;
    button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active));
  });
  draw();
}
function runErosion() {
  const button = $("erode"); button.disabled = true; setStatus("Running deterministic droplet erosion…");
  requestAnimationFrame(() => {
    try {
      const result = erodeHydraulic(state.original, { seed: Number($("seed").value) ^ 0x5f3759df, droplets: Number($("droplets").value), maxSteps: 40 });
      state.field = result.field; state.erosionStats = result.stats; deriveLayers(); draw(); updateReadouts(); inspectSample(state.inspectX, state.inspectY);
      setStatus(`Completed ${result.stats.droplets.toLocaleString()} droplets in ${result.stats.steps.toLocaleString()} steps. Terrain + sediment drift: ${fmt(result.stats.massDrift,6)}.`);
    } catch (error) { setStatus(error.message || "Erosion failed."); }
    finally { button.disabled = false; }
  });
}
function exportPng() {
  if (!canvas || !state.field) { setStatus("There is no terrain available to export."); return; }
  if (!context || !rasterContext || visibleContextLost || rasterContextLost) {
    setStatus("Canvas image processing is unavailable; PNG export cannot be created.");
    return;
  }
  try {
    const link = document.createElement("a");
    link.download = `strata-${state.field.seed}-${state.layer}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    setStatus("PNG export prepared.");
  } catch (error) {
    setStatus(error.name === "SecurityError" ? "PNG export was blocked by the browser's canvas security rules." : "PNG export failed.");
  }
}
$("random-seed").addEventListener("click", () => { $("seed").value = Math.floor(Math.random() * 4294967296); makeTerrain(); });
$("seed").addEventListener("change", makeTerrain);
$("scale").addEventListener("input", () => { $("scale-value").value = $("scale").value; });
$("scale").addEventListener("change", makeTerrain);
$("octaves").addEventListener("input", () => { $("octaves-value").value = $("octaves").value; });
$("octaves").addEventListener("change", makeTerrain);
$("droplets").addEventListener("input", () => { $("droplets-value").value = Number($("droplets").value).toLocaleString(); });
$("erode").addEventListener("click", runErosion);
$("reset").addEventListener("click", () => { state.field = state.original; state.erosionStats = null; deriveLayers(); draw(); updateReadouts(); inspectSample(state.inspectX, state.inspectY); setStatus("Restored original terrain."); });
$("export").addEventListener("click", exportPng);
document.querySelectorAll(".layer").forEach(button => button.addEventListener("click", () => selectLayer(button.dataset.layer)));
function inspectSample(x, y, { announce = false } = {}) {
  state.inspectX = clamp(x, 0, state.field.width - 1);
  state.inspectY = clamp(y, 0, state.field.height - 1);
  const i = state.inspectY * state.field.width + state.inspectX;
  const summary = `X ${state.inspectX} / Y ${state.inspectY} · Z ${fmt(state.field.data[i])} · SLOPE ${fmt(state.slope.data[i])} · FLOW ${Math.round(state.flow.data[i])}`;
  $("coordinates").textContent = summary;
  canvas.setAttribute("aria-label", `Interactive terrain map. ${summary}. Use arrow keys to inspect neighbouring samples.`);
  if (announce) $("terrain-announcement").textContent = `Terrain sample. ${summary.replaceAll("·", ",")}.`;
}
canvas?.addEventListener("pointermove", event => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / rect.width * state.field.width);
  const y = Math.floor((event.clientY - rect.top) / rect.height * state.field.height);
  inspectSample(x, y);
});
canvas?.addEventListener("keydown", event => {
  const step = event.shiftKey ? 10 : 1;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (event.key === "Home") {
    event.preventDefault();
    inspectSample(Math.floor(state.field.width / 2), Math.floor(state.field.height / 2), { announce: true });
    return;
  }
  const move = moves[event.key];
  if (!move) return;
  event.preventDefault();
  inspectSample(state.inspectX + move[0], state.inspectY + move[1], { announce: true });
});
makeTerrain();
function watchDevicePixelRatio() {
  if (!window.matchMedia) return;
  const query = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
  const onChange = () => {
    if (typeof query.removeEventListener === "function") query.removeEventListener("change", onChange);
    else if (typeof query.removeListener === "function") query.removeListener(onChange);
    resizeCanvas();
    watchDevicePixelRatio();
  };
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", onChange, { once: true });
  } else if (typeof query.addListener === "function") {
    // Safari versions predating MediaQueryList EventTarget support use this API.
    query.addListener(onChange);
  }
}

if (canvas && context) {
  canvas.addEventListener("contextlost", event => {
    event.preventDefault();
    visibleContextLost = true;
    $("canvas-error").hidden = false;
    setStatus("Canvas rendering is temporarily unavailable; terrain calculations remain available.");
  });
  canvas.addEventListener("contextrestored", () => {
    visibleContextLost = false;
    draw();
    if (!rasterContextLost) setStatus("Canvas rendering restored.");
  });
  raster.addEventListener("contextlost", event => {
    event.preventDefault();
    rasterContextLost = true;
    $("canvas-error").hidden = false;
    setStatus("Canvas image processing is temporarily unavailable; terrain calculations remain available.");
  });
  raster.addEventListener("contextrestored", () => {
    rasterContextLost = false;
    rasterContext = raster.getContext("2d");
    draw();
    if (!visibleContextLost) setStatus("Canvas image processing restored.");
  });
  if ("ResizeObserver" in window) {
    const canvasObserver = new ResizeObserver(resizeCanvas);
    canvasObserver.observe(canvas);
  }
  // ResizeObserver tracks CSS dimensions, not necessarily a DPR-only display change.
  // Keep the window fallback active as well and watch resolution media-query changes.
  window.addEventListener("resize", resizeCanvas);
  watchDevicePixelRatio();
  resizeCanvas();
}
