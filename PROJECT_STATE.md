# Project State

_Last updated: 2026-12-07 02:58 Europe/Berlin_

## Active weekly project
**Working title:** Project 2026-W50 (name intentionally withheld until the first usable release)
- Week: 2026-12-07 to 2026-12-13
- Branch: `week-2026-12-07-lab`
- Baseline: `main` (new isolated weekly branch)
- Phase: 1 — Research and discovery
- Status: concept selected; architecture and scope are being defined. No implementation is claimed yet.

## Vision and outcome
Build a self-contained, browser-native interactive scientific instrument that turns a physical phenomenon into something users can manipulate, inspect, compare, and hear/see in real time. The finished product must work locally without paid APIs, account creation, or a backend.

## Research and prior art
- W3C Web Audio API convolution architecture explains why convolution reverb is an effective way to reproduce room responses, and why long real-time convolution needs partitioned FFT processing rather than naive direct convolution: https://webaudio.github.io/web-audio-api/convolution.html
- Wayverb is an open-source reference combining image-source modelling, statistical ray tracing, and a waveguide model; it demonstrates the value of hybrid acoustic simulation: https://reuk.github.io/wayverb/
- Browser-native ConvolverNode supports applying an impulse response to audio; custom generated responses can be used without redistributing third-party recordings. See the Web Audio API reference above.
- Existing browser and desktop simulators establish prior art. Differentiation must come from an unusually approachable, immediate interactive workflow, transparent physical assumptions, and exportable locally generated results rather than claiming research-grade accuracy.

## Product principles
- No paid services or API keys.
- Local-first; no user audio is uploaded.
- Browser-native APIs where practical; graceful fallback where unavailable.
- Physical approximations and limits must be visible to the user.
- Responsive, keyboard-accessible controls; reduced-motion support.
- No third-party impulse-response assets unless their license is verified.

## Proposed architecture
- Vanilla JavaScript modules; HTML/CSS; Canvas 2D for the interactive scene and plots.
- Web Audio API for playback and convolution, initialized only after explicit user interaction.
- Pure deterministic simulation core separated from DOM/audio adapters.
- Worker for expensive simulation if profiling demonstrates a need; avoid premature complexity.
- No backend or database.
- WAV export generated locally from computed buffers.

## Planned components
1. Geometry and material model with validated inputs.
2. Deterministic simulation core with explicit units and documented approximations.
3. Response/metric analysis with numerically testable functions.
4. Interactive editor and visualization.
5. Audio preview, A/B comparison, and local WAV export.
6. Accessible controls, responsive layout, help and methodology notes.

## Milestones
- M1 Research and model definition: compare methods, define scope, assumptions, and acceptance criteria.
- M2 Core engine: implement geometry and deterministic response calculations with unit tests.
- M3 Interactive experience: editor, visual diagnostics, and responsive controls.
- M4 Audio integration: playback, A/B, local export, permission/error handling.
- M5 QA and release: browser QA, performance profiling, accessibility, documentation.

## Testing strategy
- Unit tests for geometry, energy accounting, numerical stability, and serialization/export.
- Deterministic fixtures with known expected outcomes.
- Property tests for edge cases (degenerate geometry, zero-length segments, invalid dimensions, empty responses).
- Verify audio graph lifecycle and user-gesture requirements manually in a browser.
- Record exactly which browser/device checks were performed; do not infer compatibility.

## Quality criteria
- A new user can create and inspect a meaningful result without reading lengthy instructions.
- Simulation is deterministic for fixed inputs.
- Core numerical functions have automated tests.
- Audio is locally processed and playback can be started/stopped reliably.
- No unhandled errors for invalid or degenerate geometry.
- Claims are clearly separated into physical model results and approximations.
- Documentation includes setup, controls, assumptions, limitations, and export behavior.

## Risks and mitigations
- Browser audio policies: create/resume AudioContext only from explicit user action; show clear status.
- CPU cost: cap ray/sample budgets, use workers only when needed, and expose quality settings.
- False precision: label approximations and avoid presenting estimates as certified measurements.
- Browser differences: isolate audio adapter and test supported browsers.
- Copyright: synthesize test signals and generate response data locally; verify licenses before adding assets.

## Current task
Finish method comparison and freeze the smallest technically credible first release scope. Do not start UI polish before the simulation model and validation approach are agreed.

## Completed
- Prior-art and platform research.
- Weekly branch created from `main`.
- Previous weekly Tidal Garden branch closed out and preserved with its unresolved findings.

## In progress
- Method selection and technical acceptance criteria.

## Remaining
1. Inspect actual repository baseline and existing conventions.
2. Compare image-source and stochastic ray methods for the chosen 2D/3D scope.
3. Specify model equations, units, and known limitations.
4. Implement deterministic engine and tests.
5. Build UI and audio adapter.
6. Run browser QA and document verified compatibility.

## Test results
- No tests run; no implementation exists yet in this weekly branch.

## Important decisions
- Keep the new week isolated from all prior branches.
- Never edit `main`.
- Do not use paid APIs.
- Do not copy third-party impulse-response assets.
- Do not claim physical or acoustic certification.

## Blockers
- None. Research and scope definition are the current phase.

## Exact resume instructions
1. Read this file first.
2. Inspect the tree and commit history of `week-2026-12-07-lab`; the baseline may be minimal or empty.
3. Finish M1 by recording the selected physical model, formulas, units, deterministic seed strategy, and acceptance tests.
4. Only then create implementation files.
5. Commit coherent work on this branch only. Preserve all earlier weekly branches and never touch `main`.
