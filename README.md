# ROOM / LAB — Acoustic Field Instrument

A local-first browser instrument for exploring early specular reflections in a rectangular room.

## Run locally

Requires Node.js 20+ for the test suite. The application is static HTML, CSS, and browser-native JavaScript modules.

Run the test suite with `npm test`. Serve the repository root with any static HTTP server (for example, `npx serve .`) and open the local URL in a modern browser. No backend, account, API key, or network service is used by the application.

## Controls

- Set room width, depth, and height in metres.
- Set source and receiver XYZ positions in metres; each must remain strictly inside the room.
- Set a shared scalar energy absorption coefficient for all six surfaces.
- Select maximum image-source reflection order (0–8) and response window (0.10–2.50 s).
- Select Recompute field to update the XY plan, relative impulse-response waveform, early path count, direct arrival, and Sabine estimate.
- Export the calculated mono impulse response as a local 16-bit PCM WAV file at 16 kHz.

The initial UI uses a 16 kHz response sample rate and a bounded 2.5-second maximum window to keep browser memory predictable.

## Audio processing status

The WAV encoder and browser download path are implemented and were verified in Chromium CI (run #208). A dependency-free offline mono convolution utility is also available in `src/convolution.js`, with focused Node tests. The convolution utility is not yet connected to the UI. Real-time Web Audio playback, a generated test signal, dry/wet controls, and wet-render export are not implemented yet.

## Model limitations

This is a finite-order 3D shoebox image-source model for specular early reflections. It is not a full wave solver or a calibrated room prediction. Absorption is frequency-independent and shared by all surfaces in the current UI. The 2D plan shows XY position only; height is used by the 3D calculation but is not drawn in the top view. Path amplitudes are relative, not calibrated sound-pressure levels. Sabine T60 is a separate diffuse-field estimate, not the decay time of the finite impulse response.

Diffraction, room modes, frequency-dependent materials, measured impulse responses, and late-field synthesis are not implemented.

## Privacy

All calculations, convolution, and WAV generation happen locally in the browser or local JavaScript runtime. No microphone permission is requested, no user audio is recorded, and no data is uploaded.
