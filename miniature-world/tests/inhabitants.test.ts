import { describe, expect, it } from "vitest";
import { World } from "../src/core/world";
import { generateWorldMap } from "../src/world/map-generator";
import {
  createInitialInhabitants,
  validateInhabitant,
  validateInhabitants
} from "../src/world/inhabitants";

function createFixture(seed = 1847, count?: number) {
  const world = new World(seed, 240);
  const map = generateWorldMap(seed);
  const inhabitants = createInitialInhabitants(world, map, count);
  return { world, map, inhabitants };
}

describe("starter inhabitant generation", () => {
  it("creates 8–12 distinct, valid inhabitants with unique positions", () => {
    const { world, map, inhabitants } = createFixture();
    expect(inhabitants.length).toBeGreaterThanOrEqual(8);
    expect(inhabitants.length).toBeLessThanOrEqual(12);
    expect(new Set(inhabitants.map((person) => person.id)).size).toBe(inhabitants.length);
    expect(new Set(inhabitants.map((person) => person.name)).size).toBe(inhabitants.length);
    expect(new Set(inhabitants.map((person) => `${person.position.x},${person.position.y}`)).size)
      .toBe(inhabitants.length);
    expect(() => validateInhabitants(inhabitants, map, world.clock.ticksPerDay)).not.toThrow();
  });

  it("creates the same population and PRNG continuation for the same seed", () => {
    const run = () => {
      const fixture = createFixture(123456);
      return {
        inhabitants: fixture.inhabitants,
        randomState: fixture.world.random.getState(),
        nextId: fixture.world.createId()
      };
    };
    expect(run()).toEqual(run());
  });

  it("creates different inhabitants from different seeds", () => {
    expect(createFixture(12345).inhabitants).not.toEqual(createFixture(54321).inhabitants);
  });

  it("supports explicit population sizes only within the V1 range", () => {
    expect(createFixture(7, 8).inhabitants).toHaveLength(8);
    expect(createFixture(7, 12).inhabitants).toHaveLength(12);
    expect(() => createFixture(7, 7)).toThrow();
    expect(() => createFixture(7, 13)).toThrow();
    expect(() => createInitialInhabitants(new World(1), generateWorldMap(2))).toThrow(/same seed/);
  });

  it("rejects an invalid map before consuming random state or entity IDs", () => {
    const world = new World(1847);
    const map = generateWorldMap(1847);
    const malformedMap = {
      ...map,
      cells: map.cells.slice(1)
    } as never;
    const randomState = world.random.getState();
    expect(() => createInitialInhabitants(world, malformedMap)).toThrow(/cell count/);
    expect(world.random.getState()).toBe(randomState);
    expect(world.createId()).toBe("person-000001");
  });

  it("gives every starter a complete personality, need, inventory, and schedule", () => {
    const { world, map, inhabitants } = createFixture(42, 8);
    for (const person of inhabitants) {
      expect(person.id).toMatch(/^person-[0-9]{6,}$/);
      expect(person.name.trim().length).toBeGreaterThan(0);
      expect(person.traits).toEqual(expect.objectContaining({
        curiosity: expect.any(Number),
        sociability: expect.any(Number),
        diligence: expect.any(Number),
        caution: expect.any(Number),
        independence: expect.any(Number)
      }));
      expect(person.inventory).toEqual({ food: 0, wood: 0, stone: 0, water: 0 });
      expect(person.activity).toBe("idle");
      expect(person.memories).toEqual([]);
      expect(person.relationships).toEqual([]);
      expect(person.homeBuildingId).toBeNull();
      expect(person.position).toMatchObject({ x: expect.any(Number), y: expect.any(Number) });
      expect(map.cells[person.position.y * map.width + person.position.x].walkable).toBe(true);
      expect(person.schedule.restStartTick).toBeGreaterThanOrEqual(0);
      expect(person.schedule.restStartTick).toBeLessThan(world.clock.ticksPerDay);
    }
  });
});

