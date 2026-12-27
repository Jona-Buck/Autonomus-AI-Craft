# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** `week-2026-12-27-miniature-world`
- **Baseline:** `main` at `69f0858e5a42bbda575228f753acf97b7e2c14a6e9d995509ba083dbc9552a2b`
- **Current phase:** 4 — Initial project setup / 5 — Core implementation.
- **Current milestone:** M1 — Simulation foundation.
- **Last completed task:** Created the TypeScript/Vite application shell, deterministic PRNG, logical world clock, stable entity IDs, canonical JSON serializer, save-state validation, initial responsive visual shell, deterministic tests, and an isolated GitHub Actions workflow.
- **Current task:** Monitor GitHub Actions run `52028562609` (job `160869223824`) and correct any compile/test failures it reports.
- **Next task:** Once M1 is green, implement inhabitants as explicit domain entities with traits, needs, inventories, and memory; add invariant tests before social/economic behavior.

## Completed features
- Local-first TypeScript/Vite project shell in `miniature-world/`.
- Seeded Mulberry32 PRNG with explicit restorable state.
- Fixed logical clock with day/tick calculations and validated stepping.
- World seed validation and stable sequential entity IDs.
- Canonical JSON serialization with sorted object keys and rejection of non-finite/unrepresentable values.
- Version-1 world snapshot validation, including seed, PRNG, tick, and identifier bounds.
- Initial responsive visual shell; no external font/network dependency.
- Nine deterministic foundation tests authored.
- Dedicated Node 22 GitHub Actions workflow for test and production build.

## In development
- M1 verification: GitHub Actions run has not appeared in the connector lookup yet; no tests/build are claimed as executed.
- Three.js rendering is not yet implemented; the current stage illustration is a CSS placeholder.

## Remaining tasks
1. Confirm CI trigger and pass npm test + npm run build; fix all failures.
2. Add world-state restore round-trip and explicit fixed-step API if required by tests.
3. M2 inhabitant behavior, needs, traits, memory, resource accounting, and social model.
4. M3 Three.js diorama and user interaction.
5. M4 persistence and settlement growth.
6. M5 worker, performance, QA, and documentation.

## Known bugs and limitations
- No local execution environment was used in this run; package installation, Vitest, and TypeScript build remain unverified.
- CI workflow run `52028562609` is now active; job `verify` (`160869223824`) has started. Checkout was in progress at the last inspection; install, tests, and build are still pending.
- The current visual is a static CSS placeholder, not a 3D world.
- No inhabitants or simulation economy exist yet.

## Test results
- Nine unit tests authored for deterministic random replay, PRNG restoration, seed bounds, clock boundaries, invalid time steps, stable IDs, deterministic world replay, schema validation, and canonical JSON validation.
- **Execution status: IN PROGRESS / NOT YET VERIFIED.** Run `52028562609` is active. No passing-test count is claimed until the job finishes.
- Research references and architectural decisions remain in `PROJECT_PLAN.md`.

## Important technical decisions
- Selected from `IDEAS.md` on `studio-governance`: “Miniature World – eine autonom wachsende Miniaturwelt”.
- Core simulation is local-first and deterministic; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel; Web Worker after core stabilization; IndexedDB versioned saves.
- Simulation is authoritative; renderer is a projection of immutable snapshots.
- AgentScript, Flocc, and Molen were evaluated as references rather than adopted as the core dependency.
- UI font stack is local/system-based to avoid a network requirement.

## Current blockers
- Waiting for run `52028562609` to complete installation, Vitest, and TypeScript/Vite production build.
- Native device testing is a later release requirement.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect branch head and workflow runs for `week-2026-12-27-miniature-world`.
3. First resolve CI/test/build failures; do not begin M2 before M1 passes.
4. Do not touch `main`, `studio-governance`, or prior weekly branches.
5. Record exact test totals and build outcome only after reading real logs.
