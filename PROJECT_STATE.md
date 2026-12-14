# Project State

_Last updated: 2026-12-14 06:57 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 6 — simulation kernels exist; application integration has not started.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M4 — slope and drainage diagnostics; transition to M5 rendering is blocked on replacing the inherited acoustic application entry point.

## Last completed task
- Inspected repository metadata, active branch state, recent commits, project plan, hydrology module/tests, package script, application entry point, visualization module, HTML, and CSS.
- Confirmed repository is public, writable through the Jona-Buck GitHub connection, and default branch is `main`.
- Confirmed active branch `week-2026-12-14-strata`; historical branches `week-2026-12-01-tidal-garden` and `week-2026-12-07-lab` remain present.
- Confirmed `package.json` runs `node --test test/*.test.js` and requires Node.js >=20.
- **Critical integration audit:** `index.html`, `src/app.js`, `src/visualization.js`, and `styles.css` still implement the inherited ROOM / LAB acoustic-reflection application. They do not import or display `heightfield.js`, `erosion.js`, or `hydrology.js`. The current branch therefore contains STRATA simulation kernels but not a usable STRATA browser product yet. Do not describe the browser visualization milestone as implemented.
- Queried GitHub Actions runs for the active branch: zero workflow runs returned. This is absence of CI evidence, not a passing CI result.
- Re-read the active branch state and STRATA plan. No source code was changed in this audit.

## Current task
Create a separate STRATA browser entry point without destroying inherited ROOM / LAB files. First inspect the full public APIs of `heightfield.js` and `erosion.js`, then build an accessible 2D canvas-based terrain explorer using the existing deterministic generation, erosion, slope, and D8 modules. Keep rendering separate from simulation math.

## Next task
Inspect the generator and erosion exports and their options. Then implement `strata.html`, `src/strata-app.js`, and a dedicated stylesheet (or a scoped section in a new `strata.css`). Include elevation/slope/flow layer selection, seed control, bounded erosion settings, reset/recompute, clear error handling, responsive canvas sizing, keyboard-accessible controls, and PNG export. Do not change the inherited ROOM / LAB entry point unless a separate, verified migration is deliberately planned.

## Remaining tasks
- [x] Deterministic heightfield generation and tests.
- [x] Hydraulic droplet erosion kernel and regression tests.
- [x] Slope magnitude and D8 flow accumulation modules with tests authored.
- [ ] Execute the full repository test suite with Node.js >=20.
- [x] Decide and document flat/depression treatment: strict-downhill D8 retains flats/pits as visible sinks.
- [ ] Audit existing app integration; critical mismatch found and recorded.
- [ ] Build an independent STRATA browser entry point and visualization.
- [ ] Add presets, reproducibility/share state, and image export.
- [ ] Run numerical and browser regression tests.
- [ ] Correct root README and document setup, model assumptions, performance limits, and accessibility.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion with bounded inputs and mass-drift diagnostics.
- Finite-difference slope magnitude layer.
- Deterministic D8 steepest-downhill receiver and accumulation counts.
- Five hydrology tests authored; prior isolated hydrology test run reported 5/5 passing.

## Known bugs and limitations
- The active branch's root browser application is still ROOM / LAB acoustic software; STRATA kernels are not connected to the UI.
- No GitHub Actions workflow runs are present for the active branch at the time of this audit.
- Full `npm test` suite has not been run against a complete checkout in this execution.
- D8 routing intentionally leaves flats and local pits as sinks; no priority-flood depression filling or flat resolution.
- Slope uses one-sided differences at borders and central differences in the interior.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Browser/GPU behavior for STRATA remains untested because no STRATA browser entry point exists yet.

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

## Latest execution checkpoint — 2026-12-14 06:57 Europe/Berlin
- Inspected repository metadata, active branch state, recent commits, plan, hydrology implementation/tests, package scripts, app entry point, HTML, and CSS.
- Confirmed an important scope mismatch: current root UI remains ROOM / LAB acoustic code. STRATA math modules exist but are not integrated into the browser application.
- Queried Actions for the active branch; zero workflow runs were returned. No CI pass is claimed.
- Updated this state document to prevent future runs from assuming visualization already exists.
- No source files were changed; no tests were run in this audit.
- Next focused task: inspect heightfield/erosion APIs and implement a separate STRATA browser entry point while preserving ROOM / LAB assets.
