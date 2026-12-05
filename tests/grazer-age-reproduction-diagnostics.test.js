import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function collect(seed, options = {}, horizon = 2400) {
  const lives = new Map();
  const pond = new Pond(seed, {
    ...options,
    observer(event) {
      if (event.kind === 'birth') {
        lives.set(event.id, {
          id: event.id, type: event.type, birthTick: event.tick,
          feedEvents: 0, noFoodTicks: 0, eligibleChecks: 0,
          successfulReproductions: 0, energyAtDeath: null,
          ageAtDeath: null, maxAge: null, deathReason: null
        });
      }
      const life = lives.get(event.id);
      if (!life) return;
      if (event.kind === 'feed' && event.type === 'grazer') life.feedEvents++;
      if (event.kind === 'no-food' && event.type === 'grazer') life.noFoodTicks++;
      if (event.kind === 'reproduction-check' && event.type === 'grazer' && event.eligible) life.eligibleChecks++;
      if (event.kind === 'reproduction' && event.type === 'grazer') {
        const parent = lives.get(event.parentId);
        if (parent) parent.successfulReproductions++;
      }
      if (event.kind === 'death') {
        life.energyAtDeath = event.energy;
        life.ageAtDeath = event.age;
        life.maxAge = event.maxAge;
        life.deathReason = event.reason;
      }
    }
  });

  for (let tick = 0; tick < horizon && pond.organisms.length; tick++) pond.step();
  return [...lives.values()].filter(life => life.type === 'grazer');
}

test('diagnose grazer age limits and reproduction opportunity without changing dynamics', { timeout: 300000 }, () => {
  const baseline = [];
  const lowMetabolicCost = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(...collect(seed));
    lowMetabolicCost.push(...collect(seed, { grazerStarvationScale: 0.1 }));
  }

  const percentile = (values, p) => {
    const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
    return sorted.length ? sorted[Math.floor((sorted.length - 1) * p)] : null;
  };
  const summarize = lives => {
    const dead = lives.filter(life => life.deathReason);
    const ageDeaths = dead.filter(life => life.deathReason === 'age');
    const eligible = lives.filter(life => life.eligibleChecks > 0);
    return {
      individuals: lives.length,
      died: dead.length,
      ageLimitDeaths: ageDeaths.length,
      energyDeaths: dead.length - ageDeaths.length,
      medianAgeAtDeath: percentile(dead.map(life => life.ageAtDeath), 0.5),
      medianMaxAge: percentile(dead.map(life => life.maxAge), 0.5),
      medianEnergyAtAgeDeath: percentile(ageDeaths.map(life => life.energyAtDeath), 0.5),
      medianFeedEvents: percentile(lives.map(life => life.feedEvents), 0.5),
      medianNoFoodTicks: percentile(lives.map(life => life.noFoodTicks), 0.5),
      individualsEverEligibleToReproduce: eligible.length,
      successfulGrazerBirths: lives.reduce((sum, life) => sum + life.successfulReproductions, 0),
      medianEligibleChecksWhenEligible: percentile(eligible.map(life => life.eligibleChecks), 0.5)
    };
  };

  const report = {
    horizon: 2400,
    baseline: summarize(baseline),
    metabolicCost10Percent: summarize(lowMetabolicCost)
  };
  console.log('GRAZER_AGE_REPRODUCTION_DIAGNOSTICS', JSON.stringify(report));
  assert.equal(collect(77).length, collect(77, { grazerStarvationScale: 1 }).length,
    'explicit default metabolic scale must preserve the same cohort size');
});
