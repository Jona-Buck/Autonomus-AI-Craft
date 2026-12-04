# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: Feeding defect has a candidate fix and invariant tests; CI for the latest test commit is pending. Long-horizon ecological stability remains unproven.

## Verified repository findings
- CI run [47255760572](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47255760572) completed successfully for characterization commit `30e7bea6d730e7a5d3a61544af203d40d5b37bf48b5d791aa874fd0580d59dd1). This confirms the test reproduced the old defect; it did not confirm a fix.
- Source review confirmed grazers previously selected the first nearby producer without checking available energy, subtracted a fixed 0.13, and gained a fixed 0.018.
- Candidate source fix committed as `3d6ed9bae5a1e2b0607633477788dd6acf7a37f745db1aad881923bd1de125e6`: grazers now require positive producer energy, cap intake at the producer's remaining energy, and apply the existing assimilation ratio (0.018 / 0.13) to the amount actually consumed.
- Regression tests updated in commit `02f432770bde726f435945d47c33f6c6ab659ef2b38649dbb45a7de5d1f555b9`: exhausted prey must not provide energy; multiple grazers must share only available prey energy.
- GitHub Actions run `47263709919` for the source-fix commit was in progress at the time of this update. The test-file commit `02f4327...` is newer and must be checked separately for its own CI result.
- Changes were made only on the weekly branch. `main` was not edited.

## Current task
Verify CI for the latest branch head, then run deterministic long-horizon multi-seed simulations against the imported repository module.

## Implemented candidate rule
For each grazer, find a nearby producer only if its current energy is positive. Intake is `min(0.13, producer.energy)`; producer energy is reduced by that intake; grazer gain is intake multiplied by the pre-existing assimilation ratio `0.018 / 0.13`. This prevents negative prey energy and prevents grazers receiving the full fixed gain from an almost-empty producer. It preserves the former gain/loss ratio rather than introducing a new efficiency parameter.

## Remaining tasks
1. Check workflow status for latest head `02f432770bde726f435945d47c33f6c6ab659ef2b38649dbb45a7de5d1f555b9`; inspect failed job steps if any.
2. If tests fail, correct fixture or implementation based on the actual failure, not assumptions.
3. Run 100 seeds × 12,000 steps using the actual imported `Pond` module, recording extinction tick and per-species counts.
4. Compare old and candidate behavior with paired seeds; do not claim stability from short CI tests.
5. If extinctions persist, instrument births, deaths, energy intake, maintenance, and resource flows by species before further parameter changes.
6. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Prior 100-seed long-horizon stress test reported total extinction in all 100 worlds; that run predated this feeding-rule candidate.
- No local Node execution was available in this connector-only session; GitHub Actions is the execution authority for committed code.
- Candidate feeding fix is not yet CI-verified on the latest test commit and has not passed the long-horizon stress test.

## Exact resume point
Read this file and inspect branch head. Check Actions for commit `02f432770bde726f435945d47c33f6c6ab659ef2b38649dbb45a7de5d1f555b9`. If green, run imported-module long-horizon multi-seed diagnostics. If red, inspect job steps and repair. Never edit `main`; never claim ecological stability without repeatable multi-seed evidence.
