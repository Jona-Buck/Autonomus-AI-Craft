import { SpatialAudioEngine } from "./core/audio-engine.js";
import { createTrack } from "./core/track.js";
import { createClip, arrangementDuration } from "./core/arrangement.js";
import { ArrangementPlayback } from "./core/arrangement-playback.js";
import { drawWaveform } from "./core/waveform.js";
import { pointerToScene } from "./core/coordinates.js";
import { evaluateMotion, validateMotion } from "./core/motion.js";
import { renderSpatialArrangement, MAX_OFFLINE_EXPORT_SECONDS } from "./core/offline-render.js";
import { encodeStereoPcm16Wav } from "./core/wav.js";

const $ = (id) => document.getElementById(id);
const engine = new SpatialAudioEngine({ radius: 8, panningModel: "HRTF" });
const arrangementPlayback = new ArrangementPlayback(engine);
const tracks = new Map();
const clips = new Map();
let clipSequence = 0;
let selectedId = null;
let sequence = 0;
let playing = false;
let paused = false;
let playbackStartAt = 0;
let playbackOffset = 0;
let playbackDuration = 0;
let animationFrame = 0;
let dragPointer = null;
let clipPointer = null;
let meterSamples = null;
let meterAnalyserRef = null;
let exporting = false;

const elements = {
  files: $("audio-files"), import: $("import-button"), emptyImport: $("empty-import"),
  stage: $("spatial-stage"), layer: $("source-layer"), list: $("track-list"),
  arrangement: $("arrangement-lanes"), addClip: $("add-clip"), exportMix: $("export-mix"),
  count: $("track-count"), empty: $("empty-state"), inspector: $("source-inspector"),
  selected: $("selected-name"), position: $("position-readout"), gain: $("source-gain"),
  gainValue: $("gain-value"), muted: $("source-muted"), x: $("source-x"), y: $("source-y"), z: $("source-z"),
  remove: $("remove-source"), play: $("play-button"), pause: $("pause-button"), stop: $("stop-button"), scrub: $("timeline-scrub"), currentTime: $("timeline-current"), duration: $("timeline-duration"),
  model: $("panning-model"), status: $("engine-status"), title: $("transport-title"),
  detail: $("transport-detail"), announcer: $("announcer"),
  meter: $("master-meter"), meterFill: $("master-meter-fill"), meterValue: $("master-meter-value"),
  motionType: $("motion-type"), motionDuration: $("motion-duration"),
  motionTargetX: $("motion-target-x"), motionTargetY: $("motion-target-y"), motionTargetZ: $("motion-target-z"),
  motionTargets: $("motion-targets"), motionRadius: $("motion-radius"), motionRadiusWrap: $("motion-radius-wrap"),
  motionOrbitControls: $("motion-orbit-controls"), motionPlane: $("motion-plane"), motionClockwise: $("motion-clockwise"),
  motionLoop: $("motion-loop"), motionLoopRow: $("motion-loop-row"), applyMotion: $("apply-motion"),
  sequenceEditor: $("sequence-editor"), keyframeList: $("keyframe-list"), addKeyframe: $("add-keyframe"),
  sequenceLoop: $("sequence-loop"), sequencePreviewTime: $("sequence-preview-time"),
  previewSequence: $("preview-sequence"), sequenceError: $("sequence-error")
};

function announce(message) { elements.announcer.textContent = message; }
function formatTime(seconds) { return Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "—"; }
function current() { return selectedId ? tracks.get(selectedId) : null; }

function selectTrack(id) {
  if (!tracks.has(id)) return;
  const activeMarker = document.activeElement?.closest?.(".source-marker");
  const restoreMarkerFocus = activeMarker?.dataset.trackId === id;
  selectedId = id;
  render();
  if (restoreMarkerFocus) {
    const nextMarker = [...elements.layer.querySelectorAll(".source-marker")]
      .find(node => node.dataset.trackId === id);
    nextMarker?.focus();
  }
}

function renderPosition(id, position) {
  const item = tracks.get(id);
  if (!item) return;
  item.position = { x: position.x, y: position.y, z: position.z };
  engine.setTrackPosition(id, item.position);
  const marker = [...elements.layer.querySelectorAll(".source-marker")].find(node => node.dataset.trackId === id);
  if (marker) {
    Object.assign(marker.style, markerPosition(item.position));
    marker.setAttribute("aria-label", `${item.name}, Position X ${item.position.x.toFixed(2)}, Y ${item.position.y.toFixed(2)}`);
  }
  if (selectedId === id) syncInspector();
}

function setPosition(id, position) {
  const item = tracks.get(id);
  if (!item) return;
  item.motion = { type: "stationary" };
  item.motionBasePosition = { x: position.x, y: position.y, z: position.z };
  renderPosition(id, position);
  if (selectedId === id) syncMotionControls();
}

function updateMotionPositions(playhead) {
  for (const [id, item] of tracks) {
    const base = item.motionBasePosition ?? item.position;
    const position = evaluateMotion(item.motion ?? { type: "stationary" }, base, Math.max(0, playhead));
    renderPosition(id, position);
  }
}

function markerPosition(position) {
  return { left: `${(position.x + 1) * 50}%`, top: `${(1 - position.y) * 50}%` };
}

