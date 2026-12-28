# Miniature World — vollständiger Entwicklungs- und Umsetzungsplan

> **Dokumenttyp:** Verbindlicher Produkt-, Architektur-, Umsetzungs- und Qualitätsplan  
> **Projektbranch:** week-2026-12-27-miniature-world  
> **Status:** M1 bis M4, M5.1 bis M5.10, M5.12 sowie M6.1 bis M6.7 abgeschlossen und durch CI verifiziert; M6.8 ist der nächste Arbeitsschritt  
> **Grundsatz:** Erst ein kleines, funktionierendes und verständliches Gesamtsystem bauen, dann systematisch erweitern. Keine Funktion gilt als fertig, nur weil ihr Code geschrieben wurde.

---

## 0. Kurzbeschreibung und Zielbild

Miniature World wird eine eigenständige, browserbasierte 3D-Miniaturwelt, in der eine kleine Gemeinschaft autonom lebt und sich entwickelt. Der Nutzer schaut nicht nur auf eine Animation: Jeder Bewohner hat eigene Eigenschaften, Bedürfnisse, Ziele, Erinnerungen und Beziehungen. Bewohner suchen Nahrung, ruhen sich aus, sammeln Materialien, begegnen einander und wirken gemeinsam auf die Entwicklung ihrer Siedlung ein.

Die Welt soll sich ruhig, glaubwürdig und lebendig anfühlen. Man soll sie wie ein hochwertiges digitales Diorama betrachten können: erst die ganze Landschaft, dann die Wege und Häuser, schließlich einzelne Bewohner und ihre kleinen Geschichten.

### 0.1 Das fertige Nutzererlebnis

Beim Öffnen der Anwendung:

1. Die zuletzt gespeicherte Welt wird geladen. Beim ersten Start wird eine neue Welt aus einem Seed erzeugt.
2. Eine vollständig gerenderte 3D-Landschaft erscheint: ein kleines Tal bzw. eine Insel mit Hügeln, Wasser, Vegetation, Wegen und einer ersten Siedlung.
3. Bewohner bewegen sich mit nachvollziehbaren Zielen durch die Landschaft.
4. Eine kompakte Anzeige zeigt Weltzeit, Bevölkerungszahl und wesentliche Zustände.
5. Der Nutzer kann die Zeit anhalten, einzelne Schritte ausführen und die Simulation beschleunigen.
6. Durch Anklicken eines Bewohners öffnet sich ein Profil mit Bedürfnissen, Eigenschaften, aktuellem Ziel, Beziehungen und den Gründen für seine letzte Entscheidung.
7. Ein Ereignisprotokoll macht wichtige Entwicklungen sichtbar: Begegnungen, gefundene Ressourcen, neue Gebäude, Engpässe und Veränderungen in der Gemeinschaft.
8. Die Welt wird lokal gespeichert und kann später wieder geöffnet, exportiert und importiert werden.

### 0.2 Was das Produkt besonders machen soll

- **Autonomie:** Bewohner handeln selbstständig. Der Nutzer muss nicht jede Tätigkeit anweisen.
- **Lesbarkeit:** Man kann verstehen, warum etwas passiert. Verhalten darf nicht wie zufälliges Herumlaufen wirken.
- **Individualität:** Bewohner unterscheiden sich in Eigenschaften, Bedürfnissen, Vorlieben und Beziehungen.
- **Emergenz:** Aus einfachen Regeln entstehen gemeinsame Ergebnisse, die nicht als feste Animation vorgegeben sind.
- **Beständigkeit:** Die Welt hat einen stabilen Zustand, kann gespeichert und später fortgesetzt werden.
- **Ästhetik:** Die Darstellung soll wie ein sorgfältig gestaltetes Miniatur-Diorama wirken, nicht wie ein Debug-Dashboard.
- **Lokale Unabhängigkeit:** Das Kernspiel funktioniert ohne Account, Server, kostenpflichtige API oder Internetverbindung.

---

## 1. Produktumfang

### 1.1 Umfang der ersten vollständigen Version (V1)

V1 soll einen abgeschlossenen, spielbaren Beobachtungs- und Simulationskreislauf enthalten:

- Eine begrenzte, handgestaltete Tal- oder Insellandschaft.
- Eine kleine Startgemeinschaft mit ungefähr 8–12 Bewohnern.
- Individuelle Eigenschaften und mindestens fünf dynamische Bedürfnisse.
- Tagesablauf und eine fortlaufende logische Weltzeit.
- Autonome Entscheidungen und sichtbare Tätigkeiten.
- Bewegung über begehbare Flächen und Wege.
- Nahrung, Holz, Stein und Wasser als Ressourcen.
- Sammeln, Lagern, Verteilen und Verbrauchen dieser Ressourcen.
- Einfache Unterkünfte und gemeinschaftliche Gebäude.
- Soziale Begegnungen und veränderliche Beziehungen.
- Ein nachvollziehbares Ereignisprotokoll.
- 3D-Kamera, Auswahl einzelner Bewohner und Detailinspektor.
- Pause, Einzelschritt und mehrere Geschwindigkeiten.
- Lokales Speichern, automatisches Speichern und manuelles Exportieren.
- Eine robuste Bedienoberfläche für Desktop und Smartphone.
- Tests für Simulation, Speicherzustand, Benutzerabläufe und lange Laufzeiten.

### 1.2 Bewusst nicht Bestandteil von V1

Diese Dinge werden nicht begonnen, bevor der Kern stabil ist:

- Multiplayer oder gemeinsame Online-Welten.
- Benutzerkonten, Cloud-Synchronisierung oder eigener Server.
- Eine verpflichtende Verbindung zu ChatGPT oder einer anderen KI-API.
- Eine unbegrenzt große, vollständig prozedurale Welt.
- Komplexe Politik, Kriege, militärische Systeme oder detaillierte Kämpfe.
- Vollständige Landwirtschaft, Handelssysteme und industrielle Produktionsketten.
- Ein umfangreicher Charakter-Editor.
- Komplexe Quest- oder Story-Kampagnen.
- Ein Modding-System.
- Ein umfangreiches Audio- oder Musiksystem.

Diese Punkte können später eigenständige Erweiterungen werden. Sie dürfen die Fertigstellung von V1 nicht blockieren.

### 1.3 Konkrete Startwerte als Arbeitsannahmen

Die folgenden Zahlen sind Startwerte für den ersten Prototyp, keine unveränderlichen Naturgesetze. Sie werden anhand von Tests und Beobachtungen angepasst.

| Bereich | Startziel |
|---|---|
| Welt | Kleine Tal-/Inselkarte, zunächst etwa 48 × 48 logische Felder |
| Startbevölkerung | 8–12 Bewohner |
| Simulationszeit | 240 logische Ticks pro Welt-Tag |
| Ressourcen | Nahrung, Holz, Stein, Wasser |
| Bedürfnisse | Hunger, Energie, Gemeinschaft, Schutz, Zugehörigkeit |
| Eigenschaften | Neugier, Geselligkeit, Fleiß, Vorsicht, Selbstständigkeit |
| Gebäude | Unterkunft, Lager, Sammelplatz, Brunnen, Feuerstelle |
| Testpopulationen | 1, 12, 30, 60 und 100 Bewohner |
| Renderziel | Zielwert: flüssige 60 FPS auf geeigneten Desktopgeräten; mindestens 30 FPS als mobiles Entwicklungsziel |
| Speichern | IndexedDB, versioniertes JSON-Format, Import/Export |

---

## 2. Die Welt selbst

### 2.1 Landschaft und Aufbau

Die erste Welt ist bewusst klein und begrenzt. Sie soll vollständig ausgestaltet und interessant sein, statt eine riesige leere Fläche zu zeigen.

Geplante Landschaftselemente:

- Küsten- oder Wassergrenze, damit die Welt räumlich abgeschlossen wirkt.
- Unterschiedlich hohe Wiesen- und Erdflächen.
- Kleine Hügel und natürliche Höhenübergänge.
- Wald- und Baumgruppen.
- Einzelne Felsen und Steinflächen.
- Wasserstelle, Bach oder kleiner Teich.
- Freie Flächen für Gebäude.
- Wege und Trampelpfade, die sich mit der Nutzung entwickeln können.
- Ein zentraler Bereich, an dem die Gemeinschaft entsteht.

**Technisches Prinzip:** Die logische Karte ist unabhängig von der 3D-Geometrie. Ein Feld kennt seine Höhe, seinen Typ, seine Begehbarkeit, seine Ressourcen und seine möglichen Bauflächen. Three.js stellt diese Daten lediglich dar.

### 2.2 Weltgenerierung

Die Welt wird über einen Seed reproduzierbar erzeugt.

Ablauf:

1. Seed erzeugen oder vom Nutzer eingeben lassen.
2. Grundform der Karte laden bzw. aus einer kontrollierten Vorlage ableiten.
3. Höhen, Geländearten und Wasserflächen festlegen.
4. Ressourcenpunkte platzieren.
5. Wege und begehbare Bereiche berechnen.
6. Siedlungsstartpunkt bestimmen.
7. Bewohner und deren Ausgangszustände erzeugen.
8. Initialen Weltzustand validieren.

Gleicher Seed und gleiche Erzeugungsversion müssen denselben Anfangszustand ergeben. Weltgenerierung erhält deshalb eine eigene Versionsnummer. Eine spätere Änderung des Generators darf gespeicherte Welten nicht unbemerkt verändern.

### 2.3 Umwelt und Tagesrhythmus

Für V1:

- Tageszeit wird aus dem bestehenden Weltzeit-System berechnet.
- Licht und Himmelsfarbe verändern sich zwischen Morgen, Tag, Abend und Nacht.
- Bewohner haben unterschiedliche Aktivitäts- und Ruhephasen.
- Ressourcen können sich in festgelegten Grenzen regenerieren.
- Wettereffekte werden zunächst als einfache Zustandsvariablen modelliert, nicht als aufwendige Physiksimulation.

Spätere Erweiterungen:

- Jahreszeiten.
- Längere Wetterperioden.
- Pflanzenwachstum mit mehreren Entwicklungsstufen.
- Auswirkungen von Wetter auf Ressourcen, Stimmung und Aktivitätsmöglichkeiten.

### 2.4 Begehbarkeit und Navigation

- Die Karte erhält ein logisches Navigationsraster bzw. einen Graphen.
- Wasser, steile Hänge und Gebäude können Wege blockieren oder verteuern.
- Bewohner erhalten keine direkten Teleport-Bewegungen.
- Wege werden mit A* oder einem vergleichbaren geeigneten Suchverfahren berechnet.
- Häufig benutzte Pfade können zwischengespeichert werden.
- Wenn ein Ziel nicht mehr erreichbar ist, wird der Weg verworfen und eine neue Entscheidung getroffen.
- Die Darstellung der Bewegung folgt dem logischen Pfad und bleibt unabhängig von der Simulationsberechnung.

**Abnahmekriterium:** Kein Bewohner darf dauerhaft in einem unerreichbaren Ziel festhängen oder außerhalb begehbarer Flächen laufen.

---

## 3. Bewohner und ihre Eigenständigkeit

### 3.1 Datenmodell eines Bewohners

Jeder Bewohner erhält mindestens:

- Stabile ID.
- Namen.
- Position und Bewegungszustand.
- Individuelle Eigenschaften.
- Aktuelle Bedürfnisse.
- Inventar.
- Aktuelles Ziel und aktuelle Tätigkeit.
- Tagespräferenzen bzw. einen einfachen Tagesrhythmus.
- Beziehungen zu anderen Bewohnern.
- Eine begrenzte Ereigniserinnerung.
- Letzte Entscheidung und verständliche Begründung.
- Zustand wie aktiv, ruhend, unterwegs oder beschäftigt.

Alle Werte müssen validiert und speicherbar sein. Renderobjekte oder DOM-Elemente dürfen niemals Teil des eigentlichen Bewohner-Datenmodells sein.

### 3.2 Eigenschaften und Persönlichkeit

V1 beginnt mit wenigen verständlichen Eigenschaften:

- **Neugier:** Wie gern ein Bewohner neue Orte aufsucht.
- **Geselligkeit:** Wie häufig er Kontakt sucht.
- **Fleiß:** Wie stark er produktive Tätigkeiten bevorzugt.
- **Vorsicht:** Wie stark er Sicherheit und bekannte Orte bevorzugt.
- **Selbstständigkeit:** Wie gern er eigene Entscheidungen trifft.

Eigenschaften liegen auf einer normalisierten Skala. Sie verändern Entscheidungsgewichte, aber erzwingen kein starres Verhalten. Zwei Bewohner mit gleichen Bedürfnissen sollen aufgrund ihrer Eigenschaften trotzdem unterschiedliche Tätigkeiten wählen können.

### 3.3 Bedürfnisse

Die V1-Bedürfnisse:

1. **Hunger:** Sinkt über die Zeit und steigt durch Nahrungsaufnahme.
2. **Energie:** Sinkt bei Bewegung und Arbeit, steigt durch Ruhe.
3. **Gemeinschaft:** Wird durch Begegnungen und positive Interaktionen erfüllt.
4. **Schutz:** Wird durch sichere Orte und passende Unterkünfte verbessert.
5. **Zugehörigkeit:** Entwickelt sich durch wiederholte positive Kontakte und die Einbindung in die Gemeinschaft.

Regeln:

- Werte werden auf einem definierten Bereich gehalten, beispielsweise 0–100.
- Veränderungen erfolgen in der Simulationslogik und nicht durch Animationen.
- Bedürfnisse dürfen nicht unter ungültige Grenzwerte fallen.
- Kritische Bedürfnisse müssen sinnvolle Prioritäten erzeugen.
- Ein Bewohner muss immer eine sichere Ausweichhandlung haben, falls keine ideale Handlung verfügbar ist.
- Die Balance wird gemessen und nicht nur nach Gefühl eingestellt.

### 3.4 Erinnerungen

