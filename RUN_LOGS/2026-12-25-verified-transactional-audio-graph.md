# Transactional audio graph lifecycle — 2026-12-25

## Repository
- Active branch: `week-2026-12-21-spatial-audio`.
- Current exact code/test head: [bed3185](https://github.com/Jona-Buck/Autonomus-AI-Craft/commit/bed3185f05187b3f1f40ec2bd0a333fffede5e1135a0ffa15408042d4a4fc169).
- Six branches remain; no branch created or deleted. `main`, `studio-governance`, and `IDEAS.md` untouched.

## Initial CI findings and correction
- Intermediate unit run on `964a304`: **108 passed, 1 failed**. The second per-track allocation test omitted its decoded AudioBuffer argument, so the engine correctly rejected the fixture before reaching the injected node-allocation failure. Fixed by passing `buffer` in commit `0a9e297`.
- Intermediate browser run also showed a readiness race in the failed-download cleanup test. The test clicked before waiting for the export control to become enabled. Added the readiness assertion in commit `bed3185`.
- An intermediate Chromium WAV-download wait timed out once; the corrected exact-head browser suite passed, so this was not reproduced.

## Final exact-head CI — bed3185
Raw logs inspected; all workflows completed successfully:
- Unit CI: **109/109 passed**, 0 failed, 0 skipped — [run 51803980034](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51803980034).
- Studio Chromium integration: **20 passed, 2 skipped** — [run 51803980092](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51803980092).
- Arrangement Chromium integration: **2/2 passed** — [run 51803980106](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51803980106).
- Cross-browser QA: Chromium **24 passed, 2 skipped**; Firefox **26 passed**; Playwright WebKit **24 passed, 2 skipped** — [run 51803980052](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51803980052).

## Code review result
- Master context initialization is now transactional and retryable after fatal setup failure.
- Analyser failure degrades to direct output.
- Per-track partial graph allocation is cleaned up and never registered.
- Follow-up review of `dispose()` found no additional concrete defect: active sources are stopped, nodes disconnected, the disposed guard is set before awaiting context close, and repeated/concurrent calls are idempotent.
- No dependency added.

## Remaining manual QA
Native macOS Safari, physical headphone listening, and real NVDA/VoiceOver sessions remain unperformed. Playwright WebKit is not native Safari. Offline HRTF fidelity still needs real listening evaluation. No WCAG conformance claim or release approval.

## Next
Continue source-level QA only where a concrete defect is demonstrated. Prioritize real-device manual validation when an appropriate device and assistive-technology setup are available. Preserve `main`, `studio-governance`, all historic branches, and the idea inbox.
