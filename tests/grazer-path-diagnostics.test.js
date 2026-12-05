import test from 'node:test';
import { Pond } from '../src/simulation.js';

const quantile=(values,p)=>{
  if(!values.length)return null;
  const sorted=[...values].sort((a,b)=>a-b);
  return sorted[Math.floor((sorted.length-1)*p)];
};

test('grazer path and prey-revisit diagnostics across paired baseline seeds', {timeout:300000},()=>{
  const lives=[];
  const seedRows=[];
  for(let seed=1;seed<=100;seed++){
    const current=new Map();
    const pond=new Pond(seed,{observer:event=>{
      if(event.kind==='birth'&&event.type==='grazer'){
        current.set(event.id,{id:event.id,seed,start:{x:null,y:null},pathLength:0,
          uniquePrey:new Set(),preyVisits:new Map(),feedEvents:0,noFoodTicks:0,
          nearestDistances:[],boundaryTicks:0,death:null});
      }else if(event.type==='grazer'){
        const life=current.get(event.id);
        if(!life)return;
        if(event.kind==='feed'){
          life.feedEvents++;
          life.uniquePrey.add(event.foodId);
          life.preyVisits.set(event.foodId,(life.preyVisits.get(event.foodId)||0)+1);
        }else if(event.kind==='no-food')life.noFoodTicks++;
        else if(event.kind==='death')life.death={tick:event.tick,age:event.age,reason:event.reason};
      }
    }});
    for(let tick=0;tick<2400&&pond.organisms.length;tick++){
      const producers=pond.organisms.filter(o=>o.type==='producer'&&o.energy>0);
      const grazers=pond.organisms.filter(o=>o.type==='grazer');
      const before=new Map(grazers.map(g=>[g.id,{x:g.x,y:g.y}]));
      for(const g of grazers){
        const life=current.get(g.id);
        if(!life)continue;
        if(life.start.x===null)life.start={x:g.x,y:g.y};
        if(producers.length){
          let nearest=Infinity;
          for(const p of producers)nearest=Math.min(nearest,Math.hypot(p.x-g.x,p.y-g.y));
          life.nearestDistances.push(nearest);
        }
      }
      pond.step();
      for(const g of pond.organisms){
        if(g.type!=='grazer')continue;
        const old=before.get(g.id),life=current.get(g.id);
        if(!old||!life)continue;
        const dx=g.x-old.x,dy=g.y-old.y;
        life.pathLength+=Math.hypot(dx,dy);
        if(g.x<=.025||g.x>=.975||g.y<=.04||g.y>=.96)life.boundaryTicks++;
      }
    }
    const rowLives=[...current.values()];
    lives.push(...rowLives);
    const dead=rowLives.filter(x=>x.death);
    seedRows.push({seed,individuals:rowLives.length,feedEvents:rowLives.reduce((s,x)=>s+x.feedEvents,0),
      uniquePreyTotal:rowLives.reduce((s,x)=>s+x.uniquePrey.size,0),
      deaths:dead.length,extinct:pond.organisms.length===0,final:pond.counts()});
  }
  const summarize=values=>({count:values.length,p10:quantile(values,.1),median:quantile(values,.5),
    p90:quantile(values,.9),mean:values.length?values.reduce((a,b)=>a+b,0)/values.length:null});
  const dead=lives.filter(x=>x.death);
  const allVisits=[...lives.flatMap(x=>[...x.preyVisits.values()])];
  const repeatedVisits=lives.filter(x=>[...x.preyVisits.values()].some(n=>n>1)).length;
  const report={
    seeds:100,individuals:lives.length,deadGrazers:dead.length,
    pathLength:summarize(dead.map(x=>x.pathLength)),
    uniquePreyPerLife:summarize(dead.map(x=>x.uniquePrey.size)),
    feedEventsPerLife:summarize(dead.map(x=>x.feedEvents)),
    nearestLiveProducerDistancePerTick:summarize(lives.flatMap(x=>x.nearestDistances)),
    boundaryTicksPerLife:summarize(dead.map(x=>x.boundaryTicks)),
    preyVisitCount:summarize(allVisits),
    livesWithRepeatedPreyFraction:repeatedVisits/Math.max(1,dead.length),
    worldsFullyExtinct:seedRows.filter(x=>x.extinct).length,
    worldsWithAllGroups:seedRows.filter(x=>Object.values(x.final).every(n=>n>0)).length,
    totalUniqueGrazerPreyLinks:seedRows.reduce((s,x)=>s+x.uniquePreyTotal,0)
  };
  console.log('GRAZER_PATH_DIAGNOSTICS',JSON.stringify(report));
});
