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
With CI green, continue hands-on browser QA and inspect ecological behavior across seeds.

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
Verified the SHA-256 checkout fix end-to-end. Actions run `47168637225` completed successfully: branch fetch and checkout succeeded, Node 22 setup succeeded, and all four deterministic simulation tests passed (0 failures).

## Current task
Begin browser QA at desktop and mobile viewport sizes; inspect core controls, selection/inspection, telemetry, and responsive layout.

## Next task
1. Run browser smoke tests at desktop and mobile widths, recording actual interactions and results.
2. Review long-run ecological balance across multiple seeds.
3. Review accessibility, keyboard navigation and reduced-motion behavior.
4. Tune any discovered issues, then complete documentation and final QA.

## Remaining tasks
- [x] Confirm GitHub Actions run after SHA-256 object-format fix and record actual test output (run 47168637225: checkout succeeded; 4/4 tests passed, 0 failed).
- [ ] Browser QA across desktop and mobile viewports.
- [ ] Review long-run ecological balance across multiple seeds.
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
- Automated CI suite is now verified green (4/4); browser behavior remains unverified.

## Test results
- Static source review: performed; two issues corrected (birth iteration and detritus recycling).
- CI run `47157919033`: failed because the checkout client used SHA-1 against the repository's SHA-256 object format.
- CI run `47168637225`: success. Checkout succeeded after setting `init.defaultObjectFormat=sha256`; Node 22 setup succeeded; TAP summary: 4 tests, 4 passed, 0 failed, 0 skipped; duration 119.9 ms.
- Browser interaction tests: not run.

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
4. Proceed directly to browser QA; do not revisit the resolved checkout issue unless a future run regresses.
5. Review multi-seed ecological stability and accessibility.
6. Update this document with measured evidence and the next precise task.
