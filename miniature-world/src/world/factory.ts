import { World } from "../core/world";
import { createInitialInhabitants } from "./inhabitants";
import { generateWorldMap } from "./map-generator";

/**
 * Creates a complete first-session world: deterministic map plus 8–12
 * inhabitants. The same seed and tick configuration yield the same snapshot.
 */
export function createInitialWorld(seed = 1847, ticksPerDay = 240): World {
  const world = new World(seed, ticksPerDay);
  const map = generateWorldMap(seed);
  const inhabitants = createInitialInhabitants(world, map);
  world.setDomainState(map, inhabitants);
  return world;
}
