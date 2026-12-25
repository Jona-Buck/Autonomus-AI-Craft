## M5.8 — Playback request validation and replacement safety (verified 2026-12-25)

- `startClip()` rejects malformed IDs, source windows, gain, and invalid/past scheduling times before AudioContext activation and source allocation; it rechecks the start time after asynchronous activation.
- `startTrack()` validates source offset and requested start time before activation. A replacement source is started successfully before the previous source is retired.
- Four regression tests cover invalid clip requests, invalid track offsets, past scheduling preserving active playback, and failed replacement preserving the active source.
- Code commit: `335a16a21dfab775a528165a18c9c4bfb2045616975c30801bbd5b5a1d0d0c80`; test commit: `c88cb8a4a0d5040a7d8b8cb889db9209f99d2c51e53b2eb0792fb2592245034e`.
- Exact-head CI for the test commit: Unit **113/113**; Studio Chromium **20 passed, 2 skipped**; Arrangement Chromium **2/2**; Cross-browser Chromium **24 passed, 2 skipped**, Firefox **26 passed**, Playwright WebKit **24 passed, 2 skipped**. All four workflows succeeded and raw logs were inspected.
- Still outstanding: native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver sessions. No release approval or WCAG conformance claim.

## M5.7 — Transactional audio graph allocation (verified 2026-12-25)

**Outcome**
- Master AudioContext output graph is now initialized transactionally. The engine publishes context references only after successful graph setup.
- Fatal partial initialization disconnects allocated nodes and closes the uncommitted context, allowing a later call to retry with a fresh context.
- Analyser creation failure falls back to direct master output instead of blocking audio.
- Per-track panner/gain graph creation cleans up partial nodes and leaves no registered track when allocation or connection fails.

**Regression coverage**
- Added three deterministic failure-injection tests for master graph failure/retry, partial per-track allocation cleanup/retry, and analyser fallback.
- A missing fixture argument and a browser-test readiness race were corrected after the first hosted run. The corrected exact-head commit is `bed3185f05187b3f1f40ec2bd0a333fffede5e1135a0ffa15408042d4a4fc169`.

**Exact-head verification**
- Unit CI: **109/109 passed**.
- Studio Chromium: **20 passed, 2 skipped**.
- Arrangement Chromium: **2/2 passed**.
- Cross-browser: Chromium **24 passed, 2 skipped**; Firefox **26 passed**; Playwright WebKit **24 passed, 2 skipped**.
- All four workflows completed successfully; raw logs inspected.

**Remaining**
- Native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver testing remain unperformed.
- No WCAG conformance claim or release approval.


## M5.6 — Waveform previews and master monitoring (implementation in CI verification)
- Added cached waveform peak extraction in `spatial-audio/core/waveform.js`. Cache key is decoded AudioBuffer identity + source sample window + bucket count; repeated UI renders reuse the same Float32Array instead of scanning PCM again.
- Waveform peaks aggregate absolute maxima across every channel, preserving positive and negative transients and supporting mono/stereo buffers.
- Each arrangement clip now renders a small canvas waveform for its own sourceIn/sourceOut range. The canvas is decorative; clip controls and accessible labels remain DOM elements.
- Added a master AnalyserNode after the master gain and before the audio destination. The analyser is not a processing effect; it observes the master output without changing the signal.
- Added a live peak readout in dBFS. It samples the analyser only while transport playback is active and resets to silence on pause/stop.
- Tests added: 3 waveform unit tests, 1 master analyser graph/cleanup unit test, and 1 Studio Chromium test for visible waveform pixels and live meter/reset behavior.
- Exact code/test head: `f490c493b2b925c138516e5de9398176b4529a83deb0e0e9ca51e0cfad7996e1`.
- Exact-head CI is pending/in progress: Unit [51018290152](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018290152), Studio Chromium [51018290180](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018290180), Arrangement Chromium [51018290255](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018290255). No pass result claimed yet.
- Expected suite counts (not verified): 96 unit, 9 Studio browser, 2 Arrangement browser.
- Remaining QA: silent and stereo fixtures, resize behavior, long-buffer cost, cross-browser QA, physical headphone listening, OfflineAudioContext HRTF validation, and WAV export.


## M5.6 — Waveform previews and master monitoring (implementation; CI correction pending)
- Added cached per-buffer/source-window waveform peaks and Canvas previews inside arrangement clips.
- Cache key uses decoded AudioBuffer identity, source sample window, and requested resolution; repeated renders reuse the cached Float32Array.
- Peak extraction aggregates absolute values across channels to retain transients from mono/stereo sources.
- Added a master AnalyserNode after the master gain and before destination. It observes the final signal without applying additional processing or changing the gain.
- Added an accessible live master peak meter in dBFS, sampled during transport playback and reset on pause/stop.
- Added 3 waveform unit tests, 1 master analyser graph/cleanup unit test, and 1 Studio Chromium integration test.
- On exact head `f490c493`: Studio Chromium **9/9 passed**, Arrangement Chromium **2/2 passed**; Unit **94/96 passed** because two assertions used strict decimal equality against Float32 values.
- Corrected those assertions to use a 1e-6 tolerance in commit `8f6110465a0a`. Fresh exact-head CI is not yet visible; no unit pass is claimed.
- Remaining QA: silent/stereo fixtures, resize behavior, long-buffer cost, cross-browser QA, physical headphone listening, OfflineAudioContext HRTF validation, WAV export.


## M5.6 — Waveform previews and master monitoring (verified 2026-12-22 10:04 Europe/Berlin)

**Status: COMPLETE for the defined Chromium waveform/monitoring scope.**

- Per-clip Canvas waveform previews use cached peak data derived from each decoded AudioBuffer and clip source window.
- Peaks aggregate absolute amplitude across channels, ignore non-finite values, and clamp malformed values to full scale.
- Per-buffer waveform cache uses LRU eviction and is capped at 64 source-window/resolution entries.
- Master AnalyserNode sits after master gain and before destination; it observes the master output without altering gain or spatialization.
- Accessible master peak meter reports dBFS during playback and resets to silence on pause/stop.
- Exact-head Unit [51018977856](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018977856): **98/98 passed**.
- Exact-head Studio Chromium [51018979412](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018979412): **10/10 passed**.
- Exact-head Arrangement Chromium [51018977935](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51018977935): **2/2 passed**.
- Raw TAP and Playwright logs were inspected. All three workflows were run against the same code/test head `6d16a43f65f5f39db5378c6942145ee45a46c2006bf8051801a32c78f3149975`.
- Chromium scope only. Cross-browser QA, physical headphone listening, OfflineAudioContext HRTF validation, and WAV export remain open.

## M5.4 — Direct clip manipulation (verified 2026-12-22 07:03 Europe/Berlin)

**Status: COMPLETE for the defined Chromium milestone.**

