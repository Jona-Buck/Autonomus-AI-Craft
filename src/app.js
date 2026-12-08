import { calculateImpulseResponse, estimateSabineT60 } from "./image-source.js";
import { projectRoom, buildWaveform } from "./visualization.js";
import { encodeMonoPcm16Wav } from "./wav.js";
import { createAudioEngine } from "./audio.js";
import { renderRoomTone } from "./audio-render.js";

const form = document.querySelector("#controls");
const roomCanvas = document.querySelector("#room-canvas");
const waveCanvas = document.querySelector("#wave-canvas");
const status = document.querySelector("#status");
const exportButton = document.querySelector("#export-wav");
const exportRenderButton = document.querySelector("#export-render-wav");
const playButton = document.querySelector("#play-audio");
const stopButton = document.querySelector("#stop-audio");
const audioStatus = document.querySelector("#audio-status");
const audioEngine = createAudioEngine();
const $ = (id) => document.getElementById(id);
const number = (name) => Number(form.elements[name].value);
const ctxOptions = { alpha: false };
const SAMPLE_RATE = 16000;
let currentResponse = null;
let currentRender = null;

function canvasContext(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d", ctxOptions);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function drawRoom(room, source, receiver, paths) {
  const { ctx, width, height } = canvasContext(roomCanvas);
  ctx.fillStyle = "#111a1e";
  ctx.fillRect(0, 0, width, height);
  const projection = projectRoom(room, source, receiver, width, height, 38);
  const b = projection.bounds;
  ctx.strokeStyle = "#34464d";
  ctx.lineWidth = 1;
  ctx.strokeRect(b.x, b.y, b.width, b.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.width, b.height);
  ctx.clip();
  ctx.strokeStyle = "rgba(151,177,177,.13)";
  for (let x = 1; x < room[0]; x++) {
    const px = b.x + x * projection.scale;
    ctx.beginPath(); ctx.moveTo(px, b.y); ctx.lineTo(px, b.y + b.height); ctx.stroke();
  }
  for (let y = 1; y < room[1]; y++) {
    const py = b.y + y * projection.scale;
    ctx.beginPath(); ctx.moveTo(b.x, py); ctx.lineTo(b.x + b.width, py); ctx.stroke();
  }
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = "#e8b36c";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(projection.source.x, projection.source.y); ctx.lineTo(projection.receiver.x, projection.receiver.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const marker = (p, color, label) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#111a1e"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#e8eeee"; ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText(label, p.x + 11, p.y - 10);
  };
  marker(projection.source, "#e8b36c", "S");
  marker(projection.receiver, "#7bd0c4", "R");
  ctx.fillStyle = "#8fa3a8"; ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("0", b.x - 13, b.y + b.height + 15);
  ctx.fillText(room[0].toFixed(1) + " m", b.x + b.width - 35, b.y + b.height + 15);
  return paths.length;
}

function drawWave(response) {
  const { ctx, width, height } = canvasContext(waveCanvas);
  ctx.fillStyle = "#111a1e"; ctx.fillRect(0, 0, width, height);
  const mid = height / 2;
  ctx.strokeStyle = "#33464d"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(width, mid); ctx.stroke();
  for (let i = 1; i < 4; i++) {
    const x = width * i / 4;
    ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, height - 12); ctx.stroke();
  }
  const points = buildWaveform(response, width - 18, height - 18, { maxPoints: 1800, padding: 5 });
  if (!points.length) return;
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x + 9, p.y + 9) : ctx.moveTo(p.x + 9, p.y + 9));
  ctx.strokeStyle = "#7bd0c4"; ctx.lineWidth = 1.35; ctx.stroke();
  ctx.fillStyle = "#8fa3a8"; ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("0", 9, height - 5);
  ctx.fillText("+" + Math.max(...response.map(Math.abs)).toFixed(3) + " rel.", 9, 12);
}

function readModel() {
  const room = [number("width"), number("depth"), number("height")];
  const source = [number("sx"), number("sy"), number("sz")];
  const receiver = [number("rx"), number("ry"), number("rz")];
  const alpha = Number(form.elements.absorption.value);
  const absorption = { xMin: alpha, xMax: alpha, yMin: alpha, yMax: alpha, zMin: alpha, zMax: alpha };
  return { room, source, receiver, absorption };
}

