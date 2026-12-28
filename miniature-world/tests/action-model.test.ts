import { describe, expect, it } from "vitest";
import {
  validateActionDecision,
  validateActionOption,
  validateDecisionContext,
  validateScoredAction
} from "../src/world/behavior/validation";
import type { ActionDecision, ActionOption, ScoredAction, DecisionContext } from "../src/world/behavior/types";
import { createInitialWorld } from "../src/world/factory";

function makeContext(): DecisionContext {
  const world = createInitialWorld(1847);
  const population = world.inhabitants;
  return {
    tick: world.clock.currentTick,
    ticksPerDay: world.clock.ticksPerDay,
    map: world.map!,
    resourceNodes: world.resourceNodes,
    storage: world.storage!,
    buildings: world.buildings,
    actor: population[0],
    population
  };
}

function scored(
  kind: ActionOption["kind"],
  score: number,
  reason: string,
  target: ActionOption["target"] = null
): ScoredAction {
  return {
    option: { kind, target, durationTicks: 8, effort: 1 },
    score,
    reason
  };
}

function validDecision(): ActionDecision {
  return {
    tick: 20,
    actorId: "person-000001",
    selected: scored("rest", 80, "Energy is low; resting is the highest-value feasible action."),
    alternatives: [
      scored("socialize", 45, "Community need is moderately low.", {
        position: { x: 4, y: 4 },
        inhabitantId: "person-000002",
        resourceNodeId: null,
        buildingId: null
      }),
      scored("explore", 20, "Curiosity supports exploring an unvisited nearby place.", {
        position: { x: 8, y: 8 },
        inhabitantId: null,
        resourceNodeId: null,
        buildingId: null
      })
    ]
  };
}

