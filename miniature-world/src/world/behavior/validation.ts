import { isGridPosition } from "../model";
import { validateInhabitant, validateInhabitants } from "../inhabitants";
import { validateWorldMap } from "../validation";
import { validateResourceNodes, validateSharedStorage } from "../economy/validation";
import {
  ACTION_KINDS,
  type ActionDecision,
  type ActionKind,
  type ActionOption,
  type ActionTarget,
  type DecisionContext,
  type ScoredAction
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isActionKind(value: unknown): value is ActionKind {
  return typeof value === "string" && (ACTION_KINDS as readonly string[]).includes(value);
}

function validateTarget(value: unknown, kind: ActionKind): asserts value is ActionTarget | null {
  if (value === null) {
    if (kind === "socialize" || kind === "explore" ||
        kind === "gather-food" || kind === "gather-wood" ||
        kind === "gather-stone" || kind === "fetch-water" ||
        kind === "build") {
      throw new TypeError(`${kind} action requires a target`);
    }
    return;
  }
  if (!isRecord(value)) throw new TypeError("Action target must be an object or null");

  const { position, inhabitantId, resourceNodeId, buildingId } = value;
  if (position !== null && !isGridPosition(position)) {
    throw new TypeError("Action target position must contain non-negative integer coordinates or null");
  }
  for (const [field, fieldValue] of [
    ["inhabitantId", inhabitantId],
    ["resourceNodeId", resourceNodeId],
    ["buildingId", buildingId]
  ] as const) {
    if (fieldValue !== null && (typeof fieldValue !== "string" || fieldValue.trim().length === 0)) {
      throw new TypeError(`Action target ${field} must be a non-empty string or null`);
    }
  }

  if (kind === "socialize" && (inhabitantId === null || position === null)) {
    throw new TypeError("Socialize action requires a target inhabitant and map position");
  }
  if (kind === "explore" && position === null) {
    throw new TypeError("Explore action requires a target position");
  }
  if ((kind === "gather-food" || kind === "gather-wood" ||
       kind === "gather-stone" || kind === "fetch-water") &&
      (resourceNodeId === null || position === null)) {
    throw new TypeError(`${kind} action requires a resource node ID and map position`);
  }
  if (kind === "build" && position === null) {
    throw new TypeError("Build action requires a site position");
  }
  if (kind === "deposit" &&
      (position === null || buildingId === null ||
       inhabitantId !== null || resourceNodeId !== null)) {
    throw new TypeError("Deposit action requires only the shared storage position and ID");
  }
  if (kind === "deposit" && (position === null || buildingId === null)) {
    throw new TypeError("Deposit action requires the shared storage position and ID");
  }
  if ((kind === "eat" || kind === "rest" || kind === "idle") && value !== null) {
    throw new TypeError(`${kind} action must not contain a target`);
  }

  if (kind !== "socialize" && inhabitantId !== null) {
    throw new TypeError("Only social actions may target an inhabitant");
  }
  if (kind !== "gather-food" && kind !== "gather-wood" &&
      kind !== "gather-stone" && kind !== "fetch-water" &&
      resourceNodeId !== null) {
    throw new TypeError("Only resource actions may target a resource node");
  }
  if (kind !== "build" && kind !== "deposit" && buildingId !== null) {
    throw new TypeError("Only build and deposit actions may target a building");
  }
}

export function validateActionOption(input: unknown): asserts input is ActionOption {
  if (!isRecord(input)) throw new TypeError("Action option must be a plain object");
  if (!isActionKind(input.kind)) throw new TypeError("Unsupported action kind");
  if (!Number.isSafeInteger(input.durationTicks) || (input.durationTicks as number) <= 0) {
    throw new RangeError("Action duration must be a positive safe integer");
  }
  if (typeof input.effort !== "number" || !Number.isFinite(input.effort) || input.effort < 0) {
    throw new RangeError("Action effort must be finite and non-negative");
  }
  validateTarget(input.target, input.kind);
}

export function validateScoredAction(input: unknown): asserts input is ScoredAction {
  if (!isRecord(input)) throw new TypeError("Scored action must be a plain object");
  validateActionOption(input.option);
  if (typeof input.score !== "number" || !Number.isFinite(input.score)) {
    throw new RangeError("Action score must be finite");
  }
  if (typeof input.reason !== "string" || input.reason.trim().length === 0) {
    throw new TypeError("Scored action must include an explanation");
  }
}

function optionKey(action: ScoredAction): string {
  const target = action.option.target;
  return [
    action.option.kind,
    target?.inhabitantId ?? "",
    target?.resourceNodeId ?? "",
    target?.buildingId ?? "",
    target?.position ? `${target.position.x},${target.position.y}` : ""
  ].join("|");
}

export function validateActionDecision(input: unknown): asserts input is ActionDecision {
  if (!isRecord(input)) throw new TypeError("Action decision must be a plain object");
  if (!Number.isSafeInteger(input.tick) || (input.tick as number) < 0) {
    throw new RangeError("Decision tick must be a non-negative safe integer");
  }
  if (typeof input.actorId !== "string" || !/^person-[0-9]{6,}$/.test(input.actorId)) {
    throw new TypeError("Decision actor must use the stable person-ID format");
  }
  validateScoredAction(input.selected);
  if (!Array.isArray(input.alternatives)) {
    throw new TypeError("Decision alternatives must be an array");
  }

  const seen = new Set<string>([optionKey(input.selected as ScoredAction)]);
  let previousScore = Number.POSITIVE_INFINITY;
  for (const alternative of input.alternatives) {
    validateScoredAction(alternative);
    const action = alternative as ScoredAction;
    if (action.option.target?.inhabitantId === input.actorId) {
      throw new RangeError("An inhabitant cannot socialize with itself");
    }
    if (action.score > previousScore) {
      throw new RangeError("Action alternatives must be ordered by descending score");
    }
    previousScore = action.score;
    const key = optionKey(action);
    if (seen.has(key)) throw new RangeError("Decision must not contain duplicate action options");
    seen.add(key);
  }

  const selected = input.selected as ScoredAction;
  if (selected.option.target?.inhabitantId === input.actorId) {
    throw new RangeError("An inhabitant cannot select itself as a social target");
  }
  if (input.alternatives.some((alternative) =>
    (alternative as ScoredAction).score > selected.score
  )) {
    throw new RangeError("Selected action must have the highest score");
  }
}

export function validateDecisionContext(input: unknown): asserts input is DecisionContext {
  if (!isRecord(input)) throw new TypeError("Decision context must be a plain object");
  if (!Number.isSafeInteger(input.tick) || (input.tick as number) < 0) {
    throw new RangeError("Decision context tick must be a non-negative safe integer");
  }
  if (!Number.isSafeInteger(input.ticksPerDay) || (input.ticksPerDay as number) <= 0) {
    throw new RangeError("Decision context ticksPerDay must be positive");
  }
  validateWorldMap(input.map);
  validateInhabitants(input.population, input.map, input.ticksPerDay as number, input.tick as number);
  validateInhabitant(input.actor, input.map, input.ticksPerDay as number, input.tick as number);
  validateResourceNodes(input.resourceNodes, input.map, input.tick as number);
  validateSharedStorage(input.storage, input.map);

  const population = input.population as Array<{ id: string }>;
  const actor = input.actor as { id: string };
  const matchingActor = population.find((person) => person.id === actor.id);
  if (!matchingActor) {
    throw new RangeError("Decision actor must belong to the supplied population");
  }
  if (JSON.stringify(matchingActor) !== JSON.stringify(input.actor)) {
    throw new RangeError("Decision actor data must match the population snapshot");
  }

  const nodes = input.resourceNodes as Array<{ id: string; kind: string; position: { x: number; y: number } }>;
  const storage = input.storage as { id: string; position: { x: number; y: number } };
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  for (const person of population as Array<{ activeAction: { kind: string; target: { resourceNodeId: string | null; buildingId: string | null; position: { x: number; y: number } | null } | null } | null }>) {
    const action = person.activeAction;
    if (action?.target?.resourceNodeId !== null && action?.target?.resourceNodeId !== undefined) {
      const node = nodesById.get(action.target.resourceNodeId);
      if (!node || action.target.position?.x !== node.position.x || action.target.position?.y !== node.position.y) {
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
