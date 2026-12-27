# PROJECT STATE — Miniature World

- **Branch:** `week-2026-12-27-miniature-world`
- **Current phase:** M5 — Social systems and first settlement.
- **Current milestone:** M5.1 — Define versioned building, shelter, campfire, and construction-project models.
- **Last completed milestone:** M4 — Resources and basic supply.
- **Last completed task:** Completed M3 and M4; validated autonomous decisions, movement, resources, food consumption, common storage, resource competition, economy events, and snapshot migration.
- **Current task:** Build the typed settlement/building domain model and its invariants before implementing construction behavior.
- **Latest verified CI:** Run 52123244517, job 161172750190 — success; 149 tests passed, TypeScript check passed, production build passed.
- **Current verified commit:** `0766d2641730abf007b679719bc584d487aa21a81a13b23bf6adc2ac0bff235d`

## Completed milestones

### M1 — Reliable technical foundation

- SHA-256-aware checkout via actions/checkout@v7.
- npm packageManager pinned to npm@11.21.3 and lockfile-based `npm ci`.
- esbuild install script explicitly approved only for esbuild@0.28.2.
- GitHub Actions verifies tests, TypeScript and production build.
- Seeded Mulberry32 PRNG state normalized to uint32 after every draw.
- Logical world clock and stable global entity-ID sequence.
- Canonical JSON serializer, SHA-256 state hash and exact restore of the deterministic core.
- Initial 12 tests passed and the production build succeeded.

### M2 — World model and inhabitants

- Pure TypeScript models for map, positions, grid cells, terrain, inhabitants, traits, needs, inventory, activities, memories, relationships, schedules, buildings and resource nodes.
- Strict map validation for generator version, seed, dimensions, row-major cells, coordinates, elevation, terrain, walkability, buildability and settlement origin.
- Reproducible 48×48 seeded island/valley map with water, sand, rock, forest, grass and starter meadow.
- Deterministic starter population of 8–12 inhabitants with stable IDs, unique names/positions, seeded traits/needs, inventory and daily schedules.
- Strict inhabitant/population validation, including memory IDs, relationships and cross-inhabitant references.
- Invalid maps rejected before consuming random state or entity IDs.
- Complete versioned world snapshots and safe migration from early core-only saves.
- Long-run PRNG restoration test over 10,000 random draws.

### M3 — Decisions, activities and movement

- Typed action/goal protocol with strict validation and explainable scored decisions.
- Feasible candidate generation for eat, rest, socialize, explore, gathering, deposit and idle fallback actions.
- Weighted scoring by need satisfaction, personality, distance, daylight/rest schedule, duration and effort.
- Stable deterministic hash tie-break; decision evaluation does not consume simulation PRNG.
- Active goals remain fixed until completion; residents do not reselect every tick.
- Deterministic A* grid routing with cardinal movement, terrain and slope costs, and a stable priority queue.
- A* optimality cross-checked against an independent Dijkstra reference over seeded terrain maps.
- Unreachable targets fall back to the next executable action.
- Active action, explanation, target, route, route cost, elapsed time and path index are saved and restored.
- Deterministic world-tick orchestration advances movement, action completion, rest/eat/social/explore effects, relationship updates and bounded memories.
- Multi-day simulation, mid-run snapshot restoration, deterministic replay, path invariants and unreachable-target tests.

### M4 — Resources and basic supply

- Four resources: food, wood, stone and water.
- Seeded resource nodes with position, amount, capacity, regeneration rate and last-regenerated tick.
- Resource placement avoids storage and initial inhabitant positions; same seed yields the same economy without consuming the simulation PRNG.
- Personal inventory and shared storage with a shared six-unit personal carry limit and total storage capacity.
- Gathering actions for all four resource kinds and a deposit action to common storage.
- Food consumption from carried inventory or routed communal-storage access; successful consumption improves hunger.
- Atomic immutable transactions for harvesting, depositing, personal food consumption, shared-store food withdrawal and day-based resource regeneration.
- Atomic population/economy commit verifies the full population, node collection and storage before committing.
- Resource competition tests prove that simultaneous harvesters cannot duplicate the last source unit and simultaneous eaters cannot duplicate the last shared meal.
- Stock-aware candidate generation; gathering stops when shared target stock is reached.
- Structured per-tick economy events for gathering, depositing, consuming and daily low-stock warnings.
- Personal consumption and shared-store consumption create individual resident memories.
- Schema-v4 snapshots include map, inhabitants, active actions/routes, resource nodes and shared storage.
- Supported older save schemas are validated and migrated; incompatible active economy actions from earlier schemas are rejected safely.

