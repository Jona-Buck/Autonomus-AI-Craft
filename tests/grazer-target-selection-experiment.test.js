import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

function runCohort(foragingStrategy) {
  const rows = [];
  for (let seed = 1; seed <= 100; seed++) {
    const events = [];
    const pond = new Pond(seed, { foragingStrategy, observer: event => events.push(event) });
    let firstGroupLossTick = null;
    let firstLostGroup = null;
    while (pond.tick < 12000 && pond.organisms.length > 0) {
      pond.step();
      const counts = pond.counts();
      if (firstGroupLossTick === null && Object.values(counts).some(count => count === 0)) {
        firstGroupLossTick = pond.tick;
        firstLostGroup = Object.entries(counts).find(([, count]) => count === 0)?.[0] ?? null;
      }
    }
    const feeds = events.filter(e => e.kind === 'feed' && e.type === 'grazer');
    const noFood = events.filter(e => e.kind === 'no-food' && e.type === 'grazer');
    const births = events.filter(e => e.kind === 'reproduction' && e.type === 'grazer');
    rows.push({
      seed, firstGroupLossTick, firstLostGroup,
      extinctionTick: pond.organisms.length === 0 ? pond.tick : null,
      finalCounts: pond.counts(), feeds: feeds.length, noFood: noFood.length,
      assimilated: feeds.reduce((sum, e) => sum + e.assimilated, 0),
      births: births.length
    });
  }
  return rows;
}
const stats = values => {
  const s = [...values].sort((a,b) => a-b);
  return { n:s.length, median:s.length ? s[Math.floor((s.length-1)/2)] : null,
    mean:s.length ? s.reduce((a,b)=>a+b,0)/s.length : null,
    min:s.length ? s[0] : null, max:s.length ? s.at(-1) : null };
};
const summarize = rows => ({
  seeds: rows.length,
  retainedAllGroups: rows.filter(r => Object.values(r.finalCounts).every(n => n > 0)).length,
  extinct: rows.filter(r => r.extinctionTick !== null).length,
  firstLossTick: stats(rows.filter(r => r.firstGroupLossTick !== null).map(r => r.firstGroupLossTick)),
  extinctionTick: stats(rows.filter(r => r.extinctionTick !== null).map(r => r.extinctionTick)),
  feeds: rows.reduce((n,r)=>n+r.feeds,0),
  noFood: rows.reduce((n,r)=>n+r.noFood,0),
  assimilatedEnergy: rows.reduce((n,r)=>n+r.assimilated,0),
  grazerBirths: rows.reduce((n,r)=>n+r.births,0),
  firstLossByGroup: Object.fromEntries(['producer','grazer','decomposer'].map(type=>[type,rows.filter(r=>r.firstLostGroup===type).length]))
});

test('nearest-prey selection experiment compares 100 paired starting seeds without changing defaults', { timeout: 300000 }, () => {
  const first = runCohort('first');
  const nearest = runCohort('nearest');
  const report = {
    baselineFirstCandidate: summarize(first),
    interventionNearestCandidate: summarize(nearest),
    pairedSeedsWithMoreFeeds: first.filter((r,i)=>nearest[i].feeds>r.feeds).length,
    pairedSeedsRetainingMoreGroups: first.filter((r,i)=>
      Object.values(nearest[i].finalCounts).filter(n=>n>0).length >
      Object.values(r.finalCounts).filter(n=>n>0).length).length,
    note: 'Same initial seeds; event-dependent reproduction can desynchronize RNG streams. This is a paired-start comparison, not strict common-random-number coupling. Only test configuration changes; production defaults remain foragingStrategy=first.'
  };
  console.log('GRAZER_TARGET_SELECTION_REPORT', JSON.stringify(report));
  assert.equal(first.length,100);
  assert.equal(nearest.length,100);
  for (const rows of [first,nearest]) assert.ok(rows.every(r=>
    Number.isInteger(r.feeds) && Number.isFinite(r.assimilated) && r.assimilated>=0));
});
