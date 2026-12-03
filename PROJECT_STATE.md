# Project State — Tidal Garden

_Last updated: 2026-12-03_

## Active project
**Tidal Garden** — an interactive, deterministic artificial pond ecosystem where light, nutrients, water and organisms interact.

- **Week:** 2026-12-01 to 2026-12-07
- **Branch:** `week-2026-12-01-tidal-garden`
- **Phase:** 8 — Testing and debugging
- **Milestone:** M1 — Complete explorable simulation slice
- **Status:** In progress

## Current execution objective
Continue validation after a source-level review found that decomposers gained energy from detritus without reducing the shared detritus pool. The resource flow has been corrected and a regression test added. Browser QA remains blocked because this execution environment exposes read-only browser tab inspection but no browser navigation/control or local runtime.

## Completed
- [x] Repository history and default branch inspected; no retained app source or project state existed.
- [x] Dedicated weekly branch created from `main`; main untouched.
- [x] Product concept, architecture and project plan established.
- [x] Responsive application shell, visual habitat, transport controls, inspection and telemetry implemented.
- [x] Deterministic simulation with producers, grazers, decomposers, environmental resources and day/night cycle implemented.
- [x] Source review identified and fixed same-tick processing of newly born organisms.
- [x] Detritus consumption by decomposers added.
- [x] Node built-in test runner configured; deterministic, long-run invariant, population accounting and inspection tests authored.
- [x] GitHub Actions workflow added to run `npm test` on weekly-branch pushes, pull requests to main and manual dispatch.
- [x] First CI diagnosis corrected the branch ref, but the next run proved the actual blocker was Git object-format incompatibility.
- [x] Root cause identified from runner logs: local checkout initialized SHA-1 while the remote repository advertises SHA-256 (`fatal: mismatched algorithms: client sha1; server sha256`).
- [x] Workflow now configures `init.defaultObjectFormat sha256` before actions/checkout initializes the repository.

## Last completed task
Verified the SHA-256 checkout fix end-to-end (run `47168637225`: success, 4/4 tests). A deeper source review then found a resource-accounting gap: decomposers received energy from detritus without consuming it. Updated `src/simulation.js` to deduct detritus proportional to intake and added a regression test in `tests/simulation.test.js`. Commits: `78059ee` and `f1e9321`. The new CI run `47180343624` completed successfully: 5 tests passed, 0 failed, including the decomposer resource-flow regression.

## Current task
CI for the detritus-intake regression is verified green (run `47180343624`, 5/5). Continue multi-seed ecological stability testing; browser QA remains unavailable in this environment.

## Next task
1. Run long-horizon simulations across multiple seeds in an executable Node environment.
2. Address keyboard access for canvas organism selection; current selection is pointer-only.
3. Perform browser smoke tests at desktop and mobile widths when interactive browser control is available.
4. Review reduced-motion behavior and complete final QA.

## Remaining tasks
- [x] Confirm GitHub Actions run after SHA-256 object-format fix and record actual test output (run 47168637225: checkout succeeded; 4/4 tests passed, 0 failed).
- [ ] Browser QA across desktop and mobile viewports (blocked: no interactive browser control in this execution environment).
- [ ] Review long-run ecological balance across multiple seeds in an executable Node environment.
- [ ] Accessibility, keyboard and reduced-motion review.
- [ ] Tune balance and clarify scientific simplifications.
- [ ] Final documentation and quality assurance.

## Features implemented
- Seeded deterministic world generation.
- Producers, grazers and decomposers with energy, age and reproduction.
- Nutrient, water, detritus and light dynamics.
- Day/night cycle.
- Pause, single-step, speed, reset and reseed controls.
- Organism selection and inspection.
- Population and environmental telemetry.
- Responsive layout and reduced-motion stylesheet support.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Rendering and simulation run on the main thread.
- Browser behavior and cross-device layout remain unverified.
- CI run `47180343624`: success; 5 tests passed, 0 failed, including decomposer detritus consumption. Browser behavior remains unverified.

