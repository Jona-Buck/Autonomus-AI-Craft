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
import { validateBuildings } from "../settlement/validation";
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
    kind === "build" || kind === "help" || kind === "deposit";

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

  if (kind === "eat") {
    if (position === null || buildingId === null ||
        inhabitantId !== null || resourceNodeId !== null) {
      throw new TypeError("Eat-from-storage action requires the shared storage position and ID only");
    }
    return;
  }

  if (kind === "socialize") {
    if (position === null || inhabitantId === null ||
        resourceNodeId !== null || buildingId !== null) {
      throw new TypeError("Socialize action requires a target inhabitant ID and target position only");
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
    if (position === null && resourceNodeId === null) {
      throw new TypeError(`${kind} action requires a resource node ID and map position`);
    }
    if (position === null) {
      throw new TypeError(`${kind} action requires a map position`);
    }
    if (resourceNodeId === null) {
      throw new TypeError(`${kind} action requires a resource node ID`);
    }
    if (inhabitantId !== null || buildingId !== null) {
      throw new TypeError(`${kind} action must not contain unrelated target references`);
    }
    return;
  }

  if (kind === "build" || kind === "help") {
    if (position === null || inhabitantId !== null ||
        resourceNodeId !== null || buildingId === null) {
      throw new TypeError("Construction action requires a project ID and its site position");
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
    throw new TypeError("Action decision explanation must be a non-empty string");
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
  if (typeof value.actorId !== "string" || !/^person-[0-9]{6,}$/.test(value.actorId)) {
    throw new TypeError("Decision actor ID must use the stable person-ID format");
  }
  validateScoredAction(value.selected);
  if (!Array.isArray(value.alternatives)) {
    throw new TypeError("Decision alternatives must be an array");
  }

  const actorId = value.actorId;
  const selected = value.selected as ScoredAction;
  const identities = new Set<string>();
  const checkAction = (action: ScoredAction): void => {
    const identity = optionIdentity(action.option);
    if (identities.has(identity)) {
      throw new RangeError("Decision actions must have unique identities; duplicate option found");
    }
    identities.add(identity);
    if (action.option.kind === "socialize" &&
        action.option.target?.inhabitantId === actorId) {
      throw new RangeError("An inhabitant cannot socialize with itself");
    }
  };

  checkAction(selected);
  let previousAlternativeScore = Number.POSITIVE_INFINITY;
  for (const alternative of value.alternatives) {
    validateScoredAction(alternative);
    const action = alternative as ScoredAction;
    checkAction(action);

    if (action.score > selected.score) {
      throw new RangeError("Selected action must have the highest score among all feasible actions");
    }
    if (action.score > previousAlternativeScore) {
      throw new RangeError("Decision alternatives must be in descending score order");
    }
    previousAlternativeScore = action.score;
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
  buildings: import("../model").Building[];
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
  validateBuildings(
    value.buildings,
    value.map,
    value.population as Inhabitant[],
    value.resourceNodes as import("../economy/types").ResourceNodeState[],
    value.storage as import("../economy/types").SharedStorageState
  );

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
    if ((action?.kind === "deposit" ||
         (action?.kind === "eat" && action.target?.buildingId !== null && action.target?.buildingId !== undefined)) &&
        (action.target?.buildingId !== storage.id ||
         action.target.position?.x !== storage.position.x ||
         action.target.position?.y !== storage.position.y)) {
      throw new RangeError("Decision population contains an invalid shared-storage target");
    }
  }
}
