# PROJECT STATE — Miniature World

- **Branch:** `week-2026-12-27-miniature-world`
- **Current phase:** M5 — Social systems and first settlement.
- **Current milestone:** M5.7 — Material requirements, delivery and atomic construction progress.
- **Last completed milestone:** M5.6 — Terrain-, supply-, community- and demand-aware construction site evaluation.
- **Last completed task:** Added deterministic site scoring for buildable cells using local elevation roughness, reachable supply paths to storage, nearby relevant resource nodes, resident proximity and current demand. A single Dijkstra distance field evaluates all work stations efficiently.
- **Current task:** Define material bills per building type, reserve available materials atomically, deliver shortages through autonomous gathering/deposit actions, and ensure work cannot advance before the full bill is secured.
- **Latest verified CI:** Run 52134856098, job 161209916176 — success; 171 tests passed, TypeScript check passed, Vite 7.3.8 production build passed.
- **Current verified commit:** `0a75d6b447093189f765501415c549e28f02c81799257a7562a23368892a8274`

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

- Workflow run: **52127633184**
- Job: **161186772994**
- Commit: `7ab6d11896f2a952a39f49a1f02acf890cb07977bf66620594b69fc5adab7294`
- Result: success
- Test files: 14 passed
- Tests: **155 passed, 0 failed**
- TypeScript: `tsc -b` passed
- Production build: Vite 7.3.8 passed

## Remaining milestones

### M5 — Social systems and first settlement

**Completed M5.1 — Versioned building model**
- Typed shelter, storage, gathering hall, well and firepit records.
- Building schema v1, construction status, work counters, materials, capacity, assignments and builders.
- Strict building and settlement validation with targeted tests.

**Completed M5.2 — Storage as settlement building**
- Shared storage is represented by one completed storage building and remains synchronized with the economy state.
- World snapshots use schema v5 and include settlement buildings.
- Schema-v4 snapshots migrate safely by creating the matching storage building; older supported migrations also produce v5.
- Building lists are defensively copied and included in atomic world validation.

**Completed M5.3 — Building placement and occupancy**
- Buildable-cell checks, unique positions, minimum Chebyshev spacing and resource-node overlap prevention.
- Active construction sites reject unrelated inhabitants; assigned builders may occupy their own active project site.
- Exact storage reference, shelter capacity and resident/home consistency.
- Builder IDs and active construction action references must agree with the same project and site.
- Failed placement and combined population/economy/building updates are atomic and leave the prior snapshot unchanged.

**Completed M5.4 — Resident availability and social reachability**
- Social targets must be idle, between actions, or already reciprocating the exact interaction.
- Scheduled rest windows and very low energy make residents unavailable.
- Candidate selection requires proximity, walkability and a successful A* path.
- Encounter completion rechecks availability, including same-tick action completion, avoiding action-order bias.
- Tests cover busy/resting residents, reciprocal commitments, rest windows across midnight, unreachable terrain barriers and encounter-time rejection.

**Remaining M5**
- Resident availability/proximity, cooperative help actions, site scoring, material delivery, construction progress/completion, shelter assignments, settlement needs, and a complete autonomous build test.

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
- Current save schema is v5; building records use independent schema v1; future changes require explicit migrations.
- The project remains isolated on its weekly branch; no direct changes to `main`, `studio-governance` or earlier weekly branches.

## Exact resume instructions

1. Read `PROJECT_STATE.md` and `PROJECT_PLAN.md`.
2. Verify branch head and latest workflow run before making changes.
3. Continue with M5.7: define building material bills, reserve materials atomically, and connect shortages to autonomous gathering and delivery.
4. Implement one plan subpoint at a time; add targeted tests and run the complete CI workflow before marking it complete.
5. Preserve deterministic state, strict validation, atomic transitions, explainable decisions and explicit snapshot migrations.
6. Keep these two project documents synchronized with verified implementation and CI evidence.
7. Work only on `week-2026-12-27-miniature-world`.
8. Do not modify `main`, `studio-governance` or prior weekly branches.
