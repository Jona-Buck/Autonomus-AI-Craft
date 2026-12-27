# Miniature World

A local-first, deterministic miniature society simulation.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Development
```bash
cd miniature-world
npm install
npm run dev
```

## Verification
```bash
npm test
npm run build
```

The simulation kernel is intentionally separate from rendering. Its random generator state, logical clock, identifiers and canonical save representation are explicit so a world can be replayed and tested.

The current implementation includes the deterministic simulation foundation, autonomous inhabitant behavior, a Three.js terrain and settlement renderer, resident models and time-driven activity animations. The project is still under active development; see `../PROJECT_PLAN.md` and `../PROJECT_STATE.md` for the verified milestone status and remaining work.
