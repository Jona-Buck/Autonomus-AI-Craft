# Project Plan — Miniature World

## Vision
Create a persistent, browser-native miniature society that evolves from a small settlement into a living world. The user observes individual inhabitants, follows relationships and daily routines, and can gently influence the environment without scripting every action.

## Origin
Selected from `IDEAS.md` on `studio-governance`: **Wunschprojekte → “Miniature World – eine autonom wachsende Miniaturwelt”**. The inbox entry is preserved verbatim and was not edited.

## Product principles
- Simulation first: meaningful individual decisions and emergent collective outcomes, not decorative random movement.
- Local-first: the core world runs in the browser without paid services, API keys, or a required backend.
- Explainable behavior: each inhabitant exposes needs, current intention, remembered events, relationships, and the reason for its next action.
- Persistent and reproducible: seeded randomness, explicit simulation time, versioned saves, and deterministic tests.
- Observe before control: pause, inspect, adjust a small set of world parameters, and resume.

## Unique experience
A quiet, diorama-like world where the camera can move from a broad settlement overview to an individual inhabitant. People have distinct traits, needs, goals, short memories, and social ties. Their decisions affect resource flows, homes, paths, and the settlement's growth. The simulation should remain understandable at every scale.

## Scope and non-goals
**First complete product:** one handcrafted small island/valley map; a population of autonomous inhabitants; daily time cycle; food/material gathering; shelter and home assignment; social encounters and relationships; settlement growth; inspectable memories and decision explanations; pause/speed controls; save/load; reset and reproducible seed.

**Not in the first release:** cloud accounts, multiplayer, remote LLM calls, monetization, real-world economic claims, or an unlimited procedural planet. A local heuristic planner is preferred over an external AI service. A later optional local model must never be required for the simulation to function.

## Target experience
On opening the app, the user sees a complete living diorama already in motion. They can pause, select an inhabitant, understand what that person needs and remembers, inspect relationships, accelerate time, and return later to the same saved world.

## Research and architecture decisions
1. **Agent-based modeling:** AgentScript demonstrates a browser-oriented model/view/control split and provides both Canvas and Three.js views. Flocc demonstrates browser/server JavaScript simulation, spatial environments, scheduling, events, and seeded randomness. These validate the domain approach, but the project will use a small purpose-built TypeScript simulation kernel so the domain rules, save format, and deterministic stepping remain under direct control.
2. **Rendering:** Three.js is the rendering layer only. Simulation state must not depend on Three.js objects; render meshes are derived from simulation snapshots.
3. **Simulation:** fixed logical ticks, seeded PRNG, stable entity IDs, deterministic update ordering, explicit world clock, and a pure decision-scoring layer. Use a Web Worker for simulation stepping once the core is stable.
4. **Persistence:** versioned JSON snapshots in IndexedDB, with migration boundaries and export/import as a portable backup. No server required.
5. **Application shell:** TypeScript + Vite; semantic HTML controls around a WebGL diorama; responsive layout and reduced-motion support.

## Technology choices
- TypeScript, Vite, Three.js.
- Custom domain model and deterministic simulation kernel.
- Web Worker for background stepping and snapshot messaging.
- IndexedDB for local persistence; JSON export/import.
- Vitest for unit and deterministic replay tests.
- Playwright for browser-level flows after the first stable interface exists.
- No paid APIs, cloud services, or runtime credentials.

## Architecture
```
UI / controls / inspector
        |
World session + persistence adapter
        |
Simulation worker <---- typed commands
        |
Deterministic domain kernel
  - world clock and seeded RNG
  - inhabitants, traits, needs, memories
  - resources, buildings, paths
  - decision scoring and action resolution
        |
immutable render snapshots
        |
Three.js diorama renderer
```
The simulation kernel is authoritative. Rendering and UI are projections. Commands are validated at the boundary. Saves include schema version, seed, tick, world state, and PRNG state.

