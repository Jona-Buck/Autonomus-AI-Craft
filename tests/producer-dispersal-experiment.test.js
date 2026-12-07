import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const SEEDS = 100;
const HORIZON = 2400;
const BASELINE_SCALE = 1;
const ALTERNATIVE_SCALE = 2;
const CHECKPOINT = 120;

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
}
const median = values => percentile(values, .5);

function spatialSnapshot(pond) {
  const producers = pond.organisms.filter(o => o.type === 'producer' && o.energy > 0);
  const grazers = pond.organisms.filter(o => o.type === 'grazer');
  const occupiedCells = new Set(producers.map(p =>
    `${Math.min(9, Math.floor(p.x * 10))},${Math.min(9, Math.floor(p.y * 10))}`));
  const distances = grazers.flatMap(g => producers.length
    ? [Math.min(...producers.map(p => Math.hypot(p.x - g.x, p.y - g.y)))]
    : []);
  const centroid = producers.length ? {
    x: producers.reduce((sum, p) => sum + p.x, 0) / producers.length,
    y: producers.reduce((sum, p) => sum + p.y, 0) / producers.length
  } : null;
  const meanRadialSpread = centroid
    ? producers.reduce((sum, p) => sum + Math.hypot(p.x - centroid.x, p.y - centroid.y), 0) / producers.length
    : null;
  return {
    tick: pond.tick,
    producerCount: producers.length,
    grazerCount: grazers.length,
    producerOccupiedCells: occupiedCells.size,
    meanProducerRadialSpread: meanRadialSpread,
    nearestProducerDistanceMedian: median(distances),
    nearestProducerDistanceP90: percentile(distances, .9)
  };
}

function run(seed, producerDispersalScale) {
  let producerBirths = 0, producerDeaths = 0, grazerBirths = 0;
  let firstGrazerLoss = null, firstGroupLoss = null, extinctionTick = null;
  const pond = new Pond(seed, {
    producerDispersalScale,
    observer: event => {
      if (event.kind === 'birth' && event.tick > 0) {
        if (event.type === 'producer') producerBirths++;
        if (event.type === 'grazer') grazerBirths++;
      }
      if (event.kind === 'death' && event.type === 'producer') producerDeaths++;
    }
  });
  const timeline = [];
  for (let tick = 0; tick < HORIZON && pond.organisms.length > 0; tick++) {
    pond.step();
    const counts = pond.counts();
    if (firstGrazerLoss === null && counts.grazer === 0) firstGrazerLoss = pond.tick;
    if (firstGroupLoss === null && Object.values(counts).some(count => count === 0))
      firstGroupLoss = { tick: pond.tick, ...counts };
    if (pond.organisms.length === 0) extinctionTick = pond.tick;
    if (pond.tick % CHECKPOINT === 0) timeline.push(spatialSnapshot(pond));
  }
  return {
    seed, producerBirths, producerDeaths, grazerBirths,
    firstGrazerLoss, firstGroupLoss, extinctionTick,
    finalCounts: pond.counts(), timeline
  };
}

function pairedDeltaRows(baseline, alternative, selector) {
  return baseline.map((row, index) => {
    const a = selector(row), b = selector(alternative[index]);
    return a === null || b === null ? null : b - a;
  }).filter(value => value !== null);
}

function summarize(rows) {
  const all = rows.flatMap(row => row.timeline);
  const at120 = rows.map(row => row.timeline.find(point => point.tick === CHECKPOINT)).filter(Boolean);
  return {
    seeds: rows.length,
    producerBirthsMedian: median(rows.map(row => row.producerBirths)),
    producerDeathsMedian: median(rows.map(row => row.producerDeaths)),
    grazerBirthsMedian: median(rows.map(row => row.grazerBirths)),
    firstGrazerLossMedian: median(rows.filter(row => row.firstGrazerLoss !== null).map(row => row.firstGrazerLoss)),
    fullExtinctions: rows.filter(row => row.extinctionTick !== null).length,
    horizonSurvivors: rows.filter(row => row.finalCounts.producer + row.finalCounts.grazer + row.finalCounts.decomposer > 0).length,
    tick120: {
      sampledSeeds: at120.length,
      producerCountMedian: median(at120.map(point => point.producerCount)),
      occupiedCellsMedian: median(at120.map(point => point.producerOccupiedCells)),
      radialSpreadMedian: median(at120.map(point => point.meanProducerRadialSpread)),
      grazerNearestDistanceMedian: median(at120.map(point => point.nearestProducerDistanceMedian)),
      grazerNearestDistanceP90Median: median(at120.map(point => point.nearestProducerDistanceP90))
    },
    sampledCheckpointCount: all.length
  };
}

