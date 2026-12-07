# Project State — Tidal Garden

_Last updated: 2026-12-07 01:00 Europe/Berlin_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: spatial encounter scarcity is strongly supported as a proximate grazer bottleneck. Producer energy/nutrient conversion and recruitment remain unresolved. No stable ecosystem has been demonstrated.

## Verified baseline findings
- CI run 47689310921 for spatial occupancy completed with 40 passed / 1 failed; the sole failure is the strict 100-seed × 12,000-tick persistence assertion.
- 99/100 seeds lose grazers first; median first loss tick 146; median total extinction tick 290.
- At tick 120, median counts are 23 producers, 6 grazers, 8 decomposers. At tick 146, median grazers are 0 while producers remain 15.
- In 151,793 grazer scans, 93.8706% had no producer in feeding radius, 0.0165% only depleted prey, and 6.1129% at least one viable prey.
- Median nearest-producer distance grows from 0.0643 at tick 0 to 0.1215 at tick 120; feeding radius is sqrt(0.003) ≈ 0.05477.
- Resource-flow medians show producer energy falling 20.19 (tick 120) → 14.31 (146) → 5.32 (180), while nutrients rise 0.766 → 0.805 → 0.862. This is correlation, not yet a causal explanation.
- Spatial diagnostic trajectory-equivalence check passed. Production defaults unchanged.

## Source inspection — 2026-12-07 01:00
Inspected `src/simulation.js` on this branch and confirmed:
- Producer per-tick energy change is `sunlight * nutrients * water * 0.009 * producerGrowthScale - 0.0018`.
- Nutrients update by `+0.0015 + detritus*0.004 - producerCount*0.000015`; this term is not a direct measure of plant nutrient uptake and may permit nutrient accumulation while biomass energy falls.
- Producer reproduction is eligible above energy 1.18, capped by the global organism limit, with a 3.5% success chance. On success the parent retains 58% of its energy; the child starts with independently randomized energy in [0.55, 1.0].
- Child position is parent position plus independent uniform offsets in [-0.035, 0.035] on each axis, multiplied by `producerDispersalScale`, then clamped to the pond bounds.
- Grazer offspring are spawned at the parent's exact position. Grazer movement is a bounded random walk; no explicit attraction to producer-rich regions is present in the inspected step logic.
- The model processes a snapshot of the organism list per tick. Newly spawned organisms are not processed until the next tick.
These observations identify plausible mechanisms to test, but do not establish which one causes the collapse. In particular, increasing producer dispersal may improve coverage or fragment local patches; direction of effect must be measured, not assumed.

## Current task
Add a deterministic, test-only paired experiment for exactly one parameter: `producerDispersalScale`. Compare baseline scale 1 against one predeclared alternative while keeping identical seeds and all other constructor options. Collect per-seed:
- producer count and occupied-area / spatial spread,
- median and p90 nearest-producer distance for grazers,
- producer births and deaths,
- grazer births, first trophic-group loss, and full extinction tick.
Use the same finite observation horizon for both arms and retain the existing 100-seed × 12,000-tick persistence assertion. Report paired per-seed deltas and medians; do not infer causation from pooled counts alone.
Before running the experiment, inspect the existing test harness and reuse its seed list and reporting conventions. Do not change production defaults.

## Remaining tasks
1. Inspect test harness and implement paired dispersal-scale experiment in tests only.
2. Run focused experiment and compare per-seed outcomes.
3. If an effect is repeatable, design a second independent confirmation; do not adopt the parameter yet.
4. Only consider production changes after repeatable improvement in trophic retention across seeds and no compensating collapse of another group.
5. Re-run the full persistence suite after any proposed production change.
6. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- All 100 tested worlds still collapse; no stable ecosystem has been demonstrated.
- Coarse 10×10 occupancy is only a rough overlap proxy.
- Spatial correlation does not establish causation.
- Browser interaction remains unverified.
- The current run did not execute tests or change simulation code.

## Exact resume point
Continue on `week-2026-12-01-tidal-garden`. Inspect test files and current branch head before writing. Implement one paired test-only `producerDispersalScale` experiment, preserving all production defaults and the strict persistence assertion. Never edit `main`; never delete branches; never claim stability without repeatable multi-seed evidence.


