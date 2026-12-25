import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, feedingRadiusScale, horizon=2400) {
  let feeds=0, births=0, intake=0;
  let firstLoss=null;
  const pond=new Pond(seed,{feedingRadiusScale,observer:event=>{
    if(event.kind==='feed'&&event.type==='grazer'){feeds++;intake+=event.intake;}
    if(event.kind==='reproduction'&&event.type==='grazer') births++;
  }});
  for(let i=0;i<horizon&&pond.organisms.length;i++){
    pond.step();
    const counts=pond.counts();
    if(!firstLoss&&(counts.producer===0||counts.grazer===0||counts.decomposer===0))
      firstLoss={tick:pond.tick,...counts};
  }
  return {
    seed,feeds,births,intake,
    firstLoss,
    extinctionTick:pond.tick,
    final:pond.counts(),
    producerEnergyAtEnd:pond.organisms.filter(o=>o.type==='producer').reduce((s,o)=>s+o.energy,0)
  };
}
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)/2)]??null;
};
const summarize=rows=>({
  seeds:rows.length,
  medianFeedEvents:median(rows.map(x=>x.feeds)),
  totalGrazerBirths:rows.reduce((s,x)=>s+x.births,0),
  totalGrazerIntake:Number(rows.reduce((s,x)=>s+x.intake,0).toFixed(6)),
  seedsRetainingAllGroupsAtHorizon:rows.filter(x=>Object.values(x.final).every(n=>n>0)).length,
  medianFirstGroupLossTick:median(rows.map(x=>x.firstLoss?.tick??2400)),
  medianExtinctionTick:median(rows.map(x=>x.extinctionTick)),
  fullExtinctions:rows.filter(x=>Object.values(x.final).every(n=>n===0)).length,
  medianProducerEnergyAtEnd:median(rows.map(x=>x.producerEnergyAtEnd))
});

test('isolated feeding-radius-only experiment: baseline versus 2x radius', {timeout:300000},()=>{
  const baseline=[], doubled=[];
  for(let seed=1;seed<=100;seed++){
    baseline.push(run(seed,1));
    doubled.push(run(seed,2));
  }
  console.log('PAIRED_FEEDING_RADIUS_2X_EXPERIMENT',JSON.stringify({
    horizon:2400,baseline:summarize(baseline),radius2x:summarize(doubled)
  }));

  for(let seed=1;seed<=10;seed++){
    const implicitDefault=new Pond(seed);
    const explicitDefault=new Pond(seed,{feedingRadiusScale:1});
    for(let tick=0;tick<200;tick++){implicitDefault.step();explicitDefault.step();}
    assert.deepEqual(explicitDefault.organisms,implicitDefault.organisms);
    assert.deepEqual(explicitDefault.counts(),implicitDefault.counts());
  }
});
