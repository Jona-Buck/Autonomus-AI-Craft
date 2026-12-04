# Project State — Tidal Garden

_Last updated: 2026-12-04_

## Active project
**Tidal Garden** — deterministic artificial pond ecosystem.
- Week: 2026-12-01 to 2026-12-07
- Branch: `week-2026-12-01-tidal-garden`
- Phase: 8 — Testing and debugging
- Milestone: M2 — Ecological stability validation
- Status: In progress; ecological model currently fails stress validation.

## Latest verified repository state
- Existing CI run `47213218808` passed 6/6 short-horizon/regression tests at an earlier revision; it does not establish ecological stability.
- Current source reviewed: `src/simulation.js`.
- Current tests import the actual module: `tests/simulation.test.js`.
- New diagnostic test added in commit `30e7bea6d730e7a5d3a61544af203d40d5b37bf48b5d791aa874fd0580d59dd1`. It constructs a controlled pond with one near-empty producer and two colocated grazers, then asserts the currently observed behavior: both grazers gain energy and producer energy is overdrawn below zero in one tick. This is a characterization test documenting a defect, not a desired invariant or a fix.
- Test execution has NOT yet been performed in this environment. Await GitHub Actions for this commit before reporting its result.

## Current task
Use the new imported-source characterization test to validate the exhausted-prey/repeated-feeding defect, then design a conservation-respecting feeding rule.

## Source-level finding
In `src/simulation.js`, the grazer phase uses `producers.find(...)` without checking positive energy. Each matching grazer subtracts 0.13 from the chosen producer but always gains 0.018. Producer energy was clamped earlier in the producer phase; grazers can subsequently drive it negative. The same producer can be selected by multiple grazers in the same tick. Death filtering happens only after all organisms have processed. Thus an exhausted producer can supply repeated energy gains without a corresponding available-energy budget. This is directly visible in source; its contribution to whole-world extinction is not yet quantified.

## Next tasks
1. Confirm CI for commit above; correct the diagnostic fixture if it does not reproduce.
2. Implement an isolated candidate feeding rule on a separate experiment path: require prey energy > 0 and cap transferred energy by available prey energy; avoid changing unrelated parameters.
3. Add conservation assertions for each feeding event and deterministic paired-seed comparisons.
4. Run long-horizon multi-seed tests using the imported source.
5. Only calibrate reproduction/metabolism after the feeding accounting is sound.
6. Keyboard-accessible organism selection, browser QA, reduced-motion and final documentation remain open.

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Current model fails previously recorded 100-seed long-horizon stress test.
- New diagnostic test is committed but not yet CI-verified.
- Browser interaction remains unverified.

## Exact resume point
Read this file and inspect the latest branch head. Check CI for commit `30e7bea6d730e7a5d3a61544af203d40d5b37bf48b5d791aa874fd0580d59dd1`. Then validate the diagnostic test and prototype a conservation-respecting prey-energy transfer without altering unrelated parameters. Do not claim ecosystem stability until reproducible imported-source multi-seed runs support it. Never edit `main`.
