# Project State — Tidal Garden

_Last updated: 2026-12-06 20:56 Europe/Berlin_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: spatial occupancy diagnostic validated. It shows a rapid loss of producer/grazer spatial overlap before grazer extinction. The long-horizon persistence assertion remains red; no ecological stability has been demonstrated.

## Verified findings
- CI run [47689310921](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47689310921) for spatial occupancy commit `cbc820c` completed successfully at runner/setup level. The deterministic test job ended with **40 passed, 1 failed**. The sole failure is the existing 100-seed long-horizon trophic-persistence assertion; the spatial diagnostic and its trajectory-equivalence test both passed.
- `SPATIAL_OCCUPANCY_REPORT` covered 100 seeds at nine checkpoints:
  - Tick 0: median 42 producers / 13 grazers; mean shared occupied cells 4.77; 39.46% of grazers share a coarse 10×10 cell with at least one producer; median nearest-producer distance 0.0643.
  - Tick 30: shared-cell fraction 13.74%; median nearest distance 0.09545.
  - Tick 60: shared-cell fraction 11.87%; median nearest distance 0.10730.
  - Tick 90: shared-cell fraction 9.28%; median nearest distance 0.11097.
  - Tick 120: median 23 producers / 6 grazers; shared-cell fraction 8.39%; median nearest distance 0.12150; p90 0.22229.
  - Tick 150: median grazer count 0; median nearest-producer distance 0.27884 among remaining grazer observations; shared-cell fraction effectively 0.
  - Tick 180: median 5 producers / 0 grazers.
  - Tick 210 and 239: median 1 producer / 0 grazers.
- The true feeding radius is sqrt(0.003) ≈ 0.05477. Median nearest-producer distance is already greater than the feeding radius at tick 0 and grows to about 2.2× the radius by tick 120. The shared-cell statistic is coarse (10×10 cells) and must not be interpreted as exact feeding-range overlap; nearest-distance distribution is the stronger measure.
- Combined with the validated prey-availability scan (151,793 grazer scans: 93.8706% had no producer in feeding radius, 0.0165% only depleted prey, 6.1129% at least one viable prey), evidence now supports spatial encounter scarcity and declining producer/grazer co-location as major proximate bottlenecks.
- This does not yet establish whether producer scarcity, producer offspring dispersal, grazer movement direction, or population-density feedback is the underlying causal control. No single causal parameter has been isolated.
- The spatial measurement parity test passed: measuring occupancy left deterministic trajectories unchanged over its 240-tick check.
- No production parameter or default behavior was changed in this run. The strict persistence assertion remains enabled. `main` was not modified; no branches were created or deleted.

## Earlier verified findings
- Feeding accounting defect was fixed: grazers now require positive producer energy, intake is capped by available producer energy, and grazer gain uses the existing assimilation ratio. Focused feeding tests pass, but this did not prevent extinction.
- Life-history diagnostics: median grazer lifetime feeds 6; median no-food ticks 109; median assimilated energy 0.1045; median age at death 116; median energy at death 0.4684; median eligible reproduction checks per grazer 0. This confirms recruitment is rare, but is not by itself proof of a single cause.
- MovementScale 2 increased feed events 9,279→13,585 (+46.4%) and grazer births 15→24, but all 100 seeds still went extinct and no seed retained all groups.
- FeedingRadiusScale 2 increased feeds 9,279→17,599 (+89.7%) and births 15→115, but all 100 seeds still went extinct; median extinction was earlier (290→260). Do not adopt this as a fix.
- Nearest-prey selection did not improve feeding or persistence: feeds 9,279→9,182, births remained 15, and all 100 seeds went extinct.
- Producer reproduction probability scale 2 raised total births 105→148 but did not improve first-loss timing or retention (0/100 stable in both arms). No intervention from these experiments is accepted as a fix.

## Current task
Design a spatial causal experiment without stacking movement, feeding radius, growth, or reproduction changes. First refine the spatial diagnosis to distinguish:
1. producer density collapse,
2. producer-offspring dispersal creating isolated patches,
3. grazer drift away from producer-rich regions.

