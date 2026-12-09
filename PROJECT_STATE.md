# Project State

_Last updated: 2026-12-09 22:56 Europe/Berlin_

## Active weekly project
**Working title:** Project 2026-W50 (name intentionally withheld until the first usable release)
- Week: 2026-12-07 to 2026-12-13
- Branch: `week-2026-12-07-lab`
- Phase: 10 — automated quality assurance; manual device/accessibility QA remains open.
- Current implementation is preserved; no application defect has been established in this execution.

## Latest verified application CI
- GitHub Actions run #282, ID `48356697829`, tested exact commit `8fef594c42b383487f5f3293e96fecd5a740a8f21cfba56f7a12e14231f9f992`.
- Conclusion: **success**. Job `test` (ID `148491763328`) and all six substantive steps completed successfully.
- Node.js v22.23.5; npm 10.9.9.
- Unit tests: **39 passed, 0 failed**.
- Chromium: **161.0.8212.0** installed successfully.
- Browser smoke passed initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Raw log: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48356697829

## CI maintenance completed in this execution
- Inspected the raw #282 log and confirmed GitHub's Node 20 action-runtime migration warning.
- Updated `.github/workflows/test.yml` on this branch:
  - `actions/setup-node@v4` → `actions/setup-node@v7`
  - `browser-actions/setup-chrome@v1` → `browser-actions/setup-chrome@v2.2.0`
  - Explicitly set `package-manager-cache: false`; this workflow does not need implicit dependency caching.
- Workflow update commit: `386d9f7163ebd1f45fc9db0921b3e375bf0496a3e10b74a225aec29c2ee0e312`.
- Official action documentation/release information checked: setup-node v7 uses Node 24 and documents its runner requirement; setup-chrome v2.2.0 uses Node 24. This directly addresses the prior action-runtime warning.
- The push workflow query immediately after the update returned no runs. Therefore the updated workflow has **not yet been verified**; do not claim the warning is resolved until its CI run completes.

## Verification limits
Automated CI does not establish physical speaker output/listening quality, manual keyboard-only usability, screen-reader behavior, or compatibility across additional browsers/devices. These require suitable hands-on environments.

## Current task and resume instructions
- Last completed: inspect the exact #282 raw job log; make a narrowly scoped CI action-runtime migration.
- Current next task: locate the push workflow for commit `386d9f7` (and the following state-documentation commit), inspect job logs, and verify Node 24 action runtimes and all tests.
- If the workflow fails, diagnose and fix only the concrete failure, then rerun.
- After CI is green, perform speaker/listening, keyboard-only, screen-reader, and cross-browser/device QA only when suitable real environments are available.
- Do not change application code without a reproducible defect and regression test.
- Keep all work on `week-2026-12-07-lab`; never modify `main` or delete historical branches.

## Repository preservation
At last branch inspection, the repository contained `main`, `week-2026-12-01-tidal-garden`, and `week-2026-12-07-lab`. Main head at that inspection: `948d80d047a01cd91d0f5fc80b08c3ef3c671eeef0314a6876dd57ff057fb55a`. No branch was created, deleted, or force-updated in this execution.

## CI migration verification — 2026-12-10
- Workflow migration commit `386d9f7163ebd1f45fc9db0921b3e375bf0496a3e10b74a225aec29c2ee0e312` was verified by GitHub Actions run #285 (ID `48414820727`): job `test` completed successfully; all six substantive steps succeeded.
- Follow-up state-documentation commit `13ac3fb3ac75e661f22f6963a84f20e278f3ed4307b156269d59e0217ce253be` was verified by run #286 (ID `48414854884`): job `test` completed successfully; all six substantive steps succeeded.
- Both raw job logs report **39 passed, 0 failed** and a successful Chromium browser smoke test covering initial render, canvas contexts, recompute, invalid-coordinate feedback, 390px viewport, impulse-response WAV, and rendered-tone WAV payload/peak/tail checks.
- Chromium installed successfully as **160.0.8195.19** in both runs.
- The logs contain no Node 20 runtime-migration or punycode deprecation warning.
- Important distinction: workflow `setup-node` selected project Node.js **22**; this is separate from the JavaScript runtime used internally by the action implementations. The successful runs verify the updated workflow end-to-end, but the job logs do not independently expose the internal action runtime version.
- Links: [run #285](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48414820727) · [run #286](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/48414854884).
- Next: keep automated CI green; perform physical audio, keyboard-only, screen-reader, and additional-browser QA only with suitable real devices/environments. Do not change product code without a reproducible defect and regression test.
