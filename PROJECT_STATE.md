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
Implement the first complete experience and establish repeatable checks for simulation behavior.

## Completed
- [x] Repository history and default branch inspected; no retained app source or project state existed.
- [x] Dedicated weekly branch created from `main`; main untouched.
- [x] Product concept, architecture and project plan established.
- [x] Responsive application shell, visual habitat, transport controls, inspection and telemetry implemented.
- [x] Deterministic simulation with producers, grazers, decomposers, environmental resources and day/night cycle implemented.
- [x] Source review identified and fixed same-tick processing of newly born organisms.
- [x] Detritus consumption by decomposers added.
- [x] Node built-in test runner configured; deterministic, long-run invariant, population accounting and inspection tests authored.

## Last completed task
Added a dependency-free automated test suite and corrected two simulation-loop/resource accounting issues found during source review.

## Current task
Validate the simulation and user experience in an actual runtime. The test suite is authored but has not yet been executed in this environment.

## Next task
Run `npm test` with Node 20+; fix any failures. Then perform browser smoke tests at desktop and mobile widths, exercising pause/resume, single-step, reset, reseed, speed and organism inspection.

## Remaining tasks
- [ ] Execute automated tests and record actual output.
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
- Automated tests are committed but their execution is pending.

## Test results
- Static source review: performed; two issues corrected (birth iteration and detritus recycling).
- Automated tests: authored, not executed.
- Browser interaction tests: not run.

## Architecture decisions
- No framework or third-party runtime dependency.
- HTML/CSS/ES modules, Canvas 2D and DOM controls.
- Fixed-step simulation and seeded pseudo-randomness.
- Node's built-in test runner; Node 20+.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect the latest commit and relevant simulation/test/UI files on this branch.
3. Execute `npm test`; do not mark tests passed without actual output.
4. Address test failures before visual polish.
5. Run browser QA, record actual viewport/device and interactions, then tune the model.
6. Update this document with evidence and the next precise task.
