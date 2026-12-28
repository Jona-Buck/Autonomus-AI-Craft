import { isWalkable, type Building, type GridPosition, type WorldMap } from "../model";

export const MAX_BUILDERS_PER_PROJECT = 3;

/** Deterministic cardinal work stations around a building footprint. */
export function getConstructionWorkPositions(
  map: WorldMap,
  project: Pick<Building, "position">
): GridPosition[] {
  const { x, y } = project.position;
  const candidates: GridPosition[] = [
    { x: x - 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
    { x: x + 1, y }
  ];
  return candidates
    .filter((position) => isWalkable(map, position))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}