function renderStage() {
  elements.layer.replaceChildren();
  for (const [index, item] of [...tracks.values()].entries()) {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "source-marker";
    marker.dataset.trackId = item.id;
    marker.textContent = String(index + 1).padStart(2, "0");
    marker.setAttribute("aria-label", `${item.name}, Position X ${item.position.x.toFixed(2)}, Y ${item.position.y.toFixed(2)}`);
    marker.setAttribute("aria-pressed", String(item.id === selectedId));
    Object.assign(marker.style, markerPosition(item.position));
    marker.addEventListener("click", () => selectTrack(item.id));
    marker.addEventListener("keydown", (event) => {
      if (![ "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown" ].includes(event.key)) return;
      event.preventDefault();
      const delta = event.shiftKey ? 0.1 : 0.025;
      const next = { ...item.position };
      if (event.key === "ArrowLeft") next.x -= delta;
      if (event.key === "ArrowRight") next.x += delta;
      if (event.key === "ArrowUp") next.y += delta;
      if (event.key === "ArrowDown") next.y -= delta;
      setPosition(item.id, { x: Math.max(-1, Math.min(1, next.x)), y: Math.max(-1, Math.min(1, next.y)), z: next.z });
      elements.layer.querySelectorAll("button")[ [...tracks.keys()].indexOf(item.id) ]?.focus();
    });
    marker.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      dragPointer = { id: item.id, pointerId: event.pointerId };
      marker.setPointerCapture(event.pointerId);
      selectedId = item.id;
      elements.layer.querySelectorAll(".source-marker").forEach(node => {
        node.setAttribute("aria-pressed", String(node.dataset.trackId === selectedId));
      });
      renderList();
      syncInspector();
    });
    marker.addEventListener("pointermove", (event) => {
      if (!dragPointer || dragPointer.id !== item.id || dragPointer.pointerId !== event.pointerId) return;
      const rect = elements.stage.getBoundingClientRect();
      const point = pointerToScene(event.clientX, event.clientY, rect, item.position.z);
      setPosition(item.id, point);
    });
    marker.addEventListener("pointerup", () => { dragPointer = null; });
    marker.addEventListener("pointercancel", () => { dragPointer = null; });
    elements.layer.append(marker);
  }
}

function renderList() {
  elements.list.replaceChildren();
  if (!tracks.size) {
    const empty = document.createElement("div");
    empty.className = "track-placeholder";
    empty.textContent = "Noch keine Audiospuren · Importiere eine Datei, um zu beginnen.";
    elements.list.append(empty);
  }
  for (const [index, item] of [...tracks.values()].entries()) {
    const row = document.createElement("div");
    row.className = `track-row${item.id === selectedId ? " selected" : ""}`;
    const number = document.createElement("span"); number.className = "track-index"; number.textContent = String(index + 1).padStart(2, "0");
    const nameWrap = document.createElement("div");
    const name = document.createElement("div"); name.className = "track-name"; name.textContent = item.name; name.title = item.name;
    const meta = document.createElement("span"); meta.className = "track-meta"; meta.textContent = `${formatTime(item.buffer.duration)} · ${item.buffer.numberOfChannels} CH`;
    nameWrap.append(name, meta);
    nameWrap.addEventListener("click", () => selectTrack(item.id));
    const gain = document.createElement("input"); gain.className = "track-gain"; gain.type = "range"; gain.min = "0"; gain.max = "200"; gain.value = String(Math.round(item.gain * 100)); gain.setAttribute("aria-label", `Lautstärke ${item.name}`);
    gain.addEventListener("input", () => { item.gain = Number(gain.value) / 100; engine.setTrackGain(item.id, item.gain); if (selectedId === item.id) syncInspector(); });
    const mute = document.createElement("button"); mute.type = "button"; mute.className = "track-action"; mute.dataset.action = "mute"; mute.dataset.trackId = item.id; mute.textContent = item.muted ? "M" : "◖"; mute.setAttribute("aria-label", item.muted ? `${item.name} Stummschaltung aufheben` : `${item.name} stummschalten`); mute.setAttribute("aria-pressed", String(item.muted));
    mute.addEventListener("click", () => {
      const restoreFocus = document.activeElement === mute;
      item.muted = !item.muted;
      engine.setTrackMuted(item.id, item.muted);
      render();
      if (restoreFocus) {
        const nextMute = [...elements.list.querySelectorAll('button[data-action="mute"]')]
          .find(node => node.dataset.trackId === item.id);
        nextMute?.focus();
      }
    });
    const choose = document.createElement("button"); choose.type = "button"; choose.className = "track-action"; choose.textContent = "↗"; choose.setAttribute("aria-label", `${item.name} auswählen`); choose.addEventListener("click", () => selectTrack(item.id));
    row.append(number, nameWrap, gain, mute, choose);
    elements.list.append(row);
  }
}

