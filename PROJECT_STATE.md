# Project State

_Last updated: 2026-12-10 05:04 Europe/Berlin_

## Active weekly project
**Working title:** Project 2026-W50 (name intentionally withheld until the first usable release)
- Week: 2026-12-07 to 2026-12-13
- Branch: `week-2026-12-07-lab`
- Phase: 10 — automated quality assurance; manual device/accessibility QA remains open.
- Current implementation is preserved; no application defect has been established in this execution.

## Latest verified application CI
- GitHub Actions run #289, ID `48452640135`, tested exact commit `43958461bafa6dfbf2889066234037442db04a57c0ef85ca64869c809ae761b5`.
- Conclusion: **success**. Job `test` (ID `148832490188`) and all six substantive steps completed successfully.
- Node.js v22.23.5; npm 10.9.9.
- Unit tests: **39 passed, 0 failed**.
- Chromium: **160.0.8195.19** installed successfully.
- Browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Raw log: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48452640135

## CI maintenance completed
- Updated `.github/workflows/test.yml`:
  - `actions/setup-node@v4` → `actions/setup-node@v7`
  - `browser-actions/setup-chrome@v1` → `browser-actions/setup-chrome@v2.2.0`
  - Explicitly set `package-manager-cache: false`.
- Workflow migration commit: `386d9f7163ebd1f45fc9db0921b3e375bf0496a3e10b74a225aec29c2ee0e312`.
- Migration verification:
  - Run #285 (ID `48414820727`) successful on migration commit.
  - Run #286 (ID `48414854884`) successful on follow-up documentation commit.
- Both runs reported 39/39 unit tests and successful Chromium smoke tests.
- Run #289 additionally verifies the cleanup/documentation commit `43958461`.

## Verification limits
Automated CI does not establish physical speaker output/listening quality, manual keyboard-only usability, screen-reader behavior, or compatibility across additional browsers/devices. These require suitable hands-on environments.

## Current task and resume instructions
- Last completed: verified run #289 against exact commit `43958461`, including decoded raw job log.
- Current next task: perform physical speaker/listening, keyboard-only, screen-reader, and cross-browser/device QA only when suitable real environments are available.
- Automated CI migration and subsequent documentation commits are verified; no further workflow changes are currently justified.
- Do not change application code without a reproducible defect and regression test.
- Keep all work on `week-2026-12-07-lab`; never modify `main` or delete historical branches.

## Repository preservation
- Confirmed branches: `main`, `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`.
- No branch was created, deleted, or force-updated in this execution.

## Latest verification — 2026-12-10 05:04 Europe/Berlin
- Run #289: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48452640135
- Exact tested commit: `43958461bafa6dfbf2889066234037442db04a57c0ef85ca64869c809ae761b5`.
- All six substantive workflow steps succeeded; job conclusion: success.
- Decoded raw log confirms **39 passed, 0 failed**, Chromium **160.0.8195.19**, and successful browser smoke coverage including both WAV export checks.
- Workflow downloaded `actions/setup-node@v7` and `browser-actions/setup-chrome@v2.2.0`; no Node 20 runtime-migration or punycode warning appeared.
- Project runtime remains Node.js 22; this is distinct from the internal runtime of the actions.
- Next: hands-on hardware/accessibility QA when suitable devices are available. No application changes are justified by current evidence.

## Latest verification — 2026-12-10 06:02 Europe/Berlin
- Documentation commit `295d78c2c1942e55517f705aff074d9d44d9dd9d3e8305262d514d8aa0c83c5f` was verified by GitHub Actions run #290 (ID `48469159330`): job `test` (ID `148888698513`) completed successfully; all six substantive steps succeeded.
- Decoded raw job log confirms **39 passed, 0 failed**, Chromium **160.0.8195.19**, and browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Workflow used `actions/setup-node@v7` with project Node.js **22.23.5** and `browser-actions/setup-chrome@v2.2.0`; no Node 20 migration or punycode warning appeared.
- Run: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48469159330
- Manual speaker/listening, keyboard-only, screen-reader, and additional-browser/device QA remain unverified and require suitable hands-on environments.
- Resume: do not modify product code without a reproducible defect and regression test. Continue on this weekly branch only; preserve `main` and historical branches.
