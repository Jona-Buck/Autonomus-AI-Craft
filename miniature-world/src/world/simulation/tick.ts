import type {
  ActiveActionState,
  Building,
  Inhabitant,
  InhabitantMemory,
  InhabitantRelationship,
  WorldMap
} from "../model";
import type { World } from "../../core/world";
import { advanceActiveAction, beginBestAction } from "../behavior/execution";
import { isAvailableForSocialInteraction } from "../behavior/availability";
import { MAX_BUILDERS_PER_PROJECT } from "../settlement/placement";
import { reserveConstructionMaterials } from "../settlement/transactions";
import { deriveOperationalSettlement, type OperationalSettlement } from "../settlement/activation";
import { assignHomelessResidentsToShelters } from "../settlement/housing";
import { calculateSettlementDemand, type SettlementDemand } from "../settlement/demand";
import { createPlannedBuilding } from "../settlement/factory";
import { evaluateBuildingSites } from "../settlement/site-evaluation";
import type { SettlementEvent } from "../settlement/events";
import type { DecisionContext } from "../behavior/types";
import type {
  EconomyEvent,
  ResourceKind,
  ResourceNodeState,
  SharedStorageState
} from "../economy/types";
import {
  consumeFood,
  consumeStoredFood,
  depositInventory,
  harvestOne,
  regenerateResourceNodes
} from "../economy/transactions";

const CONSTRUCTION_WORK_PER_ACTION = 4;

export interface StartedActionSummary {
  readonly inhabitantId: string;
  readonly kind: ActiveActionState["kind"];
  readonly reason: string;
  readonly score: number;
}

export interface CompletedActionSummary {
  readonly inhabitantId: string;
  readonly kind: ActiveActionState["kind"];
  readonly resourceAmountChanged?: number;
}

