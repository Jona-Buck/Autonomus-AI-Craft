# Run 11 — Firefox audio backend isolation

Date: 2026-12-22 17:55 Europe/Berlin

## Repository and continuity
- Active branch: `week-2026-12-21-spatial-audio`.
- Active project: Spatial Audio Studio, inspired by the 8D sound-generator entry.
- `IDEAS.md` was read from `studio-governance`; both user entries remain unchanged.
- Branch inventory checked: `main`, `studio-governance`, and four weekly branches (six total).
- No branch was created or deleted. No changes were made to `main` or `studio-governance`.

## Exact-head results inspected
Diagnostic commit: `1ffe02504e1c2cf2f967e92fe4335644377c34070a082ade9614f9171dff1270`.

- Cross-browser run [51104467421](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51104467421): Chromium 13 passed, WebKit 13 passed, Firefox 4 passed / 10 failed (the diagnostic itself passed; one browser test was skipped).
- Firefox job `157808047874` raw log inspected.
- The diagnostic recorded:
  `stateBefore=suspended`, `activationSupported=true`, `activationActive=true`, `activationHasBeenActive=true`, `stateAfter=suspended`, `resume=pending-after-1000ms`.
- Therefore the Firefox test click was a trusted user activation; the simple "Playwright did not create a user gesture" explanation is not supported by this run. The pre-created AudioContext stayed suspended and its resume promise remained pending.
- Chromium and WebKit jobs both completed successfully: 13 passed, one diagnostic test skipped.
- Exact-head regression workflows:
  - Unit [51104467253](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51104467253): 102/102 passed.
  - Studio Chromium [51104467352](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51104467352): 11/11 passed.
  - Arrangement Chromium [51104467296](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51104467296): 2/2 passed.

## New controlled CI experiment
- Updated only `.github/workflows/spatial-audio-cross-browser.yml`.
- Added a Firefox-only CI setup step to install/start PulseAudio, create a named null sink, set it as the default output, and print `pactl info`.
- Purpose: determine whether the Firefox headless runner's missing/unavailable audio output backend is preventing AudioContext from transitioning to `running`. This is a controlled environment experiment, not yet a confirmed root cause.
- No production audio-engine code changed.
- Workflow update commit: `512c2522836344f18322fc03a1af0a2d73b40b0d305c56527fa72b5490507d1a`.

## Next action
1. Inspect the new cross-browser run triggered by the workflow change.
2. Confirm the PulseAudio step succeeds and reports the null sink.
3. Check whether Firefox diagnostic now reports `resume=resolved` and `stateAfter=running`.
4. If it resolves, rerun and verify the full Firefox playback suite; record the issue as CI audio-backend configuration, not an app bug.
5. If it remains pending, inspect Firefox logs and run a second isolated comparison (context created inside the trusted click) before modifying production code.
6. Keep Safari/manual headphone tests marked unperformed.

## Current blockers
- Firefox headless playback remains unverified; the exact cause is still not proven.
- Playwright WebKit is not branded macOS Safari.
- Physical headphone listening remains unperformed.
- No release approval.
