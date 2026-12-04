# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: Candidate feeding fix committed; latest corrected tests awaiting CI. Long-horizon ecological stability remains unproven.

## Verified findings
- CI run [47255760572](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47255760572) passed the characterization test that reproduced the old exhausted-prey defect.
- Source review confirmed grazers previously selected the first nearby producer without checking available energy, subtracted a fixed 0.13, and gained a fixed 0.018.
- Candidate source fix committed as `3d6ed9bae5a1e2b0607633477788dd6acf7a37f745db1aad881923bd1de125e6`: grazers require positive producer energy, intake is capped by remaining energy, and grazer gain uses the existing assimilation ratio (0.018 / 0.13).
- The first invariant-test run [47263723892](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263723892) failed. Inspection identified an incorrect baseline subtraction in the shared-feeding assertion (the test subtracted starvation despite feeding having occurred). The assertion was corrected in commit `42304d4e1297a90ec1bdb9abd811ef2d60cf38729f7d6aaa2c030f8151d546b3`.
- Latest source and test changes are on this weekly branch only. `main` was not edited.
- No local Node execution was available in this connector-only session; GitHub Actions is the execution authority for committed code.

## Candidate feeding rule
For each grazer, find a nearby producer only if its current energy is positive. Intake is `min(0.13, producer.energy)`; producer energy is reduced by that intake; grazer gain is intake multiplied by the pre-existing assimilation ratio `0.018 / 0.13`. This prevents negative prey energy and prevents fixed energy gains from nearly empty prey. It preserves the former gain/loss ratio rather than introducing a new efficiency parameter.

## Current task
Check CI for latest head `42304d4e1297a90ec1bdb9abd811ef2d60cf38729f7d6aaa2c030f8151d546b3`.

## Remaining tasks
1. Inspect latest CI result and failure details if needed.
2. If green, run 100 seeds × 12,000 steps using the actual imported `Pond` module, recording extinction tick and per-species counts.
3. Compare old and candidate behavior with paired seeds; do not claim stability from short CI tests.
4. If extinctions persist, instrument births, deaths, energy intake, maintenance, and resource flows by species before further parameter changes.
5. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Prior 100-seed long-horizon stress test reported total extinction in all 100 worlds; that run predated this feeding-rule candidate.
- Latest corrected invariant tests have not yet been CI-verified.
- Candidate fix has not passed the long-horizon stress test.

## Exact resume point
Read this file and inspect branch head. Check Actions for latest commit `42304d4e1297a90ec1bdb9abd811ef2d60cf38729f7d6aaa2c030f8151d546b3`. If green, run imported-module long-horizon multi-seed diagnostics. If red, inspect job steps and repair. Never edit `main`; never claim ecological stability without repeatable multi-seed evidence.