Erinnerungen sind Ereignisse, keine vollständige Aufzeichnung jedes Ticks.

Beispiele:

- Eine Person hat Nahrung gefunden.
- Ein Bewohner hat einem anderen geholfen.
- Ein gemeinsamer Bau wurde abgeschlossen.
- Ein bestimmter Ort wurde oft besucht.
- Eine Begegnung war positiv oder negativ.

Jede Erinnerung enthält Zeitpunkt, Beteiligte, Ort, Ereignistyp und eine knappe Bedeutung. Alte oder unwichtige Einträge können verdichtet oder entfernt werden, damit Speicherbedarf und Entscheidungsaufwand begrenzt bleiben.

### 3.5 Beziehungen

- Beziehungen werden als Daten zwischen zwei Bewohner-IDs gespeichert.
- Positive Begegnungen können Vertrauen und Sympathie erhöhen.
- Negative oder ignorierte Begegnungen können Werte verändern.
- Beziehungen beeinflussen, wen ein Bewohner aufsucht oder wem er hilft.
- Soziale Interaktionen benötigen eine erreichbare Person und eine passende Situation.
- Die Darstellung zeigt wenige klare Beziehungskategorien statt einer unübersichtlichen Zahlentabelle.

V1 verwendet ein einfaches, nachvollziehbares Beziehungssystem. Komplexe Familien-, Paar- oder Generationensysteme sind nicht Voraussetzung für die erste Veröffentlichung.

---

## 4. Entscheidungs- und Verhaltenssystem

### 4.1 Keine zufällige Laufanimation

Die Bewohner erhalten ein kleines, erklärbares Entscheidungsmodell. Zufall darf Varianten erzeugen, aber niemals die gesamte Handlung ersetzen.

Jeder Entscheidungsschritt:

1. Zustand des Bewohners lesen.
2. Bedürfnisse und Eigenschaften bewerten.
3. Mögliche Handlungen sammeln.
4. Unerfüllbare Handlungen entfernen.
5. Nutzen jeder Handlung berechnen.
6. Beziehungen, Entfernung, Ressourcenlage und Tageszeit berücksichtigen.
7. Eine Handlung auswählen.
8. Ziel und Begründung speichern.
9. Handlung ausführen und Fortschritt aktualisieren.
10. Ereignisprotokoll nur bei relevanten Veränderungen ergänzen.

### 4.2 Handlungskatalog für V1

| Handlung | Voraussetzung | Ergebnis |
|---|---|---|
| Nahrung suchen | Erreichbare Nahrungsquelle | Nahrung aufnehmen oder sammeln |
| Nahrung essen | Nahrung im Inventar oder Lager | Hunger sinkt |
| Holz sammeln | Erreichbare Holzquelle | Holzbestand steigt |
| Stein sammeln | Erreichbare Steinquelle | Steinbestand steigt |
| Wasser holen | Erreichbare Wasserstelle | Wasservorrat steigt |
| Ausruhen | Geeigneter Ruheplatz | Energie steigt |
| Nach Hause gehen | Zugeordnete Unterkunft | Schutz/Zugehörigkeit steigt |
| Begegnen | Anderer Bewohner erreichbar | Soziale Interaktion |
| Helfen | Passender Bedarf eines anderen Bewohners | Beziehung und Gemeinschaft verändern sich |
| Bauen | Projekt, Material und Standort verfügbar | Baufortschritt steigt |
| Erkunden | Unbekannter oder seltener besuchter Ort | Ortswissen steigt |

### 4.3 Entscheidungsscores

- Jede Handlung erhält einen Nutzenwert.
- Bedürfnisdringlichkeit beeinflusst die Priorität.
- Eigenschaften gewichten bestimmte Handlungen.
- Weglänge und Zeitaufwand reduzieren die Attraktivität.
- Fehlende Ressourcen oder unpassende Orte machen Aktionen ungültig.
- Kleine Halte- und Wechselregeln verhindern, dass Bewohner bei jedem Tick ihr Ziel ändern.
- Gleichstände werden reproduzierbar über den Seed entschieden.
- Die Entscheidung gibt eine menschlich lesbare Begründung zurück.

Beispiel für die spätere Inspector-Anzeige:

„Sucht Nahrung, weil der Hunger hoch ist und eine erreichbare Nahrungsquelle nahe liegt. Der Bewohner verschiebt das Holzsammeln deshalb auf später.“

Die konkrete Score-Formel wird in einer eigenen getesteten Komponente implementiert. Gewichte und Grenzwerte sollen zentral konfigurierbar sein, nicht über viele Dateien verstreut werden.

### 4.4 Schutz vor problematischem Verhalten

- Keine Aktion ohne gültige Voraussetzungen.
- Keine Ressourcen unter null.
- Keine dauernden Zielwechsel ohne Fortschritt.
- Keine unendlichen Warte- oder Suchschleifen.
- Fallback-Handlung für Bewohner ohne erreichbare Ziele.
- Cooldowns oder Wiederholungsgrenzen für fehlgeschlagene Aktionen.
- Langzeittests mit mehreren Seeds, damit sich Sackgassen zeigen.

---

## 5. Ressourcen, Wirtschaft und Siedlung

### 5.1 Ressourcen

V1 verwendet vier einfache Ressourcentypen:

- **Nahrung:** Wird konsumiert und erfüllt Hunger.
- **Holz:** Grundmaterial für Gebäude.
- **Stein:** Zweites Baumaterial.
- **Wasser:** Wird geholt, gespeichert und für Grundversorgung genutzt.

Ressourcen werden an Quellen erzeugt bzw. regeneriert, gesammelt, transportiert, gelagert und verbraucht. Alle Änderungen erfolgen als nachvollziehbare Transaktionen innerhalb der Simulationslogik.

### 5.2 Inventare und Lager

- Jeder Bewohner hat ein kleines persönliches Inventar.
- Ein gemeinschaftliches Lager hält überschüssige Ressourcen.
- Inventare haben begrenzte Kapazität.
- Transport benötigt Zeit und Bewegung.
- Lagerbestände werden bei einer Handlung atomar aktualisiert.
- Ein Ereignis wird erzeugt, wenn ein Bestand kritisch niedrig oder ein Zielbestand erreicht ist.

### 5.3 Gebäude

V1-Gebäude:

1. **Unterkunft:** Ein Bewohner oder eine kleine Gruppe kann dort ruhen und Schutz finden.
2. **Gemeinschaftslager:** Hält Ressourcen zentral.
3. **Sammelplatz:** Vereinfacht die Ablage bzw. Koordination von Ressourcen.
4. **Brunnen/Wasserstelle:** Stellt Wasser bereit oder verbessert den Zugang dazu.
5. **Feuerstelle:** Ein visueller und sozialer Mittelpunkt; kann Ruhe- und Begegnungsorte unterstützen.

Jedes Gebäude hat:

- Stabile ID.
- Gebäudetyp.
- Position und Ausrichtung.
- Baukosten.
- Baufortschritt.
- Funktionszustand.
- Kapazität.
- Zugeordnete Bewohner oder Arbeitsaufgaben.

### 5.4 Bausystem

1. Siedlung erkennt einen Bedarf, zum Beispiel fehlende Unterkunft.
2. Ein geeigneter Standort wird gesucht.
3. Standort wird auf Begehbarkeit und Abstände geprüft.
4. Ressourcenbedarf wird geprüft.
5. Ein Bauprojekt wird angelegt.
6. Bewohner können Material zum Standort bringen und Baufortschritt leisten.
7. Bei Fertigstellung wird das Gebäude freigeschaltet.
8. Das Ereignisprotokoll informiert über den Abschluss.

Gebäude dürfen nicht entstehen, wenn Material fehlt oder der Standort ungültig ist.

### 5.5 Siedlungswachstum

- Die Siedlung soll zunächst durch bessere Lager, Unterkünfte, Wege und gemeinschaftliche Orte wachsen.
- Die Bewohner sollen durch ihre Aktivitäten sichtbare Spuren hinterlassen.
- Ressourcenknappheit muss Entscheidungen beeinflussen.
- Neue Bewohner oder Zuzug werden erst aktiviert, wenn Versorgung und Unterkunft stabil funktionieren.
- Ein Wachstumssystem darf die Welt nicht durch unbegrenzte Bevölkerung oder Ressourcen explodieren lassen.

V1 konzentriert sich auf funktionierende Siedlungsentwicklung. Komplexe Geburten-, Lebensalter- oder Generationensimulation ist eine spätere Erweiterung.

---

## 6. 3D-Darstellung und visuelle Identität

### 6.1 Art Direction

Die Anwendung soll wie ein hochwertiges, ruhiges Miniatur-Diorama aussehen:

- Kleine, handgeformt wirkende Landschaft.
- Stilisiert und leicht vereinfacht, aber nicht kindlich.
- Weiche natürliche Beleuchtung.
- Klare Silhouetten und gut erkennbare Bewohner.
- Dezente Farben aus Grün, Erde, Stein und Wasser.
- Detailreichtum dort, wo er die Lesbarkeit verbessert.
- Ruhige Animationen statt hektischer Effekte.
- Einheitliche Perspektive und konsistente Maßstäbe.

Die visuelle Qualität ist ein Kernbestandteil des Produkts und wird nicht auf einen späteren „Dekorationsschritt“ verschoben.

### 6.2 Three.js-Szene

Geplante Szenenbestandteile:

- Terrain-Mesh mit Höhenverlauf.
- Wasseroberfläche.
- Gras-, Erd- und Steinmaterialien.
- Bäume, Sträucher und kleine Pflanzen.
- Gebäude mit klar unterscheidbaren Formen.
- Bewohner mit animierten Körper- und Bewegungszuständen.
- Schatten und eine kontrollierte Beleuchtung.
- Auswahlmarkierung für den aktiven Bewohner oder das ausgewählte Gebäude.

### 6.3 Kamera und Bedienung der Welt

- Isometrisch bzw. leicht perspektivisch wirkende Hauptansicht.
- Zoomen mit Mausrad und Pinch-Geste.
- Verschieben der Kamera mit Maus oder Touch.
- Optional begrenzte Drehung, wenn sie die Orientierung nicht verschlechtert.
- Doppelklick bzw. Auswahlaktion zentriert die Kamera auf ein Objekt.
- Eine Taste bzw. Schaltfläche springt zur Gesamtansicht zurück.
- Kamera bleibt innerhalb sinnvoller Grenzen.
- Touchbedienung darf nicht mit dem Scrollen der UI kollidieren.

### 6.4 Darstellung der Bewohner

- Bewohner haben eindeutige, gut unterscheidbare Modelle oder Farbdetails.
- Animationen unterscheiden Gehen, Stehen, Sammeln, Essen, Bauen und Ruhen.
- Bewegungen werden interpoliert, ohne Simulationszustand zu manipulieren.
- Auswahl zeigt eine Markierung am Boden.
- Überfüllung und Überlappung sollen durch Kamera, Abstände und Rendertechnik reduziert werden.

### 6.5 Performance der Darstellung

- Wiederkehrende Objekte nach Möglichkeit instanziert rendern.
- Geometrien und Materialien wiederverwenden.
- Unnötige Schatten und Postprocessing-Effekte vermeiden.
- Sichtbarkeit und Detailgrad abhängig von Entfernung reduzieren.
- Render- und Simulationsschritte getrennt messen.
- WebGL-Fehler und fehlende Geräteunterstützung sauber anzeigen.
- Fallback-Hinweis statt leerem Bildschirm.

---

## 7. Benutzeroberfläche und Bedienung

### 7.1 Grundlayout

Die 3D-Welt bleibt der Hauptbereich. Die Oberfläche soll nur so viel Fläche einnehmen, wie für Orientierung und Kontrolle nötig ist.

**Obere Statusleiste**
- Weltname.
- Welt-Tag und Tageszeit.
- Bewohnerzahl.
- Kurzer Versorgungsindikator.
- Öffnen der Einstellungen.

**Weltansicht**
- Interaktive 3D-Szene.
- Auswahl von Bewohnern, Gebäuden und wichtigen Orten.
- Dezente Markierungen und Hinweispunkte.

**Unterer Zeitbereich**
- Start/Pause.
- Einzelschritt.
- Geschwindigkeiten, beispielsweise 1×, 3× und 8×.
- Zeit- und Tagesanzeige.
- Sichtbarer Hinweis, wenn gespeichert wird oder ein Fehler vorliegt.

**Kontext-/Inspector-Bereich**
- Name und Rolle des ausgewählten Objekts.
- Bedürfnisse und Eigenschaften.
- Aktuelle Tätigkeit.
- Ziel und Entscheidungsgrund.
- Inventar.
- Beziehungen bzw. Gebäudeinformationen.

**Ereignisprotokoll**
- Zeitlich sortierte wichtige Ereignisse.
- Filter nach Bewohner, Ressource und Gebäuden.
- Auswahl eines Ereignisses kann zum betreffenden Ort oder Bewohner führen.

### 7.2 Bedienabläufe

- Neue Welt starten.
- Vorhandene Welt laden.
- Welt pausieren und fortsetzen.
- Einen Tick weitergehen.
- Simulationsgeschwindigkeit ändern.
- Bewohner auswählen und abwählen.
- Bewohnerinformationen prüfen.
- Gebäude auswählen.
- Ereignis öffnen und Beteiligte anzeigen.
- Kamera zurücksetzen.
- Welt speichern.
- Welt exportieren und importieren.
- Welt zurücksetzen; vor dem Löschen wird nachgefragt.

### 7.3 Barrierefreiheit und Komfort

- Alle wesentlichen Funktionen auch per Tastatur bedienen.
- Sichtbare Fokuszustände.
- Ausreichender Kontrast.
- Keine Information ausschließlich über Farbe vermitteln.
- Respekt für prefers-reduced-motion.
- Touchziele ausreichend groß.
- Beschriftungen für zentrale Schaltflächen.
- Keine übermäßigen Animationen in Menüs.
- Kleine Displays erhalten eine sinnvolle Inspector-Ansicht als Panel oder Drawer.

