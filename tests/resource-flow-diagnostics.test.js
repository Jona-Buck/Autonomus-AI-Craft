import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const median = values => {
  const sorted = [...values].sort((a,b) => a-b);
  return sorted.length ? sorted[Math.floor(sorted.length/2)] : null;
};
const snapshot = pond => {
  const counts = pond.counts();
  const energy = { producer: 0, grazer: 0, decomposer: 0 };
  for (const organism of pond.organisms) energy[organism.type] += organism.energy;
  return { tick: pond.tick, counts, energy, nutrients: pond.nutrients, water: pond.water, detritus: pond.detritus };
};

test('resource-flow diagnostics describe the first-collapse window without changing model rules', { timeout: 300000 }, () => {
  const rows = [];
  for (let seed = 1; seed <= 100; seed++) {
    const events = [];
    const pond = new Pond(seed, { observer: event => events.push(event) });
    const checkpoints = new Map();
    let firstLoss = null;
    for (let tick = 0; tick < 400 && pond.organisms.length; tick++) {
      pond.step();
      if ([120, 146, 160, 180, 200, 220, 240, 280, 320, 400].includes(pond.tick)) {
        checkpoints.set(pond.tick, snapshot(pond));
      }
      const counts = pond.counts();
      if (!firstLoss && (!counts.producer || !counts.grazer || !counts.decomposer)) {
        firstLoss = { tick: pond.tick, ...counts };
      }
    }
    const feeding = events.filter(e => e.kind === 'feed');
    const deaths = events.filter(e => e.kind === 'death');
    rows.push({
      seed, firstLoss, extinctionTick: pond.tick,
      checkpoints: Object.fromEntries(checkpoints),
      feedEvents: feeding.length,
      assimilated: feeding.reduce((sum,e) => sum + e.assimilated, 0),
      producerDeaths: deaths.filter(e => e.type === 'producer').length,
      grazerDeaths: deaths.filter(e => e.type === 'grazer').length,
      decomposerDeaths: deaths.filter(e => e.type === 'decomposer').length
    });
  }

  for (const row of rows) {
    for (const point of Object.values(row.checkpoints)) {
      for (const value of [point.nutrients, point.water, point.detritus, ...Object.values(point.energy)]) {
        assert.ok(Number.isFinite(value), `non-finite resource snapshot for seed ${row.seed}`);
      }
    }
  }

  const report = {};
  for (const tick of [120,146,160,180,200,220,240,280,320,400]) {
    const points = rows.map(row => row.checkpoints[tick]).filter(Boolean);
    if (!points.length) continue;
    report[tick] = {
      sampledSeeds: points.length,
      medianCounts: Object.fromEntries(['producer','grazer','decomposer'].map(type => [type, median(points.map(p => p.counts[type]))])),
      medianEnergy: Object.fromEntries(['producer','grazer','decomposer'].map(type => [type, median(points.map(p => p.energy[type]))])),
      medianNutrients: median(points.map(p => p.nutrients)),
      medianWater: median(points.map(p => p.water)),
      medianDetritus: median(points.map(p => p.detritus))
    };
  }
  console.log('RESOURCE_FLOW_REPORT', JSON.stringify({
    checkpoints: report,
    firstLossTickMedian: median(rows.filter(r => r.firstLoss).map(r => r.firstLoss.tick)),
    firstLossGroups: {
      producer: rows.filter(r => r.firstLoss?.producer === 0).length,
      grazer: rows.filter(r => r.firstLoss?.grazer === 0).length,
      decomposer: rows.filter(r => r.firstLoss?.decomposer === 0).length
    },
    extinctionTickMedian: median(rows.map(r => r.extinctionTick)),
    medianFeedEvents: median(rows.map(r => r.feedEvents)),
    medianAssimilatedEnergy: median(rows.map(r => r.assimilated)),
    medianDeaths: {
      producer: median(rows.map(r => r.producerDeaths)),
      grazer: median(rows.map(r => r.grazerDeaths)),
      decomposer: median(rows.map(r => r.decomposerDeaths))
    }
  }));
});
