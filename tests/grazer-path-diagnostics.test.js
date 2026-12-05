import test from 'node:test';
import { Pond } from '../src/simulation.js';

const quantile=(values,p)=>{
  if(!values.length)return null;
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)*p)];
};
const summarize=values=>({count:values.length,p10:quantile(values,.1),median:quantile(values,.5),
  p90:quantile(values,.9),mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null});

test('grazer spatial access and complete lifetime path diagnostics across 100 baseline seeds',{timeout:300000},()=>{
  const lives=[];
  let grazerTicks=0, geometricRangeTicks=0, energyAvailableTicks=0;
  let geometricProducerOpportunities=0, availableProducerOpportunities=0;
  for(let seed=1;seed<=100;seed++){
    const current=new Map(), before=new Map();
    const pond=new Pond(seed,{observer:event=>{
      if(event.kind==='birth'&&event.type==='grazer'){
        current.set(event.id,{id:event.id,seed,pathLength:0,uniqueConsumed:new Set(),consumedVisits:new Map(),
          feedEvents:0,noFoodTicks:0,geometricRangeTicks:0,positiveRangeTicks:0,nearestDistances:[],
          boundaryTicks:0,death:null});
      }else if(event.type==='grazer'){
        const life=current.get(event.id);
        if(!life)return;
        if(event.kind==='feed'){
          life.feedEvents++;
          life.uniqueConsumed.add(event.foodId);
          life.consumedVisits.set(event.foodId,(life.consumedVisits.get(event.foodId)||0)+1);
        }else if(event.kind==='no-food')life.noFoodTicks++;
        else if(event.kind==='death'){
          const old=before.get(event.id);
          if(old&&Number.isFinite(event.x)&&Number.isFinite(event.y))
            life.pathLength+=Math.hypot(event.x-old.x,event.y-old.y);
          life.death={tick:event.tick,age:event.age,reason:event.reason};
        }
      }
    }});
    for(let tick=0;tick<2400&&pond.organisms.length;tick++){
      const producers=pond.organisms.filter(o=>o.type==='producer');
      const grazers=pond.organisms.filter(o=>o.type==='grazer');
      before.clear();
      for(const g of grazers){
        before.set(g.id,{x:g.x,y:g.y});
        const life=current.get(g.id); if(!life)continue;
        grazerTicks++;
        let geometric=0,available=0,nearest=Infinity;
        for(const p of producers){
          const d2=(p.x-g.x)**2+(p.y-g.y)**2;
          nearest=Math.min(nearest,Math.sqrt(d2));
          if(d2<.003){geometric++;if(p.energy>0)available++;}
        }
        life.geometricRangeTicks+=geometric>0?1:0;
        life.positiveRangeTicks+=available>0?1:0;
        if(Number.isFinite(nearest))life.nearestDistances.push(nearest);
        if(geometric){geometricRangeTicks++;geometricProducerOpportunities+=geometric;}
        if(available){energyAvailableTicks++;availableProducerOpportunities+=available;}
      }
      pond.step();
      const alive=new Set(pond.organisms.map(o=>o.id));
      for(const g of pond.organisms){
        if(g.type!=='grazer')continue;
        const old=before.get(g.id),life=current.get(g.id);
        if(!old||!life)continue;
        life.pathLength+=Math.hypot(g.x-old.x,g.y-old.y);
        if(g.x<=.025||g.x>=.975||g.y<=.04||g.y>=.96)life.boundaryTicks++;
      }
      // Death-tick movement is added from the death event above; survivors are added here.
      for(const [id,life] of current) if(!alive.has(id)&&!life.death) {
        // A missing individual without a death event is not silently assigned a path segment.
      }
    }
    lives.push(...current.values());
  }
  const dead=lives.filter(x=>x.death);
  const visits=[...lives.flatMap(x=>[...x.consumedVisits.values()])];
  const repeated=lives.filter(x=>[...x.consumedVisits.values()].some(n=>n>1)).length;
  const report={
    seeds:100,grazerTicks,individuals:lives.length,deadGrazers:dead.length,
    completePathLength: summarize(dead.map(x=>x.pathLength)),
    uniqueActuallyConsumedProducersPerLife:summarize(dead.map(x=>x.uniqueConsumed.size)),
    feedEventsPerLife:summarize(dead.map(x=>x.feedEvents)),
    nearestProducerDistancePerGrazerTick:summarize(lives.flatMap(x=>x.nearestDistances)),
    grazerTicksWithAnyProducerInGeometricRange:geometricRangeTicks,
    fractionGrazerTicksWithAnyProducerInGeometricRange:geometricRangeTicks/Math.max(1,grazerTicks),
    grazerTicksWithAnyPositiveEnergyProducer:energyAvailableTicks,
    fractionGrazerTicksWithPositiveEnergyProducer:energyAvailableTicks/Math.max(1,grazerTicks),
    totalGeometricProducerOpportunities:geometricProducerOpportunities,
    totalPositiveEnergyProducerOpportunities:availableProducerOpportunities,
    consumedProducerVisitCounts:summarize(visits),
    fractionLivesRevisitingConsumedProducer:repeated/Math.max(1,dead.length)
  };
  console.log('GRAZER_SPATIAL_ACCESS_DIAGNOSTICS',JSON.stringify(report));
  assertDiagnostic(report);
});

function assertDiagnostic(report){
  if(report.individuals===0||report.grazerTicks===0)throw new Error('No grazer observations collected');
  if(report.fractionGrazerTicksWithAnyPositiveEnergyProducer>report.fractionGrazerTicksWithAnyProducerInGeometricRange)
    throw new Error('Positive-energy opportunities cannot exceed geometric opportunities');
});
