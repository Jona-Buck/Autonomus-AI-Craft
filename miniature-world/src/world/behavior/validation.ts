import {
  ACTION_KINDS,
  type ActionDecision,
  type ActionOption,
  type ScoredAction
} from "./types";
import {
  isGridPosition,
  type Inhabitant,
  type WorldMap
} from "../model";
import { validateInhabitant, validateInhabitants } from "../inhabitants";
import { validateWorldMap } from "../validation";
import {
  validateResourceNodes,
  validateSharedStorage
} from "../economy/validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateTarget(
  value: unknown,
  kind: ActionOption["kind"]
): void {
  const targetRequired = kind === "socialize" || kind === "explore" ||
    kind === "gather-food" || kind === "gather-wood" ||
    kind === "gather-stone" || kind === "fetch-water" ||
    kind === "build" || kind === "deposit";

  if (value === null) {
    if (targetRequired) throw new TypeError(`${kind} action requires a target`);
    return;
  }
  if (!isRecord(value)) throw new TypeError("Action target must be an object or null");

  const position = value.position;
  const inhabitantId = value.inhabitantId;
  const resourceNodeId = value.resourceNodeId;
  const buildingId = value.buildingId;

  if (position !== null && !isGridPosition(position)) {
    throw new TypeError("Action target position must be an integer grid position or null");
  }
  for (const [field, fieldValue] of [
    ["inhabitantId", inhabitantId],
    ["resourceNodeId", resourceNodeId],
    ["buildingId", buildingId]
  ] as const) {
    if (fieldValue !== null &&
        (typeof fieldValue !== "string" || fieldValue.trim().length === 0)) {
      throw new TypeError(`Action target ${field} must be a non-empty string or null`);
    }
  }

  if (kind === "socialize") {
    if (position === null || inhabitantId === null ||
        resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Socialize action requires an inhabitant ID and position only");
    }
    return;
  }

  if (kind === "explore") {
    if (position === null || inhabitantId !== null ||
        resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Explore action requires a position only");
    }
    return;
  }

  if (kind === "gather-food" || kind === "gather-wood" ||
      kind === "gather-stone" || kind === "fetch-water") {
    if (position === null || resourceNodeId === null ||
        inhabitantId !== null || buildingId !== null) {
      throw new TypeError(`${kind} action requires a resource node ID and position only`);
    }
    return;
  }

  if (kind === "build") {
    if (position === null || inhabitantId !== null ||
        resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Build action requires a site position only");
    }
    return;
  }

  if (kind === "deposit") {
    if (position === null || buildingId === null ||
        inhabitantId !== null || resourceNodeId !== null) {
      throw new TypeError("Deposit action requires the shared storage position and ID only");
    }
    return;
  }

  throw new TypeError(`${kind} action must not contain a target`);
}

export function validateActionOption(value: unknown): asserts value is ActionOption {
  if (!isRecord(value)) throw new TypeError("Action option must be an object");
  if (!(ACTION_KINDS as readonly unknown[]).includes(value.kind)) {
    throw new TypeError("Unsupported action kind");
  }
  validateTarget(value.target, value.kind as ActionOption["kind"]);

  if (!Number.isSafeInteger(value.durationTicks) || (value.durationTicks as number) <= 0) {
    throw new RangeError("Action duration must be a positive safe integer");
  }
  if (typeof value.effort !== "number" || !Number.isFinite(value.effort) || value.effort < 0) {
    throw new RangeError("Action effort must be finite and non-negative");
  }
}

export function validateScoredAction(value: unknown): asserts value is ScoredAction {
  if (!isRecord(value)) throw new TypeError("Scored action must be an object");
  validateActionOption(value.option);
  if (typeof value.score !== "number" || !Number.isFinite(value.score) ||
      value.score < -100 || value.score > 100) {
    throw new RangeError("Action score must be finite and between -100 and 100");
  }
  if (typeof value.reason !== "string" || value.reason.trim().length === 0) {
    throw new TypeError("Action decision reason must be a non-empty string");
  }
}

