/**
 * Deterministic, offline mono convolution for short synthetic signals.
 * Output is the full linear convolution (N + M - 1 samples). The optional
 * dry/wet mix is linear and unnormalised; callers remain responsible for
 * gain staging before playback or PCM export.
 */
export function convolveMono(input, impulse, { wet = 1 } = {}) {
  if (!(input instanceof Float32Array) || !(impulse instanceof Float32Array)) {
    throw new TypeError("input and impulse must be Float32Array values");
  }
  if (input.length === 0 || impulse.length === 0) {
    throw new RangeError("input and impulse must not be empty");
  }
  if (!Number.isFinite(wet) || wet < 0 || wet > 1) {
    throw new RangeError("wet must be a finite value between 0 and 1");
  }
  const outputLength = input.length + impulse.length - 1;
  if (!Number.isSafeInteger(outputLength) || outputLength > 2_000_000) {
    throw new RangeError("convolution output exceeds the 2-million-sample safety limit");
  }
  if (input.length * impulse.length > 20_000_000) {
    throw new RangeError("convolution exceeds the 20-million multiply safety limit");
  }
  for (let i = 0; i < input.length; i++) {
    if (!Number.isFinite(input[i])) throw new TypeError(`input sample ${i} must be finite`);
  }
  for (let i = 0; i < impulse.length; i++) {
    if (!Number.isFinite(impulse[i])) throw new TypeError(`impulse sample ${i} must be finite`);
  }

  const output = new Float32Array(outputLength);
  const dry = 1 - wet;
  for (let i = 0; i < input.length; i++) {
    const sample = input[i];
    for (let j = 0; j < impulse.length; j++) {
      output[i + j] += sample * impulse[j] * wet;
    }
    if (dry > 0) output[i] += sample * dry;
  }
  return output;
}
