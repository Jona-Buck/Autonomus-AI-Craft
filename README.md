# ROOM / LAB — Acoustic Field Instrument

A local-first browser instrument for exploring early specular reflections in a rectangular room.

## Run locally

Requires Node.js 20+ for the test suite. The application is static HTML, CSS, and browser-native JavaScript modules.

Run the test suite with `npm test`. Serve the repository root with any static HTTP server (for example, `npx serve .`) and open the local URL in a modern browser. No backend, account, API key, or network service is required by the application.

## Controls

- Set room width, depth, and height in metres.
- Set source and receiver XYZ positions in metres; each must remain strictly inside the room.
- Set a shared scalar energy absorption coefficient for all six surfaces.
- Select maximum image-source reflection order (0–8) and response window (0.10–2.50 s).
- Select Recompute field to update the XY plan, relative impulse-response waveform, early path count, direct arrival, and Sabine estimate.
- Export the calculated mono impulse response as a local 16-bit PCM WAV file at 16 kHz.

The initial UI uses a 16 kHz response sample rate and a bounded 2.5-second maximum window to keep browser memory predictable.

## Audio processing

- Real-time preview uses a local oscillator and a browser-native `ConvolverNode` with parallel dry/wet paths. The wet slider updates both gain nodes during playback.
- The impulse-response export writes the calculated IR as mono 16-bit PCM WAV at 16 kHz.
- The rendered-audio export generates a short, locally synthesized 440 Hz tone, applies full linear convolution with the current impulse response, and exports the resulting tone plus room tail as mono PCM16 WAV.
- The offline renderer uses bounded direct convolution. To remain within the convolution safety budget even at the maximum response window, the exported test burst is 25 ms; the longer room response supplies the audible tail.
- Peak normalization is applied only when needed to keep PCM samples within a 0.95 peak ceiling. The applied gain is reported in the audio status.
- No microphone, upload, account, backend, or external audio asset is used.

## Model limitations

This is a finite-order 3D shoebox image-source model for specular early reflections. It is not a full wave solver or a calibrated room prediction. Absorption is frequency-independent and shared by all surfaces in the current UI. The 2D plan shows XY position only; height is used by the 3D calculation but is not drawn in the top view. Path amplitudes are relative, not calibrated sound-pressure levels. Sabine T60 is a separate diffuse-field estimate, not the decay time of the finite impulse response.

Diffraction, room modes, frequency-dependent materials, measured impulse responses, and late-field synthesis are not implemented.

## Privacy

All calculations, convolution, and WAV generation happen locally in the browser or local JavaScript runtime. No microphone permission is requested, no user audio is recorded, and no data is uploaded.

---

# STRATA — Interactive Geomorphology Studio

STRATA is a separate, local-first terrain experiment. It does not replace the ROOM / LAB acoustic instrument above.

## Open STRATA

Serve the repository root with a static HTTP server (ES modules require HTTP rather than opening the file directly), then open `/strata.html`. For example:

```bash
npx serve .
```

Open the URL printed by the server and append `strata.html`. No backend, account, API key, or paid service is required. The page uses browser-native Canvas 2D and JavaScript modules.

## STRATA controls

- **Landscape seed:** integer from 0 to 4,294,967,295; equal seed and settings reproduce the same generated field.
- **Terrain scale / detail layers:** adjust the base heightfield and regenerate when the control is committed.
- **Water droplets:** choose a bounded droplet count and run the simplified hydraulic erosion pass.
- **Height / slope / flow:** inspect normalized elevation, finite-difference slope magnitude, or D8 contributing-cell accumulation.
- **Reset:** restore the original generated terrain for the current seed and settings.
- **Export PNG:** save the currently displayed map layer.
- **Map inspection:** move the pointer over the map to read sample coordinates, elevation, slope, and flow. Keyboard arrows inspect neighbouring samples; Shift + arrows moves ten samples and Home returns to the centre.