function recompute() {
  const model = readModel();
  const order = number("order");
  const durationSeconds = number("duration");
  const result = calculateImpulseResponse(model.room, model.source, model.receiver, model.absorption, {
    maxOrder: order, durationSeconds, sampleRate: SAMPLE_RATE
  });
  const sabine = estimateSabineT60(model.room, model.absorption);
  currentResponse = result.response;
  currentRender = null;
  exportButton.disabled = false;
  exportRenderButton.disabled = false;
  playButton.disabled = false;
  drawRoom(model.room, model.source, model.receiver, result.paths);
  drawWave(result.response);
  $("path-count").textContent = String(result.paths.length).padStart(2, "0");
  $("first-arrival").textContent = result.paths.length ? (result.paths[0].arrivalSeconds * 1000).toFixed(2) : "—";
  $("t60").textContent = Number.isFinite(sabine) ? sabine.toFixed(2) : "∞";
  $("room-size").textContent = model.room.map(v => v.toFixed(1)).join(" × ") + " M";
  $("response-meta").textContent = result.response.length.toLocaleString("de-DE") + " SAMPLES · 16 KHZ";
  status.textContent = result.paths.length + " paths calculated · " + result.response.length.toLocaleString("de-DE") + " samples · deterministic result";
  status.dataset.state = "success";
}

