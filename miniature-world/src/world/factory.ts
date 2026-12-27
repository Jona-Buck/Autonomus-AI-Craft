import { World } from "../core/world";
import { createInitialInhabitants } from "./inhabitants";
import { generateWorldMap } from "./map-generator";
import { createInitialEconomy } from "./economy/generator";
import { createInitialBuildings } from "./settlement/factory";

/**
 * Creates a complete deterministic starter world:
 * terrain, inhabitants, resource nodes and shared settlement storage.
 * The economy generator uses seed-keyed ordering and does not consume PRNG.
 */
export function createInitialWorld(seed = 1847, ticksPerDay = 240): World {
  const world = new World(seed, ticksPerDay);
  const map = generateWorldMap(seed);
  const inhabitants = createInitialInhabitants(world, map);
  world.setDomainState(map, inhabitants);
  const economy = createInitialEconomy(world, map);
  world.setEconomyState(economy.nodes, economy.storage);
  world.setBuildings(createInitialBuildings(economy.storage));
  return world;
}
