import type { ActiveActionState, GridPosition, Inhabitant, InhabitantActivity, WorldMap } from "../model";
import { findPath } from "../pathfinding";
import { validateInhabitant } from "../inhabitants";
import { validateScoredAction } from "./validation";
import { decideAction } from "./decide";
import type { ActionDecision, ActionOption, DecisionContext, ScoredAction } from "./types";

export interface ActionProgressResult {
  readonly inhabitant: Inhabitant;
  /** Non-null only on the exact tick the action completes. */
  readonly completedAction: ActiveActionState | null;
}

function activityFor(kind: ActiveActionState["kind"], moving: boolean): InhabitantActivity {
  if (moving) return "walking";
  switch (kind) {
    case "rest": return "resting";
    case "socialize": return "socializing";
    case "build":
    case "help": return "building";
    case "deposit": return "working";
    case "eat":
    case "gather-food":
    case "gather-wood":
    case "gather-stone":
    case "fetch-water":
    case "explore": return "working";
    case "idle": return "idle";
  }
}

/**
 * Starts a selected action and stores its route and decision rationale.
 * Returns null if a requested destination is not reachable. The input
 * inhabitant is never mutated.
 */
export function beginAction(
  inhabitant: Inhabitant,
  scoredAction: ScoredAction,
  map: WorldMap,
  currentTick: number,
  ticksPerDay: number,
  blockedPositions: readonly GridPosition[] = []
): Inhabitant | null {
  validateInhabitant(inhabitant, map, ticksPerDay, currentTick);
  validateScoredAction(scoredAction);
  if (inhabitant.activeAction !== null) {
    throw new Error("An inhabitant must finish or cancel its active action before starting another");
  }
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError("Action start tick must be a non-negative safe integer");
  }

  const option = scoredAction.option;
  const target = option.target;
  let path: readonly { readonly x: number; readonly y: number }[] = [];
  let pathCost = 0;

  if (target?.position !== null && target?.position !== undefined) {
    const result = findPath(map, inhabitant.position, target.position, blockedPositions);
    if (!result) return null;
    path = result.positions;
    pathCost = result.totalCost;
  }

  const pathSteps = Math.max(0, path.length - 1);
  const durationTicks = Math.max(option.durationTicks, pathSteps);
  const nextPathIndex = path.length > 0 ? 1 : 0;

  const activeAction: ActiveActionState = {
    kind: option.kind,
    target: target === null ? null : structuredClone(target),
    startedAtTick: currentTick,
    plannedDurationTicks: option.durationTicks,
    durationTicks,
    elapsedTicks: 0,
    effort: option.effort,
    score: scoredAction.score,
    reason: scoredAction.reason,
    path: structuredClone(path),
    pathIndex: nextPathIndex,
    pathCost
  };

  const moving = path.length > 1;
  const updated: Inhabitant = {
    ...inhabitant,
    activity: activityFor(activeAction.kind, moving),
    goal: activeAction.kind,
    targetPosition: target?.position === undefined ? null : target.position,
    activeAction
  };
  validateInhabitant(updated, map, ticksPerDay, currentTick);
  return updated;
}

/**
 * Advances one logical simulation tick. The route index is derived from
 * elapsedTicks and total duration, so restoring the snapshot resumes at
 * exactly the same cell without depending on render frame rate.
 */
export function advanceActiveAction(
  inhabitant: Inhabitant,
  map: WorldMap,
  ticksPerDay: number,
  currentTick: number
): ActionProgressResult {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError("Current logical tick must be a non-negative safe integer");
  }
  const active = inhabitant.activeAction;
  if (active !== null && currentTick === 0) {
    throw new RangeError("Advance the world clock before progressing an active action");
  }
  validateInhabitant(
    inhabitant,
    map,
    ticksPerDay,
    active === null ? currentTick : currentTick - 1
  );
  if (active === null) {
    return { inhabitant, completedAction: null };
  }

  const elapsedTicks = active.elapsedTicks + 1;
  const pathSteps = Math.max(0, active.path.length - 1);
  const pathIndex = active.path.length === 0
    ? 0
    : 1 + Math.floor(elapsedTicks * pathSteps / active.durationTicks);
  const position = active.path.length === 0
    ? inhabitant.position
    : active.path[pathIndex - 1];

  if (elapsedTicks >= active.durationTicks) {
    if (active.path.length > 0 && pathIndex !== active.path.length) {
      throw new Error("Active action duration ended before its route was completed");
    }
    const completed: Inhabitant = {
      ...inhabitant,
      position,
      activity: "idle",
      goal: null,
      targetPosition: null,
      activeAction: null
    };
    validateInhabitant(completed, map, ticksPerDay, currentTick);
    return {
      inhabitant: completed,
      completedAction: { ...active, elapsedTicks, pathIndex }
    };
  }

  const updatedAction: ActiveActionState = {
    ...active,
    elapsedTicks,
    pathIndex
  };
  const moving = active.path.length > 1 && pathIndex < active.path.length;
  const updated: Inhabitant = {
    ...inhabitant,
    position,
    activity: activityFor(active.kind, moving),
    activeAction: updatedAction
  };
  validateInhabitant(updated, map, ticksPerDay, currentTick);
  return { inhabitant: updated, completedAction: null };
}


export interface BegunActionResult {
  /** The original ranking, including any infeasible higher-ranked candidates. */
  readonly decision: ActionDecision;
  /** The highest-ranked candidate that could actually be started. */
  readonly chosen: ScoredAction;
  readonly inhabitant: Inhabitant;
}

/**
 * Selects the best action that is executable now. If the highest-scoring
 * candidate has become unreachable, the engine tries the next ranked option
 * rather than leaving the inhabitant trapped on an impossible goal.
 */
export function beginBestAction(
  context: DecisionContext,
  options?: readonly ActionOption[]
): BegunActionResult {
  const decision = decideAction(context, options);
  const ranked = [decision.selected, ...decision.alternatives];
  const blockedPositions: GridPosition[] = [
    ...context.buildings
      .filter((building) => building.status !== "completed")
      .map((building) => building.position),
    ...context.population
      .filter((person) =>
        person.id !== context.actor.id &&
        (person.activeAction?.kind === "build" || person.activeAction?.kind === "help") &&
        person.activeAction.target?.position !== null &&
        person.activeAction.target?.position !== undefined
      )
      .map((person) => person.activeAction!.target!.position!)
  ];

  for (const candidate of ranked) {
    const inhabitant = beginAction(
      context.actor,
      candidate,
      context.map,
      context.tick,
      context.ticksPerDay,
      blockedPositions
    );
    if (inhabitant !== null) {
      return { decision, chosen: candidate, inhabitant };
    }
  }

  throw new Error(`No executable action or fallback is available for ${context.actor.id}`);
}