### 7.4 Visuelles Feedback

Die UI informiert klar über:

- Speichern erfolgreich oder fehlgeschlagen.
- Import erfolgreich oder ungültig.
- WebGL nicht verfügbar.
- Welt wird geladen.
- Simulation pausiert.
- Bewohner hat kein erreichbares Ziel.
- Ressourcenbestand ist kritisch.
- Bauprojekt wartet auf Material.
- Ein schwerer Fehler verhindert die Simulation.

Fehler werden nicht nur in der Browser-Konsole versteckt.

---

## 8. Speicherung und Datenbeständigkeit

### 8.1 Lokale Speicherung

- IndexedDB ist der primäre Speicher.
- Kein Konto und kein Server sind erforderlich.
- Es gibt mindestens einen automatischen Spielstand und die Möglichkeit manueller Sicherungen.
- Das Format enthält Versionsnummer, Seed, Simulationszeit und gesamten relevanten Weltzustand.
- PRNG-Zustand wird gespeichert, damit die Simulation reproduzierbar fortgesetzt werden kann.

### 8.2 Speicherzeitpunkte

- Automatisches Speichern in festgelegten Abständen.
- Zusätzlich nach wichtigen Meilensteinen, zum Beispiel Abschluss eines Gebäudes.
- Manuelles Speichern durch den Nutzer.
- Vor dem Zurücksetzen oder Ersetzen eines Weltstands wird eine klare Bestätigung verlangt.
- Ein Speichervorgang muss atomar sein: Ein fehlgeschlagener Schreibvorgang darf keinen halben Weltstand hinterlassen.

### 8.3 Import und Export

- Welt als JSON exportieren.
- Importierte Datei vollständig validieren, bevor sie den aktiven Spielstand ersetzt.
- Unbekannte oder nicht unterstützte Schema-Versionen ablehnen.
- Fehler verständlich erklären.
- Vor dem Import einen vorhandenen Spielstand sichern.
- Keine ausführbaren Inhalte oder Skripte aus Importdateien akzeptieren.

### 8.4 Migration

- Jede Speicherstruktur erhält eine Schema-Version.
- Für jede spätere Änderung wird eine Migration geschrieben.
- Migrationen werden mit älteren Beispielständen getestet.
- Fehlerhafte Migration bricht kontrolliert ab und erhält die Originaldatei.

### 8.5 Verhalten bei geschlossenem Browser

Die Simulation kann ohne geöffneten Browser nicht tatsächlich permanent weiterlaufen, weil V1 keinen Server oder Hintergrundprozess betreibt. V1 speichert den Zustand und setzt ihn beim nächsten Öffnen fort. Ein begrenzter Offline-Zeitausgleich kann später ergänzt werden, muss aber ausdrücklich begrenzt und deterministisch getestet werden.

---

## 9. Technische Architektur

### 9.1 Leitprinzip

**Die Simulation ist die Wahrheit. Die 3D-Szene ist nur ihre Darstellung.**

- Der Weltkern kennt keine Three.js-Meshes.
- Die UI verändert die Welt nur über validierte Befehle.
- Renderer erhalten unveränderliche Snapshots oder klar definierte Änderungsdaten.
- Die Simulationsreihenfolge ist deterministisch.
- Jede Zufallsentscheidung verwendet den gespeicherten Seed-basierten Zufallsgenerator.
- Kein Math.random() in der eigentlichen Simulationslogik.

### 9.2 Geplante Modulstruktur

Die vorhandene Struktur wird schrittweise zu folgender Ordnung erweitert:

    miniature-world/
      index.html
      package.json
      vite.config.ts
      tsconfig.json
      public/assets/
      src/
        app/
          bootstrap.ts
          app-state.ts
          commands.ts
        core/
          clock.ts
          random.ts
          world.ts
          ids.ts
          events.ts
          serialize.ts
          validation.ts
        world/
          map/
            map-state.ts
            map-generator.ts
            terrain.ts
            navigation.ts
            pathfinding.ts
          inhabitants/
            inhabitant.ts
            traits.ts
            needs.ts
            memory.ts
            relationships.ts
            schedule.ts
          behavior/
            actions.ts
            action-catalog.ts
            decision-engine.ts
            scoring.ts
            action-runner.ts
          economy/
            resources.ts
            inventory.ts
            resource-nodes.ts
            storage.ts
            transactions.ts
          settlement/
            buildings.ts
            construction.ts
            settlement-planner.ts
          simulation/
            tick.ts
            systems.ts
            snapshots.ts
        renderer/
          scene.ts
          camera.ts
          terrain-renderer.ts
          vegetation-renderer.ts
          building-renderer.ts
          inhabitant-renderer.ts
          picking.ts
          effects.ts
        worker/
          simulation.worker.ts
          protocol.ts
        persistence/
          database.ts
          saves.ts
          migrations.ts
          import-export.ts
        ui/
          layout.ts
          time-controls.ts
          inspector.ts
          event-log.ts
          settings.ts
          notifications.ts
        styles/
          tokens.css
          layout.css
          components.css
        main.ts
      tests/
        core/
        world/
        behavior/
        economy/
        persistence/
        integration/
        performance/

Die Aufteilung ist ein Zielbild. Dateien werden erst dann angelegt, wenn sie eine klare Verantwortlichkeit haben. Keine leeren Dateien nur zur Erfüllung eines Plans.

### 9.3 Technologie

Bereits im Projekt vorhanden:

- TypeScript.
- Vite.
- Three.js als Abhängigkeit.
- Vitest.
- Node.js 22 im aktuellen Workflow.

Geplant:

- Three.js für die 3D-Darstellung.
- TypeScript Strict Mode.
- Vitest für Unit- und Simulationstests.
- Playwright für Browser-End-to-End-Tests, sobald die Oberfläche stabil ist.
- Web Worker für Simulationsberechnungen, wenn die Messungen ihn rechtfertigen.
- Native IndexedDB für Speichern und Laden.
- Keine große zusätzliche Framework-Abhängigkeit, solange HTML/CSS/TypeScript ausreichen.

### 9.4 Simulationsloop

- Die Simulation verwendet logische Ticks.
- Render-FPS und Simulationsticks sind voneinander unabhängig.
- Ein Tick verarbeitet Systeme in einer festen Reihenfolge.
- Die Reihenfolge wird dokumentiert und getestet.
- Große Zeitsprünge werden in sichere Teilschritte zerlegt.
- Pause stoppt die Weltlogik, nicht zwingend das Rendern der Kamera.
- Beschleunigung erhöht die Zahl der ausgeführten logischen Ticks, nicht die Genauigkeit der Weltregeln.

Geplante Tick-Reihenfolge:

1. Weltzeit aktualisieren.
2. Umwelt- und Ressourcenregeneration berechnen.
3. Bedürfnisse der Bewohner aktualisieren.
4. Aktuelle Tätigkeiten fortschreiben.
5. Abgeschlossene Aktionen auswerten.
6. Neue Handlungsoptionen erzeugen.
7. Entscheidungen in stabiler ID-Reihenfolge treffen.
8. Bewegung und Wegfortschritt aktualisieren.
9. Soziale und wirtschaftliche Ereignisse auswerten.
10. Weltinvarianten prüfen.
11. Ereignisse und Snapshot-Daten bereitstellen.

Die konkrete Reihenfolge kann nach Prototyping angepasst werden, muss danach aber fest und reproduzierbar bleiben.

### 9.5 Worker-Kommunikation

Wenn die Simulation in einen Web Worker verschoben wird:

- UI sendet typisierte Befehle.
- Worker validiert Befehle vor der Ausführung.
- Worker verarbeitet die Welt ausschließlich über den Weltkern.
- Worker sendet Snapshots bzw. begrenzte Änderungsdaten zurück.
- Nachrichtentypen sind versioniert und getestet.
- Fehler im Worker werden an die UI weitergegeben.
- Pause, Resume, Step und Speed haben klar definierte Semantik.

### 9.6 GitHub Pages und Pfade

- Die fertige App bleibt im Ordner miniature-world/.
- Vite-Basis muss zum Repository-Pfad passen: /Autonomus-AI-Craft/miniature-world/.
- Im Dashboard muss die Karte relativ auf ./miniature-world/ verlinken, nicht auf eine GitHub-Quellcode-URL.
- Veröffentlichung erfolgt erst, wenn die App in main integriert ist.
- Das Projekt bleibt bis zur Freigabe auf seinem Wochen-Branch.
- Keine direkten Projektänderungen auf main.

---

## 10. Konkrete Meilensteine und Arbeitspakete

Jeder Meilenstein wird erst abgeschlossen, wenn sein Abnahmekriterium erfüllt und durch echte Tests oder nachvollziehbare manuelle Prüfung belegt ist.

### M0 — Produktdefinition und technische Bestandsaufnahme

**Ziel:** Die Produktidee und Architektur so festlegen, dass die Umsetzung nicht planlos wächst.

Arbeitspakete:
- [x] Ursprüngliche Idee aus studio-governance lesen und unverändert lassen.
- [x] Browserbasierte Agentensimulationen als Architektur-Referenzen untersuchen.
- [x] Produktprinzipien und V1-Grenzen festlegen.
- [x] Technischen Startstack festlegen.
- [x] Bestehende Dateien und Implementierung prüfen.
- [ ] Plan im weiteren Entwicklungsverlauf mit tatsächlichen Entscheidungen pflegen.

**Abnahme:** Scope, Architektur, Risiken und Release-Kriterien sind dokumentiert.

### M1 — Technische Grundlage zuverlässig machen (Abgeschlossen)

**Ziel:** Eine stabile und nachweislich testbare Entwicklungsbasis.

**Ergebnis:** M1 ist am 27.12.2026 abgeschlossen. Der Projekt-CI-Lauf verwendet den SHA-256-kompatiblen Checkout, installiert reproduzierbar aus der Lockdatei, führt alle Tests erfolgreich aus und erstellt den Produktionsbuild.

Abgearbeitete Arbeitspakete:
1. [x] SHA-256-Fehler im Checkout diagnostiziert. Die Remote-Repository-Objekte verwenden SHA-256; der alte Checkout mit actions/checkout@v4 initialisierte eine SHA-1-Arbeitskopie.
2. [x] Checkout auf actions/checkout@v7 aktualisiert. Der CI-Log bestätigt ausdrücklich die Erkennung des SHA-256-Repository-Formats und einen erfolgreichen Fetch/Checkout.
3. [x] npm-Installationsfehler diagnostiziert. Node 22 enthielt npm 10.9.9; dessen Peer-Abhängigkeits-Auflösung brach mit "Cannot read properties of null (reading 'edgesOut')" ab.
4. [x] Für reproduzierbare Installationen npm 11.21.3 als Projekt-Paketmanager festgelegt.
5. [x] package-lock.json mit Lockfile-Version 3 und 105 Paketeinträgen erstellt und committed.
6. [x] Das erforderliche esbuild-Installationsskript gezielt und versionsgebunden freigegeben (esbuild@0.28.2); keine pauschale Freigabe sämtlicher Drittanbieter-Skripte.
7. [x] CI auf npm ci umgestellt, sodass nur die festgeschriebenen Paketversionen installiert werden.
8. [x] npm test erfolgreich ausgeführt: 12 Tests bestanden, eine Testsuite erfolgreich.
9. [x] npm run build erfolgreich ausgeführt: TypeScript-Projektprüfung und Vite-Produktionsbuild abgeschlossen.
10. [x] Exakte Wiederherstellung des Weltzustands ergänzt: Weltzeit, PRNG-Zustand, nächste Entitäts-ID und Bewohnerdaten werden aus einem validierten Snapshot restauriert.
11. [x] Kanonische JSON-Prüfung gehärtet: nicht endliche Zahlen, nicht-JSON-Werte, Zyklen, sparse Arrays und Nicht-Plain-Objects werden abgewiesen.
12. [x] SHA-256-Hash des kanonischen Zustands ergänzt und getestet.
13. [x] Qualitätsgate auf Push und Pull Request eingerichtet.

**Nachweis aus GitHub Actions:**
- Workflow-Lauf: 52101450786
- Job: 161103092948
- Ergebnis: success
- Node: 22.24.0
- Installations-CLI: npm 11.21.3
- Tests: 12 passed
- Build: Vite 7.3.8 erfolgreich

**Abnahmekriterien — alle erfüllt:**
- [x] GitHub Actions kommt erfolgreich über SHA-256-Checkout hinaus.
- [x] Abhängigkeiten werden mit npm ci aus der committed Lockdatei installiert.
- [x] Alle 12 Unit-Tests laufen erfolgreich.
- [x] Produktionsbuild läuft erfolgreich.
- [x] Gleiche Weltbefehle und derselbe Seed führen zu demselben kanonischen Snapshot.
- [x] Ein gespeicherter Zustand kann wiederhergestellt werden; PRNG-Folge und nächste ID werden exakt fortgesetzt.
- [x] Ungültige Snapshot- und JSON-Werte werden abgewiesen.

**Nicht Teil von M1 und weiterhin offen:** Bewohnerverhalten, Kartenmodell, Ressourcenökonomie, Three.js-Rendering und Benutzeroberfläche. Diese Funktionen gehören zu M2 ff. und werden nicht als vorhanden ausgegeben.

### M2 — Weltmodell und Bewohnerdaten (Abgeschlossen)

**Ziel:** Die Welt enthält echte, validierte Bewohner statt eines leeren Arrays.

**Ergebnis:** M2 wurde am 27.12.2026 implementiert und durch GitHub Actions verifiziert. Die Anwendung kann eine reproduzierbare 48×48-Tal-/Inselkarte und 8–12 unterschiedliche Bewohner erzeugen. Karte und Bevölkerung sind Teil eines versionierten Welt-Snapshots und können vollständig restauriert werden.