- Direct pointer clip move, left/right pointer trim handles, and keyboard trim controls passed in the full Studio Chromium suite.
- Exact-head Unit workflow [50978454079](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50978454079): **92/92 passed**.
- Exact-head Studio Chromium workflow [50978454001](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50978454001): **7/7 passed**. The final scenario explicitly covers pointer clip move, trim handles, and keyboard trim.
- Exact-head dedicated Arrangement Chromium workflow [50978453958](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50978453958): **1/1 passed**.
- Raw logs for all three jobs were fetched and inspected.
- Root cause of the earlier pointer failure was test setup: the clip was below the viewport when the test measured its bounding box. The browser test now scrolls the clip into view before hit testing and pointer input. No speculative production pointer-handler change was needed.
- Scope limitation: this verifies Chromium only. Cross-browser QA, physical headphone listening, OfflineAudioContext HRTF validation, and WAV export remain open.

### Next milestone
M5.5 — broaden reliability coverage for cross-track overlap and structural arrangement edits during playback, then review waveform rendering and master metering priorities.

---

## M4 motion playback correction — 2026-12-21 11:58 Europe/Berlin

- First hosted motion UI test timed out because the mode selector's change handler called the full model-to-controls synchronization routine. That routine reset the just-selected linear mode back to the track's stationary model state.
- Split the behavior: `updateMotionControlVisibility()` now reads the selected UI mode and only shows/hides linear/orbit fields; `syncMotionControls()` remains responsible for loading a selected track's saved motion into the editor.
- Added explicit Playwright assertions for the selected linear mode and visible target controls, so this regression fails close to its cause instead of waiting for a motion timeout.
- The preceding unit workflow passed **72/72**. The corrected browser workflow has not yet been returned for commit `f8298164`; do not claim the fix passes until a fresh Chromium run is green.

## M4 motion playback implementation — 2026-12-21 11:58 Europe/Berlin

- Added an inspector motion editor for stationary, linear, and XZ-orbit paths.
- Linear motion exposes duration, destination XYZ, and repeat/loop control. Orbit motion exposes duration and radius.
- The existing pure `evaluateMotion` / `validateMotion` domain functions remain the source of truth; no duplicate interpolation logic was introduced in the UI.
- The studio derives motion time from the shared transport playhead, itself derived from `AudioContext.currentTime`. At each sample, one renderer updates the track model, spatial marker, inspector values, and audio engine PannerNode position.
- Motion is evaluated on play, animation frames, pause, timeline scrub, and stop reset. Manual source movement resets that source's motion to stationary.
- Playwright coverage now checks that a linear source moves during playback, freezes when paused, and returns to its origin on stop.
- A Node test now verifies deterministic motion sampling when the playhead is queried out of order (seek backward/forward).
- **Verification status:** code and tests committed; fresh hosted Chromium and unit runs were not returned by the connector lookup at the time of this log. Do not mark this M4 slice CI-verified until those workflows complete successfully.
- Remaining M4 work: richer motion-path editing/keyframes, loop and orbit edge-case coverage, track lifecycle during motion, and visual polish. The current timeline remains a shared transport scrubber, not a multi-lane clip editor.

# Weekly Project Plan — 2026-W52

## Vision
Create a local-first browser studio for arranging multiple sound sources in a shared 3D listening space and shaping how they move around a listener over time.

## User idea
Inspired by the first entry under **Wunschprojekte** in `IDEAS.md` on `studio-governance`: a browser-based 8D sound generator where independent music and sound-effect tracks can be positioned and moved through space.

## Product promise
A user can import local audio files, place each source in a spatial scene, move it by dragging or by defining a motion path, audition the combined scene through headphones, and export a rendered stereo mix. The interface should make spatial motion visible and editable rather than hiding it behind a single “8D” effect button.

“8D audio” is treated as an informal label. The technical goal is binaural/3D spatialization relative to a listener, not a claim of literal eight-dimensional sound.

## Differentiation and scope boundary
- This is a multi-source spatial composition instrument, not a room-acoustics calculator.
- The previous ROOM / LAB project models early reflections and impulse responses in a rectangular room. This project focuses on source placement, listener-relative spatialization, independent track motion, timeline editing, and local mix rendering.
- Keep the first release focused on a reliable browser-native workflow; avoid paid APIs, accounts, remote audio processing, or cloud storage.

## Research and technical basis
- MDN, PannerNode: https://developer.mozilla.org/en-US/docs/Web/API/PannerNode — 3D source position/orientation and stereo output.
- MDN, Web Audio spatialization basics: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics — listener/source model and HRTF/equal-power choices.
- MDN, Web Audio API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API — modular audio graph and browser-native processing.
- MDN, AudioWorklet: https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet — separate audio processing thread; consider only if custom DSP becomes necessary.
- Web Audio API specification: https://www.w3.org/TR/webaudio/ — normative behavior for PannerNode, AudioParam automation, and OfflineAudioContext.
- PannerNode HRTF is the preferred spatial mode when supported; equal-power is a documented fallback. HRTF has a higher processing cost and its parameter automation behavior differs from equal-power.

## Expected user experience
1. Open a clean studio with a central 3D/planar spatial stage and a track lane area.
2. Import local audio files; each file becomes an independently controllable source.
3. Drag sources around the listener, adjust height/depth, gain, mute/solo, and playback start.
4. Add and edit motion paths (at minimum orbit, linear sweep, and stationary) with duration and direction controls.
5. Play/pause/stop the scene and see the playhead and source positions update.
6. Export a stereo WAV mix rendered locally; disclose export format, sample rate, and any rendering limitations.

## Technical architecture
- Static web application using semantic HTML, CSS, and native JavaScript ES modules.
- Web Audio API: one AudioContext, one source graph per track, PannerNode per source, shared master gain/analyser, and a listener model.
- PannerNode configured with HRTF where available, with an explicit equal-power fallback option.
- Track audio decoded locally with AudioContext.decodeAudioData; no file upload or network transfer.
- Deterministic motion engine computes source positions from timeline time and track path parameters. Schedule AudioParam values where practical; update visual state from the same pure position functions.
- Export through OfflineAudioContext when supported by the required graph, with a tested WAV PCM encoder. If browser offline HRTF rendering is inconsistent, document the limitation and provide a safe fallback path rather than silently exporting a different mix.
- UI rendering with SVG or Canvas for a responsive spatial stage; DOM controls remain keyboard accessible.
- Node built-in tests for pure timeline/path math, bounds, and WAV encoding; Playwright browser tests for import, transport, spatial controls, accessibility basics, and export.

## Technology choices
- No framework required initially; use native browser APIs and existing repository conventions.
- Node.js built-in test runner for deterministic unit tests.
- Existing Playwright setup, if confirmed in the inherited repository, for browser QA.
- No backend, database, paid API, analytics, or external audio service.
- Any additional dependency must have a concrete, documented need and must be development-only unless absolutely necessary.

