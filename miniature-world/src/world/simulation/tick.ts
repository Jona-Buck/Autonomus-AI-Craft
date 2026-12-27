import type {
  ActiveActionState,
  Inhabitant,
  InhabitantMemory,
  InhabitantRelationship,
  WorldMap
} from "../model";
import type { World } from "../../core/world";
import { advanceActiveAction, beginAction } from "../behavior/execution";
import { decideAction } from "../behavior/decide";
import type { ScoredAction } from "../behavior/types";

export interface StartedActionSummary {
  readonly inhabitantId: string;
  readonly kind: ActiveActionState["kind"];
  readonly reason: string;
  readonly score: number;
}

export interface CompletedActionSummary {
  readonly inhabitantId: string;
  readonly kind: ActiveActionState["kind"];
}

export interface WorldTickResult {
  readonly tick: number;
  readonly started: readonly StartedActionSummary[];
  readonly completed: readonly CompletedActionSummary[];
  readonly socialEncounters: number;
}

interface CompletedRecord {
  readonly inhabitantId: string;
  readonly action: ActiveActionState;
}

function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function manhattanDistance(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number }
): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function replacePerson(population: Inhabitant[], updated: Inhabitant): void {
  const index = population.findIndex((person) => person.id === updated.id);
  if (index < 0) throw new RangeError("Cannot update an inhabitant outside the world population");
  population[index] = updated;
}

function addMemory(
  world: World,
  inhabitant: Inhabitant,
  tick: number,
  kind: InhabitantMemory["kind"],
  summary: string,
  relatedInhabitantId: string | null,
  location: InhabitantMemory["location"]
): Inhabitant {
  const memory: InhabitantMemory = {
    id: world.createId("memory"),
    tick,
    kind,
    summary,
    relatedInhabitantId,
    location: location === null ? null : { ...location }
  };
  return {
    ...inhabitant,
    // Preserve a bounded recent history. A future history system can archive
    // older memories without allowing the local save file to grow forever.
    memories: [...inhabitant.memories, memory].slice(-40)
  };
}

function updateRelationship(
  inhabitant: Inhabitant,
  otherInhabitantId: string,
  tick: number
): Inhabitant {
  const existing = inhabitant.relationships.find(
    (relationship) => relationship.otherInhabitantId === otherInhabitantId
  );
  const updated: InhabitantRelationship = existing
    ? {
        ...existing,
        trust: clampNeed(existing.trust * 100 + 3) / 100,
        affinity: clampNeed(existing.affinity * 100 + 4) / 100,
        interactionCount: existing.interactionCount + 1,
        lastInteractionTick: tick
      }
    : {
        otherInhabitantId,
        trust: 0.53,
        affinity: 0.54,
        interactionCount: 1,
        lastInteractionTick: tick
      };

  const relationships = existing
    ? inhabitant.relationships.map((relationship) =>
        relationship.otherInhabitantId === otherInhabitantId ? updated : relationship
      )
    : [...inhabitant.relationships, updated];

  return { ...inhabitant, relationships };
}

function resolveSocialEncounter(
  world: World,
  population: Inhabitant[],
  actorId: string,
  action: ActiveActionState,
  tick: number,
  resolvedPairs: Set<string>
): boolean {
  const otherId = action.target?.inhabitantId;
  if (!otherId || otherId === actorId) return false;

  const actorIndex = population.findIndex((person) => person.id === actorId);
  const otherIndex = population.findIndex((person) => person.id === otherId);
  if (actorIndex < 0 || otherIndex < 0) return false;

  const actor = population[actorIndex];
  const other = population[otherIndex];
  if (manhattanDistance(actor.position, other.position) > 1) return false;

  const pairKey = compareIds(actorId, otherId) < 0
    ? `${actorId}|${otherId}`
    : `${otherId}|${actorId}`;
  if (resolvedPairs.has(pairKey)) return false;
  resolvedPairs.add(pairKey);

  let updatedActor: Inhabitant = {
    ...actor,
    needs: {
      ...actor.needs,
      community: clampNeed(actor.needs.community + 14),
      belonging: clampNeed(actor.needs.belonging + 11)
    }
  };
  let updatedOther: Inhabitant = {
    ...other,
    needs: {
      ...other.needs,
      community: clampNeed(other.needs.community + 10),
      belonging: clampNeed(other.needs.belonging + 8)
    }
  };

  updatedActor = updateRelationship(updatedActor, otherId, tick);
  updatedOther = updateRelationship(updatedOther, actorId, tick);
  updatedActor = addMemory(
    world,
    updatedActor,
    tick,
    "social-encounter",
    `Spent time with ${other.name} near the settlement.`,
    otherId,
    actor.position
  );
  updatedOther = addMemory(
    world,
    updatedOther,
    tick,
    "social-encounter",
    `Spent time with ${actor.name} near the settlement.`,
    actorId,
    other.position
  );

  population[actorIndex] = updatedActor;
  population[otherIndex] = updatedOther;
  return true;
}

