import test from 'node:test';
import { Pond } from '../src/simulation.js';

function snapshot(pond) {
  return JSON.stringify({tick:pond.tick,history:pond.history,organisms:pond.organisms,
    nutrients:pond.nutrients,water:pond.water,detritus:pond.detritus});
}

test('producer reproduction diagnostics preserve trajectories and quantify recruitment', { timeout: 300000 }, () => {
  for (let seed=1; seed<=10; seed++) {
    const plain=new Pond(seed), observed=new Pond(seed,{observer:()=>{}});
    for(let i=0;i<600;i++){plain.step();observed.step();}
    if(snapshot(plain)!==snapshot(observed))
      throw new Error(`Observer changed producer trajectory for seed ${seed}`);
  }

  const totals={seeds:100,ticks:2400,producerBirths:0,eligibleChecks:0,
    successfulChecks:0,energyAtChecks:[],checksBySeed:[],producerDeaths:0};
  for(let seed=1;seed<=100;seed++){
    let checks=0, successes=0, births=0, deaths=0;
    const pond=new Pond(seed,{observer:event=>{
      if(event.kind==='birth'&&event.tick>0&&event.type==='producer') births++;
      if(event.kind==='death'&&event.type==='producer') deaths++;
      if(event.kind==='producer-reproduction-check'){
        checks++;totals.eligibleChecks++;totals.energyAtChecks.push(event.energy);
        if(event.success){successes++;totals.successfulChecks++;}
      }
    }});
    for(let tick=0;tick<2400&&pond.organisms.length;tick++) pond.step();
    totals.producerBirths+=births;totals.producerDeaths+=deaths;
    totals.checksBySeed.push({seed,checks,successes,births,deaths,
      finalProducers:pond.counts().producer,finalGrazers:pond.counts().grazer});
  }
  const sorted=[...totals.energyAtChecks].sort((a,b)=>a-b);
  const median=sorted.length?sorted[Math.floor((sorted.length-1)/2)]:null;
  console.log('PRODUCER_RECRUITMENT_DIAGNOSTICS',JSON.stringify({
    ...totals,energyAtEligibleCheckMedian:median,
    seedsWithEligibleChecks:totals.checksBySeed.filter(x=>x.checks>0).length,
    seedsWithProducerBirths:totals.checksBySeed.filter(x=>x.births>0).length
  }));
  if(totals.successfulChecks>totals.eligibleChecks)
    throw new Error('Successful producer checks exceed eligible checks');
});
