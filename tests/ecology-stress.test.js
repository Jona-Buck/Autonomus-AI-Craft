import test from 'node:test';
import assert from 'node:assert/strict';
import {Pond} from '../src/simulation.js';

test('100 seeded ponds retain all trophic groups for 12000 ticks', {timeout:300000}, () => {
  const failures = [];
  for (let seed = 1; seed <= 100; seed++) {
    const pond = new Pond(seed);
    for (let tick = 0; tick < 12000 && pond.organisms.length > 0; tick++) pond.step();
    const counts = pond.counts();
    if (counts.producer === 0 || counts.grazer === 0 || counts.decomposer === 0) {
      failures.push({seed, tick: pond.tick, ...counts, total: pond.organisms.length});
    }
  }
  assert.deepEqual(failures, [], `Ecological groups disappeared in long-horizon seeds: ${JSON.stringify(failures)}`);
});
