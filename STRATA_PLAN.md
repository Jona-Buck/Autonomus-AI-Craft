# Weekly Project Plan — 2026-W51

## Vision
Build a local-first interactive geomorphology studio in the browser. A user starts from a deterministic landscape seed, watches simplified water-driven erosion shape valleys, and inspects elevation, slope, drainage, and sediment movement as separate scientific layers.

## Product promise
This is an explorable experiment, not a static terrain wallpaper: parameters are reproducible, simulation stages can be stepped and compared, and the same seed plus settings always yields the same result.

## Scope and outcomes
- Deterministic seeded base terrain using layered gradient/fractal noise.
- A documented, bounded hydraulic droplet erosion model with explicit sediment pickup/deposition.
- Height, slope, flow-accumulation, and water/river overlays.
- Interactive 2D/3D inspection with camera controls and parameter controls.
- Presets, seed sharing, reset, and PNG export where technically reliable.
- Local-only execution; no account, remote API, or paid service.

## Differentiation
Prioritize scientific legibility over a generic game-terrain demo: expose simulation stages, explain what each parameter changes, report deterministic settings, and show before/after plus diagnostic layers. Clearly label the model as simplified rather than physically exact.

## Research and technical basis
- [ctkrug/erosion](https://github.com/ctkrug/erosion): useful reference for browser-native WebGL2 rendering, live droplet erosion, and testable modular design. Reuse concepts only; do not copy code without reviewing its license.
- [fabio-t/terrain-generator](https://github.com/fabio-t/terrain-generator): useful reference for deterministic seeded generation, particle erosion, priority-flood depression handling, and D8 flow accumulation.
- [ger0/hydro-gen](https://github.com/ger0/hydro-gen): reference for grid-based shallow-water and particle-based erosion trade-offs.
- Keep the implementation original and inspect licenses before borrowing any source.

## Architecture proposal
- Static browser app, ES modules, no backend.
- Pure simulation modules independent of rendering: seeded PRNG, noise/heightfield, erosion, hydrology, diagnostics.
- WebGL2 renderer isolated from model state; graceful fallback/message if WebGL2 is unavailable.
- UI state serialized into URL parameters or a shareable compact settings string only after validation.
- Node built-in test runner for deterministic math and conservation/bounds invariants; browser smoke test for rendering and controls.

## Milestones
1. Discovery and model specification: choose grid representation, units, boundaries, erosion invariants, and performance budgets.
2. Core deterministic heightfield and tests.
3. Hydraulic erosion kernel and mass/bounds diagnostics.
4. Hydrology and derived map layers.
5. Rendering and interactive controls.
6. Presets, exports, responsive/accessibility pass.
7. Full regression, documentation, and limitations review.

## Test strategy
- Same seed/settings produces byte-identical heightfields.
- Invalid dimensions/settings are rejected or safely clamped at API boundaries.
- All heights and water/sediment values remain finite and within declared bounds.
- Erosion conserves accounted terrain-plus-sediment mass within a documented floating-point tolerance.
- Small known heightfields validate downhill flow and drainage behavior.
- Browser smoke covers initial render, parameter changes, reset, resize, and WebGL2-unavailable messaging.

## Risks
- Droplet erosion can be expensive; use bounded grid sizes, particle counts, and deterministic iteration limits.
- Simplified erosion is not a calibrated physical model; communicate assumptions and limitations.
- WebGL2 and mobile GPU behavior vary; maintain a small tested baseline and a graceful failure path.
- Avoid coupling simulation math to rendering so correctness remains testable without a GPU.

## Quality criteria
A user can generate a reproducible landscape, run and pause erosion, compare at least three diagnostic layers, understand key controls, export an image, and reproduce the result from a seed. Automated tests cover the numerical core; unverified device behavior is explicitly disclosed.
