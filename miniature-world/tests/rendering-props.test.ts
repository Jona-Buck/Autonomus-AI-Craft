import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { canonicalStringify } from "../src/core/serialize";
import { createDioramaScene, disposeDioramaScene, projectMapProps, projectMapTerrain } from "../src/rendering/scene";
import { createWorldProps } from "../src/rendering/props";
import { generateWorldMap } from "../src/world/map-generator";
import type { WorldMap } from "../src/world/model";

function mapWithPropBiomes(seed: number): WorldMap {
  const source = generateWorldMap(seed, 48, 48);
  const candidates = source.cells
    .map((cell, index) => ({cell, index}))
    .filter(({cell}) => !cell.buildable && cell.terrain !== "water")
    .slice(0, 40);
  const rockIndexes = new Set(candidates.map(candidate => candidate.index));
  const cells = source.cells.map((cell, index) => rockIndexes.has(index)
    ? {
        ...cell,
        elevation: Math.max(cell.elevation, 0.86),
        terrain: "rock" as const,
        walkable: false,
        buildable: false
      }
    : cell
  );
  return {...source, cells};
}

describe("deterministic natural prop projection", () => {
  it("places trees, meadow shrubs and rocks only on matching terrain types", () => {
    const map = mapWithPropBiomes(1847);
    const props = createWorldProps(map);
    const byPosition = (x: number, y: number) => map.cells[y * map.width + x];

    expect(props.counts.trees).toBeGreaterThan(0);
    expect(props.counts.shrubs).toBeGreaterThan(0);
    expect(props.counts.rocks).toBeGreaterThan(0);
    expect(props.placements).toHaveLength(
      props.counts.trees + props.counts.shrubs + props.counts.rocks
    );

    for (const placement of props.placements) {
      const cell = byPosition(placement.cellX, placement.cellY);
      if (placement.kind === "tree") expect(cell.terrain).toBe("forest");
      if (placement.kind === "shrub") expect(["grass", "forest"]).toContain(cell.terrain);
      expect(cell.buildable).toBe(false);
      if (placement.kind === "rock") expect(["rock", "sand"]).toContain(cell.terrain);
      expect(placement.x).toBeGreaterThanOrEqual(cell.x - 0.5);
      expect(placement.x).toBeLessThanOrEqual(cell.x + 0.5);
      expect(placement.z).toBeGreaterThanOrEqual(cell.y - 0.5);
      expect(placement.z).toBeLessThanOrEqual(cell.y + 0.5);
      expect(placement.y).toBeGreaterThan(-5);
      expect(placement.scale).toBeGreaterThan(0);
      expect(placement.rotation).toBeGreaterThanOrEqual(0);
      expect(placement.rotation).toBeLessThan(Math.PI * 2);
    }

    props.group.traverse(object => {
      if (object instanceof THREE.InstancedMesh) {
        expect(object.count).toBeGreaterThan(0);
        expect(object.castShadow).toBe(true);
        expect(object.instanceMatrix.usage).toBe(THREE.StaticDrawUsage);
      }
    });
    disposeDioramaScene(props.group);
  });

  it("repeats exact placements for the same map seed and changes distribution for another seed", () => {
    const firstMap = mapWithPropBiomes(1847);
    const repeatedMap = mapWithPropBiomes(1847);
    const otherMap = mapWithPropBiomes(99213);
    const first = createWorldProps(firstMap);
    const repeated = createWorldProps(repeatedMap);
    const other = createWorldProps(otherMap);

    expect(canonicalStringify(first.placements)).toBe(canonicalStringify(repeated.placements));
    expect(first.counts).toEqual(repeated.counts);
    expect(canonicalStringify(first.placements)).not.toBe(canonicalStringify(other.placements));
    expect(first.group.children.map(child => child.name).sort()).toEqual(
      ["forest-tree-lower-canopies", "forest-tree-trunks", "forest-tree-upper-canopies", "natural-shrubs", "rock-formations"].sort()
    );

    disposeDioramaScene(first.group);
    disposeDioramaScene(repeated.group);
    disposeDioramaScene(other.group);
  });

  it("adds a sparse rocky shoreline on sand for the default seed even without rock biomes", () => {
    const map = generateWorldMap(1847, 48, 48);
    const explicitRockCells = map.cells.filter(cell => cell.terrain === "rock").length;
    const sandCells = map.cells.filter(cell => cell.terrain === "sand").length;
    const props = createWorldProps(map);

    if (explicitRockCells === 0) {
      expect(sandCells).toBeGreaterThan(0);
      expect(props.counts.rocks).toBeGreaterThan(0);
      expect(props.placements.filter(p =>
        p.kind === "rock" && map.cells[p.cellY * map.width + p.cellX].terrain === "sand"
      ).length).toBeGreaterThan(0);
    }
    disposeDioramaScene(props.group);
  });

  it("does not mutate the source map or include props in the domain model", () => {
    const map = generateWorldMap(4381, 48, 48);
    const before = canonicalStringify(map);
    const props = createWorldProps(map);

    expect(canonicalStringify(map)).toBe(before);
    expect(Object.keys(map)).not.toContain("props");
    expect(props.group.name).toBe("map-natural-props");

    disposeDioramaScene(props.group);
  });

  it("replaces previous natural prop instances and safely handles maps with no eligible biomes", () => {
    const view = createDioramaScene(800, 600);
    const map = mapWithPropBiomes(1847);
    projectMapTerrain(view, map);
    const first = projectMapProps(view, map);
    expect(view.worldRoot.getObjectByName("map-natural-props")).toBe(first.group);

    const second = projectMapProps(view, map);
    expect(second.group).not.toBe(first.group);
    expect(view.worldRoot.children.filter(child =>
      child.name === "map-natural-props"
    )).toHaveLength(1);

    const settlementIndex = map.settlementOrigin.y * map.width + map.settlementOrigin.x;
    const noEligibleBiomes = {
      ...map,
      cells: map.cells.map((cell, index) => index === settlementIndex
        ? {...cell, terrain:"grass" as const, walkable:true, buildable:true}
        : {...cell, terrain:"water" as const, walkable:false, buildable:false}
      )
    };
    const empty = projectMapProps(view, noEligibleBiomes);
    expect(empty.placements).toHaveLength(0);
    expect(empty.counts).toEqual({trees:0,shrubs:0,rocks:0});
    expect(empty.group.children).toHaveLength(0);
    disposeDioramaScene(view.scene);
  });

  it("rejects malformed or reordered map data before creating any props", () => {
    const map = generateWorldMap(1847, 12, 12);
    const malformed = {...map, cells:[...map.cells].reverse()};
    expect(() => createWorldProps(malformed)).toThrow(/row-major/);
  });
});