## STRATA model assumptions and limitations

The heightfield is a normalized 2D sample grid. Erosion is a deterministic droplet approximation with a closed/depositing boundary; it is an educational visual model, not a calibrated geomorphic forecast. The D8 drainage model routes each cell only to a strictly lower neighbour. Flat areas and local depressions therefore remain sinks; no priority-flood filling or flat-resolution algorithm is included. Slope is expressed as height-units per cell-unit. Flow accumulation counts contributing cells, including each cell itself.

The current renderer is a 2D Canvas map at 256 × 256 samples. It does not implement a 3D terrain renderer, WebGL2, dynamic water-surface simulation, calibrated physical units, or shareable URL presets. These are deferred scope, not current features.

The Canvas 2D fallback provides an explanatory message when a 2D rendering context is unavailable. The current mobile browser check verifies absence of horizontal viewport overflow at a 390 px viewport; it is not a physical-device compatibility or usability certification. High-DPI Canvas resizing is implemented with ResizeObserver and a window-resize fallback, and automated checks cover DPR=2 backing-store dimensions and responsive viewport resizing. Physical-device testing remains open.

The Google Fonts import in STRATA is an optional visual enhancement. Core simulation and rendering do not depend on a remote service; system font fallbacks remain available.

## STRATA verification status

The latest hosted GitHub Actions runs on branch `week-2026-12-14-strata` and contrast-test commit `65fc0780da6977f2b63f0fa53ff84aa79336d99ed02ca22c665c7743656745d8` completed successfully on 2026-12-15:

- Chromium browser QA run [49459306344](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49459306344): **16 Playwright tests passed**, 0 failed, 0 skipped. The job log confirms terrain rendering, layer switching, seed validation, erosion/reset, PNG export, narrow viewport, keyboard inspection, logical tab order, DPR=2 backing-store sizing, visible focus, responsive resize, pointer-vs-keyboard live-region behavior, and two sampled non-text control-boundary contrast checks.
- Node.js regression run [49459306406](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49459306406): **52 tests passed**, 0 failed, 0 skipped. This is the complete repository test count and includes inherited ROOM / LAB tests; it is not 52 STRATA-only tests.

The contrast regression test covers only the seed-field boundary and active-layer boundary. It is not a complete contrast audit.

These are automated hosted CI results, not a full accessibility audit, assistive-technology test, physical-device test, or performance certification. CI currently emits non-failing Node.js action-runtime and Node `punycode` deprecation warnings.


### Latest verification update — 2026-12-15
The latest hosted checks for focus-ring contrast correction commit `1718f076d1e69cb6b864a110c0f48dc520273aeb1a17d40e09b7c5e0d572a107` completed successfully:
- [Chromium browser QA](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49493968498): 17 passed, 0 failed, 0 skipped. This includes keyboard-navigation focus-ring contrast testing.
- [Node.js regression suite](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49493968634): 52 passed, 0 failed, 0 skipped, including inherited ROOM / LAB tests.

These automated checks do not replace a full contrast audit, manual screen-reader/assistive-technology validation, physical-device testing, or performance testing.


### Latest verification update — 2026-12-16 03:02 Europe/Berlin
The latest contrast-coverage commit `0c3114ae` was verified in hosted CI:
- [Chromium browser QA](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49689072407): **23 Playwright tests passed, 0 failed, 0 skipped**. The raw job log confirms the explanatory-copy and intro-gradient endpoint contrast regression passed.
- [Repository-wide Node.js regression](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/49689072432): **52 tests passed, 0 failed, 0 skipped**. This includes inherited ROOM / LAB tests and is not a STRATA-only count.

These automated contrast checks are targeted samples. The translucent controls panel's actual compositing over the body gradient, all interaction states, real assistive-technology behavior, physical devices, and measured performance remain unverified. No WCAG conformance claim is made. The current branch head is a documentation-only descendant of the tested code commit.
