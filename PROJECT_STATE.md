# Project State

_Last updated: 2026-12-14 19:04 Europe/Berlin_

## Active weekly project
**Working title:** STRATA — Interactive Geomorphology Studio
- Week: 2026-12-14 to 2026-12-20
- Branch: `week-2026-12-14-strata`
- Phase: 8 — verification and browser QA.
- Project plan: `STRATA_PLAN.md`

## Current milestone
M5 — standalone 2D terrain browser app implemented. Latest hosted numerical and Chromium suites pass, including seed validation and empty-seed regression coverage.

## Last completed task
- Read this state and `STRATA_PLAN.md` before inspecting hosted Actions results.
- Verified all three browser workflow runs triggered by the seed-validation changes: `49342031457`, `49342038780`, and `49342047595`. All completed successfully; all setup, dependency, Chromium install, numerical, and browser steps succeeded.
- Retrieved the actual job log for latest Chromium run `49342047595` (job `151839732651`). It reports **10 Playwright tests passed** in 5.5 seconds, including seed validation feedback association/recovery and rejection of an empty seed without silently treating it as zero.
- Retrieved the actual job log for latest numerical run `49342047981` (job `151839733764`). TAP output reports **52 tests, 52 passed, 0 failed, 0 skipped** (368.9 ms).
- The numerical suite includes inherited ROOM/LAB acoustics tests as well as STRATA numerical modules; therefore 52 is the repository's complete current Node test count, not 52 STRATA-only tests.
- Confirmed browser job ran `npm run test:browser`, loaded `strata.html`, and all ten named cases passed. No failure or skipped test was reported.
- Noted non-failing CI warnings: Node.js 20 action-runtime deprecation for `actions/setup-node@v4` (runner forces Node.js 24), and Node's `punycode` deprecation warning.
- Earlier hosted Chromium run `49315269589` had 8/8 tests and numerical run `49315270037` had 52/52; the newer 10-test run supersedes the earlier browser result.
- No application code was changed during this verification-only cycle.

## Current task
Accessibility review remains incomplete. Latest seed-validation implementation is now verified by hosted browser and numerical workflows.

## Next task
1. Inspect all interactive controls in `strata.html` for accessible names, descriptions, labels, and logical tab order.
2. Add focused Playwright assertions for tab navigation and visible focus, without pretending these alone prove screen-reader conformance.
3. Review the canvas fallback and responsive sizing; implement resize behavior only if it can be tested reliably.
4. Review `STRATA_PLAN.md` against actual implementation: it describes WebGL2/3D inspection while current app is a 2D Canvas implementation. Either implement that scope in a later milestone or explicitly revise the plan to mark 3D/WebGL2 as deferred; do not imply it already exists.
5. Perform a focused performance and accessibility pass and document remaining limitations.

## Remaining tasks
- [x] Deterministic heightfield generator and tests.
- [x] Hydraulic droplet erosion kernel and tests.
- [x] Slope and D8 flow accumulation modules and tests.
- [x] Independent STRATA browser entry point; inherited ROOM / LAB preserved.
- [x] Automated Node.js regression workflow.
- [x] Verify Node.js regression suite: 52/52 passed in Actions run `49280809759`.
- [x] Add Playwright/Chromium test tooling and dedicated Chromium workflow.
- [x] Verify keyboard inspection in hosted Chromium: 8/8 in run `49315269589`.
- [x] Add seed validation feedback association and empty-seed rejection.
- [x] Verify latest Chromium suite: 10/10 in run `49342047595`.
- [x] Verify latest complete repository numerical suite: 52/52 in run `49342047981`.
- [ ] Complete remaining keyboard/accessibility review and focused automated coverage.
- [ ] Canvas fallback and responsive resize review.
- [ ] Reconcile planned WebGL2/3D scope with current 2D Canvas implementation.
- [ ] Presets and shareable URL state, only after core verification.
- [ ] Final performance, documentation, and limitations review.

