import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

test('grazer energy flow is reported by life-cycle window across paired conditions', () => {
  const conditions = [
    { name: 'baseline', options: {} },
    { name: 'producer-growth-2x', options: { producerGrowthScale: 2 } }
  ];
  const windows = [[1,60],[61,120],[121,180],[181,240],[241,360],[361,600],[601,1200]];
  const output = {};
  for (const condition of conditions) {
    const rows = windows.map(([from,to]) => ({
      from,to,grazerTicks:0,feedEvents:0,noFoodEvents:0,
      assimilatedEnergy:0,producerIntake:0,eligibleChecks:0,
      successfulBirths:0,activeGrazerPopulationAtEnd:[],
      meanEnergyAfterFeed:[],meanEnergyAfterNoFood:[]
    }));
    for (let seed=1; seed<=100; seed++) {
      const rowFor = tick => rows.find(row=>tick>=row.from&&tick<=row.to);
      const pond = new Pond(seed, { ...condition.options, observer:event => {
        if (event.type !== 'grazer') return;
        const row = rowFor(event.tick);
        if (!row) return;
        if (event.kind === 'feed') {
          row.feedEvents++;
          row.assimilatedEnergy += event.assimilated;
          row.producerIntake += event.intake;
          row.meanEnergyAfterFeed.push(event.energyAfter);
        } else if (event.kind === 'no-food') {
          row.noFoodEvents++;
          row.meanEnergyAfterNoFood.push(event.energyAfter);
        } else if (event.kind === 'reproduction-check' && event.eligible) {
          row.eligibleChecks++;
        } else if (event.kind === 'reproduction') {
          row.successfulBirths++;
        }
      }});
      for (let tick=1; tick<=1200 && pond.organisms.length; tick++) {
        const before = pond.organisms.filter(o=>o.type==='grazer').length;
        pond.step();
        const row = rowFor(tick);
        if (row) row.grazerTicks += before;
        if (windows.some(([,to])=>to===tick)) {
          const checkpoint = rows.find(r=>r.to===tick);
          if (checkpoint) checkpoint.activeGrazerPopulationAtEnd.push(pond.counts().grazer);
        }
      }
    }
    output[condition.name] = rows.map(row=>({
      window: `${row.from}-${row.to}`,
      grazerTicks:row.grazerTicks,
      feedEvents:row.feedEvents,
      feedRate:row.feedEvents/(row.grazerTicks||1),
      noFoodEvents:row.noFoodEvents,
      noFoodRate:row.noFoodEvents/(row.grazerTicks||1),
      assimilatedEnergy:row.assimilatedEnergy,
      assimilatedPerGrazerTick:row.assimilatedEnergy/(row.grazerTicks||1),
      producerIntake:row.producerIntake,
      eligibleChecks:row.eligibleChecks,
      successfulBirths:row.successfulBirths,
      medianGrazerPopulationAtEnd:row.activeGrazerPopulationAtEnd.length
        ? [...row.activeGrazerPopulationAtEnd].sort((a,b)=>a-b)[Math.floor((row.activeGrazerPopulationAtEnd.length-1)/2)]
        : null
    }));
  }
  assert.equal(Object.keys(output).length,2);
  assert.equal(output.baseline.length,windows.length);
  console.log('GRAZER_ENERGY_WINDOW_DIAGNOSTICS',JSON.stringify(output));
});
