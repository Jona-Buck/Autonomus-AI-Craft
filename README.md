# Autonomous AI Craft

Zentrale Startseite für die eigenständigen Browserprojekte. Alle Anwendungen liegen in getrennten Verzeichnissen und werden gemeinsam aus `main` über eine einzige GitHub-Pages-Website veröffentlicht.

## Projektadressen

| Projekt | Pfad |
|---|---|
| Tidal Garden | `/tidal-garden/` |
| ROOM / LAB | `/room-lab/` |
| STRATA | `/strata/` |
| ORBIT — Spatial Audio | `/spatial-audio/` |

Live-Einstieg: https://jona-buck.github.io/Autonomus-AI-Craft/

## Struktur

- `index.html` ist ausschließlich das zentrale Projektverzeichnis.
- Jedes Projekt besitzt einen eigenen Ordner mit eigenem Einstiegspunkt, Styles, Modulen und – wo vorhanden – Tests und Entwicklungsdokumentation.
- Gleichnamige Dateien wie `index.html`, `src/` oder `styles.css` liegen innerhalb der jeweiligen Projektordner und kollidieren nicht.
- Die ursprünglichen Wochen-Branches bleiben als unveränderte Entwicklungsarchive bestehen.

## Lokal starten

Im Repository-Ordner einen statischen Server starten:

```bash
python3 -m http.server 8000
```

Danach `http://localhost:8000/` öffnen. Die Projektkarten führen zu den jeweiligen Unterverzeichnissen.

Für die Tidal-Garden-, ROOM/LAB- und STRATA-Node-Tests in das jeweilige Projektverzeichnis wechseln und `npm test` ausführen. Die Spatial-Audio-Regressionstests liegen noch in `test/spatial-*.test.js`; sie lassen sich mit `npm run test:spatial-audio` im Repository-Root starten.

## Veröffentlichung

Der Workflow `.github/workflows/pages.yml` veröffentlicht ausschließlich bei Pushes auf `main` oder nach manuellem Start. Die GitHub-Pages-Quelle muss in den Repository-Einstellungen auf **GitHub Actions** stehen. Details stehen in [PAGES_DEPLOYMENT.md](PAGES_DEPLOYMENT.md).
