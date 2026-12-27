import type {
  LegacyWorldState,
  Version2WorldState,
  Version3WorldState,
  Version4WorldState,
  WorldState
} from "./world";
import {
  validateInhabitants
} from "../world/inhabitants";
import { validateWorldMap } from "../world/validation";
import {
  validateResourceNodes,
  validateSharedStorage
} from "../world/economy/validation";
import type {
  ResourceNodeState,
  SharedStorageState
} from "../world/economy/types";
import { validateBuildings } from "../world/settlement/validation";
import type { Building } from "../world/model";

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
      if (Object.getOwnPropertySymbols(value).length > 0) {
        throw new TypeError("Canonical arrays cannot contain symbol-keyed properties");
      }
      const extraKeys = Object.keys(value).filter((key) => {
        const index = Number(key);
        return !Number.isSafeInteger(index) || index < 0 ||
          index >= value.length || String(index) !== key;
      });
      if (extraKeys.length > 0) {
        throw new TypeError("Canonical arrays cannot contain named properties");
      }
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

    const symbols = Object.getOwnPropertySymbols(value);
    if (symbols.length > 0) {
      throw new TypeError("Canonical state cannot contain symbol-keyed properties");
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertAllowedKeys(
  state: Record<string, unknown>,
  allowed: readonly string[],
  label: string
): void {
  const permitted = new Set(allowed);
  const unknown = Object.keys(state).filter((key) => !permitted.has(key));
  if (unknown.length > 0) {
    throw new TypeError(`${label} contains unsupported fields: ${unknown.join(", ")}`);
  }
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
  inhabitants: readonly unknown[],
  nodes: readonly unknown[] = [],
  storage: unknown = null,
  buildings: readonly unknown[] = []
): void {
  let largestEntitySequence = 0;
  const readSequence = (id: unknown, prefix: string, label: string): number => {
    if (typeof id !== "string" || !new RegExp(`^${prefix}-[0-9]{6,}$`).test(id)) {
      throw new RangeError(`${label} contains an invalid sequence number`);
    }
    const sequence = Number(id.slice(prefix.length + 1));
    if (!Number.isSafeInteger(sequence) || sequence <= 0) {
      throw new RangeError(`${label} contains an invalid sequence number`);
    }
    return sequence;
  };

  for (const item of inhabitants) {
    if (!isRecord(item)) throw new TypeError("Saved inhabitant must be an object");
    largestEntitySequence = Math.max(
      largestEntitySequence,
      readSequence(item.id, "person", "Inhabitant ID")
    );
    if (!Array.isArray(item.memories)) {
      throw new TypeError("Saved inhabitant memories must be an array");
    }
    for (const memory of item.memories) {
      if (!isRecord(memory)) throw new TypeError("Saved memory must be an object");
      largestEntitySequence = Math.max(
        largestEntitySequence,
        readSequence(memory.id, "memory", "Memory ID")
      );
    }
  }

  for (const node of nodes) {
    if (!isRecord(node)) throw new TypeError("Saved resource node must be an object");
    largestEntitySequence = Math.max(
      largestEntitySequence,
      readSequence(node.id, "resource", "Resource node ID")
    );
  }

  if (storage !== null) {
    if (!isRecord(storage)) throw new TypeError("Saved storage must be an object");
    largestEntitySequence = Math.max(
      largestEntitySequence,
      readSequence(storage.id, "storage", "Storage ID")
    );
  }

  for (const building of buildings) {
    if (!isRecord(building)) throw new TypeError("Saved building must be an object");
    const prefix = building.type === "storage" ? "storage" : "building";
    largestEntitySequence = Math.max(
      largestEntitySequence,
      readSequence(building.id, prefix, "Building ID")
    );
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
  if (!isRecord(input)) {
    throw new TypeError("Legacy world save must be an object");
  }
  const state = input;
  if (state.schemaVersion !== 1) {
    throw new RangeError("Unsupported legacy world schema version");
  }
  assertAllowedKeys(
    state,
    ["schemaVersion", "seed", "tick", "ticksPerDay", "randomState", "nextEntityId", "inhabitants"],
    "Version-1 world save"
  );
  validateWorldEnvelope(state);
  if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
    throw new RangeError("Legacy saves with inhabitant data cannot be migrated safely");
  }
  canonicalStringify(state);
}

/**
 * Validates a v2 snapshot before migration. Version 2 had no active-action
 * route data, so only idle inhabitants are upgraded to the current schema.
 */
export function validateWorldStateV2(input: unknown): asserts input is Version2WorldState {
  if (!isRecord(input)) {
    throw new TypeError("Version-2 world save must be an object");
  }

  const state = input;
  if (state.schemaVersion !== 2) {
    throw new RangeError("Unsupported version-2 world schema");
  }
  assertAllowedKeys(
    state,
    ["schemaVersion", "seed", "tick", "ticksPerDay", "randomState", "nextEntityId", "map", "inhabitants"],
    "Version-2 world save"
  );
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
      if (!isRecord(person)) {
        throw new TypeError("Version-2 inhabitant must be an object");
      }
      if ("activeAction" in person) {
        throw new RangeError("Version-2 inhabitant unexpectedly contains active-action state");
      }
      if (person.activity !== "idle" || person.goal !== null || person.targetPosition !== null) {
        throw new RangeError("Version-2 saves with in-progress activity cannot be migrated safely");
      }
      return { ...person, activeAction: null };
    });

    validateInhabitants(migratedInhabitants, state.map, state.ticksPerDay as number, state.tick as number);
    validateNextEntitySequence(state, migratedInhabitants);
  }

  canonicalStringify(state);
}

