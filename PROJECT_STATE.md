# PROJECT STATE — Miniature World

- **Branch:** `week-2026-12-27-miniature-world`
- **Current phase:** M6 — Erste vollständige 3D-Diorama-Welt.
- **Current milestone:** M6.4 — Wasserfläche und Ufer gestalten.
- **Last completed milestone:** M6.3 — Höhen und Geländearten sichtbar unterscheiden.
- **Last completed task:** Projected normalized map elevations into deterministic 3D relief; adjacent cells share averaged grid-corner heights and identical smooth normals, while all five terrain types receive distinct vertex-color palettes. Added edge-continuity, elevation, biome-coverage, platform-clearance and source-map immutability tests.
- **Current task:** Implement a distinct water surface and shoreline projection from the existing map data. Keep shore geometry deterministic and separate from authoritative WorldMap/simulation data; cover water boundaries and map immutability with focused tests.
- **Latest verified CI:** Run 52156051406 (run 396), job 161277879031 — success; 220 tests passed across 26 test files, `tsc -b` passed, Vite 7.3.8 production build passed.
- **Verified code commit:** `6ca8523da215c5413fddee8db4bd08941fdd9426e584d8f5d111fc8ac12dbf71`
- **Plan documentation commit:** `9f36541b18ebaaf8840a41ed84d1821572c826165ead7282cdc64d7790f27d17`.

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

The logical simulation remains deterministic and local-first. The latest verified integrated CI run passed 220 tests in 26 test files. Coverage includes world generation, action models, candidate generation, scoring, obstacle-aware A*, action execution, world ticks, snapshot restore/migration, resource generation and competition, social availability, settlement placement and validation, canonical material bills, autonomous construction, completed-building activation, event determinism, resident shelter assignment, demand-driven housing/resource planning, multi-seed multi-day replay, validated population arrival/departure, competing construction and the Three.js scene/camera configuration.

### Presentation and persistence

- A Three.js WebGL scene now projects validated row-major WorldMap cells into a height-relief terrain. Shared grid-corner heights and normals keep adjacent cells continuous; per-cell vertex colors distinguish grass, forest, water, rock and sand. The Diorama platform sits below the full normalized elevation range. Perspective camera, hemisphere/key/fill lighting, fog, shadows, ResizeObserver and window-resize fallback, capped pixel ratio, GPU disposal and WebGL fallback remain in place. Water surfaces/shoreline, vegetation objects, buildings and residents are still pending.
- CI validates terrain geometry, shared-edge heights/normals, elevation mapping, all biome colors, scene replacement and map immutability, but the actual live WebGL image has not yet been visually checked in a real browser or on a physical mobile device.
- Autonomous first-stage construction is implemented and tested from material shortage through completed shelter. Completed buildings are exposed as operational facilities, and construction lifecycle events are structured and deterministic. Resident shelter assignment remains open.
- No IndexedDB autosave or user-facing save/load/import/export UI yet.
- Economy and settlement lifecycle events are returned by each logical tick as structured data. A persistent UI event journal is not yet implemented.
- No complete browser end-to-end, accessibility, performance-profile or physical-device QA has been performed.
- The world does not continue simulating while the browser is fully closed.

## Latest verified CI

- Workflow run: **52156051406** (run 396)
- Job: **161277879031**
- Verified code commit: `6ca8523da215c5413fddee8db4bd08941fdd9426e584d8f5d111fc8ac12dbf71`
- Result: success
- Test files: 26 passed
- Tests: **220 passed, 0 failed**
- TypeScript: `tsc -b` passed
- Production build: Vite 7.3.8 passed

## Milestone history and remaining work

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

**Completed M5.5 — Cooperative construction help**
- Residents can join reachable projects with a separate, unreserved work station.
- A project has a strict maximum builder count and cannot assign one resident to multiple projects.
- Help actions preserve project references and produce reciprocal help memories for the helper and existing builders.
- Tests cover reachable help, distinct work stations, builder limits and completion with multiple participants.

**Completed M5.6 — Construction site evaluation**
- Candidate sites are ranked deterministically by terrain suitability, slope/roughness, supply path costs, resident proximity, nearby relevant resources and current demand.
- Sites must be buildable, reachable from supply, unoccupied, clear of resource nodes and sufficiently separated from existing buildings.
- One Dijkstra distance field evaluates work stations efficiently without consuming the simulation PRNG.

**Completed M5.7 — Materials, autonomous delivery and construction**
- Central canonical material bills, work requirements and capacities defined for shelter, gathering hall, well and firepit; permanent shared storage is not constructible.
- Planned-building factory creates stable IDs, valid positions and canonical construction state.
- Building validation rejects altered material bills, work requirements or capacities, including imported snapshots.
- Atomic reservation validates builder/project IDs and requires the complete material bill; an incomplete bill changes neither storage nor project.
- Resource shortage candidates drive autonomous gathering and deposit; the construction action is not available before the full bill is in shared storage.
- The world tick reserves the complete bill when a builder starts, links the builder to the project and commits population, economy and buildings atomically.
- Completed build/help actions advance work deterministically. A building becomes completed only when all required work is done and no builders remain.
- End-to-end test proves material shortage → gather wood → deposit → full reservation → construction progress → completed shelter.
- CI run 52136781314 proves 185 tests pass, TypeScript passes and the production build succeeds.

