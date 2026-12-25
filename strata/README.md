# STRATA — Interactive Geomorphology Studio

STRATA is a local-first terrain experiment. Generate deterministic landscapes, inspect elevation, slope and drainage, and run a simplified hydraulic erosion model.

## Open the project

- GitHub Pages: https://jona-buck.github.io/Autonomus-AI-Craft/strata/
- The original `strata.html` entry remains available as a compatibility route.

## Run locally

From this directory, start a static server:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`. Node.js 20+ is used by the unit-test suite. Run `npm test` from this directory. The optional browser tests use Playwright.

## Model limitations

The heightfield and droplet erosion routines are deterministic educational approximations, not calibrated geomorphology forecasts. Flat areas and local depressions can remain sinks in the D8 drainage model. The project plan and manual QA checklist are in `docs/STRATA_PLAN.md` and `docs/ACCESSIBILITY_MANUAL_TEST.md`.
