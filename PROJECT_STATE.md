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
Resolve GitHub Actions checkout compatibility with this repository's SHA-256 Git object format, then verify the automated simulation suite.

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
Updated `.github/workflows/test.yml` to configure Git's default init object format as SHA-256 before checkout. Commit: `911ba365b8494a9b70e41216c135c90c631e199a4d6881884a26f1ce5a4e34dc`.

## Current task
Wait for and inspect the Actions run triggered by the SHA-256 checkout fix. Confirm checkout and then inspect actual `npm test` output.

## Next task
1. Fetch workflow runs for commit `911ba365b8494a9b70e41216c135c90c631e199a4d6881884a26f1ce5a4e34dc`.
2. If checkout succeeds, inspect job steps and logs; fix any real test failures.
3. Run browser QA at desktop and mobile widths.
4. Review long-run ecological balance, accessibility, keyboard use and reduced-motion behavior.

## Remaining tasks
- [ ] Confirm GitHub Actions run after SHA-256 object-format fix and record actual test output.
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
- Automated test execution after the latest workflow correction is pending.

## Test results
- Static source review: performed; two issues corrected (birth iteration and detritus recycling).
- CI run `47157919033`: failed before Node setup. Checkout successfully selected the weekly branch, then Git reported `mismatched algorithms: client sha1; server sha256`.
- Fix: set global `init.defaultObjectFormat=sha256` before checkout. New run result pending.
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
3. Inspect the Actions run for commit `911ba365b8494a9b70e41216c135c90c631e199a4d6881884a26f1ce5a4e34dc`.
4. Record checkout and test outcomes from the actual job logs. If checkout still fails, inspect the precise Git error before changing the workflow again.
5. If CI passes, proceed to browser QA and ecological balance checks.
6. Update this document with evidence and the next precise task.