describe("typed action model", () => {
  it("accepts valid context, options, scored actions, and a complete decision", () => {
    expect(() => validateDecisionContext(makeContext())).not.toThrow();
    expect(() => validateActionOption({
      kind: "gather-food",
      target: {
        position: { x: 2, y: 3 },
        inhabitantId: null,
        resourceNodeId: "resource-000012",
        buildingId: null
      },
      durationTicks: 20,
      effort: 1.5
    })).not.toThrow();
    expect(() => validateScoredAction(scored("rest", 20, "The inhabitant needs rest."))).not.toThrow();
    expect(() => validateActionDecision(validDecision())).not.toThrow();
  });

  it("rejects unknown action kinds and invalid durations or effort values", () => {
    expect(() => validateActionOption({
      kind: "teleport",
      target: null,
      durationTicks: 1,
      effort: 0
    })).toThrow(/Unsupported action/);
    expect(() => validateActionOption({
      kind: "rest",
      target: null,
      durationTicks: 0,
      effort: 0
    })).toThrow(/duration/);
    expect(() => validateActionOption({
      kind: "rest",
      target: null,
      durationTicks: 1.5,
      effort: 0
    })).toThrow(/duration/);
    expect(() => validateActionOption({
      kind: "rest",
      target: null,
      durationTicks: 1,
      effort: -1
    })).toThrow(/effort/);
    expect(() => validateActionOption({
      kind: "rest",
      target: null,
      durationTicks: 1,
      effort: Number.NaN
    })).toThrow(/effort/);
  });

  it("enforces action-specific targets", () => {
    expect(() => validateActionOption({
      kind: "socialize", target: null, durationTicks: 1, effort: 0
    })).toThrow(/requires a target/);
    expect(() => validateActionOption({
      kind: "socialize",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/target inhabitant/);
    expect(() => validateActionOption({
      kind: "explore",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/position/);
    expect(() => validateActionOption({
      kind: "gather-wood",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/resource node/);
    expect(() => validateActionOption({
      kind: "build",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/site position/);
  });

  it("requires routable targets and rejects unnecessary target objects", () => {
    expect(() => validateActionOption({
      kind: "rest",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/must not contain a target/);
    expect(() => validateActionOption({
      kind: "gather-wood",
      target: { position: null, inhabitantId: null, resourceNodeId: "resource-000001", buildingId: null },
      durationTicks: 1,
      effort: 0
    })).toThrow(/map position/);
    expect(() => validateActionOption({
      kind: "build",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: "building-000001" },
      durationTicks: 1,
      effort: 0
    })).toThrow(/site position/);
    expect(() => validateActionOption({
      kind: "deposit",
      target: { position: null, inhabitantId: null, resourceNodeId: null, buildingId: "storage-000001" },
      durationTicks: 1,
      effort: 0
    })).toThrow(/shared storage/);
    expect(() => validateActionOption({
      kind: "deposit",
      target: { position: { x: 2, y: 3 }, inhabitantId: null, resourceNodeId: null, buildingId: "storage-000001" },
      durationTicks: 1,
      effort: 0
    })).not.toThrow();
  });

  it("rejects malformed or contradictory target references", () => {
    expect(() => validateActionOption({
      kind: "socialize",
      target: {
        position: { x: -1, y: 1 },
        inhabitantId: "person-000002",
        resourceNodeId: null,
        buildingId: null
      },
      durationTicks: 1,
      effort: 0
    })).toThrow(/position/);
    expect(() => validateActionOption({
      kind: "rest",
      target: {
        position: null,
        inhabitantId: "person-000002",
        resourceNodeId: null,
        buildingId: null
      },
      durationTicks: 1,
      effort: 0
    })).toThrow(/must not contain a target/);
    expect(() => validateActionOption({
      kind: "explore",
      target: {
        position: { x: 1, y: 2 },
        inhabitantId: null,
        resourceNodeId: "resource-000001",
        buildingId: null
      },
      durationTicks: 1,
      effort: 0
    })).toThrow(/Explore action requires a position only/);
  });

  it("rejects non-finite scores and missing explanations", () => {
    expect(() => validateScoredAction({
      option: { kind: "rest", target: null, durationTicks: 2, effort: 1 },
      score: Number.POSITIVE_INFINITY,
      reason: "Rest"
    })).toThrow(/score/);
    expect(() => validateScoredAction({
      option: { kind: "rest", target: null, durationTicks: 2, effort: 1 },
      score: 1,
      reason: " "
    })).toThrow(/explanation/);
  });

  it("requires alternatives in descending score order without duplicates", () => {
    const unsorted = validDecision();
    const badOrder = {
      ...unsorted,
      alternatives: [...unsorted.alternatives].reverse()
    };
    expect(() => validateActionDecision(badOrder)).toThrow(/descending score/);

    const duplicate = validDecision();
    expect(() => validateActionDecision({
      ...duplicate,
      alternatives: [duplicate.alternatives[0], duplicate.alternatives[0]]
    })).toThrow(/duplicate/);
  });

  it("rejects a selected action that scores below an alternative", () => {
    const decision = validDecision();
    expect(() => validateActionDecision({
      ...decision,
      selected: scored("rest", 10, "Lower than alternative.")
    })).toThrow(/highest score/);
  });

  it("rejects self-targeting and invalid decision metadata", () => {
    const decision = validDecision();
    const selfTarget = {
      ...decision,
      selected: scored("socialize", 90, "Self target.", {
        position: { x: 1, y: 1 },
        inhabitantId: decision.actorId,
        resourceNodeId: null,
        buildingId: null
      })
    };
    expect(() => validateActionDecision(selfTarget)).toThrow(/itself/);
    expect(() => validateActionDecision({ ...decision, tick: -1 })).toThrow(/tick/);
    expect(() => validateActionDecision({ ...decision, actorId: "unknown" })).toThrow(/actor/);
    expect(() => validateActionDecision({ ...decision, alternatives: null })).toThrow(/alternatives/);
  });

  it("validates decision timing and actor membership", () => {
    const context = makeContext();
    expect(() => validateDecisionContext(context)).not.toThrow();
    expect(() => validateDecisionContext({ ...context, tick: -1 })).toThrow();
    expect(() => validateDecisionContext({ ...context, ticksPerDay: 0 })).toThrow();
    expect(() => validateDecisionContext({ ...context, population: [] })).toThrow(/population/);
    expect(() => validateDecisionContext({ tick: 1, ticksPerDay: 240 })).toThrow();
  });
});
