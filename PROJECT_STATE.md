# Project State

_Last updated: 2026-12-14 04:57 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 6 — hydrology diagnostics implemented; browser visualization remains.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M4 — slope and drainage diagnostics.

## Last completed task
- Inspected branch list, this state file, `STRATA_PLAN.md`, `src/heightfield.js`, `src/erosion.js`, package scripts, and existing tests.
- Confirmed the branch is present and `main` plus all historical weekly branches remain.
- Checked CI for normalization fix commit `97878ff862692dd5aa0d1f2bc17825cef91dcb7a549852edb052be48a7ae8e64`; no workflow runs were returned. This is not a pass.
- Re-read the hydrology implementation and its five tests. Confirmed strict-downhill D8 routing is acyclic and deterministic; equal-height plateaus and closed pits intentionally remain sinks. Queried push workflow runs for both hydrology commits; GitHub returned no runs for either commit.
- Added pure `src/hydrology.js` with finite-difference slope magnitude and deterministic D8 flow accumulation.
- Added `test/hydrology.test.js` covering flat terrain, planar gradient, monotonic downhill rows, deterministic sinks, and invalid inputs.
- Source commit: `cff8bf21744ef5ddd9c6bbc4370c17527c7a44a7bb5d929fd2e541eeb5d2a08a`.
- Test commit: `db167111a8dc36668b340707a391685ff820a817e0f6498901556bdabe4f7333`.

## Current task
Run the full Node test suite and inspect CI for the new hydrology test commit. Review D8 behavior on plateaus and decide whether depression filling/flat routing is needed before visualization.

## Next task
Integrate elevation, slope, and flow-accumulation layers into the browser view after numerical behavior is validated.

## Remaining tasks
- [x] Deterministic heightfield generation and tests.
- [x] Hydraulic droplet erosion kernel and regression tests.
- [x] Slope magnitude and D8 flow accumulation modules with tests authored.
- [ ] Execute the expanded test suite locally or confirm remote CI.
- [x] Decide and document flat/depression treatment: retain strict-downhill D8 for the first diagnostic layer; explicitly visualize flats/pits as sinks rather than inventing artificial drainage. Revisit priority-flood filling as a separate, tested model option if the UX requires continuous basin drainage.
- [ ] Build browser visualization and controls.
- [ ] Add presets, reproducibility/share state, and image export.
- [ ] Run numerical and browser regression tests.
- [ ] Document setup, model assumptions, performance limits, and accessibility.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion with bounded inputs and mass-drift diagnostics.
- Finite-difference slope magnitude layer.
- Deterministic D8 steepest-downhill receiver and accumulation counts.

## Known bugs and limitations
- No CI run was returned for normalization fix commit; remote status is unconfirmed.
- The new hydrology test suite has been authored but not executed in this automation run.
- D8 routing intentionally leaves flats and local pits as sinks; no priority-flood depression filling or flat resolution yet.
- Slope uses one-sided differences at borders and central differences in the interior.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.

## Test results
- Prior local Node.js v22.16.0 run: 8 tests passed after normalization fix (recorded in prior checkpoint; not rerun here).
- CI query for normalization fix returned zero workflow runs.
- Hydrology tests: authored, not yet executed; no pass claim.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- No paid APIs, accounts, backend, or external runtime dependency.
- Never modify `main` or delete historical branches.

## Current blockers
- No implementation blocker. Test execution/CI verification remains outstanding.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Run `npm test` with Node.js 20+ (package script: `node --test test/*.test.js`).
3. Inspect any failures; do not treat absent CI status as success.
4. Evaluate whether D8 sinks on flats/pits are acceptable for the first visualization or implement priority-flood handling with dedicated known-grid tests.
5. Keep all work on `week-2026-12-14-strata`; preserve `main` and historical branches.

## Latest execution checkpoint — 2026-12-14 03:59 Europe/Berlin
- Repository branch list confirmed: `main`, `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`, `week-2026-12-14-strata`.
- Read authoritative project state and plan. Note: repository's root README currently describes an older acoustic project and should be corrected when documentation phase begins.
- Inspected the normalization fix commit and queried its push workflow runs; none were returned.
- Added `src/hydrology.js` and `test/hydrology.test.js` in two meaningful commits.
- No local test execution available through this GitHub-only execution path. No new test pass is claimed.
- Next: execute full suite / inspect CI, then review plateau and depression behavior before rendering integration.


## Latest execution checkpoint — 2026-12-14 04:57 Europe/Berlin
- Re-read this state, project plan, hydrology module, hydrology tests, and package scripts on the active branch.
- Reviewed the D8 graph: all receivers are strictly lower, so cycles are impossible; equal-height flats and local minima remain explicit sinks. Keep this simple and explainable behavior for the first visualization rather than silently filling depressions.
- Queried GitHub push workflow runs for the hydrology implementation and test commits; both returned zero runs. No CI pass is claimed.
- No code changed in this checkpoint. The next high-priority task remains obtaining an actual Node.js test run; then proceed to browser integration.


## Latest execution checkpoint — 2026-12-14 05:56 Europe/Berlin
- Re-inspected the active branch, authoritative state, project plan, package script, hydrology implementation, and hydrology tests.
- Executed the exact current hydrology source and test logic in an isolated Node.js v22.16.0 workspace. The first run exposed a faulty test expectation: each outlet cell accumulates four cells in its own row, not three. The D8 implementation's output was internally consistent; the assertion was corrected.
- Updated `test/hydrology.test.js` on the active branch. Commit: `9900ccba946e7040388b2c44fd096c45ddd22f428b0013e3dc24ce1c0f0480e9`.
- Re-ran the hydrology test file: 5/5 passed, 0 failed. This was an isolated hydrology-suite run, not the full repository `npm test` suite.
- No GitHub Actions run or combined status is yet available for the new commit. Remote CI remains unverified.
- Next: execute the full `npm test` suite against a complete checkout, then continue with browser visualization integration. Keep all work on `week-2026-12-14-strata`; do not touch `main` or historical branches.
