# Project State

_Last updated: 2026-12-14 14:04 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — standalone 2D terrain browser app implemented. Numerical regression is green (52/52). Reproducible Chromium smoke-test infrastructure has now been added; its first hosted run is pending.

## Last completed task
- Re-read this state and inspected `strata.html`, `strata.css`, `src/strata-app.js`, package metadata, and the existing numerical workflow.
- Added Playwright as a development-only dependency and `npm run test:browser`.
- Added seven Chromium smoke cases: initial canvas/diagnostics, layer selection and ARIA pressed state, invalid seed preservation, valid seed regeneration, erosion/reset, PNG download, and narrow-screen horizontal overflow.
- Added a dedicated GitHub Actions workflow using the same GitHub REST tarball approach as the numerical workflow. This avoids Git checkout incompatibility with the repository's SHA-256 object format.
- Removed setup-node's npm cache option because this branch has no package lockfile; otherwise the cache setup would fail before dependency installation.
- Files added: `playwright.config.js`, `browser-tests/strata.spec.js`, `.github/workflows/strata-browser.yml`.
- Updated `package.json` with `@playwright/test` and the browser test script.
- Browser workflow and tests are committed; the first hosted execution has not yet been verified.

## Current task
Inspect the first Chromium Actions run. Fix only reproducible failures, then rerun the browser workflow and numerical regression suite.

## Next task
1. Retrieve the newest Actions run for this branch and inspect its job steps and test output.
2. Resolve any Playwright setup or assertion failures.
3. Add a lockfile if dependency reproducibility warrants it; do not enable npm caching until a lockfile exists.
4. Review keyboard navigation and accessible naming; add tests for canvas fallback only if a reliable browser-level simulation is available.
5. Consider explicit canvas resize behavior only after browser results identify a real need.

## Remaining tasks
- [x] Deterministic heightfield generator and tests.
- [x] Hydraulic droplet erosion kernel and tests.
- [x] Slope and D8 flow accumulation modules and tests.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js regression workflow.
- [x] Verify Node.js regression suite: 52/52 passed in Actions run `49280809759`.
- [x] Add Playwright/Chromium test tooling and seven browser smoke cases.
- [x] Add dedicated Chromium GitHub Actions workflow.
- [ ] Verify first Chromium workflow run and address real failures.
- [ ] Keyboard/accessibility review.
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
- Playwright smoke coverage authored for the primary existing browser interactions.

## Known bugs and limitations
- Root `index.html` remains the inherited ROOM / LAB application; STRATA launches via `strata.html`.
- Chromium tests have been authored but are not yet confirmed passing.
- Current mobile smoke test checks horizontal overflow at 390px, not physical-device behavior.
- Keyboard inspection of individual terrain samples is not implemented; map inspection currently uses pointer movement.
- D8 routing intentionally leaves flats and local pits as sinks; no depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Rendering is 2D at 256×256; no 3D renderer.
- Explicit canvas resize logic and shareable URL state are not implemented.
- Optional Google Fonts may require internet; core simulation has no runtime service dependency.

## Test results
- GitHub Actions run `49280809759`: **success**.
- Node.js v22.23.5, `npm test`: **52 tests, 52 passed, 0 failed, 0 skipped**.
- Browser test code now contains seven Playwright cases, but no browser test result is claimed until the new workflow completes.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- Current browser implementation is a lightweight 2D Canvas product; WebGL2/3D remains future scope.
- CI obtains a source archive through GitHub REST API because the hosted runner's Git client cannot negotiate the repository's SHA-256 object format.
- Playwright is a development-only dependency; no paid APIs or runtime services.
- Preserve inherited ROOM / LAB files.
- Never modify `main` or delete historical branches.

## Current blockers
- First Chromium Actions run has not yet been inspected.
- Keyboard accessibility and unsupported-canvas fallback remain unverified.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect the latest run for `.github/workflows/strata-browser.yml`.
3. Inspect job logs before changing tests; distinguish environment failures from app defects.
4. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.
5. Do not claim browser success until the Chromium workflow reports success.
