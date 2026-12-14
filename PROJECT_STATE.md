# Project State

_Last updated: 2026-12-14 12:56 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — independent 2D terrain browser entry point implemented. The full repository Node.js regression suite now passes in GitHub Actions. Browser QA remains open.

## Last completed task
- Read project state and package metadata from the active branch.
- Diagnosed two CI setup failures: first, checkout tried to fetch the event SHA as an advertised ref; second, explicit branch checkout exposed that the repository uses SHA-256 Git object IDs while the hosted runner's Git client expects SHA-1.
- Replaced Git checkout with a read-only GitHub REST API tarball download of the branch snapshot. The workflow retains Node.js 22 and `npm test`.
- Workflow compatibility commit: `95699ae73ea67737c00b0ef35000782adf62359f46f86a94b2f8eff5d8cfb863`.
- Verified Actions run `49280809759` succeeded. Job `151622840991` completed all steps: archive download, Node.js setup, and `npm test`.
- Full TAP output: **52 tests, 52 passed, 0 failed, 0 skipped**, duration approximately 399 ms, Node.js v22.23.5. This includes both STRATA numerical tests and existing ROOM / LAB tests.
- Run URL: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49280809759
- Branch inventory confirms `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`, and `week-2026-12-14-strata`.

## Current task
Move from numerical CI to browser QA. Inspect the STRATA HTML, app, and CSS and design real Chromium smoke tests for the existing interaction paths. Do not treat Node tests as browser evidence.

## Next task
1. Add a reproducible browser test setup with a free Playwright/Chromium workflow, if feasible without unnecessary runtime dependencies.
2. Cover initial render, layer changes, valid/invalid seed changes, erosion, reset, resize, PNG export, and unsupported canvas behavior.
3. Run browser tests and fix only reproducible defects.
4. Review keyboard navigation, accessible labels, responsive layout, and performance.

## Remaining tasks
- [x] Deterministic heightfield generator and tests authored.
- [x] Hydraulic droplet erosion kernel and tests authored.
- [x] Slope and D8 flow accumulation modules and tests authored.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js numerical regression workflow added.
- [x] Diagnose checkout failures and use API archive compatible with SHA-256 repository.
- [x] Verify full Node.js regression suite: 52/52 passed in GitHub Actions.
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
- GitHub Actions run `49280809759`: **success**.
- Node.js v22.23.5, `npm test`: **52 tests, 52 passed, 0 failed, 0 skipped**.
- The passing suite includes acoustic ROOM / LAB regressions as well as heightfield, erosion, slope, and D8 hydrology tests.
- This is numerical/unit-test evidence only; no Chromium/browser test has been executed.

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
- Chromium/browser test environment and test coverage are not yet configured.
- Browser accessibility and responsive behavior remain unverified.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect `strata.html`, `strata.css`, and `src/strata-app.js`.
3. Add a reproducible Playwright/Chromium test job using a source archive (do not use git checkout because this repository uses SHA-256 object IDs).
4. Exercise the app's actual controls and assert canvas/render/status behavior.
5. Record browser test results separately from the 52 passing Node tests.
6. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.
