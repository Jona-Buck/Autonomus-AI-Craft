import test from 'node:test';
import assert from 'node:assert/strict';
import { Pond } from '../src/simulation.js';

const median = values => {
  const sorted = [...values].filter(Number.isFinite).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};
const sumEnergy = (organisms, type) =>
  organisms.filter(o => o.type === type).reduce((sum, o) => sum + o.energy, 0);

test('producer energy budgets identify the collapse window without changing dynamics', { timeout: 300000 }, () => {
  const checkpoints = [120, 140, 146, 160, 180, 200, 220, 240, 280, 320, 400];
  const rows = Object.fromEntries(checkpoints.map(tick => [tick, []]));
  const seeds = 100;

  for (let seed = 1; seed <= seeds; seed++) {
    const events = [];
    const pond = new Pond(seed, { observer: event => events.push(event) });
    let previousCheckpointProducerEnergy = null;

    for (let tick = 1; tick <= Math.max(...checkpoints) && pond.organisms.length; tick++) {
      const nutrientsBefore = pond.nutrients;
      const waterBefore = pond.water;
      const producerCountBefore = pond.organisms.filter(o => o.type === 'producer').length;
      const eventStart = events.length;
      pond.step();

      const currentEvents = events.slice(eventStart);
      const feeds = currentEvents.filter(e => e.kind === 'feed' && e.type === 'grazer');
      const births = currentEvents.filter(e => e.kind === 'producer-reproduction');
      const deaths = currentEvents.filter(e => e.kind === 'death' && e.type === 'producer');
      const producerEnergy = sumEnergy(pond.organisms, 'producer');
      const intake = feeds.reduce((sum, e) => sum + e.intake, 0);
      const parentTransfer = births.reduce((sum, e) =>
        sum + (e.parentEnergyBeforeBirth - e.parentEnergyAfterBirth), 0);
      const deadEnergy = deaths.reduce((sum, e) => sum + e.energy, 0);

      if (checkpoints.includes(tick)) {
        const counts = pond.counts();
        rows[tick].push({
          seed,
          producerCount: counts.producer,
          grazerCount: counts.grazer,
          decomposerCount: counts.decomposer,
          producerEnergy,
          // Compare successive checkpoints, not the immediately preceding tick.
          producerEnergyDelta: previousCheckpointProducerEnergy === null
            ? null
            : producerEnergy - previousCheckpointProducerEnergy,
          grazerIntakeFromProducers: intake,
          producerReproductionTransfers: parentTransfer,
          producerEnergyLostAtDeath: deadEnergy,
          producerBirths: births.length,
          producerDeaths: deaths.length,
          nutrients: pond.nutrients,
          water: pond.water,
          detritus: pond.detritus,
          nutrientDelta: pond.nutrients - nutrientsBefore,
          waterDelta: pond.water - waterBefore,
          producerCountBefore
        });
        previousCheckpointProducerEnergy = producerEnergy;
      }
    }
  }

  const report = {};
  for (const tick of checkpoints) {
    const samples = rows[tick];
    const fields = [
      'producerCount', 'grazerCount', 'decomposerCount', 'producerEnergy',
      'producerEnergyDelta', 'grazerIntakeFromProducers',
      'producerReproductionTransfers', 'producerEnergyLostAtDeath',
      'producerBirths', 'producerDeaths', 'nutrients', 'water', 'detritus'
    ];
    report[tick] = { sampledSeeds: samples.length };
    for (const field of fields) {
      const values = samples.map(row => row[field]).filter(Number.isFinite);
      report[tick][field] = {
        median: median(values),
        mean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null
      };
    }
  }

  console.log('PRODUCER_ENERGY_BUDGET_REPORT', JSON.stringify({
    seeds,
    checkpoints: report,
    interpretationNote: 'Energy deltas are net checkpoint-to-checkpoint changes. The first checkpoint has no prior checkpoint and therefore no delta. Grazing intake, parent-to-offspring transfer, and energy carried by producer deaths are separately attributed event flows; do not sum them as independent gross losses without accounting for timing. Checkpoint sample counts are conditional on each seed still having organisms.'
  }));

  assert.ok(Object.values(rows).some(samples => samples.length > 0),
    'at least one checkpoint must contain observations');
  for (const samples of Object.values(rows)) {
    for (const row of samples) {
      assert.ok(Number.isFinite(row.producerEnergy));
      assert.ok(Number.isFinite(row.nutrients));
      assert.ok(Number.isFinite(row.water));
      assert.ok(row.producerEnergyDelta === null || Number.isFinite(row.producerEnergyDelta));
    }
  }
});
