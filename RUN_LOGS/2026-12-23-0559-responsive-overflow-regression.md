# Execution update — 2026-12-23 05:59 Europe/Berlin (responsive overflow regression)

## Repository and preservation
- Active branch: `week-2026-12-21-spatial-audio`.
- Re-read `IDEAS.md` from `studio-governance`: the 8D sound-generator remains the current project inspiration; Miniature World remains untouched.
- Branch inventory remains six: `main`, `studio-governance`, and four weekly project branches.
- No changes to `main`, `studio-governance`, or `IDEAS.md`.

## Responsive QA finding
- Added a Playwright layout assertion for 320, 360, 375, and 414 CSS-pixel widths.
- First run on test commit `d31e562d` failed in Chromium, Firefox, and WebKit. At 320 px, the heading itself had been separated correctly by the stage-heading CSS change, but document overflow remained: Chromium/Firefox reported 322 px and WebKit 345 px.
- The first failing run did not contain the later footer-wrap correction. The log therefore establishes a real horizontal-overflow problem on the then-tested snapshot, but does not establish that the current correction fails.
- Added mobile footer wrapping and `overflow-wrap:anywhere`; extended the regression test's failure diagnostics to list elements extending beyond the viewport and added 414 px coverage.

## Commits
- `d31e562d` — initial narrow-phone responsive regression test.
- `c1c723c2` — stage heading wraps on narrow screens.
- `876fb89c` — mobile footer wraps to avoid horizontal overflow.
- `cdb60cb5` — diagnostic element list in the responsive test.
- `6d3f2f90` — extended coverage to 414 px.
- `46ca7675` — responsive QA run log.
- `9f64eeaf` — preceding project-state update.

## CI status
- The cross-browser workflow for test commit `d31e562d` completed with the responsive assertion failing in all three engines; other tests in those jobs passed (Chromium 14, Firefox 16, WebKit 14 before the new assertion).
- The failure was caused by the tested snapshot still having document-level overflow after the heading wrap. The CSS footer-wrap correction was committed later as `876fb89c`.
- GitHub Actions lookup for the newer test commit `6d3f2f90` returned no associated push runs at the time of this record. The current CSS correction is therefore **not yet CI-verified**.
- Do not claim the mobile overflow is fixed until a workflow tests the latest branch head and raw logs show the new assertion passing at all four widths.

## Other verification carried forward
- Previous exact-head baseline `41e2a648` remains green: cross-browser Chromium 14 passed / 2 skipped, Firefox 16 passed, WebKit 14 passed / 2 skipped; Unit 102/102; Studio 12 passed / 2 skipped; Arrangement 2/2.
- The track mute/unmute Space-key focus regression was verified in Chromium, Firefox, and Playwright WebKit on that prior baseline.
- Manual native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver checks remain unperformed. No release approval.

## Exact resume instructions
1. Inspect Actions for the latest branch head `6d3f2f90` (or any later head) and confirm the responsive test ran at 320, 360, 375, and 414 px.
2. Fetch raw Chromium, Firefox, and WebKit job logs. If any viewport still overflows, inspect the test's `overflow` element list and fix the actual offending element.
3. Inspect Studio, Arrangement, and Unit workflows if present.
4. Preserve all six branches and do not modify `main`, `studio-governance`, or `IDEAS.md`.
