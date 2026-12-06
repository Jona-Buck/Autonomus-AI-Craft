import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

test('100-seed foraging scan separates geometric absence from depleted prey', () => {
  const totals = {
    seeds: 100,
    grazerScans: 0,
    noProducerInRange: 0,
    onlyDepletedProducersInRange: 0,
    atLeastOneViableProducerInRange: 0,
    selectedFood: 0,
    noFoodEvents: 0
  };
  const perSeed = [];

  for (let seed = 1; seed <= 100; seed++) {
    const local = { scans: 0, geometricAbsence: 0, depletedOnly: 0, viable: 0, selected: 0, noFood: 0 };
    const pond = new Pond(seed, { observer: event => {
      if (event.kind === 'grazer-foraging-scan') {
        local.scans++;
        if (event.inRangeCount === 0) local.geometricAbsence++;
        else if (event.positiveEnergyCount === 0) local.depletedOnly++;
        else local.viable++;
        if (event.selectedFoodId !== null) local.selected++;
        assert.ok(event.positiveEnergyCount <= event.inRangeCount);
        assert.equal(event.depletedInRangeCount, event.inRangeCount - event.positiveEnergyCount);
        assert.equal(event.selectedFoodId !== null, event.positiveEnergyCount > 0);
      } else if (event.kind === 'no-food') {
        local.noFood++;
      }
    }});

    for (let tick = 0; tick < 240 && pond.organisms.length; tick++) pond.step();
    assert.equal(local.scans, local.selected + local.geometricAbsence + local.depletedOnly);
    assert.equal(local.scans, local.geometricAbsence + local.depletedOnly + local.viable);
    assert.equal(local.scans, local.selected + local.noFood);
    perSeed.push(local);
    totals.grazerScans += local.scans;
    totals.noProducerInRange += local.geometricAbsence;
    totals.onlyDepletedProducersInRange += local.depletedOnly;
    totals.atLeastOneViableProducerInRange += local.viable;
    totals.selectedFood += local.selected;
    totals.noFoodEvents += local.noFood;
  }

  const n = Math.max(1, totals.grazerScans);
  const report = {
    ...totals,
    fractions: {
      geometricAbsence: totals.noProducerInRange / n,
      depletedOnly: totals.onlyDepletedProducersInRange / n,
      viableAvailable: totals.atLeastOneViableProducerInRange / n,
      selectedFood: totals.selectedFood / n
    },
    seedScanRange: {
      min: Math.min(...perSeed.map(x => x.scans)),
      max: Math.max(...perSeed.map(x => x.scans))
    }
  };
  assert.equal(totals.seeds, 100);
  assert.ok(totals.grazerScans > 0);
  assert.equal(totals.noProducerInRange + totals.onlyDepletedProducersInRange + totals.atLeastOneViableProducerInRange, totals.grazerScans);
  console.log('GRAZER_PREY_AVAILABILITY_REPORT', JSON.stringify(report));
});

test('prey-availability observer preserves deterministic trajectories', () => {
  const plain = new Pond(424242);
  let scanEvents = 0;
  const observed = new Pond(424242, { observer: event => {
    if (event.kind === 'grazer-foraging-scan') scanEvents++;
  }});
  for (let tick = 0; tick < 240; tick++) {
    plain.step();
    observed.step();
    const snapshot = pond => ({
      tick: pond.tick,
      nutrients: pond.nutrients,
      water: pond.water,
      detritus: pond.detritus,
      sunlight: pond.sunlight,
      organisms: pond.organisms
    });
    assert.deepEqual(snapshot(observed), snapshot(plain));
  }
  assert.ok(scanEvents > 0);
});
