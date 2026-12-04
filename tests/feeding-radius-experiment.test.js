import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function run(seed, feedingRadiusScale, horizon=2400) {
  let feeds=0, births=0, intake=0, firstLoss=null, producerEnergyAtEnd=0;
  const pond=new Pond(seed,{feedingRadiusScale,observer:event=>{
    if(event.kind==='feed'&&event.type==='grazer'){feeds++;intake+=event.intake;}
    if(event.kind==='reproduction'&&event.type==='grazer') births++;
  }});
  for(let i=0;i<horizon&&pond.organisms.length;i++){
    pond.step();
    const c=pond.counts();
    if(!firstLoss&&(c.producer===0||c.grazer===0||c.decomposer===0))
      firstLoss={tick:pond.tick,...c};
  }
  producerEnergyAtEnd=pond.organisms.filter(o=>o.type==='producer').reduce((s,o)=>s+o.energy,0);
  return {seed,feedingRadiusScale,feeds,births,intake,firstLoss,extinctionTick:pond.tick,final:pond.counts(),producerEnergyAtEnd};
}
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return a[Math.floor((a.length-1)/2)]??null;};
test('feeding-radius-only paired-seed experiment: baseline versus 2x radius', {timeout:300000},()=>{
  const baseline=[], doubled=[];
  for(let seed=1;seed<=100;seed++){
    baseline.push(run(seed,1));
    doubled.push(run(seed,2));
  }
  const summarize=rows=>({
    seeds:rows.length,
    medianFeedEvents:median(rows.map(x=>x.feeds)),
    totalGrazerBirths:rows.reduce((s,x)=>s+x.births,0),
    totalGrazerIntake:Number(rows.reduce((s,x)=>s+x.intake,0).toFixed(6)),
    seedsWithAllGroupsAtHorizon:rows.filter(x=>Object.values(x.final).every(n=>n>0)).length,
    medianFirstGroupLoss:median(rows.map(x=>x.firstLoss?.tick??2400)),
    medianExtinctionTick:median(rows.map(x=>x.extinctionTick)),
    fullExtinctions:rows.filter(x=>Object.values(x.final).every(n=>n===0)).length,
    medianProducerEnergyAtEnd:median(rows.map(x=>x.producerEnergyAtEnd))
  });
  console.log('PAIRED_FEEDING_RADIUS_EXPERIMENT',JSON.stringify({horizon:2400,baseline:summarize(baseline),radius2x:summarize(doubled)}));
  for(let seed=1;seed<=10;seed++){
    const a=new Pond(seed),b=new Pond(seed,{feedingRadiusScale:1});
    for(let i=0;i<200;i++){a.step();b.step();}
    assert.deepEqual(b.organisms,a.organisms);
    assert.deepEqual(b.counts(),a.counts());
  }
});
