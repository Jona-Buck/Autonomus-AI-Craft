import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { createInitialWorld } from "../src/world/factory";
import { findPath } from "../src/world/pathfinding";
import { isWalkable, type GridPosition, type Inhabitant } from "../src/world/model";
import { validateInhabitant } from "../src/world/inhabitants";
import { beginAction, beginBestAction, advanceActiveAction } from "../src/world/behavior/execution";
import { decideAction } from "../src/world/behavior/decide";
import type { ActionOption, DecisionContext, ScoredAction } from "../src/world/behavior/types";
import { canonicalStringify } from "../src/core/serialize";

function findNearbyReachableTarget(
  world: World,
  actor: Inhabitant,
  minDistance = 3
): GridPosition {
  const map = world.map!;
  const candidates = map.cells
    .filter((cell) => {
      const distance = Math.abs(cell.x - actor.position.x) + Math.abs(cell.y - actor.position.y);
      return isWalkable(map, { x: cell.x, y: cell.y }) &&
        distance >= minDistance && distance <= 8;
    })
    .sort((a, b) => {
      const da = Math.abs(a.x - actor.position.x) + Math.abs(a.y - actor.position.y);
      const db = Math.abs(b.x - actor.position.x) + Math.abs(b.y - actor.position.y);
      return da - db || a.y - b.y || a.x - b.x;
    });

  const candidate = candidates.find((cell) =>
    findPath(map, actor.position, { x: cell.x, y: cell.y }) !== null
  );
  if (!candidate) throw new Error("Test fixture could not find a reachable target");
  return { x: candidate.x, y: candidate.y };
}

function exploreAction(target: GridPosition, durationTicks = 8): ScoredAction {
  return {
    option: {
      kind: "explore",
      target: {
        position: target,
        inhabitantId: null,
        resourceNodeId: null,
        buildingId: null
      },
      durationTicks,
      effort: 0.5
    },
    score: 55,
    reason: "The inhabitant is curious and this reachable place has not been explored."
  };
}

function replaceOne(world: World, updated: Inhabitant): void {
  world.replaceInhabitants(world.inhabitants.map((person) =>
    person.id === updated.id ? updated : person
  ));
}

function advanceOneTick(world: World, inhabitantId: string): Inhabitant {
  world.step(1);
  const inhabitant = world.inhabitants.find((person) => person.id === inhabitantId)!;
  const result = advanceActiveAction(
    inhabitant,
    world.map!,
    world.clock.ticksPerDay,
    world.clock.currentTick
  );
  replaceOne(world, result.inhabitant);
  return result.inhabitant;
}

function decisionContext(world: World, actor: Inhabitant): DecisionContext {
  const population = world.inhabitants;
  const currentActor = population.find((person) => person.id === actor.id)!;
  return {
    tick: world.clock.currentTick,
    ticksPerDay: world.clock.ticksPerDay,
    map: world.map!,
    resourceNodes: world.resourceNodes,
    storage: world.storage!,
    buildings: world.buildings,
    actor: currentActor,
    population
  };
}