function getArrangement() { return { trackIds: [...tracks.keys()], clips: [...clips.values()] }; }
function updateArrangementDuration() { playbackDuration = arrangementDuration([...clips.values()]); }
function renderArrangement() {
  elements.arrangement.replaceChildren();
  updateArrangementDuration();
  elements.addClip.disabled = tracks.size === 0;
  if (!tracks.size) {
    const empty = document.createElement("div");
    empty.className = "track-placeholder";
    empty.textContent = "Importiere eine Audiodatei, um den ersten Clip anzulegen.";
    elements.arrangement.append(empty);
    return;
  }
  const scale = Math.max(1, playbackDuration);
  for (const track of tracks.values()) {
    const lane = document.createElement("section");
    lane.className = "arrangement-lane";
    lane.dataset.trackId = track.id;
    const heading = document.createElement("div");
    heading.className = "arrangement-lane-heading";
    const name = document.createElement("strong");
    name.textContent = track.name;
    const meta = document.createElement("span");
    const laneClips = [...clips.values()].filter(clip => clip.trackId === track.id);
    meta.textContent = `${laneClips.length} Clip(s) · ${formatTime(playbackDuration)}`;
    heading.append(name, meta);
    const timeline = document.createElement("div");
    timeline.className = "clip-timeline";
    timeline.setAttribute("role", "group");
    timeline.setAttribute("aria-label", `Timeline ${track.name}`);
    for (const clip of laneClips) {
      const block = document.createElement("div");
      block.className = "clip-block";
      block.dataset.clipId = clip.id;
      block.style.left = `${clip.timelineStart / scale * 100}%`;
      block.style.width = `${Math.max(1.5, clip.duration / scale * 100)}%`;
      const waveform = document.createElement("canvas");
      waveform.className = "clip-waveform";
      waveform.width = 240;
      waveform.height = 36;
      waveform.setAttribute("aria-hidden", "true");
      drawWaveform(waveform, track.buffer, clip.sourceIn, clip.sourceOut);
      const clipLabel = document.createElement("span");
      clipLabel.className = "clip-label";
      clipLabel.textContent = clip.id;
      block.append(waveform, clipLabel);
      block.title = `${formatTime(clip.timelineStart)} – ${formatTime(clip.timelineEnd)}`;
      block.setAttribute("role", "group");
      block.setAttribute("aria-label", `${clip.id}, Start ${clip.timelineStart.toFixed(2)} Sekunden, Dauer ${clip.duration.toFixed(2)} Sekunden`);
      const leftHandle = document.createElement("button");
      leftHandle.type = "button";
      leftHandle.className = "clip-trim-handle clip-trim-left";
      leftHandle.dataset.edge = "left";
      leftHandle.setAttribute("aria-label", `${clip.id} Anfang trimmen`);
      leftHandle.title = "Anfang trimmen";
      const rightHandle = document.createElement("button");
      rightHandle.type = "button";
      rightHandle.className = "clip-trim-handle clip-trim-right";
      rightHandle.dataset.edge = "right";
      rightHandle.setAttribute("aria-label", `${clip.id} Ende trimmen`);
      rightHandle.title = "Ende trimmen";
      for (const handle of [leftHandle, rightHandle]) {
        handle.addEventListener("pointerdown", event => beginClipPointer(event, clip, handle.dataset.edge));
        handle.addEventListener("keydown", event => {
          if (![ "ArrowLeft", "ArrowRight" ].includes(event.key)) return;
          event.preventDefault();
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const amount = event.shiftKey ? 0.25 : 0.05;
          adjustClip(clip.id, handle.dataset.edge === "left" ? "trim-left" : "trim-right", direction * amount);
        });
      }
      block.append(leftHandle, rightHandle);
      block.addEventListener("pointerdown", event => {
        if (event.target.closest(".clip-trim-handle")) return;
        beginClipPointer(event, clip, "move");
      });
      timeline.append(block);
    }
    lane.append(heading, timeline);
    const editor = document.createElement("div");
    editor.className = "clip-editor-list";
    for (const clip of laneClips) {
      const card = document.createElement("div");
      card.className = "clip-card";
      card.dataset.clipId = clip.id;
      const title = document.createElement("strong");
      title.textContent = clip.id;
      const fields = document.createElement("div");
      fields.className = "clip-fields";
      for (const [field, value, label, max] of [
        ["timelineStart", clip.timelineStart, "Start (s)", 86400],
        ["sourceIn", clip.sourceIn, "Quelle ab (s)", clip.sourceDuration],
        ["sourceOut", clip.sourceOut, "Quelle bis (s)", clip.sourceDuration]
      ]) {
        const wrapper = document.createElement("label");
        wrapper.textContent = label;
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.max = String(max);
        input.step = "0.05";
        input.value = String(value);
        input.dataset.field = field;
        input.setAttribute("aria-label", `${clip.id} ${label}`);
        input.addEventListener("change", () => commitClipEdit(clip.id, card));
        wrapper.append(input);
        fields.append(wrapper);
      }
      const actions = document.createElement("div");
      actions.className = "clip-actions";
      const duplicate = document.createElement("button");
      duplicate.type = "button";
      duplicate.className = "track-action";
      duplicate.textContent = "＋";
      duplicate.setAttribute("aria-label", `${clip.id} duplizieren`);
      duplicate.addEventListener("click", () => duplicateClip(clip.id));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "track-action";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `${clip.id} entfernen`);
      remove.addEventListener("click", () => removeClip(clip.id));
      actions.append(duplicate, remove);
      card.append(title, fields, actions);
      editor.append(card);
    }
    lane.append(editor);
    elements.arrangement.append(lane);
  }
}
const MIN_CLIP_SECONDS = 0.05;

function clipCandidate(clip, mode, delta) {
  const next = { ...clip };
  if (mode === "move") {
    next.timelineStart = Math.max(0, clip.timelineStart + delta);
  } else if (mode === "trim-left") {
    const minDelta = -clip.sourceIn;
    const maxDelta = Math.min(clip.timelineStart, clip.sourceOut - clip.sourceIn - MIN_CLIP_SECONDS);
    const applied = Math.max(minDelta, Math.min(maxDelta, delta));
    next.timelineStart = clip.timelineStart + applied;
    next.sourceIn = clip.sourceIn + applied;
  } else if (mode === "trim-right") {
    next.sourceOut = Math.max(clip.sourceIn + MIN_CLIP_SECONDS, Math.min(clip.sourceDuration, clip.sourceOut + delta));
  }
  return createClip(next);
}

function captureClipControlFocus(clipId) {
  const active = document.activeElement;
  const block = active?.closest?.(".clip-block");
  if (block?.dataset.clipId === clipId && active.classList.contains("clip-trim-handle")) {
    return { kind: "trim", edge: active.dataset.edge };
  }
  const card = active?.closest?.(".clip-card");
  if (card?.dataset.clipId === clipId && active.dataset.field) {
    return { kind: "field", field: active.dataset.field };
  }
  return null;
}

