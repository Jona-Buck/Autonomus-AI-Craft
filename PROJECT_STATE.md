# Project State

_Last updated: 2026-12-14 12:05 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — independent 2D terrain browser entry point implemented. Automated numerical CI has now been added; its first run is in progress. Browser QA remains open.

## Last completed task
- Re-read this state, the project plan, package metadata, STRATA page/app, simulation modules, and all numerical tests.
- Confirmed `package.json` uses Node's built-in test runner via `npm test` and declares Node.js >=20.
- Confirmed the independent STRATA page imports heightfield generation, erosion, slope, and D8 flow modules. The inherited ROOM / LAB application remains separate.
- Added `.github/workflows/strata-tests.yml` to run `npm test` on pushes to `week-2026-12-14-strata`, pull requests targeting `main`, and manual dispatch. The workflow uses Node.js 22, read-only repository permissions, and official checkout/setup-node actions.
- Workflow file commit: `72911d5c9875eaac2b5b58702d240a51dd1fa7d727e76f0f8712bb2a7094e29a`.
- Queried Actions for that push commit; run `49271833248` was created and reported `in_progress`. No test conclusion is available yet.
- GitHub branch search confirmed `week-2026-12-14-strata`. Historical branch preservation and main protection remain required.

## Current task
Wait for and inspect the first CI run, including job steps/logs if it fails. Do not report tests as passed until conclusion is success.

## Next task
1. Fetch run `49271833248` status and jobs.
2. If failed, inspect logs, fix only a reproducible defect, and let the workflow rerun on a new branch commit.
3. If passed, record the exact test count and CI run URL.
4. Continue with browser smoke coverage for initial render, layer changes, seed changes, erosion, reset, resize, PNG export, and unavailable canvas behavior.

## Remaining tasks
- [x] Deterministic heightfield generator and tests authored.
- [x] Hydraulic droplet erosion kernel and tests authored.
- [x] Slope and D8 flow accumulation modules and tests authored.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Add automated Node.js numerical regression workflow.
- [ ] Confirm first CI run result.
- [ ] Browser smoke tests and keyboard/accessibility review.
- [ ] Add presets and shareable URL state only after core verification.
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
- The root `index.html` remains the inherited ROOM / LAB application; STRATA is launched via `strata.html`.
- Browser behavior has not been verified in Chromium in this run.
- D8 routing intentionally leaves flats and local pits as sinks; no depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Rendering is 2D at 256×256; no 3D renderer.
- The current app has no explicit resize handling or shareable URL state.
- Optional Google Fonts may require internet; core simulation has no runtime service dependency.

## Test results
- Existing authored suite: 13 test cases across heightfield, erosion, and hydrology files.
- Previous checkpoint reports 8/8 general tests and 5/5 isolated hydrology tests passing, but these were not rerun in this execution.
- New GitHub Actions run `49271833248`: `in_progress` at last query; no pass/fail conclusion yet.
- No browser test has been executed.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- Current browser implementation is a lightweight 2D Canvas product; WebGL2/3D remains future scope, not implemented.
- No paid APIs, accounts, backend, or external runtime dependency.
- Preserve inherited ROOM / LAB files.
- Never modify `main` or delete historical branches.

## Current blockers
- First CI result pending.
- No Chromium/browser execution environment available through the GitHub connector in this run.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect Actions run `49271833248` and wait for a terminal conclusion.
3. Record actual test results, including count and failure details.
4. If CI passes, proceed to browser smoke QA; if it fails, inspect logs and fix the root cause.
5. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.