describe("persisted action execution and movement", () => {
  it("starts a routed action and records its exact path and explanation", () => {
    const world = createInitialWorld(1847);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const original = canonicalStringify(actor);
    const started = beginAction(
      actor,
      exploreAction(target),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    );

    expect(started).not.toBeNull();
    expect(started!.activeAction?.kind).toBe("explore");
    expect(started!.activeAction?.reason).toContain("curious");
    expect(started!.activeAction?.path[0]).toEqual(actor.position);
    expect(started!.activeAction?.path.at(-1)).toEqual(target);
    expect(started!.activeAction?.pathIndex).toBe(1);
    expect(started!.activity).toBe("walking");
    expect(started!.goal).toBe("explore");
    expect(started!.targetPosition).toEqual(target);
    expect(canonicalStringify(actor)).toBe(original);
    expect(() => validateInhabitant(started!, world.map!, world.clock.ticksPerDay, 0)).not.toThrow();
  });

  it("advances one deterministic route position at the correct elapsed tick", () => {
    const world = createInitialWorld(1847);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const started = beginAction(
      actor,
      exploreAction(target, 8),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    replaceOne(world, started);
    const initialPath = started.activeAction!.path;
    const steps = initialPath.length - 1;
    const duration = started.activeAction!.durationTicks;

    let current = started;
    for (let tick = 1; tick <= duration; tick += 1) {
      current = advanceOneTick(world, actor.id);
      if (tick < duration) {
        expect(current.activeAction).not.toBeNull();
        const expectedIndex = 1 + Math.floor(tick * steps / duration);
        expect(current.activeAction!.pathIndex).toBe(expectedIndex);
        expect(current.position).toEqual(initialPath[expectedIndex - 1]);
      } else {
        expect(current.activeAction).toBeNull();
        expect(current.position).toEqual(target);
        expect(current.activity).toBe("idle");
        expect(current.goal).toBeNull();
        expect(current.targetPosition).toBeNull();
      }
    }
  });

  it("starts and completes a local action without creating a movement route", () => {
    const world = createInitialWorld(2048);
    const actor = world.inhabitants[0];
    const rest: ScoredAction = {
      option: { kind: "rest", target: null, durationTicks: 3, effort: 0.1 },
      score: 70,
      reason: "Energy is low and rest is the best feasible action."
    };
    const started = beginAction(
      actor,
      rest,
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    expect(started.activeAction!.path).toEqual([]);
    expect(started.activeAction!.pathIndex).toBe(0);
    expect(started.activity).toBe("resting");
    replaceOne(world, started);

    advanceOneTick(world, actor.id);
    advanceOneTick(world, actor.id);
    const completed = advanceOneTick(world, actor.id);
    expect(completed.activeAction).toBeNull();
    expect(completed.position).toEqual(actor.position);
    expect(completed.activity).toBe("idle");
  });

  it("refuses to start a route when the destination becomes impassable", () => {
    const world = createInitialWorld(2049);
    const actor = world.inhabitants[0];
    const target = { x: actor.position.x + 1, y: actor.position.y };
    const map = world.map!;
    const cells = [...map.cells];
    const index = target.y * map.width + target.x;
    cells[index] = {
      ...cells[index],
      terrain: "water",
      walkable: false,
      buildable: false
    };
    const blockedMap = { ...map, cells };
    const started = beginAction(
      actor,
      exploreAction(target),
      blockedMap,
      world.clock.currentTick,
      world.clock.ticksPerDay
    );
    expect(started).toBeNull();
  });

  it("keeps the existing goal while an action is active instead of reselecting", () => {
    const world = createInitialWorld(3117);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const started = beginAction(
      actor,
      exploreAction(target),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    replaceOne(world, started);

    const context = decisionContext(world, started);
    const decision = decideAction(context);
    expect(decision.selected.option.kind).toBe("explore");
    expect(decision.selected.option.target?.position).toEqual(target);
    expect(decision.selected.reason).toBe(started.activeAction!.reason);
    expect(decision.alternatives).toEqual([]);
  });

  it("restores a moving inhabitant exactly and resumes the same route", () => {
    const world = createInitialWorld(4012);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const started = beginAction(
      actor,
      exploreAction(target, 10),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    replaceOne(world, started);

    advanceOneTick(world, actor.id);
    advanceOneTick(world, actor.id);
    const saved = world.snapshot();
    const restored = World.restore(saved);
    expect(canonicalStringify(restored.snapshot())).toBe(canonicalStringify(saved));

    const originalNext = advanceOneTick(world, actor.id);
    const restoredNext = advanceOneTick(restored, actor.id);
    expect(originalNext).toEqual(restoredNext);
    expect(canonicalStringify(world.snapshot())).toBe(canonicalStringify(restored.snapshot()));
  });

  it("rejects malformed or time-inconsistent saved movement progress", () => {
    const world = createInitialWorld(5013);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const started = beginAction(
      actor,
      exploreAction(target, 10),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    const badIndex: Inhabitant = {
      ...started,
      position: started.activeAction!.path[1],
      activity: "walking",
      activeAction: { ...started.activeAction!, pathIndex: 2 }
    };
    expect(() => validateInhabitant(badIndex, world.map!, world.clock.ticksPerDay, 0))
      .toThrow(/path index/);
    expect(() => validateInhabitant(started, world.map!, world.clock.ticksPerDay, 1))
      .toThrow(/logical world tick/);
  });

  it("does not allow a second action to overwrite an active one", () => {
    const world = createInitialWorld(6123);
    const actor = world.inhabitants[0];
    const target = findNearbyReachableTarget(world, actor);
    const started = beginAction(
      actor,
      exploreAction(target),
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )!;
    expect(() => beginAction(
      started,
      { option: { kind: "idle", target: null, durationTicks: 2, effort: 0 }, score: -20, reason: "Fallback." },
      world.map!,
      world.clock.currentTick,
      world.clock.ticksPerDay
    )).toThrow(/finish or cancel/);
  });
});


  it("falls back to the next best executable action when the top-scoring route is blocked", () => {
    const world = createInitialWorld(1847);
    const originalMap = world.map!;
    const barrierX = 25;
    const cells = originalMap.cells.map((cell) =>
      cell.x === barrierX
        ? { ...cell, terrain: "rock" as const, walkable: false, buildable: false }
        : cell
    );
    const forceGrass = (x: number, y: number) => {
      const index = y * originalMap.width + x;
      cells[index] = {
        ...cells[index],
        terrain: "grass",
        walkable: true,
        buildable: true,
        elevation: 0.72
      };
    };
    forceGrass(24, 24);
    forceGrass(26, 24);
    const map = { ...originalMap, cells };

    const population = world.inhabitants;
    const leftCells = cells
      .filter((cell) => cell.walkable && cell.x < barrierX &&
        !(cell.x === 24 && cell.y === 24))
      .sort((a, b) => a.y - b.y || a.x - b.x);
    const updatedPopulation = population.map((person, index) => {
      if (index === 0) {
        return {
          ...person,
          position: { x: 24, y: 24 },
          traits: { ...person.traits, curiosity: 1 },
          needs: { ...person.needs, energy: 100 }
        };
      }
      if (index === 1) {
        return { ...person, position: { x: 26, y: 24 } };
      }
      const cell = leftCells[index - 2];
      if (!cell) throw new Error("Insufficient walkable cells for test fixture");
      return { ...person, position: { x: cell.x, y: cell.y } };
    });
    world.setDomainState(map, updatedPopulation);

    // Keep the economy valid on the deliberately altered test map. A node
    // whose former cell became rock, or is now occupied, moves to the first
    // deterministic free walkable cell.
    const reservedNodePositions = new Set<string>([
      `${world.storage!.position.x},${world.storage!.position.y}`,
      ...updatedPopulation.map((person) => `${person.position.x},${person.position.y}`)
    ]);
    const adjustedNodes = world.resourceNodes.map((node) => {
      const currentKey = `${node.position.x},${node.position.y}`;
      const currentCell = map.cells[node.position.y * map.width + node.position.x];
      if (currentCell.walkable && !reservedNodePositions.has(currentKey)) {
        reservedNodePositions.add(currentKey);
        return node;
      }
      const replacement = map.cells.find((cell) => {
        const key = `${cell.x},${cell.y}`;
        return cell.walkable && !reservedNodePositions.has(key);
      });
      if (!replacement) throw new Error("No free walkable cell remains for a resource node");
      const key = `${replacement.x},${replacement.y}`;
      reservedNodePositions.add(key);
      return { ...node, position: { x: replacement.x, y: replacement.y } };
    });
    world.replaceEconomyState(adjustedNodes, world.storage!);

    const context: DecisionContext = {
      tick: world.clock.currentTick,
      ticksPerDay: world.clock.ticksPerDay,
      map,
      resourceNodes: world.resourceNodes,
      storage: world.storage!,
      buildings: world.buildings,
      actor: world.inhabitants[0],
      population: world.inhabitants
    };
    const unreachableExplore = exploreAction({ x: 26, y: 24 }, 4);
    const expensiveRest: ActionOption = {
      kind: "rest",
      target: null,
      durationTicks: 50,
      effort: 10
    };
    const result = beginBestAction(context, [unreachableExplore.option, expensiveRest]);
    expect(result.decision.selected.option.kind).toBe("explore");
    expect(result.chosen.option.kind).toBe("rest");
    expect(result.inhabitant.activeAction?.kind).toBe("rest");
    expect(result.inhabitant.activity).toBe("resting");
  });