function restoreClipControlFocus(clipId, focus) {
  if (!focus) return;
  if (focus.kind === "trim") {
    const block = [...elements.arrangement.querySelectorAll(".clip-block")]
      .find(node => node.dataset.clipId === clipId);
    block?.querySelector(`.clip-trim-handle[data-edge="${focus.edge}"]`)?.focus();
    return;
  }
  if (focus.kind === "field") {
    const card = [...elements.arrangement.querySelectorAll(".clip-card")]
      .find(node => node.dataset.clipId === clipId);
    card?.querySelector(`[data-field="${focus.field}"]`)?.focus();
  }
}

function adjustClip(clipId, mode, delta) {
  const clip = clips.get(clipId);
  if (!clip) return;
  const focus = captureClipControlFocus(clipId);
  try {
    if (playing || paused) stopAll();
    clips.set(clipId, clipCandidate(clip, mode, delta));
    render();
    restoreClipControlFocus(clipId, focus);
    announce(`${clipId} aktualisiert.`);
  } catch (error) {
    announce(`Clip konnte nicht angepasst werden: ${error.message}`);
  }
}

function beginClipPointer(event, clip, edge) {
  if (event.button !== 0 || clipPointer) return;
  event.preventDefault();
  if (playing || paused) stopAll();
  const block = event.currentTarget.closest(".clip-block");
  const timeline = block?.closest(".clip-timeline");
  if (!block || !timeline) return;
  const rect = timeline.getBoundingClientRect();
  const mode = edge === "left" ? "trim-left" : edge === "right" ? "trim-right" : "move";
  clipPointer = {
    clipId: clip.id, mode, pointerId: event.pointerId, startX: event.clientX,
    width: Math.max(1, rect.width), scale: Math.max(1, playbackDuration),
    original: clip, draft: clip, block
  };
  block.setPointerCapture(event.pointerId);
  block.classList.add("is-dragging");
}

function moveClipPointer(event) {
  const drag = clipPointer;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const delta = (event.clientX - drag.startX) / drag.width * drag.scale;
  try {
    const candidate = clipCandidate(drag.original, drag.mode, delta);
    drag.draft = candidate;
    const scale = Math.max(1, playbackDuration);
    drag.block.style.left = `${candidate.timelineStart / scale * 100}%`;
    drag.block.style.width = `${Math.max(1.5, candidate.duration / scale * 100)}%`;
    drag.block.title = `${formatTime(candidate.timelineStart)} – ${formatTime(candidate.timelineEnd)}`;
  } catch {
    // Keep the last valid preview while the pointer is outside legal trim bounds.
  }
}

function finishClipPointer(event) {
  const drag = clipPointer;
  if (!drag || drag.pointerId !== event.pointerId) return;
  clipPointer = null;
  drag.block.classList.remove("is-dragging");
  if (drag.draft !== drag.original) {
    clips.set(drag.clipId, drag.draft);
    render();
    announce(`${drag.clipId} aktualisiert.`);
  }
}

function cancelClipPointer(event) {
  const drag = clipPointer;
  if (!drag || drag.pointerId !== event.pointerId) return;
  clipPointer = null;
  drag.block.classList.remove("is-dragging");
  renderArrangement();
}

// Listen at the window in capture phase so pointer capture remains reliable
// even if a drag crosses clip/lane boundaries or the original target changes.
window.addEventListener("pointermove", moveClipPointer, true);
window.addEventListener("pointerup", finishClipPointer, true);
window.addEventListener("pointercancel", cancelClipPointer, true);

function commitClipEdit(clipId, card) {
  const clip = clips.get(clipId);
  if (!clip) return;
  const focus = captureClipControlFocus(clipId);
  try {
    const value = field => Number(card.querySelector(`[data-field="${field}"]`).value);
    const updated = createClip({ ...clip, timelineStart: value("timelineStart"), sourceIn: value("sourceIn"), sourceOut: value("sourceOut") });
    if (playing || paused) stopAll();
    clips.set(clipId, updated);
    render();
    restoreClipControlFocus(clipId, focus);
    announce(`${clipId} aktualisiert.`);
  } catch (error) {
    announce(`Clip ungültig: ${error.message}`);
    renderArrangement();
    restoreClipControlFocus(clipId, focus);
  }
}
function duplicateClip(clipId) {
  const clip = clips.get(clipId);
  if (!clip) return;
  if (playing || paused) stopAll();
  const id = `clip-${++clipSequence}`;
  clips.set(id, createClip({ ...clip, id, timelineStart: clip.timelineEnd + 0.25 }));
  render();
  announce(`${clipId} wurde als ${id} dupliziert.`);
}
function removeClip(clipId) {
  const removed = clips.get(clipId);
  if (!removed) return;
  const activeCard = document.activeElement?.closest?.(".clip-card");
  const restoreFocus = activeCard?.dataset.clipId === clipId;
  if (playing || paused) stopAll();
  clips.delete(clipId);
  const sameTrack = [...clips.values()]
    .filter(clip => clip.trackId === removed.trackId)
    .sort((a, b) => a.timelineStart - b.timelineStart);
  const nextClip = sameTrack.find(clip => clip.timelineStart >= removed.timelineStart) ?? sameTrack.at(-1);
  render();
  if (restoreFocus) {
    const nextCard = nextClip && [...elements.arrangement.querySelectorAll(".clip-card")]
      .find(card => card.dataset.clipId === nextClip.id);
    (nextCard?.querySelector('.clip-actions button[aria-label$="entfernen"]') ?? elements.addClip).focus();
  }
  announce(`${clipId} entfernt.`);
}
function addClipForTrack(trackId) {
  const track = tracks.get(trackId);
  if (!track) return;
  if (playing || paused) stopAll();
  const existing = [...clips.values()].filter(clip => clip.trackId === trackId);
  const last = existing.sort((a, b) => a.timelineEnd - b.timelineEnd).at(-1);
  const id = `clip-${++clipSequence}`;
  clips.set(id, createClip({
    id, trackId, sourceDuration: track.buffer.duration,
    timelineStart: last ? last.timelineEnd + 0.25 : 0,
    sourceIn: last?.sourceIn ?? 0,
    sourceOut: last?.sourceOut ?? track.buffer.duration,
    gain: last?.gain ?? 1
  }));
  render();
  announce(`Neuer Clip auf ${track.name} angelegt.`);
}