export interface WorldTickResult {
  readonly tick: number;
  readonly started: readonly StartedActionSummary[];
  readonly completed: readonly CompletedActionSummary[];
  readonly socialEncounters: number;
  readonly harvestedUnits: number;
  readonly depositedUnits: number;
  readonly economyEvents: readonly EconomyEvent[];
  readonly settlementEvents: readonly SettlementEvent[];
  readonly operationalSettlement: OperationalSettlement;
  readonly settlementDemand: SettlementDemand;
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

function applyNeedDrift(person: Inhabitant): Inhabitant {
  const activeKind = person.activeAction?.kind ?? null;
  const energyLoss = activeKind === "rest" ? 0 :
    activeKind === null || activeKind === "idle" ? 0.004 : 0.012;

  return {
    ...person,
    needs: {
      ...person.needs,
      hunger: clampNeed(person.needs.hunger - 0.035),
      energy: clampNeed(person.needs.energy - energyLoss),
      community: clampNeed(person.needs.community - 0.003),
      belonging: clampNeed(person.needs.belonging - 0.002)
    }
  };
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
  if (!isAvailableForSocialInteraction(other, tick, world.clock.ticksPerDay, actorId)) {
    return false;
  }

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

interface CompletionEffects {
  readonly socialEncounter: boolean;
  readonly resourceAmountChanged: number;
  readonly harvestedUnits: number;
  readonly depositedUnits: number;
  readonly nodes: ResourceNodeState[];
  readonly storage: SharedStorageState;
  readonly settlementEvents?: readonly SettlementEvent[];
}

function resolveCompletedAction(
  world: World,
  population: Inhabitant[],
  nodes: ResourceNodeState[],
  storage: SharedStorageState,
  buildings: Building[],
  actorId: string,
  action: ActiveActionState,
  tick: number,
  resolvedSocialPairs: Set<string>
): CompletionEffects {
  const index = population.findIndex((person) => person.id === actorId);
  if (index < 0) throw new RangeError("Completed action actor is missing from the world");
  const actor = population[index];

  switch (action.kind) {
    case "rest":
      population[index] = {
        ...actor,
        needs: { ...actor.needs, energy: clampNeed(actor.needs.energy + 30) }
      };
      return { socialEncounter: false, resourceAmountChanged: 0, harvestedUnits: 0, depositedUnits: 0, nodes, storage };

    case "eat": {
      const carriedFood = consumeFood(actor.inventory);
      if (carriedFood !== null) {
        population[index] = addMemory(
          world,
          {
            ...actor,
            inventory: carriedFood,
            needs: { ...actor.needs, hunger: clampNeed(actor.needs.hunger + 35) }
          },
          tick,
          "resource-consumed",
          "Ate one unit of carried food.",
          null,
          actor.position
        );
        return { socialEncounter: false, resourceAmountChanged: 1, harvestedUnits: 0, depositedUnits: 0, nodes, storage };
      }

      // When no food is carried, an eat action with a storage target withdraws
      // exactly one shared unit only after the inhabitant has reached the store.
      if (action.target?.buildingId === storage.id) {
        const updatedStorage = consumeStoredFood(storage);
        if (updatedStorage !== null) {
          population[index] = addMemory(
            world,
            {
              ...actor,
              needs: { ...actor.needs, hunger: clampNeed(actor.needs.hunger + 35) }
            },
            tick,
            "resource-consumed",
            "Ate one unit of food from shared storage.",
            null,
            storage.position
          );
          return {
            socialEncounter: false,
            resourceAmountChanged: 1,
            harvestedUnits: 0,
            depositedUnits: 0,
            nodes,
            storage: updatedStorage
          };
        }
      }

      return { socialEncounter: false, resourceAmountChanged: 0, harvestedUnits: 0, depositedUnits: 0, nodes, storage };
    }

    case "socialize":
      return {
        socialEncounter: resolveSocialEncounter(
          world,
          population,
          actorId,
          action,
          tick,
          resolvedSocialPairs
        ),
        resourceAmountChanged: 0,
        harvestedUnits: 0,
        depositedUnits: 0,
        nodes,
        storage
      };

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
      return { socialEncounter: false, resourceAmountChanged: 0, harvestedUnits: 0, depositedUnits: 0, nodes, storage };
    }

    case "gather-food":
    case "gather-wood":
    case "gather-stone":
    case "fetch-water": {
      const nodeId = action.target?.resourceNodeId;
      if (nodeId === null || nodeId === undefined) {
        throw new Error("Completed gathering action has no resource-node target");
      }
      const nodeIndex = nodes.findIndex((candidate) => candidate.id === nodeId);
      if (nodeIndex < 0) throw new RangeError("Completed gathering action references a missing resource node");
      const harvested = harvestOne(nodes[nodeIndex], actor.inventory);
      if (harvested === null) {
        return { socialEncounter: false, resourceAmountChanged: 0, harvestedUnits: 0, depositedUnits: 0, nodes, storage };
      }
      nodes[nodeIndex] = harvested.node;
      population[index] = addMemory(
        world,
        { ...actor, inventory: harvested.inventory },
        tick,
        "resource-found",
        `Collected one unit of ${nodes[nodeIndex].kind}.`,
        null,
        nodes[nodeIndex].position
      );
      return { socialEncounter: false, resourceAmountChanged: 1, harvestedUnits: 1, depositedUnits: 0, nodes, storage };
    }

    case "deposit": {
      const result = depositInventory(actor.inventory, storage);
      if (result.transferred > 0) {
        population[index] = {
          ...actor,
          inventory: result.inventory
        };
      }
      return {
        socialEncounter: false,
        resourceAmountChanged: result.transferred,
        harvestedUnits: 0,
        depositedUnits: result.transferred,
        nodes,
        storage: result.storage
      };
    }

    case "idle":
      return { socialEncounter: false, resourceAmountChanged: 0, harvestedUnits: 0, depositedUnits: 0, nodes, storage };

    case "build":
    case "help": {
      const projectId = action.target?.buildingId;
      if (projectId === null || projectId === undefined) {
        throw new RangeError("Completed construction action has no project ID");
      }
      const projectIndex = buildings.findIndex((building) => building.id === projectId);
      if (projectIndex < 0) {
        throw new RangeError("Completed construction action references a missing project");
      }
      const project = buildings[projectIndex];
      if (project.status !== "under-construction" ||
          !project.builderIds.includes(actorId)) {
        throw new RangeError("Completed construction action is not assigned to an active project");
      }

      const contributingBuilderIds = [...project.builderIds].sort(compareIds);
      const remainingBuilders = project.builderIds.filter((id) => id !== actorId);
      const proposedWork = Math.min(
        project.workRequired,
        project.workCompleted + CONSTRUCTION_WORK_PER_ACTION
      );
      const completesProject = proposedWork >= project.workRequired &&
        remainingBuilders.length === 0;
      const workCompleted = completesProject
        ? project.workRequired
        : Math.min(project.workRequired - 1, proposedWork);
      const constructionProgress = completesProject
        ? 100
        : Math.floor(workCompleted * 100 / project.workRequired);

      buildings[projectIndex] = {
        ...project,
        status: completesProject ? "completed" : "under-construction",
        workCompleted,
        constructionProgress,
        reservedMaterials: completesProject
          ? { food: 0, wood: 0, stone: 0, water: 0 }
          : project.reservedMaterials,
        builderIds: completesProject ? [] : remainingBuilders
      };

      if (action.kind === "help") {
        population[index] = addMemory(
          world,
          actor,
          tick,
          "help-given",
          `Helped with the ${project.type} construction project.`,
          null,
          project.position
        );
        for (const builderId of remainingBuilders) {
          const builderIndex = population.findIndex((person) => person.id === builderId);
          if (builderIndex < 0) continue;
          population[builderIndex] = addMemory(
            world,
            population[builderIndex],
            tick,
            "help-received",
            `Received construction help from ${actor.name}.`,
            actorId,
            project.position
          );
        }
      }

      if (completesProject) {
        population[index] = addMemory(
          world,
          population[index],
          tick,
          "building-completed",
          `Completed the ${project.type} for the settlement.`,
          null,
          project.position
        );
      }
      const settlementEvents: SettlementEvent[] = completesProject
        ? [{
            tick,
            kind: "building-completed",
            buildingId: project.id,
            buildingType: project.type,
            position: { ...project.position },
            builderIds: contributingBuilderIds,
            completedBy: actorId,
            workCompleted: project.workRequired,
            message: `The ${project.type} is complete and is now available to the settlement.`
          }]
        : [];
      return {
        socialEncounter: false,
        resourceAmountChanged: 0,
        harvestedUnits: 0,
        depositedUnits: 0,
        nodes,
        storage,
        settlementEvents
      };
    }
  }
}

/**
 * Advances the local world by exactly one logical tick. Existing actions move
 * first, their effects are resolved in stable ID order, and newly idle
 * inhabitants then choose the best executable action. Resource nodes
 * regenerate on complete world-day boundaries; harvests and deposits commit
 * atomically through the World boundary.
 */
export function advanceWorldTick(world: World): WorldTickResult {
  const map: WorldMap | null = world.map;
  if (map === null) throw new Error("Cannot simulate a world before a map has been created");
  const currentStorage = world.storage;
  if (currentStorage === null) throw new Error("World economy has no shared storage");

  world.step(1);
  const tick = world.clock.currentTick;
  const ticksPerDay = world.clock.ticksPerDay;
  let population = world.inhabitants.sort((a, b) => compareIds(a.id, b.id));
  let nodes = regenerateResourceNodes(world.resourceNodes, tick, ticksPerDay);
  let storage = currentStorage;
  let buildings = world.buildings;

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

  const resolvedSocialPairs = new Set<string>();
  const completed: CompletedActionSummary[] = [];
  let socialEncounters = 0;
  let harvestedUnits = 0;
  let depositedUnits = 0;
  const economyEvents: EconomyEvent[] = [];
  const settlementEvents: SettlementEvent[] = [];

  for (const record of completedRecords) {
    const actorBeforeCompletion = population.find((person) =>
      person.id === record.inhabitantId
    );
    if (!actorBeforeCompletion) {
      throw new RangeError("Completed action actor is missing before economy event capture");
    }
    const storageBeforeCompletion = storage;

    const effects = resolveCompletedAction(
      world,
      population,
      nodes,
      storage,
      buildings,
      record.inhabitantId,
      record.action,
      tick,
      resolvedSocialPairs
    );
    nodes = effects.nodes;
    storage = effects.storage;
    if (effects.settlementEvents !== undefined) {
      settlementEvents.push(...effects.settlementEvents);
    }
    if (effects.socialEncounter) socialEncounters += 1;
    harvestedUnits += effects.harvestedUnits;
    depositedUnits += effects.depositedUnits;

    if (effects.harvestedUnits > 0) {
      const resourceByAction: Partial<Record<ActiveActionState["kind"], ResourceKind>> = {
        "gather-food": "food",
        "gather-wood": "wood",
        "gather-stone": "stone",
        "fetch-water": "water"
      };
      const resourceKind = resourceByAction[record.action.kind];
      if (resourceKind !== undefined) {
        economyEvents.push({
          tick,
          kind: "gathered",
          resourceKind,
          amount: effects.harvestedUnits,
          inhabitantId: record.inhabitantId,
          message: `${actorBeforeCompletion.name} collected ${effects.harvestedUnits} unit of ${resourceKind}.`
        });
      }
    }

    if (record.action.kind === "eat" && effects.resourceAmountChanged > 0) {
      const source = actorBeforeCompletion.inventory.food > 0
        ? "personal-inventory"
        : "shared-storage";
      economyEvents.push({
        tick,
        kind: "consumed",
        resourceKind: "food",
        amount: 1,
        inhabitantId: record.inhabitantId,
        source,
        message: source === "shared-storage"
          ? `${actorBeforeCompletion.name} took food from shared storage.`
          : `${actorBeforeCompletion.name} ate carried food.`
      });
    }

    if (effects.depositedUnits > 0) {
      for (const resourceKind of ["food", "wood", "stone", "water"] as const) {
        const amount = effects.storage.inventory[resourceKind] -
          storageBeforeCompletion.inventory[resourceKind];
        if (amount <= 0) continue;
        economyEvents.push({
          tick,
          kind: "deposited",
          resourceKind,
          amount,
          inhabitantId: record.inhabitantId,
          message: `${actorBeforeCompletion.name} deposited ${amount} unit of ${resourceKind} in shared storage.`
        });
      }
    }

    completed.push({
      inhabitantId: record.inhabitantId,
      kind: record.action.kind,
      resourceAmountChanged: effects.resourceAmountChanged
    });
  }

  // Emit one daily low-stock report after every completed transaction has been
  // applied, so the message describes the final shared-store balance for this
  // exact world-day boundary rather than a partial intermediate balance.
  if (tick % ticksPerDay === 0) {
    const lowStockThresholds: Record<ResourceKind, number> = {
      food: 3,
      wood: 3,
      stone: 2,
      water: 3
    };
    for (const resourceKind of ["food", "wood", "stone", "water"] as const) {
      const amount = storage.inventory[resourceKind];
      const threshold = lowStockThresholds[resourceKind];
      if (amount <= threshold) {
        economyEvents.push({
          tick,
          kind: "low-stock",
          resourceKind,
          amount,
          inhabitantId: null,
          threshold,
          message: `Shared ${resourceKind} stock is low: ${amount} remaining (threshold ${threshold}).`
        });
      }
    }
  }

  // Need drift is logical-time-based, never frame-rate-based.
  population = population.map(applyNeedDrift);

  const started: StartedActionSummary[] = [];
  for (let index = 0; index < population.length; index += 1) {
    const actor = population[index];
    if (actor.activeAction !== null) continue;

    const context: DecisionContext = {
      tick,
      ticksPerDay,
      map,
      actor,
      population,
      resourceNodes: nodes,
      storage,
      buildings
    };
    const result = beginBestAction(context);
    population[index] = result.inhabitant;
    if (result.chosen.option.kind === "build") {
      const projectId = result.chosen.option.target?.buildingId;
      const projectIndex = buildings.findIndex((building) =>
        building.id === projectId && building.status === "planned"
      );
      if (projectIndex < 0) {
        throw new RangeError("Chosen build action references no planned project");
      }
      const reservation = reserveConstructionMaterials(
        storage,
        buildings[projectIndex],
        actor.id
      );
      if (reservation === null) {
        throw new RangeError("Chosen build action no longer has a complete material bill");
      }
      storage = reservation.storage;
      buildings[projectIndex] = reservation.building;
      settlementEvents.push({
        tick,
        kind: "building-started",
        buildingId: reservation.building.id,
        buildingType: reservation.building.type,
        position: { ...reservation.building.position },
        builderId: actor.id,
        reservedMaterials: { ...reservation.building.reservedMaterials },
        message: `${actor.name} started constructing a ${reservation.building.type}.`
      });
    } else if (result.chosen.option.kind === "help") {
      const projectId = result.chosen.option.target?.buildingId;
      const projectIndex = buildings.findIndex((building) =>
        building.id === projectId && building.status === "under-construction"
      );
      if (projectIndex < 0) {
        throw new RangeError("Chosen help action references no active project");
      }
      const project = buildings[projectIndex];
      if (project.builderIds.includes(actor.id) ||
          project.builderIds.length >= MAX_BUILDERS_PER_PROJECT) {
        throw new RangeError("Construction project cannot accept another helper");
      }
      buildings[projectIndex] = {
        ...project,
        builderIds: [...project.builderIds, actor.id]
      };
      settlementEvents.push({
        tick,
        kind: "builder-joined",
        buildingId: project.id,
        buildingType: project.type,
        position: { ...project.position },
        builderId: actor.id,
        totalBuilders: project.builderIds.length + 1,
        message: `${actor.name} joined the ${project.type} construction project.`
      });
    }
    started.push({
      inhabitantId: actor.id,
      kind: result.chosen.option.kind,
      reason: result.chosen.reason,
      score: result.chosen.score
    });
  }

  // Completed shelters become available in this same logical tick. Assign
  // residents in unmet-shelter-need order, with stable IDs breaking ties.
  const housing = assignHomelessResidentsToShelters(
    map,
    buildings,
    population,
    nodes
  );
  population = housing.inhabitants;
  buildings = housing.buildings;
  for (const assignment of housing.assignments) {
    const resident = population.find((person) => person.id === assignment.residentId);
    if (!resident) throw new RangeError("Shelter assignment resident disappeared during the tick");
    settlementEvents.push({
      tick,
      kind: "shelter-assigned",
      residentId: assignment.residentId,
      shelterId: assignment.shelterId,
      shelterPosition: { ...assignment.shelterPosition },
      accessPosition: { ...assignment.accessPosition },
      shelterNeedBefore: assignment.shelterNeedBefore,
      shelterNeedAfter: assignment.shelterNeedAfter,
      assignedResidentCount: assignment.assignedResidentCount,
      shelterCapacity: assignment.shelterCapacity,
      message: `${resident.name} was assigned a place in a shelter with capacity ${assignment.shelterCapacity}.`
    });
  }

  // Reconcile housing demand after this tick's completed builds and
  // assignments. Only one shelter project may be pending at a time.
  const prePlanningDemand = calculateSettlementDemand(population, buildings, storage);
  if (prePlanningDemand.housing.shouldPlanShelter) {
    const sites = evaluateBuildingSites({
      map,
      buildingType: "shelter",
      demand: prePlanningDemand.housing.priority,
      storage,
      resourceNodes: nodes,
      buildings,
      inhabitants: population
    });
    const bestSite = sites[0];
    if (bestSite !== undefined) {
      const project = createPlannedBuilding(
        world.createId("building"),
        "shelter",
        bestSite.position
      );
      buildings = [...buildings, project];
      settlementEvents.push({
        tick,
        kind: "building-planned",
        buildingId: project.id,
        buildingType: project.type,
        position: { ...project.position },
        capacityDeficit: prePlanningDemand.housing.capacityDeficit,
        housingPriority: prePlanningDemand.housing.priority,
        message: `The settlement planned a shelter because ${prePlanningDemand.housing.capacityDeficit} residents still lack projected capacity.`
      });
    }
  }

  const settlementDemand = calculateSettlementDemand(population, buildings, storage);
  world.replaceSimulationState(population, nodes, storage, buildings);
  return {
    tick,
    started,
    completed,
    socialEncounters,
    harvestedUnits,
    depositedUnits,
    economyEvents,
    settlementEvents,
    operationalSettlement: deriveOperationalSettlement(buildings),
    settlementDemand
  };
}