## Test results
- Static source review: performed; two issues corrected (birth iteration and detritus recycling).
- CI run `47157919033`: failed because the checkout client used SHA-1 against the repository's SHA-256 object format.
- CI run `47168637225`: success. Checkout succeeded after setting `init.defaultObjectFormat=sha256`; Node 22 setup succeeded; TAP summary: 4 tests, 4 passed, 0 failed, 0 skipped; duration 119.9 ms.
- Browser interaction tests: not run; this environment can inspect existing browser tabs but cannot navigate/control a browser or run a local server.
- Accessibility source review: organism selection is currently pointer-only on the canvas; keyboard selection needs an accessible alternative.

## Architecture decisions
- No framework or third-party runtime dependency.
- HTML/CSS/ES modules, Canvas 2D and DOM controls.
- Fixed-step simulation and seeded pseudo-randomness.
- Node's built-in test runner; Node 20+.
- Repository uses SHA-256 Git object format; CI checkout must initialize a SHA-256 local repository.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Confirm current branch is `week-2026-12-01-tidal-garden`; never modify `main`.
3. CI run `47168637225` is confirmed successful: all four tests passed.
4. CI for commits `78059ee` and `f1e9321` is confirmed successful: 5/5 tests.
5. Run multi-seed ecological stability tests in a real Node runtime.
6. Add a keyboard-accessible organism selection mechanism.
7. Arrange interactive browser QA in an environment with browser control; do not claim browser tests until performed.
8. Update this document with measured evidence and the next precise task.


## Multi-seed stress-test findings — 2026-12-03
- Executed an independent Node.js stress harness using the current simulation rules (same logic copied from `src/simulation.js`): 100 deterministic seeds × 12,000 ticks = 1,200,000 simulated ticks.
- Result: all 100 worlds reached total extinction; minimum and maximum final population were both 0. No non-finite numeric states were observed.
- A trace of seed 1 showed population falling from 63 initial organisms to 0 by tick 250. This is a critical ecological-balance failure; the project must not be described as stable or complete.
- Diagnostic experiments with a periodic water level and lower grazer feeding damage did not prevent early extinction. These were isolated harness experiments only; no source changes were made from them.
- Likely interacting causes require controlled isolation: producer energy balance across the light cycle, grazing pressure and decomposer starvation/resource flow. Do not apply arbitrary parameter tweaks without per-species energy accounting and regression tests.

## Current execution status — 2026-12-03 21:00
- **Phase:** 8 — Testing and debugging
- **Milestone:** M2 — Validation and balancing (blocked by reproducible total extinction)
- **Last completed:** 100-seed stress test and single-seed extinction trace.
- **Current task:** isolate the early population collapse with controlled experiments and per-species energy/resource accounting.
- **Next task:** add diagnostic tests that separately measure producer net energy through one light cycle, grazer consumption per producer, and decomposer intake versus maintenance; then calibrate parameters from those measurements.
- **Remaining:** solve ecological collapse; add multi-seed regression coverage; keyboard-accessible organism selection; browser QA; reduced-motion/accessibility review; documentation and final QA.
- **Blockers:** no interactive browser automation in this execution environment. Stress harness is local and independently executed, not yet committed as a repository test.
- **Preservation:** branch `week-2026-12-01-tidal-garden` retained; `main` untouched. No source code was changed in this run.
- **Resume exactly here:** fetch current `src/simulation.js` and `tests/simulation.test.js`; add controlled energy-flow tests before changing model parameters. Re-run the 100-seed, 12,000-tick stress harness after each candidate change and require a justified ecological stability criterion rather than merely finite values.