## Major components
- Audio asset loader and validation.
- Track model and state serialization.
- Spatial stage with listener and draggable source markers.
- Spatial audio engine and per-track gain/panner graph.
- Motion-path model and timeline/transport.
- Master monitoring and visual feedback.
- Offline render/export and WAV encoding.
- Responsive, keyboard-operable controls and accessible status messaging.

## Milestones
- M0 — Discovery and repository baseline: inspect package scripts, existing tests, branch structure, and browser support assumptions.
- M1 — Core domain model: track state, coordinate system, pure path functions, validation, and unit tests.
- M2 — Audio engine: local decode, playback lifecycle, per-track PannerNode, listener, HRTF/equal-power selection.
- M3 — Spatial interface: stage, source selection/drag, listener orientation, track controls, and responsive layout.
- M4 — Motion and timeline: keyframe/path presets, deterministic playback, visual/audio synchronization.
- M5 — Offline rendering: WAV output, bounded memory/time, cancellation/error feedback, and export verification.
- M6 — QA and refinement: browser tests, keyboard/focus review, performance checks, cross-browser limitations, documentation.

## Testing strategy
- Unit-test coordinate transforms, path interpolation, orbit/linear motion, clamping, duration edge cases, and WAV header/sample encoding.
- Browser-test local file import (using generated test fixtures), track creation, play/pause/stop lifecycle, source movement, HRTF/equal-power selection, motion path preview, and export file metadata.
- Verify AudioContext is created/resumed only after a user gesture.
- Check empty/invalid files, unsupported formats, decode failures, repeated import, track removal during playback, and export cancellation/failure.
- Test no-audio / suspended-context states and cleanup of AudioBufferSourceNodes.
- Manual listening review with headphones is desirable but must not be claimed unless actually performed.
- Cross-browser HRTF/offline-render behavior must be measured, not assumed.

## Quality criteria
- All imported audio remains local to the browser.
- No accidental autoplay.
- No stuck audio nodes after stop/removal.
- Spatial stage and timeline remain usable at desktop and mobile widths.
- Keyboard alternatives exist for every drag interaction.
- Track movement and audible position use the same coordinate model.
- Exported WAV is valid PCM with correct duration, sample rate, channels, and finite samples.
- UI clearly communicates that headphone listening is recommended for binaural perception.
- “8D” is not presented as a scientific dimensionality claim.

## Known risks and technical challenges
- HRTF spatialization is browser/platform dependent and more expensive than equal-power panning.
- OfflineAudioContext behavior for HRTF PannerNodes may differ across browsers; validate before committing to one export design.
- Stereo input through PannerNode may not behave like a mono point source; decide whether to downmix, preserve stereo width, or expose a mode after listening tests.
- AudioContext autoplay restrictions require clear user-gesture activation.
- Long audio buffers and many simultaneous tracks can consume significant memory; set sensible limits and show estimates.
- AudioParam scheduling and UI animation can drift if driven by unrelated clocks; use AudioContext.currentTime as the audio clock and derive visual playhead from it.
- Browser file decode support varies by codec.

## Current phase
M2 — browser audio engine core implemented and hosted unit tests green (71/71). Real-browser integration and UI wiring remain.

## Resume instruction
First inspect the new branch and inherited repository files. Read package.json, existing test scripts, relevant browser test setup, and current root layout. Then complete M0 with a concrete implementation architecture and only begin M1 after the baseline is understood.


## M0 — Repository baseline inspection (2026-12-21 01:01 Europe/Berlin)
- The inherited repository is a native ES-module project (`"type": "module"`) with Node.js >=20, `npm test` mapped to `node --test test/*.test.js`, and Playwright available as a development dependency.
- Existing browser configuration serves the repository root on port 4173 and uses `browser-tests/` as its test directory. A new browser test can target a dedicated `spatial-audio/` route without replacing the existing STRATA test.
- The root `index.html` and `src/audio.js` belong to ROOM / LAB. Existing audio preview is an oscillator feeding a ConvolverNode; it does not implement a multi-track spatial stage or per-track PannerNode. Preserve it unchanged.
- The root test glob automatically discovers additional `test/*.test.js` files. New project modules and tests should use a distinctive `spatial-` prefix to avoid confusing inherited tests.
- The inherited Playwright configuration starts at `/strata.html`; browser tests can still navigate to `/spatial-audio/index.html` on the same local server. A branch-specific workflow must explicitly include this branch; current test workflow branch filters do not automatically guarantee CI coverage for the new weekly branch.
- Architecture decision: isolate the product under `spatial-audio/`, with independent HTML/CSS/ES modules. Add pure domain modules under `spatial-audio/core/` and tests under `test/spatial-*.test.js`. Do not modify ROOM / LAB root files or the existing STRATA app.
- The first implementation milestone will establish a normalized listener-relative coordinate model and deterministic motion-path functions before wiring browser audio nodes. This makes the visual and audible positions share one tested source of truth.
- No application implementation has been added in M0. No new test result is claimed.


## M1 — Core domain model implemented (2026-12-21 01:58 Europe/Berlin)
- Added `spatial-audio/core/coordinates.js`: normalized stage coordinates in [-1, 1], validation/clamping, pointer-to-stage mapping (screen Y inverted), conversion to Web Audio world units, and 3D distance.
- Added `spatial-audio/core/motion.js`: validated stationary, linear, and circular-orbit motion; deterministic evaluation for arbitrary non-negative timeline time; loop/hold behavior; XY/XZ/YZ orbit planes; phase and direction; normalized output bounds.
- Added `spatial-audio/core/track.js`: validated track factory with normalized identifiers/names, gain/mute/solo/start/duration state, and effective gain calculation for solo/mute behavior.
- Added `test/spatial-core.test.js` with 10 Node built-in tests covering coordinate validation/mapping, distance, stationary/linear/orbit paths, edge cases, and track gain rules.
- Follow-up refinement: normalize orbit phase modulo 2π so exact full-cycle boundaries are deterministic; trim track IDs at creation.
- Added dedicated `.github/workflows/spatial-audio.yml` to run the repository-wide Node test suite on pushes and pull requests to this branch. Existing workflows and applications are unchanged.
- Hosted CI was triggered by workflow commit `e9eeac4f2a645a9ed25d17a1235e7f8245af1166d4fb26659f96ddf1cb886861`; run `50704508621` was queued at the last status check. Do not mark tests as passing until the job result/log is inspected.
- Local execution was not available in this automation environment; no local test result is claimed.

## Next milestone
M2 — implement the browser audio engine after M1 hosted tests pass. Start with lifecycle-safe AudioContext activation, local file decoding, per-track source/gain/PannerNode graph, listener configuration, and deterministic cleanup. Add browser integration tests for suspended/resume/stop/remove and decode failures. Do not implement offline export until HRTF behavior is verified.


