import test from "node:test";
import assert from "node:assert/strict";
import { renderSpatialArrangement } from "../spatial-audio/core/offline-render.js";

class Param {
  constructor() { this.value = 0; this.events = []; }
  setValueAtTime(value, time) { this.events.push({ kind: "set", value, time }); this.value = value; }
  linearRampToValueAtTime(value, time) { this.events.push({ kind: "ramp", value, time }); this.value = value; }
}
class Node {
  constructor() { this.connections = []; }
  connect(node) { this.connections.push(node); return node; }
}
class Panner extends Node {
  constructor() {
    super();
    this.positionX = new Param(); this.positionY = new Param(); this.positionZ = new Param();
  }
}
class Source extends Node {
  start(...args) { this.startArgs = args; }
}
class OfflineContext {
  static instances = [];
  constructor(channels, frames, sampleRate) {
    this.channels = channels; this.frames = frames; this.sampleRate = sampleRate;
    this.destination = new Node(); this.panners = []; this.gains = []; this.sources = [];
    OfflineContext.instances.push(this);
  }
  createPanner() { const node = new Panner(); this.panners.push(node); return node; }
  createGain() { const node = new Node(); node.gain = new Param(); this.gains.push(node); return node; }
  createBufferSource() { const node = new Source(); this.sources.push(node); return node; }
  async startRendering() { return { numberOfChannels: 2, length: this.frames, sampleRate: this.sampleRate }; }
}
const buffer = { duration: 4 };
const track = {
  id: "track-a", buffer, gain: 0.75, muted: false,
  position: { x: 0, y: 0, z: 0 },
  motionBasePosition: { x: 0, y: 0, z: 0 },
  motion: { type: "stationary" }
};
const clip = {
  id: "clip-a", trackId: "track-a", sourceDuration: 4,
  timelineStart: 1, sourceIn: 0.5, sourceOut: 2.5, gain: 0.5
};

test("renders validated clip windows into stereo offline context using selected HRTF model", async () => {
  OfflineContext.instances.length = 0;
  const result = await renderSpatialArrangement({
    tracks: new Map([[track.id, track]]), clips: [clip], OfflineContext, panningModel: "HRTF"
  });
  const context = OfflineContext.instances[0];
  assert.equal(context.channels, 2);
  assert.equal(context.sampleRate, 48000);
  assert.equal(context.frames, 3 * 48000);
  assert.equal(context.panners[0].panningModel, "HRTF");
  assert.deepEqual(context.sources[0].startArgs, [1, 0.5, 2]);
  assert.equal(context.sources[0].buffer, buffer);
  assert.equal(result.numberOfChannels, 2);
});

test("rejects unsafe render durations and unavailable OfflineAudioContext", async () => {
  await assert.rejects(() => renderSpatialArrangement({
    tracks: new Map([[track.id, track]]), clips: [clip], OfflineContext,
    duration: 181
  }), /between 0 and 180 seconds/);
  await assert.rejects(() => renderSpatialArrangement({
    tracks: new Map([[track.id, track]]), clips: [clip], OfflineContext: null
  }), /not available/);
});