function syncInspector() {
  const item = current();
  elements.empty.hidden = Boolean(item);
  elements.inspector.hidden = !item;
  if (!item) {
    elements.selected.textContent = "Keine Quelle ausgewählt";
    elements.position.textContent = "X 0.00 · Y 0.00 · Z 0.00";
    return;
  }
  elements.selected.textContent = item.name;
  elements.position.textContent = `X ${item.position.x.toFixed(2)} · Y ${item.position.y.toFixed(2)} · Z ${item.position.z.toFixed(2)}`;
  elements.gain.value = String(Math.round(item.gain * 100));
  elements.gainValue.textContent = `${Math.round(item.gain * 100)} %`;
  elements.muted.checked = item.muted;
  elements.x.value = item.position.x.toFixed(2);
  elements.y.value = item.position.y.toFixed(2);
  elements.z.value = item.position.z.toFixed(2);
}
function syncMotionControls() {
  const item = current();
  if (!item) return;
  const motion = item.motion ?? { type: "stationary" };
  const base = item.motionBasePosition ?? item.position;
  elements.motionType.value = motion.type;
  elements.motionDuration.value = String(motion.duration ?? 8);
  elements.sequenceLoop.checked = Boolean(motion.loop);
  renderKeyframeEditor(motion.type === "sequence" ? motion.keyframes : [
    { time: 0, position: { ...base } },
    { time: Number(elements.motionDuration.value) || 8, position: { x: Math.max(-1, Math.min(1, base.x + 0.5)), y: base.y, z: base.z } }
  ]);
  elements.motionTargetX.value = String(motion.to?.x ?? Math.max(-1, Math.min(1, base.x + 0.6)));
  elements.motionTargetY.value = String(motion.to?.y ?? base.y);
  elements.motionTargetZ.value = String(motion.to?.z ?? base.z);
  elements.motionRadius.value = String(motion.radius ?? 0.35);
  elements.motionPlane.value = motion.plane ?? "xz";
  elements.motionClockwise.checked = Boolean(motion.clockwise);
  elements.motionLoop.checked = Boolean(motion.loop);
  updateMotionControlVisibility();
}

function updateMotionControlVisibility() {
  const type = elements.motionType.value;
  elements.motionTargets.hidden = type !== "linear";
  elements.motionRadiusWrap.hidden = type !== "orbit";
  elements.sequenceEditor.hidden = type !== "sequence";
  elements.motionOrbitControls.hidden = type !== "orbit";
  elements.motionLoopRow.hidden = type !== "linear";
}

function render() {
  renderStage(); renderList(); renderArrangement(); syncInspector(); syncMotionControls();
  elements.count.textContent = String(tracks.size).padStart(2, "0");
  elements.play.disabled = clips.size === 0;
  elements.exportMix.disabled = clips.size === 0 || exporting;
  elements.applyMotion.disabled = !current();
  elements.play.textContent = paused ? "▶" : "▶";
  elements.play.setAttribute("aria-label", paused ? "Wiedergabe fortsetzen" : "Alle Spuren abspielen");
  elements.pause.disabled = !playing;
  elements.pause.textContent = "Ⅱ";
  elements.pause.setAttribute("aria-label", "Wiedergabe pausieren");
  elements.stop.disabled = !playing && !paused;
  elements.scrub.disabled = clips.size === 0;
  elements.scrub.max = String(Math.max(0, playbackDuration));
  updateTimelineDisplay();
}
function setStatus(message) { elements.status.textContent = message.toUpperCase(); }

