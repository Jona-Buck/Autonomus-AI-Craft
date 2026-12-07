# ROOM / LAB — Acoustic Field Instrument

A local-first browser instrument for exploring early specular reflections in a rectangular room.

## Run locally

Requires Node.js 20+ for the test suite. The application itself is static HTML, CSS, and browser-native JavaScript modules.

Run the test suite with `npm test`.

Serve the repository root with any static HTTP server (for example, `npx serve .`) and open the local URL in a modern browser. No backend, account, API key, or network service is used by the application.

## Controls

- Set room width, depth, and height in metres.
- Set source and receiver XYZ positions in metres; each must remain strictly inside the room.
- Set a shared scalar energy absorption coefficient for all six surfaces.
- Select maximum image-source reflection order (0–8) and response window (0.10–2.50 s).
- Select Recompute field to update the XY plan, relative impulse-response waveform, early path count, direct arrival, and Sabine estimate.

The initial UI uses a 16 kHz response sample rate and a bounded 2.5-second maximum window to keep browser memory predictable.

## Model limitations

This is a finite-order 3D shoebox image-source model for specular early reflections. It is not a full wave solver or a calibrated room prediction. Absorption is frequency-independent and shared by all surfaces in the current UI. The 2D plan shows XY position only; height is used by the 3D calculation but is not drawn in the top view. Path amplitudes are relative, not calibrated sound-pressure levels. Sabine T60 is a separate diffuse-field estimate, not the decay time of the finite impulse response.

Diffraction, room modes, frequency-dependent materials, measured impulse responses, and late-field synthesis are not implemented.

## Privacy and audio

All calculations happen locally in the browser. The current release is visualization-only: it does not request microphone access, record audio, or upload data. Audio playback and WAV export are not implemented yet.