function optionIdentity(option: ActionOption): string {
  const target = option.target;
  return [
    option.kind,
    target?.inhabitantId ?? "",
    target?.resourceNodeId ?? "",
    target?.buildingId ?? "",
    target?.position ? `${target.position.x},${target.position.y}` : ""
  ].join("|");
}

export function validateActionDecision(value: unknown): asserts value is ActionDecision {
  if (!isRecord(value)) throw new TypeError("Action decision must be an object");
  if (!Number.isSafeInteger(value.tick) || (value.tick as number) < 0) {
    throw new RangeError("Decision tick must be a non-negative safe integer");
  }
  if (typeof value.actorId !== "string" || value.actorId.trim().length === 0) {
    throw new TypeError("Decision actor ID must be a non-empty string");
  }
  validateScoredAction(value.selected);
  if (!Array.isArray(value.alternatives)) {
    throw new TypeError("Decision alternatives must be an array");
  }

  const identities = new Set<string>();
  const all = [value.selected, ...value.alternatives] as unknown[];
  let previousScore = Number.POSITIVE_INFINITY;
  for (const item of all) {
    validateScoredAction(item);
    const scored = item as ScoredAction;
    const identity = optionIdentity(scored.option);
    if (identities.has(identity)) {
      throw new RangeError("Decision actions must have unique identities");
    }
    identities.add(identity);
    if (scored.score > previousScore) {
      throw new RangeError("Decision actions must be ordered from highest to lowest score");
    }
    previousScore = scored.score;
  }
}

export function validateDecisionContext(value: unknown): asserts value is {
  tick: number;
  ticksPerDay: number;
  map: WorldMap;
  actor: Inhabitant;
  population: readonly Inhabitant[];
  resourceNodes: readonly import("../economy/types").ResourceNodeState[];
  storage: import("../economy/types").SharedStorageState;
} {
  if (!isRecord(value)) throw new TypeError("Decision context must be an object");
  if (!Number.isSafeInteger(value.tick) || (value.tick as number) < 0) {
    throw new RangeError("Decision tick must be a non-negative safe integer");
  }
  if (!Number.isSafeInteger(value.ticksPerDay) || (value.ticksPerDay as number) <= 0) {
    throw new RangeError("Decision ticksPerDay must be a positive safe integer");
  }
  validateWorldMap(value.map);
  if (!Array.isArray(value.population)) {
    throw new TypeError("Decision population must be an array");
  }
  validateInhabitants(value.population, value.map, value.ticksPerDay as number, value.tick as number);
  validateInhabitant(value.actor, value.map, value.ticksPerDay as number, value.tick as number);
  validateResourceNodes(value.resourceNodes, value.map, value.tick as number);
  validateSharedStorage(value.storage, value.map);

  const population = value.population as Inhabitant[];
  const matchingActor = population.find((person) => person.id === (value.actor as Inhabitant).id);
  if (!matchingActor) {
    throw new RangeError("Decision actor must exist in the population snapshot");
  }
  if (JSON.stringify(matchingActor) !== JSON.stringify(value.actor)) {
    throw new RangeError("Decision actor data must match the population snapshot");
  }

  const nodes = value.resourceNodes as Array<{ id: string; kind: string; position: { x: number; y: number } }>;
  const storage = value.storage as { id: string; position: { x: number; y: number } };
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  for (const person of population) {
    const action = person.activeAction;
    if (action?.target?.resourceNodeId !== null && action?.target?.resourceNodeId !== undefined) {
      const node = nodesById.get(action.target.resourceNodeId);
      if (!node || action.target.position?.x !== node.position.x ||
          action.target.position?.y !== node.position.y) {
        throw new RangeError("Decision population contains an action with an invalid resource target");
      }
    }
    if (action?.kind === "deposit" &&
        (action.target?.buildingId !== storage.id ||
         action.target.position?.x !== storage.position.x ||
         action.target.position?.y !== storage.position.y)) {
      throw new RangeError("Decision population contains an invalid deposit target");
    }
  }
}