## Major components
- `world-core`: deterministic world state, tick loop, seeded random generator.
- `inhabitants`: traits, needs, schedules, goals, memories, relationships.
- `economy`: resource nodes, inventories, gathering, consumption, construction.
- `settlement`: homes, structures, paths, growth constraints.
- `decision-system`: explainable scoring of feasible actions; no opaque remote inference.
- `simulation-worker`: run/pause/step/speed/command protocol and snapshot emission.
- `world-renderer`: Three.js terrain, water, vegetation, buildings, inhabitants, camera.
- `world-ui`: time controls, selected-inhabitant inspector, event feed, world settings.
- `persistence`: IndexedDB, schema migrations, import/export.

## Milestones
### M0 — Research and product contract
- [x] Read the persistent user idea inbox on `studio-governance`.
- [x] Compare existing browser ABM approaches and choose a custom deterministic kernel.
- [x] Define product scope, architecture, constraints, and test strategy.

### M1 — Simulation foundation
- [x] Create TypeScript/Vite app shell and reproducible scripts.
- [x] Implement seeded PRNG, world clock, stable IDs, and canonical state serialization.
- [x] Author deterministic replay tests and state validation.
- [ ] Verify CI test and production build; fix any failures.

### M2 — Living inhabitants
- [ ] Add needs, traits, memories, schedules, goals, and explainable decisions.
- [ ] Add resource gathering, consumption, shelter, and social encounters.
- [ ] Verify invariants and long-run stability with seeded simulation tests.

### M3 — Diorama and interaction
- [ ] Build a distinct, polished Three.js miniature-world visual identity.
- [ ] Add camera controls, selection, inhabitant inspector, event feed, and time controls.
- [ ] Keep UI responsive and accessible; support reduced motion and keyboard use.

### M4 — Persistence and settlement growth
- [ ] Add versioned IndexedDB saves and portable import/export.
- [ ] Add construction, home assignment, paths, and gradual settlement growth.
- [ ] Test save/load equivalence and migration/error paths.

### M5 — Performance, QA, and release
- [ ] Move simulation stepping to a Web Worker.
- [ ] Profile population scaling and optimize measured bottlenecks.
- [ ] Run unit, deterministic, browser, accessibility, and responsive checks.
- [ ] Document setup, controls, simulation rules, limitations, and known issues.

## Testing strategy
- Unit tests for needs, action scoring, resource accounting, relationships, and save validation.
- Determinism test: same seed + same commands + same tick count yields identical canonical state hash.
- Invariant tests: resources never become negative; IDs remain unique; inhabitants have valid locations; save/load preserves state.
- Long-run tests across multiple seeds and thousands of logical ticks; assert bounded population/resource behavior.
- Worker protocol tests for pause/resume/step/speed and malformed commands.
- Browser tests for initial render, camera controls, selection, inspector, persistence, keyboard access, and small screens.
- Manual review of visual clarity, motion comfort, and performance on ordinary hardware.

## Quality gates
- No random behavior outside the seeded simulation source.
- No simulation logic hidden in rendering callbacks.
- No network requirement for core functionality.
- No silent save corruption; invalid imports fail safely.
- Every inhabitant action has a human-readable explanation.
- No claim of long-term stability without multi-seed soak tests.

## Risks and mitigations
- **Scope growth:** keep the first map small and make systems composable.
- **Simulation loops / deadlocks:** use action feasibility checks, cooldowns, fallback needs, and invariant tests.
- **Opaque behavior:** expose decision scores and concise reason strings.
- **Performance:** separate simulation from rendering, use instancing, profile before optimizing.
- **Save evolution:** version every save and test migrations.
- **Visual complexity:** prioritize legibility and meaningful animation over raw polygon count.

## Research references
- AgentScript overview and model/view/control + Three.js view: https://agentscript.org/
- AgentScript browser demos: https://agentscript.org/models/
- Flocc browser/server ABM, seeded randomness, environments and event model: https://github.com/scottpdo/flocc
- Molen deterministic simulation/rendering separation (evaluated as a newer alternative): https://github.com/bendyline/molen
- Three.js documentation: https://threejs.org/docs/

## Definition of done
The first release is complete only when a new user can open the browser app, observe and interact with a functioning persistent society, inspect why inhabitants act as they do, save and restore the same world, and complete the documented test suite without a required network service.
