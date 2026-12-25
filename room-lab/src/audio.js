/**
 * Browser-native real-time room audition.
 * AudioContext is constructed only from the caller's explicit start gesture.
 * A local oscillator feeds parallel dry and ConvolverNode wet paths.
 */
export function createAudioEngine({ AudioContextCtor = globalThis.AudioContext, OfflineAudioContextCtor = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, onEnded = () => {} } = {}) {
  let context = null;
  let active = null;
  let disposed = false;

  function disconnect(nodes) {
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* already disconnected */ }
    }
  }

  function setWet(wet) {
    if (!Number.isFinite(wet) || wet < 0 || wet > 1) {
      throw new RangeError("Wet mix must be between 0 and 1.");
    }
    if (!active) return false;
    active.dryGain.gain.value = 1 - wet;
    active.wetGain.gain.value = wet;
    return true;
  }

  function stop() {
    if (!active) return;
    const run = active;
    active = null;
    try { run.source.stop(); } catch { /* source may already have ended */ }
    disconnect(run.nodes);
  }

  async function start({ impulseResponse, sampleRate, wet = 1, frequency = 440, duration = 2 }) {
    if (disposed) throw new Error("Audio engine has been disposed.");
    if (!(impulseResponse instanceof Float32Array) || impulseResponse.length === 0) {
      throw new TypeError("A non-empty Float32 impulse response is required.");
    }
    if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) {
      throw new RangeError("Sample rate must be an integer between 8000 and 192000 Hz.");
    }
    if (!Number.isFinite(wet) || wet < 0 || wet > 1) throw new RangeError("Wet mix must be between 0 and 1.");
    if (!Number.isFinite(frequency) || frequency < 20 || frequency > 20000) throw new RangeError("Test tone frequency must be between 20 and 20000 Hz.");
    if (!Number.isFinite(duration) || duration <= 0 || duration > 10) throw new RangeError("Test tone duration must be greater than 0 and at most 10 seconds.");
    for (let i = 0; i < impulseResponse.length; i++) {
      if (!Number.isFinite(impulseResponse[i])) throw new TypeError(`Impulse sample ${i} must be finite.`);
    }
    if (!AudioContextCtor) throw new Error("Web Audio API is not supported in this browser.");

    stop();
    if (!context || context.state === "closed") context = new AudioContextCtor();
    await context.resume();
    if (context.state !== "running") throw new Error("The audio context could not be started. Use the play control again.");

    // ConvolverNode requires its buffer sample rate to match the AudioContext.
    // The simulation/export rate is fixed at 16 kHz, while devices commonly run
    // at 44.1 or 48 kHz. Resample locally through OfflineAudioContext so the
    // browser's band-limited AudioBufferSource resampler is used rather than
    // assigning a mismatched buffer or applying a low-quality linear shortcut.
    const sourceBuffer = context.createBuffer(1, impulseResponse.length, sampleRate);
    sourceBuffer.copyToChannel(impulseResponse, 0);
    let irBuffer = sourceBuffer;
    if (context.sampleRate !== sampleRate) {
      if (!OfflineAudioContextCtor) {
        throw new Error("OfflineAudioContext is required to resample the room response for this audio device.");
      }
      const targetLength = Math.max(1, Math.ceil(impulseResponse.length * context.sampleRate / sampleRate));
      const offline = new OfflineAudioContextCtor(1, targetLength, context.sampleRate);
      const resampler = offline.createBufferSource();
      resampler.buffer = sourceBuffer;
      resampler.connect(offline.destination);
      resampler.start(0);
      irBuffer = await offline.startRendering();
    }
    const convolver = context.createConvolver();
    convolver.normalize = false;
    convolver.buffer = irBuffer;

    const oscillator = context.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    const dryGain = context.createGain();
    const wetGain = context.createGain();
    dryGain.gain.value = 1 - wet;
    wetGain.gain.value = wet;
    const nodes = [oscillator, convolver, dryGain, wetGain];
    oscillator.connect(dryGain);
    oscillator.connect(convolver);
    convolver.connect(wetGain);
    dryGain.connect(context.destination);
    wetGain.connect(context.destination);

    active = { source: oscillator, nodes, dryGain, wetGain };
    oscillator.onended = () => {
      const endedNaturally = active?.source === oscillator;
      if (endedNaturally) active = null;
      disconnect(nodes);
      if (endedNaturally) onEnded();
    };
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
    return { sampleRate, duration, wet, frequency };
  }

  async function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    if (context && context.state !== "closed") await context.close();
    context = null;
  }

  return Object.freeze({ start, stop, setWet, dispose });
}
