# Tidal Garden — Project Plan

## 1. Vision
Build a small, beautiful artificial pond that behaves like a system rather than a static illustration. Visitors should be able to watch ecological relationships emerge, intervene gently, inspect individual organisms and repeat experiments from a seed.

## 2. Product objective and unique value
A living scientific diorama combining an approachable visual experience with transparent, inspectable rules. The central interaction is not “win”; it is observe → hypothesize → intervene → compare.

## 3. Target experience
A calm, tactile desktop-first laboratory that remains usable on mobile. Within seconds, a visitor can see life moving, understand the food/resource relationships and inspect why a population changes.

## 4. Architecture
- Static application; no server or account required.
- `index.html`: semantic application structure.
- `styles.css`: visual system, responsive layout and motion preferences.
- `src/simulation.js`: deterministic world model and ecological rules.
- `src/main.js`: rendering, controls, interaction and telemetry.
- `PROJECT_STATE.md`: authoritative execution continuity.
- `PROJECT_PLAN.md`: this evolving plan.

## 5. Technology choices
- Modern vanilla JavaScript modules: no framework overhead.
- Canvas 2D: efficient, expressive organism rendering.
- DOM controls: native semantics and keyboard support.
- Seeded PRNG: repeatable runs and reproducible debugging.
- No paid APIs, external assets or runtime dependencies.

## 6. Core systems
1. Habitat: nutrient and water fields, temperature/light cycle.
2. Producers: convert environmental resources into biomass.
3. Grazers: consume producers and reproduce when sufficiently nourished.
4. Decomposers: recycle detritus into nutrients.
5. Environmental pressure: crowding, scarcity and natural lifespan.
6. Observation: inspect an organism and track population/resource trends.
7. Experiment controls: pause, step, speed, reseed and reset.

## 7. Milestones
### M0 — Discovery and setup
- Inspect repository and preserve history.
- Define concept, architecture and quality bar.
- Create weekly branch and project documentation.

### M1 — Complete simulation slice
- Implement deterministic ecological engine.
- Build responsive visual habitat and controls.
- Add inspection and telemetry.

### M2 — Validation and balancing
- Test deterministic behavior and invariants.
- Review long-run behavior and tune unstable dynamics.
- Verify interaction, responsive layout and reduced motion.

### M3 — Finish
- Improve explanatory copy and documentation.
- Run final quality review.
- Record limitations and evidence-based completion status.

## 8. Testing strategy
- Unit tests for seeded reproducibility, lifecycle and resource bounds.
- Long-run simulations across multiple seeds to detect runaway populations or invalid values.
- Browser smoke tests for controls, selection and responsive layout.
- Manual visual review for readability, contrast and motion.
- No test is reported as passed unless actually executed.

## 9. Quality criteria
- Stable, understandable simulation rules.
- Meaningful interactions with visible feedback.
- Reproducible experiments from a seed.
- No broken controls or uncaught runtime errors.
- Clear responsive hierarchy and keyboard-accessible controls.
- Honest explanation of model limitations.

## 10. Risks and mitigations
- **Population collapse/explosion:** conservative growth, finite resources and multi-seed tests.
- **Visual clutter:** limit particle density and use distinct visual roles.
- **False scientific authority:** label the model as conceptual, explain simplifications.
- **Performance:** cap entity count and use a fixed simulation step.
- **Accessibility:** keep critical information in DOM, not canvas alone.

## 11. Change log
- 2026-12-03: Initial plan established; vanilla static architecture selected.
