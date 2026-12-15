# STRATA Accessibility Manual Test Protocol

**Status:** Prepared; not executed. This document is a test procedure, not evidence of conformance.

## Purpose

Use this protocol to validate behavior that automated DOM and contrast checks cannot establish. Record the exact browser, operating system, assistive technology, version, viewport, and date for every real test.

## 1. Keyboard-only operation

1. Reload `strata.html` with the keyboard; do not use a pointer.
2. Tab from the STRATA brand link through every control in the documented order.
3. Confirm each focus indicator is visible and not clipped.
4. Operate the seed field, random-seed button, all sliders, Run erosion, Reset, all map-layer buttons, terrain map, and PNG export.
5. Confirm arrow keys move the terrain sample, Shift + arrows move ten samples, and Home returns to the centre.
6. Confirm focus remains predictable after changing layers, generating terrain, running erosion, and resetting.
7. Record any keyboard trap, unexpected focus movement, hidden focus, or control that cannot be operated.

## 2. Screen-reader pass

Run separately with a real screen reader and supported browser. Do not infer this result from Playwright.

### Windows
- Use NVDA with Firefox or Chrome.
- Navigate by Tab and browse-mode reading.
- Verify the page title, headings, landmark names, form labels, slider values, button names, map-layer pressed states, and export action.
- Trigger invalid seed input and verify the error is announced and associated with the seed field.
- Run erosion and reset; verify status updates are announced once and are understandable.
- Focus the terrain map and verify its current sample description and keyboard instructions are discoverable.
- Move the map with arrow keys and verify sample announcements are useful without excessive repetition.

### Apple platforms (if available)
- Use VoiceOver with Safari on macOS or iOS.
- Repeat the same checks, paying particular attention to rotor/navigation order, grouped layer buttons, live-region announcements, and the canvas map's custom keyboard interaction.

### Android (if available)
- Use TalkBack with Chrome.
- Check responsive reading order, touch exploration, control names, and whether the canvas map has an understandable alternative interaction.

## 3. Visual and contrast review

Inspect the rendered UI, not only CSS tokens. Record foreground/background pairs and the actual state:
- Default, hover, active/pressed, keyboard focus, disabled, invalid, and error states.
- Diagnostic readouts and map captions.
- Buttons, sliders, tabs, borders, and focus indicators.
- The radial page background, translucent panels, and any alpha-composited surface.

For text, evaluate applicable WCAG 2.2 contrast criteria (normally 4.5:1 for ordinary text and 3:1 for large text). For meaningful non-text controls and indicators, evaluate the applicable 3:1 requirement against adjacent colors. Document exceptions only when the relevant criterion permits them.

## 4. Responsive and physical-device pass

Test at minimum:
- Narrow phone portrait (approximately 390 CSS px).
- Phone landscape.
- Tablet-sized viewport.
- Desktop at DPR 1 and DPR 2 where available.

On real devices, verify scrolling, touch target usability, canvas inspection, orientation changes, browser zoom/display scaling, and PNG export dimensions. A browser-emulated viewport is not a physical-device test.

## 5. Performance observation

Record device model, browser, viewport, DPR, seed, and droplet count. Observe initial generation, layer switching, erosion, reset, resize, and export. Record measured timings only when collected with a reproducible method; do not invent performance scores.

## Results record

For each test session, append:
- Date and tester
- Device / OS / browser versions
- Assistive technology and version (if used)
- Viewport and DPR
- Pass / fail / not tested per section
- Reproduction steps and observed result for each issue
- Evidence link or screenshot reference, if available

**Current result:** Not tested manually. Screen-reader, physical-device, and performance validation remain open. Automated Playwright checks are supplementary and do not establish WCAG conformance.
