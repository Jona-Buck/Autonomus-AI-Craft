# Project State

_Last updated: 2026-12-14 15:56 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — standalone 2D terrain browser app implemented. Numerical regression and hosted Chromium smoke tests both pass on the current branch.

## Last completed task
- Read this state before inspecting current GitHub branch and Actions history.
- Reviewed the actual STRATA markup, styles, app logic, browser tests, and CI workflow.
- Added keyboard inspection to the terrain canvas: it is focusable, has a visible focus indicator, describes its controls to assistive technology, and supports arrow keys, Shift+arrows (10-sample steps), and Home (return to centre).
- Made the sample readout a polite live region and dynamically updates the canvas accessible name with the inspected coordinates and values.
- Added a Playwright regression test for keyboard navigation and focusability. Four implementation/test files were committed separately on this branch: `9794f6b`, `a0e121d`, `907df9e`, and `142ea9f` (full SHAs available in Git history).
- Confirmed active branch head: `4763fa5600ec6e557e5b295386bbaf46cc9fd7520d87ea4bdedaabdb51d856b3`.
- Inspected latest branch Actions run for `.github/workflows/strata-browser.yml`: run `49292975866`, conclusion `success`.
- Inspected the Chromium job and its logs. All setup steps completed, including source archive download, Node.js setup, dependency install, Chromium install, numerical tests, and browser tests.
- Numerical regression in this run: **52 tests, 52 passed, 0 failed, 0 skipped**.
- Playwright/Chromium smoke tests: **7 passed** in 4.1 seconds. Cases cover initial canvas/diagnostics, diagnostic layer switching and pressed state, invalid seed preservation, valid seed regeneration, erosion/reset, PNG download, and 390px viewport overflow.
- Confirmed the branch list contains `main`, `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`, and `week-2026-12-14-strata`; no branch was changed or deleted in this run.

## Current task
Verify the newly added keyboard interaction in hosted Chromium CI, then continue accessibility review of labels, focus order, contrast, and reduced-motion behavior.

## Next task
1. Inspect the new Actions run triggered by the keyboard-accessibility commits and verify all eight browser tests plus the 52 numerical tests.
2. Review remaining controls for accessible naming and focus order; add assertions only for actual user-facing requirements.
3. Evaluate canvas fallback and resize behavior; document limitations if no reliable implementation is justified.
4. Review color contrast and reduced-motion behavior, then run a final accessibility/performance pass.

## Remaining tasks
- [x] Deterministic heightfield generator and tests.
- [x] Hydraulic droplet erosion kernel and tests.
- [x] Slope and D8 flow accumulation modules and tests.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js regression workflow.
- [x] Verify Node.js regression suite: 52/52 passed in Actions run `49280809759`.
- [x] Add Playwright/Chromium test tooling and seven browser smoke cases.
- [x] Add dedicated Chromium GitHub Actions workflow.
- [x] Verify Chromium workflow: run `49292975866` succeeded; 7/7 browser tests passed.
- [x] Verify combined numerical regression in Chromium run: 52/52 passed.
- [x] Add keyboard-accessible terrain sample inspection and focused Playwright coverage.
- [ ] Complete remaining keyboard/accessibility review and focused automated coverage.
- [ ] Canvas fallback and responsive resize review.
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
- Playwright smoke coverage for the primary browser interactions.

## Known bugs and limitations
- Root `index.html` remains the inherited ROOM / LAB application; STRATA launches via `strata.html`.
- Existing mobile smoke test checks horizontal overflow at 390px, not physical-device behavior or full mobile usability.
- Terrain samples can now be inspected with keyboard arrows; Shift+arrows moves by ten samples and Home returns to the centre. Full keyboard and screen-reader audit remains open.
- Full accessibility conformance has not been assessed; the current tests are smoke checks, not an audit.
- D8 routing intentionally leaves flats and local pits as sinks; no depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Rendering is 2D at 256×256; no 3D renderer.
- Explicit canvas resize logic and shareable URL state are not implemented.
- Optional Google Fonts may require internet; core simulation has no runtime service dependency.

## Test results
- Numerical Actions run `49280809759`: **success**; 52 tests, 52 passed, 0 failed, 0 skipped.
- Chromium Actions run `49292975866`: **success**; 7 Playwright tests passed, including all 52 numerical regression tests.
- Chromium job: `151664922383`; all seven job steps completed successfully.
- Browser log reports 7 passed in 4.1 seconds.
- GitHub Actions emitted a Node.js 20 deprecation warning for an action runtime; this did not fail the run and should be reviewed when updating workflow actions.
- No physical-device testing or full accessibility audit has been performed.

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
- No critical CI blocker is known.
- The new keyboard interaction is implemented but has not yet been verified by the hosted browser workflow.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Continue only on `week-2026-12-14-strata`.
3. Inspect the newest Actions run after commit `142ea9f` and verify the keyboard test before further changes.
4. Continue focused accessibility review; do not claim WCAG conformance from smoke tests.
5. Preserve `main`, inherited ROOM / LAB, and all historical branches.
