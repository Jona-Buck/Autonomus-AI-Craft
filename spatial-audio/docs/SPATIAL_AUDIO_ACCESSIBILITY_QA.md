# Spatial Audio Studio — Manual Accessibility & Device QA

**Status:** Prepared; not executed. This checklist is a procedure, not evidence of WCAG conformance.

## Scope and environment record

Record date, tester, OS, browser and exact version, assistive technology/version, viewport, device, and DPR. Test the application at `spatial-audio/index.html`.

## 1. Keyboard-only operation

- Reload the page and operate it without a pointer.
- Tab through import, spatializer selection, source markers, inspector controls, arrangement controls, transport, timeline, and export.
- Confirm visible focus is never clipped or hidden.
- Import an audio file using the file input; confirm the import action and status are understandable.
- Focus a source marker; use arrow keys to move it and Shift+arrow for the larger movement increment. Confirm position values remain bounded and the selected source remains identifiable.
- Operate gain, mute, XYZ numeric inputs, motion mode, duration, target coordinates, orbit options, keyframe editor, preview, and apply controls.
- Operate clip fields, duplicate/remove actions, trim handles with arrow keys, and timeline controls.
- Confirm play, pause, resume, stop, and export are keyboard operable.
- Confirm focus remains predictable after source/clip removal and after rendering dynamic lists.

## 2. Screen-reader validation

Run with a real screen reader and supported browser; do not infer this from Playwright.

- Windows: NVDA with Firefox or Chrome.
- Apple: VoiceOver with Safari on macOS, if available.
- Verify headings, landmarks, labels, button names, pressed states, slider values, source marker names/positions, the listener marker name, and master meter values.
- Verify file-import success/failure, invalid motion/keyframe errors, transport changes, export completion/failure, and source/clip removal announcements.
- Check whether live announcements are useful and not excessively repetitive during pointer dragging or playback.
- Verify the empty-state instructions and arrangement controls are discoverable.

## 3. Visual and contrast review

Inspect rendered foreground/background combinations in default, hover, pressed, focus, disabled, and error states. Include the translucent panels, source markers, selection state, meter, range controls, and text over gradients. Measure applicable WCAG 2.2 contrast criteria; do not infer contrast from CSS tokens alone.

## 4. Responsive and physical-device validation

Test desktop, tablet, phone portrait and landscape, browser zoom, and DPR 1/2. Confirm no horizontal overflow, controls remain reachable, touch interactions work, and the spatial stage remains understandable. Emulated viewports are not physical-device evidence.

## 5. Audio/device validation

- Test real stereo output on speakers and headphones.
- Compare HRTF and equal-power modes with several source positions and motion paths.
- Confirm left/right, front/back, and height cues are perceptible and stable.
- Test multiple simultaneous tracks, mute, gain, pause/resume, seeking, and export.
- Record device and browser details; do not claim subjective audio quality without listening.

## Results record

Append one dated record per real test session, including exact environment, pass/fail/not-tested for each section, reproduction steps, and evidence references.

**Current result:** Not tested manually. Native macOS Safari, physical headphone listening, and screen-reader validation remain open. Automated browser tests are supplementary and do not establish WCAG conformance.