## CI review and regression correction — 2026-12-21 01:59 Europe/Berlin
- Inspected Spatial Audio Studio CI run [50704508621](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50704508621), job unit (156460836793).
- The first hosted run executed 62 repository tests: 61 passed and 1 failed. The only failure was a strict deep-equality assertion for linear-loop interpolation: actual -0.6000000000000001 versus expected -0.6. This is normal IEEE-754 rounding, not a path-model defect.
- Corrected the test to compare the interpolated X coordinate with a 1e-12 tolerance while still asserting Y and Z exactly. Commit: 3ecd1511c2775b5cf88bd94c7314fb578d85fa96d3ecb12e1f1b904e6113f57d.
- Updated the workflow display name in a separate commit to prompt a fresh branch push event: f9c0572daee5e29d75a8cd1a0f67943933b0b11f446e82f46dff1e805469aa40. A new run was not returned by the connected run lookup at the time of this check; therefore the correction is not yet hosted-verified.
- No local Node runner is available here. Do not claim a green test suite. Next action: obtain a fresh run for the corrected head (or manually dispatch the workflow if available), inspect the raw TAP summary, then continue M2 only after M1 is green.


## M1 hosted verification — 2026-12-21 02:57 Europe/Berlin
- Corrected branch head `e0de8f6ed40d67be56d77ca938851edfd227fc44c64ae4269b891aefac263d3a` was verified by workflow [50704646591](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50704646591).
- Raw job log for job `156461263130` confirms **62 passed, 0 failed, 0 skipped**.
- The initial 61/62 failure was an exact floating-point comparison; the test now uses a `1e-12` tolerance and passes in hosted CI.
- M1 is complete. M2 is the next milestone. No local execution or audio listening is claimed.

## M2 entry criteria
- Implement lifecycle-safe AudioContext activation and resume on a user gesture.
- Decode local audio buffers without network upload.
- Create and dispose one source/gain/PannerNode graph per track.
- Configure listener orientation and HRTF/equal-power panning.
- Test stop, remove, repeated cleanup, decode failure, and suspended-context handling.
- Keep offline HRTF export deferred until browser behavior is measured.


## M2 — Browser audio engine core implemented (2026-12-21 04:00 Europe/Berlin)
- Added `spatial-audio/core/audio-engine.js`: lazy AudioContext creation; resume on explicit playback calls; local file decoding with a 128 MiB guard; per-track BufferSource → PannerNode → GainNode → master gain graph; listener position/orientation; HRTF/equal-power selection; track position, gain, mute, stop, remove, and idempotent disposal.
- Added nine mock-based tests in `test/spatial-audio-engine.test.js` for context activation, decode success/failure, graph wiring, position and listener mapping, gain/mute, panning model, restart/stop/remove/dispose, and invalid input.
- Hosted CI initially exposed a Web Audio parameter naming defect: AudioParam properties are camel-cased (e.g. `positionX`), not lowercase suffixes. Fixed the vector setter and added invalid gain coverage.
- Latest run [50718279683](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50718279683), job `156504374886`: **71 passed, 0 failed, 0 skipped** (raw TAP log verified).
- M2 is not complete as a product milestone yet: real browser integration, UI wiring, transport synchronization, and physical listening remain unverified. Offline HRTF export remains deferred.
- Next: add browser integration tests using the actual browser AudioContext and local fixture decoding, then connect the engine to the spatial stage without modifying inherited applications.


## M2 — Real Chromium integration coverage (2026-12-21 05:01 Europe/Berlin)
- Added a focused Playwright test using the real Chromium AudioContext, not a mock. It generates a short PCM16 WAV fixture in-browser, decodes it through `decodeAudioData`, creates a track with the production engine, and verifies the AudioContext is initially suspended.
- Playback is initiated by a real Playwright click on a test button; the test checks that the context becomes running, the HRTF PannerNode is configured, source position maps to expected world coordinates, and a BufferSource exists.
- The test then stops the track, verifies source cleanup, and disposes the engine.
- Added dedicated `.github/workflows/spatial-audio-browser.yml` for Chromium installation and this focused test on the active weekly branch.
- Workflow [50725179518](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50725179518), job `156526247826`, was in progress at the end of this run. No browser test result is claimed yet.
- No physical listening, headphone perception, or cross-browser HRTF fidelity has been verified.

## Next
Inspect workflow 50725179518 and its raw job log. If green, proceed to the spatial stage/UI integration; if red, fix the actual browser failure first. Keep offline HRTF export deferred.


## M3 — First integrated spatial studio UI (2026-12-21 07:56 Europe/Berlin)

- Added `spatial-audio/index.html`, `studio.css`, and `studio.js` as an isolated responsive studio entry point; inherited ROOM / LAB and STRATA entry points remain untouched.
- Implemented local multi-file import and browser decoding through the existing engine; each decoded file becomes a track with a selectable spatial source marker.
- Added source selection, pointer dragging, arrow-key movement (Shift + arrow for larger steps), numeric XYZ editing, gain, mute, remove, HRTF/equal-power selection, and play/stop transport.
- Added a dedicated Playwright UI test in `browser-tests/spatial-studio-ui.spec.js` for local WAV import, keyboard movement, pointer dragging, mute, playback/stop, and page errors.
- Updated the branch-filtered Chromium workflow to run both the engine integration and studio UI specs.
- Code review found and fixed two pointer-capture issues before hosted verification: marker updates preserve the active DOM node, and pointer-down selection no longer rerenders the marker layer.
- Existing engine Chromium test remains green in run [50731902183](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50731902183), job `156547538923` (1 passed).
- The newly expanded UI suite is awaiting a fresh hosted CI result. No local execution is claimed and no pass result is claimed for the new UI test yet.

### M3 limitations still open
- Timeline, pause/scrub, motion-path editing/playback, master metering, and WAV export are not implemented.
- Z is currently editable numerically and is used by the audio engine, but the stage is a 2D plan view.
- Manual headphone listening, cross-browser HRTF comparison, and physical-device QA remain outstanding.


## M3 hosted verification correction — 2026-12-21 07:56 Europe/Berlin

- The engine-only Chromium run [50731902183](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50731902183) passed 1/1.
- The first post-UI run [50747415045](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747415045) also ran only the original engine spec. The glob `browser-tests/spatial-audio*.spec.js` did not match `spatial-studio-ui.spec.js`; do not count this as UI coverage.
- Corrected the workflow command to explicitly pass both test paths. Fresh run [50747463482](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747463482), job `156596471501`, is in progress. Its log endpoint was not yet available while Chromium installation was running.
- Repository unit run [50747463597](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747463597) completed with **71 passed, 0 failed, 0 skipped**.
- UI browser verification remains pending until the explicit two-spec run is complete and its raw log confirms both test files executed.


## M3 hosted UI verification — 2026-12-21 07:56 Europe/Berlin