describe("inhabitant validation", () => {
  it("rejects traits and needs outside their allowed ranges", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const badTrait = [...inhabitants];
    badTrait[0] = {
      ...inhabitants[0],
      traits: { ...inhabitants[0].traits, curiosity: 1.01 }
    };
    expect(() => validateInhabitants(badTrait, map, world.clock.ticksPerDay)).toThrow(/Trait/);

    const badNeed = [...inhabitants];
    badNeed[0] = {
      ...inhabitants[0],
      needs: { ...inhabitants[0].needs, hunger: -1 }
    };
    expect(() => validateInhabitants(badNeed, map, world.clock.ticksPerDay)).toThrow(/Need/);
  });

  it("rejects inhabitants on impassable terrain and fractional coordinates", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const waterCell = map.cells.find((cell) => cell.terrain === "water");
    expect(waterCell).toBeDefined();
    const onWater = [...inhabitants];
    onWater[0] = {
      ...inhabitants[0],
      position: { x: waterCell!.x, y: waterCell!.y }
    };
    expect(() => validateInhabitants(onWater, map, world.clock.ticksPerDay)).toThrow(/walkable/);

    const fractional = [...inhabitants];
    fractional[0] = {
      ...inhabitants[0],
      position: { x: 1.5, y: 1 }
    };
    expect(() => validateInhabitants(fractional, map, world.clock.ticksPerDay)).toThrow();
  });

  it("rejects negative and fractional inventory counts", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const negative = [...inhabitants];
    negative[0] = {
      ...inhabitants[0],
      inventory: { ...inhabitants[0].inventory, food: -1 }
    };
    expect(() => validateInhabitants(negative, map, world.clock.ticksPerDay)).toThrow(/Inventory/);

    const fractional = [...inhabitants];
    fractional[0] = {
      ...inhabitants[0],
      inventory: { ...inhabitants[0].inventory, wood: 0.5 }
    };
    expect(() => validateInhabitants(fractional, map, world.clock.ticksPerDay)).toThrow(/Inventory/);
  });

  it("rejects duplicate IDs, self-relationships, and unknown relationship references", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const duplicate = [...inhabitants];
    duplicate[1] = { ...duplicate[1], id: duplicate[0].id };
    expect(() => validateInhabitants(duplicate, map, world.clock.ticksPerDay)).toThrow(/unique/);

    const selfRelationship = [...inhabitants];
    selfRelationship[0] = {
      ...selfRelationship[0],
      relationships: [{
        otherInhabitantId: selfRelationship[0].id,
        trust: 0.5,
        affinity: 0.5,
        interactionCount: 0,
        lastInteractionTick: null
      }]
    };
    expect(() => validateInhabitants(selfRelationship, map, world.clock.ticksPerDay)).toThrow(/another inhabitant/);

    const unknownRelationship = [...inhabitants];
    unknownRelationship[0] = {
      ...unknownRelationship[0],
      relationships: [{
        otherInhabitantId: "person-999999",
        trust: 0.5,
        affinity: 0.5,
        interactionCount: 0,
        lastInteractionTick: null
      }]
    };
    expect(() => validateInhabitants(unknownRelationship, map, world.clock.ticksPerDay)).toThrow(/unknown inhabitant/);
  });

  it("accepts valid bidirectional relationships and bounded memories", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const updated = [...inhabitants];
    updated[0] = {
      ...updated[0],
      relationships: [{
        otherInhabitantId: updated[1].id,
        trust: 0.7,
        affinity: 0.8,
        interactionCount: 2,
        lastInteractionTick: 12
      }],
      memories: [{
        id: "memory-000001",
        tick: 12,
        kind: "social-encounter",
        summary: "Met another inhabitant near the meadow.",
        relatedInhabitantId: updated[1].id,
        location: map.settlementOrigin
      }]
    };
    updated[1] = {
      ...updated[1],
      relationships: [{
        otherInhabitantId: updated[0].id,
        trust: 0.7,
        affinity: 0.8,
        interactionCount: 2,
        lastInteractionTick: 12
      }]
    };
    expect(() => validateInhabitants(updated, map, world.clock.ticksPerDay)).not.toThrow();
    expect(() => validateInhabitant(updated[0], map, world.clock.ticksPerDay)).not.toThrow();
  });

  it("rejects personal inventories above the shared six-unit carry capacity", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const overweight = [...inhabitants];
    overweight[0] = {
      ...inhabitants[0],
      inventory: { food: 4, wood: 2, stone: 1, water: 0 }
    };
    expect(() => validateInhabitants(overweight, map, world.clock.ticksPerDay))
      .toThrow(/carry capacity of 6 units/);
  });

  it("requires globally unique, sequence-valid memory IDs", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const memory = {
      id: "memory-000020",
      tick: 1,
      kind: "place-discovered" as const,
      summary: "Found a quiet meadow.",
      relatedInhabitantId: null,
      location: map.settlementOrigin
    };
    const duplicate = [...inhabitants];
    duplicate[0] = { ...duplicate[0], memories: [memory] };
    duplicate[1] = { ...duplicate[1], memories: [memory] };
    expect(() => validateInhabitants(duplicate, map, world.clock.ticksPerDay)).toThrow(/unique across/);

    const malformed = [...inhabitants];
    malformed[0] = {
      ...inhabitants[0],
      memories: [{ ...memory, id: "not-an-id" }]
    };
    expect(() => validateInhabitants(malformed, map, world.clock.ticksPerDay)).toThrow(/stable memory-ID/);
  });

  it("rejects invalid schedules, memory locations and unknown memory references", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const badSchedule = [...inhabitants];
    badSchedule[0] = {
      ...inhabitants[0],
      schedule: { ...inhabitants[0].schedule, restStartTick: world.clock.ticksPerDay }
    };
    expect(() => validateInhabitants(badSchedule, map, world.clock.ticksPerDay)).toThrow(/Rest start/);

    const badMemory = [...inhabitants];
    badMemory[0] = {
      ...inhabitants[0],
      memories: [{
        id: "memory-000001",
        tick: 1,
        kind: "place-discovered",
        summary: "Found a place.",
        relatedInhabitantId: "person-999999",
        location: { x: 100, y: 100 }
      }]
    };
    expect(() => validateInhabitants(badMemory, map, world.clock.ticksPerDay)).toThrow();
  });

  it("rejects invalid state rather than mutating the supplied inhabitant", () => {
    const { map, world, inhabitants } = createFixture(1847, 8);
    const before = structuredClone(inhabitants[0]);
    expect(() => validateInhabitant({ ...inhabitants[0], activity: "teleport" }, map, world.clock.ticksPerDay))
      .toThrow(/activity/);
    expect(inhabitants[0]).toEqual(before);
  });
});
