# Run 11 — 2026-12-22 06:05 Europe/Berlin — viewport diagnostic follow-up

## Objective
Continue the pointer-drag investigation using the diagnostic trace, correct the browser test setup without changing production behavior, and preserve the exact CI state.

## Repository
- Active branch: `week-2026-12-21-spatial-audio`.
- Project state read before work.
- Six branches preserved; no changes to `main`, `studio-governance`, or historical branches.
- No edits to user idea entries.

## Research
Reviewed current MDN Pointer Events and W3C Pointer Events documentation:
- https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
- https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture
- https://www.w3.org/TR/2026/WD-pointerevents4-20261217/

## Findings
- Diagnostic Studio run `50978022412` on commit `c32b98a`: 6/7 passed; raw log confirms pointer events had no clip class target, capture remained false, and `elementFromPoint()` returned null.
- This points to the test's mouse coordinates not hitting the clip; no production pointer handler change is justified.
- First test-only scroll correction `42d2b08` called `scrollIntoViewIfNeeded()`, but Studio run `50978178516` still failed the hit-test assertion. It remained 6/7 passed. This proves that simple scrolling did not solve the test setup.
- Unit workflow `50978178386` passed; dedicated arrangement Chromium `50978178459` passed 1/1.

## Change made
- Commit `154f24dbd5e1e742656835480ae56534a8cacee9fa0dcafa2c1541b82888b73a`.
- Test-only change to `browser-tests/spatial-studio-ui.spec.js`: explicitly scroll the document to its bottom, center the clip using DOM `scrollIntoView()`, and capture clip rect, viewport size, scrollY, and actual `elementFromPoint()` target.
- No production code was changed.

## Exact-head CI for 154f24d
- Studio Chromium run `50978359096`: in progress at last inspection (Chromium installation).
- Arrangement Chromium run `50978359188`: in progress at last inspection (Chromium installation).
- Unit run `50978359177`: queued at last inspection.
- No results claimed for these runs.

## Documentation
- `PROJECT_STATE.md` updated in commit `36939069646f58f044e687fe73c9c58deda495cd539be9fc5306aa11188b9132`.

## Next action
1. Inspect Studio run `50978359096` after completion; use the geometry snapshot to identify why the clip remains outside the hit-test viewport.
2. Inspect Arrangement and Unit runs for the same commit.
3. Only test pointer drag after a real hit target is confirmed.
4. Change production code only if event trace demonstrates a production defect.
5. Keep M5.4 open until direct drag, pointer trim, keyboard trim, and full Studio browser tests pass.
