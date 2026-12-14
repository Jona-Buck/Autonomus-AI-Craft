# Project State

_Last updated: 2026-12-14 08:58 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — independent STRATA browser entry point is implemented; automated verification and browser QA are the active focus.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — independent 2D terrain browser entry point implemented; documentation now distinguishes STRATA from the inherited ROOM / LAB application. Full regression and browser QA remain open.

## Last completed task
- Inspected repository metadata, active branch state, recent commits, project plan, hydrology module/tests, package script, application entry point, visualization module, HTML, and CSS.
- Confirmed repository is public, writable through the Jona-Buck GitHub connection, and default branch is `main`.
- Confirmed active branch `week-2026-12-14-strata`; historical branches `week-2026-12-01-tidal-garden` and `week-2026-12-07-lab` remain present.
- Confirmed `package.json` runs `node --test test/*.test.js` and requires Node.js >=20.
- **Critical integration audit:** `index.html`, `src/app.js`, `src/visualization.js`, and `styles.css` still implement the inherited ROOM / LAB acoustic-reflection application. They do not import or display `heightfield.js`, `erosion.js`, or `hydrology.js`. The current branch therefore contains STRATA simulation kernels but not a usable STRATA browser product yet. Do not describe the browser visualization milestone as implemented.
- Queried GitHub Actions runs for the active branch: zero workflow runs returned. This is absence of CI evidence, not a passing CI result.
- Re-read the active branch state and STRATA plan. No source code was changed in this audit.

## Current task
Reconcile documentation and evidence, then run the full test suite and STRATA-specific browser smoke coverage in a complete Node.js >=20 checkout. Review invalid seed handling, canvas failure, resizing, keyboard accessibility, and export.

## Next task
Use a full Node.js >=20 checkout to run `npm test`; then run STRATA-specific Chromium smoke tests for initial render, layer changes, seed changes, erosion, reset, resize, PNG export, and unsupported canvas behavior. Fix only reproducible defects with regression tests. Do not change the inherited ROOM / LAB entry point.

## Remaining tasks
- [x] Deterministic heightfield generation and tests.
- [x] Hydraulic droplet erosion kernel and regression tests.
- [x] Slope magnitude and D8 flow accumulation modules with tests authored.
- [ ] Execute the full repository test suite with Node.js >=20.
- [x] Decide and document flat/depression treatment: strict-downhill D8 retains flats/pits as visible sinks.
- [x] Add an independent STRATA browser entry point without replacing ROOM / LAB.
- [ ] Add browser smoke coverage for initial render, layer changes, seed changes, erosion, resize, PNG export, and unsupported canvas.
- [ ] Add presets and shareable URL state.
- [ ] Run numerical and browser regression tests.
- [x] Correct root README to document both ROOM / LAB and the separate STRATA entry point, setup, controls, model assumptions, and current verification limits. Performance and accessibility documentation remain open.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion with bounded inputs and mass-drift diagnostics.
- Finite-difference slope magnitude layer.
- Deterministic D8 steepest-downhill receiver and accumulation counts.
- Five hydrology tests authored; prior isolated hydrology test run reported 5/5 passing.

## Known bugs and limitations
- The inherited root browser application remains ROOM / LAB; STRATA is launched separately via `strata.html`.
- Full npm test suite and browser QA have not been executed in this run.
- D8 routing intentionally leaves flats and local pits as sinks; no priority-flood depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Canvas rendering is 2D and currently uses a 256×256 grid; no 3D terrain renderer yet.
- Google Fonts are an optional external visual enhancement; core functionality has no runtime service dependency.

## Test results
- Prior local Node.js v22.16.0 run: 8 tests passed after normalization fix (recorded in prior checkpoint; not rerun here).
- Prior isolated hydrology suite: 5/5 passed, per prior execution record; not rerun in this audit.
- GitHub Actions active-branch query: 0 workflow runs returned.
- Full repository `npm test`: not executed in this audit.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- No paid APIs, accounts, backend, or external runtime dependency.
- Preserve inherited ROOM / LAB files while adding a dedicated STRATA entry point.
- Never modify `main` or delete historical branches.

