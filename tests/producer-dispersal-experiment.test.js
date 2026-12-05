import test from 'node:test';
import { Pond } from '../src/simulation.js';

function run(seed, producerDispersalScale) {
  let producerBirths = 0, grazerBirths = 0, grazerTicks = 0, grazerOpportunityTicks = 0;
  let firstGrazerLoss = null, extinctionTick = null;
  const pond = new Pond(seed, {
    producerDispersalScale,
    observer: event => {
      if (event.kind === 'birth' && event.tick > 0) {
        if (event.type === 'producer') producerBirths++;
        if (event.type === 'grazer') grazerBirths++;
      }
    }
  });
  const timeline = [];
  for (let tick = 0; tick < 2400 && pond.organisms.length; tick++) {
    const producers = pond.organisms.filter(o => o.type === 'producer');
    const grazers = pond.organisms.filter(o => o.type === 'grazer');
    for (const g of grazers) {
      grazerTicks++;
      if (producers.some(p => p.energy > 0 && (p.x-g.x)**2 + (p.y-g.y)**2 < .003))
        grazerOpportunityTicks++;
    }
    pond.step();
    const counts = pond.counts();
    if (firstGrazerLoss === null && counts.grazer === 0) firstGrazerLoss = pond.tick;
    if (pond.organisms.length === 0) extinctionTick = pond.tick;
    if (pond.tick % 120 === 0) {
      const occupied = new Set(pond.organisms.filter(o=>o.type==='producer')
        .map(p => Math.min(9,Math.floor(p.x*10))+','+Math.min(9,Math.floor(p.y*10))));
      timeline.push({tick:pond.tick,...counts,producerOccupiedCells:occupied.size});
    }
  }
  return {seed,producerBirths,grazerBirths,grazerTicks,
    grazerOpportunityFraction:grazerOpportunityTicks/Math.max(1,grazerTicks),
    firstGrazerLoss,extinctionTick,finalCounts:pond.counts(),timeline};
}

function median(values) {
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)/2)] ?? null;
}

test('producer offspring dispersal is evaluated as one isolated paired-seed intervention',{timeout:300000},()=>{
  // The default must remain exactly equivalent to an explicit scale of 1.
  for(let seed=1;seed<=5;seed++){
    const implicit=new Pond(seed), explicit=new Pond(seed,{producerDispersalScale:1});
    for(let i=0;i<240;i++){implicit.step();explicit.step();}
    if(JSON.stringify(implicit.history)!==JSON.stringify(explicit.history) ||
       JSON.stringify(implicit.organisms)!==JSON.stringify(explicit.organisms))
      throw new Error('Default producer dispersal changed the baseline trajectory');
  }

  const baseline=[], dispersed=[];
  for(let seed=1;seed<=100;seed++){
    baseline.push(run(seed,1));
    dispersed.push(run(seed,2));
  }
  const summarize=rows=>({
    producerBirthsMedian:median(rows.map(x=>x.producerBirths)),
    grazerBirthsTotal:rows.reduce((n,x)=>n+x.grazerBirths,0),
    grazerOpportunityFractionMedian:median(rows.map(x=>x.grazerOpportunityFraction)),
    firstGrazerLossMedian:median(rows.filter(x=>x.firstGrazerLoss!==null).map(x=>x.firstGrazerLoss)),
    extinctionMedian:median(rows.filter(x=>x.extinctionTick!==null).map(x=>x.extinctionTick)),
    fullExtinctions:rows.filter(x=>x.finalCounts.producer+x.finalCounts.grazer+x.finalCounts.decomposer===0).length,
    horizonSurvivors:rows.filter(x=>x.finalCounts.producer+x.finalCounts.grazer+x.finalCounts.decomposer>0).length
  });
  const report={seeds:100,horizon:2400,baseline:summarize(baseline),doubleProducerOffspringDispersal:summarize(dispersed),
    sampleTimeline:{baseline:baseline[0].timeline,dispersed:dispersed[0].timeline}};
  console.log('PRODUCER_DISPERSAL_PAIRED_EXPERIMENT',JSON.stringify(report));
  if(report.baseline.fullExtinctions<0||report.doubleProducerOffspringDispersal.fullExtinctions<0)
    throw new Error('Invalid extinction count');
});
