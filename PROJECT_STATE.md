# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** `week-2026-12-27-miniature-world`
- **Baseline:** `main` at `69f0858e5a42bbda575228f753acf97b7e2c14a6e9d995509ba083dbc9552a2b`
- **Previous project:** Spatial Audio Studio formally concluded on `week-2026-12-21-spatial-audio` with manual QA blockers documented; its branch and history are preserved.
- **Current phase:** 3 — Planning and architecture (research complete; master plan committed).
- **Current milestone:** M0 — Research and product contract.
- **Last completed task:** Re-read `IDEAS.md` from `studio-governance`; evaluated AgentScript, Flocc, and Molen; selected a custom deterministic browser simulation kernel with Three.js as a separate renderer.
- **Current task:** Establish the project plan and persistent state on the new weekly branch.
- **Next task:** Inspect the branch baseline and create the isolated TypeScript/Vite project shell under `miniature-world/`; do not modify the root Pages index until the app has a working entry point.

## Completed features
- None yet; this branch currently contains governance documents only.

## In development
- Research and architecture plan.

## Remaining tasks
1. M1 simulation foundation.
2. M2 inhabitant behavior, economy, and social model.
3. M3 Three.js diorama and user interaction.
4. M4 persistence and settlement growth.
5. M5 worker, performance, QA, and documentation.

## Known bugs and limitations
- No application code exists on this branch yet.
- Manual device QA will require a real browser/device later; no visual or performance claims are made now.
- Local browser persistence is device/browser-specific unless the user exports a save.

## Test results
- No project tests exist yet; none have been run.
- Research was performed against public project documentation and repositories; see `PROJECT_PLAN.md`.

## Important technical decisions
- Project is inspired by the `IDEAS.md` entry under `Wunschprojekte` titled “Miniature World – eine autonom wachsende Miniaturwelt”.
- Core simulation is local-first and deterministic; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel; Web Worker after core stabilization; IndexedDB versioned saves.
- Simulation is authoritative; renderer is a projection of immutable snapshots.
- AgentScript, Flocc, and Molen were evaluated as references rather than adopted as the core dependency.

## Current blockers
- None for M0/M1. Native device testing is a later release requirement.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect the current branch head and repository tree.
3. Build only the M1 foundation in `miniature-world/`; do not touch `main` or prior weekly branches.
4. Add deterministic tests before implementing complex behavior.
5. Update this file after each meaningful coherent change; never claim unrun tests.
