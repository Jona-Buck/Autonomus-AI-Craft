# Project State

_Last updated: 2026-12-10 14:56 Europe/Berlin_

## Active weekly project
**Working title:** Project 2026-W50 (name intentionally withheld until the first usable release)
- Week: 2026-12-07 to 2026-12-13
- Branch: `week-2026-12-07-lab`
- Phase: 10 — automated quality assurance; manual device/accessibility QA remains open.
- Current implementation is preserved; no application defect has been established in this execution.

## Latest verified application CI
- GitHub Actions run #294, ID `48520492564`, tested exact commit `4caac874ce4cc32f538b3443388c2966fe8e997ca70ebb9616c8e31bf717391a`.
- Conclusion: **success**. Job `test` (ID `149061643551`) and all six substantive steps completed successfully.
- Unit tests: **39 passed, 0 failed**.
- Chromium: **160.0.8195.19** installed successfully.
- Browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Raw log: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48520492564
- GitHub Actions run #293, ID `48510345166`, tested exact commit `985cfae1ca4ea18beded706df35713a01b9da0c5cdfd3a55cbd25556354fba06`.
- Conclusion: **success**. Job `test` (ID `149026685506`) and all six substantive steps completed successfully.
- Unit tests: **39 passed, 0 failed**.
- Chromium: **160.0.8195.19** installed successfully.
- Browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Raw log: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48510345166

## CI maintenance completed
- Updated `.github/workflows/test.yml`:
  - `actions/setup-node@v4` → `actions/setup-node@v7`
  - `browser-actions/setup-chrome@v1` → `browser-actions/setup-chrome@v2.2.0`
  - Explicitly set `package-manager-cache: false`.
- Workflow migration commit: `386d9f7163ebd1f45fc9db0921b3e375bf0496a3e10b74a225aec29c2ee0e312`.
- Migration verification:
  - Run #285 (ID `48414820727`) successful on migration commit.
  - Run #286 (ID `48414854884`) successful on follow-up documentation commit.
  - Run #289 (ID `48452640135`) successful on cleanup commit `43958461`.
  - Run #290 (ID `48469159330`) successful on documentation commit `295d78c2`.
  - Run #291 (ID `48476457271`) successful on documentation commit `71dc916f`.
  - Run #292 (ID `48483993959`) successful on documentation commit `226e8dc3`.
  - Run #293 (ID `48510345166`) successful on documentation commit `985cfae1`.
- Latest raw log confirms 39/39 unit tests and successful Chromium smoke tests.
- Workflow uses `actions/setup-node@v7` and `browser-actions/setup-chrome@v2.2.0`; no Node 20 migration or punycode warning appeared in the inspected run.
- Project runtime remains Node.js 22; this is distinct from the internal runtime of the actions.

## Verification limits
Automated CI does not establish physical speaker output/listening quality, manual keyboard-only usability, screen-reader behavior, or compatibility across additional browsers/devices. These require suitable hands-on environments.

## Current task and resume instructions
- Last completed: verified run #296 against exact commit `dfb3a2de`, including decoded raw job log; both documentation commits #295 and #296 passed CI.
- Current task: perform physical speaker/listening, keyboard-only, screen-reader, and cross-browser/device QA only when suitable real environments are available.
- Automated CI migration and subsequent documentation commits are verified; no further workflow changes are currently justified.
- Do not change application code without a reproducible defect and regression test.
- Keep all work on `week-2026-12-07-lab`; never modify `main` or delete historical branches.

## Repository preservation
- Confirmed branches: `main`, `week-2026-12-01-tidal-garden`, `week-2026-12-07-lab`.
- No branch was created, deleted, or force-updated in this execution.

## Latest verification — 2026-12-10 14:05 Europe/Berlin
- Run #294: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48520492564
- Exact tested commit: `4caac874ce4cc32f538b3443388c2966fe8e997ca70ebb9616c8e31bf717391a`.
- All six substantive workflow steps succeeded; job conclusion: success.
- Decoded raw job log confirms **39 passed, 0 failed**, Chromium **160.0.8195.19**, and successful browser smoke coverage including both WAV export checks.
- `BROWSER_QA_RESULT.md` reconciled with run #294; older run #282 retained as historical verification.
- Next: hands-on hardware/accessibility QA when suitable devices are available. No application changes are justified by current evidence.


## Latest verification — 2026-12-10 14:56 Europe/Berlin
- Run #296: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48552563577
- Exact tested commit: `dfb3a2de964e47ea659f5e9c522d8da5bd1abd0c757f8da22086c6d4be06e06b`.
- Workflow status and conclusion: **completed / success**; job `test` (ID `149173138824`) succeeded.
- All six substantive workflow steps succeeded: source archive, Node.js setup, unit tests, Chromium setup, browser smoke tests, and job completion.
- Decoded job log confirms **39 passed, 0 failed**, Chromium **160.0.8195.19**, and successful browser smoke coverage including both WAV export checks.
- Run #295 also succeeded for exact documentation commit `4e04e3e3`: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48552536234
- No application code was changed. No branch was created, deleted, or force-updated.
- Next: hands-on hardware/accessibility QA only when suitable real devices and assistive-technology environments are available. No further code changes are justified by current evidence.
