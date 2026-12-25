import test from 'node:test';
import { Pond } from '../src/simulation.js';

const checkpoints = [60, 120, 180, 240, 300, 420, 600, 900, 1200];
const median = values => {
  const sorted = [...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)/2)] ?? 0;
};

function trajectory(seed, options = {}) {
  const samples = new Map();
  const pond = new Pond(seed, options);
  for (let tick = 1; tick <= checkpoints.at(-1); tick++) {
    if (!pond.organisms.length) break;
    pond.step();
    if (checkpoints.includes(tick)) {
      const producers = pond.organisms.filter(o=>o.type==='producer');
      const grazers = pond.organisms.filter(o=>o.type==='grazer');
      samples.set(tick, {
        producerCount: producers.length,
        producerEnergy: producers.reduce((sum,o)=>sum+o.energy,0),
        grazerCount: grazers.length,
        grazerEnergy: grazers.reduce((sum,o)=>sum+o.energy,0)
      });
    }
  }
  return samples;
}

function summarize(rows) {
  return checkpoints.map(tick => {
    const atTick = rows.map(row=>row.get(tick)).filter(Boolean);
    return {
      tick,
      observedSeeds: atTick.length,
      producerCountMedian: median(atTick.map(x=>x.producerCount)),
      producerEnergyMedian: Number(median(atTick.map(x=>x.producerEnergy)).toFixed(4)),
      grazerCountMedian: median(atTick.map(x=>x.grazerCount)),
      grazerEnergyMedian: Number(median(atTick.map(x=>x.grazerEnergy)).toFixed(4))
    };
  });
}

test('diagnostic: locate producer depletion relative to grazer disappearance under half starvation cost', () => {
  const baseline = [], halfCost = [];
  for (let seed=1; seed<=100; seed++) {
    baseline.push(trajectory(seed));
    halfCost.push(trajectory(seed,{grazerStarvationScale:0.5}));
  }
  const report = {
    seeds: 100,
    baseline: summarize(baseline),
    halfStarvationCost: summarize(halfCost)
  };
  console.log('PRODUCER_GRAZER_TRAJECTORY_DIAGNOSTIC', JSON.stringify(report));
});
