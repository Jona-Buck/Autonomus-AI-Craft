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

The current milestone is the deterministic simulation foundation. Inhabitant behavior, the 3D renderer, worker execution and persistence are not implemented yet.
