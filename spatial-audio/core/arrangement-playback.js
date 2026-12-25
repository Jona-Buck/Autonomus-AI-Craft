import { sourceOffsetAtPlayhead, validateArrangement } from "./arrangement.js";

const DEFAULT_LEAD_TIME = 0.08;

/**
 * Coordinates clip-instance playback against one AudioContext clock.
 * The engine owns Web Audio nodes; this class owns timeline scheduling.
 */
export class ArrangementPlayback {
  constructor(engine, { leadTime = DEFAULT_LEAD_TIME } = {}) {
    if (!engine || typeof engine.preparePlayback !== "function" ||
        typeof engine.startClip !== "function" || typeof engine.stopClip !== "function") {
      throw new TypeError("engine must support preparePlayback, startClip, and stopClip");
    }
    if (!Number.isFinite(leadTime) || leadTime < 0 || leadTime > 1) {
      throw new RangeError("leadTime must be between 0 and 1 second");
    }
    this.engine = engine;
    this.leadTime = leadTime;
    this.arrangement = null;
    this.playhead = 0;
    this.startedAt = null;
    this.playing = false;
    this.active = [];
  }

  get duration() {
    return this.arrangement?.duration ?? 0;
  }

  get currentTime() {
    if (!this.playing || this.startedAt === null) return this.playhead;
    return Math.min(this.duration, this.playhead + Math.max(0, this.engine.currentTime - this.startedAt));
  }

  async play(arrangementInput, playhead = this.playhead) {
    const arrangement = validateArrangement(arrangementInput);
    if (!Number.isFinite(playhead) || playhead < 0 || playhead > arrangement.duration) {
      throw new RangeError("playhead must be within the arrangement");
    }
    this.stop();
    this.arrangement = arrangement;
    this.playhead = playhead;
    if (playhead >= arrangement.duration) return { scheduled: 0, playhead };

    const contextNow = await this.engine.preparePlayback();
    const commonStart = contextNow + this.leadTime;
    const pending = [];
    for (const clip of arrangement.clips) {
      if (clip.timelineEnd <= playhead) continue;
      const activeAtStart = playhead >= clip.timelineStart;
      const offset = activeAtStart
        ? sourceOffsetAtPlayhead(clip, playhead)
        : clip.sourceIn;
      const delay = activeAtStart ? 0 : clip.timelineStart - playhead;
      const duration = clip.timelineEnd - Math.max(playhead, clip.timelineStart);
      pending.push({
        trackId: clip.trackId,
        clipId: clip.id,
        when: commonStart + delay,
        offset,
        duration,
        gain: clip.gain
      });
    }

    const results = await Promise.allSettled(
      pending.map(item => this.engine.startClip(item.trackId, item.clipId, item))
    );
    const failure = results.find(result => result.status === "rejected");
    if (failure) {
      // Wait for every asynchronous start to settle before cleanup. Promise.all
      // can reject early while another startClip is still creating its node.
      for (const item of pending) {
        try { this.engine.stopClip(item.trackId, item.clipId); } catch {}
      }
      this.playhead = playhead;
      this.playing = false;
      this.startedAt = null;
      this.active = [];
      throw failure.reason;
    }
    this.active = pending.map(({ trackId, clipId }) => ({ trackId, clipId }));
    this.startedAt = commonStart;
    this.playing = pending.length > 0;
    return { scheduled: pending.length, playhead, startAt: commonStart };
  }

  pause() {
    if (!this.playing) return this.playhead;
    this.playhead = this.currentTime;
    this._stopActive();
    this.playing = false;
    this.startedAt = null;
    return this.playhead;
  }

  async seek(playhead, { resume = false } = {}) {
    if (!this.arrangement) throw new Error("no arrangement has been loaded");
    if (!Number.isFinite(playhead) || playhead < 0 || playhead > this.duration) {
      throw new RangeError("playhead must be within the arrangement");
    }
    this.pause();
    this.playhead = playhead;
    if (resume && playhead < this.duration) return this.play(this.arrangement, playhead);
    return this.playhead;
  }

  stop() {
    this._stopActive();
    this.playing = false;
    this.startedAt = null;
    this.playhead = 0;
  }

  _stopActive() {
    for (const item of this.active) {
      try { this.engine.stopClip(item.trackId, item.clipId); } catch {}
    }
    this.active = [];
  }
}
