# Failed audio import status consistency

Date: 2026-12-23 21:01 Europe/Berlin  
Branch: `week-2026-12-21-spatial-audio`

## Finding
`importFiles()` previously set the header to `Engine bereit` after processing any batch, even when every selected audio file failed to decode. The underlying `decodeFile()` path correctly rejects invalid audio through the Promise returned by `decodeAudioData()`; the inconsistency was in the UI summary after the batch.

## Correction
The import batch now counts successful and failed files and reports:
- `Engine bereit` when all selected files import;
- `Import fehlgeschlagen` when none import;
- `Import teilweise fehlgeschlagen` when the batch has mixed results.

A Playwright test uploads a deliberately invalid local WAV and checks the failure status, the accessible error announcement, and the unchanged zero-track count.

## Changes
- Implementation: `c690359d3f60a486e11bfb168fd3f93e3c0bb42340e5bf96afebb35eb051ecee`
- Test: `0eaefcb26446b08d92bb86c52cbdbbfc9e2b5404540351f5b85c09be060211ce`

## Verification
CI for the exact test commit is pending inspection. Do not mark the new regression as passing until the browser job logs confirm it.

## Research basis
The Web Audio API specifies that `decodeAudioData()` returns a Promise that resolves with decoded audio data or rejects on decoding failure. MDN documentation: https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData
