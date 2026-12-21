# Spatial Audio Studio

A local-first browser studio for positioning multiple audio files around a listener.

## Run locally

From the repository root, start a static server (ES modules require HTTP):

```bash
npx serve .
```

Open `/spatial-audio/index.html`. Node.js 20+ is required for the repository test suite; install development dependencies with `npm install`.

## Current controls

- Import one or more local audio files. Files are decoded in the browser and are not uploaded.
- Select a source from its marker or track row.
- Drag a marker around the listening field, or focus it and use the arrow keys. Hold Shift for larger keyboard steps.
- Edit X, Y, and Z numerically in the inspector. The current stage is a 2D top-down view; Z affects audio position but is not visualized.
- Adjust source gain, mute/unmute, or remove a source.
- Choose HRTF or equal-power panning.
- Use Play to start all imported tracks and Stop to stop active sources.

## Privacy and audio behavior

All audio decoding and spatial processing happen locally using the Web Audio API. Import does not start playback; playback begins only after the Play button is activated. Headphones are recommended for binaural spatial perception.

## Current limitations

This is an early integrated UI milestone, not a finished production studio. Timeline editing, pause/scrub, motion-path controls, master metering, WAV export, and a 3D height visualization are not yet implemented. HRTF fidelity has not been manually evaluated across browsers or headphones.