Abgearbeitete Arbeitspakete:
1. [x] Typisierte Domänenmodelle für Position, Rasterzelle, Karte, Eigenschaften, Bedürfnisse, Inventar, Tätigkeit, Erinnerung, Beziehung, Tagesplan, Bewohner, Gebäude und Ressourcenknoten angelegt.
2. [x] Stabile, fortlaufende Entitäts-IDs aus dem Weltkern verwendet; Bewohner erhalten eindeutige person-IDs.
3. [x] Strenge Kartenvalidierung für Seed, Generatorversion, Mindest-/Maximalmaße, Zellenanzahl, Reihenfolge, Koordinaten, Höhen, Geländetypen, Begehbarkeit, Bebaubarkeit und Siedlungsstartpunkt implementiert.
4. [x] Reproduzierbaren Seed-Generator für eine 48×48-Standardkarte implementiert. Die Karte enthält Höhenvariation, Wasser, Sand, Fels, Wald, Gras und eine abgeflachte Startwiese.
5. [x] Deterministischen Startbevölkerungs-Generator für 8–12 Bewohner gebaut. Startpositionen sind verschieden und begehbar; Namen, Merkmale, Bedürfnisse und Tagesrhythmen kommen aus dem Welt-PRNG.
6. [x] Validierung für Bewohnerdaten ergänzt: Traits, Needs, Inventar, Position, Aktivität, Zielposition, Erinnerungen, Beziehungen und Tagesplan.
7. [x] Populationsvalidierung ergänzt: eindeutige IDs, keine Selbstbeziehungen, eindeutige Beziehungseinträge und gültige Querverweise auf existierende Bewohner.
8. [x] Bewohnerfabrik validiert die Karte vor Verbrauch von PRNG-Zustand oder Entitäts-IDs; Fehler lassen den Weltkern unverändert.
9. [x] Welt-Snapshot auf Schema-Version 2 erweitert. Er enthält Seed, Zeit, PRNG-Zustand, nächste ID, vollständige Karte und Bewohnerpopulation.
10. [x] Weltwiederherstellung erweitert. Karte, Bewohner, Zeit, Zufallsfolge und ID-Sequenz werden wiederhergestellt.
11. [x] Sichere Migration von frühen v1-Kern-Speicherständen ohne Bewohnerdaten auf v2 implementiert; v1-Dateien mit nicht validierbaren Bewohnern werden abgewiesen.
12. [x] Mulberry32-Zustand nach jeder Ziehung auf 32 Bit normalisiert. Ein Langlauftest mit 10.000 Ziehungen bestätigt gültigen, exakt restaurierbaren Zustand.
13. [x] Determinismus-, Karten-, Bewohner-, Validierungs-, Snapshot-, Migrations- und Restore-Tests ergänzt.

**Nachweis aus GitHub Actions:**
- Workflow-Lauf: 52102513772
- Job: 161106523080
- Ergebnis: success
- Tests: 52 passed, 4 Testdateien bestanden
- TypeScript-Prüfung: erfolgreich
- Produktionsbuild: Vite 7.3.8 erfolgreich

**Abnahmekriterien — alle erfüllt:**
- [x] Eine Welt erzeugt eine vollständige 48×48-Karte und 8–12 Bewohner.
- [x] Bewohner besitzen gültige Eigenschaften, Bedürfnisse, Inventare, Erinnerungen, Beziehungen und Tagespläne.
- [x] Koordinaten und Bewohnerpositionen werden auf Kartengültigkeit und Begehbarkeit geprüft.
- [x] Gleicher Seed erzeugt dieselbe Karte und Bevölkerung.
- [x] Unterschiedliche Seeds erzeugen unterschiedliche Weltzustände.
- [x] Weltzustand kann inklusive Karte und Population gespeichert und restauriert werden.
- [x] PRNG-Folge und nächste Entitäts-ID werden exakt fortgesetzt.
- [x] Frühere v1-Kernstände werden kontrolliert migriert oder sicher abgewiesen.
- [x] Alle automatisierten Tests und der Produktionsbuild bestehen.

**Noch nicht Teil von M2:** Bewohner treffen noch keine autonomen Entscheidungen, laufen noch keine Pfade ab und sammeln/verbrauchen noch keine Ressourcen. Das sind die nachfolgenden Meilensteine M3 und M4.

### M3 — Entscheidungen, Tätigkeiten und Bewegung <badge color="success">Abgeschlossen</badge>

**Ziel:** Bewohner handeln aus nachvollziehbaren Gründen.

**Arbeitspakete — vollständig umgesetzt und geprüft:**
1. [x] Typisiertes Handlungsmodell mit Voraussetzungen, Ziel, Dauer, Aufwand, Score und Erklärung definiert.
2. [x] Handlungskatalog für Essen, Sammeln, Ruhen, Bewegung/Erkundung, soziale Interaktion und Leerlauf implementiert.
3. [x] Kandidaten aus Bedürfnissen, Eigenschaften, Weltzustand, Ressourcenbestand und erreichbaren Zielen erzeugt.
4. [x] Ungültige Optionen, ungültige Zielreferenzen und inkonsistente Entscheidungskontexte vor der Auswahl abgewiesen.
5. [x] Erklärbares Scoring anhand Bedürfnisdeckung, Persönlichkeit, Entfernung, Tageslicht, Ruhezeit, Dauer und Aufwand implementiert.
6. [x] Aktive Ziele bleiben bis zum Abschluss bestehen; sie werden nicht bei jedem Tick neu ausgewählt.
7. [x] Deterministischer, seed-basierter Tie-Breaker ohne Verbrauch des Simulations-PRNG implementiert.
8. [x] Kartenbasierter Pfadgraph mit stabiler orthogonaler Nachbarschaft und Gelände-/Höhenkosten umgesetzt.
9. [x] Deterministische A*-Wegsuche implementiert und über mehrere generierte Karten gegen eine unabhängige Dijkstra-Referenz geprüft.
10. [x] Aktive Handlung, Ziel, Begründung, Route, Wegkosten, Dauer und Fortschritt als logischen Zustand gespeichert.
11. [x] Unerreichbare Ziele werden erkannt; der Entscheider versucht die nächstbeste ausführbare Aktion.
12. [x] Sichere Leerlauf-Fallbacks und Zielhalte-Regeln für alle Bewohner implementiert.
13. [x] Entscheidungserklärungen und Abschlusszustände als strukturierte Daten ausgegeben.
14. [x] Mehrtägige deterministische Läufe, Wiederaufnahme aus gespeicherten Zwischenständen, Pfadgrenzen, soziale Begegnungen und Aktionsabschluss geprüft.

**Abnahmekriterien:**
- [x] Bewohner bleiben nicht dauerhaft untätig, wenn passende ausführbare Aufgaben existieren.
- [x] Ungedeckte Bedürfnisse führen zu passenden Handlungen.
- [x] Bewohner wechseln nicht in jedem Tick willkürlich das Ziel.
- [x] Gleiche Weltzustände erzeugen identische Entscheidungen und Simulationsergebnisse.
- [x] Bewohner laufen nicht durch nicht begehbares Terrain oder außerhalb der Karte.
- [x] Aktive Handlungen besitzen eine lesbare, gespeicherte Begründung.
- [x] Unerreichbare Ziele führen zu einem sicheren Fallback statt zu einem Deadlock.

**Nachweis:** Im aktuellen Gesamt-CI-Lauf 52123244517 sind alle 149 Tests in 13 Testdateien erfolgreich; darunter A*-Vergleichstests, Aktionsvalidierung, Zielhaltung, Bewegung, Fallbacks und mehrtägige Simulation.

### M4 — Ressourcen und funktionierende Grundversorgung <badge color="success">Abgeschlossen</badge>

**Ziel:** Bewohner sammeln, transportieren, lagern und verbrauchen Ressourcen tatsächlich.

**Arbeitspakete — vollständig umgesetzt und geprüft:**
1. [x] Vier Ressourcentypen (Nahrung, Holz, Stein und Wasser) sowie ein ganzzahliges Mengenmodell definiert.
2. [x] Seed-basierte Ressourcenknoten mit Position, Bestand, Kapazität und deterministischer Tagesregeneration implementiert.
3. [x] Sammeloptionen für alle vier Ressourcen mit Zielposition, Wegfindung, Dauer und Sammelabschluss implementiert.
4. [x] Persönliche Inventare, sechs Einheiten Traglast und gemeinschaftliches Lager mit Gesamtkapazität verbunden.
5. [x] Nahrung aus persönlichem Inventar oder gemeinschaftlichem Lager konsumiert; Hunger wird beim erfolgreichen Abschluss erhöht/verbessert.
6. [x] Wasser kann gesammelt und im gemeinsamen Lager geführt werden.
7. [x] Holz und Stein werden gesammelt und als gemeinschaftliche Materialbestände vorgehalten.
8. [x] Unveränderliche Transaktionen für Ernte, Einlagerung, persönliche Nahrungsaufnahme, Lagerentnahme und Regeneration implementiert; der Weltzustand wird als Ganzes validiert und atomar übernommen.
9. [x] Konkurrenz um knappe Ressourcen geprüft: zwei bereits aktive Sammler können die letzte Ressourceneinheit nicht doppelt erhalten; zwei gleichzeitig eintreffende Esser können die letzte Lagerportion nicht doppelt abbuchen.
10. [x] Strukturierte Ereignisse für erfolgreiche Sammlung, Einlagerung, Verbrauch und niedrige Vorräte ausgegeben.
11. [x] Regeneration auf Kapazität begrenzt, nur an vollständigen Tagesgrenzen angewendet und deterministisch getestet.

**Abnahmekriterien:**
- [x] Es entstehen keine negativen Bestände; Bestände und Kapazitäten werden strikt validiert.
- [x] Nahrung kann gesammelt, eingelagert und sowohl persönlich als auch aus dem Gemeinschaftslager konsumiert werden.
- [x] Die persönliche Traglast von sechs Einheiten kann nicht überschritten werden — auch nicht über direkte Transaktionsaufrufe oder manipulierte Speicherstände.
- [x] Mehrere Bewohner können eine Ressource oder die letzte Lagerportion nicht doppelt entnehmen.
- [x] Engpässe verändern die angebotenen Sammelhandlungen und erzeugen nachvollziehbare Niedrigbestand-Ereignisse.
- [x] Erfolgreiche Versorgung wird als Ereignis und in der persönlichen Bewohnererinnerung nachvollziehbar.

**Nachweis:** Gesamt-CI-Lauf 52123244517, Job 161172750190 — 149 Tests in 13 Testdateien bestanden; TypeScript-Prüfung und Vite-7.3.8-Produktionsbuild erfolgreich.

### M5 — Soziales Verhalten und erste Siedlung

**Ziel:** Aus einzelnen Akteuren wird eine Gemeinschaft mit sicheren Gebäuden, kooperativer Arbeit und nachvollziehbarem Siedlungswachstum.

#### M5.1 — Versioniertes Gebäude- und Bauprojektmodell <badge color="success">Abgeschlossen</badge>

- [x] Gebäudetypen für Unterkunft, gemeinsames Lager, Versammlungshaus, Brunnen und Feuerstelle definieren.
- [x] Eigenständige Gebäudeschema-Version 1 einführen.
- [x] Geplante, im Bau befindliche und fertiggestellte Zustände unterscheiden.
- [x] Baukosten, reservierte Materialien, Arbeitsbedarf, geleistete Arbeit und Prozentfortschritt modellieren.
- [x] Bewohnerkapazität, Bewohnerzuordnungen und Bauhelfer modellieren.
- [x] Strikte Einzelgebäude- und Siedlungsvalidatoren implementieren.
- [x] Tests für ungültige Bauplätze, Fortschrittszähler, Materialreservierungen, Unterkunftskapazität und doppelte Positionen ergänzen.

#### M5.2 — Gemeinsames Lager als Siedlungsgebäude <badge color="success">Abgeschlossen</badge>

- [x] Das vorhandene gemeinsame Lager als fertiges Gebäude in der Siedlung repräsentieren.
- [x] Gebäude in den autoritativen Weltzustand aufnehmen und defensive Kopien bereitstellen.
- [x] Snapshot-Schema 5 mit Gebäudeliste einführen.
- [x] Schema-4-Spielstände validieren und beim Laden mit dem bestehenden Lagergebäude migrieren.
- [x] Schema-1-, Schema-2- und Schema-3-Migrationen auf das neue aktuelle Schema ausrichten.
- [x] Gebäude-, Lager-, Bewohner- und Ressourcenknotenreferenzen gemeinsam validieren.
- [x] Persistenz, Wiederherstellung, ID-Sequenz und unveränderliche Weltzugriffe testen.

#### M5.3 — Bauplatz-, Belegungs- und Referenzvalidierung <badge color="success">Abgeschlossen</badge>

- [x] Gebäude müssen auf explizit bebaubaren Kartenfeldern stehen.
- [x] Doppelte Gebäudepositionen und Überlappungen mit Ressourcenknoten verhindern.
- [x] Genau ein Siedlungslager verlangen und mit dem Wirtschafts-Lagerzustand synchronisieren.
- [x] Bewohnerzuordnungen auf fertige Unterkünfte beschränken und Kapazitäten erzwingen.
- [x] Bauhelfer-IDs und aktive Bauprojekt-Referenzen validieren.
- [x] Mindestabstände und Bauzonenregeln definieren und testen (Chebyshev-Abstand von mindestens zwei Feldern).
- [x] Belegung durch andere Gebäude, Bewohner, Ressourcen und laufende Bauprojekte konsistent behandeln; zugewiesene Bauhelfer dürfen ihr eigenes Projekt betreten.
- [x] Fehlgeschlagene Platzierungs- und Zuordnungsänderungen atomar zurückweisen; Bewohner, Wirtschaft und Gebäude werden gemeinsam validiert und übernommen.

#### Weitere M5-Arbeitspakete

