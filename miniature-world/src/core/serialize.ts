import type { WorldState } from "./world";

export function canonicalStringify(value: unknown): string {
  const encoded = JSON.stringify(sortRecursively(value));
  if (encoded === undefined) throw new TypeError("Value cannot be represented as canonical JSON");
  return encoded;
}

function sortRecursively(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortRecursively);
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record).sort().map((key) => [key, sortRecursively(record[key])])
    );
  }
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new TypeError("Canonical state cannot contain non-finite numbers");
  }
  return value;
}

export function validateWorldState(input: unknown): asserts input is WorldState {
  if (!input || typeof input !== "object") throw new TypeError("World save must be an object");
  const state = input as Record<string, unknown>;
  if (state.schemaVersion !== 1) throw new RangeError("Unsupported world schema version");
  for (const key of ["seed", "tick", "ticksPerDay", "randomState", "nextEntityId"]) {
    if (!Number.isSafeInteger(state[key]) || (state[key] as number) < 0) {
      throw new TypeError(`Invalid world field: ${key}`);
    }
  }
  if ((state.seed as number) > 0xffffffff) throw new RangeError("Seed exceeds unsigned 32-bit range");
  if ((state.randomState as number) > 0xffffffff) throw new RangeError("Invalid PRNG state");
  if ((state.ticksPerDay as number) === 0) throw new RangeError("ticksPerDay must be positive");
  if ((state.nextEntityId as number) === 0) throw new RangeError("nextEntityId must be positive");
  if (!Array.isArray(state.inhabitants)) throw new TypeError("inhabitants must be an array");
}
