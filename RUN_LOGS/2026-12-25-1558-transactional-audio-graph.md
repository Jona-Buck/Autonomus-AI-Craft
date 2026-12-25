# Transactional audio graph allocation — 2026-12-25 15:58 Europe/Berlin

## Repository and governance
- Branch: `week-2026-12-21-spatial-audio`
- Current code/test commit before this log: `964a30410bc86e4ff208acc8d43b667609d1d079690074baf0aa459e681cc0ea`.
- Branch inventory: six branches; no branch created or deleted.
- `IDEAS.md` re-read from `studio-governance`; unchanged. `main` and `studio-governance` untouched.

## Previous exact-head verification
For `26be2216941e7a0f7b7da662d7843595707d4ff1cb6429f244ca594a25cc5ebf`, raw GitHub Actions logs confirmed:
- Unit: 106/106 passed.
- Studio Chromium: 20 passed, 2 skipped.
- Arrangement Chromium: 2/2 passed.
- Cross-browser: Chromium 24 passed, 2 skipped; Firefox 26 passed; Playwright WebKit 24 passed, 2 skipped.
- Runs: [Unit](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082596), [Studio](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082613), [Arrangement](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082630), [Cross-browser](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082667).

## Finding
- Master context initialization could leave `this.context` assigned before the output graph was complete. A thrown node allocation/connection could make subsequent initialization skip the missing graph.
- Per-track graph construction could leave a panner allocated when gain-node creation or connection failed.

## Implementation
- `_ensureContext()` now builds the graph locally and publishes references only after successful initialization.
- Fatal initialization failure disconnects partial nodes and closes the uncommitted context; a later call can retry with a fresh context.
- Analyser creation failure degrades to direct output rather than preventing audio playback.
- `addTrack()` disconnects partial panner/gain nodes on graph construction failure and does not register the track.
- No dependency added.

## Regression tests
Added `test/spatial-audio-engine-allocation.test.js`:
1. Master graph failure closes the uncommitted context and retry succeeds.
2. Partial per-track node allocation disconnects the panner, leaves no registered track, and retry succeeds.
3. Analyser failure falls back to a working direct output graph.

Commits:
- Implementation: [2809e9d](https://github.com/Jona-Buck/Autonomus-AI-Craft/commit/2809e9d3d2da41a0d7693e66db9baacab7fc93e4ffc20d703a050ec24aac35f4)
- Initial test file: [91275d9](https://github.com/Jona-Buck/Autonomus-AI-Craft/commit/91275d98dab433b48f32c22aead0abfef4795c3d1f15d0ccde66e7761ee21886)
- Corrected test fixture: [964a304](https://github.com/Jona-Buck/Autonomus-AI-Craft/commit/964a30410bc86e4ff208acc8d43b667609d1d079690074baf0aa459e681cc0ea)

## Verification
- Workflow lookup for exact commit `964a304` returned no runs; combined status was empty.
- No local repository test execution was performed. New code/tests remain unverified.
- Do not claim test success until the exact commit's TAP and browser logs have been inspected.

## Remaining manual QA
Native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver sessions remain unperformed. Playwright WebKit is not native Safari. No WCAG conformance claim or release approval.

## Next
1. Obtain a hosted run or local execution for exact commit `964a304`.
2. Inspect the new allocation tests and the complete unit suite.
3. Inspect Studio Chromium, Arrangement Chromium, and cross-browser workflows for the same exact head.
4. Address any demonstrated failures; do not weaken assertions.
5. Continue disposal lifecycle review only after verification.