4. [x] Bewohnerverfügbarkeit, Nähe und Erreichbarkeit für soziale Begegnungen formalisieren.
5. [x] Hilfehandlungen mit konkreten Bauprojekten verknüpfen; aktive Projekte begrenzen Helferzahl und reservieren unterschiedliche Arbeitsplätze.
6. [x] Bauplätze anhand Gelände, Materialversorgung, Nähe und Siedlungsbedarf bewerten.
7. [x] Kanonische Materiallisten je Gebäudetyp definieren und validieren; Materialmangel über autonomes Sammeln und Einlagern decken; vollständige Materiallisten atomar reservieren; Baufortschritt und Fertigstellung als gemeinsame Zustandsübergänge committen.
8. [x] Fertige Gebäude aktivieren und strukturierte Ereignisse ausgeben.
9. [x] Bewohner erreichbaren, fertiggestellten Unterkünften mit Kapazitätsgrenzen und Need-Priorisierung zuweisen.
10. [x] Siedlungsbedarf aus Bevölkerung, Unterkunftskapazität und Vorräten ableiten und daraus begründete Sammel- und Bauziele erzeugen.
11. [x] Einen vollständigen autonomen Bauablauf vom Materialmangel bis zum fertiggestellten Gebäude Ende-zu-Ende testen.
12. [x] Mehrseed-, Konkurrenz-, Bevölkerungszu-/abgangs- und Mehrtagesprüfungen für den gesamten Siedlungsbau durchführen.

**M5.7 — Materialbedarf und Bauprozess (Abgeschlossen, CI-verifiziert)**

- [x] Verbindliche, zentrale Material- und Arbeitskostenspezifikation für Shelter, Gathering Hall, Well und Firepit eingeführt; das vorhandene Lager ist kein konstruierbares Gebäude.
- [x] Factory für geplante Bauprojekte ergänzt; sie erzeugt stabile IDs, gültige Positionen, kanonische Materiallisten, Arbeitsmengen und Kapazitäten.
- [x] Gebäudevalidator erzwingt die Kosten- und Arbeitsdefinition des jeweiligen Gebäudetyps auch bei gespeicherten oder importierten Daten.
- [x] Reservierung prüft Projektstatus, stabile Projekt-/Builder-ID, vollständige Materialliste, Arbeitszähler und Kapazität; bei Mangel wird kein Teilbestand abgezogen.
- [x] Bewohner erkennen Materialengpässe, sammeln fehlende Ressourcen an erreichbaren Quellen und lagern sie im gemeinsamen Lager ein.
- [x] Der vollständige Materialbedarf wird beim Start des Bauauftrags atomar aus dem gemeinsamen Lager reserviert; die Arbeit kann nur mit vollständiger Reservierung beginnen.
- [x] Builder-/Help-Aktionen, eindeutige Arbeitspositionen und Fortschritt werden im selben validierten Simulations-Commit verarbeitet.
- [x] Abgeschlossene Bauaktionen erhöhen Arbeitsfortschritt; das Projekt wechselt erst bei vollständiger Arbeit und ohne verbleibende Builder in den Status "completed".
- [x] Ende-zu-Ende-Test: Materialmangel → Sammeln → Einlagern → vollständige Reservierung → Baufortschritt → fertiges Shelter.
- [x] Ablehnung unvollständiger Materiallisten sowie nicht-kanonischer Material-, Arbeits- oder Kapazitätswerte getestet.

**CI-Nachweis M5.7:** Workflow 52136781314, Job 161216128630, Commit 57d9faa32a69523caef46ae723c22aa295de2cda107ae70aa0f9abdca177c09e; 185 Tests in 19 Testdateien bestanden, TypeScript-Prüfung und Vite-Produktionsbuild erfolgreich.

**M5.8 — Gebäudeaktivierung und strukturierte Siedlungsereignisse (Abgeschlossen, CI-verifiziert)**

- [x] Abgeleitete Betriebsübersicht implementiert: Nur Gebäude mit Status completed werden als aktive Einrichtungen sichtbar.
- [x] Aktive Shelter, Gathering Halls, Wells, Firepits und das gemeinsame Storage werden nach stabiler Gebäude-ID sortiert ausgegeben.
- [x] Shelter-Gesamtkapazität, bereits belegte Plätze und freie Plätze werden ausschließlich aus fertiggestellten Sheltern berechnet.
- [x] Typisierte Lifecycle-Ereignisse für building-started, builder-joined und building-completed eingeführt.
- [x] Baubeginn-Ereignis enthält Projekt, Bauart, Position, Builder und vollständig reservierte Materialliste.
- [x] Helferbeitritt-Ereignis enthält Projekt, Helfer, Bauart, Bauposition und Builderzahl.
- [x] Fertigstellungsereignis enthält Projekt, Bauart, Position, aktive Builder beim Abschluss, den abschließenden Bewohner und vollständigen Arbeitsfortschritt.
- [x] Ereignisse werden nur beim tatsächlichen Zustandsübergang erzeugt, in stabiler Reihenfolge ausgegeben und nicht in den persistenten Weltzustand hineinkopiert.
- [x] Kurze Projekt-Hilfe-Abklingzeit verhindert, dass derselbe Bewohner sich direkt nach Abschluss seiner Hilfe erneut demselben Projekt anschließt.
- [x] Tests prüfen Aktivierung erst nach Fertigstellung, verfügbare Shelter-Kapazität, genau einmalige Lifecycle-Ereignisse, Helferbeitritt und identische Event-Sequenzen bei gleichem Seed.

**CI-Nachweis M5.8:** Workflow 52137843283, Job 161219568095, Commit 4098c4496377c14fd95435411ebc0c0b15649d8cfe2149bf336dda4d101d8cfa; 189 Tests in 20 Testdateien bestanden, TypeScript-Prüfung und Vite-Produktionsbuild erfolgreich.

**M5.9 — Automatische Bewohnerzuweisung zu fertigen Unterkünften (Abgeschlossen, CI-verifiziert)**

- [x] Deterministische Zuweisung für Bewohner ohne bestehende Home-Referenz implementiert; vorhandene Home-Zuweisungen bleiben unverändert.
- [x] Bewohner werden nach stärkstem ungedecktem Shelter-Bedürfnis priorisiert; gleiche Werte werden über stabile Bewohner-IDs aufgelöst.
- [x] Nur fertiggestellte Shelters mit freien Plätzen werden berücksichtigt; geplante und im Bau befindliche Gebäude sind nicht bewohnbar.
- [x] Für jeden Bewohner wird ein gewichtetes Distanzfeld berechnet. Gebäude und Ressourcenknoten blockieren den Weg; es werden nur erreichbare, freie Shelter-Zugänge akzeptiert.
- [x] Bei mehreren passenden Unterkünften gewinnt der günstigste erreichbare Zugang; Shelter-ID und Zugangskoordinaten liefern deterministische Tie-Breaker.
- [x] Zuweisung aktualisiert Home-Referenz und Shelter-Bewohnerliste gemeinsam; jede Belegung bleibt innerhalb der Kapazität.
- [x] Shelter-Bedürfniszufriedenheit wird beim Zuweisen nachvollziehbar erhöht und auf 100 begrenzt.
- [x] Die Zuweisung wird im selben validierten World-Tick wie die Fertigstellung ausgeführt; ein gerade fertiggestelltes Shelter kann noch in diesem Tick Bewohner aufnehmen.
- [x] Ein typisiertes `shelter-assigned`-Ereignis berichtet Bewohner, Shelter, Zugangspunkt, vorheriges/nachheriges Bedürfnis und Kapazitätsbelegung.
- [x] Tests prüfen Priorisierung, Kapazitätsgrenzen, unveränderte vorhandene Homes, Nichtverfügbarkeit unvollständiger Shelters, unerreichbare Zugänge, Input-Unveränderlichkeit und Determinismus bei unterschiedlicher Eingabereihenfolge.
- [x] Der vollständige Bau-Ende-zu-Ende-Test prüft, dass ein fertiges Shelter im selben Tick vier von vier verfügbaren Plätzen belegt und die korrekten Home-/Shelter-Referenzen sowie vier Zuweisungsereignisse entstehen.

**CI-Nachweis M5.9:** Workflow 52139222983, Job 161223973407, Commit d85bbadad331296c85ab42b84ad9c096cc2f9a6ed44c5348c9e7615d64682a44; 194 Tests in 21 Testdateien bestanden, TypeScript-Prüfung und Vite-Produktionsbuild erfolgreich.

**M5.10 — Bedarfsgesteuerte Siedlungsplanung und Vorratsziele (Abgeschlossen, CI-verifiziert)**

- [x] Reines, deterministisches Bedarfsmodell für Housing und alle vier Ressourcen eingeführt; keine Mutationen und keine PRNG-Aufrufe.
- [x] Wohnbedarf aus Bevölkerung, bestehenden Home-Zuweisungen, Kapazität fertiger Shelters sowie Kapazität geplanter und im Bau befindlicher Projekte berechnet.
- [x] Ein Shelter-Projekt wird nur dann geplant, wenn die projizierte Kapazität nicht reicht und noch kein Shelter-Projekt offen ist; dadurch werden doppelte Aufträge und Planungsoszillation vermieden.
- [x] Für gerechtfertigte Projekte wird der höchste deterministisch bewertete legale Bauplatz verwendet; die Projektanlage erzeugt ein typisiertes `building-planned`-Ereignis.
- [x] Nahrungsreserve skaliert mit Bevölkerungszahl und durchschnittlicher Hungerzufriedenheit; Zielbestand und Dringlichkeit werden als aktuelle Werte, Ziel, Fehlmenge und normierte Dringlichkeit ausgegeben.
- [x] Holz- und Steinziele ergeben sich aus dem vollständigen Materialbedarf geplanter Gebäude beziehungsweise des nächsten gerechtfertigten Shelters; bereits im Bau reservierte Materialien werden nicht doppelt angefordert.
- [x] Wasser hat bis zur Einführung eines Wasserverbrauchs im Bedürfnismodell kein künstliches Vorratsziel.
- [x] Verfügbarer Bestand aggregiert gemeinsames Lager, Bewohnerinventare und bereits laufende Sammelaufträge; dadurch sammeln Bewohner nicht unnötig doppelt.
- [x] Ressourcen-Kandidaten verwenden die tatsächlich berechnete Fehlmenge statt fester pauschaler Lager-Schwellenwerte.
- [x] Der Welt-Tick gibt die aktualisierte Siedlungsnachfrage nach Bauplanung und Unterkunftszuweisung zurück; die Bedarfsberechnung erfolgt erneut nach Projektanlage.
- [x] Tests prüfen Bevölkerungs-/Housing-Defizit, einmalige Projektanlage, keine Doppelplanung, weitere Planung erst nach gefüllter erster Kapazität, Nahrungsziel, Inventarbestand, laufende Sammelaufträge und leere Siedlungen.

**CI-Nachweis M5.10:** Workflow 52145641241, Job 161244496368, Commit 0f310744dea75de1f36988b862a00e18c3d9e0202fb5452d7fc2cc081e565ed5; 206 Tests in 23 Testdateien bestanden, TypeScript-Prüfung und Vite-Produktionsbuild erfolgreich.

**M5.12 — Mehrseed-, Konkurrenz-, Bevölkerungswechsel- und Mehrtagesvalidierung (Abgeschlossen, CI-verifiziert)**

- [x] Vollständige Siedlungen mit drei Seeds (`1847`, `0x5eed1234`, `0xffffffff`) über jeweils zwei logische Tage simuliert.
- [x] Für jeden Seed zwei unabhängig erzeugte Welten tickweise verglichen; Tick-Ergebnisse und kanonische Snapshots stimmen exakt überein.
- [x] In regelmäßigen Abständen und am Laufende vollständige Snapshot-/Domänenvalidierung ausgeführt; Ressourcenmengen, Kapazitäten, Baufortschritt und Builder-Referenzen bleiben gültig.
- [x] Bewohnerankunft über neue globale IDs und eine neue, gültige Bewohnerinstanz geprüft; Beziehungen und Erinnerungsreferenzen werden konsistent angelegt.
- [x] Bewohnerabgang über atomare Zustandsübernahme geprüft; verwaiste Beziehungs- und Erinnerungsreferenzen werden entfernt. Eine absichtlich doppelte ID wird abgewiesen, ohne den vorherigen Snapshot zu verändern.
- [x] Zwei konkurrierende Bauhelfer auf unterschiedlichen, reservierten Arbeitsstationen für drei weitere Seeds geprüft; Projektfortschritt ist monoton, Builder-Zahl bleibt begrenzt, Referenzen bleiben synchron und genau ein Fertigstellungsereignis entsteht.
- [x] Start-Routen der Bauhelfer berücksichtigen Baufläche und jeweils andere reservierte Arbeitsstation; dadurch wird ein Weg durch die aktive Baufläche verhindert.
- [x] Vorhandenen Ende-zu-Ende-Test des autonomen Bauens vom Materialmangel bis zur Fertigstellung beibehalten.
- [x] Klar abgegrenzt: Bevölkerungszu- und -abgänge sind als validierte, atomare Zustandsübergänge getestet. Ein autonomes Migrations-/Einwanderungsverhalten ist kein implementiertes Feature und wird nicht behauptet.

**CI-Nachweis M5.12:** Workflow `52152356700` (Run 389), Job `161265985614`, Commit `5dfc79294bd77ba993796f266a333453c7bb979c10483c2c415c73130bd3ccaa`; 209 Tests in 24 Testdateien bestanden, TypeScript-Prüfung (`tsc -b`) und Vite-7.3.8-Produktionsbuild erfolgreich.

**Abnahme M5:** Bewohner erkennen und besuchen andere Bewohner; wiederholte Interaktion verändert Beziehungen nachvollziehbar; Unterkünfte haben Kapazität und gültige Zuordnungen; Bauprojekte können nur mit gültigem Material und Standort fertiggestellt werden; die Siedlung errichtet mindestens ein Gebäude selbstständig.

### M6 — Erste vollständige 3D-Diorama-Welt

**Ziel:** Die logische Welt wird als hochwertige 3D-Szene sichtbar.

