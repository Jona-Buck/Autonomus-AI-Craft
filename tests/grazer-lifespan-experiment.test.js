import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, options = {}, horizon = 2400) {
  let births = 0;
  const pond = new Pond(seed, { ...options, observer(event) {
    if (event.kind === 'reproduction' && event.type === 'grazer') births++;
  }});
  let firstLoss = null;
  for (let tick = 0; tick < horizon && pond.organisms.length; tick++) {
    pond.step();
    const counts = pond.counts();
    if (!firstLoss && Object.values(counts).some(n => n === 0)) firstLoss = pond.tick;
  }
  const final = pond.counts();
  return { births, firstLoss, extinction: pond.organisms.length ? null : pond.tick,
    retainsAll: Object.values(final).every(n => n > 0), final };
}

test('isolated grazer lifespan experiment: default versus 2x lifespan', { timeout: 300000 }, () => {
  const baseline = [], extended = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(run(seed));
    extended.push(run(seed, { grazerLifespanScale: 2 }));
  }
  const median = values => {
    const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
    return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  };
  const summarize = rows => ({
    seeds: rows.length,
    successfulGrazerBirths: rows.reduce((sum,row)=>sum+row.births,0),
    seedsRetainingAllGroupsAtHorizon: rows.filter(row=>row.retainsAll).length,
    fullExtinctions: rows.filter(row=>row.extinction !== null).length,
    medianFirstGroupLossTick: median(rows.map(row=>row.firstLoss)),
    medianExtinctionTick: median(rows.map(row=>row.extinction)),
    medianFinalProducerCount: median(rows.map(row=>row.final.producer)),
    medianFinalGrazerCount: median(rows.map(row=>row.final.grazer)),
    medianFinalDecomposerCount: median(rows.map(row=>row.final.decomposer))
  });
  console.log('PAIRED_GRAZER_LIFESPAN_EXPERIMENT', JSON.stringify({
    horizon: 2400, baseline: summarize(baseline), lifespan2x: summarize(extended)
  }));
  assert.equal(run(77).extinction, run(77, { grazerLifespanScale: 1 }).extinction,
    'explicit lifespan scale 1 must preserve default behavior');
});
