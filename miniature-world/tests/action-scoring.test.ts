import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { decideAction } from "../src/world/behavior/decide";
import { scoreActionOptions } from "../src/world/behavior/scoring";
import type { ActionOption, DecisionContext } from "../src/world/behavior/types";

function makeContext(seed = 1847): DecisionContext {
  const world = createInitialWorld(seed);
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

function withActor(
  context: DecisionContext,
  overrides: Partial<DecisionContext["actor"]>,
  tick = context.tick
): DecisionContext {
  const actor = { ...context.actor, ...overrides };
  const population = context.population.map((person) =>
    person.id === actor.id ? actor : person
  );
  return { ...context, actor, population, tick };
}

const eat: ActionOption = {
  kind: "eat",
  target: null,
  durationTicks: 3,
  effort: 0.05
};
const rest: ActionOption = {
  kind: "rest",
  target: null,
  durationTicks: 8,
  effort: 0.1
};

describe("explainable action scoring", () => {
  it("prioritizes eating more when hunger satisfaction is lower", () => {
    const base = makeContext();
    const hungry = withActor(base, {
      needs: { ...base.actor.needs, hunger: 10 }
    });
    const satisfied = withActor(base, {
      needs: { ...base.actor.needs, hunger: 90 }
    });
    const hungryScore = scoreActionOptions(hungry, [eat])[0];
    const satisfiedScore = scoreActionOptions(satisfied, [eat])[0];
    expect(hungryScore.score).toBeGreaterThan(satisfiedScore.score);
    expect(hungryScore.reason).toContain("10/100");
    expect(satisfiedScore.reason).toContain("90/100");
  });

  it("prioritizes rest when energy is low and adds a preferred-rest-period bonus", () => {
    const base = makeContext();
    const tired = withActor(base, {
      needs: { ...base.actor.needs, energy: 15 }
    });
    const rested = withActor(base, {
      needs: { ...base.actor.needs, energy: 85 }
    });
    expect(scoreActionOptions(tired, [rest])[0].score)
      .toBeGreaterThan(scoreActionOptions(rested, [rest])[0].score);

    const scheduled = withActor(base, {
      needs: { ...base.actor.needs, energy: 45 }
    }, base.actor.schedule.restStartTick);
    const outsideScheduleTick =
      (base.actor.schedule.restStartTick + base.actor.schedule.restDurationTicks + 30) %
      base.ticksPerDay;
    const outside = withActor(base, {
      needs: { ...base.actor.needs, energy: 45 }
    }, outsideScheduleTick);
    expect(scoreActionOptions(scheduled, [rest])[0].score)
      .toBeGreaterThan(scoreActionOptions(outside, [rest])[0].score);
    expect(scoreActionOptions(scheduled, [rest])[0].reason).toContain("preferred rest period");
  });

  it("uses sociability and social-need urgency in the score", () => {
    const base = makeContext();
    const target = base.population.find((person) => person.id !== base.actor.id)!;
    const social: ActionOption = {
      kind: "socialize",
      target: {
        position: target.position,
        inhabitantId: target.id,
        resourceNodeId: null,
        buildingId: null
      },
      durationTicks: 8,
      effort: 0.5
    };
    const lonelyAndSocial = withActor(base, {
      needs: { ...base.actor.needs, community: 5, belonging: 10 },
      traits: { ...base.actor.traits, sociability: 1 }
    });
    const connectedAndReserved = withActor(base, {
      needs: { ...base.actor.needs, community: 90, belonging: 95 },
      traits: { ...base.actor.traits, sociability: 0 }
    });
    expect(scoreActionOptions(lonelyAndSocial, [social])[0].score)
      .toBeGreaterThan(scoreActionOptions(connectedAndReserved, [social])[0].score);
  });

  it("uses curiosity and daylight preference to score exploration", () => {
    const base = makeContext();
    const explore: ActionOption = {
      kind: "explore",
      target: {
        position: { x: base.actor.position.x + 2, y: base.actor.position.y },
        inhabitantId: null,
        resourceNodeId: null,
        buildingId: null
      },
      durationTicks: 4,
      effort: 0.25
    };
    const curious = withActor(base, {
      traits: { ...base.actor.traits, curiosity: 1 },
      schedule: { ...base.actor.schedule, daylightPreference: 1 }
    }, Math.floor(base.ticksPerDay * 0.25));
    const lessCurious = withActor(base, {
      traits: { ...base.actor.traits, curiosity: 0.1 },
      schedule: { ...base.actor.schedule, daylightPreference: 0 }
    }, Math.floor(base.ticksPerDay * 0.25));
    expect(scoreActionOptions(curious, [explore])[0].score)
      .toBeGreaterThan(scoreActionOptions(lessCurious, [explore])[0].score);
    expect(scoreActionOptions(curious, [explore])[0].reason).toContain("Curiosity");
  });

  it("penalizes longer and more demanding activities", () => {
    const context = makeContext();
    const short: ActionOption = { ...eat, durationTicks: 2, effort: 0.1 };
    const long: ActionOption = { ...eat, durationTicks: 20, effort: 1.5 };
    expect(scoreActionOptions(context, [short])[0].score)
      .toBeGreaterThan(scoreActionOptions(context, [long])[0].score);
  });

  it("produces finite scores and a non-empty reason for every action kind", () => {
    const context = makeContext();
    const options: ActionOption[] = [
      eat,
      rest,
      {
        kind: "socialize",
        target: {
          position: context.population[1].position,
          inhabitantId: context.population[1].id,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 8,
        effort: 0.5
      },
      {
        kind: "explore",
        target: {
          position: { x: context.actor.position.x + 2, y: context.actor.position.y },
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 5,
        effort: 0.2
      },
      {
        kind: "gather-wood",
        target: {
          position: { x: context.actor.position.x, y: context.actor.position.y },
          inhabitantId: null,
          resourceNodeId: "resource-000001",
          buildingId: null
        },
        durationTicks: 10,
        effort: 1
      },
      { kind: "idle", target: null, durationTicks: 2, effort: 0 }
    ];
    const scored = scoreActionOptions(context, options);
    expect(scored).toHaveLength(options.length);
    for (const action of scored) {
      expect(Number.isFinite(action.score)).toBe(true);
      expect(action.reason.trim().length).toBeGreaterThan(0);
    }
    expect(scored[0].score).toBeGreaterThanOrEqual(scored[1].score);
  });

  it("uses a stable hash tie-break for equal scores, independent of input order", () => {
    const base = makeContext(3817);
    const context = withActor(base, {
      traits: { ...base.actor.traits, curiosity: 1 },
      schedule: { ...base.actor.schedule, daylightPreference: 0.5 }
    }, Math.floor(base.ticksPerDay * 0.25));
    const x = context.actor.position.x;
    const y = context.actor.position.y;
    const equalA: ActionOption = {
      kind: "explore",
      target: { position: { x: x + 2, y }, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 4,
      effort: 0.25
    };
    const equalB: ActionOption = {
      kind: "explore",
      target: { position: { x, y: y + 2 }, inhabitantId: null, resourceNodeId: null, buildingId: null },
      durationTicks: 4,
      effort: 0.25
    };
    const before = base.actor.id + base.map.seed;
    const first = scoreActionOptions(context, [equalA, equalB]);
    const second = scoreActionOptions(context, [equalB, equalA]);
    expect(first[0].score).toBe(first[1].score);
    expect(first).toEqual(second);
    expect(base.actor.id + base.map.seed).toBe(before);
  });

  it("rejects duplicate action identities even when duration or effort differs", () => {
    const context = makeContext();
    expect(() => scoreActionOptions(context, [
      { ...rest, durationTicks: 4 },
      { ...rest, durationTicks: 8 }
    ])).toThrow(/unique/);
  });

  it("chooses the highest ranked option and exposes ranked alternatives with explanations", () => {
    const base = makeContext(6024);
    const context = withActor(base, {
      inventory: { ...base.actor.inventory, food: 2 },
      needs: { ...base.actor.needs, hunger: 5, energy: 80 }
    });
    const decision = decideAction(context);
    expect(decision.actorId).toBe(context.actor.id);
    expect(decision.tick).toBe(context.tick);
    expect(decision.selected.option.kind).toBe("eat");
    expect(decision.selected.reason).toContain("hunger");
    for (let index = 1; index < decision.alternatives.length; index += 1) {
      expect(decision.alternatives[index - 1].score)
        .toBeGreaterThanOrEqual(decision.alternatives[index].score);
    }
  });

  it("is deterministic and does not advance the world's PRNG", () => {
    const world = createInitialWorld(9911);
    const population = world.inhabitants;
    const context: DecisionContext = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings,
      actor: population[0],
      population
    };
    const before = world.random.getState();
    const first = decideAction(context);
    const second = decideAction(context);
    expect(first).toEqual(second);
    expect(world.random.getState()).toBe(before);
  });
});
