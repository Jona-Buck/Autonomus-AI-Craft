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


## Stereo WAV export

The **Stereo-WAV exportieren** control renders the current arrangement locally with `OfflineAudioContext` and the selected spatializer, then downloads stereo PCM16 RIFF/WAVE at 48 kHz. Source clips retain their timeline placement, trim windows, clip gain, track gain/mute state, and the same motion evaluator used by live playback. Moving-source automation is sampled at 30 Hz for offline rendering.

The current export is intentionally bounded to 180 seconds to keep offline rendering memory and CPU use predictable. HRTF is requested when selected; if a browser cannot render that model offline, export reports the error instead of silently substituting another panning model. Equal-power remains an explicit selectable alternative. Export is local: no audio is uploaded.

Automated browser coverage verifies the download path when Chromium's OfflineAudioContext supports the selected HRTF graph. This is not a substitute for cross-browser verification or physical headphone listening.
