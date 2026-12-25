import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, producerGrowthScale, horizon=2400) {
  let feedEvents=0, totalIntake=0, grazerBirths=0;
  let producerDeaths=0, grazerDeaths=0, firstGroupLoss=null;
  const pond=new Pond(seed,{producerGrowthScale,observer:event=>{
    if(event.kind==='feed'&&event.type==='grazer'){feedEvents++;totalIntake+=event.intake;}
    if(event.kind==='reproduction'&&event.type==='grazer')grazerBirths++;
    if(event.kind==='death'&&event.type==='producer')producerDeaths++;
    if(event.kind==='death'&&event.type==='grazer')grazerDeaths++;
  }});
  const checkpoints=[];
  for(let tick=1;tick<=horizon&&pond.organisms.length;tick++){
    pond.step();
    const counts=pond.counts();
    if(!firstGroupLoss&&Object.values(counts).some(count=>count===0))
      firstGroupLoss={tick:pond.tick,...counts};
    if(tick%120===0){
      const producers=pond.organisms.filter(o=>o.type==='producer');
      checkpoints.push({
        tick,
        counts,
        producerEnergy:producers.reduce((sum,o)=>sum+o.energy,0),
        nutrients:pond.nutrients
      });
    }
  }
  return {
    seed,producerGrowthScale,feedEvents,totalIntake,grazerBirths,
    producerDeaths,grazerDeaths,firstGroupLoss,
    extinctionTick:pond.tick,final:pond.counts(),checkpoints
  };
}
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)/2)]??null;
};
const summarize=rows=>({
  seeds:rows.length,
  medianFeedEvents:median(rows.map(row=>row.feedEvents)),
  totalGrazerBirths:rows.reduce((sum,row)=>sum+row.grazerBirths,0),
  totalGrazerIntake:Number(rows.reduce((sum,row)=>sum+row.totalIntake,0).toFixed(6)),
  medianProducerDeaths:median(rows.map(row=>row.producerDeaths)),
  medianGrazerDeaths:median(rows.map(row=>row.grazerDeaths)),
  medianFirstGroupLoss:median(rows.map(row=>row.firstGroupLoss?.tick??2400)),
  medianExtinctionTick:median(rows.map(row=>row.extinctionTick)),
  fullExtinctions:rows.filter(row=>Object.values(row.final).every(count=>count===0)).length,
  medianProducerEnergyAtFinalCheckpoint:median(rows.map(row=>row.checkpoints.at(-1)?.producerEnergy??0))
});

test('producer-growth-only paired-seed experiment: baseline versus 2x replenishment', {timeout:300000},()=>{
  const baseline=[], doubled=[];
  for(let seed=1;seed<=100;seed++){
    baseline.push(run(seed,1));
    doubled.push(run(seed,2));
  }
  console.log('PAIRED_PRODUCER_GROWTH_EXPERIMENT',JSON.stringify({
    horizon:2400,baseline:summarize(baseline),growth2x:summarize(doubled),
    medianTimeline:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20].map(index=>{
      const rows=doubled.map(row=>row.checkpoints[index]).filter(Boolean);
      return rows.length?{
        tick:rows[0].tick,
        producerCount:median(rows.map(row=>row.counts.producer)),
        grazerCount:median(rows.map(row=>row.counts.grazer)),
        producerEnergy:median(rows.map(row=>row.producerEnergy)),
        nutrients:median(rows.map(row=>row.nutrients))
      }:null;
    })
  }));
  for(let seed=1;seed<=10;seed++){
    const baselinePond=new Pond(seed);
    const explicitDefault=new Pond(seed,{producerGrowthScale:1});
    for(let tick=0;tick<200;tick++){baselinePond.step();explicitDefault.step();}
    assert.deepEqual(explicitDefault.organisms,baselinePond.organisms);
    assert.deepEqual(explicitDefault.counts(),baselinePond.counts());
  }
});
