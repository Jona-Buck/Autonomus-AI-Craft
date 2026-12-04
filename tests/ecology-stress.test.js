import test from 'node:test';
import assert from 'node:assert/strict';
import {Pond} from '../src/simulation.js';

test('100 seeded ponds retain all trophic groups for 12000 ticks', {timeout:300000}, () => {
  const failures = [];
  for (let seed = 1; seed <= 100; seed++) {
    const pond = new Pond(seed);
    const initialNextId = pond.nextId;
    let firstGroupLoss = null;
    for (let tick = 0; tick < 12000 && pond.organisms.length > 0; tick++) {
      pond.step();
      const counts = pond.counts();
      if (!firstGroupLoss && (counts.producer === 0 || counts.grazer === 0 || counts.decomposer === 0)) {
        firstGroupLoss = {tick: pond.tick, ...counts};
      }
    }
    const counts = pond.counts();
    if (counts.producer === 0 || counts.grazer === 0 || counts.decomposer === 0) {
      failures.push({seed, firstGroupLoss, extinctionTick: pond.tick, births: pond.nextId-initialNextId, final: counts});
    }
  }
  assert.deepEqual(failures, [], `Trophic collapse diagnostics: ${JSON.stringify(failures)}`);
});