Arbeitspakete:
1. [x] Three.js-Szene mit Renderer, Kamera und Licht einrichten.
2. [x] Terrain aus Kartendaten erzeugen.
3. [x] Höhen und Geländearten sichtbar unterscheiden.
4. [x] Wasserfläche und Ufer gestalten.
5. [x] Vegetation und Felsen platzieren.
6. [x] Gebäude-Modelle erstellen oder aus einfachen eigenen Geometrien aufbauen.
7. [x] Bewohner-Modelle hinzufügen.
8. [ ] Lauf-, Ruhe-, Sammel- und Bauanimationen erstellen.
9. [ ] Tageslicht mit Weltzeit verbinden.
10. [ ] Auswahl per Raycasting implementieren.
11. [ ] Kamera-Zentrierung und Rückkehr zur Übersicht ergänzen.
12. [ ] Responsive Kamera-Steuerung für Maus und Touch umsetzen.
13. [ ] Lade-, Fehler- und WebGL-Fallback-Zustände integrieren.
14. [ ] Render- und Simulationsdaten strikt voneinander trennen.

**M6.1 — Three.js-Szene, Renderer, Kamera und Licht (Abgeschlossen, CI-verifiziert)**

- [x] Eigenständige Three.js-Szenenfabrik implementiert; Render-Szene und `worldRoot` bleiben getrennt vom autoritativen Simulationszustand.
- [x] Perspektivische Kamera mit festem 48×48-Weltkoordinatenbezug und robustem Seitenverhältnis eingerichtet.
- [x] Hemisphere-, Key- und Fill-Light, Fog, Schatten, temporäre Plattform und klar gekennzeichnete Platzhalter-Bodenfläche eingerichtet.
- [x] WebGLRenderer mit Antialiasing, sRGB-Ausgabe, ACES-Farbtonabbildung und Soft Shadows konfiguriert.
- [x] ResizeObserver und gebundener Window-Resize-Fallback passen Renderer und Kamera an; Device-Pixel-Ratio ist auf 2 begrenzt.
- [x] Statische Szene rendert nur beim Start und nach Viewport-Änderungen. Eine kontinuierliche Render-Schleife wird erst benötigt, sobald animierte Inhalte implementiert sind.
- [x] Fehler bei der WebGL-Initialisierung führen in eine zugängliche statische Fallback-Ansicht und einen sichtbaren Statushinweis.
- [x] Ressourcenfreigabe für Geometrien, Materialien und Renderer beim Verlassen der Seite ergänzt.
- [x] Vier gezielte Tests prüfen Szenenaufbau, Beleuchtung, sichere Initialabmessungen, Viewport-Validierung und Pixel-Ratio-Begrenzung.

**CI-Nachweis M6.1:** Workflow `52152957601` (Run 391), Job `161267925201`, Commit `1bd4e21ac090f339285bbee43686860be22f6e55093ea143074d751ce3d96d95`; 213 Tests in 25 Testdateien bestanden, TypeScript-Prüfung (`tsc -b`) und Vite-7.3.8-Produktionsbuild erfolgreich. Die tatsächliche Darstellung wurde noch nicht manuell auf einem Browser-/Mobilgerät visuell abgenommen.

**M6.2 — Terrain aus Kartendaten (Abgeschlossen, CI-verifiziert)**

- [x] Vor der Projektion wird die vollständige `WorldMap` mit dem zentralen Domänenvalidator geprüft; ungültige oder falsch sortierte Zellen erzeugen keine Geometrie.
- [x] Jede Karte wird in stabiler zeilenweiser Reihenfolge umgesetzt. Jede Zelle erhält vier eigene Vertices und sechs Indizes für zwei Dreiecke.
- [x] Koordinatenvertrag festgelegt: Karten-`x` wird Three.js-`x`, Karten-`y` wird Three.js-`z`; Zellgrenzen liegen bei Koordinate ±0,5. Die ebene Oberfläche nutzt zunächst `y = 0`; echte Höhen folgen M6.3.
- [x] UV-Koordinaten, nach oben gerichtete Flächennormalen sowie Bounding Box und Bounding Sphere werden erzeugt.
- [x] Die temporäre Platzhalterfläche wird durch genau eine map-basierte Terrainfläche ersetzt. Erneute Projektion entfernt und entsorgt die alte Geometrie und das alte Material.
- [x] Tests prüfen Zell-/Vertex-/Indexzahlen, Randkoordinaten, Normalen, Geometriegrenzen, Zurückweisung fehlerhafter Karten, wiederholte Projektion und Unverändertheit der Quelldaten.
- [x] Vier gezielte Terrain-Tests und die gesamte CI-Suite erfolgreich; ein bestehender deterministischer 240-Tick-Replay-Test erhielt ein explizites 20-Sekunden-Limit, ohne Tick-Anzahl oder Assertions zu reduzieren.

**CI-Nachweis M6.2:** Workflow `52153502599` (Run 394), Job `161269686518`, Commit `ccff95d59c5446e12d9ad157cf50a8b6d174c6c071895120c657533f0cd11ea9`; 217 Tests in 26 Testdateien bestanden, TypeScript-Prüfung (`tsc -b`) und Vite-7.3.8-Produktionsbuild erfolgreich.

**M6.3 — Höhen und Geländearten sichtbar unterscheiden (Abgeschlossen, CI-verifiziert)**

- [x] Normierte Zellenhöhen werden deterministisch in eine sichtbare 3D-Höhenreliefprojektion übertragen; die Wasserlinie liegt bei Elevation `0.39`, die vertikale Skalierung beträgt `10` Three.js-Einheiten pro normierter Einheit.
- [x] Jeder Rastereckpunkt verwendet den Mittelwert seiner angrenzenden Kartenzellen. Doppelte Zellvertices erhalten dieselbe Höhe; horizontale und vertikale gemeinsame Kanten bleiben dadurch ohne geometrische Spalten.
- [x] Geglättete Normalen werden aus demselben gemeinsamen Höhenraster berechnet und auf allen Duplikaten eines Rastereckpunkts identisch verwendet.
- [x] Fünf klar unterscheidbare, entsättigte Biome-Paletten werden als Vertex-Farben projiziert: Gras, Wald, Wasser, Fels und Sand. Das Material nutzt die Vertex-Farben statt einer globalen Einheitsfarbe.
- [x] Die Plattform wurde unterhalb des minimal möglichen Terrain-Höhenbereichs positioniert, sodass niedrige Gelände- und Wasserzellen nicht von ihrer Oberfläche verdeckt werden.
- [x] Sieben gezielte Terrain-Tests prüfen Höhenprojektion, monotone Elevationsabbildung, gemeinsame horizontale und vertikale Höhen/Normalen, alle fünf Terrainarten, Plattformfreiheit, Validierung und Quellkarten-Unverändertheit.
- [x] Rendering bleibt eine schreibgeschützte Projektion: `WorldMap` wird nicht verändert.

**CI-Nachweis M6.3:** Workflow `52156051406` (Run 396), Job `161277879031`, Code-Commit `6ca8523da215c5413fddee8db4bd08941fdd9426e584d8f5d111fc8ac12dbf71`; 220 Tests in 26 Testdateien bestanden, `tsc -b` und Vite-7.3.8-Produktionsbuild erfolgreich. Die manuelle visuelle Abnahme in einem echten Browser und auf einem Mobilgerät steht weiterhin aus.

**M6.4 — Wasserfläche und Ufer gestalten (Abgeschlossen, CI-verifiziert)**

- [x] Jede validierte Wasserzelle erzeugt eine eigene ebene Wasser-Quadfläche auf einer konstanten Wasserhöhe. Benachbarte Wasserzellen teilen ihre Kanten exakt; es entstehen keine offenen Innenfugen.
- [x] Wasser erhält ein eigenes physikalisches Material mit zurückhaltender Transparenz, geringer Rauheit und Clearcoat; es bleibt eine vom Terrainmaterial unabhängige Render-Ebene.
- [x] Für jede innerhalb der Karte liegende Wasser-Land-Grenze wird genau ein Ufer-Quad erzeugt. Zwischen zwei Wasserzellen wird kein doppeltes Innen-Ufer erstellt.
- [x] Die Landseite des Ufers übernimmt dieselben gemittelten Rastereckhöhen wie das Terrain. Die Ufergeometrie verbindet damit Wasserhöhe und angrenzendes Gelände ohne Änderung der Quelldaten.
- [x] `projectMapWater` ersetzt alte Wasser-/Uferobjekte sicher, entsorgt deren GPU-Ressourcen und entfernt beide Ebenen, wenn eine Karte keine Wasserzellen mehr enthält.
- [x] `DioramaRenderer.setTerrain` projiziert Terrain und Wasser/Ufer gemeinsam aus derselben validierten `WorldMap` und rendert anschließend bedarfsgesteuert.
- [x] Fünf gezielte Tests prüfen Wasserflächenanzahl und -höhe, Uferanzahl an einem 2×2-Teich, Auslassen interner Wassergrenzen, Materialien, Kartenunverändertheit, Wiederholung/Entfernung und ungültige Karten.
- [x] Die Wasserprojektion bleibt schreibgeschützt und verwendet ausschließlich Kartendaten; Simulationszustand und `WorldMap` werden nicht verändert.

**CI-Nachweis M6.4:** Workflow `52156672638` (Run 397), Job `161279838125`, Code-Commit `4b7de748ee3908d25b6180cb7e836fda901776824ba65c6dbcf74c646de08b49`; 225 Tests in 27 Testdateien bestanden, `tsc -b` und Vite-7.3.8-Produktionsbuild erfolgreich. Die manuelle visuelle Abnahme in einem echten Browser und auf einem Mobilgerät steht weiterhin aus.

**M6.5 — Vegetation und Felsen platzieren (Abgeschlossen, CI-verifiziert)**

- [x] Deterministische, seed-keyed Vegetations- und Felsplatzierungen werden aus der validierten `WorldMap` abgeleitet. Pro Zelle und Objekttyp wird eine stabile Koordinaten-Hashfunktion verwendet; der Simulations-PRNG wird nicht verändert.
- [x] Waldzellen erhalten variierte Nadelbäume aus instanziierten Stamm- und zweilagigen Kronen-Meshes; ergänzender Unterwuchs erzeugt unterschiedliche Waldstruktur.
- [x] Nicht baubare Grasflächen und Waldzellen erhalten sparsame Büsche/Unterwuchs. Alle als `buildable` markierten Zellen bleiben frei, damit spätere Gebäudeplätze nicht verdeckt werden.
- [x] Felsbiome erhalten variierte Felsformationen. Auf Sandzellen werden zusätzlich selten kleinere Steine platziert, damit auch der Standard-Startseed `1847` trotz fehlender expliziter Felszellen sichtbare Steine enthält.
- [x] Die Objekte übernehmen die aus denselben vier gemittelten Rastereckhöhen berechnete Zellmitte-Höhe wie das Terrain. Positionen bleiben innerhalb der jeweiligen Zelle und Größen/Drehungen sind seed-stabil.
- [x] InstancedMesh mit statischen Instanzmatrizen reduziert Draw-Calls; Baumstämme, Kronen, Unterwuchs und Felsen nutzen eigene Materialien, Farben und Schatteneinstellungen.
- [x] `projectMapProps` ersetzt frühere Instanzen sicher und gibt Geometrien/Materialien frei; Karten ohne geeignete Biome erzeugen eine leere, gültige Props-Gruppe.
- [x] Sechs gezielte Tests prüfen Biomeignung, freie Bauflächen, Default-Seed-Felsen auf Sand, Reproduzierbarkeit gleicher Seeds, seedabhängige Variation, Quellkarten-Unverändertheit, Wiederholung/Leerzustand und Validierung.
- [x] Die Projektion bleibt schreibgeschützt: Naturobjekte sind Renderobjekte und werden weder in `WorldMap` noch im Simulationszustand gespeichert.

**CI-Nachweis M6.5:** Workflow `52157687188` (Run 401), Job `161283048441`, Code-Commit `a2cef50529ee1dea13fdd3bf4db9739da50716ea0400a9464fed9d91f344694f`; 231 Tests in 28 Testdateien bestanden, `tsc -b` und Vite-7.3.8-Produktionsbuild erfolgreich. Die manuelle visuelle Abnahme in einem echten Browser und auf einem Mobilgerät steht weiterhin aus.

**M6.6 — Gebäudemodelle erstellen und Bauzustände darstellen (Abgeschlossen, CI-verifiziert)**

- [x] Alle fünf Domain-Typen erhalten eigene Low-Poly-Modelle: Unterkunft, Lager, Versammlungshalle, Brunnen und Feuerstelle. Die Formen werden aus eigenen Three.js-Grundgeometrien erstellt, ohne externe Modellabhängigkeiten.
- [x] `planned` zeigt nur einen klaren Fußabdruck/Umriss des Bauplatzes; `under-construction` zeigt den proportionalen Baukörper und ein Gerüst; `completed` ergänzt die vollständigen Dächer, Deckel, Brunnenaufbauten bzw. Glutdetails.
- [x] Modelle werden aus validierten `Building`-Datensätzen projiziert. Standort und Höhe kommen aus Rasterkoordinaten und derselben gemittelten Terrain-Zellhöhe; eine stabile ID-basierte Vierteldrehung bleibt reproduzierbar.
- [x] Jedes Modell und seine Meshes tragen Gebäude-ID, Typ und Status in `userData`, sodass spätere Raycasting-Auswahl und Inspektoren die Domain-Entität zuordnen können.
- [x] `projectMapBuildings` ersetzt die vorherige Modellgruppe und entsorgt Geometrien/Materialien; leere Gebäudelisten ergeben eine leere gültige Gruppe.
- [x] `DioramaRenderer.setTerrain` projiziert Gebäude zusammen mit Terrain, Wasser und Naturobjekten; `main.ts` übergibt die tatsächlichen `world.buildings` der Startwelt, einschließlich des gemeinsamen Lagers.
- [x] Fünf gezielte Tests prüfen fünf Typen, drei Bauzustände, Höhen/Koordinaten/Reproduzierbarkeit, ungültige/überlappende Bauplätze, Austausch und Quellzustands-Unverändertheit.
- [x] Die Projektion bleibt schreibgeschützt und verwendet ausschließlich die übergebenen Gebäude-Datensätze; Gebäude-Renderobjekte werden nicht in die Simulation zurückgeschrieben.

