# Project State

_Last updated: 2026-12-11 10:01 Europe/Berlin_

## Active weekly project
**Working title:** Project 2026-W50 (name intentionally withheld until the first usable release)
- Week: 2026-12-07 to 2026-12-13
- Branch: `week-2026-12-07-lab`
- Phase: 10 — automated quality assurance; manual device/accessibility QA remains open.
- Current implementation is preserved; no application defect has been established.

## Current milestone
- M1 model definition: complete.
- M2 deterministic image-source engine: implemented; automated suite passes.
- M3 room/response visualization: implemented; Chromium render/recompute/responsive checks pass.
- WAV export: implemented; CI validates impulse-response and rendered-tone WAV payloads.
- Real-time Web Audio preview: implemented; physical listening quality has not been manually verified.
- Broader accessibility and cross-browser/device QA: pending.

## Latest verified automated CI
- Run #321 (ID 48732753061) succeeded for exact QA documentation commit `6e349b9bf6a18353b27c724e0de51e9d3cd97ea84c8fde945ee3771da51d30dd`.
- Raw job log confirms 39 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo; Node.js `v22.23.5`; Chrome for Testing `159.0.8154.59`.
- Browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, and both WAV export payload checks.
- Run #323 (ID 48741193971) succeeded for exact QA documentation commit `3ff0bc20d3ee965dc82efcaad60ea32f6611d154f3ec9b7bf46b6d9c5e9a5447`. Its single test job and all six substantive steps succeeded. Raw logs were not decoded; no numeric test count is asserted.
- #321: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48732753061
- #323: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48741193971
- Earlier verified runs and exact commit mappings are retained in `BROWSER_QA_RESULT.md`.

## CI maintenance
- `actions/setup-node@v4` migrated to `actions/setup-node@v7`.
- `browser-actions/setup-chrome@v1` migrated to `browser-actions/setup-chrome@v2.2.0`.
- Explicitly set `package-manager-cache: false`.
- Project runtime remains Node.js 22.
- Workflow `.github/workflows/test.yml` runs on pushes and pull requests targeting this weekly branch and supports manual dispatch.

## Completed features and checks
- Deterministic image-source engine and room/response visualization.
- Canvas rendering and recomputation checks.
- Invalid-coordinate feedback and 390px viewport smoke coverage.
- Impulse-response and rendered-tone WAV export validation.
- Latest detailed QA history: `BROWSER_QA_RESULT.md`.

## Known limitations and blockers
- Physical speaker output and listening quality require a real audio device and human listening.
- Keyboard-only usability and screen-reader behavior require hands-on accessibility testing.
- Additional browsers/devices have not been tested in this execution environment.
- No reproducible application defect is currently established.

## Important technical decisions
- Do not change product code without a reproducible defect and regression test.
- Do not infer manual audio/accessibility results from automated Chromium smoke tests.
- Keep all work on `week-2026-12-07-lab`; never modify `main`, delete historical branches, or force-update refs.
- Do not use paid APIs/services without explicit authorization.

## Current task
Reconcile the latest documentation CI results and preserve the stable implementation. Manual QA remains conditional on suitable physical/browser/assistive-technology environments.

## Last completed task
- Verified run #323 for exact commit `3ff0bc20d3ee965dc82efcaad60ea32f6611d154f3ec9b7bf46b6d9c5e9a5447`; job and all six substantive steps succeeded.
- Restored the full QA history after a documentation update was submitted with empty content, then rewrote the QA record with the preserved historical milestones and #323 reconciliation.
- Updated `BROWSER_QA_RESULT.md` in commit `fa2845e8b00eff21c732f1c77ade9fec30832432eccb349e8da5e1f323062676`.

## Next task and exact resume instructions
1. Verify the restored `BROWSER_QA_RESULT.md` content on this branch.
2. Check the push workflow triggered by its restoration commit.
3. Record the new QA documentation commit and CI result in this file and the QA record.
4. Only conduct manual speaker/listening, keyboard-only, screen-reader, and additional browser/device QA when suitable environments are available.
5. Preserve product code unless a reproducible defect and regression test justify a change.

## Test results
- #321: 39 passed, 0 failed (decoded raw log).
- #323: unit-test step and browser-smoke step succeeded; raw logs not decoded, numeric count not claimed.
- Automated checks do not replace manual audio, accessibility, or broader compatibility testing.

## Repository preservation
- Expected branches: `main`, `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`.
- Repository default branch: `main`.
- No branch was created or deleted in this execution.
- `main` was not modified.
