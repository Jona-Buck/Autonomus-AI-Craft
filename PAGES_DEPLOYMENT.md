# GitHub Pages deployment

## Publishing architecture

The only publishing source is the repository's `main` branch. The workflow at `.github/workflows/pages.yml` runs on pushes to `main` and on manual dispatch. The historic weekly branches are preserved as archives and do not trigger this workflow.

Before deployment, the workflow installs the Miniature World dependencies, builds its Vite application and copies the production output into `miniature-world/`. It then runs `scripts/verify-pages.py`, which checks the central portal, all five application entry points and their local HTML/CSS/JavaScript references. The workflow uploads the complete repository as one Pages artifact.

## Required repository settings

1. Open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
2. Open **Settings → Environments → github-pages → Deployment branches and tags**. Make sure `main` is allowed. If the environment currently allows only one of the historic `week-*` branches, add `main` or change the rule to **All branches**.

The repository previously had the generated branch-based Pages deployment succeed from `week-2026-12-14-strata`. The new deployment job on `main` was rejected before a runner started (no steps or runner were created). That pattern strongly suggests the existing `github-pages` environment still restricts deployment to the former weekly source branch. The environment settings themselves are not readable through the connected GitHub file interface, so check the rule in the GitHub settings UI.

The standard workflow token cannot change the Pages source or edit environment protection rules. After the two settings above are corrected, open **Actions → Publish project portal and applications** and run the workflow manually once if a push has not already started a new deployment.

## Target URLs after a successful deployment

- https://jona-buck.github.io/Autonomus-AI-Craft/
- https://jona-buck.github.io/Autonomus-AI-Craft/miniature-world/
- https://jona-buck.github.io/Autonomus-AI-Craft/tidal-garden/
- https://jona-buck.github.io/Autonomus-AI-Craft/room-lab/
- https://jona-buck.github.io/Autonomus-AI-Craft/strata/
- https://jona-buck.github.io/Autonomus-AI-Craft/spatial-audio/

A successful Pages workflow run and the published site should be checked before treating these addresses as live.