async function importFiles(files) {
  const incoming = [...files].filter(file => file.type.startsWith("audio/") || /\.(wav|mp3|ogg|flac|m4a|aac)$/i.test(file.name));
  if (!incoming.length) { announce("Keine unterstützte Audiodatei ausgewählt."); return; }
  if (playing || paused) stopAll();
  let imported = 0;
  const failures = [];
  for (const file of incoming) {
    try {
      setStatus("Audio wird dekodiert");
      const buffer = await engine.decodeFile(file);
      const id = `source-${++sequence}`;
      const model = createTrack({ id, name: file.name.replace(/\.[^.]+$/, "") || file.name, position: { x: 0, y: 0, z: 0 } });
      engine.addTrack(model, buffer);
      tracks.set(id, { ...model, buffer, motionBasePosition: { ...model.position } });
      const clipId = `clip-${++clipSequence}`;
      clips.set(clipId, createClip({ id: clipId, trackId: id, sourceDuration: buffer.duration, timelineStart: 0, sourceIn: 0, sourceOut: buffer.duration, gain: 1 }));
      selectedId = id;
      imported += 1;
    } catch (error) {
      failures.push({ name: file.name, message: error.message });
    }
  }
  const failed = failures.length;
  let announcement;
  if (failed === 0) {
    setStatus("Engine bereit");
    announcement = incoming.length === 1
      ? `${incoming[0].name} wurde importiert.`
      : `${imported} Audiodateien importiert.`;
  } else {
    const details = failures.map(({ name, message }) => `${name}: ${message}`).join("; ");
    if (imported === 0) {
      setStatus("Import fehlgeschlagen");
      announcement = `Import fehlgeschlagen: ${failed} Datei(en) konnten nicht importiert werden. ${details}`;
    } else {
      setStatus("Import teilweise fehlgeschlagen");
      announcement = `Import teilweise fehlgeschlagen: ${imported} importiert, ${failed} fehlgeschlagen. ${details}`;
    }
  }
  render();
  announce(announcement);
}
function renderKeyframeEditor(keyframes) {
  elements.keyframeList.replaceChildren();
  keyframes.forEach((frame, index) => {
    const row = document.createElement("div");
    row.className = "keyframe-row";
    row.dataset.index = String(index);
    const heading = document.createElement("div");
    heading.className = "keyframe-row-heading";
    const title = document.createElement("strong");
    title.textContent = `K${index + 1}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "keyframe-remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Keyframe ${index + 1} entfernen`);
    remove.disabled = index === 0 || index === keyframes.length - 1;
    heading.append(title, remove);
    const fields = document.createElement("div");
    fields.className = "keyframe-fields";
    for (const [field, value, label, min, max] of [
      ["time", frame.time, "t", "0", "86400"],
      ["x", frame.position.x, "X", "-1", "1"],
      ["y", frame.position.y, "Y", "-1", "1"],
      ["z", frame.position.z, "Z", "-1", "1"]
    ]) {
      const wrapper = document.createElement("label");
      wrapper.textContent = label;
      const input = document.createElement("input");
      input.type = "number";
      input.step = field === "time" ? "0.1" : "0.01";
      input.min = min;
      input.max = max;
      input.value = String(value);
      input.dataset.field = field;
      input.setAttribute("aria-label", `Keyframe ${index + 1} ${label}`);
      wrapper.append(input);
      fields.append(wrapper);
    }
    row.append(heading, fields);
    elements.keyframeList.append(row);
  });
}
function readSequenceDefinition() {
  const duration = Number(elements.motionDuration.value);
  const keyframes = [...elements.keyframeList.querySelectorAll(".keyframe-row")].map(row => {
    const value = field => row.querySelector(`[data-field="${field}"]`).valueAsNumber;
    return { time: value("time"), position: { x: value("x"), y: value("y"), z: value("z") } };
  });
  return validateMotion({ type: "sequence", duration, loop: elements.sequenceLoop.checked, keyframes });
}
function addSequenceKeyframe() {
  const item = current();
  if (!item) return;
  try {
    const duration = Number(elements.motionDuration.value);
    const rows = [...elements.keyframeList.querySelectorAll(".keyframe-row")];
    if (rows.length >= 64) throw new RangeError("Maximal 64 Keyframes erlaubt.");
    const read = row => ({
      time: row.querySelector('[data-field="time"]').valueAsNumber,
      position: {
        x: row.querySelector('[data-field="x"]').valueAsNumber,
        y: row.querySelector('[data-field="y"]').valueAsNumber,
        z: row.querySelector('[data-field="z"]').valueAsNumber
      }
    });
    const frames = rows.map(read);
    frames[frames.length - 1].time = duration;
    const previous = frames[frames.length - 2];
    const last = frames[frames.length - 1];
    const time = (previous.time + last.time) / 2;
    if (!(time > previous.time && time < last.time)) throw new RangeError("Zwischen den letzten Punkten ist kein Platz für einen weiteren Keyframe.");
    const existing = validateMotion({ type: "sequence", duration, loop: elements.sequenceLoop.checked, keyframes: frames });
    const position = evaluateMotion(existing, item.motionBasePosition ?? item.position, time);
    frames.splice(frames.length - 1, 0, { time, position });
    renderKeyframeEditor(frames);
    elements.sequenceError.textContent = "";
    announce("Keyframe hinzugefügt.");
  } catch (error) {
    elements.sequenceError.textContent = error.message;
    announce(error.message);
  }
}
function previewSequencePosition() {
  const item = current();
  if (!item) return;
  try {
    const motion = readSequenceDefinition();
    const time = Number(elements.sequencePreviewTime.value);
    if (!Number.isFinite(time) || time < 0 || time > motion.duration) throw new RangeError("Vorschauzeit muss innerhalb der Sequenzdauer liegen.");
    if (playing) pauseAll();
    const position = evaluateMotion(motion, item.motionBasePosition ?? item.position, time);
    renderPosition(item.id, position);
    elements.sequenceError.textContent = "";
    announce(`Vorschau bei ${time.toFixed(1)} Sekunden.`);
  } catch (error) {
    elements.sequenceError.textContent = error.message;
    announce(`Sequenz ungültig: ${error.message}`);
  }
}
function applySelectedMotion() {
  const item = current();
  if (!item) return;
  const type = elements.motionType.value;
  const duration = Number(elements.motionDuration.value);
  const base = { ...item.position };
  let definition;
  if (type === "stationary") {
    definition = { type: "stationary" };
  } else if (type === "linear") {
    definition = {
      type: "linear", from: base,
      to: { x: Number(elements.motionTargetX.value), y: Number(elements.motionTargetY.value), z: Number(elements.motionTargetZ.value) },
      duration, loop: elements.motionLoop.checked
    };
  } else if (type === "sequence") {
    definition = readSequenceDefinition();
  } else {
    definition = {
      type: "orbit",
      center: base,
      radius: Number(elements.motionRadius.value),
      duration,
      plane: elements.motionPlane.value,
      clockwise: elements.motionClockwise.checked
    };
  }
  try {
    item.motion = validateMotion(definition);
    item.motionBasePosition = base;
    elements.sequenceError.textContent = "";
    if (type === "sequence") renderKeyframeEditor(item.motion.keyframes);
    updateMotionPositions(getPlayhead());
    syncMotionControls();
    announce(`${type === "stationary" ? "Feste Position" : type === "linear" ? "Lineare Bewegung" : type === "sequence" ? "Keyframe-Sequenz" : "Orbit"} für ${item.name} übernommen.`);
    elements.title.textContent = "Bewegung konfiguriert";
    elements.detail.textContent = "Die Quelle folgt ihrer Bewegung synchron zur Timeline.";
  } catch (error) {
    if (type === "sequence") elements.sequenceError.textContent = error.message;
    announce(`Bewegung ungültig: ${error.message}`);
  }
}