Use per-seed nearest-distance trajectories and producer density/occupied-area metrics, not only coarse same-cell overlap. Then select one isolated test-only intervention (candidate: producer offspring dispersal scale) and compare against baseline over the same 100 starting seeds. Keep production defaults unchanged.

## Remaining tasks
1. Add refined per-seed spatial trajectories and density-normalized nearest-neighbor measures.
2. Run exactly one isolated spatial intervention experiment in a test harness.
3. Compare recruitment, first trophic-group loss, total extinction, and per-seed outcomes.
4. Only consider a production change if the intervention produces repeatable improvement in trophic retention across seeds and does not simply shift collapse to another group.
5. Re-run the 100-seed × 12,000-tick persistence suite after any proposed production change.
6. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- All 100 tested worlds still collapse; no stable ecosystem has been demonstrated.
- Coarse 10×10 occupancy cells are only a rough overlap proxy.
- Spatial correlation does not establish causation; a controlled intervention is still required.
- Browser interaction remains unverified.

## Exact resume point
Read this file and inspect the active branch head and latest Actions result. Continue with refined per-seed spatial trajectories and density-normalized distances, then one isolated producer-dispersal experiment in tests only. Preserve the 100-seed persistence assertion. Never edit `main`; never claim stability without repeatable multi-seed evidence.


## Latest execution review — 2026-12-07 00:03 Europe/Berlin
- Re-read this state file from the active weekly branch and confirmed that branch exists. The branch search returned the expected branch; the latest commit SHA was not exposed by the branch-search response.
- Retrieved the complete job log for CI run [47689310921](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47689310921), job 146207897797. Checkout selected commit `cbc820c320ce16914092157821af2b02150870991fd206a8a3a605eb590d57c9`; Node 22 setup succeeded; `npm test` executed 41 tests: 40 passed, 1 failed. Failure is the intentionally strict 100-seed × 12,000-tick persistence assertion.
- The log's first-loss diagnostics show **99/100 seeds lose grazers first** (seed 40 is the exception, losing producers first). Across the baseline stress report, median first loss is tick 146; median full extinction tick is 290. Births are zero in many seeds and at most a few in most shown cases.
- Resource-flow checkpoints sharpen the diagnosis: at tick 120 the median world has 23 producers, 6 grazers, 8 decomposers; at tick 146 median grazers are already 0 while producers remain 15 and decomposers 7. Median producer energy declines from 20.19 at tick 120 to 14.31 at tick 146, then 10.81 at tick 160 and 5.32 at tick 180. Meanwhile median nutrients rise from 0.766 at tick 120 to 0.805 at tick 146, 0.862 at tick 180 and reach 1.0 by tick 280. Median water remains near 0.80. This is consistent with nutrient accumulation while producer biomass/energy contracts, but does not prove which growth, uptake, or spatial mechanism causes it.
- A separate 100-seed foraging report in the same log records 151,793 grazer-ticks; only 5.86% had any producer inside the feeding radius, mean producer count inside radius 0.0655, median nearest-producer distance 0.1022, and median per-tick grazer displacement 0.00127. Boundary observations were only 0.12%, so boundary trapping is unlikely to explain the main pattern.
- Important interpretation update: evidence is not merely "spatial segregation". The stress log strongly suggests a coupled failure: grazers are usually the first trophic group lost, producer energy then continues to decline despite nutrient accumulation. Spatial encounter scarcity is a proximate constraint; the underlying producer energy/nutrient conversion and recruitment mechanism remains unresolved.
- No code, model parameter, or production behavior changed during this review. No new tests were run in a local runtime. The only verified CI result is the run above.
- Next focused task: inspect the producer growth/uptake equations and offspring placement code, then add a test-only paired experiment for exactly one mechanism. Prefer a diagnostic decomposition first: per-seed producer energy change, nutrient uptake, producer births/deaths, and local grazer encounter rate across ticks 0–180. Do not adjust multiple parameters together. Do not weaken the persistence assertion.
