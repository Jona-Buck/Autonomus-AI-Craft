# Audio-engine allocation safety — 2026-12-25 14:03 Europe/Berlin

## Repository
- Branch: `week-2026-12-21-spatial-audio`
- Parent head: `ad250299a3978ab2d920436ddd87a7ba127b073d7b29085753fb3e5e5b15c583`
- Protected refs untouched: `main`, `studio-governance`, and all previous weekly branches.
- `IDEAS.md` read from `studio-governance`; no edits.

## Finding
`SpatialAudioEngine.addTrack()` created its AudioContext and per-track panner/gain nodes before validating the track's gain and position. Invalid configuration could allocate resources even though no track was registered.

## Change
- Validate active state, track ID, AudioBuffer, duplicate ID, gain range, and normalized position before allocating Web Audio resources.
- Create the context and track nodes only after validation succeeds.
- Add a unit regression for invalid gain and invalid position. It asserts zero context-factory calls, zero panners, zero gain nodes, and zero registered tracks.

## Verification
- Previous exact-head `ad250299` workflows: Unit CI, Chromium integration, Arrangement Chromium, and cross-browser QA all completed successfully.
- New regression has been committed but awaits hosted CI. No local execution was available in this run.

## Next
1. Inspect all workflows for the exact new commit.
2. If the new test fails, inspect the raw log and correct the implementation/test without weakening assertions.
3. Continue code-level QA only for concrete findings.
4. Keep native Safari, headphone, and real screen-reader checks marked unperformed until real-device validation.
