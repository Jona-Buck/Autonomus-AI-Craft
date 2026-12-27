import { buildActionOptions } from "./candidates";
import { scoreActionOptions } from "./scoring";
import { validateActionDecision, validateDecisionContext } from "./validation";
import type { ActionDecision, ActionOption, DecisionContext } from "./types";

/**
 * Produces one explainable, deterministic choice and its ranked alternatives.
 * A running action is held until completion; it is never replaced every tick.
 * Passing an explicit option list is useful for simulations and focused tests.
 */
export function decideAction(
  context: DecisionContext,
  options?: readonly ActionOption[]
): ActionDecision {
  validateDecisionContext(context);

  const active = context.actor.activeAction;
  if (active !== null) {
    const held: ActionDecision = {
      tick: context.tick,
      actorId: context.actor.id,
      selected: {
        option: {
          kind: active.kind,
          target: active.target,
          durationTicks: active.plannedDurationTicks,
          effort: active.effort
        },
        score: active.score,
        reason: active.reason
      },
      alternatives: []
    };
    validateActionDecision(held);
    return held;
  }

  const candidates = options ?? buildActionOptions(context);
  const ranked = scoreActionOptions(context, candidates);
  const selected = ranked[0];

  if (!selected) {
    throw new Error("Decision engine received no feasible action");
  }

  const decision: ActionDecision = {
    tick: context.tick,
    actorId: context.actor.id,
    selected,
    alternatives: ranked.slice(1)
  };

  validateActionDecision(decision);
  return decision;
}
