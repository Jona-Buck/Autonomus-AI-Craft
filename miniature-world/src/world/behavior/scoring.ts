import type { GridPosition } from "../model";
import type {
  ActionOption,
  DecisionContext,
  ScoredAction
} from "./types";
import { validateActionOption, validateDecisionContext } from "./validation";

const SCORE_PRECISION = 10_000;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundScore(value: number): number {
  return Math.round(value * SCORE_PRECISION) / SCORE_PRECISION;
}

function codepointCompare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function manhattanDistance(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function optionIdentity(option: ActionOption): string {
  const target = option.target;
  return [
    option.kind,
    target?.inhabitantId ?? "",
    target?.resourceNodeId ?? "",
    target?.buildingId ?? "",
    target?.position ? `${target.position.y},${target.position.x}` : ""
  ].join("|");
}

function tieBreakKey(option: ActionOption): string {
  return `${optionIdentity(option)}|${option.durationTicks}|${option.effort}`;
}

/** Stable FNV-1a tie key. This does not consume the simulation PRNG. */
function tieBreakHash(seed: number, actorId: string, key: string): number {
  const input = `${seed >>> 0}|${actorId}|${key}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function daylightAt(tick: number, ticksPerDay: number): number {
  const phase = (tick % ticksPerDay) / ticksPerDay;
  if (phase < 0.25) return phase * 4;
  if (phase < 0.75) return (0.75 - phase) * 2;
  return 0;
}

function isRestWindow(context: DecisionContext): boolean {
  const { actor } = context;
  const tickOfDay = context.tick % context.ticksPerDay;
  const start = actor.schedule.restStartTick;
  const end = (start + actor.schedule.restDurationTicks) % context.ticksPerDay;
  if (actor.schedule.restDurationTicks >= context.ticksPerDay) return true;
  if (start < end) return tickOfDay >= start && tickOfDay < end;
  return tickOfDay >= start || tickOfDay < end;
}

function targetDistance(context: DecisionContext, option: ActionOption): number {
  const position = option.target?.position;
  return position === null || position === undefined
    ? 0
    : manhattanDistance(context.actor.position, position);
}

function scoreOne(context: DecisionContext, option: ActionOption): ScoredAction {
  const { actor } = context;
  const daylight = daylightAt(context.tick, context.ticksPerDay);
  const daylightAlignment = 1 - Math.abs(daylight - actor.schedule.daylightPreference);
  const restWindow = isRestWindow(context);
  const distance = targetDistance(context, option);
  const durationPenalty = option.durationTicks * 0.12;
  const effortPenalty = option.effort * 5;

  let score: number;
  let reason: string;

  switch (option.kind) {
    case "eat": {
      const unmetHunger = 100 - actor.needs.hunger;
      score = 16 + unmetHunger * 0.78 - durationPenalty - effortPenalty;
      reason = option.target?.buildingId !== null && option.target?.buildingId !== undefined
        ? `Shared food is available at the settlement store; hunger is ${actor.needs.hunger}/100 satisfied.`
        : `Carried food is available and hunger is ${actor.needs.hunger}/100 satisfied.`;
      break;
    }
    case "rest": {
      const unmetEnergy = 100 - actor.needs.energy;
      score = 14 + unmetEnergy * 0.72 +
        (restWindow ? 14 : 0) +
        (daylight < 0.15 ? 4 : 0) -
        durationPenalty - effortPenalty;
      reason = restWindow
        ? `Energy is ${actor.needs.energy}/100 satisfied and this matches the preferred rest period.`
        : `Energy is ${actor.needs.energy}/100 satisfied; resting is useful even outside the preferred rest period.`;
      break;
    }
    case "socialize": {
      const communityUrgency = 100 - actor.needs.community;
      const belongingUrgency = 100 - actor.needs.belonging;
      const socialUrgency = communityUrgency * 0.55 + belongingUrgency * 0.45;
      score = 8 + socialUrgency * 0.52 +
        actor.traits.sociability * 16 +
        Math.max(0, 8 - distance) * 1.3 +
        daylightAlignment * 4 -
        durationPenalty - effortPenalty;
      reason = `Community is ${actor.needs.community}/100 and belonging is ${actor.needs.belonging}/100 satisfied; the other inhabitant is ${distance} steps away.`;
      break;
    }
    case "explore": {
      score = 5 +
        actor.traits.curiosity * 34 +
        daylightAlignment * 8 -
        distance * 2 -
        durationPenalty - effortPenalty;
      reason = `Curiosity is ${Math.round(actor.traits.curiosity * 100)}/100; the unexplored place is ${distance} steps away and daylight alignment is ${Math.round(daylightAlignment * 100)}%.`;
      break;
    }
    case "idle": {
      score = -20 - durationPenalty;
      reason = "No higher-priority feasible activity is available right now; staying idle is the safe fallback.";
      break;
    }
    case "help": {
      score = 18 +
        actor.traits.diligence * 24 +
        Math.max(0, 12 - distance) * 1.4 -
        durationPenalty - effortPenalty;
      reason = `A nearby construction project can use another builder; this inhabitant's diligence is ${Math.round(actor.traits.diligence * 100)}/100.`;
      break;
    }
    case "gather-food":
    case "gather-wood":
    case "gather-stone":
    case "fetch-water":
    case "build":
    case "deposit": {
      if (option.kind === "deposit") {
        const carriedUnits = actor.inventory.food + actor.inventory.wood +
          actor.inventory.stone + actor.inventory.water;
        score = 18 + carriedUnits * 7 +
          actor.traits.diligence * 5 -
          distance * 1.5 - durationPenalty - effortPenalty;
        reason = `The inhabitant carries ${carriedUnits} resource units and can deposit them in shared storage.`;
      } else {
        score = 10 +
          actor.traits.diligence * 18 +
          daylightAlignment * 4 -
          distance * 1.5 -
          durationPenalty - effortPenalty;
        reason = `The inhabitant has diligence ${Math.round(actor.traits.diligence * 100)}/100; the task is ${distance} steps away.`;
      }
      break;
    }
  }

  return {
    option,
    score: roundScore(clamp(score!, -100, 100)),
    reason
  };
}

/**
 * Scores already-feasible actions. Lower need satisfaction means greater
 * urgency. This function is pure: it never changes the world or its PRNG.
 */
export function scoreActionOptions(
  context: DecisionContext,
  options: readonly ActionOption[]
): ScoredAction[] {
  validateDecisionContext(context);
  if (!Array.isArray(options) || options.length === 0) {
    throw new RangeError("At least one feasible action option is required");
  }

  const seen = new Set<string>();
  for (const option of options) {
    validateActionOption(option);
    const key = optionIdentity(option);
    if (seen.has(key)) throw new RangeError("Action options must be unique before scoring");
    seen.add(key);
  }

  return options
    .map((option) => scoreOne(context, option))
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      const keyA = tieBreakKey(a.option);
      const keyB = tieBreakKey(b.option);
      const hashA = tieBreakHash(context.map.seed, context.actor.id, keyA);
      const hashB = tieBreakHash(context.map.seed, context.actor.id, keyB);
      if (hashA !== hashB) return hashA - hashB;
      return codepointCompare(keyA, keyB);
    });
}
