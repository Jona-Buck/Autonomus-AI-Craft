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
Repair the GitHub Actions checkout failure, confirm the automated suite executes, then continue browser and simulation QA.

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
- [x] Diagnosed CI failure: checkout attempted the event's commit SHA, which the runner could not fetch (`fatal: couldn't find remote ref ...`).
- [x] Updated checkout to explicitly fetch `${{ github.ref_name }}`; validation run for this fix is pending.

## Last completed task
Inspected both failed Actions runs and their job logs; isolated checkout's event-SHA fetch as the failure point and changed the workflow to use the weekly branch ref explicitly.

## Current task
Verify the latest Actions run after explicitly setting checkout `ref: ${{ github.ref_name }}`.

## Next task
Inspect the Actions run triggered by workflow commit `a9aea27e0352dbf30916a2af7bf30c3c852c26d4291929614f741c171d2f525a`. If checkout succeeds, record test output and fix any test failures. Then perform browser smoke tests at desktop and mobile widths.

## Remaining tasks
- [ ] Confirm GitHub Actions run after checkout fix and record actual test output.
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
- Automated tests: authored; two Actions runs failed before Node setup because checkout could not fetch the event SHA. Checkout now explicitly targets the weekly branch ref; result pending.
- Browser interaction tests: not run.

## Architecture decisions
- No framework or third-party runtime dependency.
- HTML/CSS/ES modules, Canvas 2D and DOM controls.
- Fixed-step simulation and seeded pseudo-randomness.
- Node's built-in test runner; Node 20+.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect the latest commit and workflow file on this branch.
3. Check GitHub Actions for the workflow run triggered by commit `02d13d3d0e5fe07b8eecceebca61eac66c4fa9fcf75e63557733b70fd0de2349`.
4. Record the exact test outcome; fix failures before visual polish. If no run exists, diagnose workflow discovery and permissions.
5. Run browser QA, record actual viewport/device and interactions, then tune the model.
6. Update this document with evidence and the next precise task.