**Completed M5.8 — Building activation and settlement events**
- Operational settlement projection exposes only completed facilities and deterministically lists shelters, gathering halls, wells, firepits and storage.
- Total, assigned and available shelter capacity is derived from completed shelters only.
- Typed one-off events report building start, helper join and building completion, including project metadata and builder attribution.
- Event and operational projections are deterministic for the same world seed and are returned by every logical tick.

**Completed M5.9 — Automatic resident shelter assignment**
- Homeless residents are considered in order of unmet shelter need, with stable IDs as tie-breakers.
- Only completed shelters with free capacity are candidates.
- One weighted Dijkstra distance field per resident identifies accessible shelter access tiles while treating buildings and resource nodes as obstacles.
- The closest reachable shelter is chosen deterministically; existing homes are never overwritten.
- Resident home references and shelter assignment lists are committed together through the world validator.
- Shelter need satisfaction increases by 45 (clamped to 100); a typed shelter-assigned event includes the selected access position and capacity result.
- New shelters may receive residents in the same logical tick in which construction completes.
- CI run 52139222983 proves 194 tests pass, TypeScript passes and production build succeeds.

**Completed M5.10 — Demand-driven settlement planning**
- Pure deterministic demand model covers projected housing capacity and all four resource kinds.
- Housing pressure includes population, existing home references, completed shelter capacity and planned/under-construction shelter commitments.
- Only one shelter is planned at a time; a new project is created only when the projected population capacity is insufficient and a legal ranked site exists.
- Food reserve targets scale with population and average hunger. Wood/stone targets follow the complete bills for planned projects or the next justified shelter; reserved construction materials are excluded from additional collection demand.
- Shared storage, personal inventories and in-flight harvest actions are aggregated as current stock. Water has no artificial target before water consumption is represented in resident needs.
- Resident resource candidates use calculated shortages rather than fixed pauschal thresholds.
- Tick results expose the recalculated settlement demand and typed building-planned event.
- CI run 52145641241 proves 206 tests pass, TypeScript passes and production build succeeds.

**Remaining M5**
- M5.12: multi-seed, construction competition, population arrivals/departures and long-duration settlement validation.

### M6 — Three.js diorama

**Completed M6.1 — Three.js scene, renderer, camera and lighting**
- Independent Three.js scene factory and world projection root, separate from the simulation domain.
- Perspective camera centered on the 48×48 world, hemisphere/key/fill lighting, fog and shadow settings.
- Temporary platform and placeholder ground for the rendering foundation.
- WebGLRenderer configured with antialiasing, sRGB, ACES tone mapping and soft shadows.
- Responsive viewport sizing via ResizeObserver or a correctly bound window-resize fallback; device pixel ratio capped at 2.
- Demand-driven rendering while the scene is static; no idle continuous frame loop.
- Static fallback and visible status when WebGL initialization fails; GPU resources released on disposal.
- Four targeted renderer/scene tests; full CI run 52152957601 passed 213 tests in 25 files, TypeScript and production build.
- Real-browser and physical-device visual QA is still outstanding.

**Completed M6.2 — Terrain projection from WorldMap cells**
- Validated row-major map cells become a deterministic flat indexed Three.js mesh (four vertices/six indices per cell).
- Cell x/y map to scene x/z with ±0.5 cell boundaries; generated UVs, upward normals and geometry bounds.
- Invalid maps rejected; repeated terrain projection replaces and disposes the former surface; source WorldMap remains unchanged.
- Four terrain-focused tests; CI run 52153502599 passed all 217 tests in 26 files, TypeScript and production build.
- Visual relief/biome styling remains M6.3; no manual real-browser/mobile visual QA yet.

**Completed M6.3 — Terrain elevation and biome rendering**
- Normalized cell elevation is mapped to vertical relief with waterline 0.39 and scale 10.
- Each grid corner averages all adjacent cell elevations, preventing cracks at horizontal and vertical cell borders.
- Duplicate vertices use identical smooth normals computed from the shared height grid.
- Vertex-color palettes distinguish grass, forest, water, rock and sand; source map is unchanged.
- Platform top is below the minimum possible projected terrain elevation.
- Seven targeted terrain tests; CI run 52156051406 passed 220 tests in 26 files, TypeScript build and Vite production build.
- Manual browser/mobile visual QA remains outstanding.
**Next: M6.4 — Add a distinct water surface and shoreline projection.**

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
3. Continue with M6.4: implement deterministic water surface and shoreline geometry from the map's water cells; add tests for water coverage, boundary continuity and source-map immutability.
4. Implement one plan subpoint at a time; add targeted tests and run the complete CI workflow before marking it complete.
5. Preserve the deterministic simulation as the single source of truth; rendering must be a read-only projection of snapshots.
6. Keep these two project documents synchronized with verified implementation and CI evidence.
7. Work only on `week-2026-12-27-miniature-world`.
8. Do not modify `main`, `studio-governance` or prior weekly branches.
