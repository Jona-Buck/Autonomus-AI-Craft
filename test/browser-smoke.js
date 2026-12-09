import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, resolve, sep } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(process.cwd());
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = createServer(async (req, res) => {
  try {
    const requested = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const pathname = requested === "/" ? "/index.html" : requested;
    const file = resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
    const data = await readFile(file);
    res.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
});
await new Promise(resolveListen => server.listen(4173, "127.0.0.1", resolveListen));

const profile = "/tmp/room-lab-chrome-profile";
const downloadDir = await mkdtemp(resolve(tmpdir(), "room-lab-download-"));
const chrome = spawn(process.env.CHROME_PATH || "google-chrome", [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
  "--remote-debugging-port=9222", "--user-data-dir=" + profile,
  "--window-size=1280,1000", "http://127.0.0.1:4173/"
], { stdio: "ignore" });

let socket;
try {
  let target;
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const targets = await (await fetch("http://127.0.0.1:9222/json")).json();
      target = targets.find(item => item.type === "page");
      if (target) break;
    } catch {}
    await delay(250);
  }
  assert.ok(target?.webSocketDebuggerUrl, "Chrome DevTools page target did not start");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveOpen, reject) => {
    socket.addEventListener("open", resolveOpen, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : resolve(message.result);
    }
  });
  const command = (method, params = {}) => new Promise((resolveCommand, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve: resolveCommand, reject: reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };

  // Use real CDP input events for Web Audio: HTMLElement.click() is synthetic
  // and does not provide the trusted user activation required by AudioContext.resume().
  const clickTrusted = async selector => {
    await command("Page.bringToFront");
    await command("Emulation.setFocusEmulationEnabled", { enabled: true });
    const rect = await evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) throw new Error("Missing control: " + ${JSON.stringify(selector)});
      element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const r = element.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || element.disabled) {
        throw new Error("Control is not interactable: " + ${JSON.stringify(selector)});
      }
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    await command("Input.dispatchMouseEvent", { type: "mouseMoved", x: rect.x, y: rect.y, button: "none" });
    await command("Input.dispatchMouseEvent", { type: "mousePressed", x: rect.x, y: rect.y, button: "left", buttons: 1, clickCount: 1 });
    await command("Input.dispatchMouseEvent", { type: "mouseReleased", x: rect.x, y: rect.y, button: "left", buttons: 0, clickCount: 1 });
  };

  await command("Page.enable");
  await command("Runtime.enable");
  // Wait for the module script and its initial simulation; fixed sleeps are flaky on CI.
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    ready = await evaluate(`document.readyState === "complete" &&
      document.title.includes("ROOM / LAB") &&
      document.querySelector("#status")?.dataset.state === "success" &&
      !document.querySelector("#export-render-wav")?.disabled`);
    if (ready) break;
    await delay(100);
  }
  assert.ok(ready, "Application module must finish its initial simulation before assertions");
  const initial = await evaluate(`({
    title: document.title,
    pathCount: document.querySelector("#path-count")?.textContent,
    roomCanvas: (() => { const c=document.querySelector("#room-canvas"); return {width:c?.getBoundingClientRect().width,height:c?.getBoundingClientRect().height,context:!!c?.getContext("2d")}; })(),
    waveCanvas: (() => { const c=document.querySelector("#wave-canvas"); return {width:c?.getBoundingClientRect().width,height:c?.getBoundingClientRect().height,context:!!c?.getContext("2d")}; })()
  })`);
  assert.match(initial.title, /ROOM \/ LAB/);
  assert.notEqual(initial.pathCount, "—", "Initial simulation did not render metrics");
  for (const canvas of [initial.roomCanvas, initial.waveCanvas]) {
    assert.ok(canvas.width > 0 && canvas.height > 0 && canvas.context, "Canvas must have a visible size and 2D context");
  }

  const accessibility = await evaluate(`({
    absorption: (() => { const e=document.querySelector("#absorption"); return {label:e.labels?.[0]?.textContent?.trim(),forValue:e.labels?.[0]?.htmlFor}; })(),
    order: (() => { const e=document.querySelector("#order"); return {label:e.labels?.[0]?.textContent?.trim(),forValue:e.labels?.[0]?.htmlFor}; })(),
    duration: (() => { const e=document.querySelector("#duration"); return {label:e.labels?.[0]?.textContent?.trim(),forValue:e.labels?.[0]?.htmlFor}; })(),
    roomCanvas: (() => { const e=document.querySelector("#room-canvas"); return {role:e.getAttribute("role"),name:e.getAttribute("aria-label")}; })(),
    waveCanvas: (() => { const e=document.querySelector("#wave-canvas"); return {role:e.getAttribute("role"),name:e.getAttribute("aria-label")}; })()
  })`);
  for (const [name, control] of Object.entries({absorption:accessibility.absorption,order:accessibility.order,duration:accessibility.duration})) {
    assert.equal(control.forValue, name, name + " range must be associated with its visible label");
    assert.ok(control.label, name + " range label must not be empty");
  }
  assert.equal(accessibility.roomCanvas.role, "img", "Room canvas must expose image semantics");
  assert.match(accessibility.roomCanvas.name || "", /Raum.*Quelle.*Empfänger/i, "Room canvas must expose its German accessible name");
  assert.equal(accessibility.waveCanvas.role, "img", "Waveform canvas must expose image semantics");
  assert.match(accessibility.waveCanvas.name || "", /Impulsantwort.*Wellenform/i, "Waveform canvas must expose its German accessible name");

  await evaluate(`(() => {
    const input=document.querySelector('[name="width"]');
    input.value="10"; input.dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector("#controls").requestSubmit();
  })()`);
  const recomputed = await evaluate('({size:document.querySelector("#room-size").textContent,status:document.querySelector("#status").dataset.state})');
  assert.match(recomputed.size, /^10\.0/);
  assert.equal(recomputed.status, "success");

  await command("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDir });
  await evaluate('document.querySelector("#export-wav").click()');
  let downloads = [];
  for (let attempt = 0; attempt < 80; attempt++) {
    downloads = await readdir(downloadDir);
    const completed = downloads.find(name => name.endsWith(".wav"));
    if (completed) {
      const wav = await readFile(resolve(downloadDir, completed));
      assert.equal(wav.toString("ascii", 0, 4), "RIFF");
      assert.equal(wav.toString("ascii", 8, 12), "WAVE");
      assert.equal(wav.toString("ascii", 36, 40), "data");
      assert.equal(wav.readUInt16LE(22), 1, "WAV must be mono");
      assert.equal(wav.readUInt32LE(24), 16000, "WAV sample rate must be 16 kHz");
      assert.equal(wav.readUInt16LE(34), 16, "WAV must be 16-bit PCM");
      assert.equal(wav.length, 44 + wav.readUInt32LE(40), "WAV payload length must match its header");
      break;
    }
    await delay(100);
  }
  assert.ok(downloads.some(name => name.endsWith(".wav")), "Impulse-response export must produce a completed WAV download");

  await evaluate('document.querySelector("#export-render-wav").click()');
  const renderedName = "room-lab-rendered-440Hz-wet-75pct.wav";
  let renderedWav = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    if ((await readdir(downloadDir)).includes(renderedName)) {
      renderedWav = await readFile(resolve(downloadDir, renderedName));
      break;
    }
    await delay(100);
  }
  assert.ok(renderedWav, "Rendered-tone export must produce its own WAV download");
  assert.equal(renderedWav.toString("ascii", 0, 4), "RIFF");
  assert.equal(renderedWav.toString("ascii", 8, 12), "WAVE");
  assert.equal(renderedWav.readUInt16LE(22), 1, "Rendered WAV must be mono");
  assert.equal(renderedWav.readUInt32LE(24), 16000, "Rendered WAV must be 16 kHz");
  assert.equal(renderedWav.readUInt16LE(34), 16, "Rendered WAV must be PCM16");
  assert.equal(renderedWav.length, 44 + renderedWav.readUInt32LE(40), "Rendered WAV payload length must match its header");
  assert.ok(renderedWav.length > 44 + 16000, "Rendered WAV must contain the excitation and room-response tail");
  let renderedPeak = 0;
  for (let offset = 44; offset + 1 < renderedWav.length; offset += 2) {
    renderedPeak = Math.max(renderedPeak, Math.abs(renderedWav.readInt16LE(offset)) / 32768);
  }
  assert.ok(renderedPeak > 0.001, "Rendered WAV must contain non-silent audio");
  assert.ok(renderedPeak <= 0.951, "Rendered WAV must respect the documented 0.95 peak ceiling");

  await clickTrusted("#play-audio");
  let playing = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    playing = await evaluate('!document.querySelector("#stop-audio").disabled && document.querySelector("#audio-status").textContent.includes("Playing 440 Hz")');
    if (playing) break;
    await delay(50);
  }
  if (!playing) {
    const diagnostic = await evaluate(`({
      status: document.querySelector("#audio-status").textContent,
      playDisabled: document.querySelector("#play-audio").disabled,
      stopDisabled: document.querySelector("#stop-audio").disabled,
      focused: document.hasFocus(),
      visibility: document.visibilityState
    })`);
    assert.fail("Play must start the audio engine and enable Stop; browser state: " + JSON.stringify(diagnostic));
  }
  await evaluate(`(() => {
    const wet=document.querySelector("#wet-mix");
    wet.value="0.35"; wet.dispatchEvent(new Event("input",{bubbles:true}));
  })()`);
  assert.equal(await evaluate('document.querySelector("#wet-value").textContent'), "35%", "Wet control must update during playback");
  await evaluate('document.querySelector("#stop-audio").click()');
  assert.equal(await evaluate('document.querySelector("#stop-audio").disabled'), true, "Stop must disable after manual stop");
  assert.equal(await evaluate('document.querySelector("#audio-status").textContent'), "Playback stopped.");

  await evaluate('document.querySelector("#play-audio").click()');
  let restarted = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    restarted = await evaluate('!document.querySelector("#stop-audio").disabled');
    if (restarted) break;
    await delay(50);
  }
  assert.ok(restarted, "Playback must be restartable after manual stop");
  await delay(3300);
  const naturalEnd = await evaluate(`({
    stopDisabled: document.querySelector("#stop-audio").disabled,
    status: document.querySelector("#audio-status").textContent
  })`);
  assert.equal(naturalEnd.stopDisabled, true, "Stop must disable after natural playback completion");
  assert.equal(naturalEnd.status, "Playback finished.", "Natural completion must be announced");

  await evaluate(`(() => {
    const input=document.querySelector('[name="sx"]');
    input.value="99";
    document.querySelector("#controls").requestSubmit();
  })()`);
  const invalid = await evaluate('({state:document.querySelector("#status").dataset.state,message:document.querySelector("#status").textContent})');
  assert.equal(invalid.state, "error", "Out-of-room source position must produce a visible validation error");
  assert.match(invalid.message, /inside the room/i);

  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await delay(250);
  const mobile = await evaluate(`({
    viewport: document.documentElement.clientWidth,
    room: document.querySelector("#room-canvas").getBoundingClientRect().width,
    wave: document.querySelector("#wave-canvas").getBoundingClientRect().width
  })`);
  assert.ok(mobile.viewport <= 390 && mobile.room > 0 && mobile.wave > 0, "Canvases must remain laid out at a narrow viewport");
  console.log("Browser smoke tests passed: initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.");
} finally {
  try { socket?.close(); } catch {}
  chrome.kill("SIGTERM");
  server.close();
  await rm(downloadDir, { recursive: true, force: true });
}