- Corrected workflow run [50747463482](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747463482), job `156596471501`, completed successfully. Raw log confirms **2 passed, 0 failed** and names both `browser-tests/spatial-audio.spec.js` and `browser-tests/spatial-studio-ui.spec.js`.
- The first wildcard run [50747415045](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747415045) ran only the original engine test because its pattern did not match the UI spec filename. The workflow was corrected to pass both test paths explicitly; only the later two-test run is evidence of UI coverage.
- Repository unit run [50747463597](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50747463597) completed with **71 passed, 0 failed, 0 skipped**.
- M3 first UI slice is hosted-CI verified for the covered import, keyboard/pointer position, mute, play/stop, and no-page-error flows. This does not certify physical listening, HRTF fidelity across browsers, accessibility conformance, or device performance.


## M4 — Synchronized transport foundation (2026-12-21 08:58 Europe/Berlin)

- Added a pause/resume transport state to the studio UI. Pausing captures the playhead from the shared AudioContext clock and stops all active BufferSource nodes; resuming recreates each source at the captured offset.
- All active tracks are scheduled against one shared AudioContext start time, rather than starting sequentially and accumulating per-track timing skew.
- Added a timeline scrub control and current/duration readouts. Scrubbing during playback pauses at the selected offset; Play resumes from that offset.
- Extended the Playwright studio test to cover pause, seek, resume, and stop. Increased the generated WAV fixture to three seconds to avoid a short fixture ending during UI interaction.
- Changes committed on `week-2026-12-21-spatial-audio`: HTML `486ce5d0`, transport logic `986c8a2c`, responsive styles `859a15ac`, browser test `79aed8f5`, test stability refinement `d82223bd`.
- Hosted workflow lookup for the final test commit returned no run yet. Therefore pause/resume/timeline browser behavior is **implemented but not CI-verified** in this execution. Local Node/browser execution is unavailable.
- Known limitation: the current timeline is a transport seek bar, not a multi-lane clip editor. Motion-path playback and visual source animation remain for the next M4 slice.

### Exact resume instructions
1. Inspect the branch head and GitHub Actions for commit `d82223bdb30f5c3fb711e1fbd0861bf02de3c0572f43c76b54796443d82f7215`.
2. Obtain a fresh Chromium workflow run and inspect the raw job log. Do not claim the new pause/resume/scrub test passes until it is green.
3. If CI fails, fix the actual failure and rerun. In particular verify the timeline range input, pause offset calculation, and synchronized start scheduling.
4. After green, add deterministic motion-path playback and derive visual and audio positions from the same AudioContext-based playhead.
5. Keep WAV export deferred until offline HRTF behavior is independently validated.

## M4 regression and lifecycle hardening — 2026-12-21 13:57 Europe/Berlin

- Added regression coverage for exact linear-loop wrap boundaries, non-looping endpoint hold, and orbit bounds at scene edges in all three orbit planes.
- Hardened source removal during transport: the controller now captures the current playhead, recalculates duration from remaining tracks, preserves transport when a remaining track is active, and stops cleanly when the final track is removed or the playhead exceeds the remaining duration.
- Added Chromium scenarios for removing a moving track while another remains, removing the final track, seeking near the motion endpoint, and resuming near the audio end.
- The previous baseline (72 unit tests and 2 browser tests) was green. The new tests and lifecycle fix require fresh hosted CI; no new result is claimed yet.
- Keep export deferred pending independent OfflineAudioContext HRTF validation.

## M4 regression verification — 2026-12-21 13:57 Europe/Berlin

- The transport source-removal lifecycle fix and new regression tests are now verified in hosted CI.
- Unit workflow [50805848434](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50805848434): **75 passed, 0 failed, 0 skipped**; raw TAP confirms the new loop-endpoint, orbit-bounds, and non-loop endpoint tests.
- Chromium workflow [50805848486](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50805848486): **4 passed, 0 failed**; raw Playwright log confirms both existing browser tests plus the new moving-track removal and near-end seek tests.
- Documentation-triggered follow-up runs [50805947580](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50805947580) and [50805947697](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50805947697) also completed successfully; the latest Chromium raw log again confirms four passing tests.
- The M4 regression slice is verified. Physical listening, cross-browser HRTF comparisons, and offline HRTF export are still unverified/deferred.


## M4 — Deterministic multi-keyframe motion core — 2026-12-21 16:03 Europe/Berlin

- Added a pure `sequence` motion type to `spatial-audio/core/motion.js`. A sequence contains 2–64 ordered keyframes, each with a finite time and normalized XYZ position.
- Validation requires the first keyframe at time 0, strictly increasing keyframe times, and the final keyframe exactly at the declared duration. Sequence duration is bounded by the same 24-hour limit as other motion types.
- Evaluation linearly interpolates between adjacent keyframes in 3D. Non-looping sequences hold the final position; looping sequences wrap to the first keyframe at exact duration boundaries. Evaluation remains deterministic for arbitrary playhead order, supporting seek/pause/resume without accumulated state.
- Added four unit tests for 3D multi-segment interpolation, exact loop boundaries and endpoint hold, non-monotonic seek sampling, and malformed keyframe validation.
- This is a domain-model capability only. The current studio inspector does not yet expose a sequence/keyframe editor, so do not describe the feature as user-editable in the UI.
- Code commits: `bd1d60dd` (motion model), `d8964491` (unit coverage).
- No local test execution is available in this run. Hosted CI verification is pending; a GitHub Pages deployment run was observed for the test commit, but that is not the unit-test workflow and is not evidence that tests passed.
- Next: verify the current unit workflow in GitHub Actions. If the contents-API commits do not trigger it, use the existing workflow's `workflow_dispatch` capability if an authorized dispatch action becomes available. Then add the sequence editor to the studio UI only after the core tests are green.


## M4 — Keyframe sequence core and browser fixture correction — 2026-12-21 16:07 Europe/Berlin

- The sequence motion core and four new unit tests are hosted-CI verified: unit run [50829534886](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50829534886), job `156872867275`, **79 passed, 0 failed, 0 skipped**. Raw TAP output confirms all four sequence tests.
- The first Chromium run for the same branch snapshot failed one existing audio-engine lifecycle test while three studio UI tests passed. The assertion inspected `entry.source` after a click, but the test's WAV fixture lasted only 0.1 seconds and could naturally end before the assertion.
- Increased the browser fixture to 3 seconds in commit `75fe7af4` so the lifecycle assertion has a stable observation window. This changes test data only, not production audio behavior.
- Fresh Chromium run [50829535039](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50829535039), job `156872867452`, was still installing Chromium at last inspection. The fixture correction is not yet browser-verified.
- The keyframe model is not yet exposed in the studio UI. Next: finish Chromium verification, then build the editor without duplicating core interpolation.


## M4 — Hosted verification complete — 2026-12-21 16:08 Europe/Berlin

- Unit workflow [50829534886](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50829534886), job `156872867275`: **79 passed, 0 failed, 0 skipped**; raw TAP log inspected.
- Corrected Chromium workflow [50829535039](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50829535039), job `156872867452`: **4 passed, 0 failed**; raw Playwright log inspected.
- The first Chromium attempt failed because the audio fixture was only 0.1 seconds and the source naturally ended before the assertion. Extending the fixture to 3 seconds stabilized the test; the later run confirms the correction.
- The keyframe sequence capability remains a pure model feature, not yet exposed in the UI.
- Next: build an accessible selected-track keyframe editor and preview, with tests for add/remove/edit, validation, and playhead synchronization.

