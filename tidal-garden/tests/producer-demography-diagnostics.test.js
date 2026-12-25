import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};
const stats = values => values.length ? ({
  n: values.length,
  median: median(values),
  mean: values.reduce((sum, value) => sum + value, 0) / values.length,
  min: Math.min(...values),
  max: Math.max(...values)
}) : ({ n: 0, median: null, mean: null, min: null, max: null });

test('producer demography reports age and energy deaths with full-cohort denominators', { timeout: 300000 }, () => {
  const seeds = 100;
  const checkpoints = [120, 146, 160, 180, 200, 220];
  const cohort = Object.fromEntries(checkpoints.map(tick => [tick, []]));
  const intervals = Object.fromEntries(checkpoints.map(tick => [tick, []]));
  const deathSamples = { age: [], energy: [] };
  const activeProducerSamples = Object.fromEntries(checkpoints.map(tick => [tick, { age: [], energy: [] }]));
  let initialProducerTotal = 0;
  const initialProducersPerSeed = [];

  for (let seed = 1; seed <= seeds; seed++) {
    const events = [];
    const pond = new Pond(seed, { observer: event => events.push(event) });
    const initialProducers = pond.organisms.filter(o => o.type === 'producer').length;
    initialProducerTotal += initialProducers;
    initialProducersPerSeed.push(initialProducers);
    let eventCursor = 0;
    let previousCheckpoint = 0;

    for (const checkpoint of checkpoints) {
      while (pond.tick < checkpoint && pond.organisms.length) pond.step();
      const checkpointEvents = events.slice(eventCursor);
      eventCursor = events.length;

      const births = checkpointEvents.filter(e =>
        e.kind === 'producer-reproduction' && e.tick > previousCheckpoint && e.tick <= checkpoint);
      const deaths = checkpointEvents.filter(e =>
        e.kind === 'death' && e.type === 'producer' && e.tick > previousCheckpoint && e.tick <= checkpoint);
      const eligibilityChecks = checkpointEvents.filter(e =>
        e.kind === 'producer-reproduction-check' && e.tick > previousCheckpoint && e.tick <= checkpoint);
      const activeProducers = pond.organisms.filter(o => o.type === 'producer');
      activeProducerSamples[checkpoint].age.push(...activeProducers.map(o => o.age));
      activeProducerSamples[checkpoint].energy.push(...activeProducers.map(o => o.energy));
      const population = pond.organisms.filter(o => o.type === 'producer').length;

      cohort[checkpoint].push(population);
      intervals[checkpoint].push({
        births: births.length,
        deaths: deaths.length,
        ageDeaths: deaths.filter(e => e.reason === 'age').length,
        energyDeaths: deaths.filter(e => e.reason === 'energy').length,
        eligibleChecks: eligibilityChecks.length,
        successfulChecks: eligibilityChecks.filter(e => e.success).length,
        eligibleEnergy: eligibilityChecks.map(e => e.energy)
      });
      for (const death of deaths) deathSamples[death.reason].push({
        age: death.age,
        energy: death.energy,
        lifespanRatio: death.maxAge > 0 ? death.age / death.maxAge : null
      });
      previousCheckpoint = checkpoint;
    }
  }

  const report = {
    seeds,
    initialProducerTotal,
    initialProducersPerSeed: stats(initialProducersPerSeed),
    checkpoints: Object.fromEntries(checkpoints.map(tick => {
      const rows = intervals[tick];
      return [tick, {
        sampledSeeds: cohort[tick].length,
        producerPopulation: stats(cohort[tick]),
        birthsPerSeed: stats(rows.map(row => row.births)),
        deathsPerSeed: stats(rows.map(row => row.deaths)),
        ageDeathsPerSeed: stats(rows.map(row => row.ageDeaths)),
        energyDeathsPerSeed: stats(rows.map(row => row.energyDeaths)),
        eligibleChecksPerSeed: stats(rows.map(row => row.eligibleChecks)),
        successfulChecksPerSeed: stats(rows.map(row => row.successfulChecks)),
        energyAtEligibility: stats(rows.flatMap(row => row.eligibleEnergy)),
        activeProducerAge: stats(activeProducerSamples[tick].age),
        activeProducerEnergy: stats(activeProducerSamples[tick].energy),
        cohortBirths: rows.reduce((sum, row) => sum + row.births, 0),
        cohortDeaths: rows.reduce((sum, row) => sum + row.deaths, 0)
      }];
    })),
    deathLifeHistory: Object.fromEntries(Object.entries(deathSamples).map(([reason, values]) => [
      reason,
      {
        count: values.length,
        age: stats(values.map(value => value.age)),
        energy: stats(values.map(value => value.energy)),
        lifespanRatio: stats(values.map(value => value.lifespanRatio).filter(Number.isFinite))
      }
    ])),
    denominatorNote: 'Every checkpoint includes all 100 seeds. Seeds that have already gone extinct contribute zero producers, births, and deaths to later intervals. Initial population is reported separately. Births count producer-reproduction events only, not the generic spawn event, to avoid double counting.'
  };

  console.log('PRODUCER_DEMOGRAPHY_REPORT', JSON.stringify(report));
  assert.equal(checkpoints.every(tick => cohort[tick].length === seeds), true);
  assert.equal(Object.values(intervals).every(rows => rows.length === seeds), true);
  for (const tick of checkpoints) {
    for (const population of cohort[tick]) assert.ok(Number.isInteger(population) && population >= 0);
    for (const row of intervals[tick]) {
      assert.equal(row.deaths, row.ageDeaths + row.energyDeaths);
      assert.ok(row.births >= 0);
    }
  }
  assert.ok(deathSamples.age.length + deathSamples.energy.length > 0);
});
