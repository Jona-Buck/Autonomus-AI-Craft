import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const summarize = (seed, producerReproductionScale) => {
  const pond = new Pond(seed, { producerReproductionScale });
  const initialId = pond.nextId;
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
    seed,
    births: pond.nextId - initialId,
    firstLossTick,
    extinctionTick: pond.tick,
    finalCounts: counts,
    allGroupsSurvive: counts.producer > 0 && counts.grazer > 0 && counts.decomposer > 0
  };
};

test('producer reproduction probability scale is isolated and reports paired-seed outcomes', { timeout: 300000 }, () => {
  const baseline = [];
  const doubled = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(summarize(seed, 1));
    doubled.push(summarize(seed, 2));
  }

  // The default option must preserve the original trajectory exactly.
  for (let seed = 1; seed <= 10; seed++) {
    const implicit = new Pond(seed);
    const explicit = new Pond(seed, { producerReproductionScale: 1 });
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
    totalBirths: rows.reduce((sum, row) => sum + row.births, 0),
    medianBirths: [...rows].sort((a,b) => a.births-b.births)[Math.floor(rows.length/2)].births,
    seedsRetainingAllGroups: rows.filter(row => row.allGroupsSurvive).length,
    seedsFullyExtinct: rows.filter(row => row.finalCounts.producer + row.finalCounts.grazer + row.finalCounts.decomposer === 0).length,
    medianFirstLossTick: (() => {
      const values = rows.map(row => row.firstLossTick).filter(Number.isFinite).sort((a,b)=>a-b);
      return values.length ? values[Math.floor(values.length/2)] : null;
    })(),
    medianExtinctionTick: (() => {
      const values = rows.map(row => row.extinctionTick).sort((a,b)=>a-b);
      return values[Math.floor(values.length/2)];
    })()
  });

  console.log('PRODUCER_REPRODUCTION_PAIRED_REPORT', JSON.stringify({
    baselineScale1: aggregate(baseline),
    interventionScale2: aggregate(doubled),
    pairedBirthDelta: doubled.reduce((sum,row,i)=>sum + row.births - baseline[i].births,0),
    pairedSeedsImprovedFirstLoss: doubled.filter((row,i) =>
      (row.firstLossTick ?? 2400) > (baseline[i].firstLossTick ?? 2400)).length,
    pairedSeedsRetainingMoreGroups: doubled.filter((row,i) =>
      Number(row.allGroupsSurvive) > Number(baseline[i].allGroupsSurvive)).length
  }));
});
