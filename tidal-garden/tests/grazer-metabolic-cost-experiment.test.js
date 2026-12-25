import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, options = {}, horizon = 2400) {
  const pond = new Pond(seed, options);
  const initial = pond.counts();
  let firstGroupLoss = null;
  let grazerBirths = 0;
  pond.observer = event => {
    if (event.kind === 'reproduction' && event.type === 'grazer') grazerBirths++;
  };
  for (let tick = 0; tick < horizon && pond.organisms.length; tick++) {
    pond.step();
    const counts = pond.counts();
    if (!firstGroupLoss && Object.values(counts).some(count => count === 0)) {
      firstGroupLoss = { tick: pond.tick, ...counts };
    }
  }
  const final = pond.counts();
  return {
    grazerBirths,
    firstGroupLossTick: firstGroupLoss?.tick ?? null,
    extinctionTick: pond.organisms.length ? null : pond.tick,
    retainsAllGroups: Object.values(final).every(count => count > 0),
    final,
    initial
  };
}

test('isolated grazer starvation-cost experiment: baseline versus 10% metabolic loss', { timeout: 300000 }, () => {
  const baseline = [];
  const lowCost = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(run(seed));
    lowCost.push(run(seed, { grazerStarvationScale: 0.1 }));
  }
  const median = values => {
    const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
    return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  };
  const summarize = rows => ({
    seeds: rows.length,
    totalGrazerBirths: rows.reduce((sum,row)=>sum+row.grazerBirths,0),
    seedsRetainingAllGroupsAtHorizon: rows.filter(row=>row.retainsAllGroups).length,
    fullExtinctions: rows.filter(row=>row.extinctionTick !== null).length,
    medianFirstGroupLossTick: median(rows.map(row=>row.firstGroupLossTick)),
    medianExtinctionTick: median(rows.map(row=>row.extinctionTick)),
    medianFinalProducerCount: median(rows.map(row=>row.final.producer)),
    medianFinalGrazerCount: median(rows.map(row=>row.final.grazer)),
    medianFinalDecomposerCount: median(rows.map(row=>row.final.decomposer))
  });
  const report = { horizon: 2400, baseline: summarize(baseline), starvationCost10Percent: summarize(lowCost) };
  console.log('PAIRED_GRAZER_METABOLIC_COST_EXPERIMENT', JSON.stringify(report));
  assert.equal(run(77).extinctionTick, run(77, { grazerStarvationScale: 1 }).extinctionTick,
    'explicit scale 1 must preserve default behavior');
});