## Completed features
- Deterministic seeded PRNG and normalized row-major heightfield generation.
- Bilinear height sampling with boundary clamping.
- Deterministic droplet erosion with bounded inputs and mass-drift diagnostics.
- Finite-difference slope magnitude layer.
- Deterministic D8 steepest-downhill receiver and accumulation counts.
- Separate 2D canvas browser app with elevation/slope/flow layers, point inspection, erosion, reset, and PNG export.
- Invalid seed handling preserves the last valid terrain and reports validation feedback.
- Seed field help and validation error are associated for assistive technology; invalid styling is visible and error clears after valid regeneration.
- Empty seed values are rejected instead of coercing to zero.
- Canvas fallback text exists for browsers without Canvas 2D support.
- Playwright smoke coverage for primary browser interactions, keyboard inspection, and seed validation.

## Known bugs and limitations
- Root `index.html` remains the inherited ROOM / LAB application; STRATA launches via `strata.html`.
- Existing mobile smoke test checks horizontal overflow at 390px, not physical-device behavior or full mobile usability.
- Terrain samples can be inspected with keyboard arrows; Shift+arrows moves by ten samples and Home returns to the centre. Full keyboard and screen-reader audit remains open.
- Full accessibility conformance has not been assessed; current tests are smoke checks, not an audit.
- D8 routing intentionally leaves flats and local pits as sinks; no depression filling or flat resolution.
- Erosion is simplified and not physically calibrated; Float32 conversion/clamping can introduce small mass drift.
- Rendering is 2D at 256×256; no 3D renderer or WebGL2 implementation.
- Explicit canvas resize logic and shareable URL state are not implemented.
- Optional Google Fonts may require internet; core simulation has no runtime service dependency.

## Test results
- Latest Chromium Actions run `49342047595`: **success**; actual job log confirms **10 Playwright tests passed**, 0 failed, 0 skipped, in 5.5 seconds. Job `151839732651`.
- Latest numerical Actions run `49342047981`: **success**; actual TAP log confirms **52 tests, 52 passed, 0 failed, 0 skipped** in 368.9 ms. Job `151839733764`.
- Earlier Chromium runs `49342031457` and `49342038780`: both successful; all job steps completed.
- Earlier numerical runs `49342031612` and `49342038769`: both successful; all job steps completed.
- Earlier keyboard Chromium run `49315269589`: 8/8 passed; numerical run `49315270037`: 52/52 passed.
- Static spot-check of four primary CSS text/background pairs found contrast ratios from 6.02:1 to 13.45:1. This is a limited calculation, not a complete WCAG audit.
- CI warnings: Node.js 20 deprecation for `actions/setup-node@v4` (non-failing; runner forces Node.js 24) and Node `punycode` deprecation warning.
- No physical-device testing or full assistive-technology audit has been performed.

## Important technical decisions
- Pure simulation modules remain independent of rendering.
- Generation and erosion are deterministic from seed and settings.
- D8 uses eight neighbours, distance-weighted drop, strict downhill routing, deterministic index tie-breaking, and counts each cell's own contribution.
- Current browser implementation is a lightweight 2D Canvas product; WebGL2/3D remains future scope and must not be described as implemented.
- CI obtains a source archive through GitHub REST API because the hosted runner's Git client cannot negotiate the repository's SHA-256 object format.
- Playwright is a development-only dependency; no paid APIs or runtime services.
- Preserve inherited ROOM / LAB files.
- Never modify `main` or delete historical branches.

## Current blockers
- No critical CI blocker is known.
- Hosted CI emits a Node.js 20 deprecation warning for `actions/setup-node@v4`; it does not currently fail the run.
- Full accessibility conformance, assistive-technology testing, physical-device testing, and complete color-contrast coverage remain unverified.

## Exact resume instructions
1. Read this file and `STRATA_PLAN.md`.
2. Continue only on `week-2026-12-14-strata`.
3. Latest verified runs: Chromium `49342047595` (10/10) and numerical `49342047981` (52/52); logs were inspected in this cycle.
4. Inspect the accessibility and responsive gaps listed above; fix the highest-priority real issue and add a focused regression test.
5. Reconcile the WebGL2/3D promise in `STRATA_PLAN.md` with the actual 2D implementation.
6. Preserve `main`, inherited ROOM / LAB, and all historical branches.