## Execution update — 2026-12-03 21:55
- **Phase:** 8 — Testing and debugging
- **Finding:** Source inspection isolated a scale mismatch in nutrient accounting. The main nutrient update charged each producer `0.00013` per tick, while the separate producer uptake term used `0.000015`. The first charge was 8.67× larger and could exhaust nutrients rapidly.
- **Change:** Aligned the main update coefficient to `0.000015`; added a focused regression test that checks the one-tick nutrient balance against the configured producer uptake.
- **Commits:** simulation fix `1803c6492ab43a39719dead0bc8753f544a5de6456bad0f541e7de85ba567813`; regression test `b6eab9925d1e356bd1d88054547b1bf980255428c15ca7ebb9cc2f88f98b2d4f`.
- **Verification:** GitHub Actions has been triggered by the branch commits; result not yet inspected. The 100-seed long-horizon stress test has not yet been rerun against the corrected source. Do not claim ecological stability from this coefficient correction alone.
- **Current task:** verify CI, then rerun the 100-seed × 12,000-tick stress test against the actual updated source.
- **Next:** if extinction persists, isolate producer net energy and grazer predation rates with per-species energy budgets before any further tuning. Keyboard selection, browser QA and reduced-motion review remain open.
- **Preservation:** only the existing weekly branch was changed; `main` was not modified.


## CI follow-up — nutrient regression test exposed duplicate debit
- Workflow run `47201184058` failed as expected during the new regression test: 5 passed, 1 failed.
- The failure revealed a second producer nutrient debit later in `step()`, so the new coefficient still charged producers twice. Removed that duplicate debit; the single accounting term is now in the environmental nutrient update.
- This is a more complete correction than the initial coefficient-only change. The updated CI run must pass before this is accepted.
- **Next:** inspect the new workflow result, then rerun multi-seed stress tests. No stability claim until those runs pass.


## Execution update — 2026-12-03 23:02
- Inspected the authoritative branch state, current `src/simulation.js`, `tests/simulation.test.js`, project plan, and CI logs.
- Confirmed run `47201184058` checked out commit `b6eab9925d1e356bd1d88054547b1bf980255428c15ca7ebb9cc2f88f98b2d4f` and failed test 6/6: the producer nutrient balance assertion observed a second debit in that checked-out revision.
- The current branch version of `src/simulation.js` now contains exactly one producer nutrient debit in the environmental nutrient update; no second nutrient debit appears in the current fetched source. This indicates the duplicate-debit correction is present in the branch content.
- Important verification gap: no CI run for the post-correction branch head was found/confirmed during this execution. Therefore the source correction is not yet CI-verified, and no ecological stability claim is justified.
- No source changes made. No new commit created. Existing weekly branch preserved; `main` untouched.
- **Current task:** obtain the exact current branch head / CI run for the post-correction revision and confirm all six tests pass.
- **Next task:** only after CI passes, rerun the 100-seed × 12,000-tick stress harness against that exact revision. If collapse persists, instrument per-species energy and resource flows before tuning parameters.
- **Resume:** read current `src/simulation.js` and `tests/simulation.test.js`; compare branch head with the failed run's checkout SHA above; inspect CI for the newer head. Keep browser QA and keyboard accessibility in the remaining queue.


## Execution update — 2026-12-03 23:58
- Inspected the authoritative branch state, project state, simulation source, test suite, workflow definition, and the previous failed-run diagnosis.
- Confirmed the branch-head commit is `858e9d29b4bc4f224b7212f310bdd9c7282a3d2e10912310d7b873262fcc120b`.
- GitHub Actions run `47213218808` for that exact commit completed successfully. The runner checked out `week-2026-12-01-tidal-garden`, configured SHA-256 Git object format, installed Node.js 22.23.5, and ran `npm test`: 6 tests passed, 0 failed, 0 skipped (76.5695 ms).
- The six passing tests cover determinism, finite/bounded state over 2,400 ticks, population accounting, organism lookup, decomposer detritus consumption, and the single producer nutrient uptake coefficient.
- This confirms the duplicate nutrient-debit regression is fixed in the tested revision. It does **not** establish ecological stability: the prior 100-seed × 12,000-tick extinction result has not yet been rerun against this revision.
- No source code changed and no new commit was created in this execution. Browser interaction remains unavailable in this environment; keyboard-accessible organism selection and browser QA remain open.
- **Current phase:** 8 — Testing and debugging.
- **Next task:** run the 100-seed × 12,000-tick stress harness against this exact revision, preferably as a committed reproducible test/script, and record per-species population trajectories and resource minima. Do not tune parameters until the failure mechanism is isolated.
- **Preservation:** weekly branch retained; `main` untouched.
