import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { beginAction } from "../src/world/behavior/execution";
import { isAvailableForSocialInteraction } from "../src/world/behavior/availability";
import type { ScoredAction } from "../src/world/behavior/types";

function restAction(): ScoredAction {
  return {
    option: { kind: "rest", target: null, durationTicks: 12, effort: 0.1 },
    score: 80,
    reason: "This resident is taking a scheduled rest period."
  };
}

describe("resident availability for social encounters", () => {
  it("allows idle residents and rejects residents occupied with work or rest", () => {
    const world = createInitialWorld(6401);
    const [actor, target] = world.inhabitants;
    const availableTarget = {
      ...target,
      needs: { ...target.needs, energy: 80 },
      schedule: { ...target.schedule, restStartTick: 100, restDurationTicks: 20 }
    };
    expect(isAvailableForSocialInteraction(
      availableTarget,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      actor.id
    )).toBe(true);

    const resting = beginAction(
      availableTarget,
      restAction(),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    expect(isAvailableForSocialInteraction(
      resting,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      actor.id
    )).toBe(false);

    const finishingRest = {
      ...resting,
      activeAction: {
        ...resting.activeAction!,
        elapsedTicks: resting.activeAction!.durationTicks - 1
      }
    };
    expect(isAvailableForSocialInteraction(
      finishingRest,
      resting.activeAction!.startedAtTick + resting.activeAction!.durationTicks,
      world.clock.ticksPerDay,
      actor.id
    )).toBe(true);
  });

  it("allows a resident who is already reciprocating this exact social interaction", () => {
    const world = createInitialWorld(6402);
    const [actor, target] = world.inhabitants;
    const social: ScoredAction = {
      option: {
        kind: "socialize",
        target: {
          position: { ...actor.position },
          inhabitantId: actor.id,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 8,
        effort: 0.2
      },
      score: 75,
      reason: "This resident has chosen to meet the approaching inhabitant."
    };
    const reciprocating = beginAction(
      target,
      social,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    expect(isAvailableForSocialInteraction(
      reciprocating,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      actor.id
    )).toBe(true);
    expect(isAvailableForSocialInteraction(
      reciprocating,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      world.inhabitants[2].id
    )).toBe(false);
  });

  it("respects rest windows across midnight and low-energy recovery", () => {
    const world = createInitialWorld(6403, 240);
    const [actor, target] = world.inhabitants;
    const restingSchedule = {
      ...target,
      schedule: {
        ...target.schedule,
        restStartTick: 235,
        restDurationTicks: 12
      }
    };
    expect(isAvailableForSocialInteraction(restingSchedule, 2, 240, actor.id)).toBe(false);
    expect(isAvailableForSocialInteraction(restingSchedule, 100, 240, actor.id)).toBe(true);

    const exhausted = {
      ...target,
      needs: { ...target.needs, energy: 20 }
    };
    expect(isAvailableForSocialInteraction(exhausted, 100, 240, actor.id)).toBe(false);
  });

  it("never considers the initiating resident a social target", () => {
    const world = createInitialWorld(6404);
    const actor = world.inhabitants[0];
    expect(isAvailableForSocialInteraction(
      actor,
      world.clock.currentTick,
      world.clock.ticksPerDay,
      actor.id
    )).toBe(false);
  });
});