function downloadWav(samples, filename) {
  const wav = encodeMonoPcm16Wav(samples, SAMPLE_RATE);
  const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportRenderedTone() {
  if (!currentResponse) return;
  try {
    const wet = Number($("wet-mix").value);
    currentRender = renderRoomTone({ impulseResponse: currentResponse, sampleRate: SAMPLE_RATE, frequency: 440, duration: 0.025, wet });
    downloadWav(currentRender.samples, "room-lab-rendered-440Hz-wet-" + Math.round(wet * 100) + "pct.wav");
    audioStatus.textContent =  "Rendered 25 ms tone + room tail exported · " + Math.round(wet * 100) + "% wet · peak gain " + currentRender.normalizationGain.toFixed(3);
  } catch (error) {
    audioStatus.textContent = error instanceof Error ? error.message : "Rendered audio export failed.";
  }
}

function exportImpulseResponse() {\n  if (!currentResponse) return;\n  try {\n    downloadWav(currentResponse, "room-lab-impulse-response-16000Hz-mono.wav");\n    status.textContent = "Impulse-response WAV exported locally · mono · 16-bit PCM · 16 kHz";\n    status.dataset.state = "success";\n  } catch (error) {\n    status.textContent = error instanceof Error ? error.message : "WAV export failed.";\n    status.dataset.state = "error";\n  }\n}mport { calculateImpulseResponse, estimateSabineT60 } from "./image-source.js";
import { projectRoom, buildWaveform } from "./visualization.js";
import { encodeMonoPcm16Wav } from "./wav.js";
import { createAudioEngine } from "./audio.js";
import { renderRoomTone } from "./audio-render.js";

const form = document.querySelector("#controls");
const roomCanvas = document.querySelector("#room-canvas");
const waveCanvas = document.querySelector("#wave-canvas");
const status = document.querySelector("#status");
const exportButton = document.querySelector("#export-wav");
const exportRenderButton = document.querySelector("#export-render-wav");
const playButton = document.querySelector("#play-audio");
const stopButton = document.querySelector("#stop-audio");
const audioStatus = document.querySelector("#audio-status");
const audioEngine = createAudioEngine();
const $ = (id) => document.getElementById(id);
const number = (name) => Number(form.elements[name].value);
const ctxOptions = { alpha: false };
const SAMPLE_RATE = 16000;
let currentResponse = null;
let currentRender = null;

function canvasContext(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d", ctxOptions);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function drawRoom(room, source, receiver, paths) {
  const { ctx, width, height } = canvasContext(roomCanvas);
  ctx.fillStyle = "#111a1e";
  ctx.fillRect(0, 0, width, height);
  const projection = projectRoom(room, source, receiver, width, height, 38);
  const b = projection.bounds;
  ctx.strokeStyle = "#34464d";
  ctx.lineWidth = 1;
  ctx.strokeRect(b.x, b.y, b.width, b.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.width, b.height);
  ctx.clip();
  ctx.strokeStyle = "rgba(151,177,177,.13)";
  for (let x = 1; x < room[0]; x++) {
    const px = b.x + x * projection.scale;
    ctx.beginPath(); ctx.moveTo(px, b.y); ctx.lineTo(px, b.y + b.height); ctx.stroke();
  }
  for (let y = 1; y < room[1]; y++) {
    const py = b.y + y * projection.scale;
    ctx.beginPath(); ctx.moveTo(b.x, py); ctx.lineTo(b.x + b.width, py); ctx.stroke();
  }
  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = "#e8b36c";
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(projection.source.x, projection.source.y); ctx.lineTo(projection.receiver.x, projection.receiver.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const marker = (p, color, label) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#111a1e"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#e8eeee"; ctx.font = "600 10px ui-monospace, monospace";
    ctx.fillText(label, p.x + 11, p.y - 10);
  };
  marker(projection.source, "#e8b36c", "S");
  marker(projection.receiver, "#7bd0c4", "R");
  ctx.fillStyle = "#8fa3a8"; ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("0", b.x - 13, b.y + b.height + 15);
  ctx.fillText(room[0].toFixed(1) + " m", b.x + b.width - 35, b.y + b.height + 15);
  return paths.length;
}

function drawWave(response) {
  const { ctx, width, height } = canvasContext(waveCanvas);
  ctx.fillStyle = "#111a1e"; ctx.fillRect(0, 0, width, height);
  const mid = height / 2;
  ctx.strokeStyle = "#33464d"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(width, mid); ctx.stroke();
  for (let i = 1; i < 4; i++) {
    const x = width * i / 4;
    ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, height - 12); ctx.stroke();
  }
  const points = buildWaveform(response, width - 18, height - 18, { maxPoints: 1800, padding: 5 });
  if (!points.length) return;
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x + 9, p.y + 9) : ctx.moveTo(p.x + 9, p.y + 9));
  ctx.strokeStyle = "#7bd0c4"; ctx.lineWidth = 1.35; ctx.stroke();
  ctx.fillStyle = "#8fa3a8"; ctx.font = "10px ui-monospace, monospace";
  ctx.fillText("0", 9, height - 5);
  ctx.fillText("+" + Math.max(...response.map(Math.abs)).toFixed(3) + " rel.", 9, 12);
}

function readModel() {
  const room = [number("width"), number("depth"), number("height")];
  const source = [number("sx"), number("sy"), number("sz")];
  const receiver = [number("rx"), number("ry"), number("rz")];
  const alpha = Number(form.elements.absorption.value);
  const absorption = { xMin: alpha, xMax: alpha, yMin: alpha, yMax: alpha, zMin: alpha, zMax: alpha };
  return { room, source, receiver, absorption };
}

function recompute() {
  const model = readModel();
  const order = number("order");
  const durationSeconds = number("duration");
  const result = calculateImpulseResponse(model.room, model.source, model.receiver, model.absorption, {
    maxOrder: order, durationSeconds, sampleRate: SAMPLE_RATE
  });
  const sabine = estimateSabineT60(model.room, model.absorption);
  currentResponse = result.response;
  currentRender = null;
  exportButton.disabled = false;
  exportRenderButton.disabled = false;
  playButton.disabled = false;
  drawRoom(model.room, model.source, model.receiver, result.paths);
  drawWave(result.response);
  $("path-count").textContent = String(result.paths.length).padStart(2, "0");
  $("first-arrival").textContent = result.paths.length ? (result.paths[0].arrivalSeconds * 1000).toFixed(2) : "—";
  $("t60").textContent = Number.isFinite(sabine) ? sabine.toFixed(2) : "∞";
  $("room-size").textContent = model.room.map(v => v.toFixed(1)).join(" × ") + " M";
  $("response-meta").textContent = result.response.length.toLocaleString("de-DE") + " SAMPLES · 16 KHZ";
  status.textContent = result.paths.length + " paths calculated · " + result.response.length.toLocaleString("de-DE") + " samples · deterministic result";
  status.dataset.state = "success";
}

