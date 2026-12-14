# Project State

_Last updated: 2026-12-14 00:03 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 1 — research and model specification.
- Project plan: `STRATA_PLAN.md`
- Baseline: branched from the preserved prior weekly branch after its closeout; prior project remains intact on `week-2026-12-07-lab`.

## Vision
A local-first browser studio for deterministic landscape generation and simplified water-driven erosion. The user can inspect elevation, slope, drainage, and sediment movement and reproduce a result from its seed and settings.

## Current milestone
M1 — research and model specification.

## Last completed task
- Inspected branch inventory, recent commits, prior project state, QA history, and CI #435.
- Closed the previous project week without declaring its manual QA complete.
- Preserved prior branches and created this dedicated weekly branch.
- Researched browser-based erosion and deterministic hydrology references.
- Added `STRATA_PLAN.md` with scope, architecture, milestones, risks, and test strategy.

## Current task
Specify the numerical model, data layout, boundary conditions, and measurable invariants before implementing simulation code.

## Next task
Inspect the inherited repository structure and test conventions; then design a small deterministic heightfield API and write tests before integrating rendering.

## Remaining tasks
- [ ] Finalize heightfield representation, seeded PRNG, and noise function.
- [ ] Implement and test deterministic terrain generation.
- [ ] Implement bounded hydraulic erosion with mass accounting.
- [ ] Derive slope and drainage/flow accumulation layers.
- [ ] Build browser visualization and controls.
- [ ] Add presets, reproducibility/share state, and image export.
- [ ] Run numerical and browser regression tests.
- [ ] Document setup, model assumptions, performance limits, and accessibility.

## Completed features
- Project scope and research plan only; no STRATA application code has been implemented yet.

## Known bugs and limitations
- No new-project code exists yet, so runtime behavior is not yet testable.
- Numerical and physical fidelity will be approximate and must be described honestly.
- WebGL2 support and mobile performance require explicit handling.

## Test results
- Prior project CI #435 (run ID 49163459014): GitHub job metadata reports success; all eight reported steps succeeded. Numeric test totals were not independently decoded in this execution.
- New project tests: not yet implemented or run.

## Important technical decisions
- Keep the simulation core pure and independent of WebGL/rendering.
- Make generation deterministic from seed and settings.
- Bound grid dimensions and iteration counts to protect browser responsiveness.
- Treat terrain plus suspended/deposited sediment as an accounted mass system and test its numerical drift.
- No paid APIs, account, backend, or external runtime dependency.
- Preserve the prior project's branch and files; do not modify `main`.

## Current blockers
- None. Research is sufficient to proceed to model specification; implementation awaits the numerical design and tests.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Inspect inherited `package.json`, `src/`, and `test/` conventions before changing files.
3. Define the heightfield coordinate/index scheme and deterministic PRNG.
4. Implement the smallest pure terrain-generation module plus deterministic unit tests.
5. Run `npm test`; record actual results here.
6. Keep all work on `week-2026-12-14-strata`; never modify `main` or delete historical branches.


## Latest execution checkpoint — 2026-12-14 01:04 Europe/Berlin
- Confirmed active branch and preserved branch inventory; `main` and both historical weekly branches remain present.
- Reviewed `STRATA_PLAN.md`, inherited source/test layout, and package scripts. Repository uses native ES modules and Node's built-in test runner (`node --test test/*.test.js`).
- Implemented `src/heightfield.js`: deterministic seeded PRNG, hash-based gradient-free value-noise fBm, normalized row-major Float32 heightfield, validated settings, and clamped bilinear sampling.
- Added `test/heightfield.test.js`: reproducibility, PRNG range, normalized finite output, invalid settings, interpolation and boundary clamping.
- Commits: `9e0377a7` (heightfield core), `8aea69b2` (tests).
- Tests have **not** been executed in this environment; the commits should trigger repository CI if configured. Do not report them as passing until a run is inspected.
- Current phase: 4 — initial core implementation / numerical unit tests.
- Current task: verify the new tests in CI and inspect any failures; then specify and implement bounded erosion with explicit sediment accounting.
- Next task: inspect the CI run for commit `8aea69b2`; if no run is triggered, run `npm test` in an available Node 20+ environment. Preserve all prior branches and do not touch `main`.