## Current implementation state

### Simulation and economy

The logical simulation is deterministic and local-first. The latest verified integrated CI run passed 149 tests in 13 test files. The tests cover world generation, action models, candidate generation, scoring, A*, action execution, world ticks, snapshot restore/migration, resource generation, transactions, resource competition, shared food consumption and economy events.

### Presentation and persistence

- The visible page still uses a CSS placeholder illustration; no full Three.js diorama exists yet.
- There is no building/shelter/campfire construction system yet.
- No IndexedDB autosave or user-facing save/load/import/export UI yet.
- Economy events are returned by each logical tick as structured data; the persistent UI event journal is not yet implemented.
- No complete browser end-to-end, accessibility, performance-profile or physical-device QA has been performed.
- The world does not continue simulating while the browser is fully closed.

## Latest verified CI

- Workflow run: **52123244517**
- Job: **161172750190**
- Commit: `0766d2641730abf007b679719bc584d487aa21a81a13b23bf6adc2ac0bff235d`
- Result: success
- Test files: 13 passed
- Tests: **149 passed, 0 failed**
- TypeScript: `tsc -b` passed
- Production build: Vite 7.3.8 passed

## Remaining milestones

### M5 — Social systems and first settlement

1. Define versioned building, shelter, campfire and construction-project models.
2. Model the existing shared store as part of the settlement.
3. Validate buildable cells, spacing, building occupancy and project references.
4. Formalize resident availability and proximity for social encounters.
5. Add cooperative help actions tied to construction projects.
6. Evaluate and create suitable building sites.
7. Model required materials, delivered materials, builders and construction progress.
8. Complete buildings only when valid material requirements and progress are met.
9. Activate completed buildings and emit structured construction events.
10. Assign residents to shelters while respecting capacity.
11. Derive settlement needs from population, shelter capacity and resource stores.
12. Test at least one autonomous build from need detection through completed building.

### M6 — Three.js diorama

- Terrain, water, vegetation, rocks and building rendering.
- Resident models, movement/idle/work animations, light/time synchronization.
- Camera, object selection, inspector hooks, touch controls and WebGL fallback.
- Renderer remains a read-only projection of simulation snapshots.

### M7 — User interface

- World-time controls, speed controls, status summaries, resident/building inspector.
- Resource summary, explanations and event feed.
- Responsive layout, keyboard access and reduced-motion behavior.

### M8 — Persistence

- IndexedDB, autosave, manual saves, schema migrations and safe JSON import/export.

### M9 — Balance, performance and quality

- Multi-seed and long-running simulation tests, population/resource balance, profiling, browser QA, accessibility and device checks.

### M10 — Release

- Documentation, release acceptance, Pages base path, publish at `/miniature-world/`, dashboard link integration, review and deployment verification.

## Important technical decisions

- Project idea selected from `studio-governance/IDEAS.md`: “Miniature World – eine autonom wachsende Miniaturwelt”.
- Core simulation is deterministic and local-first; no paid or remote LLM API.
- TypeScript + Vite + Three.js; custom fixed-step simulation kernel.
- The simulation is authoritative; future rendering is only a projection of immutable snapshots.
- AgentScript, Flocc and Molen were evaluated as references rather than adopted as core dependencies.
- UI font stack is local/system-based to avoid a network requirement.
- GitHub Actions uses actions/checkout@v7 for SHA-256 object-format support and npm 11.21.3 for deterministic installs.
- Current save schema is v4; future changes require explicit migrations.
- The project remains isolated on its weekly branch; no direct changes to `main`, `studio-governance` or earlier weekly branches.

## Exact resume instructions

1. Read `PROJECT_STATE.md` and `PROJECT_PLAN.md`.
2. Verify branch head and latest workflow run before making changes.
3. Continue with M5.1: define the typed, versioned building and construction domain model.
4. Implement one plan subpoint at a time; add targeted tests and run the complete CI workflow before marking it complete.
5. Preserve deterministic state, strict validation, atomic transitions, explainable decisions and explicit snapshot migrations.
6. Keep these two project documents synchronized with verified implementation and CI evidence.
7. Work only on `week-2026-12-27-miniature-world`.
8. Do not modify `main`, `studio-governance` or prior weekly branches.