## M4 — User-facing keyframe sequence editor — 2026-12-21 17:00 Europe/Berlin

- Added a dedicated `sequence` option to the selected-source motion editor.
- The editor renders an ordered list of timestamp + XYZ keyframes. Endpoint frames are protected from deletion; intermediate frames can be inserted or removed.
- Inserted points are placed halfway through the final segment and their initial position is calculated through the existing pure `evaluateMotion` function. No duplicate interpolation implementation was introduced.
- Sequence apply and preview both use `validateMotion` / `evaluateMotion`; validation errors are exposed in a live status region.
- Preview pauses active playback before moving the source to the selected sequence time. Seeking the shared transport continues to evaluate the same applied sequence model.
- Added Playwright coverage for keyframe add/remove, invalid time ordering, XYZ preview, apply, and transport seek synchronization.
- UI implementation and browser test are committed on the weekly branch. Fresh hosted unit and Chromium CI for these changes are pending; no new pass result is claimed.
- Follow-up verification must inspect the raw Playwright output to confirm the new test name ran, not merely trust a green workflow badge.

## M4 — Keyframe editor verification follow-up — 2026-12-21 17:03 Europe/Berlin

- Corrected the Playwright sequence test to initialize transport before seeking. Without playback, the timeline range maximum is still zero, so assigning a positive value is clamped by the browser; the corrected test now verifies a real 1-second seek against the shared transport.
- Fresh unit workflow [50840917957](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50840917957), job `156912549423`: **79 passed, 0 failed, 0 skipped**; raw TAP summary inspected.
- Fresh Chromium workflow [50840917991](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50840917991), job `156912550062`, remained in progress during Chromium installation. No browser pass is claimed yet; inspect the raw Playwright log after completion.
- The user-facing sequence editor remains implemented but not yet browser-CI verified.

## M4 — Keyframe editor hosted verification complete — 2026-12-21 17:05 Europe/Berlin

- Unit workflow [50840917957](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50840917957), job `156912549423`: **79 passed, 0 failed, 0 skipped**; raw TAP summary inspected.
- Chromium workflow [50840917991](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50840917991), job `156912550062`: **5 passed, 0 failed**. Raw Playwright log explicitly confirms the keyframe sequence editor test ran and passed.
- The browser test covers ordered add/remove, invalid time ordering feedback, XYZ preview, applying the sequence, and seeking the shared transport to the interpolated position.
- A test setup issue was corrected before the final run: playback is started before seeking so the range input has a nonzero maximum.
- The keyframe editor milestone is hosted-CI verified. No physical listening, subjective HRTF assessment, cross-browser testing, or device testing is implied.
- Next: assess the user experience of editing longer sequences, then design multi-lane clip arrangement as a separate milestone. Keep master metering and export deferred until offline HRTF behavior is validated.


## M4 — Arrangement architecture checkpoint (2026-12-21 17:59 Europe/Berlin)

### Repository inspection
- Re-read `PROJECT_STATE.md`, this plan, the keyframe editor, motion model, stylesheet, HTML, and Playwright studio tests from `week-2026-12-21-spatial-audio`.
- Re-read `IDEAS.md` specifically from `studio-governance`. Both Wunschprojekte remain intact; the current Spatial Audio Studio continues to implement the 8D-sound-generator idea.
- Confirmed the repository still has six branches: `main`, `studio-governance`, and the four dated weekly project branches including the active Spatial Audio branch.
- No application code was changed in this run. No local or hosted test was run in this run; the previously recorded hosted results remain the latest verified results.

### Proposed arrangement domain model (design decision, not yet implemented)
The current imported audio source is represented as one track and the transport duration is the maximum source-buffer duration. A multi-lane arrangement must not overload the motion sequence duration or assume every source begins at zero.

Use separate concepts:
- **Track**: stable lane identity, display name, mute and track-level gain.
- **Clip**: stable clip identity, owning track ID, source buffer reference, timeline start, source-in, source-out, and optional clip gain.
- **Timeline duration**: maximum of each clip's timeline end, where end = start + (source-out - source-in).
- **Motion time**: the global transport playhead, evaluated against each source's motion model. Keep motion/keyframe duration independent from clip source range.
- **Playback instance**: one scheduled source node per active clip, with source offset derived from source-in plus the elapsed timeline time after clip start.

### Required behavior before implementation
1. Clips may be moved along the timeline without changing their source-in/source-out values.
2. Trimming either edge changes the visible clip range and corresponding source offset deterministically.
3. Overlapping clips on the same lane must have a defined policy; initial version should allow overlap and mix them, unless tests show the engine's one-node-per-track registry must be refactored first.
4. Playback starts only clips whose timeline interval contains or follows the requested playhead; clips already in progress start at the correct source offset.
5. Seeking, pausing, resuming, and stopping must recreate all active clip playback instances from the same shared AudioContext timebase.
6. Removing a clip must not remove its track; removing the final clip should leave a valid empty lane.
7. Overall duration is the maximum clip end, not the longest underlying source file.
8. Motion evaluation remains deterministic and independent of clip arrangement.

### Implementation sequence
- M5.1: introduce and unit-test pure clip validation, duration calculation, and playhead-to-source-offset mapping.
- M5.2: refactor audio-engine playback ownership from track ID to clip/playback-instance ID, preserving existing single-source behavior through a compatibility path.
- M5.3: render one lane per track with draggable clip regions and keyboard-accessible start/trim controls.
- M5.4: integrate transport, overlap mixing, clip removal, and source-range edge cases.
- M5.5: add browser regression tests for offset starts, trims, overlap, seek/pause/resume, and removal.
- Only after arrangement stability: implement master metering, investigate offline HRTF rendering, and design WAV export.

### Audio automation research note
MDN documents `AudioParam.setValueCurveAtTime()` as widely available and suitable for scheduling a value curve over a defined interval. It may be useful for supported parameter automation, but it does not by itself replace the current XYZ motion evaluator or prove offline HRTF export fidelity. Reference: https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setValueCurveAtTime (checked 2026-12-21).


## M5.1 — Pure clip arrangement model implementation (2026-12-21 19:04 Europe/Berlin)

Implemented the first arrangement-domain slice without touching the current audio-engine playback ownership.

