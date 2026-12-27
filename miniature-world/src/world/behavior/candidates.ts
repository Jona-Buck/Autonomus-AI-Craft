import { ACTION_KINDS, type ActionOption, type DecisionContext } from "./types";
import { validateActionOption, validateDecisionContext } from "./validation";
import { isWalkable, type GridPosition } from "../model";

function manhattanDistance(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function targetKey(option: ActionOption): string {
  const target = option.target;
  return [
    target?.inhabitantId ?? "",
    target?.resourceNodeId ?? "",
    target?.buildingId ?? "",
    target?.position ? `${target.position.y.toString().padStart(3, "0")},${target.position.x.toString().padStart(3, "0")}` : ""
  ].join("|");
}

/**
 * Builds only actions whose local prerequisites are satisfied.
 * The output order is stable for the same input snapshot and contains no
 * random draws or state mutation.
 */
export function buildActionOptions(context: DecisionContext): ActionOption[] {
  validateDecisionContext(context);

  const { actor, map, population } = context;
  const options: ActionOption[] = [];
  const needsSocialContact = actor.needs.community < 85 || actor.needs.belonging < 85;

  // Need values represent satisfaction: 0 is unmet, 100 is fully satisfied.
  // Eating is offered only when food is carried and nourishment is not nearly full.
  if (actor.inventory.food > 0 && actor.needs.hunger < 85) {
    options.push({
      kind: "eat",
      target: null,
      durationTicks: 3,
      effort: 0.05
    });
  }

  // Rest is offered when energy has fallen far enough to justify the time.
  if (actor.needs.energy < 82) {
    options.push({
      kind: "rest",
      target: null,
      durationTicks: Math.max(4, Math.min(20, Math.ceil((88 - actor.needs.energy) / 4))),
      effort: 0.1
    });
  }

  // Social options are limited to nearby inhabitants and never target self.
  if (needsSocialContact) {
    const nearby = population
      .filter((person) => person.id !== actor.id)
      .map((person) => ({
        person,
        distance: manhattanDistance(actor.position, person.position)
      }))
      .filter(({ person, distance }) =>
        distance > 0 && distance <= 8 && isWalkable(map, person.position)
      )
      .sort((a, b) => {
        if (a.distance !== b.distance) return a.distance - b.distance;
        return a.person.id < b.person.id ? -1 : a.person.id > b.person.id ? 1 : 0;
      });

    for (const { person, distance } of nearby) {
      options.push({
        kind: "socialize",
        target: {
          position: { x: person.position.x, y: person.position.y },
          inhabitantId: person.id,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: 5 + distance,
        effort: distance / 8
      });
    }
  }

  // Curiosity produces a small, deterministic shortlist of unexplored cells.
  if (actor.traits.curiosity >= 0.45) {
    const visited = new Set(
      actor.memories
        .filter((memory) => memory.kind === "place-discovered" && memory.location !== null)
        .map((memory) => `${memory.location!.x},${memory.location!.y}`)
    );
    const occupied = new Set(
      population
        .filter((person) => person.id !== actor.id)
        .map((person) => `${person.position.x},${person.position.y}`)
    );

    const destinations = map.cells
      .filter((cell) => {
        if (!cell.walkable || (cell.x === actor.position.x && cell.y === actor.position.y)) {
          return false;
        }
        const key = `${cell.x},${cell.y}`;
        if (visited.has(key) || occupied.has(key)) return false;
        const distance = manhattanDistance(actor.position, cell);
        return distance >= 2 && distance <= 8;
      })
      .map((cell) => ({
        position: { x: cell.x, y: cell.y },
        distance: manhattanDistance(actor.position, cell)
      }))
      .sort((a, b) =>
        a.distance - b.distance ||
        a.position.y - b.position.y ||
        a.position.x - b.position.x
      )
      .slice(0, 4);

    for (const destination of destinations) {
      options.push({
        kind: "explore",
        target: {
          position: destination.position,
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: null
        },
        durationTicks: Math.max(4, destination.distance * 2),
        effort: destination.distance / 8
      });
    }
  }

  // Idle is a guaranteed fallback so an inhabitant always has a safe option.
  options.push({
    kind: "idle",
    target: null,
    durationTicks: 2,
    effort: 0
  });

  const kindOrder = new Map<string, number>(
    ACTION_KINDS.map((kind, index) => [kind, index])
  );
  options.sort((a, b) =>
    (kindOrder.get(a.kind)! - kindOrder.get(b.kind)!) ||
    (targetKey(a) < targetKey(b) ? -1 : targetKey(a) > targetKey(b) ? 1 : 0)
  );

  for (const option of options) validateActionOption(option);
  return options;
}
