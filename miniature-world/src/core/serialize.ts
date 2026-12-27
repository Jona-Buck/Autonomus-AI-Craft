import type { LegacyWorldState, Version2WorldState, WorldState } from "./world";
import { validateInhabitants } from "../world/inhabitants";
import { validateWorldMap } from "../world/validation";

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

function validateWorldEnvelope(state: Record<string, unknown>): void {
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
}

function validateNextEntitySequence(
  state: Record<string, unknown>,
  inhabitants: readonly unknown[]
): void {
  let largestEntitySequence = 0;
  for (const item of inhabitants) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("Saved inhabitant must be an object");
    }
    const inhabitant = item as Record<string, unknown>;
    if (typeof inhabitant.id !== "string" || !/^person-[0-9]{6,}$/.test(inhabitant.id)) {
      throw new RangeError("Inhabitant ID contains an invalid sequence number");
    }
    const personSequence = Number(inhabitant.id.slice("person-".length));
    if (!Number.isSafeInteger(personSequence) || personSequence <= 0) {
      throw new RangeError("Inhabitant ID contains an invalid sequence number");
    }
    largestEntitySequence = Math.max(largestEntitySequence, personSequence);

    if (!Array.isArray(inhabitant.memories)) {
      throw new TypeError("Saved inhabitant memories must be an array");
    }
    for (const memory of inhabitant.memories) {
      if (memory === null || typeof memory !== "object" || Array.isArray(memory)) {
        throw new TypeError("Saved memory must be an object");
      }
      const memoryId = (memory as Record<string, unknown>).id;
      if (typeof memoryId !== "string" || !/^memory-[0-9]{6,}$/.test(memoryId)) {
        throw new RangeError("Memory ID contains an invalid sequence number");
      }
      const memorySequence = Number(memoryId.slice("memory-".length));
      if (!Number.isSafeInteger(memorySequence) || memorySequence <= 0) {
        throw new RangeError("Memory ID contains an invalid sequence number");
      }
      largestEntitySequence = Math.max(largestEntitySequence, memorySequence);
    }
  }
  if ((state.nextEntityId as number) <= largestEntitySequence) {
    throw new RangeError("nextEntityId must be greater than every saved entity and memory ID");
  }
}

/**
 * Validates an early version-1 core-only save. Such saves had no map and
 * therefore could not contain inhabitants with map-relative positions.
 */
export function validateLegacyWorldState(input: unknown): asserts input is LegacyWorldState {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Legacy world save must be an object");
  }
  const state = input as Record<string, unknown>;
  if (state.schemaVersion !== 1) {
    throw new RangeError("Unsupported legacy world schema version");
  }
  validateWorldEnvelope(state);
  if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
    throw new RangeError("Legacy saves with inhabitant data cannot be migrated safely");
  }
  canonicalStringify(state);
}

/**
 * Validates a v2 snapshot before migration. Version 2 had no active-action
 * route data, so only idle inhabitants can be safely upgraded to v3.
 */
export function validateWorldStateV2(input: unknown): asserts input is Version2WorldState {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Version-2 world save must be an object");
  }

  const state = input as Record<string, unknown>;
  if (state.schemaVersion !== 2) {
    throw new RangeError("Unsupported version-2 world schema");
  }
  validateWorldEnvelope(state);

  if (state.map === null) {
    if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
      throw new RangeError("A world without a map cannot contain inhabitants");
    }
  } else {
    validateWorldMap(state.map);
    if (state.map.seed !== state.seed) {
      throw new RangeError("World and map seeds must match");
    }
    if (!Array.isArray(state.inhabitants)) {
      throw new TypeError("Version-2 inhabitants must be an array");
    }

    const migratedInhabitants = state.inhabitants.map((person) => {
      if (!person || typeof person !== "object" || Array.isArray(person)) {
        throw new TypeError("Version-2 inhabitant must be an object");
      }
      const record = person as Record<string, unknown>;
      if ("activeAction" in record) {
        throw new RangeError("Version-2 inhabitant unexpectedly contains active-action state");
      }
      if (record.activity !== "idle" || record.goal !== null || record.targetPosition !== null) {
        throw new RangeError("Version-2 saves with in-progress activity cannot be migrated safely");
      }
      return { ...record, activeAction: null };
    });

    validateInhabitants(migratedInhabitants, state.map, state.ticksPerDay as number, state.tick as number);
    validateNextEntitySequence(state, migratedInhabitants);
  }

  canonicalStringify(state);
}

/** Validates the complete version-3 world state and all persisted routes. */
export function validateWorldState(input: unknown): asserts input is WorldState {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("World save must be an object");
  }

  const state = input as Record<string, unknown>;
  if (state.schemaVersion !== 3) {
    throw new RangeError("Unsupported world schema version");
  }
  validateWorldEnvelope(state);

  if (state.map === null) {
    if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
      throw new RangeError("A world without a map cannot contain inhabitants");
    }
  } else {
    validateWorldMap(state.map);
    if (state.map.seed !== state.seed) {
      throw new RangeError("World and map seeds must match");
    }
    validateInhabitants(state.inhabitants, state.map, state.ticksPerDay as number, state.tick as number);
    validateNextEntitySequence(state, state.inhabitants);
  }

  canonicalStringify(state);
}