test('producer offspring dispersal is a paired, test-only multi-seed intervention', { timeout: 300000 }, () => {
  // Explicit default must preserve the baseline trajectory.
  for (let seed = 1; seed <= 10; seed++) {
    const implicit = new Pond(seed);
    const explicit = new Pond(seed, { producerDispersalScale: BASELINE_SCALE });
    for (let tick = 0; tick < 600; tick++) {
      implicit.step();
      explicit.step();
    }
    assert.deepEqual(
      { history: explicit.history, organisms: explicit.organisms, nutrients: explicit.nutrients, water: explicit.water, detritus: explicit.detritus },
      { history: implicit.history, organisms: implicit.organisms, nutrients: implicit.nutrients, water: implicit.water, detritus: implicit.detritus },
      `Explicit baseline changed seed ${seed}`
    );
  }

  const baseline = [], alternative = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    baseline.push(run(seed, BASELINE_SCALE));
    alternative.push(run(seed, ALTERNATIVE_SCALE));
  }

  // Both arms use the same seed IDs and the same finite horizon.
  assert.deepEqual(baseline.map(row => row.seed), alternative.map(row => row.seed));
  const paired = {
    producerBirthsDeltaMedian: median(pairedDeltaRows(baseline, alternative, row => row.producerBirths)),
    producerDeathsDeltaMedian: median(pairedDeltaRows(baseline, alternative, row => row.producerDeaths)),
    grazerBirthsDeltaMedian: median(pairedDeltaRows(baseline, alternative, row => row.grazerBirths)),
    firstGrazerLossTickDeltaMedian: median(pairedDeltaRows(baseline, alternative, row => row.firstGrazerLoss)),
    extinctionTickDeltaMedian: median(pairedDeltaRows(baseline, alternative, row => row.extinctionTick)),
    tick120OccupiedCellsDeltaMedian: median(pairedDeltaRows(
      baseline, alternative, row => row.timeline.find(point => point.tick === CHECKPOINT)?.producerOccupiedCells ?? null)),
    tick120RadialSpreadDeltaMedian: median(pairedDeltaRows(
      baseline, alternative, row => row.timeline.find(point => point.tick === CHECKPOINT)?.meanProducerRadialSpread ?? null)),
    tick120NearestDistanceMedianDelta: median(pairedDeltaRows(
      baseline, alternative, row => row.timeline.find(point => point.tick === CHECKPOINT)?.nearestProducerDistanceMedian ?? null)),
    seedsWithLaterGrazerLoss: pairedDeltaRows(baseline, alternative, row => row.firstGrazerLoss)
      .filter((delta, index) => delta > 0).length
  };

  const report = {
    seeds: SEEDS,
    horizonTicks: HORIZON,
    baselineScale: BASELINE_SCALE,
    alternativeScale: ALTERNATIVE_SCALE,
    baseline: summarize(baseline),
    alternative: summarize(alternative),
    pairedMedianDeltas: paired
  };
  console.log('PRODUCER_DISPERSAL_PAIRED_REPORT', JSON.stringify(report));
  assert.equal(report.baseline.seeds, SEEDS);
  assert.equal(report.alternative.seeds, SEEDS);
  assert.ok(report.baseline.sampledCheckpointCount > 0);
  assert.ok(report.alternative.sampledCheckpointCount > 0);
});
