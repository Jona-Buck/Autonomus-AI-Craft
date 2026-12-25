# Execution log — 2026-12-25 18:01 Europe/Berlin

## Objective
Fix playback-command validation ordering and protect existing playback from rejected/failed replacement requests.

## Repository and governance
- Active branch: `week-2026-12-21-spatial-audio`.
- Branch inventory checked: `main`, `studio-governance`, and four weekly project branches. No branch was created or deleted.
- Re-read `IDEAS.md` from `studio-governance`; the two existing wish-project entries remain unchanged. No new project selected during the current week.
- `main`, `studio-governance`, and the idea inbox were not modified.

## Changes
- `SpatialAudioEngine.startClip()` now resolves the track and validates clip ID, duplicate ID, offset, duration, gain, and explicit scheduling time before calling `_activate()`.
- `startTrack()` now validates the track, offset, and explicit time before activation; if a context already exists, past times are rejected before playback mutation.
- Track replacement now creates and successfully starts the replacement source before stopping the previous source. If creation/start fails, the existing source remains active.
- After asynchronous activation, both APIs re-check engine state and track identity to avoid attaching sources to a removed track or disposed engine.
- Added four deterministic unit regressions: invalid clip requests do not resume/allocate; invalid track offset does not resume/allocate; past start does not stop existing playback; failed replacement preserves existing playback.
- No dependency added.

## Commits
- Production: `335a16a21dfab775a528165a18c9c4bfb2045616975c30801bbd5b5a1d0d0c80`.
- Tests: `c88cb8a4a0d5040a7d8b8cb889db9209f99d2c51e53b2eb0792fb2592245034e`.

## Verification
- Exact-head unit workflow `51818798135`: **113 passed, 0 failed, 0 skipped**. Raw TAP log inspected; all four new regressions executed and passed.
- Exact-head Studio Chromium `51818798121`: still running at last inspection.
- Exact-head cross-browser `51818798123`: Chromium, Firefox, and Playwright WebKit jobs still running at last inspection.
- Exact-head Arrangement Chromium `51818798132`: still running at last inspection.
- No full-suite or browser pass is claimed until remaining exact-head workflows finish and raw logs are inspected.
- Local execution was unavailable because this runtime could not resolve github.com; hosted Actions is the verification path.

## Remaining limitations / blockers
- Native macOS Safari, physical headphone listening, and actual NVDA/VoiceOver sessions remain unperformed. Playwright WebKit is not native Safari.
- No release approval or WCAG conformance claim.

## Exact resume action
Poll workflow runs `51818798121`, `51818798123`, and `51818798132` for the exact test head `c88cb8a4a0d5040a7d8b8cb889db9209f99d2c51e53b2eb0792fb2592245034e`. Inspect raw job logs. If a browser workflow fails, fix the demonstrated issue without weakening assertions, then rerun all affected checks on the new exact head.
