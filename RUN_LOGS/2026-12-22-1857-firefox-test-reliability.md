# Firefox CI findings and test reliability fixes — 2026-12-22 18:57 Europe/Berlin

## Objective
Inspect the completed Firefox CI experiment with PulseAudio and separate product defects from browser-test assumptions.

## Evidence
- Run: https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51116254786
- PulseAudio setup succeeded; PulseAudio 17.0 reported a default stereo 44.1 kHz sink.
- Diagnostic 1: pre-created AudioContext was already running during the trusted click; resume resolved.
- Diagnostic 2: context created inside the trusted click started suspended, then became running; resume resolved.
- The Firefox run finished with 13 passing and 2 failing tests.
- The playback lifecycle fixture was only 4,800 frames at 48 kHz (100 ms). The test inspected the source after the awaited action and browser scheduling; source.onended clears entry.source after natural completion. Increase the fixture to 96,000 frames (2 s) so the assertion tests source creation rather than race timing.
- The keyframe test compared number-input values to exact strings 0.20 and 0.30. Firefox serializes equivalent number values as 0.2 and 0.3. Compare numeric values with tolerance.
- Unit run 51116254849 passed 102/102; Chromium and WebKit matrix jobs passed 13 tests each. Firefox was 13 passed / 2 failed.

## Changes
- `browser-tests/spatial-audio.spec.js`: fixture duration increased to 2 s.
- `browser-tests/spatial-studio-ui.spec.js`: keyframe position assertions compare parsed numeric values with 1e-5 tolerance.
- No production audio code changed.

## Commits
- 7f5bb3f13f1b8195936e8de9505e0659a801f0fe064f663e3b59a16e79ad7fc6
- ccf1a880e40f891bb2d86e54c98ef0452d8eca30c34c75d62f3c200f9fa86693
- State update: 9a663f0f69426fb91e6c370b272430cc0f027320f58d25010844ee5434d508ef

## Next
Inspect fresh CI triggered by the latest test commit. Require exact-head Chromium, Firefox, WebKit, unit and arrangement results. Do not claim Firefox is fixed until raw logs confirm it. macOS Safari and physical headphone listening remain untested.
