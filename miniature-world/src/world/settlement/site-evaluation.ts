import {
  getCellAt,
  isBuildable,
  isBuildingType,
  type Building,
  type BuildingType,
  type GridPosition,
  type Inhabitant,
  type TerrainType,
  type WorldMap
} from "../model";
import type { ResourceNodeState, SharedStorageState } from "../economy/types";
import { findReachablePathCosts } from "../pathfinding";
import { getConstructionWorkPositions } from "./placement";

export interface BuildingSiteEvaluationInput {
  readonly map: WorldMap;
  readonly buildingType: BuildingType;
  readonly demand: number;
  readonly storage: SharedStorageState;
  readonly resourceNodes: readonly ResourceNodeState[];
  readonly buildings: readonly Building[];
  readonly inhabitants: readonly Inhabitant[];
}

export interface BuildingSiteEvaluation {
  readonly position: GridPosition;
  readonly score: number;
  readonly terrainScore: number;
  readonly supplyScore: number;
  readonly communityScore: number;
  readonly resourceScore: number;
  readonly demandScore: number;
  readonly supplyPathCost: number;
  readonly averageResidentDistance: number;
  readonly nearbyRelevantResources: number;
  readonly explanation: string;
}

const RESOURCE_NEEDS: Record<BuildingType, readonly ResourceNodeState["kind"][]> = {
  shelter: ["wood", "stone"],
  storage: ["wood"],
  "gathering-hall": ["wood", "stone"],
  well: ["stone", "water"],
  firepit: ["wood", "stone"]
};

function manhattan(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function terrainPreference(type: BuildingType, terrain: TerrainType): number {
  const preferences: Record<BuildingType, Partial<Record<TerrainType, number>>> = {
    shelter: { grass: 1, forest: 0.75, sand: 0.55 },
    storage: { grass: 1, sand: 0.8, forest: 0.65 },
    "gathering-hall": { grass: 1, sand: 0.8, forest: 0.7 },
    well: { sand: 0.95, grass: 0.85, forest: 0.6 },
    firepit: { sand: 1, grass: 0.85, forest: 0.45 }
  };
  return preferences[type][terrain] ?? 0;
}

function localRoughness(map: WorldMap, position: GridPosition): number {
  const center = getCellAt(map, position);
  if (!center) return 1;
  const neighbors = [
    { x: position.x - 1, y: position.y },
    { x: position.x + 1, y: position.y },
    { x: position.x, y: position.y - 1 },
    { x: position.x, y: position.y + 1 }
  ].map((point) => getCellAt(map, point)).filter((cell) => cell !== null);
  if (neighbors.length === 0) return 1;
  return neighbors.reduce((sum, cell) =>
    sum + Math.abs(cell!.elevation - center.elevation), 0
  ) / neighbors.length;
}

function isTooClose(position: GridPosition, buildings: readonly Building[]): boolean {
  return buildings.some((building) =>
    Math.max(
      Math.abs(position.x - building.position.x),
      Math.abs(position.y - building.position.y)
    ) < 2
  );
}

/**
 * Ranks legal construction sites without mutating the world or consuming RNG.
 * The score combines terrain suitability, material access, proximity to
 * residents, relevant natural resources and the current settlement demand.
 */
export function evaluateBuildingSites(
  input: BuildingSiteEvaluationInput
): BuildingSiteEvaluation[] {
  const { map, buildingType, storage, resourceNodes, buildings, inhabitants } = input;
  if (!isBuildingType(buildingType)) {
    throw new TypeError("Unsupported building type for site evaluation");
  }
  if (!Number.isFinite(input.demand) || input.demand < 0 || input.demand > 1) {
    throw new RangeError("Building demand must be between zero and one");
  }
  if (input.demand === 0) return [];

  const relevantKinds = RESOURCE_NEEDS[buildingType];
  const occupied = new Set<string>();
  for (const person of inhabitants) {
    occupied.add(`${person.position.x},${person.position.y}`);
    if (person.targetPosition !== null && person.targetPosition !== undefined) {
      occupied.add(`${person.targetPosition.x},${person.targetPosition.y}`);
    }
    const active = person.activeAction;
    if (active !== null && active !== undefined) {
      if (active.target?.position !== null && active.target?.position !== undefined) {
        occupied.add(`${active.target.position.x},${active.target.position.y}`);
      }
      // A new building must not cut through a route already reserved by an
      // active resident action; the route remains authoritative until it ends.
      for (const position of active.path.slice(active.pathIndex)) {
        occupied.add(`${position.x},${position.y}`);
      }
    }
  }
  const resourceOccupied = new Set(resourceNodes.map((node) =>
    `${node.position.x},${node.position.y}`
  ));
  const buildingOccupied = new Set(buildings.map((building) =>
    `${building.position.x},${building.position.y}`
  ));

  const supplyCosts = findReachablePathCosts(map, storage.position);
  const results: BuildingSiteEvaluation[] = [];
  for (const cell of map.cells) {
    const position = { x: cell.x, y: cell.y };
    if (!isBuildable(map, position) ||
        occupied.has(`${cell.x},${cell.y}`) ||
        resourceOccupied.has(`${cell.x},${cell.y}`) ||
        buildingOccupied.has(`${cell.x},${cell.y}`) ||
        isTooClose(position, buildings)) {
      continue;
    }

    const stations = getConstructionWorkPositions(map, { position })
      .filter((station) =>
        !occupied.has(`${station.x},${station.y}`) &&
        !resourceOccupied.has(`${station.x},${station.y}`) &&
        !buildingOccupied.has(`${station.x},${station.y}`)
      )
      .map((station) => ({
        position: station,
        cost: supplyCosts[station.y * map.width + station.x]
      }))
      .filter((entry) => Number.isFinite(entry.cost))
      .sort((a, b) =>
        a.cost - b.cost ||
        a.position.y - b.position.y ||
        a.position.x - b.position.x
      );
    if (stations.length === 0) continue;

    const supplyPathCost = stations[0].cost;
    const supplyScore = Math.max(0, 1 - supplyPathCost / 24) * 25;

    const residentDistances = inhabitants.map((person) => manhattan(position, person.position));
    const averageResidentDistance = residentDistances.length === 0
      ? 24
      : residentDistances.reduce((sum, distance) => sum + distance, 0) /
        residentDistances.length;
    const communityWeight = 10 + input.demand * 10;
    const communityScore = Math.max(0, 1 - averageResidentDistance / 24) *
      communityWeight;

    const nearbyRelevantResources = resourceNodes.filter((node) =>
      relevantKinds.includes(node.kind) && manhattan(position, node.position) <= 10
    ).length;
    const resourceScore = Math.min(1, nearbyRelevantResources / 3) * 15;

    const roughness = localRoughness(map, position);
    const terrainScore = Math.max(0, terrainPreference(buildingType, cell.terrain) -
      Math.min(0.35, roughness * 2)) * 25;
    const demandScore = input.demand * 15;
    const score = terrainScore + supplyScore + communityScore + resourceScore + demandScore;

    results.push({
      position,
      score,
      terrainScore,
      supplyScore,
      communityScore,
      resourceScore,
      demandScore,
      supplyPathCost,
      averageResidentDistance,
      nearbyRelevantResources,
      explanation: `${buildingType}: ${cell.terrain} terrain, ${supplyPathCost.toFixed(1)} path cost from storage, ${nearbyRelevantResources} nearby relevant resource nodes, demand ${Math.round(input.demand * 100)}%.`
    });
  }

  return results.sort((a, b) =>
    b.score - a.score ||
    a.position.y - b.position.y ||
    a.position.x - b.position.x
  );
}
