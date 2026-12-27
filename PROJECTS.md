# Project registry

Alle vier Anwendungen sind eigenständige statische Projekte, die gemeinsam aus `main` veröffentlicht werden.

| Projekt | Ordner | Öffentliche Route | Übernommener Stand |
|---|---|---|---|
| Tidal Garden | `tidal-garden/` | `/tidal-garden/` | `week-2026-12-01-tidal-garden` · `8f570454a3b3` |
| ROOM / LAB | `room-lab/` | `/room-lab/` | `week-2026-12-07-lab` · `5cc4cf77dd51` |
| STRATA | `strata/` | `/strata/` | `week-2026-12-14-strata` · `9d187481e9d5` |
| ORBIT — Spatial Audio | `spatial-audio/` | `/spatial-audio/` | `week-2026-12-21-spatial-audio` · `a822e1f7a7ed` |

## Isolation rules

- Every project owns its own HTML entry point, styles, modules, dependencies and tests.
- No project writes to another project's directory.
- The repository-root `index.html` is the project portal, not an application entry point.
- `strata/index.html` mirrors the original STRATA entry point; `strata/strata.html` remains available for compatibility.
- The original weekly branches are not deleted, rebased or modified by this consolidation.

## Model / QA limitations

Tidal Garden has not demonstrated long-term ecosystem stability; this remains documented in its project state. ROOM / LAB is a finite-order shoebox image-source instrument, not a calibrated room-acoustics solver. STRATA is an educational terrain model, not a calibrated geomorphology forecast. Spatial Audio's manual headphone, browser and assistive-technology checks are still subject to the limitations described in its QA documentation.


## In Entwicklung

| Projekt | Entwicklungsordner | Branch | Öffentliche Route |
|---|---|---|---|
| Miniature World | `miniature-world/` | `week-2026-12-27-miniature-world` | Noch nicht veröffentlicht; wird nach Fertigstellung in das zentrale Pages-Deployment übernommen. |
