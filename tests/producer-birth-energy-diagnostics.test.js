import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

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

test('producer birth energy diagnostics preserve trajectories and compare parent/offspring survival', { timeout: 300000 }, () => {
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
  const perSeed = [];

  for (let seed = 1; seed <= 100; seed++) {
    const ids = new Set();
    const pond = new Pond(seed, { observer: event => {
      if (event.kind === 'birth' && event.type === 'producer') {
        ids.add(event.id);
        lives.set(event.id, {
          seed, id: event.id, birthTick: event.tick, birthEnergy: event.energy,
          parentId: null, deathTick: null, deathAge: null, deathEnergy: null,
          deathReason: null
        });
      } else if (event.kind === 'producer-reproduction') {
        const child = lives.get(event.id);
        if (child) child.parentId = event.parentId;
        births.push({ seed, tick: event.tick, childId: event.id,
          parentId: event.parentId, childEnergy: event.energy });
        parentTransfers.push({
          before: event.parentEnergyBeforeBirth,
          after: event.parentEnergyAfterBirth,
          expectedAfter: event.parentEnergyBeforeBirth * 0.58
        });
      } else if (event.kind === 'death' && event.type === 'producer') {
        const life = lives.get(event.id);
        if (life) {
          life.deathTick = event.tick;
          life.deathAge = event.age;
          life.deathEnergy = event.energy;
          life.deathReason = event.reason;
        }
      }
    }});

    for (let tick = 0; tick < 2400 && pond.organisms.length; tick++) pond.step();
    const seedLives = [...lives.values()].filter(life => life.seed === seed);
    const offspring = seedLives.filter(life => life.parentId !== null);
    const parents = seedLives.filter(life => life.parentId === null);
    perSeed.push({
      seed, producerIndividuals: seedLives.length,
      offspring: offspring.length,
      parents: parents.length,
      finalProducers: pond.counts().producer,
      finalGrazers: pond.counts().grazer
    });
  }

  for (const transfer of parentTransfers) {
    assert.ok(Number.isFinite(transfer.before) && Number.isFinite(transfer.after));
    assert.ok(Math.abs(transfer.after - transfer.expectedAfter) < 1e-12,
      'parent energy after birth must equal the existing 0.58 multiplier');
  }

  const summarize = group => ({
    count: group.length,
    medianAgeAtDeath: median(group.filter(x => x.deathAge !== null).map(x => x.deathAge)),
    medianBirthEnergy: median(group.map(x => x.birthEnergy)),
    medianDeathEnergy: median(group.filter(x => x.deathEnergy !== null).map(x => x.deathEnergy)),
    energyDeaths: group.filter(x => x.deathReason === 'energy').length,
    ageDeaths: group.filter(x => x.deathReason === 'age').length
  });
  const offspringLives = [...lives.values()].filter(x => x.parentId !== null);
  const parentLives = [...lives.values()].filter(x => x.parentId === null);
  console.log('PRODUCER_BIRTH_ENERGY_DIAGNOSTICS', JSON.stringify({
    seeds: perSeed.length,
    successfulBirthEvents: births.length,
    parentEnergyTransfers: parentTransfers.length,
    parentTransferMaxAbsoluteError: Math.max(0, ...parentTransfers.map(x => Math.abs(x.after - x.expectedAfter))),
    parents: summarize(parentLives),
    offspring: summarize(offspringLives),
    seedsWithOffspring: perSeed.filter(x => x.offspring > 0).length,
    perSeed
  }));

  assert.equal(parentTransfers.length, births.length);
});