function formatClock(seconds) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, "0")}`;
}
function getPlayhead() {
  if (playing) return Math.min(playbackDuration, arrangementPlayback.currentTime);
  return Math.min(playbackDuration, playbackOffset);
}
function updateTimelineDisplay() {
  const position = getPlayhead();
  elements.scrub.value = String(position);
  elements.currentTime.textContent = formatClock(position);
  elements.duration.textContent = formatClock(playbackDuration);
}
function updateMasterMeter() {
  const analyser = engine.getMasterAnalyser();
  if (!playing || !analyser) {
    elements.meterFill.style.width = "0%";
    elements.meterValue.textContent = "−∞ dBFS";
    elements.meter.setAttribute("aria-valuenow", "-60");
    return;
  }
  if (meterAnalyserRef !== analyser || !meterSamples || meterSamples.length !== analyser.fftSize) {
    meterAnalyserRef = analyser;
    meterSamples = new Float32Array(analyser.fftSize);
  }
  analyser.getFloatTimeDomainData(meterSamples);
  let peak = 0;
  for (let index = 0; index < meterSamples.length; index++) peak = Math.max(peak, Math.abs(meterSamples[index]));
  const db = peak > 0 ? 20 * Math.log10(peak) : -60;
  const bounded = Math.max(-60, Math.min(0, db));
  elements.meterFill.style.width = (((bounded + 60) / 60) * 100) + "%";
  elements.meterValue.textContent = peak > 0 ? db.toFixed(1) + " dBFS" : "−∞ dBFS";
  elements.meter.setAttribute("aria-valuenow", bounded.toFixed(1));
}
function tickTimeline() {
  if (!playing) return;
  updateMasterMeter();
  const position = getPlayhead();
  updateTimelineDisplay();
  updateMotionPositions(position);
  if (position >= playbackDuration) {
    stopAll();
    elements.title.textContent = "Wiedergabe abgeschlossen";
    elements.detail.textContent = "Alle Spuren wurden abgespielt.";
    return;
  }
  animationFrame = requestAnimationFrame(tickTimeline);
}
async function playAll() {
  if (!clips.size || playing) return;
  try {
    updateArrangementDuration();
    if (!paused) playbackOffset = 0;
    if (playbackOffset >= playbackDuration) playbackOffset = 0;
    updateMotionPositions(playbackOffset);
    const result = await arrangementPlayback.play(getArrangement(), playbackOffset);
    playing = arrangementPlayback.playing;
    paused = false;
    setStatus("Wiedergabe");
    elements.title.textContent = "Wiedergabe läuft";
    elements.detail.textContent = `${result.scheduled} Clip(s) · synchroner Transport · ${elements.model.value}`;
    render();
    cancelAnimationFrame(animationFrame);
    animationFrame = requestAnimationFrame(tickTimeline);
  } catch (error) {
    arrangementPlayback.stop();
    engine.stopAll(); playing = false; paused = false; playbackOffset = 0;
    setStatus("Audiofehler");
    elements.title.textContent = "Wiedergabe nicht möglich";
    elements.detail.textContent = error.message;
    announce(`Wiedergabe fehlgeschlagen: ${error.message}`);
    render();
  }
}

async function exportStereoMix() {
  if (!clips.size || exporting) return;
  updateArrangementDuration();
  if (playbackDuration > MAX_OFFLINE_EXPORT_SECONDS) {
    announce(`Der Mix ist länger als das Exportlimit von ${MAX_OFFLINE_EXPORT_SECONDS} Sekunden.`);
    return;
  }
  exporting = true;
  elements.exportMix.disabled = true;
  elements.exportMix.textContent = "Wird gerendert …";
  setStatus("Stereo-Mix wird offline gerendert");
  let downloadUrl = null;
  let downloadAnchor = null;
  try {
    const rendered = await renderSpatialArrangement({
      tracks,
      clips: [...clips.values()],
      duration: playbackDuration,
      panningModel: elements.model.value,
      radius: 8
    });
    if (!rendered || rendered.numberOfChannels < 2) throw new Error("Offline renderer did not return stereo audio.");
    const wav = encodeStereoPcm16Wav(
      rendered.getChannelData(0),
      rendered.getChannelData(1),
      rendered.sampleRate
    );
    downloadUrl = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
    downloadAnchor = document.createElement("a");
    downloadAnchor.href = downloadUrl;
    downloadAnchor.download = "orbit-spatial-mix.wav";
    document.body.append(downloadAnchor);
    downloadAnchor.click();
    setStatus("Export abgeschlossen");
    elements.title.textContent = "Stereo-WAV exportiert";
    elements.detail.textContent = `${formatTime(rendered.duration)} · ${rendered.sampleRate} Hz · PCM 16 Bit · ${elements.model.value}`;
    announce("Der räumliche Stereo-Mix wurde lokal als WAV exportiert.");
  } catch (error) {
    setStatus("Export fehlgeschlagen");
    elements.title.textContent = "Export nicht möglich";
    elements.detail.textContent = error.message;
    announce(`Stereo-Export fehlgeschlagen: ${error.message}`);
  } finally {
    downloadAnchor?.remove();
    if (downloadUrl) window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    exporting = false;
    elements.exportMix.textContent = "↓ Stereo-WAV exportieren";
    render();
  }
}

function pauseAll() {
  if (!playing || !engine.context) return;
  playbackOffset = arrangementPlayback.pause();
  updateMotionPositions(playbackOffset);
  engine.stopAll();
  playing = false;
  paused = playbackOffset < playbackDuration;
  cancelAnimationFrame(animationFrame);
  updateMasterMeter();
  setStatus("Pausiert");
  elements.title.textContent = "Wiedergabe pausiert";
  elements.detail.textContent = "Play setzt alle Spuren synchron an dieser Position fort.";
  render();
}
function stopAll() {
  arrangementPlayback.stop();
  engine.stopAll();
  playing = false;
  paused = false;
  playbackOffset = 0;
  updateMotionPositions(0);
  cancelAnimationFrame(animationFrame);
  updateMasterMeter();
  setStatus("Engine bereit");
  elements.title.textContent = "Wiedergabe gestoppt";
  elements.detail.textContent = "Alle aktiven Quellen wurden angehalten.";
  render();
}
function scrubTo(value) {
  const next = Math.max(0, Math.min(playbackDuration, Number(value)));
  if (playing) pauseAll();
  playbackOffset = next;
  updateMotionPositions(next);
  paused = next < playbackDuration;
  if (!paused) playbackOffset = 0;
  updateTimelineDisplay();
  render();
  elements.title.textContent = paused ? "Position vorgemerkt" : "Bereit zum Abspielen";
  elements.detail.textContent = paused ? "Play setzt die Wiedergabe an der gewählten Position fort." : "Importiere eine Audiodatei, um loszulegen.";
}
function updatePositionFromInputs() {
  const item = current(); if (!item) return;
  const position = { x: Number(elements.x.value), y: Number(elements.y.value), z: Number(elements.z.value) };
  if (![position.x, position.y, position.z].every(value => Number.isFinite(value) && value >= -1 && value <= 1)) {
    announce("Position muss für X, Y und Z zwischen minus eins und plus eins liegen."); syncInspector(); return;
  }
  setPosition(item.id, position);
}

elements.import.addEventListener("click", () => elements.files.click());
elements.emptyImport.addEventListener("click", () => elements.files.click());
elements.files.addEventListener("change", async () => { await importFiles(elements.files.files); elements.files.value = ""; });
elements.gain.addEventListener("input", () => { const item = current(); if (!item) return; item.gain = Number(elements.gain.value) / 100; engine.setTrackGain(item.id, item.gain); elements.gainValue.textContent = `${elements.gain.value} %`; renderList(); });
elements.muted.addEventListener("change", () => { const item = current(); if (!item) return; item.muted = elements.muted.checked; engine.setTrackMuted(item.id, item.muted); render(); });
for (const input of [elements.x, elements.y, elements.z]) input.addEventListener("change", updatePositionFromInputs);
elements.remove.addEventListener("click", () => {
  const item = current();
  if (!item) return;
  const wasPlaying = playing;
  const wasPaused = paused;
  const playhead = getPlayhead();
  if (wasPlaying || wasPaused) stopAll();
  engine.removeTrack(item.id);
  tracks.delete(item.id);
  for (const [clipId, clip] of clips) if (clip.trackId === item.id) clips.delete(clipId);
  selectedId = tracks.keys().next().value ?? null;

  if (!tracks.size || !clips.size) {
    stopAll();
  } else {
    updateArrangementDuration();
    if (playhead >= playbackDuration) stopAll();
    else {
      playbackOffset = playhead;
      if (wasPlaying) {
        paused = true;
        void playAll();
      } else {
        paused = wasPaused;
        render();
      }
    }
  }
  if (!tracks.size) elements.import.focus();
  announce(`${item.name} entfernt.`);
});
elements.addClip.addEventListener("click", () => addClipForTrack(selectedId ?? tracks.keys().next().value));
elements.exportMix.addEventListener("click", exportStereoMix);
elements.play.addEventListener("click", playAll);
elements.pause.addEventListener("click", pauseAll);
elements.stop.addEventListener("click", stopAll);
elements.scrub.addEventListener("input", () => scrubTo(elements.scrub.value));
elements.motionType.addEventListener("change", () => {
  updateMotionControlVisibility();
  if (elements.motionType.value === "sequence" && !elements.keyframeList.children.length) syncMotionControls();
});
elements.addKeyframe.addEventListener("click", addSequenceKeyframe);
elements.keyframeList.addEventListener("click", event => {
  const button = event.target.closest(".keyframe-remove");
  if (!button || button.disabled) return;
  const row = button.closest(".keyframe-row");
  const rows = [...elements.keyframeList.querySelectorAll(".keyframe-row")];
  const removedIndex = rows.indexOf(row);
  const focusRow = rows[removedIndex + 1] ?? rows[removedIndex - 1] ?? null;
  row.remove();
  [...elements.keyframeList.querySelectorAll(".keyframe-row")].forEach((node, index) => {
    node.dataset.index = String(index);
    node.querySelector("strong").textContent = `K${index + 1}`;
    const remove = node.querySelector(".keyframe-remove");
    remove.disabled = index === 0 || index === elements.keyframeList.children.length - 1;
    remove.setAttribute("aria-label", `Keyframe ${index + 1} entfernen`);
    node.querySelectorAll("[data-field]").forEach(input => input.setAttribute("aria-label", `Keyframe ${index + 1} ${input.dataset.field.toUpperCase()}`));
  });
  elements.sequenceError.textContent = "";
  focusRow?.querySelector('[data-field="time"]')?.focus();
  announce(`Keyframe ${removedIndex + 1} entfernt.`);
});
elements.previewSequence.addEventListener("click", previewSequencePosition);
elements.applyMotion.addEventListener("click", applySelectedMotion);
elements.model.addEventListener("change", () => { engine.setPanningModel(elements.model.value); announce(`Spatializer: ${elements.model.value}`); });
window.addEventListener("pagehide", () => { cancelAnimationFrame(animationFrame); void engine.dispose(); });
render();
