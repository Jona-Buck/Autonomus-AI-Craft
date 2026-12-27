# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** week-2026-12-27-miniature-world
- **Current phase:** M1 — Technical foundation, currently blocked by CI checkout.
- **Current milestone:** M1 — Reliable simulation foundation and verified CI.
- **Last completed task:** Expanded PROJECT_PLAN.md into the complete product, architecture, milestone, test, performance, risk, release, and acceptance plan. Commit: fc0c5c29400178f85c8c544c2efc48309bb452c3ac1a27a56ed2cc0927927eb4.
- **Current task:** Resolve the GitHub Actions checkout error where the runner reports mismatched algorithms: client sha1; server sha256.
- **Next task:** Get CI through checkout, dependency installation, all tests, and production build. Then implement world-state restore and deterministic replay hashing before M2.

## Completed features

- Local-first TypeScript/Vite project shell in miniature-world/.
- Seeded Mulberry32 PRNG with explicit restorable state.
- Fixed logical clock with day/tick calculations and validated stepping.
- World seed validation and stable sequential entity IDs.
- Canonical JSON serialization with sorted object keys and rejection of non-finite/unrepresentable values.
- Version-1 world snapshot validation, including seed, PRNG, tick, and identifier bounds.
- Initial responsive visual shell; no external font/network dependency.
- Nine deterministic foundation tests authored.
- Dedicated Node 22 GitHub Actions workflow for test and production build.
- Workflow checkout explicitly targets week-2026-12-27-miniature-world instead of relying on the event SHA.
- Comprehensive PROJECT_PLAN.md written and committed.

## In development

- M1 CI checkout: the explicit weekly-branch ref fixed the earlier invalid-remote-ref error, but the next run fails with a Git object-format mismatch.
- CI run 52094950458, job 161082268053: failed during actions/checkout with "mismatched algorithms: client sha1; server sha256".
- The failure occurs before setup-node, dependency installation, tests, and build.
- Three.js rendering is not implemented; the current stage illustration is a CSS placeholder.
- No inhabitants, behavior system, resource economy, or settlement simulation exists yet.

## Remaining tasks

1. Diagnose and fix the SHA-1/SHA-256 object-format mismatch in GitHub Actions; verify the remote repository format and runner Git configuration rather than guessing.
2. Run npm install from a committed lockfile strategy, npm test, and npm run build in CI.
3. Add validated world-state restoration and deterministic state hashing/replay tests.
4. Implement typed world/map/inhabitant domain models.
5. Implement needs, action selection, navigation, and movement.
6. Implement resources, inventories, relationships, buildings, and settlement growth.
7. Implement the Three.js diorama, camera, selection, and object rendering.
8. Implement inspector, time controls, event log, and responsive UI.
9. Implement IndexedDB saves, versioned migrations, and JSON import/export.
10. Add browser, long-run, accessibility, and performance tests.
11. Publish only after all V1 acceptance gates pass and integrate the project through a reviewed pull request.

## Known bugs and limitations

- GitHub Actions checkout currently fails due to a client SHA-1 / server SHA-256 object-format mismatch.
- Package installation, Vitest execution, and TypeScript production build remain unverified.
- The nine authored tests have not yet been executed successfully in CI.
- Current visual is a static CSS placeholder, not a 3D world.
- No inhabitants or simulation economy exist yet.
- V1 is local-first; the world does not continue simulating while the browser is fully closed.

## Test results

- Nine unit tests are authored for deterministic random replay, PRNG restoration, seed bounds, clock boundaries, invalid time steps, stable IDs, deterministic world replay, schema validation, and canonical JSON validation.
- **Execution status: NOT VERIFIED.** No passing-test count or successful build is claimed.
- CI run 52094950458 failed before tests and build were reached.

## Important technical decisions

- Selected from IDEAS.md on studio-governance: "Miniature World – eine autonom wachsende Miniaturwelt".
- Core simulation is local-first and deterministic; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel; Web Worker after core stabilization; IndexedDB versioned saves.
- Simulation is authoritative; renderer is a projection of immutable snapshots.
- AgentScript, Flocc, and Molen were evaluated as references rather than adopted as the core dependency.
- UI font stack is local/system-based to avoid a network requirement.
- V1 starts with a small valley/island map, 8–12 inhabitants, five needs, four resources, and a compact settlement.
- Project remains isolated on its weekly branch; no direct main changes.

## Current blockers

- GitHub Actions checkout: client sha1; server sha256.
- Tests and production build cannot be evaluated until checkout works.
- Native device testing is a later release requirement.

## Exact resume instructions

1. Read PROJECT_STATE.md and PROJECT_PLAN.md.
2. Inspect branch head, workflow runs, and the exact checkout error.
3. Resolve the object-format mismatch with a verified solution.
4. Confirm real npm test and npm run build results; do not infer them from deployment status.
5. Implement world-state restore and replay hashing before beginning M2.
6. Continue only on week-2026-12-27-miniature-world.
7. Do not touch main, studio-governance, or prior weekly branches.