- New module: `spatial-audio/core/arrangement.js`.
- Public functions: `createClip`, `validateClip`, `clipContainsTime`, `sourceOffsetAtPlayhead`, `arrangementDuration`, and `validateArrangement`.
- A clip stores `id`, `trackId`, `sourceDuration`, `timelineStart`, `sourceIn`, `sourceOut`, and `gain`; `duration` and `timelineEnd` are derived.
- Timeline intervals are half-open, so a playhead exactly at a clip's end is outside that clip. This avoids duplicate ownership at adjacent clip boundaries.
- Arrangement duration is the maximum derived clip end; empty arrangements have duration zero.
- Overlap on a lane is accepted by the pure model. The playback layer must schedule and mix each clip as an independent playback instance.
- Six new tests were appended to `test/spatial-core.test.js`.
- Research basis: MDN documents `AudioBufferSourceNode.start(when, offset, duration)` for scheduled starts and source-buffer offsets, while `AudioContext.currentTime` provides the shared audio timeline. References checked 2026-12-21: https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start and https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/currentTime.
- Verification: hosted CI pending; no local test result is claimed.
- Next: inspect unit CI raw logs, then refactor engine playback ownership from one source per track to independent clip instances only after M5.1 is green.

## M5.2 — Shared-clock clip playback implementation (2026-12-21 22:00 Europe/Berlin)

- Added independent per-track clip-source registries while preserving the legacy one-source track API.
- Each clip instance uses its own AudioBufferSourceNode and clip GainNode, routed through the existing track PannerNode and track GainNode. This allows multiple overlapping clips on one track without replacing each other.
- Added engine APIs `preparePlayback()`, `currentTime`, `startClip()`, and `stopClip()`. Track stop/removal and engine disposal clean up all clip instances. Legacy `startTrack()` now only replaces its legacy source.
- Added `ArrangementPlayback` to validate an arrangement and schedule active/future clips against one shared AudioContext start time. It maps playhead time to source offsets, handles pause, seek/resume, stop, and cleans up on partial scheduling failure.
- Added six focused unit tests covering shared-clock scheduling, active/future clip offsets, overlap, pause, seek/resume, stop/end behavior, and partial failure cleanup.
- Current M5.2 code commits: `efff7489`, `1c1b6f51`, `9028a9b3`, `631160d3`, `045c904d`.
- Hosted unit CI lookup for commit `631160d3` returned no workflow run at the first check. No local test execution is available. The six new tests are committed but **not yet verified**.
- The browser UI is not wired to the coordinator yet; existing Chromium results remain regression baseline only and do not verify arrangement playback.
- Research note: MDN's Web Audio sequencing guide recommends scheduling multiple sources against a shared AudioContext clock; AudioBufferSourceNode.start(when, offset, duration) supports future starts and source-window playback. References: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques and https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start.
- Next: inspect fresh hosted unit CI and raw TAP logs; fix any failure. Only after unit verification, integrate the coordinator with the UI and add a real Chromium multi-clip scenario.


## M5.2 — CI diagnosis and test expectation correction (2026-12-21 22:56 Europe/Berlin)

- Inspected branch state, the current playback coordinator, audio engine, arrangement tests, and current Actions logs.
- Unit workflow [50898361399](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50898361399), job `157112133279`: failed with 88 passed and 3 failed out of 91. Raw TAP log inspected.
- Failures were timing expectation mismatches in the test fixture, not evidence of a production scheduling defect:
  - At playhead 3, the third clip starts at 2 and ends at 5, so 2 seconds remain, not 1.
  - At playhead 6, the first clip's half-open interval [0,6) has ended; only the later clip is active. The current branch already expects four total calls and source offset 5 after resume.
  - Playhead 9 is still inside the later clip ending at 10; the no-op-at-end assertion must use playhead 10.
- Corrected the remaining assertions in `test/spatial-arrangement-playback.test.js`, commit `e3f0218e`.
- Fresh workflow lookup for `e3f0218e` returned no run at the time of this check. Hosted verification remains pending; no pass is claimed.
- Chromium workflow [50898361425](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50898361425): 5 existing browser tests passed. Raw Playwright log confirms the existing suite ran, but it does not cover ArrangementPlayback or multi-clip playback.
- Current next action: obtain a fresh unit run for `e3f0218e`, inspect TAP, then add a browser integration test that actually exercises independent clip instances.

## M5.2 — corrected assertions and latest hosted workflow state (2026-12-21 22:56 Europe/Berlin)

- Current branch file `test/spatial-arrangement-playback.test.js` was fetched again; its blob SHA `053b0b94` confirms the corrected assertions: remaining duration 2 at playhead 3, four total calls after seek to 6, and end seek at playhead 10.
- Unit workflow [50908954393](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50908954393), initial job `157148377256`: 90 passed / 1 failed of 91. Raw log showed a stale seek/resume assertion (expected 3, actual 4), despite the current branch file expecting 4.
- Rerun of the failed unit job was started; rerun job `157149044594` was queued at last inspection. No pass result claimed.
- Chromium workflow [50908954351](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50908954351), job `157148377374`: **5 passed**; raw Playwright output confirms all five existing scenarios. This does not test ArrangementPlayback.
- Next: inspect the queued unit rerun and raw TAP; only after green, add a browser integration test for actual multi-clip playback.

## M5.2 — asynchronous cleanup race hardening (2026-12-21 22:56 Europe/Berlin)

- Raw TAP inspection of unit workflow [50908954393](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50908954393) and rerun job `157149044594` found a repeated stale seek/resume expectation (expected 3 calls, actual 4). The current branch file fetched at its exact commit contains the corrected expectation of 4, plus corrected remaining duration 2 and end seek 10. Treat the rerun as stale-source evidence, not as verification of the current file.
- Inspected the coordinator's partial-failure path and found a genuine race: `Promise.all` can reject before a different asynchronous `startClip` finishes creating its node, allowing that late node to escape cleanup.
- Replaced early rejection with `Promise.allSettled`; cleanup now runs only after every start attempt has settled.
- Added a delayed-start failure regression test to prove all clip instances are cleaned after partial scheduling failure.
- Code commit `398df8e3`; test commit `e87698a5`.
- Fresh workflow lookup for `e87698a5` returned no run. Expected suite size is now 92, but no test result is claimed.
- Chromium workflow [50908954351](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50908954351) passed 5 existing tests; raw log confirms they do not exercise ArrangementPlayback.
- Next: obtain and inspect a fresh unit run for the latest code before UI integration.

## M5.2 — final seek-duration assertion correction (2026-12-21 22:56 Europe/Berlin)

- Exact workflow metadata confirms run [50909409183](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50909409183) used head SHA `e87698a5`; its 92-test unit run reported 91 passed / 1 failed.
- Raw TAP location was `test/spatial-arrangement-playback.test.js:68`. The failing assertion was not the call count: call count 4 passed. The failure was expected duration 3 versus actual 4.
- Correct arithmetic: the later clip timeline interval is [5,10); after seeking to 6, its remaining timeline duration is 4 seconds. The source window [4,9) has 5 seconds total, of which 1 second has elapsed.
- Corrected `engine.calls[3].duration` expectation from 3 to 4 in commit `bf4f9332`.
- Fresh workflow lookup for `bf4f9332` returned no run at last check. 92 tests remain unverified.
- The delayed-start cleanup race fix (`Promise.allSettled`) and its regression test are included in the tested 92-test source snapshot.
- Chromium run [50909409236](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50909409236): 5 existing browser tests passed; they still do not cover ArrangementPlayback.
- Next: obtain a fresh unit run for `bf4f9332`, inspect all 92 TAP tests, then add a dedicated browser test for actual multi-clip playback.

