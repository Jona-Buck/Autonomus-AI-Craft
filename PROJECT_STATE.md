# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** `week-2026-12-27-miniature-world`
- **Current phase:** 4 — Initial project setup / 5 — Core implementation.
- **Current milestone:** M1 — Simulation foundation.
- **Last completed task:** Created the TypeScript/Vite application shell, deterministic PRNG, logical world clock, stable entity IDs, canonical JSON serializer, save-state validation, initial responsive visual shell, deterministic tests, and an isolated GitHub Actions workflow. Corrected the workflow checkout to explicitly use the weekly branch.
- **Current task:** Verify the new CI run after commit `c2ee0a9db0eccd70416a7eabd25d65574a296db7bdf7c2e395549188be1b727e`.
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
- CI checkout now explicitly targets `week-2026-12-27-miniature-world` instead of relying on the event SHA.

## In development
- M1 verification: original run `52028562609` failed at checkout; a workflow correction was committed as `c2ee0a9d`.
- New workflow run for the correction was not yet visible in the Actions lookup at the time of this update.
- Three.js rendering is not yet implemented; the current stage illustration is a CSS placeholder.

## Remaining tasks
1. Confirm the new CI run starts and passes npm test + npm run build; fix any failures.
2. Add world-state restore round-trip and explicit fixed-step API if required by tests.
3. M2 inhabitant behavior, needs, traits, memory, resource accounting, and social model.
4. M3 Three.js diorama and user interaction.
5. M4 persistence and settlement growth.
6. M5 worker, performance, QA, and documentation.

## Known bugs and limitations
- Package installation, Vitest, and TypeScript build remain unverified.
- Original run `52028562609` failed before setup-node, install, tests, and build.
- The current visual is a static CSS placeholder, not a 3D world.
- No inhabitants or simulation economy exist yet.

## Test results
- Nine unit tests authored for deterministic random replay, PRNG restoration, seed bounds, clock boundaries, invalid time steps, stable IDs, deterministic world replay, schema validation, and canonical JSON validation.
- **Execution status: NOT YET VERIFIED.** No passing-test count is claimed.
- The CI checkout correction is committed; await the associated workflow run.

## Important technical decisions
- Selected from `IDEAS.md` on `studio-governance`: “Miniature World – eine autonom wachsende Miniaturwelt”.
- Core simulation is local-first and deterministic; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel; Web Worker after core stabilization; IndexedDB versioned saves.
- Simulation is authoritative; renderer is a projection of immutable snapshots.
- AgentScript, Flocc, and Molen were evaluated as references rather than adopted as the core dependency.
- UI font stack is local/system-based to avoid a network requirement.

## Current blockers
- Waiting for the new CI run after commit `c2ee0a9d`.
- Native device testing is a later release requirement.

## Exact resume instructions
1. Read this file and `PROJECT_PLAN.md`.
2. Inspect branch head and workflow runs for `week-2026-12-27-miniature-world`.
3. First resolve CI/test/build failures; do not begin M2 before M1 passes.
4. Do not touch `main`, `studio-governance`, or prior weekly branches.
5. Record exact test totals and build outcome only after reading real logs.
