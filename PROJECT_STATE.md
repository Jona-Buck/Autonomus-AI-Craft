# Project State

_Last updated: 2026-12-14 01:58 Europe/Berlin_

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
Execute the complete Node test suite and inspect CI for the latest test commit. Review mass-drift behavior and correct edge cases.

## Next task
After numerical tests pass, implement hydrology diagnostics (slope and flow accumulation) as a pure module with small known-grid tests.

## Remaining tasks
- [ ] Execute all heightfield and erosion tests; record actual results.
- [ ] Review mass drift and boundary deposition/clamping behavior.
- [ ] Derive slope and drainage/flow accumulation layers.
- [ ] Build browser visualization and controls.
- [ ] Add presets, reproducibility/share state, and image export.
- [ ] Run numerical and browser regression tests.
- [ ] Document setup, model assumptions, performance limits, and accessibility.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Initial deterministic droplet erosion kernel and test coverage (execution pending).

## Known bugs and limitations
- New tests have not been executed in this environment.
- No CI status is reported for the latest test commit; an empty status response is not evidence of success or failure.
- Erosion is simplified and not physically calibrated.
- Terrain output is clamped to [0,1]; mass drift is exposed in stats and requires edge-case review.

## Test results
- Heightfield tests: not executed in this run.
- Erosion tests: not executed in this run.
- Latest combined status query returned no status entries; CI outcome remains unknown.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- Grid dimensions, particle counts, and iteration counts are bounded.
- Sediment is deposited at a boundary; normalized output clamping may still create measurable drift, which is reported.
- No paid APIs, accounts, backend, or external runtime dependency.
- Never modify `main` or delete historical branches.

## Current blockers
- No code blocker identified. Runtime verification requires Node.js 20+ or a CI workflow reporting a result.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Run `npm test` with Node.js 20+ and capture real output.
3. Fix failures before adding features.
4. Quantify mass drift on representative fields and tighten bounds behavior if needed.
5. Implement slope and flow accumulation only after core tests are green.
6. Keep work on `week-2026-12-14-strata`; preserve `main` and historical branches.

## Latest execution checkpoint — 2026-12-14 01:58 Europe/Berlin
- Added deterministic droplet erosion core and tests.
- Both commits were created on the intended weekly branch.
- Combined status query for the test commit returned no status entries.
- Tests were not executed in this run; do not claim they passed.
