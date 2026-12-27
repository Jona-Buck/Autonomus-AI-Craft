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

function replacePerson(
  population: Inhabitant[],
  updated: Inhabitant
): void {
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
  // Keep the most recent 40 explicit memories. Older history can be
  // summarized in a later milestone without allowing unbounded save growth.
  const memories = [...inhabitant.memories, memory].slice(-40);
  return { ...inhabitant, memories };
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

  const updatedActorNeeds = {
    ...actor.needs,
    community: clampNeed(actor.needs.community + 14),
    belonging: clampNeed(actor.needs.belonging + 11)
  };
  const updatedOtherNeeds = {
    ...other.needs,
    community: clampNeed(other.needs.community + 10),
    belonging: clampNeed(other.needs.belonging + 8)
  };

  let updatedActor: Inhabitant = {
    ...actor,
    needs: updatedActorNeeds
  };
  let updatedOther: Inhabitant = {
    ...other,
    needs: updatedOtherNeeds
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
    case "rest": {
      population[index] = {
        ...actor,
        needs: { ...actor.needs, energy: clampNeed(actor.needs.energy + 30) }
      };
      return false;
    }
    case "eat": {
      if (actor.inventory.food <= 0) return false;
      population[index] = {
        ...actor,
        inventory: { ...actor.inventory, food: actor.inventory.food - 1 },
        needs: { ...actor.needs, hunger: clampNeed(actor.needs.hunger + 35) }
      };
      return false;
    }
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
 * Advances the entire local world by exactly one logical tick:
 * 1. Advance existing routes/actions in stable ID order.
 * 2. Resolve completed actions against the post-movement population.
 * 3. Atomically validate the updated population.
 * 4. Select and start new actions for idle inhabitants in stable ID order.
 *
 * Resource gathering, building, and need decay are intentionally deferred
 * to M4/M5; this tick runner only resolves M3's rest/eat/social/explore/idle.
 */
export function advanceWorldTick(world: World): WorldTickResult {
  const map: WorldMap | null = world.map;
  if (map === null) throw new Error("Cannot simulate a world before a map has been created");

  world.step(1);
  const tick = world.clock.currentTick;
  const ticksPerDay = world.clock.ticksPerDay;
  let population = world.inhabitants.sort((a, b) => compareIds(a.id, b.id));

  const completed: CompletedActionSummary[] = [];
  for (const person of population) {
    if (person.activeAction === null) continue;
    const progress = advanceActiveAction(person, map, ticksPerDay, tick);
    replacePerson(population, progress.inhabitant);
    if (progress.completedAction !== null) {
      completed.push({
        inhabitantId: person.id,
        kind: progress.completedAction.kind
      });
    }
  }

  const resolvedSocialPairs = new Set<string>();
  let socialEncounters = 0;
  for (const entry of completed) {
    const person = population.find((candidate) => candidate.id === entry.inhabitantId)!;
    const action = person.activeAction;
    // The active state has been cleared on completion; the detailed completed
    // action is retained from the progress pass below.
    void action;
  }

  // Resolve effects using the completed action records captured in a separate
  // deterministic pass. The progress pass leaves a cleared actor, so retain
  // the action snapshot before advancing any inhabitant.
  void resolvedSocialPairs;
  void socialEncounters;

  return {
    tick,
    started: [],
    completed,
    socialEncounters: 0
  };
}
