import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, options = {}) {
  let firstLoss = null, extinctionTick = null, births = 0;
  const pond = new Pond(seed, { ...options, observer: event => {
    if (event.kind === 'birth' && event.type === 'grazer' && event.parentId !== null) births++;
  }});
  for (let tick = 1; tick <= 2400 && pond.organisms.length; tick++) {
    pond.step();
    const counts = pond.counts();
    if (firstLoss === null && Object.values(counts).some(n => n === 0)) firstLoss = tick;
    if (pond.organisms.length === 0) extinctionTick = tick;
  }
  return { births, firstLoss, extinctionTick, counts: pond.counts(), producerEnergy: pond.organisms.filter(o=>o.type==='producer').reduce((s,o)=>s+o.energy,0) };
}

test('starvation-cost-only paired-seed experiment: baseline versus half grazer loss', () => {
  const baseline = [], halfLoss = [];
  for (let seed = 1; seed <= 100; seed++) {
    baseline.push(run(seed));
    halfLoss.push(run(seed, { grazerStarvationScale: 0.5 }));
  }
  const median = values => {
    const sorted = [...values].sort((a,b)=>a-b);
    return sorted.length ? sorted[Math.floor((sorted.length-1)/2)] : null;
  };
  const summarize = rows => ({
    seeds: rows.length,
    totalGrazerBirths: rows.reduce((s,r)=>s+r.births,0),
    seedsWithAllGroupsAtHorizon: rows.filter(r=>Object.values(r.counts).every(n=>n>0)).length,
    medianFirstGroupLoss: median(rows.map(r=>r.firstLoss ?? 2400)),
    medianExtinctionTick: median(rows.map(r=>r.extinctionTick ?? 2400)),
    fullExtinctions: rows.filter(r=>r.extinctionTick !== null).length,
    medianProducerEnergyAtEnd: median(rows.map(r=>r.producerEnergy))
  });
  const result = { horizon:2400, baseline:summarize(baseline), starvationCostHalf:summarize(halfLoss) };
  console.log('PAIRED_GRAZER_STARVATION_EXPERIMENT', JSON.stringify(result));
  assert.equal(run(17).counts.grazer, run(17,{grazerStarvationScale:1}).counts.grazer);
  assert.deepEqual(run(17), run(17,{grazerStarvationScale:1}));
  assert.equal(run(23).births, run(23,{grazerStarvationScale:1}).births);
});
