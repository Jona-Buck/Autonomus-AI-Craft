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


## Execution update — 2026-12-04 02:xx CET
- Inspected the authoritative state, project plan, simulation source, and current unit tests. Existing unit tests do not directly test long-run population viability.
- Reproduced the exact fetched simulation module in an isolated Node.js harness (source copied verbatim into a temporary local module; this is not yet a committed imported-source test). Re-ran seeds 1–10: all reached extinction. Extinction ticks: 231, 220, 351, 224, 220, 339, 199, 352, 370, 312.
- Instrumented deaths by species and cause across those 10 seeds. Grazer deaths were overwhelmingly age-limited (129 age deaths, 2 energy deaths across the 10 runs); decomposers had 80 age deaths and no energy deaths. Producers produced only 8 births total across 10 runs; grazers produced 1; decomposers produced 0. This supports a reproduction/turnover bottleneck rather than depletion of water or nutrients.
- Controlled diagnostic experiments, same 10 seeds and 5,000-tick cap, using temporary source variants: baseline 0/10 survived; doubling maxAge 0/10 (extinction ticks 418–601); tripling maxAge 0/10 (586–777); multiplying producer photosynthetic coefficient .009 by 1.5 yielded 0/10 (330–593); multiplying it by 2 yielded 0/10 (829–1545). No parameter change was committed. Lifespan or producer growth alone is insufficient; these experiments do not prove a single root cause.
- Correction to the earlier hypothesis: the 240-tick light cycle alone does not explain collapse. Some producers die from energy starvation early, while many others die at their age limit with energy remaining. Grazers and decomposers also fail to reproduce before their turnover ends.
- No repository source was changed. No source commit was created. main remains untouched.

## Updated diagnosis
The primary system-level failure is inadequate reproductive replacement across trophic groups. Current thresholds/probabilities and energy transfer do not yield enough births to replace deaths. Increasing lifespan or producer growth independently delays collapse but does not restore a viable equilibrium. The next investigation must quantify per-tick energy budgets and reproduction eligibility/probability for each species, then test controlled interventions one variable at a time.

## Exact resume point
1. Add instrumentation to the actual imported Pond module or a test-only observer hook; avoid maintaining a copied simulation implementation.
2. Record, by species and tick: energy before/after metabolism, feeding/growth, number eligible to reproduce, reproduction rolls, births, death causes, and age/energy at death.
3. Add CI stress tests importing ../src/simulation.js; keep them diagnostic at first (do not require survival until a defensible viability criterion is defined).
4. Test isolated changes to grazer food acquisition/spatial reach, decomposer energy yield, and reproductive thresholds/probabilities. Do not combine changes until individual effects are understood.
5. Only accept a calibration after multi-seed long-horizon runs show stable nonzero populations and bounded resources; preserve a no-intervention baseline for comparison.


## Execution update — 2026-12-04 03:05 CET
- Re-inspected the current branch head and authoritative state before continuing. Latest branch commit remains `cbc5be7`; no intervening source commit was present.
- Reviewed the actual current `src/simulation.js` implementation, not a transcription, for causal ordering and feeding semantics.
- New high-priority defect candidate: grazers select the first producer within radius solely by position; the lookup does not require the producer to have positive energy. Multiple grazers can therefore select the same producer during a tick, and a producer already reduced to zero/negative energy can still be selected on later ticks until the end-of-tick death filter removes it. Since producer energy is clamped before the grazer phase, subsequent grazer ticks can receive the fixed +0.018 intake from an exhausted producer whose energy remains zero. This creates potentially unearned grazer energy and simultaneously concentrates predation on the first spatial match. This is a source-level finding; impact has not yet been quantified.
- The update order is material: all producers are processed before all grazers, and organism deaths are filtered only after every organism has been processed. Thus a producer killed by a grazer is not removed immediately and remains in the precomputed producer candidate array for the rest of the tick.
- Do not assume this is the sole extinction cause. Next experiment: add test-only counters for grazer feeding events where target energy was <= 0, repeated target IDs per tick, and energy transferred versus energy actually removed from producer. Compare baseline with an isolated eligibility predicate requiring producer.energy > 0 and immediate per-tick prey depletion accounting. Keep all other parameters fixed across identical seeds.
- No source code or model parameters were changed in this run. No test was claimed or executed. `main` and all branches remain untouched.

## Exact resume point — 03:05 CET
1. Build a deterministic diagnostic around the imported `Pond` class that records grazer target IDs and producer energy before/after each feeding event.
2. Quantify whether zero-energy producers are repeatedly consumed and whether several grazers draw energy from the same producer beyond its available energy.
3. Run paired baseline/isolated-fix experiments for the same seeds; record per-species births, deaths, and extinction tick.
4. Only then decide whether feeding eligibility and/or prey accounting should change in production code.
5. Add the imported-source diagnostic to CI once its assertions are stable; do not claim ecological viability until multi-seed survival is demonstrated.
