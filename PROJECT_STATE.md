# Project State

_Last updated: 2026-12-14 12:56 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — independent 2D terrain browser entry point implemented. Numerical CI checkout issue diagnosed and corrected; the second run is now executing.

## Last completed task
- Read the project state and package metadata from the active branch.
- Confirmed `npm test` uses Node's built-in test runner and Node.js >=20 is required.
- First CI run `49271833248` failed before tests: checkout attempted to fetch the event SHA as an advertised ref and Git returned `couldn't find remote ref`. Node setup and `npm test` were skipped; this was not a test failure.
- Updated `.github/workflows/strata-tests.yml` to pass `${{ github.ref }}` explicitly to `actions/checkout`.
- Workflow fix commit: `c258b7fcada1cd53a9469f62a999e22627c1199504c37b77b55045502fbda199`.
- Corrected push-triggered run `49280657333` was created. Its job `151622307120` is currently in progress; checkout is still running, Node setup and tests are pending.
- Branch inventory confirms `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`, and `week-2026-12-14-strata`.

## Current task
Inspect run `49280657333` until it reaches a terminal conclusion. Confirm checkout, Node setup, and `npm test` execute. If it fails, inspect job logs and fix only a reproducible cause.

## Next task
1. Fetch the latest status and job steps for run `49280657333`.
2. If successful, record the exact test count and run URL.
3. If failed, diagnose from logs and make a minimal correction.
4. Then add real Chromium smoke coverage for initial render, layer changes, seed changes, erosion, reset, resize, PNG export, and unsupported canvas behavior.

## Remaining tasks
- [x] Deterministic heightfield generator and tests authored.
- [x] Hydraulic droplet erosion kernel and tests authored.
- [x] Slope and D8 flow accumulation modules and tests authored.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js numerical regression workflow added.
- [x] Diagnose first workflow failure as checkout ref fetch, not test failure.
- [x] Configure checkout to use the event ref explicitly.
- [ ] Confirm corrected CI run and numerical test results.
- [ ] Browser smoke tests and keyboard/accessibility review.
- [ ] Presets and shareable URL state, only after core verification.
- [ ] Final performance, documentation, and limitations review.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion with bounded inputs and mass-drift diagnostics.
- Finite-difference slope magnitude layer.
- Deterministic D8 steepest-downhill receiver and accumulation counts.
- Separate 2D canvas browser app with elevation/slope/flow layers, point inspection, erosion, reset, and PNG export.
- Invalid seed handling preserves the last valid terrain and reports validation feedback.
- PNG export reports missing terrain and browser security failures.

## Known bugs and limitations
- Root `index.html` remains the inherited ROOM / LAB application; STRATA launches via `strata.html`.
- Browser behavior has not been verified in Chromium.
- D8 routing intentionally leaves flats and local pits as sinks; no depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Rendering is 2D at 256×256; no 3D renderer.
- Explicit resize handling and shareable URL state are not implemented.
- Optional Google Fonts may require internet; core simulation has no runtime service dependency.

## Test results
- Existing authored suite: 13 test cases across heightfield, erosion, and hydrology files.
- Previous checkpoint reports 8/8 general tests and 5/5 isolated hydrology tests passing; not rerun here.
- CI run `49271833248`: failure before tests due to checkout ref fetch; test command skipped.
- Corrected CI run `49280657333`: in progress at last inspection; checkout step in progress, test step pending.
- No browser test has been executed.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- Current browser implementation is a lightweight 2D Canvas product; WebGL2/3D remains future scope.
- No paid APIs, accounts, backend, or external runtime dependency.
- Preserve inherited ROOM / LAB files.
- Never modify `main` or delete historical branches.

## Current blockers
- Corrected CI run `49280657333` has not yet reached a verified conclusion.
- No Chromium/browser execution environment is available through the GitHub connector in this run.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect GitHub Actions run `49280657333`.
3. Confirm checkout and test execution from job steps/logs; never infer a pass from workflow creation.
4. Record the actual test count and outcome.
5. Proceed to Chromium browser QA only after numerical CI is verified.
6. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.
