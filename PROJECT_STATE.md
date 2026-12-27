# PROJECT STATE — Weekly Project 2026-12-27

- **Project:** Miniature World
- **Branch:** week-2026-12-27-miniature-world
- **Current phase:** M3 — Decisions, activities, and movement.
- **Current milestone:** M3.1 — Define action/goal data model and deterministic action protocol.
- **Last completed milestone:** M2 — World model, map generation, inhabitants, and full world snapshots.
- **Last completed task:** Created and verified the deterministic 48×48 map, 8–12 starter inhabitants, strict map/population validation, version-2 world snapshots, v1 core-save migration, and exact world/PRNG/ID restoration.
- **Current task:** Design a typed, explainable action model and the tick-by-tick decision protocol before implementing movement.
- **Latest verified CI:** Run 52102513772, job 161106523080 — success; 52 tests passed, TypeScript check passed, production build passed.

## Completed milestones

### M1 — Reliable technical foundation

- SHA-256-aware checkout via actions/checkout@v7.
- npm packageManager pinned to npm@11.21.3.
- package-lock.json committed (lockfile version 3; 105 package entries).
- esbuild install script explicitly approved only for esbuild@0.28.2.
- GitHub Actions uses npm ci from the committed lockfile.
- Canonical JSON serializer, SHA-256 state hash, and exact world-core restore.
- 12 initial tests passed and production build succeeded.

### M2 — World model and inhabitants

- Pure TypeScript domain models for world positions, grid cells, map, terrain, inhabitants, traits, needs, inventory, activities, memories, relationships, schedules, buildings, and resource nodes.
- Strict map validation for generator version, seed, dimensions, row-major cell count/coordinates, elevation, terrain, walkability, buildability, and settlement origin.
- Reproducible 48×48 seeded island/valley map generator with water, sand, rock, forest, grass, and a flattened starter meadow.
- Deterministic 8–12 person starter population with stable IDs, unique names/positions, distinct seeded traits/needs, inventories, and daily schedules.
- Strict inhabitant validation for traits, needs, inventory, position, activity, memories, relationships, schedule, and cross-inhabitant references.
- Invalid maps are rejected before consuming random state or entity IDs.
- Complete version-2 world snapshot includes seed, logical time, PRNG state, next entity ID, map, and inhabitants.
- Exact restore of map, population, world clock, random generator, and ID sequence.
- Safe migration from old version-1 core-only snapshots; v1 snapshots containing non-validatable inhabitants are rejected.
- Mulberry32 stored state is normalized to uint32 after each draw; a 10,000-draw restoration test covers long runs.

## In development

- M3 action/goal model, decision scoring, pathfinding, and logical movement.
- Three.js rendering is not implemented; current stage is still a CSS placeholder.
- No resource economy, buildings in active simulation, or IndexedDB persistence yet.

## Remaining tasks

### M3 — Decisions, activities, and movement
1. Define typed action/goal state and validated decision protocol.
2. Build feasible action candidates from inhabitant/world state.
3. Score by needs, traits, distance, time of day, and feasibility.
4. Add stable deterministic tie-breaking and target persistence.
5. Implement deterministic A* pathfinding on walkable cells.
6. Implement saved path progress and movement ticks.
7. Implement rest, social encounter, explore, and idle fallback actions.
8. Add readable action/decision explanations.
9. Test multi-day runs, unreachable goals, no-action situations, and deadlocks.

### M4 — Resources and basic economy
- Resource nodes for food, wood, stone, and water.
- Gathering, transport, storage, consumption, capacity limits, regeneration, and atomic resource transactions.
- Multi-agent contention and scarcity tests.

### M5 — Social systems and settlement
- Persistent social interactions and relationships.
- Help actions, shelter assignment, building sites, construction projects, and initial settlement planning.

### M6 — Three.js diorama
- Terrain, water, vegetation, rocks, buildings, inhabitants, lighting, camera, animation, selection, and responsive camera controls.

### M7 — User interface
- Time controls, world status, inhabitant/building inspector, decision reasons, resource summary, event feed, responsive layout, keyboard access, and reduced motion.

### M8 — Persistence
- IndexedDB, autosave, manual save, versioned migrations, and safe JSON import/export.

### M9 — Balance, performance, and quality
- Multi-seed long-running tests, population scaling, resource balance, profiling, worker execution if justified, browser QA, accessibility, and device checks.

### M10 — Release
- Documentation, release acceptance, Pages base path, publish Miniature World at /miniature-world/, change dashboard link from source URL to app URL, integration PR, merge review, deployment verification.

## Known bugs and limitations

- The visible world illustration remains CSS only; no Three.js scene or 3D interaction.
- Inhabitants currently have initial states but do not yet act or move autonomously.
- Resources, resource nodes in active world state, buildings, and settlement simulation are not implemented.
- Current snapshot version is 2. Schema changes in later milestones require explicit migrations.
- The world is local-first and does not continue simulating while the browser is fully closed.
- IndexedDB persistence is not implemented; snapshots currently exist as serializable in-memory data structures.
- No full browser-level, accessibility, or physical-device QA has been performed.

## Test results

Latest verified GitHub Actions run:
- Run ID: 52102513772.
- Job ID: 161106523080.
- Result: success.
- Test files: 4 passed.
- Tests: 52 passed, 0 failed.
- Node: 22.24.0.
- npm: 11.21.3 for lockfile installation.
- TypeScript: tsc -b passed.
- Production build: Vite 7.3.8 passed.

The 52 tests cover core determinism and restoration, map models and validation, seeded terrain generation, inhabitant generation/validation, complete world snapshots, v1-to-v2 migration, and exact PRNG continuation.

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
- Snapshot schema v2 stores complete starter map and inhabitant data; v1 core-only saves migrate safely.

## Current blockers

- No blocking M1 or M2 issue remains.
- M3 behavior, pathfinding, and movement are not yet implemented.
- Three.js and persistence remain future milestones.
- Native device testing remains a release requirement.

## Exact resume instructions

1. Read PROJECT_STATE.md and PROJECT_PLAN.md.
2. Inspect branch head and workflow runs before changing code.
3. Continue with M3.1: define typed action/goal state and the deterministic action protocol.
4. Implement one independently testable subpoint at a time; add tests before marking it complete.
5. Preserve deterministic state, explainable decisions, and the snapshot schema.
6. Keep PROJECT_STATE.md and PROJECT_PLAN.md aligned with proven implementation and test results.
7. Continue only on week-2026-12-27-miniature-world.
8. Do not touch main, studio-governance, or prior weekly branches.
