import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const lifeKey = (seed, id) => `${seed}:${id}`;
const median = values => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

function snapshot(pond) {
  return JSON.stringify({
    tick: pond.tick, organisms: pond.organisms, history: pond.history,
    nutrients: pond.nutrients, water: pond.water, detritus: pond.detritus
  });
}

test('producer birth energy diagnostics preserve trajectories and account for every offspring', { timeout: 300000 }, () => {
  for (let seed = 1; seed <= 10; seed++) {
    const plain = new Pond(seed);
    const observed = new Pond(seed, { observer: () => {} });
    for (let tick = 0; tick < 600; tick++) {
      plain.step();
      observed.step();
    }
    assert.equal(snapshot(observed), snapshot(plain), `observer changed seed ${seed}`);
  }

  const lives = new Map();
  const births = [];
  const parentTransfers = [];

  for (let seed = 1; seed <= 100; seed++) {
    const pond = new Pond(seed, { observer: event => {
      if (event.kind === 'birth' && event.type === 'producer') {
        const key = lifeKey(seed, event.id);
        assert.equal(lives.has(key), false, `duplicate producer ID within seed ${seed}: ${event.id}`);
        lives.set(key, {
          seed, id: event.id, birthTick: event.tick, birthEnergy: event.energy,
          maxAge: event.maxAge, parentId: null, deathTick: null, deathAge: null,
          deathEnergy: null, deathReason: null
        });
      } else if (event.kind === 'producer-reproduction') {
        const child = lives.get(lifeKey(seed, event.id));
        assert.ok(child, `birth event has no preceding child registration: seed ${seed}, id ${event.id}`);
        assert.equal(child.parentId, null, `child assigned more than once: seed ${seed}, id ${event.id}`);
        child.parentId = event.parentId;
        births.push({ seed, tick: event.tick, childId: event.id, parentId: event.parentId, childEnergy: event.energy });
        parentTransfers.push({
          before: event.parentEnergyBeforeBirth,
          after: event.parentEnergyAfterBirth,
          expectedAfter: event.parentEnergyBeforeBirth * 0.58
        });
      } else if (event.kind === 'death' && event.type === 'producer') {
        const life = lives.get(lifeKey(seed, event.id));
        assert.ok(life, `death has no birth record: seed ${seed}, id ${event.id}`);
        assert.equal(life.deathTick, null, `duplicate death event: seed ${seed}, id ${event.id}`);
        life.deathTick = event.tick;
        life.deathAge = event.age;
        life.deathEnergy = event.energy;
        life.deathReason = event.reason;
      }
    }});

    for (let tick = 0; tick < 2400 && pond.organisms.length; tick++) pond.step();
  }

  const allLives = [...lives.values()];
  const offspringLives = allLives.filter(life => life.parentId !== null);
  const parentLives = allLives.filter(life => life.parentId === null);

  assert.equal(offspringLives.length, births.length,
    'every successful reproduction must map to exactly one offspring life history');
  for (const birth of births) {
    assert.ok(lives.has(lifeKey(birth.seed, birth.childId)),
      `missing offspring record for seed ${birth.seed}, id ${birth.childId}`);
    assert.ok(lives.has(lifeKey(birth.seed, birth.parentId)),
      `missing parent record for seed ${birth.seed}, id ${birth.parentId}`);
  }
  for (const transfer of parentTransfers) {
    assert.ok(Number.isFinite(transfer.before) && Number.isFinite(transfer.after));
    assert.ok(Math.abs(transfer.after - transfer.expectedAfter) < 1e-12,
      'parent energy after birth must equal the existing 0.58 multiplier');
  }

  const summarize = group => {
    const deaths = group.filter(x => x.deathAge !== null);
    return {
      count: group.length,
      medianBirthTick: median(group.map(x => x.birthTick)),
      medianConfiguredMaxAge: median(group.map(x => x.maxAge)),
      medianAgeAtDeath: median(deaths.map(x => x.deathAge)),
      medianLifespanFraction: median(deaths.map(x => x.deathAge / x.maxAge)),
      medianBirthEnergy: median(group.map(x => x.birthEnergy)),
      medianDeathEnergy: median(deaths.map(x => x.deathEnergy)),
      energyDeaths: deaths.filter(x => x.deathReason === 'energy').length,
      ageDeaths: deaths.filter(x => x.deathReason === 'age').length
    };
  };
  const cohortSummary = [0, 120, 240].map((start, index, starts) => {
    const end = starts[index + 1] ?? Infinity;
    const cohort = offspringLives.filter(x => x.birthTick >= start && x.birthTick < end);
    return { fromTick: start, toTickExclusive: end, ...summarize(cohort) };
  });
  const seedsWithOffspring = new Set(offspringLives.map(x => x.seed)).size;

  console.log('PRODUCER_BIRTH_ENERGY_DIAGNOSTICS', JSON.stringify({
    seeds: 100,
    successfulBirthEvents: births.length,
    parentEnergyTransfers: parentTransfers.length,
    trackedProducerLives: allLives.length,
    trackedOffspringLives: offspringLives.length,
    parentTransferMaxAbsoluteError: Math.max(0, ...parentTransfers.map(x => Math.abs(x.after - x.expectedAfter))),
    parents: summarize(parentLives),
    offspring: summarize(offspringLives),
    offspringBirthTickCohorts: cohortSummary,
    seedsWithOffspring
  }));

  assert.equal(parentTransfers.length, births.length);
  assert.ok(allLives.every(x => Number.isFinite(x.maxAge) && x.maxAge > 0),
    'every producer life must carry its configured maximum age');
});
