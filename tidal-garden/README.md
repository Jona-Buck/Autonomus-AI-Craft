# Tidal Garden

An interactive artificial pond ecosystem. Watch producers, grazers and decomposers interact with water, nutrients and a changing day/night cycle. Select organisms, inspect the system and run repeatable experiments.

## Run locally
No build step or dependencies are required. Serve this directory with any static HTTP server, for example:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Explore
- **Pause / resume** the ecosystem or advance it one step at a time.
- **Speed** changes the simulation rate without changing its rules.
- **New seed** creates a reproducible alternative pond.
- **Select** an organism to inspect its role, age, energy and condition.
- **Telemetry** tracks populations and environmental resources.

## Model note
Tidal Garden is a conceptual educational simulation. Its simplified rules are designed to make feedback loops visible; they are not a scientifically calibrated model or a prediction of real pond ecology.

See [PROJECT_PLAN.md](PROJECT_PLAN.md) for architecture and milestones and [PROJECT_STATE.md](PROJECT_STATE.md) for the precise development handoff.
