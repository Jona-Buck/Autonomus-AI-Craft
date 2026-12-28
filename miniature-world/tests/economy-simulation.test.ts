import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { findPath } from "../src/world/pathfinding";
import { beginAction } from "../src/world/behavior/execution";
import type { ScoredAction } from "../src/world/behavior/types";
import type { Inhabitant } from "../src/world/model";

function configurePopulation(
  world: ReturnType<typeof createInitialWorld>,
  actorId: string,
  updateActor: (actor: Inhabitant) => Inhabitant
): void {
  const population = world.inhabitants.map((person) => ({
    ...person,
    needs: {
      ...person.needs,
      hunger: 100,
      energy: 100,
      community: 100,
      belonging: 100
    },
    traits: { ...person.traits, curiosity: 0 },
    inventory: { food: 0, wood: 0, stone: 0, water: 0 }
  }));
  const index = population.findIndex((person) => person.id === actorId);
  population[index] = updateActor(population[index]);
  world.replaceInhabitants(population);
}

function runUntilActionCompletes(
  world: ReturnType<typeof createInitialWorld>,
  actorId: string,
  kind: string
): number {
  let totalChanged = 0;
  for (let count = 0; count < 80; count += 1) {
    const result = advanceWorldTick(world);
    const completed = result.completed.find((entry) =>
      entry.inhabitantId === actorId && entry.kind === kind
    );
    totalChanged += kind === "gather-food"
      ? result.harvestedUnits
      : result.depositedUnits;
    if (completed) return totalChanged;
  }
  throw new Error(`Action ${kind} did not complete within 80 ticks`);
}