**CI-Nachweis M6.6:** Workflow `52158602570` (Run 403), Job `161285977574`, Code-Commit `f92548463548afad5d5233a58e75fd536f78d0280ed6aad90ce741c708d690e3`; 236 Tests in 29 Testdateien bestanden, `tsc -b` und Vite-7.3.8-Produktionsbuild erfolgreich. Die manuelle visuelle Abnahme in einem echten Browser und auf einem Mobilgerät steht weiterhin aus.

**M6.7 — Bewohnermodelle hinzufügen (Abgeschlossen, CI-verifiziert)**

- [x] Für jeden validierten `Inhabitant` entsteht eine eigenständige, kompakte Low-Poly-Figur aus Beinen, Körper, Armen, Hals, Kopf, Haaren, Augen und Aktivitätsmarker.
- [x] Kleidung, Haut-/Haarfarben und Ausgangsrichtung werden stabil aus der Bewohner-ID abgeleitet; gleichbleibende Populationen erzeugen gleiche Renderdaten.
- [x] Die Figuren stehen auf den tatsächlichen Rasterpositionen der Bewohner und erhalten dieselbe gemittelte Terrain-Zellhöhe wie Gebäude und Naturobjekte.
- [x] Aktivitätsmarker unterscheiden sechs Domain-Aktivitäten (idle, walking, working, resting, socializing und building); ID, Name, Aktivität, aktionsbezogene Metadaten, Ziel und Heimatgebäude bleiben in `userData` erhalten.
- [x] `projectMapInhabitants` validiert die Population, ersetzt alte Figuren sicher und gibt frühere GPU-Ressourcen frei; leere Populationen werden korrekt dargestellt.
- [x] `DioramaRenderer.setTerrain` bindet die Startpopulation ein. `setInhabitants` aktualisiert Bewohner separat anhand eines neuen Simulationsstands, ohne Terrain, Wasser, Naturobjekte oder Gebäude erneut aufzubauen.
- [x] Fünf gezielte Tests prüfen vollständige Population, ID-Zuordnung, Position/Höhe, deterministische Projektion, Aktivitätsfarben, Ersatz/Leerzustand, ungültige Datensätze und Unverändertheit der Simulationsdaten.
- [x] Bewohnerfiguren sind reine Renderobjekte und werden nicht in `WorldMap` oder `Inhabitant` zurückgeschrieben.

**CI-Nachweis M6.7:** Workflow `52159277002` (Run 405), Job `161288136408`, Code-Commit `a79a06e27e3c1c2e704da1c380ff319f4a701bb0fb1f0f55046358c0316eec49`; 241 Tests in 30 Testdateien bestanden, `tsc -b` und Vite-7.3.8-Produktionsbuild erfolgreich. Die manuelle visuelle Abnahme in einem echten Browser und auf einem Mobilgerät steht weiterhin aus.

**Abgrenzung:** Terrain, Wasser/Ufer, Naturobjekte, fünf Gebäudemodelle und Bewohnermodelle sind CI-verifiziert. Bewegungs-/Arbeitsanimationen, Tageslicht/Weltzeit, Auswahl/Interaktion, Kamera-Bedienung sowie manuelle visuelle Abnahme in einem echten Browser oder auf einem Mobilgerät sind noch offen.

**Abnahme:**
- Eine Welt mit Karte, Gebäuden und Bewohnern wird vollständig dargestellt.
- Auswahl funktioniert für Bewohner und Gebäude.
- Kamera funktioniert auf Maus- und Touchgeräten.
- Rendern verändert keine Simulationsdaten.
- Der Renderer kann aus einem Snapshot wiederhergestellt werden.

### M7 — Vollständige Bedienoberfläche

**Ziel:** Nutzer können die Welt verstehen und steuern, ohne Entwicklerwerkzeuge zu benötigen.

Arbeitspakete:
1. Statusleiste mit Tag, Zeit und Bevölkerungszahl erstellen.
2. Play/Pause implementieren.
3. Einzelschritt und Geschwindigkeitsstufen implementieren.
4. Bewohner-Inspector erstellen.
5. Gebäude-Inspector erstellen.
6. Bedürfnisse und Eigenschaften verständlich visualisieren.
7. Aktuelle Tätigkeit und Entscheidungsgrund darstellen.
8. Inventar und Beziehungen darstellen.
9. Ereignisprotokoll mit Filtern erstellen.
10. Ereignisnavigation zu Ort und Beteiligten hinzufügen.
11. Einstellungen und Kamera-Reset einbauen.
12. UI für Smartphone als Drawer/Panel gestalten.
13. Tastaturbedienung, Fokus und Reduced Motion prüfen.
14. Leere, Lade- und Fehlerzustände vollständig gestalten.

**Abnahme:**
- Ein neuer Nutzer kann alle Kernfunktionen ohne Browser-Konsole bedienen.
- Auswahl und Inspector bleiben synchron.
- Zeitsteuerung hat klare und korrekte Semantik.
- Mobile und Desktop sind bedienbar.
- Wichtige Informationen sind nicht nur farblich erkennbar.

### M8 — Speichern, Laden und Wiederherstellen

**Ziel:** Die Welt geht beim Schließen oder Neuladen nicht verloren.

Arbeitspakete:
1. IndexedDB-Datenbank und Transaktionen implementieren.
2. Versioniertes Save-Format festlegen.
3. Save/Load-Service erstellen.
4. Autosave-Regel implementieren.
5. Manuellen Speicherbefehl ergänzen.
6. Export als JSON ermöglichen.
7. Import mit vollständiger Validierung umsetzen.
8. Sicherung vor Ersetzen eines Spielstands erstellen.
9. Migrationssystem für künftige Schema-Versionen einrichten.
10. Fehlerfälle wie Quota, beschädigte Daten oder fehlende Datenbank behandeln.
11. Save/Load-Replay-Test implementieren.

**Abnahme:**
- Neuladen stellt dieselbe Welt wieder her.
- PRNG und Simulationszeit werden exakt fortgesetzt.
- Ungültige Importe überschreiben keinen bestehenden Spielstand.
- Autosave-Fehler werden sichtbar gemeldet.
- Mindestens ein älterer Testspielstand kann durch eine Migration geladen werden.

### M9 — Balance, Performance und Langzeitsimulation

**Ziel:** Die Simulation bleibt über längere Zeit sinnvoll und technisch flüssig.

Arbeitspakete:
1. Testläufe mit 1, 12, 30, 60 und 100 Bewohnern erstellen.
2. Mehrere Seeds und unterschiedlich lange Laufzeiten testen.
3. Bedürfnisverläufe und Stillstand analysieren.
4. Ressourcenproduktion und Verbrauch messen.
5. Unfaire oder unlösbare Engpässe beheben.
6. Entscheidungsschleifen und Pfadsuche profilieren.
7. Falls nötig Simulation in Web Worker verschieben.
8. Renderkosten und Draw Calls messen.
9. Instancing und Wiederverwendung anwenden.
10. Detailgrad nach Kameradistanz reduzieren.
11. Speichern und Laden großer Welten profilieren.
12. Speicherverbrauch und Leaks prüfen.

**Abnahme:**
- Mehrere Seeds laufen über Tausende logische Ticks ohne ungültigen Zustand.
- Bewohnerpopulation und Ressourcen explodieren nicht unkontrolliert.
- Keine dauerhaften Deadlocks.
- Zielwerte für Bildrate werden auf dokumentierten Testgeräten überprüft.
- Keine Optimierung wird ohne Messung als erfolgreich bezeichnet.

### M10 — Release und Integration in das Hauptdashboard

**Ziel:** Miniature World wird eine eigenständige veröffentlichte Anwendung im zentralen Portal.

Arbeitspakete:
1. README mit Installation, Entwicklung, Bedienung und Grenzen fertigstellen.
2. Bekannte Einschränkungen dokumentieren.
3. Unit-, Integrations-, Browser- und Buildtests vollständig ausführen.
4. Manuelle Desktop- und Smartphoneprüfung durchführen.
5. GitHub-Pages-Basis und Assets unter Repository-Unterpfad verifizieren.
6. Dashboard-Karte von der GitHub-Quellcode-URL auf ./miniature-world/ umstellen.
7. Projektordner in main integrieren, ohne andere Anwendungen zu beschädigen.
8. Pull Request mit vollständiger Testübersicht erstellen.
9. Änderung in main erst nach erfolgreicher Prüfung integrieren.
10. Pages-Deployment nach Merge kontrollieren.
11. Live-URL direkt aufrufen und Kernabläufe testen.
12. PROJECTS.md, PROJECT_STATE.md und Dashboard-Status aktualisieren.

**Abnahme:**
- Der Dashboard-Link öffnet die laufende Anwendung, nicht GitHub.
- Die Anwendung lädt unter dem korrekten GitHub-Pages-Unterpfad.
- Keine bestehenden Projekte sind beschädigt.
- Deployment-Workflow ist erfolgreich.
- Tests und manuelle Prüfungen sind dokumentiert.

---

## 11. Teststrategie im Detail

### 11.1 Unit-Tests

- Seed-Grenzen und reproduzierbare Zufallsfolgen.
- Weltzeit und Tagesgrenzen.
- ID-Eindeutigkeit.
- Bedürfnisgrenzen und Erholung.
- Gültigkeit von Bewohnerdaten.
- Handlungsvoraussetzungen.
- Score-Berechnung und Tie-Breaking.
- Wegsuche und unpassierbare Felder.
- Inventarkapazitäten.
- Ressourcen-Transaktionen.
- Beziehungen und Ereigniserzeugung.
- Baukosten und Baufortschritt.
- Serialisierung, Validierung und Migration.

### 11.2 Determinismus-Tests

Ein Testlauf erzeugt eine Welt aus einem Seed, führt dieselben Befehle über dieselbe Tickzahl aus und vergleicht den kanonischen Endzustand.

Zusätzlich:
- PRNG-Zustand nach Laden vergleichen.
- Snapshot vor und nach Wiederherstellung vergleichen.
- Simulationsreihenfolge bei unterschiedlicher Render-FPS vergleichen.
- Gleichzeitige Aktionen in stabiler ID-Reihenfolge verarbeiten.

### 11.3 Invarianten

Zu jeder Simulationsphase werden zentrale Regeln geprüft:

- Alle IDs sind eindeutig.
- Bewohner stehen auf gültigen Kartenpositionen.
- Bedürfnisse liegen im erlaubten Bereich.
- Ressourcenbestände und Inventare sind nicht negativ.
- Inventarkapazitäten werden eingehalten.
- Gebäude stehen auf gültigen Bauflächen.
- Beziehungsreferenzen zeigen auf existierende Bewohner.
- Jede aktive Aufgabe besitzt gültige Ziele.
- Snapshot kann validiert und kanonisch serialisiert werden.

### 11.4 Integrations- und Browser-Tests

- Neue Welt anlegen.
- 3D-Szene laden.
- Kamera bewegen und zoomen.
- Bewohner auswählen.
- Inspector-Inhalte prüfen.
- Zeit anhalten und fortsetzen.
- Ereignis anklicken.
- Spielstand speichern und wieder laden.
- Exportieren und importieren.
- Fehlerhaften Import ablehnen.
- Smartphone-Viewport bedienen.
- Tastatursteuerung und Reduced Motion prüfen.

### 11.5 Langzeittests

- Mehrere Seeds.
- Tausende logische Ticks.
- Verschiedene Startpopulationen.
- Knappheit an Nahrung oder Baumaterial.
- Kein erreichbarer Ruheplatz.
- Voll belegte Unterkünfte.
- Mehrere Bewohner konkurrieren um eine Ressource.
- Gebäude werden während des Simulationslaufs fertiggestellt.
- Speichern und Wiederherstellen mitten in einer Tätigkeit.

### 11.6 CI-Qualitätsgate

Jeder relevante Push und Pull Request soll mindestens ausführen:

1. Checkout des korrekten Branches.
2. Einrichtung der festgelegten Node-Version.
3. Installation aus Lockfile.
4. Lint/Format-Prüfung, sobald die Regeln festgelegt sind.
5. Unit- und deterministische Tests.
6. TypeScript- und Produktionsbuild.
7. Browser-Tests, sobald sie stabil in CI laufen.

Kein grüner Deployment-Lauf ersetzt die Tests der Projektlogik. Deployment und Projekt-CI werden getrennt bewertet.

---

## 12. Performance- und Qualitätsziele

Diese Ziele sind messbare Entwicklungsziele, keine bereits bestätigten Eigenschaften.

| Bereich | Ziel |
|---|---|
| Simulation | Gleiche Eingaben ergeben gleichen Zustand |
| Weltgröße | Eine vollständige kleine Karte statt einer leeren Großwelt |
| Bewohner | 12 im Startspiel; 30 als wichtiger Profiling-Fall |
| Skalierung | 60 und 100 Bewohner als Belastungstests |
| Desktop-Rendering | Ziel 60 FPS bei normaler V1-Szene |
| Mobile-Rendering | Ziel mindestens 30 FPS auf dokumentierten Testgeräten |
| Bedienung | Kernfunktionen per Maus, Touch und Tastatur |
| Speicher | Save/Load ohne verlorene PRNG- oder Tick-Information |
| Stabilität | Keine ungültigen Ressourcen, IDs oder Positionen |
| Netzwerk | Kein Netzwerk erforderlich, um eine bestehende lokale Welt zu simulieren |
| Fehler | Verständliche Meldung und kein stiller Datenverlust |

Wenn ein Ziel auf einem Testgerät nicht erreicht wird, wird das dokumentiert, gemessen und priorisiert. Es wird nicht durch eine unbelegte Erfolgsbehauptung ersetzt.

