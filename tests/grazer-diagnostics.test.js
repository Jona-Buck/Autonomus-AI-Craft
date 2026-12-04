import test from 'node:test';
import assert from 'node:assert/strict';
import {Pond} from '../src/simulation.js';

const percentile=(values,p)=>{
  if(!values.length)return null;
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))];
};
const summarize=values=>({
  count:values.length,
  min:values.length?Math.min(...values):null,
  p25:percentile(values,.25),
  median:percentile(values,.5),
  p75:percentile(values,.75),
  max:values.length?Math.max(...values):null,
  mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null
});

test('100-seed grazer life-history diagnostic reports recruitment and energy bottlenecks',()=>{
  const seedSummaries=[];
  const grazerLives=[];
  for(let seed=1;seed<=100;seed++){
    const individuals=new Map();
    const pond=new Pond(seed,{observer:event=>{
      if(event.kind==='birth'){
        individuals.set(event.id,{
          id:event.id,type:event.type,birthTick:event.tick,feedCount:0,noFoodCount:0,
          intake:0,assimilated:0,reproductionChecks:0,
          successfulReproductions:0,death:null
        });
      }else if(event.type==='grazer'){
        const individual=individuals.get(event.id);
        if(individual){
          if(event.kind==='feed'){
            individual.feedCount++;
            individual.intake+=event.intake;
            individual.assimilated+=event.assimilated;
          }else if(event.kind==='no-food'){
            individual.noFoodCount++;
          }else if(event.kind==='reproduction-check'){
            individual.reproductionChecks++;
          }else if(event.kind==='death'){
            individual.death={tick:event.tick,age:event.age,energy:event.energy,reason:event.reason};
          }
        }
        if(event.kind==='reproduction'&&event.parentId!==null){
          const parent=individuals.get(event.parentId);
          if(parent)parent.successfulReproductions++;
        }
      }
    }});
    let firstGroupLoss=null;
    for(let i=0;i<12000&&pond.organisms.length;i++){
      pond.step();
      const counts=pond.counts();
      if(!firstGroupLoss&&Object.values(counts).some(n=>n===0))
        firstGroupLoss={tick:pond.tick,...counts};
    }
    const grazers=[...individuals.values()].filter(x=>x.type==='grazer');
    grazerLives.push(...grazers);
    seedSummaries.push({seed,firstGroupLoss,extinctionTick:pond.organisms.length?null:pond.tick,counts:pond.counts(),grazerBirths:grazers.length});
  }
  const dead=grazerLives.filter(x=>x.death);
  const totalFeed=grazerLives.reduce((n,x)=>n+x.feedCount,0);
  const totalNoFood=grazerLives.reduce((n,x)=>n+x.noFoodCount,0);
  const report={
    seeds:seedSummaries.length,
    grazerIndividuals:grazerLives.length,
    grazerBirthsPerSeed:summarize(seedSummaries.map(s=>s.grazerBirths)),
    deaths:dead.length,
    ageAtDeath:summarize(dead.map(x=>x.death.age)),
    energyAtDeath:summarize(dead.map(x=>x.death.energy)),
    feedEventsPerLife:summarize(grazerLives.map(x=>x.feedCount)),
    assimilatedEnergyPerLife:summarize(grazerLives.map(x=>x.assimilated)),
    noFoodEventsPerLife:summarize(grazerLives.map(x=>x.noFoodCount)),
    reproductionChecksPerLife:summarize(grazerLives.map(x=>x.reproductionChecks)),
    successfulReproductionsPerLife:summarize(grazerLives.map(x=>x.successfulReproductions)),
    overallFeedToNoFoodRatio:totalFeed/(totalFeed+totalNoFood||1),
    extinctionCount:seedSummaries.filter(s=>s.extinctionTick!==null).length,
    firstLossByGroup:Object.fromEntries(['producer','grazer','decomposer'].map(type=>[
      type,seedSummaries.filter(s=>s.firstGroupLoss&&s.firstGroupLoss[type]===0).length
    ])),
    firstLossTick:summarize(seedSummaries.filter(s=>s.firstGroupLoss).map(s=>s.firstGroupLoss.tick)),
    extinctionTick:summarize(seedSummaries.filter(s=>s.extinctionTick!==null).map(s=>s.extinctionTick))
  };
  assert.equal(report.seeds,100);
  assert.ok(report.grazerIndividuals>0);
  assert.ok(Number.isFinite(report.overallFeedToNoFoodRatio));
  console.log('GRAZER_DIAGNOSTICS',JSON.stringify(report));
});
