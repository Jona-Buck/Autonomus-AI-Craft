# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** week-2026-12-27-miniature-world
- **Current phase:** M2 — World model and inhabitant data.
- **Current milestone:** M2 — Typed world, map, and inhabitant domain models.
- **Last completed milestone:** M1 — Technical foundation, fully verified.
- **Last completed task:** SHA-256-compatible checkout, pinned npm 11.21.3 installer, committed npm lockfile, reproducible npm ci, 12 passing tests, successful production build, strict canonical JSON validation, SHA-256 state hash, and exact snapshot restore.
- **Current task:** M2.1 — Define typed domain models for World, Map, GridCell, Position, Inhabitant, Building, and Resource.
- **Next task:** Implement map-coordinate, terrain, and passability invariants, then deterministic seeded map generation.

## Completed features

- Local-first TypeScript/Vite project shell in miniature-world/.
- Seeded Mulberry32 PRNG with explicit restorable state.
- Fixed logical clock with day/tick calculations and validated stepping.
- World seed validation and stable sequential entity IDs.
- Canonical JSON serialization with stable sorted keys.
- Canonical JSON rejection of non-finite numbers, undefined/functions/symbols/bigint, circular references, sparse arrays, and non-plain objects.
- SHA-256 hash of canonical state using Web Crypto.
- Version-1 world snapshot validation.
- Exact World.restore() support for clock tick, PRNG state, next entity ID, and cloned inhabitant data.
- Initial responsive visual shell; no external font/network dependency.
- Twelve deterministic foundation tests.
- npm packageManager pinned to npm@11.21.3.
- package-lock.json committed (lockfileVersion 3; 105 package entries).
- esbuild install script explicitly approved only for esbuild@0.28.2.
- GitHub Actions uses actions/checkout@v7, which correctly detects the repository's SHA-256 object format.
- CI installs from the committed lockfile with npm ci.
- Successful CI run 52101450786; verify job 161103092948.
- Verified CI outcome: 12 tests passed, TypeScript check passed, Vite 7.3.8 production build passed.

## In development

- M2.1 typed domain model design and implementation.
- Current CSS stage is still a static placeholder; Three.js rendering is not implemented.
- No inhabitant behavior, resource economy, relationships, or settlement simulation exists yet.

## Remaining tasks

### M2 — World model and inhabitants
1. Define typed domain models for world, map, grid cells, positions, terrain, inhabitants, buildings, and resources.
2. Add strict validation for map dimensions, coordinates, terrain values, passability, and entity references.
3. Build a deterministic seeded starter map.
4. Add inhabitant traits, needs, inventories, memory, relationships, and schedules as typed models.
5. Generate 8–12 stable inhabitants from a seed.
6. Extend snapshot/restore schema to include complete map and inhabitant state.
7. Add invariant, determinism, and restore tests for every new model.

### Later milestones
- M3: Explainable decisions, actions, navigation, and movement.
- M4: Resource sources, gathering, inventories, storage, and consumption.
- M5: Social behavior, relationships, buildings, and settlement growth.
- M6: Three.js diorama, terrain, buildings, inhabitants, camera, and selection.
- M7: Time controls, inspector, event log, and responsive UI.
- M8: IndexedDB persistence, versioned migrations, JSON import/export.
- M9: Multi-seed long-run tests, balance, profiling, worker execution if justified.
- M10: Documentation, accessibility/browser QA, Pages integration, and dashboard route.

## Known bugs and limitations

- The visible world illustration remains CSS only; no real 3D scene yet.
- The world snapshot currently contains an empty inhabitant array because the inhabitant domain model has not yet been implemented.
- The state schema is version 1; future schema expansions require explicit migrations.
- The world is local-first and does not continue simulating while the browser is fully closed.
- No full browser-level or mobile-device QA has been performed.

## Test results

- CI run: 52101450786.
- Job: 161103092948.
- **Test files:** 1 passed.
- **Tests:** 12 passed, 0 failed.
- **TypeScript:** tsc -b passed.
- **Production build:** Vite 7.3.8 passed.
- **Dependency install:** npm 11.21.3 ci from committed package-lock.json passed.
- This is verified evidence for M1 only; it is not evidence that M2+ features are implemented.

## Important technical decisions

- Selected from IDEAS.md on studio-governance: "Miniature World – eine autonom wachsende Miniaturwelt".
- Core simulation is local-first and deterministic; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel; Web Worker after core stabilization; IndexedDB versioned saves.
- Simulation is authoritative; renderer is a projection of immutable snapshots.
- AgentScript, Flocc, and Molen were evaluated as references rather than adopted as the core dependency.
- UI font stack is local/system-based to avoid a network requirement.
- V1 starts with a small valley/island map, 8–12 inhabitants, five needs, four resources, and a compact settlement.
- Project remains isolated on its weekly branch; no direct main changes.
- GitHub Actions uses actions/checkout@v7 for SHA-256 object-format support.
- CI uses Node 22 and npm 11.21.3 for deterministic dependency installation.

## Current blockers

- No blocking M1/CI issue remains.
- M2 domain models are not yet implemented.
- Native device testing remains a release requirement.

## Exact resume instructions

1. Read PROJECT_STATE.md and PROJECT_PLAN.md.
2. Inspect branch head and workflow runs before changing code.
3. Continue with M2.1: typed domain models for world, map, position, inhabitant, building, and resource.
4. Implement tests and validation with each domain model; maintain deterministic state and snapshot compatibility.
5. Keep PROJECT_STATE.md and PROJECT_PLAN.md aligned with proven implementation and test results.
6. Continue only on week-2026-12-27-miniature-world.
7. Do not touch main, studio-governance, or prior weekly branches.
