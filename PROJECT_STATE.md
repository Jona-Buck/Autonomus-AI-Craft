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
- Source reviewed from the weekly branch at the previously recorded tested revision.
- CI run `47213218808` for commit `858e9d29b4bc4f224b7212f310bdd9c7282a3d2e10912310d7b873262fcc120b`: success, 6/6 tests.
- This CI run validates short-horizon invariants and regression tests only; it does not establish ecological stability.

## Execution update — 2026-12-04
- Re-read this state file and fetched the current `src/simulation.js` from `week-2026-12-01-tidal-garden`.
- Confirmed the branch search returns the expected weekly branch.
- Rechecked the recorded CI run: completed successfully, 6 tests previously documented as passing.
- Re-executed a 100-seed × 12,000-tick stress harness using the fetched simulation logic (1,200,000 maximum ticks).
- **Result: 100/100 worlds still reach total extinction.** Seed 1: tick 231; seed 2: 220; seed 3: 351; seed 4: 224; seed 5: 220; seed 6: 339; seed 7: 199; seed 8: 352. No seed survived. Nutrients remained near 0.6216 at their observed minima and water remained above approximately 0.797, so depletion of those environmental pools is not the immediate cause of this collapse.
- Source-level timing mismatch is now a high-priority hypothesis: organism max ages are initialized around 105–195 ticks, while the light cycle spans 240 ticks. Organisms may reach age-based death before sufficient reproduction can replace them. This is a hypothesis from code inspection, not yet isolated by a controlled experiment.
- The stress harness was executed in the available JavaScript tool environment against a faithful transcription of the fetched source; it is not yet a committed repository test and should be rerun in CI against imported `Pond` source before being treated as a permanent regression test.
- No source code was changed. No new code commit was created. `main` was not touched.

## Current task
Instrument species-level population and energy trajectories around the collapse; establish whether age-based mortality precedes reproduction, and measure producer net energy through the light cycle.

## Next tasks
1. Add reproducible stress-test script importing the actual `Pond` implementation, not a copied implementation.
2. Record first extinction tick per species, energy distributions, birth counts, death causes, and environmental resource levels.
3. Add controlled tests for age-limit scaling and light-cycle alignment; do not apply arbitrary parameter changes.
4. Only then calibrate lifespan, metabolism, feeding, and reproduction.
5. Require multi-seed survival or an explicitly designed, ecologically meaningful equilibrium criterion.
6. Add keyboard-accessible organism selection and complete browser QA when browser control is available.

## Remaining
- [ ] Diagnose and resolve ecological collapse
- [ ] Commit reproducible multi-seed stress test
- [ ] Keyboard-accessible organism selection
- [ ] Browser QA at desktop/mobile sizes
- [ ] Reduced-motion and accessibility review
- [ ] Documentation and final QA

## Known limitations
- Educational toy model, not a validated ecological forecast.
- Main-thread simulation and rendering.
- Browser interaction not verified.
- Current model fails 100-seed long-horizon stress test.

## Resume instructions
Fetch this file, `PROJECT_PLAN.md`, `src/simulation.js`, and `tests/simulation.test.js` from `week-2026-12-01-tidal-garden`. Start with species-specific instrumentation and controlled lifespan/light-cycle experiments. Never edit `main`. Do not claim stability until the reproducible imported-source stress suite demonstrates it.
