# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: Feeding regression fix passes focused CI, but the imported-module 100-seed stress gate confirms catastrophic extinction in every seed. Root-cause analysis continues.

## Verified findings
- CI run [47255760572](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47255760572) passed the characterization test that reproduced the old exhausted-prey defect.
- Source review confirmed grazers previously selected the first nearby producer without checking available energy, subtracted a fixed 0.13, and gained a fixed 0.018.
- Candidate source fix committed as `3d6ed9bae5a1e2b0607633477788dd6acf7a37f745db1aad881923bd1de125e6`: grazers require positive producer energy, intake is capped by remaining energy, and grazer gain uses the existing assimilation ratio (0.018 / 0.13).
- Corrected focused feeding tests passed CI run [47263788917](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263788917).
- Long-horizon gate run [47263863518](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263863518) executed the actual imported `Pond` module for seeds 1–100, up to 12,000 ticks each. All 100 worlds reached total extinction; observed extinction ticks ranged from 204 to 374. Thus the feeding fix did not solve the ecosystem collapse.
- Diagnostic test updated in commit `f13b5ba01d6eec914b67c089d90b431f91ea265fdbf8635a063d779010b57373` to capture first trophic-group loss and births per seed. Its CI result must be checked.
- The documentation update in commit `023ee402831c27a65a1feccc804dd206bb7f694c8cfdc9a8ab8dc0e0eb4ebd96` correctly triggered a failing stress gate; do not treat documentation CI as a clean product build while this intentional ecological assertion fails.
- Changes are on this weekly branch only. `main` was not edited.

## Candidate feeding rule
For each grazer, find a nearby producer only if its current energy is positive. Intake is `min(0.13, producer.energy)`; producer energy is reduced by that intake; grazer gain is intake multiplied by the pre-existing assimilation ratio `0.018 / 0.13`. Focused regression tests pass. This fix is valid for preventing prey-energy overdraft, but is insufficient for ecological persistence.

## Current task
Inspect CI for diagnostic commit `f13b5ba01d6eec914b67c089d90b431f91ea265fdbf8635a063d779010b57373`. Use first-group-loss ticks and births to locate the earliest collapse mechanism.

## Remaining tasks
1. Retrieve the diagnostic stress-test output for first trophic-group loss and number of births.
2. Determine which group disappears first and whether reproduction occurs at all.
3. Instrument producer growth/maintenance, grazer intake/starvation, decomposer intake/maintenance, and age deaths separately.
4. Form a minimal causal experiment before changing parameters.
5. Compare original and candidate feeding behavior with paired seeds.
6. Only claim stability after all three groups persist in repeated long-horizon runs and population/resource trajectories remain bounded.
7. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Candidate feeding fix resolves a local accounting defect but did not change the observed 100/100 total-extinction result.
- First-group-loss and birth diagnostics are committed but their CI output is pending.
- No local Node execution in this connector-only session; GitHub Actions executes the imported module.
- Browser interaction remains unverified.

## Exact resume point
Read this file and inspect branch head. Check Actions for commit `f13b5ba01d6eec914b67c089d90b431f91ea265fdbf8635a063d779010b57373`. Retrieve the failed test's assertion details. Establish first group to disappear and whether any offspring were created. Do not tune several parameters at once. Never edit `main`; never claim ecological stability without repeatable multi-seed evidence.
