import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const summarize = (seed, feedingRadiusScale) => {
  let feedEvents = 0;
  let assimilatedEnergy = 0;
  let reproductionChecks = 0;
  let successfulBirths = 0;
  const pond = new Pond(seed, {
    feedingRadiusScale,
    observer: event => {
      if (event.kind === 'feed' && event.type === 'grazer') {
        feedEvents++;
        assimilatedEnergy += event.assimilated;
      }
      if (event.kind === 'reproduction-check' && event.type === 'grazer') reproductionChecks++;
      if (event.kind === 'reproduction' && event.type === 'grazer') successfulBirths++;
    }
  });
  let firstLossTick = null;
  for (let tick = 0; tick < 2400 && pond.organisms.length > 0; tick++) {
    pond.step();
    const counts = pond.counts();
    if (firstLossTick === null &&
        (counts.producer === 0 || counts.grazer === 0 || counts.decomposer === 0)) {
      firstLossTick = pond.tick;
    }
  }
  const counts = pond.counts();
  return {
    seed, feedEvents, assimilatedEnergy, reproductionChecks, successfulBirths,
    firstLossTick, extinctionTick: pond.tick, finalCounts: counts,
    allGroupsSurvive: counts.producer > 0 && counts.grazer > 0 && counts.decomposer > 0,
    fullyExtinct: pond.organisms.length === 0
  };
};

const median = values => {
  const sorted = [...values].sort((a,b) => a-b);
  return sorted.length ? sorted[Math.floor(sorted.length/2)] : null;
};

test('feeding-radius intervention is isolated and reports paired-seed outcomes', { timeout: 300000 }, () => {
  const baseline = [];
  const expanded = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(summarize(seed, 1));
    expanded.push(summarize(seed, 1.5));
  }

  // Explicit scale 1 must preserve the default trajectory exactly.
  for (let seed = 1; seed <= 10; seed++) {
    const implicit = new Pond(seed);
    const explicit = new Pond(seed, { feedingRadiusScale: 1 });
    for (let tick = 0; tick < 240; tick++) {
      implicit.step();
      explicit.step();
    }
    assert.deepEqual(explicit.organisms, implicit.organisms);
    assert.equal(explicit.nutrients, implicit.nutrients);
    assert.equal(explicit.detritus, implicit.detritus);
  }

  const aggregate = rows => ({
    seeds: rows.length,
    medianFeedEvents: median(rows.map(row => row.feedEvents)),
    totalFeedEvents: rows.reduce((sum,row) => sum + row.feedEvents, 0),
    medianAssimilatedEnergy: median(rows.map(row => row.assimilatedEnergy)),
    medianReproductionChecks: median(rows.map(row => row.reproductionChecks)),
    totalSuccessfulBirths: rows.reduce((sum,row) => sum + row.successfulBirths, 0),
    seedsRetainingAllGroups: rows.filter(row => row.allGroupsSurvive).length,
    seedsFullyExtinct: rows.filter(row => row.fullyExtinct).length,
    medianFirstLossTick: median(rows.map(row => row.firstLossTick).filter(Number.isFinite)),
    medianExtinctionTick: median(rows.map(row => row.extinctionTick))
  });

  console.log('FEEDING_RADIUS_PAIRED_REPORT', JSON.stringify({
    baselineScale1: aggregate(baseline),
    interventionScale1_5: aggregate(expanded),
    pairedSeedsWithMoreFeeds: expanded.filter((row,i) => row.feedEvents > baseline[i].feedEvents).length,
    pairedSeedsWithMoreGrazerBirths: expanded.filter((row,i) => row.successfulBirths > baseline[i].successfulBirths).length,
    pairedSeedsImprovedFirstLoss: expanded.filter((row,i) =>
      (row.firstLossTick ?? 2400) > (baseline[i].firstLossTick ?? 2400)).length,
    pairedSeedsRetainingMoreGroups: expanded.filter((row,i) =>
      Number(row.allGroupsSurvive) > Number(baseline[i].allGroupsSurvive)).length
  }));
});
