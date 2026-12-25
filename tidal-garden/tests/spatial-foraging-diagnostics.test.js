import test from 'node:test';
import { Pond } from '../src/simulation.js';

const radius = Math.sqrt(0.003);
const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b) => a-b);
  return sorted[Math.floor((sorted.length-1)*p)];
};

test('spatial foraging diagnostic measures grazer-producer geometry without changing dynamics', () => {
  const nearest = [];
  const inRange = [];
  const displacement = [];
  const boundaryTicks = [];
  let grazerTicks = 0;
  let observedTicks = 0;

  for (let seed=1; seed<=100; seed++) {
    const pond = new Pond(seed);
    for (let t=0; t<240 && pond.organisms.length; t++) {
      const producers = pond.organisms.filter(o => o.type === 'producer');
      const grazers = pond.organisms.filter(o => o.type === 'grazer');
      const before = new Map(grazers.map(g => [g.id, {x:g.x,y:g.y}]));
      for (const g of grazers) {
        const distances = producers.map(p => Math.hypot(p.x-g.x,p.y-g.y));
        nearest.push(distances.length ? Math.min(...distances) : Infinity);
        inRange.push(distances.filter(d => d*d < 0.003).length);
      }
      grazerTicks += grazers.length;
      pond.step();
      for (const g of pond.organisms) {
        const old = before.get(g.id);
        if (!old) continue;
        displacement.push(Math.hypot(g.x-old.x,g.y-old.y));
        if (g.x <= .025 || g.x >= .975 || g.y <= .04 || g.y >= .96) boundaryTicks.push(1);
      }
      observedTicks++;
    }
  }

  const finiteNearest = nearest.filter(Number.isFinite);
  const report = {
    seeds: 100,
    observedTicks,
    grazerTicks,
    nearestProducerDistance: {
      p10: percentile(finiteNearest,.10),
      median: percentile(finiteNearest,.50),
      p90: percentile(finiteNearest,.90),
      withinFeedingRadiusFraction: finiteNearest.filter(d => d < radius).length / Math.max(1,finiteNearest.length)
    },
    producersInFeedingRadius: {
      mean: inRange.reduce((a,b)=>a+b,0)/Math.max(1,inRange.length),
      zeroFraction: inRange.filter(n=>n===0).length/Math.max(1,inRange.length)
    },
    perTickGrazerDisplacement: {
      median: percentile(displacement,.50),
      p90: percentile(displacement,.90),
      max: displacement.reduce((max, value) => Math.max(max, value), 0)
    },
    boundaryFraction: boundaryTicks.length/Math.max(1,displacement.length)
  };
  console.log('SPATIAL_FORAGING_DIAGNOSTICS', JSON.stringify(report));
});