function downloadWav(samples, filename) {
  const wav = encodeMonoPcm16Wav(samples, SAMPLE_RATE);
  const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportRenderedTone() {
  if (!currentResponse) return;
  try {
    const wet = Number($("wet-mix").value);
    currentRender = renderRoomTone({ impulseResponse: currentResponse, sampleRate: SAMPLE_RATE, frequency: 440, duration: 3, wet });
    downloadWav(currentRender.samples, "room-lab-rendered-440Hz-wet-" + Math.round(wet * 100) + "pct.wav");
    audioStatus.textContent = "Rendered WAV exported · " + Math.round(wet * 100) + "% wet · peak gain " + currentRender.normalizationGain.toFixed(3);
  } catch (error) {
    audioStatus.textContent = error instanceof Error ? error.message : "Rendered audio export failed.";
  }
}

function exportImpulseResponse() {
  if (!currentResponse) return;
  try {
    const wav = encodeMonoPcm16Wav(currentResponse, SAMPLE_RATE);
    const blob = new Blob([wav], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "room-lab-impulse-response-16000Hz-mono.wav";
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = "WAV export created locally · mono · 16-bit PCM · 16 kHz";
    status.dataset.state = "success";
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : "WAV export failed.";
    status.dataset.state = "error";
  }
}

exportButton.addEventListener("click", exportImpulseResponse);
exportRenderButton.addEventListener("click", exportRenderedTone);

playButton.addEventListener("click", async () => {
  if (!currentResponse) return;
  playButton.disabled = true;
  audioStatus.textContent = "Starting local audio…";
  try {
    const wet = Number($("wet-mix").value);
    await audioEngine.start({ impulseResponse: currentResponse, sampleRate: SAMPLE_RATE, wet, frequency: 440, duration: 3 });
    audioStatus.textContent = "Playing 440 Hz test tone · " + Math.round(wet * 100) + "% wet";
    stopButton.disabled = false;
  } catch (error) {
    audioStatus.textContent = error instanceof Error ? error.message : "Audio playback could not start.";
  } finally { playButton.disabled = false; }
});
stopButton.addEventListener("click", () => { audioEngine.stop(); stopButton.disabled = true; audioStatus.textContent = "Playback stopped."; });
$("wet-mix").addEventListener("input", () => {
  const wet = Number($("wet-mix").value);
  $("wet-value").textContent = Math.round(wet * 100) + "%";
  try { audioEngine.setWet(wet); } catch (error) {
    audioStatus.textContent = error instanceof Error ? error.message : "Wet mix could not be updated.";
  }
});
window.addEventListener("pagehide", () => { void audioEngine.dispose(); }, { once: true });


form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    recompute();
  } catch (error) {
    currentResponse = null;
    currentRender = null;
    exportButton.disabled = true;
    exportRenderButton.disabled = true;
    playButton.disabled = true;
    audioEngine.stop();
    stopButton.disabled = true;
    status.textContent = error instanceof Error ? error.message : "Calculation failed.";
    status.dataset.state = "error";
  }
});

for (const [input, output, formatter] of [
  ["absorption", "abs-value", v => Number(v).toFixed(2)],
  ["order", "order-value", v => String(v)],
  ["duration", "duration-value", v => Number(v).toFixed(2) + " s"]
]) {
  $(input).addEventListener("input", () => { $(output).value = formatter($(input).value); });
}

let resizeFrame = 0;
const observer = new ResizeObserver(() => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    try { recompute(); } catch { /* preserve the current validation message */ }
  });
});
observer.observe(roomCanvas);
observer.observe(waveCanvas);

try { recompute(); } catch (error) {
  exportButton.disabled = true;
  playButton.disabled = true;
  status.textContent = error.message;
  status.dataset.state = "error";
}
