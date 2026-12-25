# GitHub Pages deployment

## Source branch and workflow

The only publishing source is the repository's `main` branch. The workflow at `.github/workflows/pages.yml` runs on pushes to `main` and on manual dispatch. The historic weekly branches do not trigger deployment.

The workflow uploads the repository's static files as one Pages artifact and deploys that artifact. Relative links in the root portal keep all project URLs below the repository's Pages base path.

## One-time repository setting

In GitHub, open:

**Settings → Pages → Build and deployment → Source → GitHub Actions**

This setting is required for the Actions-based deployment workflow. The workflow cannot switch a repository from branch-based publishing to Actions by using the normal `GITHUB_TOKEN`.

## Live routes

- `https://jona-buck.github.io/Autonomus-AI-Craft/`
- `https://jona-buck.github.io/Autonomus-AI-Craft/tidal-garden/`
- `https://jona-buck.github.io/Autonomus-AI-Craft/room-lab/`
- `https://jona-buck.github.io/Autonomus-AI-Craft/strata/`
- `https://jona-buck.github.io/Autonomus-AI-Craft/spatial-audio/`

A successful workflow run is needed before treating these addresses as live.
