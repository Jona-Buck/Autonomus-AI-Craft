# Project State

_Last updated: 2026-12-14 12:56 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — independent 2D terrain browser entry point implemented. CI compatibility work is in progress because the repository uses SHA-256 Git object IDs, which the hosted runner's default SHA-1 Git client cannot fetch directly.

## Last completed task
- Read project state and package metadata from the active branch.
- Confirmed `npm test` uses Node's built-in test runner and Node.js >=20 is required.
- CI run `49271833248` failed before tests because checkout attempted to fetch the event SHA as an advertised ref.
- CI run `49280657333` also failed before tests. Explicitly selecting `${{ github.ref }}` fixed the ref selection, but runner Git then reported `fatal: mismatched algorithms: client sha1; server sha256`. This confirms the repository's SHA-256 object format is incompatible with ordinary checkout on this runner. Node setup and `npm test` were skipped.
- Replaced Git checkout with a read-only GitHub API tarball download for the branch snapshot. The workflow now uses `curl` with the built-in read-only token and extracts the archive; no Git object negotiation is needed. It retains Node.js 22 and `npm test`.
- Compatibility workflow commit: `95699ae73ea67737c00b0ef35000782adf62359f46f86a94b2f8eff5d8cfb863`.
- The corrected archive workflow has just been saved; its push-triggered run has not yet been queried.
- Branch inventory confirms `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`, and `week-2026-12-14-strata`.

## Current task
Inspect the workflow run triggered by commit `95699ae73ea67737c00b0ef35000782adf62359f46f86a94b2f8eff5d8cfb863`. Confirm archive download, Node setup, and `npm test` execute. If it fails, inspect logs and fix the root cause.

## Next task
1. Fetch push-event workflow runs for the archive-workflow commit.
2. Inspect job steps and logs.
3. If successful, record the exact test count and run URL.
4. If failed, diagnose and make a minimal correction.
5. Then add real Chromium smoke coverage for initial render, layer changes, seed changes, erosion, reset, resize, PNG export, and unsupported canvas behavior.

## Remaining tasks
- [x] Deterministic heightfield generator and tests authored.
- [x] Hydraulic droplet erosion kernel and tests authored.
- [x] Slope and D8 flow accumulation modules and tests authored.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js numerical regression workflow added.
- [x] Diagnose checkout SHA-ref failure.
- [x] Diagnose SHA-1 client versus SHA-256 repository incompatibility.
- [x] Replace Git checkout with GitHub API branch archive download.
- [ ] Confirm archive-based CI run and numerical test results.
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
- CI run `49271833248`: checkout ref failure; tests skipped.
- CI run `49280657333`: checkout failed with SHA-1 client / SHA-256 server mismatch; tests skipped.
- Archive-based workflow is committed; new run and actual test result pending.
- No browser test has been executed.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- Current browser implementation is a lightweight 2D Canvas product; WebGL2/3D remains future scope.
- CI obtains a source archive through GitHub REST API because the hosted runner's Git client cannot negotiate the repository's SHA-256 object format.
- No paid APIs, accounts, backend, or external runtime dependency.
- Preserve inherited ROOM / LAB files.
- Never modify `main` or delete historical branches.

## Current blockers
- Archive-based CI run and numerical test result are not yet verified.
- No Chromium/browser execution environment is available through the GitHub connector in this run.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect GitHub Actions for commit `95699ae73ea67737c00b0ef35000782adf62359f46f86a94b2f8eff5d8cfb863`.
3. Confirm archive download, Node setup, and test execution from job steps/logs; do not infer a pass.
4. Record the actual test count and outcome.
5. Proceed to Chromium browser QA only after numerical CI is verified.
6. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.
