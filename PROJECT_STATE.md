# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: Feeding accounting regression is fixed and focused tests pass. Long-horizon stress test proves total collapse in all 100 seeds; first-loss diagnostics now identify grazers as the first extinct group in 99/100 seeds.

## Verified findings
- CI run [47255760572](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47255760572) passed the characterization test that reproduced the old exhausted-prey defect.
- Source review confirmed grazers previously selected the first nearby producer without checking available energy, subtracted a fixed 0.13, and gained a fixed 0.018.
- Candidate source fix committed as `3d6ed9bae5a1e2b0607633477788dd6acf7a37f745db1aad881923bd1de125e6`: grazers require positive producer energy, intake is capped by remaining energy, and grazer gain uses the existing assimilation ratio (0.018 / 0.13).
- Corrected focused feeding tests passed CI run [47263788917](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263788917).
- Imported-module stress run [47263863518](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263863518) tested 100 seeds up to 12,000 ticks. All 100 worlds reached total extinction; extinction ticks ranged from 204 to 374.
- First-loss diagnostics in run [47263940110](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/47263940110) show:
  - Grazers were the first group to reach zero in 99 of 100 seeds.
  - Producers were first in 1 seed.
  - First trophic-group loss occurred between ticks 121 and 182.
  - Across all 100 seeds, only 105 births occurred in total (0–4 per seed).
  - All 100 worlds eventually reached zero organisms.
- Therefore the immediate systemic failure is grazer recruitment/survival, not merely negative producer energy. The feeding-accounting fix is locally valid but insufficient for population persistence.
- Latest diagnostics test commit: `f13b5ba01d6eec914b67c089d90b431f91ea265fdbf8635a063d779010b57373`.
- Changes are on this weekly branch only. `main` was not edited.

## Candidate feeding rule
For each grazer, find a nearby producer only if its current energy is positive. Intake is `min(0.13, producer.energy)`; producer energy is reduced by that intake; grazer gain is intake multiplied by the pre-existing assimilation ratio (0.018 / 0.13). Focused regression tests pass. This prevents prey overdraft but did not solve ecological collapse.

## Current task
Instrument grazer life histories and reproduction conditions in the imported module. Determine whether grazers fail primarily from insufficient encounter frequency, insufficient energy gain per feeding, spatial distribution, age limits, or reproduction threshold/probability. Do not tune multiple factors at once.

## Remaining tasks
1. Add diagnostics for grazer age, energy at death, number of feeding events, cumulative intake, and reproduction attempts/success.
2. Compare grazer encounter rates across paired seeds before/after the feeding fix.
3. Identify the smallest causal intervention that changes grazer recruitment, then evaluate it separately.
4. Re-run the 100-seed × 12,000-tick suite after each isolated intervention.
5. Check producer and decomposer reproduction only after the grazer bottleneck is understood.
6. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Feeding-accounting defect is fixed, but no ecological stability has been demonstrated.
- 100/100 worlds still go extinct; 99/100 first lose grazers, with the first group loss at ticks 121–182.
- Only 105 births occurred across 100 runs, indicating a severe recruitment deficit.
- Browser interaction remains unverified.

## Exact resume point
Read this file and inspect branch head. Continue by instrumenting grazer feeding encounters, energy balance, age-at-death, and reproduction. Establish the causal bottleneck before changing parameters. Never edit `main`; never claim stability without repeatable multi-seed evidence.