/** Validates the complete version-3 snapshot, before resource nodes existed. */
export function validateWorldStateV3(input: unknown): asserts input is Version3WorldState {
  if (!isRecord(input)) {
    throw new TypeError("Version-3 world save must be an object");
  }

  const state = input;
  if (state.schemaVersion !== 3) {
    throw new RangeError("Unsupported version-3 world schema");
  }
  assertAllowedKeys(
    state,
    ["schemaVersion", "seed", "tick", "ticksPerDay", "randomState", "nextEntityId", "map", "inhabitants"],
    "Version-3 world save"
  );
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

function validateActiveEconomyReferences(
  inhabitants: readonly { activeAction: { kind: string; target: { resourceNodeId: string | null; buildingId: string | null; position: { x: number; y: number } | null } | null } | null }[],
  nodes: readonly ResourceNodeState[],
  storage: SharedStorageState
): void {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const inhabitant of inhabitants) {
    const action = inhabitant.activeAction;
    if (action === null || action.target === null) continue;
    const target = action.target;

    if (target.resourceNodeId !== null) {
      const node = byId.get(target.resourceNodeId);
      if (!node) throw new RangeError("Active action references an unknown resource node");
      if (target.position === null ||
          target.position.x !== node.position.x ||
          target.position.y !== node.position.y) {
        throw new RangeError("Active resource action position must match its resource node");
      }
      const expectedKind: Record<string, string> = {
        "gather-food": "food",
        "gather-wood": "wood",
        "gather-stone": "stone",
        "fetch-water": "water"
      };
      if (expectedKind[action.kind] !== node.kind) {
        throw new RangeError("Active gathering action kind does not match the resource node");
      }
    }

    if (action.kind === "deposit" ||
        (action.kind === "eat" && target.buildingId !== null)) {
      if (target.buildingId !== storage.id || target.position === null ||
          target.position.x !== storage.position.x ||
          target.position.y !== storage.position.y) {
        throw new RangeError("Active storage action must target the shared storage");
      }
    }
  }
}

/** Validates the complete current schema, including the local resource economy. */
export function validateWorldStateV4(input: unknown): asserts input is Version4WorldState {
  if (!isRecord(input)) {
    throw new TypeError("World save must be an object");
  }

  const state = input;
  if (state.schemaVersion !== 4) {
    throw new RangeError("Unsupported version-4 world schema");
  }
  assertAllowedKeys(
    state,
    [
      "schemaVersion", "seed", "tick", "ticksPerDay", "randomState", "nextEntityId",
      "map", "inhabitants", "resourceNodes", "storage"
    ],
    "Version-4 world save"
  );
  validateWorldEnvelope(state);

  if (state.map === null) {
    if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
      throw new RangeError("A world without a map cannot contain inhabitants");
    }
    if (!Array.isArray(state.resourceNodes) || state.resourceNodes.length !== 0 || state.storage !== null) {
      throw new RangeError("A world without a map cannot contain resource nodes or storage");
    }
  } else {
    validateWorldMap(state.map);
    if (state.map.seed !== state.seed) {
      throw new RangeError("World and map seeds must match");
    }
    validateInhabitants(state.inhabitants, state.map, state.ticksPerDay as number, state.tick as number);
    validateResourceNodes(state.resourceNodes, state.map, state.tick as number);
    validateSharedStorage(state.storage, state.map);
    validateActiveEconomyReferences(
      state.inhabitants,
      state.resourceNodes,
      state.storage
    );
    validateNextEntitySequence(
      state,
      state.inhabitants,
      state.resourceNodes,
      state.storage
    );
  }

  canonicalStringify(state);
}

/** Validates the complete version-5 snapshot, including settlement buildings. */
export function validateWorldState(input: unknown): asserts input is WorldState {
  if (!isRecord(input)) {
    throw new TypeError("World save must be an object");
  }

  const state = input;
  if (state.schemaVersion !== 5) {
    throw new RangeError("Unsupported world schema version");
  }
  assertAllowedKeys(
    state,
    [
      "schemaVersion", "seed", "tick", "ticksPerDay", "randomState", "nextEntityId",
      "map", "inhabitants", "resourceNodes", "storage", "buildings"
    ],
    "Version-5 world save"
  );
  validateWorldEnvelope(state);

  if (state.map === null) {
    if (!Array.isArray(state.inhabitants) || state.inhabitants.length !== 0) {
      throw new RangeError("A world without a map cannot contain inhabitants");
    }
    if (!Array.isArray(state.resourceNodes) || state.resourceNodes.length !== 0 ||
        state.storage !== null || !Array.isArray(state.buildings) ||
        state.buildings.length !== 0) {
      throw new RangeError("A world without a map cannot contain economy or settlement state");
    }
  } else {
    validateWorldMap(state.map);
    if (state.map.seed !== state.seed) {
      throw new RangeError("World and map seeds must match");
    }
    validateInhabitants(state.inhabitants, state.map, state.ticksPerDay as number, state.tick as number);
    validateResourceNodes(state.resourceNodes, state.map, state.tick as number);
    validateSharedStorage(state.storage, state.map);
    validateActiveEconomyReferences(
      state.inhabitants,
      state.resourceNodes,
      state.storage
    );
    validateBuildings(
      state.buildings,
      state.map,
      state.inhabitants,
      state.resourceNodes,
      state.storage
    );
    validateNextEntitySequence(
      state,
      state.inhabitants,
      state.resourceNodes,
      state.storage,
      state.buildings as Building[]
    );
  }

  canonicalStringify(state);
}