## Current blockers
- No fundamental simulation blocker identified.
- Product integration is not complete: current HTML/JS/CSS still belong to ROOM / LAB.
- Full local test execution and remote CI verification remain unavailable/unconfirmed in this run.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect `src/heightfield.js` and `src/erosion.js` exports and option contracts.
3. Build a separate STRATA page and app; do not overwrite the acoustic entry point.
4. Connect seeded heightfield generation, optional erosion, slope, and flow accumulation to layer rendering.
5. Execute `npm test` with Node.js >=20 in a complete checkout.
6. Add browser smoke coverage for initial render, layer changes, seed changes, erosion, resize, PNG export, and unsupported canvas behavior.
7. Keep all work on `week-2026-12-14-strata`; preserve `main` and all historical branches.

## Latest execution checkpoint — 2026-12-14 08:04 Europe/Berlin\n- Read project state, plan, and current simulation module APIs before implementation.\n- Added `strata.html`, `strata.css`, and `src/strata-app.js` as a separate browser product; inherited ROOM / LAB files were preserved.\n- Connected deterministic generation, droplet erosion, slope, D8 accumulation, layer switching, live cell inspection, reset, and PNG export.\n- Corrected a potential argument-spread overflow in layer maximum calculation and aligned canvas backing dimensions to the 256×256 simulation grid.\n- GitHub commits: `3eb77f79`, `e8987636`, `712c101b`, `fbedbadd`, plus the canvas dimension correction.\n- Files were written through the GitHub connector. No local browser or npm test execution was available in this run; do not claim runtime tests passed.\n- Next: run `npm test` and browser smoke tests; inspect actual app visually and address any integration defects.\n

## Latest execution checkpoint — 2026-12-14 08:58 Europe/Berlin
- Re-read the active branch state, project plan, browser HTML/JS/CSS, simulation modules, relevant tests, package metadata, and README.
- Confirmed active branch `week-2026-12-14-strata`; `main` and both historical weekly branches remain present.
- Verified statically that `strata.html` loads its dedicated stylesheet and app module, and the app imports the actual generator, erosion, slope, and flow exports. ROOM / LAB files remain separate.
- Corrected the root README, which previously documented only ROOM / LAB, with STRATA launch instructions, controls, model assumptions, limitations, and explicit verification status.
- README commit: ab2651ac97a83140f6179eee290f2ca3852aec74243a0920237cb9e5f9832eec.
- No application source behavior changed. No local Node/browser runtime was available in this run; no new test pass is claimed. Full `npm test`, browser smoke, keyboard accessibility, and URL-state work remain open.
- Resume with a full Node.js >=20 checkout and browser QA before optional features.


## Latest execution checkpoint — 2026-12-14 10:05 Europe/Berlin
- Re-inspected the active branch state, project plan, recent commit history, root contents, and Actions runs.
- Confirmed active branch head remains on `week-2026-12-14-strata`; `main` and both historical weekly branches remain present and untouched.
- Reconciled stale phase/task text: the independent STRATA page and app are already present and imported by `strata.html`; current work is verification, not initial integration.
- Confirmed the repository Actions API returned zero workflow runs for the active STRATA branch. This is not a passing CI result.
- The large `BROWSER_QA_RESULT.md` is legacy QA history for the prior ROOM / LAB project (its reported checks include audio/WAV behavior); it is not evidence that STRATA browser checks passed.
- No application source changes made and no tests claimed. GitHub connector provides repository read/write operations but no local Node.js/Chromium execution environment in this run.
- Next: execute `npm test` and STRATA-specific browser smoke tests in a real Node.js >=20 + Chromium checkout; then address reproducible defects only.


## Latest execution checkpoint — 2026-12-14 11:04 Europe/Berlin
- Re-read PROJECT_STATE.md, STRATA_PLAN.md, package.json, STRATA HTML/CSS/app, simulation modules, and all three core test files from the active branch.
- Confirmed the independent STRATA page imports the heightfield, erosion, slope, and D8 modules. The app is separate from the inherited ROOM / LAB page.
- Found a concrete UI resilience defect: an invalid manually entered seed threw from a change handler, producing an uncaught event error. Generation now marks the field invalid, preserves the last valid terrain, and reports the validation message. Generation errors are contained and reported.
- Hardened PNG export against missing terrain and browser canvas security errors, with status feedback.
- Commit: 7f086b33ca59726733089328da8443252090e022d90bb37e8446e9db295f8b78. The updated app was fetched again from GitHub after the write.
- No Node.js or browser execution was available through the connected GitHub file interface; no tests or browser behavior are claimed as run. Existing test suite has 13 test cases across heightfield, erosion, and hydrology files, but remains unexecuted in this run.
- Next: run npm test with Node.js >=20 and browser smoke tests in Chromium; add coverage for invalid seed preservation and export failure behavior. Preserve main and historical branches.
