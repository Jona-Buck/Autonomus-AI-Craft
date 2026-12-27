import type { WorldState } from "./world";

export function canonicalStringify(value: unknown): string {
  const encoded = JSON.stringify(sortRecursively(value, new Set<object>()));
  if (encoded === undefined) {
    throw new TypeError("Value cannot be represented as canonical JSON");
  }
  return encoded;
}

function sortRecursively(value: unknown, ancestors: Set<object>): unknown {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError("Canonical state cannot contain non-finite numbers");
    }
    return value;
  }

  if (typeof value !== "object") {
    throw new TypeError("Canonical state contains a non-JSON value");
  }

  if (ancestors.has(value)) {
    throw new TypeError("Canonical state cannot contain circular references");
  }
  ancestors.add(value);

  try {
    if (Array.isArray(value)) {
      const result: unknown[] = [];
      for (let index = 0; index < value.length; index += 1) {
        if (!(index in value)) {
          throw new TypeError("Canonical state cannot contain sparse arrays");
        }
        result.push(sortRecursively(value[index], ancestors));
      }
      return result;
    }

    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Canonical state only supports plain objects");
    }

    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record)
        .sort()
        .map((key) => [key, sortRecursively(record[key], ancestors)])
    );
  } finally {
    ancestors.delete(value);
  }
}

/** Returns a stable SHA-256 digest of the canonical JSON representation. */
export async function canonicalSha256(value: unknown): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto SHA-256 is not available in this environment");
  }

  const bytes = new TextEncoder().encode(canonicalStringify(value));
  const digest = await subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export function validateWorldState(input: unknown): asserts input is WorldState {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("World save must be an object");
  }

  const state = input as Record<string, unknown>;
  if (state.schemaVersion !== 1) {
    throw new RangeError("Unsupported world schema version");
  }

  for (const key of ["seed", "tick", "ticksPerDay", "randomState", "nextEntityId"]) {
    if (!Number.isSafeInteger(state[key]) || (state[key] as number) < 0) {
      throw new TypeError(`Invalid world field: ${key}`);
    }
  }

  if ((state.seed as number) > 0xffffffff) {
    throw new RangeError("Seed exceeds unsigned 32-bit range");
  }
  if ((state.randomState as number) > 0xffffffff) {
    throw new RangeError("Invalid PRNG state");
  }
  if ((state.ticksPerDay as number) === 0) {
    throw new RangeError("ticksPerDay must be positive");
  }
  if ((state.nextEntityId as number) === 0) {
    throw new RangeError("nextEntityId must be positive");
  }
  if (!Array.isArray(state.inhabitants)) {
    throw new TypeError("inhabitants must be an array");
  }

  // Ensure the complete snapshot is representable before it can be restored.
  canonicalStringify(state);
}