---

## 13. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Zu großer Umfang | V1-Grenzen einhalten und Erweiterungen zurückstellen |
| Bewohner wirken zufällig | Explainable Utility-System mit sichtbaren Gründen |
| Bewohner hängen fest | Fallback-Aktionen, Zielwechselregeln und Langzeittests |
| Wirtschaft kippt | Ressourcenlimits, Produktions-/Verbrauchsmessung |
| Simulation wird langsam | Profiling, Worker und Instancing nur bei Bedarf |
| 3D sieht wie ein Prototyp aus | Art Direction früh festlegen und visuell iterieren |
| Speicherstände brechen | Schema-Versionen und getestete Migrationen |
| Browser schließt | Autosave und kontrollierte Wiederherstellung |
| CI blockiert | Checkout-/Objektformat-Konflikt zuerst reproduzierbar lösen |
| GitHub-Pages-Pfade brechen | Vite-Basis und relative Dashboard-URL gemeinsam testen |
| Scope wird unübersichtlich | Projektzustand und nächste konkrete Aufgabe laufend aktualisieren |

---

## 14. Arbeitsweise und Entwicklungsregeln

1. Immer zuerst den tatsächlichen Branch- und Dateistand lesen.
2. Nur auf week-2026-12-27-miniature-world arbeiten, solange das Projekt in Entwicklung ist.
3. Niemals direkt auf main entwickeln.
4. Bestehende Projekte und frühere Wochenbranches nicht verändern oder löschen.
5. Vor größeren Implementierungen den jeweiligen Arbeitsschritt klein und testbar zerlegen.
6. Nach jeder abgeschlossenen Einheit Tests und Build ausführen, sofern CI/Umgebung verfügbar ist.
7. Keine Tests, Builds oder manuellen Prüfungen als erfolgreich bezeichnen, bevor echte Ergebnisse vorliegen.
8. PROJECT_STATE.md nach jedem wichtigen nachgewiesenen Fortschritt aktualisieren.
9. Architekturentscheidungen und bewusste Abweichungen in diesem Plan dokumentieren.
10. Keine kostenpflichtigen Dienste oder externen KI-Schlüssel zur Voraussetzung machen.
11. Keine zusätzlichen Frameworks nur aus Bequemlichkeit einführen.
12. Bei Problemen zuerst Ursache verstehen, dann gezielt reparieren.
13. Nach jedem Meilenstein eine echte nutzbare Zwischenversion erhalten.
14. Vor dem Release alle Qualitätsgates erfüllen.
15. Erst nach vollständiger Prüfung einen Pull Request zur Integration in main vorbereiten.

### Arbeitszyklus pro Arbeitspaket

    Ist-Zustand lesen
          ↓
    kleines Arbeitspaket auswählen
          ↓
    Implementierung
          ↓
    Unit- und Integrationstests
          ↓
    Build und Laufzeitprüfung
          ↓
    Fehler beheben
          ↓
    Ergebnis und offene Punkte dokumentieren
          ↓
    nächstes Arbeitspaket

---

## 15. Definition of Done — wann ist Miniature World wirklich fertig?

V1 ist erst fertig, wenn alle folgenden Punkte erfüllt sind:

- [ ] Eine neue Welt kann reproduzierbar erzeugt werden.
- [ ] Eine gestaltete 3D-Landschaft wird angezeigt.
- [ ] Mindestens 8–12 Bewohner leben in dieser Welt.
- [ ] Bewohner haben unterschiedliche Eigenschaften und Bedürfnisse.
- [ ] Bewohner entscheiden autonom und mit nachvollziehbaren Gründen.
- [ ] Bewohner können sich bewegen und sinnvolle Ziele erreichen.
- [ ] Nahrung, Holz, Stein und Wasser werden gesammelt, gelagert und genutzt.
- [ ] Beziehungen und soziale Ereignisse verändern sich.
- [ ] Unterkünfte und gemeinschaftliche Gebäude können genutzt bzw. gebaut werden.
- [ ] Die Siedlung verändert sich sichtbar über die Zeit.
- [ ] Kamera und Auswahl funktionieren mit Maus und Touch.
- [ ] Inspector und Ereignisprotokoll erklären die Welt.
- [ ] Pause, Einzelschritt und Geschwindigkeitssteuerung funktionieren.
- [ ] Speichern, Laden, Export und Import funktionieren zuverlässig.
- [ ] Determinismus- und Langzeittests sind erfolgreich.
- [ ] Browser- und Responsive-Tests sind erfolgreich.
- [ ] Keine bekannten kritischen Fehler verhindern das Spielen.
- [ ] Dokumentation und bekannte Einschränkungen sind vollständig.
- [ ] Dashboard-Link öffnet die veröffentlichte Anwendung.
- [ ] GitHub-Pages-Deployment ist nachweislich erfolgreich.

---

## 16. Aktueller Ist-Stand und unmittelbare nächste Schritte

### Nachweislich im Branch vorhanden

**Technische Grundlage und Persistenz**
- TypeScript-/Vite-App-Shell, Three.js-Abhängigkeit und SHA-256-kompatibler GitHub-Actions-Checkout.
- Reproduzierbare npm-Installation über npm 11.21.3 und committed package-lock.json.
- Deterministischer Mulberry32-PRNG mit uint32-normalisiertem, restaurierbarem Zustand.
- Logische Weltuhr, stabile globale ID-Sequenz, kanonische JSON-Serialisierung und SHA-256-State-Hash.
- Snapshot-Schema v4 mit kontrollierter Migration der unterstützten älteren Schemata.
- Weltzustand enthält Karte, Bewohner, aktive Handlungen und Pfade, Ressourcenknoten und gemeinschaftliches Lager.
- Validierte, atomare Übernahme von Bewohnern und Wirtschaftsdaten.

**Weltmodell und Bewohner**
- Seed-basierte 48×48-Tal-/Inselkarte mit Wasser, Strand, Fels, Wald, Gras und Startwiese.
- 8–12 deterministisch erzeugte Bewohner mit Traits, Bedürfnissen, Inventar, Zeitplan, Erinnerungen und Beziehungen.
- Strenge Karten-, Bewohner-, Populations-, Aktions-, Pfad- und Speicherstandsvalidierung.
- Globale Eindeutigkeit und Sequenzvalidierung für Bewohner-, Ressourcen-, Lager- und Erinnerungs-IDs.

**Autonomie und Bewegung — M3 abgeschlossen**
- Kandidatengenerator, erklärbares Bedürfnis-/Persönlichkeits-Scoring, deterministischer Tie-Breaker und Zielhaltung.
- A*-Wegfindung mit Terrain-/Höhenkosten, Dijkstra-Referenztests und sicherem Fallback für unerreichbare Ziele.
- Gespeicherte Aktionsrouten und Tick-für-Tick-Bewegung.
- Soziale Begegnungen mit symmetrischen Beziehungen und persönlichen Erinnerungen.
- Deterministische mehrtägige Simulation und Wiederaufnahme aus Snapshots.

**Ressourcen und Grundversorgung — M4 abgeschlossen**
- Ressourcenknoten für Nahrung, Holz, Stein und Wasser mit Bestand, Kapazität und Regeneration.
- Persönliches Inventar mit sechs Einheiten Traglast und gemeinschaftliches Lager.
- Sammeln, Einlagern, Essen aus persönlichem Vorrat oder gemeinsamem Lager und atomare Ressourcenentnahme.
- Konkurrenzschutz, bedarfsabhängige Sammelkandidaten und tägliche Niedrigbestand-Ereignisse.
- Strukturierte Ereignisse und Erinnerungen bei erfolgreichem Verbrauch.

### Letzter verifizierter CI-Stand

- Workflow-Lauf: **52123244517**
- Job: **161172750190**
- Commit: `0766d2641730abf007b679719bc584d487aa21a81a13b23bf6adc2ac0bff235d`
- Ergebnis: erfolgreich
- Testsuites: 13 bestanden
- Tests: **149 bestanden, 0 fehlgeschlagen**
- TypeScript: `tsc -b` erfolgreich
- Produktionsbuild: Vite 7.3.8 erfolgreich

### Noch nicht implementiert

- M5: Hilfehandlungen, Unterkünfte, Zuordnungen, Feuerstelle, Bauplätze, Baufortschritt und autonome Siedlungserweiterung.
- M6: vollständige Three.js-Szene, Diorama-Modelle, Kamera, Animationen, Picking und WebGL-Fallback.
- M7: Zeitsteuerung, Bewohner-/Gebäudeinspektor, Ressourcenanzeige, Ereignisprotokoll und barrierearme Oberfläche.
- M8: IndexedDB, Autosave, manuelle Speicherstände sowie UI für Import/Export.
- M9: weitere Balance-, Profiling-, Browser-, Barrierefreiheits- und Gerätetests.
- M10: Release-Vorbereitung, GitHub-Pages-Veröffentlichung und Dashboard-Integration.
- Die sichtbare Anwendung verwendet derzeit noch eine CSS-Platzhalterdarstellung; die Simulationslogik ist noch nicht als vollständiges 3D-Diorama präsentiert.

### Nächste konkrete Reihenfolge — M5

1. Gebäude-, Unterkunfts-, Feuerstellen- und Bauprojektmodelle versionieren.
2. Gemeinsames Lager als Settlement-Gebäude referenzieren und Feuerstelle modellieren.
3. Begehbarkeit, Bebaubarkeit, Mindestabstände und Gebäudebelegung strikt validieren.
4. Bewohner anhand Nähe, Verfügbarkeit und Beziehungslage zusammenführen.
5. Hilfehandlungen mit konkreten Projektzielen und Arbeitsfortschritt implementieren.
6. Bauplätze anhand Ressourcen, Gelände, Nähe und Siedlungsbedarf bewerten.
7. Materialbedarf, Materiallieferung und Baufortschritt als atomare Zustandsübergänge umsetzen.
8. Fertige Gebäude aktivieren und Ereignisse ausgeben.
9. Bewohner Unterkünften mit Kapazitätsgrenzen zuweisen.
10. Siedlungsbedarf aus Bevölkerung, Unterkunftskapazität und Vorräten ableiten.
11. Mindestens einen vollständigen autonomen Bauablauf vom Bedarf bis zum fertigen Gebäude testen.
12. Mehrseed-, Konkurrenz-, Migrations- und Mehrtagesprüfungen durchführen.

**Arbeitsregel:** M5 wird erst nach erfolgreicher Abnahme aller Unterpunkte und CI-Prüfung abgeschlossen. Anschließend folgt M6.

## 17. Änderungsverlauf

- **2026-12-27:** Vollständiger Produkt- und Umsetzungsplan auf Basis des vorhandenen Codes und des bisherigen Produktkonzepts ausgearbeitet.
- **2026-12-27:** M1 nach erfolgreichem SHA-256-Checkout, reproduzierbarer npm-ci-Installation, 12 bestandenen Tests, erfolgreichem Produktionsbuild, Snapshot-Restore und kanonischem SHA-256-Hash abgeschlossen.
- **2026-12-27:** M2 nach erfolgreicher Karten- und Bewohnerimplementierung, Snapshot-Schema v2, v1-Kernmigration sowie 52 bestandenen Tests und erfolgreichem Produktionsbuild abgeschlossen.
- **2026-12-27:** M3 nach erfolgreicher Aktionsvalidierung, erklärbarem Scoring, A*-Wegfindung, wiederaufnehmbarer Bewegung, Fallbacks und mehrtägigen Simulationstests abgeschlossen.
- **2026-12-27:** M4 nach deterministischer Ressourcenverteilung, atomaren Sammel-/Lager-/Verbrauchstransaktionen, Konkurrenzschutz, Engpassereignissen und 149 bestandenen Tests sowie erfolgreichem Produktionsbuild abgeschlossen.
- **2026-12-27:** M5.1 abgeschlossen: versioniertes Gebäude-/Bauprojektmodell und strikte Validatoren; 153 Tests und Produktionsbuild erfolgreich.
- **2026-12-27:** M5.2 abgeschlossen: Lager als Siedlungsgebäude, Snapshot-Schema v5 und Migration von Schema 4; 155 Tests und Produktionsbuild erfolgreich.
- **2026-12-27:** M5.3 abgeschlossen: Mindestabstand, Bewohner-/Ressourcen-/Gebäudebelegung, Bauhelferreferenzen und atomare Siedlungsübergänge; 157 Tests und Produktionsbuild erfolgreich.
- **2026-12-27:** M5.4 abgeschlossen: soziale Zielauswahl prüft Verfügbarkeit, Ruhezeiten, Energie, Gegenseitigkeit und A*-Erreichbarkeit; Begegnungsabschluss prüft Verfügbarkeit erneut und ist unabhängig von Tick-Verarbeitungsreihenfolge; 164 Tests und Produktionsbuild erfolgreich.
- **2026-12-27:** M5.5 abgeschlossen: typisierte Hilfeaktionen reservieren freie Arbeitsplätze an laufenden Bauprojekten, berücksichtigen Erreichbarkeit, Energie und Helferlimit, erhöhen den Baufortschritt atomar und schreiben Hilfe-Erinnerungen für beide Beteiligten; 166 Tests und Produktionsbuild erfolgreich (CI Run 52133930498).
- **2026-12-27:** M5.6 abgeschlossen: deterministische Bauplatzbewertung kombiniert bebaubares Gelände und lokale Ebenheit, A*-basierte Materialwege zum Lager, Nähe zur Gemeinschaft, passende Ressourcenvorkommen und aktuellen Siedlungsbedarf; Mehrziel-Pfadkosten werden mit einem einzigen Dijkstra-Durchlauf berechnet; 171 Tests und Produktionsbuild erfolgreich (CI Run 52134856098).
- Dieser Plan bleibt die Abnahmereferenz: Ein Unterpunkt gilt erst als fertig, wenn Implementierung, gezielte Tests und der vollständige CI-Build erfolgreich sind.
