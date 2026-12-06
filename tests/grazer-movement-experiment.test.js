import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function runCohort(movementScale) {
  const rows = [];
  for (let seed = 1; seed <= 100; seed++) {
    const events = [];
    const pond = new Pond(seed, { movementScale, observer: event => events.push(event) });
    let firstGroupLoss = null;
    while (pond.tick < 12000 && pond.organisms.length > 0) {
      pond.step();
      const counts = pond.counts();
      if (!firstGroupLoss && Object.values(counts).some(count => count === 0)) {
        firstGroupLoss = { tick: pond.tick, ...counts };
      }
    }
    const grazerFeeds = events.filter(event => event.kind === 'feed' && event.type === 'grazer');
    const grazerNoFood = events.filter(event => event.kind === 'no-food' && event.type === 'grazer');
    const grazerBirths = events.filter(event => event.kind === 'reproduction' && event.parentId !== null);
    rows.push({
      seed,
      firstGroupLossTick: firstGroupLoss?.tick ?? null,
      firstLostGroup: firstGroupLoss
        ? Object.entries(firstGroupLoss).find(([key, value]) => key !== 'tick' && value === 0)?.[0] ?? null
        : null,
      extinctionTick: pond.organisms.length === 0 ? pond.tick : null,
      finalCounts: pond.counts(),
      grazerFeedEvents: grazerFeeds.length,
      grazerNoFoodEvents: grazerNoFood.length,
      grazerBirths: grazerBirths.length
    });
  }
  return rows;
}

const summarize = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    n: sorted.length,
    median: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
    mean: sorted.length ? sorted.reduce((sum, value) => sum + value, 0) / sorted.length : null,
    min: sorted.length ? sorted[0] : null,
    max: sorted.length ? sorted[sorted.length - 1] : null
  };
};

test('paired 100-seed movement-scale experiment reports outcomes without changing defaults', { timeout: 300000 }, () => {
  const baseline = runCohort(1);
  const movement2x = runCohort(2);
  const summarizeCohort = rows => ({
    seeds: rows.length,
    seedsRetainingAllGroups: rows.filter(row => Object.values(row.finalCounts).every(count => count > 0)).length,
    seedsFullyExtinct: rows.filter(row => row.extinctionTick !== null).length,
    firstGroupLossTick: summarize(rows.filter(row => row.firstGroupLossTick !== null).map(row => row.firstGroupLossTick)),
    extinctionTick: summarize(rows.filter(row => row.extinctionTick !== null).map(row => row.extinctionTick)),
    totalGrazerFeeds: rows.reduce((sum, row) => sum + row.grazerFeedEvents, 0),
    totalGrazerNoFood: rows.reduce((sum, row) => sum + row.grazerNoFoodEvents, 0),
    totalGrazerBirths: rows.reduce((sum, row) => sum + row.grazerBirths, 0),
    firstLossByGroup: Object.fromEntries(['producer', 'grazer', 'decomposer'].map(type => [
      type, rows.filter(row => row.firstLostGroup === type).length
    ]))
  });
  const report = {
    baselineMovementScale1: summarizeCohort(baseline),
    interventionMovementScale2: summarizeCohort(movement2x),
    pairedSeedsEarlierFirstLossAt2x: baseline.filter((row, index) =>
      movement2x[index].firstGroupLossTick !== null &&
      (row.firstGroupLossTick === null || movement2x[index].firstGroupLossTick < row.firstGroupLossTick)
    ).length,
    pairedSeedsRetainingMoreGroupsAt2x: baseline.filter((row, index) =>
      Object.values(movement2x[index].finalCounts).filter(count => count > 0).length >
      Object.values(row.finalCounts).filter(count => count > 0).length
    ).length,
    note: 'Same initial seed per pair; after trajectories diverge, RNG streams may also diverge because event-dependent reproduction changes random-call counts. This is a paired-seed comparison, not strict common-random-number coupling.'
  };
  console.log('GRAZER_MOVEMENT_PAIRED_REPORT', JSON.stringify(report));
  assert.equal(baseline.length, 100);
  assert.equal(movement2x.length, 100);
  for (const rows of [baseline, movement2x]) {
    assert.ok(rows.every(row => Number.isInteger(row.grazerFeedEvents) && row.grazerFeedEvents >= 0));
    assert.ok(rows.every(row => row.finalCounts.producer >= 0 && row.finalCounts.grazer >= 0 && row.finalCounts.decomposer >= 0));
  }
});
