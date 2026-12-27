import { ACTION_KINDS, type ActionOption, type DecisionContext } from "./types";
import { validateActionOption, validateDecisionContext } from "./validation";
import { isWalkable, type GridPosition } from "../model";
import { inventoryTotal } from "../economy/validation";
import { PERSONAL_CARRY_CAPACITY } from "../economy/transactions";
import { findPath } from "../pathfinding";
import { isAvailableForSocialInteraction } from "./availability";
import { getConstructionWorkPositions, MAX_BUILDERS_PER_PROJECT } from "../settlement/placement";
import { calculateSettlementDemand } from "../settlement/demand";

export const HELP_PROJECT_COOLDOWN_TICKS = 24;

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

function actionKindForResource(kind: string): ActionOption["kind"] {
  switch (kind) {
    case "food": return "gather-food";
    case "wood": return "gather-wood";
    case "stone": return "gather-stone";
    case "water": return "fetch-water";
    default: throw new TypeError("Unsupported resource kind");
  }
}

/**
 * Builds only actions whose local prerequisites are satisfied.
 * The output order is stable for the same input snapshot and contains no
 * random draws or state mutation.
 */
export function buildActionOptions(context: DecisionContext): ActionOption[] {
  validateDecisionContext(context);

  const { actor, map, population, resourceNodes, storage, buildings } = context;
  const options: ActionOption[] = [];
  const needsSocialContact = actor.needs.community < 85 || actor.needs.belonging < 85;
  const carried = inventoryTotal(actor.inventory);
  const storageUsed = inventoryTotal(storage.inventory);
  const storageFree = Math.max(0, storage.capacity - storageUsed);
  const storageReserved = population.some((person) =>
    person.id !== actor.id && person.activeAction?.kind === "deposit"
  );
  const reservedStorageFood = population.filter((person) =>
    person.id !== actor.id &&
    person.activeAction?.kind === "eat" &&
    person.activeAction.target?.buildingId === storage.id
  ).length;
  const reservedResourceNodes = new Set(
    population
      .filter((person) => person.id !== actor.id)
      .map((person) => person.activeAction?.target?.resourceNodeId)
      .filter((id): id is string => id !== undefined && id !== null)
  );
  const occupiedPositions = new Set(
    population
      .filter((person) => person.id !== actor.id)
      .map((person) => `${person.position.x},${person.position.y}`)
  );

  const reservedConstructionWorkPositions = new Set(
    population
      .filter((person) =>
        person.id !== actor.id &&
        (person.activeAction?.kind === "build" || person.activeAction?.kind === "help") &&
        person.activeAction.target?.position !== null &&
        person.activeAction.target?.position !== undefined
      )
      .map((person) => {
        const position = person.activeAction!.target!.position!;
        return `${position.x},${position.y}`;
      })
  );

  const reservedRoutePositions = new Set(reservedConstructionWorkPositions);
  for (const person of population) {
    if (person.id === actor.id) continue;
    if (person.targetPosition !== null && person.targetPosition !== undefined) {
      reservedRoutePositions.add(`${person.targetPosition.x},${person.targetPosition.y}`);
    }
    const active = person.activeAction;
    if (active !== null && active !== undefined) {
      if (active.target?.position !== null && active.target?.position !== undefined) {
        reservedRoutePositions.add(`${active.target.position.x},${active.target.position.y}`);
      }
      for (const step of active.path.slice(active.pathIndex)) {
        reservedRoutePositions.add(`${step.x},${step.y}`);
      }
    }
  }
  const activeBuildingPathObstacles = buildings
    .filter((building) => building.status !== "completed")
    .map((building) => building.position);
  const constructionPathObstacles = [
    ...activeBuildingPathObstacles,
    ...[...reservedConstructionWorkPositions].map((key) => {
      const [x, y] = key.split(",").map(Number);
      return { x, y };
    })
  ];
  const reservedRouteGridPositions = [...reservedRoutePositions].map((key) => {
    const [x, y] = key.split(",").map(Number);
    return { x, y };
  });

  if (actor.needs.hunger < 85) {
    if (actor.inventory.food > 0) {
      options.push({
        kind: "eat",
        target: null,
        durationTicks: 3,
        effort: 0.05
      });
    } else if (storage.inventory.food > reservedStorageFood) {
      const distance = manhattanDistance(actor.position, storage.position);
      options.push({
        kind: "eat",
        target: {
          position: { ...storage.position },
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: storage.id
        },
        durationTicks: Math.max(3, distance * 2 + 3),
        effort: distance / 10
      });
    }
  }

  if (actor.needs.energy < 82) {
    options.push({
      kind: "rest",
      target: null,
      durationTicks: Math.max(4, Math.min(20, Math.ceil((88 - actor.needs.energy) / 4))),
      effort: 0.1
    });
  }

  // A full or partly full personal inventory should be moved to shared storage.
  if (carried > 0 && storageFree > 0 && !storageReserved) {
    const distance = manhattanDistance(actor.position, storage.position);
    options.push({
      kind: "deposit",
      target: {
        position: { ...storage.position },
        inhabitantId: null,
        resourceNodeId: null,
        buildingId: storage.id
      },
      durationTicks: Math.max(3, distance * 2 + 3),
      effort: distance / 10
    });
  }

  // Only collect resources that have a genuine short-term use: food for
  // unsatisfied hunger or material/water below the community's stock targets.
  if (carried < PERSONAL_CARRY_CAPACITY && storageFree > 0) {
    const settlementDemand = calculateSettlementDemand(
      population,
      buildings,
      storage
    );

    const availableNodes = resourceNodes
      .filter((node) =>
        node.amount > 0 &&
        !reservedResourceNodes.has(node.id) &&
        !occupiedPositions.has(`${node.position.x},${node.position.y}`)
      )
      .map((node) => ({
        node,
        distance: manhattanDistance(actor.position, node.position)
      }))
      .filter(({ distance }) => distance <= 12)
      .sort((a, b) => {
        if (a.distance !== b.distance) return a.distance - b.distance;
        return a.node.id < b.node.id ? -1 : a.node.id > b.node.id ? 1 : 0;
      });

    const perKindCount = new Map<string, number>();
    for (const { node, distance } of availableNodes) {
      if (settlementDemand.resources[node.kind].shortage <= 0) continue;
      const count = perKindCount.get(node.kind) ?? 0;
      if (count >= 2) continue;
      perKindCount.set(node.kind, count + 1);
      options.push({
        kind: actionKindForResource(node.kind),
        target: {
          position: { ...node.position },
          inhabitantId: null,
          resourceNodeId: node.id,
          buildingId: null
        },
        durationTicks: Math.max(4, distance * 2 + 5),
        effort: 0.35 + distance / 12
      });
    }
  }

  if (needsSocialContact) {
    const nearby = population
      .filter((person) => person.id !== actor.id)
      .map((person) => ({
        person,
        distance: manhattanDistance(actor.position, person.position)
      }))
      .filter(({ person, distance }) =>
        distance > 0 &&
        distance <= 8 &&
        isWalkable(map, person.position) &&
        isAvailableForSocialInteraction(person, context.tick, context.ticksPerDay, actor.id) &&
        findPath(map, actor.position, person.position) !== null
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

  // Start a planned project only when its entire material bill is in
  // shared storage and a distinct reachable work station is available.
  if (actor.needs.energy > 35) {
    for (const project of buildings) {
      if (project.status !== "planned" || project.builderIds.length > 0) continue;
      const hasMaterials = (["food", "wood", "stone", "water"] as const)
        .every((kind) => storage.inventory[kind] >= project.requiredMaterials[kind]);
      if (!hasMaterials) continue;

      const workPosition = getConstructionWorkPositions(map, project)
        .filter((position) => {
          const key = `${position.x},${position.y}`;
          return !reservedRoutePositions.has(key) &&
            !resourceNodes.some((node) =>
              node.position.x === position.x && node.position.y === position.y
            ) &&
            !buildings.some((building) =>
              building.position.x === position.x && building.position.y === position.y
            ) &&
            !population.some((person) =>
              person.id !== actor.id &&
              person.position.x === position.x &&
              person.position.y === position.y
            );
        })
        .map((position) => ({
          position,
          distance: manhattanDistance(actor.position, position)
        }))
        .filter(({ position, distance }) =>
          distance <= 13 &&
          findPath(map, actor.position, position, reservedRouteGridPositions) !== null
        )
        .sort((a, b) =>
          a.distance - b.distance ||
          a.position.y - b.position.y ||
          a.position.x - b.position.x
        )[0];
      if (!workPosition) continue;
      options.push({
        kind: "build",
        target: {
          position: { ...workPosition.position },
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: project.id
        },
        durationTicks: Math.max(8, workPosition.distance * 2 + 12),
        effort: 0.5 + workPosition.distance / 15
      });
    }
  }

  // Join an active construction project only when it has room for another
  // builder, the actor has enough energy, and the site is reachable.
  if (actor.needs.energy > 35) {
    for (const project of buildings) {
      const helpedRecently = actor.memories.some((memory) =>
        memory.kind === "help-given" &&
        memory.location !== null &&
        memory.location.x === project.position.x &&
        memory.location.y === project.position.y &&
        context.tick >= memory.tick &&
        context.tick - memory.tick < HELP_PROJECT_COOLDOWN_TICKS
      );
      if (project.status !== "under-construction" ||
          project.builderIds.includes(actor.id) ||
          project.builderIds.length >= MAX_BUILDERS_PER_PROJECT ||
          helpedRecently) {
        continue;
      }
      const reservedWorkPositions = new Set(population
        .filter((person) =>
          (person.activeAction?.kind === "build" || person.activeAction?.kind === "help") &&
          person.activeAction.target?.buildingId === project.id &&
          person.activeAction.target.position !== null
        )
        .map((person) => {
          const position = person.activeAction!.target!.position!;
          return `${position.x},${position.y}`;
        }));
      const workPosition = getConstructionWorkPositions(map, project)
        .filter((position) => {
          const key = `${position.x},${position.y}`;
          return !reservedWorkPositions.has(key) &&
            !resourceNodes.some((node) =>
              node.position.x === position.x && node.position.y === position.y
            ) &&
            !buildings.some((building) =>
              building.position.x === position.x && building.position.y === position.y
            ) &&
            !population.some((person) =>
              person.id !== actor.id &&
              person.position.x === position.x &&
              person.position.y === position.y
            );
        })
        .map((position) => ({
          position,
          distance: manhattanDistance(actor.position, position)
        }))
        .filter(({ position, distance }) => {
          // A work station is one tile beyond the project footprint.
          // Its path may not cross another builder's reserved work station.
          if (distance > 13) return false;
          const blockedHelpPositions = [
            ...activeBuildingPathObstacles,
            ...[...reservedWorkPositions].map((key) => {
              const [x, y] = key.split(",").map(Number);
              return { x, y };
            })
          ];
          return findPath(map, actor.position, position, blockedHelpPositions) !== null;
        })
        .sort((a, b) =>
          a.distance - b.distance ||
          a.position.y - b.position.y ||
          a.position.x - b.position.x
        )[0];
      if (!workPosition) continue;
      options.push({
        kind: "help",
        target: {
          position: { ...workPosition.position },
          inhabitantId: null,
          resourceNodeId: null,
          buildingId: project.id
        },
        durationTicks: Math.max(6, workPosition.distance * 2 + 8),
        effort: 0.45 + workPosition.distance / 15
      });
    }
  }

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
    const reservedDestinations = new Set(
      population
        .filter((person) => person.id !== actor.id && person.activeAction?.target?.position !== null)
        .map((person) => {
          const position = person.activeAction?.target?.position;
          return position ? `${position.x},${position.y}` : "";
        })
    );

    const destinations = map.cells
      .filter((cell) => {
        if (!cell.walkable || (cell.x === actor.position.x && cell.y === actor.position.y)) return false;
        const key = `${cell.x},${cell.y}`;
        if (visited.has(key) || occupied.has(key) || reservedDestinations.has(key)) return false;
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

  options.push({
    kind: "idle",
    target: null,
    durationTicks: 2,
    effort: 0
  });

  const kindOrder = new Map<string, number>(ACTION_KINDS.map((kind, index) => [kind, index]));
  options.sort((a, b) =>
    (kindOrder.get(a.kind)! - kindOrder.get(b.kind)!) ||
    (targetKey(a) < targetKey(b) ? -1 : targetKey(a) > targetKey(b) ? 1 : 0)
  );

  const pathSafeOptions = constructionPathObstacles.length === 0
    ? options
    : options.filter((option) => {
        const target = option.target?.position;
        if (target === null || target === undefined) return true;
        const permittedStorageEndpoint =
          option.target?.buildingId === storage.id &&
          target.x === storage.position.x &&
          target.y === storage.position.y;
        const blocked = permittedStorageEndpoint
          ? constructionPathObstacles.filter((position) =>
              position.x !== storage.position.x || position.y !== storage.position.y
            )
          : constructionPathObstacles;
        return findPath(map, actor.position, target, blocked) !== null;
      });

  for (const option of pathSafeOptions) validateActionOption(option);
  return pathSafeOptions;
}
