import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, options = {}, horizon = 2400) {
  let births = 0, feedEvents = 0;
  const pond = new Pond(seed, { ...options, observer(event) {
    if (event.kind === 'reproduction' && event.type === 'grazer') births++;
    if (event.kind === 'feed' && event.type === 'grazer') feedEvents++;
  }});
  let firstLoss = null;
  for (let tick = 0; tick < horizon && pond.organisms.length; tick++) {
    pond.step();
    const counts = pond.counts();
    if (!firstLoss && Object.values(counts).some(n => n === 0)) firstLoss = pond.tick;
  }
  const final = pond.counts();
  return { births, feedEvents, firstLoss, extinction: pond.organisms.length ? null : pond.tick,
    retainsAll: Object.values(final).every(n => n > 0), final };
}

test('isolated feeding-radius experiment: baseline versus 1.25x radius', { timeout: 300000 }, () => {
  const baseline = [], radius125 = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(run(seed));
    radius125.push(run(seed, { feedingRadiusScale: 1.25 }));
  }
  const median = values => {
    const sorted = values.filter(Number.isFinite).sort((a,b)=>a-b);
    return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  };
  const summarize = rows => ({
    seeds: rows.length,
    totalGrazerBirths: rows.reduce((sum,row)=>sum+row.births,0),
    medianFeedEvents: median(rows.map(row=>row.feedEvents)),
    seedsRetainingAllGroupsAtHorizon: rows.filter(row=>row.retainsAll).length,
    fullExtinctions: rows.filter(row=>row.extinction !== null).length,
    medianFirstGroupLossTick: median(rows.map(row=>row.firstLoss)),
    medianExtinctionTick: median(rows.map(row=>row.extinction)),
    medianFinalProducerCount: median(rows.map(row=>row.final.producer)),
    medianFinalGrazerCount: median(rows.map(row=>row.final.grazer))
  });
  console.log('PAIRED_GRAZER_RADIUS_125_EXPERIMENT', JSON.stringify({
    horizon: 2400, baseline: summarize(baseline), radius125: summarize(radius125)
  }));
  assert.equal(run(77).extinction, run(77, { feedingRadiusScale: 1 }).extinction,
    'explicit radius scale 1 must preserve default behavior');
});