function resolveCompletedAction(
  world: World,
  population: Inhabitant[],
  actorId: string,
  action: ActiveActionState,
  tick: number,
  resolvedSocialPairs: Set<string>
): boolean {
  const index = population.findIndex((person) => person.id === actorId);
  if (index < 0) throw new RangeError("Completed action actor is missing from the world");
  const actor = population[index];

  switch (action.kind) {
    case "rest":
      population[index] = {
        ...actor,
        needs: { ...actor.needs, energy: clampNeed(actor.needs.energy + 30) }
      };
      return false;

    case "eat":
      if (actor.inventory.food <= 0) return false;
      population[index] = {
        ...actor,
        inventory: { ...actor.inventory, food: actor.inventory.food - 1 },
        needs: { ...actor.needs, hunger: clampNeed(actor.needs.hunger + 35) }
      };
      return false;

    case "socialize":
      return resolveSocialEncounter(
        world,
        population,
        actorId,
        action,
        tick,
        resolvedSocialPairs
      );

    case "explore": {
      const location = action.target?.position ?? actor.position;
      population[index] = addMemory(
        world,
        actor,
        tick,
        "place-discovered",
        `Discovered a new place at ${location.x}, ${location.y}.`,
        null,
        location
      );
      return false;
    }

    case "idle":
      return false;

    case "gather-food":
    case "gather-wood":
    case "gather-stone":
    case "fetch-water":
    case "build":
      throw new Error(
        `Action ${action.kind} cannot complete before its resource/building system is implemented`
      );
  }
}

/**
 * Advances the local world by exactly one logical tick. Movement, action
 * completion, social encounters and new decisions follow a fixed stable order.
 * This stage deliberately does not decay needs; M4 introduces food/water supply
 * before long-term survival pressure is enabled.
 */
export function advanceWorldTick(world: World): WorldTickResult {
  const map: WorldMap | null = world.map;
  if (map === null) throw new Error("Cannot simulate a world before a map has been created");

  world.step(1);
  const tick = world.clock.currentTick;
  const ticksPerDay = world.clock.ticksPerDay;
  let population = world.inhabitants.sort((a, b) => compareIds(a.id, b.id));

  // Phase 1: advance all existing actions from the previous tick. Capture the
  // completed action before it is cleared from the inhabitant state.
  const completedRecords: CompletedRecord[] = [];
  for (const person of population) {
    if (person.activeAction === null) continue;
    const progress = advanceActiveAction(person, map, ticksPerDay, tick);
    replacePerson(population, progress.inhabitant);
    if (progress.completedAction !== null) {
      completedRecords.push({
        inhabitantId: person.id,
        action: progress.completedAction
      });
    }
  }

  // Phase 2: resolve completion effects against the post-movement population.
  const resolvedSocialPairs = new Set<string>();
  let socialEncounters = 0;
  for (const record of completedRecords) {
    if (resolveCompletedAction(
      world,
      population,
      record.inhabitantId,
      record.action,
      tick,
      resolvedSocialPairs
    )) {
      socialEncounters += 1;
    }
  }

  // Validate and commit the progressed world before any new decision is made.
  world.replaceInhabitants(population);

  // Phase 3: idle inhabitants choose and start their best reachable action.
  // Stable ID order makes simultaneous choices reproducible and predictable.
  const started: StartedActionSummary[] = [];
  for (let index = 0; index < population.length; index += 1) {
    const actor = population[index];
    if (actor.activeAction !== null) continue;

    const context = {
      tick,
      ticksPerDay,
      map,
      actor,
      population
    };
    const decision = decideAction(context);
    const ranked: ScoredAction[] = [decision.selected, ...decision.alternatives];
    let updated: Inhabitant | null = null;
    let selected: ScoredAction | null = null;

    for (const candidate of ranked) {
      updated = beginAction(actor, candidate, map, tick, ticksPerDay);
      if (updated !== null) {
        selected = candidate;
        break;
      }
    }

    if (updated === null || selected === null) {
      throw new Error(`No executable fallback action could be started for ${actor.id}`);
    }

    population[index] = updated;
    started.push({
      inhabitantId: actor.id,
      kind: selected.option.kind,
      reason: selected.reason,
      score: selected.score
    });
  }

  world.replaceInhabitants(population);
  return {
    tick,
    started,
    completed: completedRecords.map(({ inhabitantId, action }) => ({
      inhabitantId,
      kind: action.kind
    })),
    socialEncounters
  };
}
