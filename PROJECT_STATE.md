# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: Feeding candidate and focused regression tests pass CI. A 100-seed × 12,000-tick trophic persistence gate has been added and is awaiting CI.

## Verified findings
- CI run [47255760572](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47255760572) passed the characterization test that reproduced the old exhausted-prey defect.
- Source review confirmed grazers previously selected the first nearby producer without checking available energy, subtracted a fixed 0.13, and gained a fixed 0.018.
- Candidate source fix committed as `3d6ed9bae5a1e2b0607633477788dd6acf7a37f745db1aad881923bd1de125e6`: grazers require positive producer energy, intake is capped by remaining energy, and grazer gain uses the existing assimilation ratio (0.018 / 0.13).
- The first invariant-test run [47263723892](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263723892) failed because the shared-feeding assertion incorrectly subtracted starvation despite feeding. The test assertion was corrected in `42304d4e1297a90ec1bdb9abd811ef2d60cf38729f7d6aaa2c030f8151d546b3`.
- CI run [47263788917](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263788917) for the corrected focused tests completed successfully.
- Added `tests/ecology-stress.test.js` in commit `68e693175b3a84803cb77ec5a02e76eb98e8caf7b124b32300b145914c3eaaf8`. It imports the actual Pond module and requires all three trophic groups to persist for 12,000 ticks across 100 seeds. CI result is pending.
- Changes are on this weekly branch only. `main` was not edited.

## Candidate feeding rule
For each grazer, find a nearby producer only if its current energy is positive. Intake is `min(0.13, producer.energy)`; producer energy is reduced by that intake; grazer gain is intake multiplied by the pre-existing assimilation ratio `0.018 / 0.13`. This prevents negative prey energy and prevents fixed energy gains from nearly empty prey. It preserves the former gain/loss ratio rather than introducing a new efficiency parameter.

## Current task
Check CI for stress-test commit `68e693175b3a84803cb77ec5a02e76eb98e8caf7b124b32300b145914c3eaaf8`. If it fails, use the failing seed/tick/species counts embedded in the assertion message to guide diagnostics. If it passes, preserve the run as the first long-horizon trophic-persistence result, then extend the stress suite to record population trajectories and resource boundaries.

## Remaining tasks
1. Inspect stress-test CI result.
2. If failed, diagnose first trophic-group loss by seed and tick; do not tune unrelated parameters.
3. Compare original and candidate behavior with paired seeds.
4. If groups persist, inspect population stability and resource cycles rather than treating non-extinction alone as ecological realism.
5. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Prior long-horizon test reported complete extinction in all 100 worlds; that run predated this feeding-rule candidate.
- Focused feeding regression CI passes, but long-horizon persistence has not yet been verified.
- Browser interaction remains unverified.

## Exact resume point
Read this file and inspect branch head. Check Actions for stress-test commit `68e693175b3a84803cb77ec5a02e76eb98e8caf7b124b32300b145914c3eaaf8`. If red, extract the first failed seed/tick/species counts from the assertion and isolate its trophic collapse. If green, run longer population-trajectory analysis. Never edit `main`; never claim ecological stability from short tests or persistence alone.
