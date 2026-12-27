import { describe, expect, it } from "vitest";
import { createInitialWorld } from "../src/world/factory";
import { advanceWorldTick } from "../src/world/simulation/tick";
import { findPath } from "../src/world/pathfinding";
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
    expect(world.inhabitants.find((person) => person.id === actorId)?.inventory.food).toBe(1);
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
  });
});
