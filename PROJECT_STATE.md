# Project State

_Last updated: 2026-12-14 03:03 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 5 — core numerical feature implementation.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M3 — bounded deterministic erosion kernel.

## Last completed task
- Reviewed project state, plan, package scripts, heightfield module, and tests.
- Confirmed native ES modules and Node built-in test runner (`node --test test/*.test.js`).
- Added `src/erosion.js`: deterministic seeded droplet erosion, bounded inputs, closed-edge sediment deposition, normalized output, and mass-drift diagnostics.
- Added `test/erosion.test.js`: deterministic replay, finite normalized output, work accounting, and invalid-input checks.
- Implementation commit: `88663756646532099a77f07f2bd58b3feb28c30fab2cbc7f56caf42521560256`.
- Test commit: `b3d78ee51373a884cc20834b7400de47adfa6218d2845b003b44e8400b4e74ca`.

## Current task
Implement hydrology diagnostics (slope and flow accumulation) as a pure module with small known-grid tests. First inspect the CI result for the normalization fix commit.

## Next task
Build the first browser visualization only after hydrology tests pass.

## Remaining tasks
- [x] Execute all heightfield and erosion tests locally; record actual results.
- [x] Review mass drift and boundary deposition/clamping behavior; normalization overshoot fixed.
- [ ] Derive slope and drainage/flow accumulation layers.
- [ ] Build browser visualization and controls.
- [ ] Add presets, reproducibility/share state, and image export.
- [ ] Run numerical and browser regression tests.
- [ ] Document setup, model assumptions, performance limits, and accessibility.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation, including explicit post-normalization Float32 clamp.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion kernel with bounded inputs and mass-drift diagnostics.

## Known bugs and limitations
- GitHub CI status for earlier test commit is empty; this is not evidence of success or failure. A new push should trigger CI.
- Erosion is simplified and not physically calibrated.
- Terrain clamping can still introduce mass drift in saturated edge cases; representative local runs stayed within 1e-6.

## Test results
- Local Node.js v22.16.0 `npm test`: 8 tests, 8 passed, 0 failed after fixing Float32 normalization overshoot.
- Before fix: 2 failures reproduced (heightfield values slightly outside [0,1], causing erosion input rejection).
- Mass-drift samples after fix: 20x20 = 1.04e-7; 48x48 = 2.16e-7; 128x128 = 7.97e-7.
- Earlier CI query for the test commit returned no runs/status; new fix commit awaits CI confirmation.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- Grid dimensions, particle counts, and iteration counts are bounded.
- Sediment is deposited at a boundary; Float32 conversion and final [0,1] clamp can create tiny mass drift, reported in stats. A regression test enforces <1e-4 for the representative case.
- No paid APIs, accounts, backend, or external runtime dependency.
- Never modify `main` or delete historical branches.

## Current blockers
- No code blocker. Local Node test suite verified; remote CI result for the new commit remains pending.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect CI triggered by the normalization fix commit; local Node.js v22.16.0 suite already passed 8/8.
3. If CI passes, implement slope and flow accumulation as a pure module with known-grid tests.
4. Keep work on `week-2026-12-14-strata`; preserve `main` and historical branches.

## Latest execution checkpoint — 2026-12-14 01:58 Europe/Berlin
- Added deterministic droplet erosion core and tests.
- Both commits were created on the intended weekly branch.
- Combined status query for the test commit returned no status entries.
- Tests were not executed in this run; do not claim they passed.


## Latest execution checkpoint — 2026-12-14 03:03 Europe/Berlin
- Inspected `PROJECT_STATE.md`, `STRATA_PLAN.md`, package scripts, heightfield, erosion, and tests on the weekly branch.
- Reproduced two real failures locally: Float32 normalized samples could round slightly outside [0,1], and erosion then rejected generated terrain.
- Fixed post-normalization clamping in `src/heightfield.js`.
- Added a mass-drift regression threshold (<1e-4) to the erosion test.
- Local Node.js v22.16.0 `npm test`: 8/8 passed after fix.
- Representative mass drift measured: 1.04e-7 (20x20), 2.16e-7 (48x48), 7.97e-7 (128x128).
- Remote CI has not yet been confirmed for the new fix commit.
