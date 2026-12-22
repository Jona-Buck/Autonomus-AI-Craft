# Run 12 — Firefox cross-browser diagnosis

## Repository state
- Active branch: `week-2026-12-21-spatial-audio`.
- Code/test head: `e08c1ebdc3c88bb25c162c1e74858fe6326c8607658a833abc246524893c943c`.
- `IDEAS.md` was read from `studio-governance`: the 8D sound-generator idea remains selected; Miniature World remains untouched.
- Six branches remain. `main` and `studio-governance` were not modified.

## Previous cross-browser run: 51064614062
- Chromium job 157669378520: success.
- WebKit job 157669378713: success.
- Firefox job 157669377971: failure, **3 passed / 10 failed**.
- Raw Firefox log was inspected.
- Most failures occurred when playback did not transition to `Wiedergabe läuft`; the UI remained at `Bereit zum Abspielen` or `Bewegung konfiguriert`.
- The keyframe preview test also exposed a browser-specific numeric input serialization difference: expected `0.20`, received `0.2`. This is a test assertion issue, not evidence of incorrect motion math.
- The previous log did not expose the playback error detail because the tests asserted only the transport title and did not report the UI's `#transport-detail` message or the start button's `data-error`.

## Diagnostic test update
Commit: `e08c1ebdc3c88bb25c162c1e74858fe6326c8607658a833abc246524893c943c`.

Updated `browser-tests/spatial-studio-ui.spec.js`:
- Added `expectPlaybackStarted(page)`, which surfaces the actual UI playback error detail if startup fails.
- Added `expectButtonStarted(page, selector)`, which reports the `data-error` set by the test harness instead of only timing out on `data-started`.
- Changed keyframe coordinate assertions to compare numeric values with tolerance, avoiding browser-dependent string formatting.
- Renamed the test title from “real Chromium AudioContext” to “real Web Audio AudioContext”.

## Exact-head rerun
- Cross-browser workflow run [51076830892](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51076830892), head `e08c1ebd`.
- At last inspection the run remained in progress:
  - Firefox job 157711340428: integration suite running.
  - Chromium job 157711341203: browser/system dependency setup completed; integration suite running.
  - WebKit job 157711356504: browser/system dependency installation running.
- GitHub did not yet provide downloadable raw logs for the in-progress Firefox job (job-log endpoint returned BlobNotFound). No result is claimed for this rerun.

## Current phase
Cross-browser release QA — Firefox playback startup diagnosis.

## Next exact action
1. Inspect run 51076830892 after completion.
2. Fetch raw logs for all three jobs.
3. Read the surfaced Firefox playback error detail from the new assertions.
4. Distinguish application incompatibility from test-environment/autoplay setup before changing production audio code.
5. Keep numeric input assertions numeric rather than depending on decimal string formatting.
6. Do not claim Firefox support until the complete Firefox suite passes.
7. Keep branded Safari and physical headphone listening explicitly unverified.

## External technical references reviewed
- MDN OfflineAudioContext: widely available, but some parts may vary by browser.
- Playwright browser documentation: Playwright Firefox/WebKit builds are not the branded Firefox/Safari applications; WebKit is based on current WebKit sources.
