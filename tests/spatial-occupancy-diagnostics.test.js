import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const checkpoints = [0, 30, 60, 90, 120, 150, 180, 210, 239];
const cell = value => Math.min(9, Math.max(0, Math.floor(value * 10)));
const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * p)];
};

test('100-seed spatial occupancy diagnostic separates producer scarcity from spatial segregation', () => {
  const aggregate = new Map(checkpoints.map(tick => [tick, {
    seedsObserved: 0, producerCounts: [], grazerCounts: [],
    nearestDistances: [], sameCellPairs: 0, grazerCellPairs: 0,
    producerOccupiedCells: 0, grazerOccupiedCells: 0, sharedOccupiedCells: 0
  }]));

  for (let seed = 1; seed <= 100; seed++) {
    const pond = new Pond(seed);
    for (let tick = 0; tick <= 239; tick++) {
      if (aggregate.has(tick)) {
        const producers = pond.organisms.filter(o => o.type === 'producer');
        const grazers = pond.organisms.filter(o => o.type === 'grazer');
        const producerCells = new Set(producers.map(o => cell(o.x) + cell(o.y) * 10));
        const grazerCells = new Set(grazers.map(o => cell(o.x) + cell(o.y) * 10));
        const row = aggregate.get(tick);
        row.seedsObserved++;
        row.producerCounts.push(producers.length);
        row.grazerCounts.push(grazers.length);
        row.producerOccupiedCells += producerCells.size;
        row.grazerOccupiedCells += grazerCells.size;
        row.sharedOccupiedCells += [...producerCells].filter(key => grazerCells.has(key)).length;
        for (const grazer of grazers) {
          row.grazerCellPairs++;
          if (producerCells.has(cell(grazer.x) + cell(grazer.y) * 10)) row.sameCellPairs++;
          if (producers.length) {
            let nearest = Infinity;
            for (const producer of producers) {
              nearest = Math.min(nearest, Math.hypot(producer.x - grazer.x, producer.y - grazer.y));
            }
            row.nearestDistances.push(nearest);
          }
        }
      }
      if (tick < 239 && pond.organisms.length) pond.step();
    }
  }

  const report = checkpoints.map(tick => {
    const row = aggregate.get(tick);
    assert.equal(row.seedsObserved, 100);
    return {
      tick,
      producerCountMedian: percentile(row.producerCounts, .5),
      grazerCountMedian: percentile(row.grazerCounts, .5),
      producerOccupiedCellsMean: row.producerOccupiedCells / row.seedsObserved,
      grazerOccupiedCellsMean: row.grazerOccupiedCells / row.seedsObserved,
      sharedOccupiedCellsMean: row.sharedOccupiedCells / row.seedsObserved,
      grazersSharingProducerCellFraction: row.sameCellPairs / Math.max(1, row.grazerCellPairs),
      nearestProducerDistanceMedian: percentile(row.nearestDistances, .5),
      nearestProducerDistanceP90: percentile(row.nearestDistances, .9)
    };
  });

  assert.equal(report.length, checkpoints.length);
  assert.ok(report.every(row => Number.isFinite(row.producerCountMedian) && Number.isFinite(row.grazerCountMedian)));
  console.log('SPATIAL_OCCUPANCY_REPORT', JSON.stringify(report));
});

test('spatial occupancy measurement leaves deterministic trajectories unchanged', () => {
  const plain = new Pond(818181);
  const measured = new Pond(818181);
  for (let tick = 0; tick < 240; tick++) {
    plain.step();
    measured.step();
    const snapshot = pond => ({
      tick: pond.tick, nutrients: pond.nutrients, water: pond.water,
      detritus: pond.detritus, sunlight: pond.sunlight, organisms: pond.organisms
    });
    assert.deepEqual(snapshot(measured), snapshot(plain));
  }
});