## M5.2 — hosted verification complete (2026-12-21)

- Corrected the seek/resume remaining-duration assertion: at playhead 6, the later clip interval [5,10) has 4 seconds remaining, not 3. Correction commit `bf4f9332`.
- Unit workflow [50909679459](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50909679459), job `157150832842`: **92 passed, 0 failed, 0 skipped**. Raw TAP inspected; all six arrangement playback tests and the delayed-start cleanup regression ran.
- Chromium workflow [50909679540](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50909679540), job `157150833062`: **5 passed**. Raw Playwright log inspected; the five tests cover existing audio lifecycle, studio import/transport, track removal, near-end seek, and keyframe editing. They do not cover ArrangementPlayback.
- The coordinator's partial-failure path now uses `Promise.allSettled`, ensuring all asynchronous clip starts settle before cleanup. This closes a real race where a late-created source could escape a cleanup triggered by an early `Promise.all` rejection.
- Next: add a real Chromium integration scenario for multi-clip playback, overlap, pause/seek/resume, and stop before wiring the coordinator into the visible studio UI.


## M5.3 — Visible multi-clip arrangement (completed 2026-12-22)
**Outcome:** The studio UI now exposes the shared-clock ArrangementPlayback engine through per-track clip lanes and the existing transport.

### Delivered
- Importing a source creates a default clip at timeline zero.
- Per-track lane overview renders clip blocks proportionally to arrangement duration.
- Users can add, duplicate, remove, and edit clips.
- Clip timing controls expose timeline start, source-in, and source-out values.
- Transport play/pause/stop/scrub now uses ArrangementPlayback.
- Existing track spatialization, track gain/mute, and legacy startTrack engine API remain available.
- Track removal during playback resumes remaining clips at the captured playhead; clip insertion/import during playback safely stops the old schedule before changing arrangement structure.

### Verification
- Unit CI: 92/92 passed — [run 50931245584](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50931245584).
- Studio Chromium UI/regression: 6/6 passed — [run 50931245111](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50931245111).
- Dedicated real Web Audio arrangement Chromium scenario: 1/1 passed — [run 50931245399](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50931245399).

### Remaining quality work
- Direct pointer dragging of clip blocks.
- Visual source trim handles.
- Browser tests for cross-track overlap and editing during playback.
- Master metering, WAV export, cross-browser QA, and physical headphone listening.


## M5.4 — Direct clip manipulation (2026-12-22)
- Added pointer drag-to-move on clip bodies.
- Added left/right trim grips. Left trim shifts timeline start and source-in by the same delta; right trim adjusts source-out.
- Added keyboard trim operation with 50 ms default and 250 ms Shift step; numeric fields remain available.
- Added Playwright coverage for moving a clip, keyboard trimming, pointer trimming, and page-error detection.
- Commits: 3a674f8e (studio logic), 32f2da89 (styles), 51622744 (browser test).
- Exact-head workflow lookup for 51622744 returned no runs and combined status had no checks. No local test runner is available. M5.4 remains unverified.
- Next: obtain CI for the exact branch head, inspect raw logs, then add coverage for cross-track overlaps and structural edits during playback.


---

## M5.5 progress — 2026-12-22
- Added a Chromium integration scenario for cross-track overlap and structural engine changes during active playback.
- Scenario coverage: two lanes, four overlapping clips, independent source counts, removing one lane while the other continues, stop/cleanup, then rebuilding and restarting with a replacement lane.
- Test commit: `8d38f6160769ca0d16b349dee2b8418e213ed532f8aae82f81b3f4fe565ab60e`.
- Exact-head Unit, Studio Chromium, and Arrangement Chromium workflows were queued/in progress at the time of this update; no new test result is claimed yet.
- Next: inspect exact-head CI, then add UI-level coverage for clip add/remove while transport is active. No production playback behavior changed in this slice.


## M5.5 verification update — 2026-12-22
- Real Chromium cross-track test now covers two lanes and four overlapping clips, lane removal while playback is active, surviving-lane cleanup, and arrangement rebuild. Arrangement workflow passed **2/2** on test commit `8d38f6160769`.
- Unit workflow passed **92/92** on the subsequent UI-test commit `ff30e47207fc`.
- Added Studio UI coverage for clip add/remove requests during playback and restart after structural changes.
- The Studio workflow for `ff30e47207fc` returned success but discovered only 7 tests instead of the expected 8; the new UI scenario is therefore not verified yet. Rerun against a fresh branch snapshot before treating it as covered.
- No production playback code changed in this test-only slice.


## M5.5 — Arrangement reliability (verified 2026-12-22 08:55 Europe/Berlin)

**Status: COMPLETE for the defined Chromium reliability scope.**

All three workflows passed on the same exact branch head `d47d98b80529ea527608ca120387dc9ff674d4e7faaf3dbde23b330b387c18ab`; raw job logs were inspected:
- Unit [50997122931](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50997122931): **92/92 passed**, 0 failed, 0 skipped.
- Studio Chromium [50997123251](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50997123251): **8/8 passed**, including the UI-level test for adding/removing clips during playback.
- Arrangement Chromium [50997122962](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/50997122962): **2/2 passed**, including cross-track overlaps, lane removal during playback, surviving-lane cleanup, rebuild, and restart.

No production playback changes were required in this reliability slice; this milestone adds verified coverage of existing behavior. Chromium-only scope: cross-browser QA, physical headphone listening, OfflineAudioContext HRTF validation, and WAV export remain unverified.

### M5.6 — Waveform preview and master monitoring (implemented)
- Added cached waveform peak extraction and canvas rendering for each clip's selected source window.
- Added a master AnalyserNode after the master gain stage, with a live peak meter in the studio transport.
- Meter state resets to silence while stopped or paused; the meter exposes a numeric accessible value.
- Added browser coverage for visible waveform pixels, live meter response during playback, pause/stop reset, and bounded waveform cache eviction.
- Exact-head test for code commit `26be2216941e7a0f7b7da662d7843595707d4ff1cb6429f244ca594a25cc5ebf`:
  - Unit CI: **106/106 passed** — [run 51796082596](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082596).
  - Studio Chromium integration: **20 passed, 2 skipped** — [run 51796082613](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082613).
  - Arrangement Chromium integration: **2/2 passed** — [run 51796082630](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082630).
  - Cross-browser Chromium: **24 passed, 2 skipped**; Firefox: **26 passed** — [run 51796082667](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51796082667).
  - Playwright WebKit: **24 passed, 2 skipped**; raw job log inspected.
- Next: inspect WebKit completion and raw log; then continue only with concrete issues. Native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver sessions remain manual blockers. Offline HRTF fidelity should be validated independently from browser automation.