describe("resource economy in the autonomous simulation", () => {
  it("collects one available food unit exactly once and then consumes from the personal inventory", () => {
    let selected:
      | { world: ReturnType<typeof createInitialWorld>; nodeId: string }
      | undefined;

    for (let seed = 1; seed <= 30 && selected === undefined; seed += 1) {
      const world = createInitialWorld(seed);
      const actor = world.inhabitants[0];
      const occupied = new Set(world.inhabitants.slice(1).map((person) =>
        `${person.position.x},${person.position.y}`
      ));
      const foodNode = world.resourceNodes
        .filter((node) => node.kind === "food")
        .map((node) => ({
          node,
          distance: Math.abs(node.position.x - actor.position.x) +
            Math.abs(node.position.y - actor.position.y)
        }))
        .filter(({ node, distance }) =>
          distance <= 12 &&
          !occupied.has(`${node.position.x},${node.position.y}`) &&
          findPath(world.map!, actor.position, node.position) !== null
        )
        .sort((a, b) => a.distance - b.distance)[0]?.node;
      if (foodNode) selected = { world, nodeId: foodNode.id };
    }

    expect(selected).toBeDefined();
    const world = selected!.world;
    const actorId = world.inhabitants[0].id;
    const nodeId = selected!.nodeId;
    const nodes = world.resourceNodes.map((node) =>
      node.id === nodeId
        ? { ...node, amount: 1 }
        : { ...node, amount: 0 }
    );
    const storage = {
      ...world.storage!,
      inventory: { food: 0, wood: 12, stone: 8, water: 10 }
    };
    world.replaceEconomyState(nodes, storage);
    configurePopulation(world, actorId, (actor) => ({
      ...actor,
      needs: { ...actor.needs, hunger: 0, energy: 100, community: 100, belonging: 100 }
    }));

    const firstTick = advanceWorldTick(world);
    expect(firstTick.started.find((entry) => entry.inhabitantId === actorId)?.kind)
      .toBe("gather-food");

    const harvested = runUntilActionCompletes(world, actorId, "gather-food");
    expect(harvested).toBe(1);
    expect(world.resourceNodes.find((node) => node.id === nodeId)?.amount).toBe(0);
    const fedActor = world.inhabitants.find((person) => person.id === actorId)!;
    expect(fedActor.inventory.food).toBe(1);
    expect(fedActor.activeAction?.kind).toBe("eat");

    let eaten:
      | ReturnType<typeof advanceWorldTick>
      | undefined;
    for (let count = 0; count < 10 && eaten === undefined; count += 1) {
      const result = advanceWorldTick(world);
      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "eat"
      )) eaten = result;
    }
    expect(eaten?.economyEvents).toContainEqual(expect.objectContaining({
      kind: "consumed",
      resourceKind: "food",
      source: "personal-inventory",
      amount: 1,
      inhabitantId: actorId
    }));
    const afterMeal = world.inhabitants.find((person) => person.id === actorId)!;
    expect(afterMeal.inventory.food).toBe(0);
    expect(afterMeal.needs.hunger).toBeGreaterThan(fedActor.needs.hunger);
    expect(afterMeal.memories.some((memory) =>
      memory.kind === "resource-consumed" && memory.summary.includes("carried food")
    )).toBe(true);
  });

  it("never duplicates the last resource when two active gatherers finish together", () => {
    let fixture:
      | { world: ReturnType<typeof createInitialWorld>; nodeId: string; actorIds: [string, string] }
      | undefined;

    for (let seed = 120; seed < 180 && fixture === undefined; seed += 1) {
      const world = createInitialWorld(seed);
      const occupied = new Set(world.inhabitants.map((person) =>
        `${person.position.x},${person.position.y}`
      ));
      const candidate = world.resourceNodes
        .filter((node) => node.kind === "food" && node.amount > 0 &&
          !occupied.has(`${node.position.x},${node.position.y}`))
        .find((node) => {
          const reachable = world.inhabitants.filter((person) => {
            const distance = Math.abs(person.position.x - node.position.x) +
              Math.abs(person.position.y - node.position.y);
            const path = findPath(world.map!, person.position, node.position);
            return distance <= 12 && path !== null && path.positions.length <= 80;
          });
          return reachable.length >= 2;
        });
      if (!candidate) continue;
      const reachable = world.inhabitants
        .filter((person) => {
          const distance = Math.abs(person.position.x - candidate.position.x) +
            Math.abs(person.position.y - candidate.position.y);
          const path = findPath(world.map!, person.position, candidate.position);
          return distance <= 12 && path !== null && path.positions.length <= 80;
        })
        .slice(0, 2);
      fixture = {
        world,
        nodeId: candidate.id,
        actorIds: [reachable[0].id, reachable[1].id]
      };
    }

    expect(fixture).toBeDefined();
    const world = fixture!.world;
    const nodeId = fixture!.nodeId;
    const actorIds = fixture!.actorIds;
    world.replaceEconomyState(
      world.resourceNodes.map((node) =>
        node.id === nodeId ? { ...node, amount: 1 } : { ...node, amount: 0 }
      ),
      {
        ...world.storage!,
        inventory: { food: 0, wood: 12, stone: 8, water: 10 }
      }
    );

    let population = world.inhabitants.map((person) => ({
      ...person,
      needs: { ...person.needs, hunger: 100, energy: 100, community: 100, belonging: 100 },
      traits: { ...person.traits, curiosity: 0 },
      inventory: { food: 0, wood: 0, stone: 0, water: 0 }
    }));
    for (const actorId of actorIds) {
      const index = population.findIndex((person) => person.id === actorId);
      const actor = population[index];
      const node = world.resourceNodes.find((entry) => entry.id === nodeId)!;
      const action: ScoredAction = {
        option: {
          kind: "gather-food",
          target: {
            position: node.position,
            inhabitantId: null,
            resourceNodeId: node.id,
            buildingId: null
          },
          durationTicks: 80,
          effort: 0.1
        },
        score: 60,
        reason: "A food source is available and the inhabitant has capacity to carry it."
      };
      population[index] = beginAction(
        actor,
        action,
        world.map!,
        world.clock.currentTick,
        world.clock.ticksPerDay
      )!;
    }
    world.replaceInhabitants(population);

    let harvested = 0;
    for (let tick = 0; tick < 80; tick += 1) {
      harvested += advanceWorldTick(world).harvestedUnits;
    }

    const remainingPersonalFood = world.inhabitants
      .filter((person) => actorIds.includes(person.id))
      .reduce((sum, person) => sum + person.inventory.food, 0);
    expect(harvested).toBe(1);
    expect(world.resourceNodes.find((node) => node.id === nodeId)?.amount).toBe(0);
    expect(remainingPersonalFood).toBe(1);
  });

  it("moves personal inventory into shared storage through a completed deposit action", () => {
    const world = createInitialWorld(9271);
    const actorId = world.inhabitants[0].id;
    const storage = {
      ...world.storage!,
      inventory: { food: 8, wood: 12, stone: 8, water: 10 }
    };
    world.replaceEconomyState(world.resourceNodes, storage);
    configurePopulation(world, actorId, (actor) => ({
      ...actor,
      inventory: { food: 1, wood: 0, stone: 0, water: 0 }
    }));

    const firstTick = advanceWorldTick(world);
    expect(firstTick.started.find((entry) => entry.inhabitantId === actorId)?.kind)
      .toBe("deposit");

    const deposited = runUntilActionCompletes(world, actorId, "deposit");
    expect(deposited).toBe(1);
    expect(world.storage!.inventory.food).toBe(9);
    expect(world.inhabitants.find((person) => person.id === actorId)?.inventory.food).toBe(0);
  });

  it("routes a hungry inhabitant to shared storage when personal food is empty", () => {
    const world = createInitialWorld(9273);
    const actorId = world.inhabitants[0].id;
    world.replaceEconomyState(world.resourceNodes, {
      ...world.storage!,
      inventory: { food: 5, wood: 12, stone: 8, water: 10 }
    });
    configurePopulation(world, actorId, (actor) => ({
      ...actor,
      needs: { ...actor.needs, hunger: 0, energy: 100, community: 100, belonging: 100 },
      inventory: { food: 0, wood: 0, stone: 0, water: 0 }
    }));

    const firstTick = advanceWorldTick(world);
    const started = firstTick.started.find((entry) => entry.inhabitantId === actorId);
    expect(started?.kind).toBe("eat");
    const active = world.inhabitants.find((person) => person.id === actorId)!.activeAction!;
    expect(active.target?.buildingId).toBe(world.storage!.id);
    expect(active.target?.position).toEqual(world.storage!.position);

    let completion:
      | ReturnType<typeof advanceWorldTick>
      | undefined;
    for (let count = 0; count < 80 && completion === undefined; count += 1) {
      const result = advanceWorldTick(world);
      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "eat"
      )) completion = result;
    }

    expect(completion).toBeDefined();
    expect(world.storage!.inventory.food).toBe(4);
    const actor = world.inhabitants.find((person) => person.id === actorId)!;
    expect(actor.inventory.food).toBe(0);
    expect(actor.needs.hunger).toBeGreaterThan(0);
    expect(actor.memories.some((memory) =>
      memory.kind === "resource-consumed" && memory.summary.includes("shared storage")
    )).toBe(true);
    expect(completion!.economyEvents).toContainEqual(expect.objectContaining({
      kind: "consumed",
      resourceKind: "food",
      source: "shared-storage",
      amount: 1,
      inhabitantId: actorId
    }));
  });

  it("does not duplicate the last shared meal when two active eaters complete together", () => {
    const world = createInitialWorld(9278);
    const storage = {
      ...world.storage!,
      inventory: { food: 1, wood: 12, stone: 8, water: 10 }
    };
    world.replaceEconomyState(
      world.resourceNodes.map((node) => ({ ...node, amount: 0 })),
      storage
    );

    const actorIds = [world.inhabitants[0].id, world.inhabitants[1].id] as const;
    let population: Inhabitant[] = world.inhabitants.map((person) => ({
      ...person,
      position: actorIds.includes(person.id) ? { ...storage.position } : person.position,
      needs: {
        ...person.needs,
        hunger: 0,
        energy: 100,
        community: 100,
        belonging: 100
      },
      traits: { ...person.traits, curiosity: 0 },
      inventory: { food: 0, wood: 0, stone: 0, water: 0 },
      activity: "idle" as const,
      goal: null,
      targetPosition: null,
      activeAction: null
    }));

    for (const actorId of actorIds) {
      const index = population.findIndex((person) => person.id === actorId);
      const actor = population[index];
      const meal: ScoredAction = {
        option: {
          kind: "eat",
          target: {
            position: { ...storage.position },
            inhabitantId: null,
            resourceNodeId: null,
            buildingId: storage.id
          },
          durationTicks: 3,
          effort: 0.05
        },
        score: 90,
        reason: "Both inhabitants began a valid route to the last shared meal."
      };
      population[index] = beginAction(
        actor,
        meal,
        world.map!,
        world.clock.currentTick,
        world.clock.ticksPerDay
      )!;
    }
    world.replaceInhabitants(population);

    let completed:
      | ReturnType<typeof advanceWorldTick>
      | undefined;
    for (let count = 0; count < 5 && completed === undefined; count += 1) {
      const result = advanceWorldTick(world);
      const finished = result.completed.filter((entry) =>
        actorIds.includes(entry.inhabitantId as typeof actorIds[number]) &&
        entry.kind === "eat"
      );
      if (finished.length === 2) completed = result;
    }

    expect(completed).toBeDefined();
    expect(completed!.economyEvents.filter((event) => event.kind === "consumed")).toHaveLength(1);
    expect(world.storage!.inventory.food).toBe(0);
    const eaters = world.inhabitants.filter((person) => actorIds.includes(person.id as typeof actorIds[number]));
    const recovered = eaters.filter((person) => person.needs.hunger > 0);
    expect(recovered).toHaveLength(1);
    const consumedMemoryCount = eaters.reduce((count, person) =>
      count + person.memories.filter((memory) => memory.kind === "resource-consumed").length
    , 0);
    expect(consumedMemoryCount).toBe(1);
  });

  it("emits gathered and deposited events with exact resource amounts", () => {
    const world = createInitialWorld(9274);
    const actorId = world.inhabitants[0].id;
    const targetNode = world.resourceNodes.find((node) =>
      node.kind === "wood" && node.amount > 0 &&
      Math.abs(node.position.x - world.inhabitants[0].position.x) +
        Math.abs(node.position.y - world.inhabitants[0].position.y) <= 12 &&
      !world.inhabitants.some((person) =>
        person.position.x === node.position.x && person.position.y === node.position.y
      ) &&
      findPath(world.map!, world.inhabitants[0].position, node.position) !== null
    );
    expect(targetNode).toBeDefined();
    world.replaceEconomyState(
      world.resourceNodes.map((node) =>
        node.id === targetNode!.id ? { ...node, amount: 1 } : { ...node, amount: 0 }
      ),
      {
        ...world.storage!,
        inventory: { food: 8, wood: 0, stone: 8, water: 10 }
      }
    );
    configurePopulation(world, actorId, (actor) => ({
      ...actor,
      needs: { ...actor.needs, hunger: 100, energy: 100, community: 100, belonging: 100 }
    }));

    const first = advanceWorldTick(world);
    expect(first.started.find((entry) => entry.inhabitantId === actorId)?.kind)
      .toBe("gather-wood");

    let gathered:
      | ReturnType<typeof advanceWorldTick>
      | undefined;
    for (let count = 0; count < 80 && gathered === undefined; count += 1) {
      const result = advanceWorldTick(world);
      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "gather-wood"
      )) gathered = result;
    }
    expect(gathered?.economyEvents).toContainEqual(expect.objectContaining({
      kind: "gathered",
      resourceKind: "wood",
      amount: 1,
      inhabitantId: actorId
    }));

    const carriedActor = world.inhabitants.find((person) => person.id === actorId)!;
    expect(carriedActor.inventory.wood).toBe(1);

    expect(carriedActor.activeAction?.kind).toBe("deposit");

    let deposited:
      | ReturnType<typeof advanceWorldTick>
      | undefined;
    for (let count = 0; count < 80 && deposited === undefined; count += 1) {
      const result = advanceWorldTick(world);
      if (result.completed.some((entry) =>
        entry.inhabitantId === actorId && entry.kind === "deposit"
      )) deposited = result;
    }
    expect(deposited?.economyEvents).toContainEqual(expect.objectContaining({
      kind: "deposited",
      resourceKind: "wood",
      amount: 1,
      inhabitantId: actorId
    }));
  });

  it("emits one low-stock warning per resource at a world-day boundary", () => {
    const world = createInitialWorld(9275);
    world.step(world.clock.ticksPerDay - 1);
    const result = advanceWorldTick(world);
    const warnings = result.economyEvents.filter((event) => event.kind === "low-stock");
    expect(warnings.map((event) => event.resourceKind).sort())
      .toEqual(["food", "stone", "water", "wood"]);
    for (const warning of warnings) {
      expect(warning.amount).toBe(0);
      expect(warning.threshold).toBeGreaterThan(0);
      expect(warning.message).toMatch(/stock is low/i);
    }
  });



  it("keeps all resource quantities and storage capacity valid across a multi-day run", () => {
    const world = createInitialWorld(9272);
    for (let tick = 0; tick < 720; tick += 1) {
      advanceWorldTick(world);
    }
    for (const node of world.resourceNodes) {
      expect(node.amount).toBeGreaterThanOrEqual(0);
      expect(node.amount).toBeLessThanOrEqual(node.capacity);
    }
    const storage = world.storage!;
    const total = storage.inventory.food + storage.inventory.wood +
      storage.inventory.stone + storage.inventory.water;
    expect(total).toBeLessThanOrEqual(storage.capacity);
    for (const person of world.inhabitants) {
      const carried = person.inventory.food + person.inventory.wood +
        person.inventory.stone + person.inventory.water;
      expect(carried).toBeLessThanOrEqual(6);
    }
  }, 20_000);
});
