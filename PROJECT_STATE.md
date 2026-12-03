# Project State — Tidal Garden

_Last updated: 2026-12-03_

## Active project
**Tidal Garden** — an interactive, deterministic artificial pond ecosystem. A living scientific diorama where light, nutrients, water and organisms interact to produce emergent ecological patterns.

- **Week:** 2026-12-01 to 2026-12-07
- **Branch:** `week-2026-12-01-tidal-garden`
- **Phase:** 5 — Core implementation
- **Milestone:** M1 — A complete, explorable ecosystem simulation
- **Status:** In progress

## Current execution objective
Establish the project baseline and implement the first complete playable simulation slice: organism lifecycle, resource dynamics, time controls, inspection, and a polished responsive interface.

## Completed
- [x] Repository and recent history inspected; repository had no retained application source or project state.
- [x] Dedicated weekly branch created from `main`; main remains untouched.
- [x] Product concept and technical direction selected.
- [x] Project plan and execution state established.
- [x] Initial application shell and simulation implementation committed.

## Current task
Initial implementation of the ecosystem engine and interactive canvas experience.

## Next task
Run a browser-level review in a real browser, verify responsive behavior and interaction edge cases, then refine ecological balance and accessibility based on findings.

## Remaining tasks
- [ ] Browser QA across desktop and mobile viewport sizes.
- [ ] Validate long-run stability and population/resource bounds.
- [ ] Add automated tests for deterministic simulation and lifecycle rules.
- [ ] Tune balance and clarify scientific simplifications.
- [ ] Accessibility and reduced-motion review.
- [ ] Final documentation and quality assurance.

## Features implemented
- Seeded deterministic world generation.
- Three organism roles: producers, grazers and decomposers.
- Resource fields for nutrients and water.
- Day/night cycle and environmental dynamics.
- Pause, single-step, speed control, reset and reseed.
- Organism selection and live inspection.
- Population and environmental telemetry.
- Responsive layout and keyboard-accessible controls.

## Known limitations
- The simulation is an educational toy model, not a validated ecological forecast.
- Rendering and simulation currently run on the main thread.
- Browser runtime and cross-device behavior have not yet been independently verified in this execution.

## Test results
- Static source review: pending.
- Automated tests: not yet added.
- Browser interaction tests: not run; no browser test runtime invoked.

## Architecture decisions
- Zero build step and no third-party runtime dependencies.
- HTML/CSS/ES modules for a portable static application.
- Canvas 2D for the habitat and DOM for controls/accessible inspection.
- Fixed-step simulation with seeded pseudo-randomness for reproducible experiments.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect the latest commit and all application files on this branch.
3. Continue with browser QA and simulation validation; do not restart ideation or setup.
4. Fix observed defects before adding optional features.
5. Update this document with evidence-based test results and the next concrete task.
