import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { findPath } from "../src/world/pathfinding";
import { getConstructionWorkPositions } from "../src/world/settlement/placement";
import { beginAction } from "../src/world/behavior/execution";
import type { ScoredAction } from "../src/world/behavior/types";
import { isWalkable } from "../src/world/model";
import { buildActionOptions } from "../src/world/behavior/candidates";
import { validateActionOption } from "../src/world/behavior/validation";
import type { DecisionContext } from "../src/world/behavior/types";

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
  overrides: Partial<DecisionContext["actor"]>
): DecisionContext {
  const actor = { ...context.actor, ...overrides };
  const population = context.population.map((person) =>
    person.id === actor.id ? actor : person
  );
  return { ...context, actor, population };
}

describe("feasible action candidate generation", () => {
  it("always supplies a valid idle fallback", () => {
    const options = buildActionOptions(makeContext());
    expect(options.some((option) => option.kind === "idle")).toBe(true);
    for (const option of options) expect(() => validateActionOption(option)).not.toThrow();
  });

  it("offers rest when energy is low and omits it when energy is already high", () => {
    const base = makeContext();
    const lowEnergy = withActor(base, {
      needs: { ...base.actor.needs, energy: 30 }
    });
    const highEnergy = withActor(base, {
      needs: { ...base.actor.needs, energy: 99 }
    });
    expect(buildActionOptions(lowEnergy).some((option) => option.kind === "rest")).toBe(true);
    expect(buildActionOptions(highEnergy).some((option) => option.kind === "rest")).toBe(false);
  });

  it("offers eating only when food is available and hunger is relevant", () => {
    const base = makeContext();
    const empty = withActor(base, {
      needs: { ...base.actor.needs, hunger: 10 }
    });
    const stocked = withActor(base, {
      needs: { ...base.actor.needs, hunger: 10 },
      inventory: { ...base.actor.inventory, food: 2 }
    });
    const satisfied = withActor(base, {
      needs: { ...base.actor.needs, hunger: 90 },
      inventory: { ...base.actor.inventory, food: 2 }
    });
    expect(buildActionOptions(empty).some((option) => option.kind === "eat")).toBe(false);
    expect(buildActionOptions(stocked).some((option) => option.kind === "eat")).toBe(true);
    expect(buildActionOptions(satisfied).some((option) => option.kind === "eat")).toBe(false);
  });

  it("offers social actions only for other inhabitants when social needs are low", () => {
    const base = makeContext();
    const lowSocial = withActor(base, {
      needs: { ...base.actor.needs, community: 10, belonging: 10 }
    });
    const fullSocial = withActor(base, {
      needs: { ...base.actor.needs, community: 100, belonging: 100 }
    });
    const socialOptions = buildActionOptions(lowSocial).filter((option) => option.kind === "socialize");
    expect(socialOptions.length).toBeGreaterThan(0);
    expect(socialOptions.every((option) =>
      option.target?.inhabitantId !== lowSocial.actor.id
    )).toBe(true);
    expect(buildActionOptions(fullSocial).some((option) => option.kind === "socialize")).toBe(false);
  });

  it("avoids busy social targets but accepts a resident already reciprocating", () => {
    const base = makeContext(9117);
    const lowSocial = withActor(base, {
      needs: { ...base.actor.needs, community: 10, belonging: 10 }
    });
    const rest: ScoredAction = {
      option: { kind: "rest", target: null, durationTicks: 12, effort: 0.1 },
      score: 80,
      reason: "This resident is resting and is not available for a visit."
    };
    const busyPopulation = lowSocial.population.map((person) =>
      person.id === lowSocial.actor.id
        ? person
        : beginAction(
            person,
            rest,
            lowSocial.map,
            lowSocial.tick,
            lowSocial.ticksPerDay
          )!
    );
    const busyContext: DecisionContext = {
      ...lowSocial,
      population: busyPopulation
    };
    expect(buildActionOptions(busyContext).some((option) => option.kind === "socialize"))
      .toBe(false);

    const other = lowSocial.population[1];
    const reciprocal: ScoredAction = {
      option: {
        kind: "socialize",
        target: {
          position: { ...lowSocial.actor.position },
          inhabitantId: lowSocial.actor.id,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 8,
        effort: 0.2
      },
      score: 75,
      reason: "This resident has already agreed to meet the actor."
    };
    const committed = beginAction(
      other,
      reciprocal,
      lowSocial.map,
      lowSocial.tick,
      lowSocial.ticksPerDay
    )!;
    const reciprocalPopulation = lowSocial.population.map((person) =>
      person.id === other.id ? committed : person
    );
    const reciprocalContext: DecisionContext = {
      ...lowSocial,
      population: reciprocalPopulation
    };
    expect(buildActionOptions(reciprocalContext).some((option) =>
      option.kind === "socialize" && option.target?.inhabitantId === other.id
    )).toBe(true);
  });

  it("does not offer social actions to residents separated by an unreachable terrain barrier", () => {
    const base = makeContext(9118);
    const actor = {
      ...base.actor,
      needs: { ...base.actor.needs, community: 10, belonging: 10 },
      relationships: [],
      memories: []
    };
    const wallX = Math.max(actor.position.x, base.storage.position.x) + 1;
    const targetCell = base.map.cells.find((cell) =>
      cell.x > wallX &&
      cell.walkable &&
      Math.abs(cell.x - actor.position.x) +
        Math.abs(cell.y - actor.position.y) <= 8 &&
      (cell.x !== base.storage.position.x || cell.y !== base.storage.position.y)
    );
    expect(targetCell).toBeDefined();

    const map = {
      ...base.map,
      cells: base.map.cells.map((cell) =>
        cell.x === wallX
          ? { ...cell, terrain: "rock" as const, walkable: false, buildable: false }
          : cell
      )
    };
    const target = {
      ...base.population.find((person) => person.id !== actor.id)!,
      position: { x: targetCell!.x, y: targetCell!.y },
      needs: {
        ...base.population.find((person) => person.id !== actor.id)!.needs,
        energy: 80
      },
      schedule: {
        ...base.population.find((person) => person.id !== actor.id)!.schedule,
        restStartTick: 100,
        restDurationTicks: 20
      },
      relationships: [],
      memories: []
    };
    const context: DecisionContext = {
      ...base,
      map,
      resourceNodes: [],
      actor,
      population: [actor, target]
    };

    expect(findPath(map, actor.position, target.position)).toBeNull();
    expect(buildActionOptions(context).some((option) =>
      option.kind === "socialize" && option.target?.inhabitantId === target.id
    )).toBe(false);
  });

  it("offers build only when a planned project's complete material bill is available", () => {
    const world = createInitialWorld(9121);
    const actor = world.inhabitants[0];
    const occupied = new Set([
      ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
      ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
      ...world.buildings.map((building) => `${building.position.x},${building.position.y}`)
    ]);
    const site = world.map!.cells.find((cell) =>
      cell.buildable &&
      !occupied.has(`${cell.x},${cell.y}`) &&
      world.buildings.every((building) =>
        Math.max(
          Math.abs(cell.x - building.position.x),
          Math.abs(cell.y - building.position.y)
        ) >= 2
      ) &&
      getConstructionWorkPositions(world.map!, { position: { x: cell.x, y: cell.y } })
        .some((position) => {
          const distance = Math.abs(actor.position.x - position.x) +
            Math.abs(actor.position.y - position.y);
          return distance <= 13 &&
            findPath(world.map!, actor.position, position) !== null &&
            !world.inhabitants.some((person) =>
              person.position.x === position.x && person.position.y === position.y
            ) &&
            !world.resourceNodes.some((node) =>
              node.position.x === position.x && node.position.y === position.y
            );
        })
    );
    expect(site).toBeDefined();

    const projectId = world.createId("building");
    const planned = {
      schemaVersion: 1 as const,
      id: projectId,
      type: "shelter" as const,
      position: { x: site!.x, y: site!.y },
      status: "planned" as const,
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: { food: 0, wood: 4, stone: 2, water: 0 },
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    };
    world.setBuildings([...world.buildings, planned]);
    const readyActor = {
      ...actor,
      needs: { ...actor.needs, hunger: 100, energy: 90, community: 100, belonging: 100 },
      traits: { ...actor.traits, curiosity: 0, diligence: 1 }
    };
    const population = world.inhabitants.map((person) =>
      person.id === actor.id ? readyActor : person
    );
    const context: DecisionContext = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      actor: readyActor,
      population,
      resourceNodes: world.resourceNodes,
      storage: {
        ...world.storage!,
        inventory: { food: 0, wood: 4, stone: 2, water: 0 }
      },
      buildings: world.buildings
    };

    const shortageContext: DecisionContext = {
      ...context,
      storage: {
        ...context.storage,
        inventory: { ...context.storage.inventory, stone: 1 }
      }
    };
    expect(buildActionOptions(shortageContext).some((option) =>
      option.kind === "build" && option.target?.buildingId === projectId
    )).toBe(false);
    expect(buildActionOptions(context).some((option) =>
      option.kind === "build" && option.target?.buildingId === projectId
    )).toBe(true);
  });

  it("offers help to a reachable active project without duplicating its builder", () => {
    const world = createInitialWorld(9120);
    const helper = world.inhabitants[0];
    const builder = world.inhabitants[1];
    const occupied = new Set([
      ...world.inhabitants.map((person) => `${person.position.x},${person.position.y}`),
      ...world.resourceNodes.map((node) => `${node.position.x},${node.position.y}`),
      ...world.buildings.map((building) => `${building.position.x},${building.position.y}`)
    ]);
    const site = world.map!.cells.find((cell) =>
      cell.buildable &&
      !occupied.has(`${cell.x},${cell.y}`) &&
      world.buildings.every((building) =>
        Math.max(
          Math.abs(cell.x - building.position.x),
          Math.abs(cell.y - building.position.y)
        ) >= 2
      ) &&
      Math.abs(cell.x - helper.position.x) + Math.abs(cell.y - helper.position.y) <= 12 &&
      findPath(world.map!, helper.position, { x: cell.x, y: cell.y }) !== null &&
      findPath(world.map!, builder.position, { x: cell.x, y: cell.y }) !== null &&
      getConstructionWorkPositions(world.map!, { position: { x: cell.x, y: cell.y } })
        .filter((position) =>
          !world.inhabitants.some((person) =>
            person.position.x === position.x && person.position.y === position.y
          ) &&
          !world.resourceNodes.some((node) =>
            node.position.x === position.x && node.position.y === position.y
          )
        ).length >= 2
    );
    expect(site).toBeDefined();

    const projectId = world.createId("building");
    const required = { food: 0, wood: 4, stone: 2, water: 0 };
    const planned = {
      schemaVersion: 1 as const,
      id: projectId,
      type: "shelter" as const,
      position: { x: site!.x, y: site!.y },
      status: "planned" as const,
      constructionProgress: 0,
      workRequired: 20,
      workCompleted: 0,
      requiredMaterials: required,
      reservedMaterials: { food: 0, wood: 0, stone: 0, water: 0 },
      capacity: 4,
      assignedInhabitantIds: [],
      builderIds: []
    };
    world.setBuildings([...world.buildings, planned]);
    const workPositions = getConstructionWorkPositions(world.map!, planned)
      .filter((position) =>
        !world.inhabitants.some((person) =>
          person.position.x === position.x && person.position.y === position.y
        ) &&
        !world.resourceNodes.some((node) =>
          node.position.x === position.x && node.position.y === position.y
        )
      )
      .sort((a, b) =>
        Math.abs(a.x - helper.position.x) + Math.abs(a.y - helper.position.y) -
        (Math.abs(b.x - helper.position.x) + Math.abs(b.y - helper.position.y)) ||
        a.y - b.y || a.x - b.x
      );
    expect(workPositions.length).toBeGreaterThanOrEqual(2);
    const builderWorkPosition = workPositions[0];
    const helperWorkPosition = workPositions[1];
    const build: ScoredAction = {
      option: {
        kind: "build",
        target: {
          position: builderWorkPosition,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: projectId
        },
        durationTicks: 30,
        effort: 0.5
      },
      score: 90,
      reason: "The resident is assigned to begin this shelter project."
    };
    const activeBuilder = beginAction(
      builder,
      build,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const population = world.inhabitants.map((person) =>
      person.id === builder.id ? activeBuilder : person
    );
    const project = {
      ...planned,
      status: "under-construction" as const,
      reservedMaterials: required,
      builderIds: [builder.id]
    };
    const buildings = world.buildings.map((building) =>
      building.id === projectId ? project : building
    );
    world.replaceSimulationState(population, world.resourceNodes, world.storage, buildings);

    const helperReady = {
      ...world.inhabitants.find((person) => person.id === helper.id)!,
      needs: {
        ...world.inhabitants.find((person) => person.id === helper.id)!.needs,
        energy: 80
      }
    };
    const context: DecisionContext = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      actor: helperReady,
      population: world.inhabitants.map((person) =>
        person.id === helper.id ? helperReady : person
      ),
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings
    };
    const help = buildActionOptions(context).find((option) =>
      option.kind === "help" && option.target?.buildingId === projectId
    );
    expect(help).toBeDefined();
    expect(help!.target?.position).toEqual(helperWorkPosition);
    expect(help!.target?.position).not.toEqual(builderWorkPosition);

    const justHelped = {
      ...helperReady,
      memories: [
        ...helperReady.memories,
        {
          id: "memory-999998",
          tick: context.tick,
          kind: "help-given" as const,
          summary: "Helped with the shelter construction project.",
          relatedInhabitantId: null,
          location: { ...planned.position }
        }
      ]
    };
    const cooldownContext: DecisionContext = {
      ...context,
      actor: justHelped,
      population: context.population.map((person) =>
        person.id === helper.id ? justHelped : person
      )
    };
    expect(buildActionOptions(cooldownContext).some((option) =>
      option.kind === "help" && option.target?.buildingId === projectId
    )).toBe(false);

    const tired = {
      ...context,
      actor: { ...context.actor, needs: { ...context.actor.needs, energy: 35 } },
      population: context.population.map((person) =>
        person.id === helper.id
          ? { ...person, needs: { ...person.needs, energy: 35 } }
          : person
      )
    };
    expect(buildActionOptions(tired).some((option) => option.kind === "help")).toBe(false);
  });

  it("offers exploration only for curious inhabitants and free walkable places", () => {
    const base = makeContext();
    const curious = withActor(base, {
      traits: { ...base.actor.traits, curiosity: 1 }
    });
    const uncurious = withActor(base, {
      traits: { ...base.actor.traits, curiosity: 0.1 }
    });
    const explore = buildActionOptions(curious).filter((option) => option.kind === "explore");
    expect(explore.length).toBeGreaterThan(0);
    expect(buildActionOptions(uncurious).some((option) => option.kind === "explore")).toBe(false);
    for (const option of explore) {
      expect(option.target?.position).not.toBeNull();
      expect(isWalkable(curious.map, option.target!.position!)).toBe(true);
      expect(option.target?.inhabitantId).toBeNull();
    }
  });

  it("does not target the actor's current cell or cells occupied by another inhabitant", () => {
    const context = withActor(makeContext(), {
      traits: { ...makeContext().actor.traits, curiosity: 1 }
    });
    const explore = buildActionOptions(context).filter((option) => option.kind === "explore");
    const occupied = new Set(context.population.map((person) =>
      `${person.position.x},${person.position.y}`
    ));
    for (const option of explore) {
      const position = option.target!.position!;
      expect(occupied.has(`${position.x},${position.y}`)).toBe(false);
      expect(position).not.toEqual(context.actor.position);
    }
  });

  it("is deterministic, stable-ordered, and does not consume simulation randomness", () => {
    const world = createInitialWorld(7821);
    const population = world.inhabitants;
    const context: DecisionContext = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map: world.map!,
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings,
      actor: { ...population[0], traits: { ...population[0].traits, curiosity: 1 } },
      population: population.map((person, index) =>
        index === 0 ? { ...person, traits: { ...person.traits, curiosity: 1 } } : person
      )
    };
    const before = world.random.getState();
    const first = buildActionOptions(context);
    const second = buildActionOptions(context);
    expect(first).toEqual(second);
    expect(world.random.getState()).toBe(before);
    expect(first.map((option) => option.kind)).toEqual(
      [...first].map((option) => option.kind)
    );
  });

  it("offers a routed eat action from shared storage when personal food is empty", () => {
    const base = makeContext(9110);
    const hungry = withActor(base, {
      inventory: { ...base.actor.inventory, food: 0 },
      needs: { ...base.actor.needs, hunger: 0 }
    });
    const withSharedFood: DecisionContext = {
      ...hungry,
      storage: {
        ...hungry.storage,
        inventory: { ...hungry.storage.inventory, food: 2 }
      }
    };
    const eat = buildActionOptions(withSharedFood).find((option) => option.kind === "eat");
    expect(eat).toBeDefined();
    expect(eat!.target?.buildingId).toBe(withSharedFood.storage.id);
    expect(eat!.target?.position).toEqual(withSharedFood.storage.position);
    expect(eat!.durationTicks).toBeGreaterThan(0);
  });

  it("does not reserve more communal meals than the shared store contains", () => {
    const base = makeContext(9114);
    const hungry = withActor(base, {
      inventory: { ...base.actor.inventory, food: 0 },
      needs: { ...base.actor.needs, hunger: 0 }
    });
    const withOneMeal: DecisionContext = {
      ...hungry,
      storage: {
        ...hungry.storage,
        inventory: { ...hungry.storage.inventory, food: 1 }
      }
    };
    const other = withOneMeal.population[1];
    const meal: ScoredAction = {
      option: {
        kind: "eat",
        target: {
          position: { ...withOneMeal.storage.position },
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: withOneMeal.storage.id
        },
        durationTicks: 8,
        effort: 0.1
      },
      score: 80,
      reason: "This inhabitant reserved the last meal from the shared store."
    };
    const activeOther = beginAction(
      other,
      meal,
      withOneMeal.map,
      withOneMeal.tick,
      withOneMeal.ticksPerDay
    );
    expect(activeOther).not.toBeNull();
    const population = withOneMeal.population.map((person) =>
      person.id === activeOther!.id ? activeOther! : person
    );
    const actor = population.find((person) => person.id === withOneMeal.actor.id)!;
    const context: DecisionContext = { ...withOneMeal, actor, population };
    expect(buildActionOptions(context).some((option) => option.kind === "eat")).toBe(false);
  });

  it("offers a gathering action only for a valid available resource node", () => {
    const base = makeContext(9111);
    const nodes = [...base.resourceNodes].sort((a, b) => {
      const da = Math.abs(a.position.x - base.actor.position.x) + Math.abs(a.position.y - base.actor.position.y);
      const db = Math.abs(b.position.x - base.actor.position.x) + Math.abs(b.position.y - base.actor.position.y);
      return da - db;
    });
    const nearby = nodes.find((node) =>
      node.amount > 0 &&
      Math.abs(node.position.x - base.actor.position.x) +
        Math.abs(node.position.y - base.actor.position.y) <= 12
    );
    expect(nearby).toBeDefined();
    const options = buildActionOptions(base);
    const actionKind = ({
      food: "gather-food",
      wood: "gather-wood",
      stone: "gather-stone",
      water: "fetch-water"
    } as const)[nearby!.kind];
    const action = options.find((option) =>
      option.kind === actionKind && option.target?.resourceNodeId === nearby!.id
    );
    expect(action).toBeDefined();
    expect(action!.target!.position).toEqual(nearby!.position);
  });

  it("offers gathering during a stock shortage and stops when the shared target stock is reached", () => {
    let base: DecisionContext | undefined;
    let woodNode: DecisionContext["resourceNodes"][number] | undefined;

    for (let seed = 1; seed <= 120 && base === undefined; seed += 1) {
      const candidateContext = makeContext(seed);
      const actorPosition = candidateContext.actor.position;
      const occupied = new Set(candidateContext.population.map((person) =>
        `${person.position.x},${person.position.y}`
      ));
      const candidateNode = candidateContext.resourceNodes
        .filter((node) =>
          node.kind === "wood" &&
          node.amount > 0 &&
          Math.abs(node.position.x - actorPosition.x) +
            Math.abs(node.position.y - actorPosition.y) <= 12 &&
          !occupied.has(`${node.position.x},${node.position.y}`) &&
          findPath(candidateContext.map, actorPosition, node.position) !== null
        )
        .sort((a, b) => {
          const da = Math.abs(a.position.x - actorPosition.x) + Math.abs(a.position.y - actorPosition.y);
          const db = Math.abs(b.position.x - actorPosition.x) + Math.abs(b.position.y - actorPosition.y);
          return da - db || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
        })[0];
      if (candidateNode) {
        base = candidateContext;
        woodNode = candidateNode;
      }
    }

    expect(base).toBeDefined();
    expect(woodNode).toBeDefined();

    const shortage: DecisionContext = {
      ...base!,
      storage: {
        ...base!.storage,
        inventory: { ...base!.storage.inventory, food: 8, wood: 0, stone: 8, water: 10 }
      }
    };
    const stocked: DecisionContext = {
      ...base!,
      storage: {
        ...base!.storage,
        inventory: { ...base!.storage.inventory, food: 8, wood: 12, stone: 8, water: 10 }
      }
    };
    expect(buildActionOptions(shortage).some((option) =>
      option.kind === "gather-wood" && option.target?.resourceNodeId === woodNode!.id
    )).toBe(true);
    expect(buildActionOptions(stocked).some((option) =>
      option.kind === "gather-wood" && option.target?.resourceNodeId === woodNode!.id
    )).toBe(false);
  });

  it("offers deposit only when the inhabitant carries resources and storage has room", () => {
    const base = makeContext(9112);
    const carrying = withActor(base, {
      inventory: { ...base.actor.inventory, food: 1, wood: 2 }
    });
    const deposit = buildActionOptions(carrying).find((option) => option.kind === "deposit");
    expect(deposit).toBeDefined();
    expect(deposit!.target?.buildingId).toBe(carrying.storage.id);
    expect(deposit!.target?.position).toEqual(carrying.storage.position);

    const empty = withActor(base, {
      inventory: { ...base.actor.inventory, food: 0, wood: 0, stone: 0, water: 0 }
    });
    expect(buildActionOptions(empty).some((option) => option.kind === "deposit")).toBe(false);

    const fullStorage: DecisionContext = {
      ...carrying,
      storage: {
        ...carrying.storage,
        inventory: { food: 30, wood: 30, stone: 30, water: 30 },
        capacity: 120
      }
    };
    expect(buildActionOptions(fullStorage).some((option) => option.kind === "deposit")).toBe(false);
  });

  it("does not offer resource collection when personal carry capacity is full", () => {
    const base = makeContext(9113);
    const full = withActor(base, {
      inventory: { food: 2, wood: 2, stone: 1, water: 1 }
    });
    const options = buildActionOptions(full);
    expect(options.some((option) =>
      option.kind === "gather-food" || option.kind === "gather-wood" ||
      option.kind === "gather-stone" || option.kind === "fetch-water"
    )).toBe(false);
    expect(options.some((option) => option.kind === "deposit")).toBe(true);
  });

  it("rejects a decision context whose actor does not match the population snapshot", () => {
    const context = makeContext();
    const wrongActor = {
      ...context.actor,
      name: "Different state for same actor"
    };
    expect(() => buildActionOptions({ ...context, actor: wrongActor })).toThrow(/match the population/);
  });
});