## Paired producer-dispersal experiment — 2026-12-07 02:03
- Reworked `tests/producer-dispersal-experiment.test.js` as a test-only paired intervention.
- Arms: baseline `producerDispersalScale=1` and predeclared alternative `=2`; seeds 1–100; common 2,400-tick horizon; all other constructor options identical.
- The test now checks implicit-default versus explicit-scale-1 trajectory equality for seeds 1–10 over 600 ticks.
- Per-seed metrics include producer births/deaths, grazer births, first grazer loss, first trophic-group loss, full extinction, final counts, producer occupied 10×10 cells, producer radial spread, and median/p90 nearest-producer distance at 120-tick checkpoints.
- Report includes per-arm medians and paired median deltas; missing values are excluded from paired deltas rather than treated as zero.
- Production code and defaults were not changed.
- Commit: `d5806f35728b8bd17bcba8b2f147e983c6ab5888d34a6eebf5deaf8555b05e9e`.
- Validation status: GitHub Actions result not yet observed in this execution; do not treat the experiment as validated until the new run completes and its report is inspected.

## Updated resume point
Wait for CI on commit `d5806f35728b8bd17bcba8b2f147e983c6ab5888d34a6eebf5deaf8555b05e9e`. Inspect the paired report and compare per-seed deltas. If the experiment fails for a test defect, fix the test without changing production rules. If results show an effect, require an independent confirmation before considering any production change. Preserve the 100-seed × 12,000-tick persistence assertion.


## Paired producer-dispersal CI result — 2026-12-07 02:58 Europe/Berlin
- Workflow run 47726576106 for commit d5806f35728b8bd17bcba8b2f147e983c6ab5888d34a6eebf5deaf8555b05e9e completed with failure: 40/41 tests passed; the sole failure remains the pre-existing 100-seed × 12,000-tick persistence assertion.
- The new paired producer-dispersal experiment executed and emitted PRODUCER_DISPERSAL_PAIRED_REPORT for seeds 1–100, scales 1 vs 2, horizon 2,400 ticks.
- Aggregate medians were identical between arms: producer births 1, producer deaths 43, grazer births 0, first grazer loss tick 146; all 100 seeds fully extinct and zero horizon survivors in both arms.
- At tick 120 both arms also had identical reported medians: 23 producers, 20 occupied producer cells, mean radial spread 0.335326, grazer nearest-producer median distance 0.114726, p90 0.158797.
- Every reported paired median delta was 0; no seed had later grazer loss in the alternative arm. This is no evidence of benefit for dispersal scale 2 under this test/horizon. It does not prove exact trajectory identity for all seeds; the report only summarizes selected paired metrics.
- The new test itself completed; full workflow remains red solely because of the strict persistence test. Production code/defaults unchanged.
- Important measurement limitation: the test stops each pond when all organisms are gone, so its timeline contains fewer than 20 checkpoints for many seeds (174 total per arm). The 2,400-tick horizon is an upper bound, not 2,400 observed ticks for extinct ponds.

## Resume decision
Do not adopt producerDispersalScale=2. Treat the result as a negative/neutral experiment. Preserve this branch and all findings. Next work should inspect the test's paired per-seed distribution and then design a different isolated hypothesis only if the underlying production mechanism supports it. Keep the 12,000-tick persistence assertion unchanged.


## Weekly closeout — 2026-12-07
- Week 2026-12-01 through 2026-12-07 is concluded as an unfinished research project; no ecological stability was achieved.
- The branch is intentionally preserved for future reference. No production parameter was adopted from the dispersal experiment.
- Paired dispersal experiment (scale 1 vs 2, 100 seeds, up to 2,400 ticks) completed. Aggregate medians and paired median deltas were all zero; all seeds fully extinct in both arms. No evidence that doubled dispersal improves trophic retention.
- Latest observed CI run 47726576106: 40/41 tests passed; the pre-existing 100-seed × 12,000-tick persistence test failed. The new paired experiment emitted its report successfully.
- Remaining research is documented above. This branch is now a preserved historical project and must not be overwritten by the next weekly project.
