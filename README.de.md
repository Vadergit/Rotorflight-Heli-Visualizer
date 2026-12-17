# Rotorflight Heli Visualizer – Anleitung

Das Tool tauscht den **3D-Helikopter im offiziellen Rotorflight Configurator** aus. Du verwendest weiterhin die normale Rotorflight-Installation. Kein eigener Build, keine Änderung der Flugcontroller-Einstellungen oder der Firmware.

## Vorschau – vom Jet Ranger zum TRON 7.0 ELITE

| Original – Jet Ranger | Ausgetauscht – TRON 7.0 ELITE mit Originalhaube |
|:---:|:---:|
| ![Originales Jet-Ranger-3D-Modell von Rotorflight](docs/preview/original.jpg) | ![TRON 7.0 ELITE als tatsächlich gepatchtes 3D-Modell](docs/preview/tron-7-0-elite.jpg) |

Beide Ansichten wurden aus echten 3D-Modelldaten mit identischer Kameraperspektive und Beleuchtung gerendert, nicht aus Produktfotos. Links aus dem [originalen Rotorflight-2.3.0-Modell](https://github.com/rotorflight/rotorflight-configurator/tree/release/2.3.0/resources/models), rechts aus der nachweislich gepatchten glTF-Datei einer isolierten Testkopie. Es sind keine Live-Screenshots aus dem Rotorflight-GUI.

**Der TRON 7.0 ELITE ist direkt in der Modellbibliothek auswählbar.** Das [enthaltene glTF-3D-Modell](models/tron-7-0-elite.gltf) stammt aus der originalen Baugruppen-STL **und der originalen Hauben-STL** des TRON-Mitinhabers. Die Haube wurde an den tatsächlichen Befestigungspunkten ausgerichtet. Für die Darstellung wurde die Tessellierung von 5’660’632 auf 73’563 Dreiecke reduziert. Die beiden transparenten Rotorkreise ergänzen 448 Dreiecke. Die Produktions-STLs werden nicht veröffentlicht.

Die [offizielle TRON-Seitenansicht](https://tronhelicopters.com/wp-content/uploads/2025/10/master_elite-scaled.jpg) wurde als echte Oberflächentextur auf Haube und Heckrohr projiziert, einschliesslich Originalschriftzügen. Es ist ein drehbares 3D-Modell und kein 2D-Produktbild. Die gegenüberliegende Seite und Oberseite sind aus der verfügbaren Seitenreferenz abgeleitet; originales UV-Artwork dafür liegt nicht vor. Die bereitgestellte Baugruppe enthält keine einzelnen Rotorblätter. Haupt- und Heckrotor erhalten transparente Rotorkreise auf ihren CAD-Achsen (Darstellungsdurchmesser ca. 1’620 mm und 300 mm, abgeleitet aus Blattlängen und Griffabständen). Es handelt sich ausschliesslich um optische Rotorflächen.

Die Konvertierungsskripte, die [Texturaufbereitung](tools/prepare-elite-textures.py) und die [Rotorkreis-Erzeugung](tools/add-rotor-discs.py) sind im Repository enthalten. Zur Nutzung des Visualizers ist Blender nicht erforderlich.

<details>
<summary>Beide Seiten des tatsächlich texturierten 3D-Modells</summary>

![3D-Rendering der Referenzseite](docs/preview/tron-7-0-elite-side.jpg)

![3D-Rendering der abgeleiteten Gegenseite](docs/preview/tron-7-0-elite-opposite.jpg)

</details>

<details>
<summary>Alternatives generisches Demomodell</summary>

![Generisches RC-Helikoptermodell nach dem Patchen](docs/preview/custom.jpg)

</details>

## Download

[GitHub Releases](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases) oder [Quellcode als ZIP](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/archive/refs/heads/main.zip). ZIP vollständig entpacken. Die aktuelle Version ist v1.6.0 (Beta).

## Windows

1. Rotorflight schliessen. `Start-Windows.cmd` doppelklicken.
2. Rotorflight-Installationsordner auswählen (oder direkt `resources/models`).
3. In der Modellbibliothek **TRON 7.0 ELITE** wählen oder ein eigenes GLB-/glTF-/STL-/OBJ-Modell importieren. Bei glTF alle zugehörigen Dateien auswählen.
4. Grösse, Ausrichtung und Position in der interaktiven Vorschau einstellen.
5. CW, CCW oder beide Drehrichtungen wählen.
6. **Modell in Rotorflight einsetzen** drücken und Rotorflight neu starten.

Wenn die Installation unter «Programme» geschützt ist: **Patch-Datei exportieren**, anschliessend `Windows-Patch-Assistant.cmd` öffnen, Installation und Patch-Datei wählen. Falls der Schreibzugriff verweigert wird, den Assistenten als Administrator starten.

## macOS (Apple Silicon und Intel)

1. `Start-macOS.command` oder die HTML-Datei in Chrome/Edge öffnen.
2. Optional den Modellordner der offiziellen App als Referenz wählen. Im Finder findest du ihn über «Paketinhalt zeigen» → `Contents/Resources/app.nw/resources/models`. Falls der Browser dort keinen Ordner wählen lässt, diesen Schritt überspringen.
3. **TRON 7.0 ELITE** in der Modellbibliothek wählen oder eigenes Modell importieren, Grösse und Ausrichtung einstellen und **Patch-Datei exportieren**.
4. `Mac-Patch-Assistant.command` ausführen, «Modell installieren» wählen.
5. Die Patch-Datei und deine originale Rotorflight-App auswählen.
6. Einen beschreibbaren Zielordner wählen, z. B. den Schreibtisch. Der Assistent kopiert den **offiziellen Rotorflight-Build**, tauscht nur die ausgewählten glTF-Modelldaten in der Kopie und signiert diese lokal neu. Die Original-App bleibt unverändert.
7. Die neue Custom-App testen.

Falls eine `.command`-Datei nach dem Entpacken nicht direkt startet, im Terminal im entpackten Ordner `bash Start-macOS.command` bzw. `bash Mac-Patch-Assistant.command` ausführen.

**Wichtig zur App-Signatur:** Eine Änderung am Inhalt einer macOS-App macht die Herstellersignatur ungültig. Die Custom-Kopie erhält eine lokale Ad-hoc-Signatur; die Hersteller-Notarisierung gilt dafür nicht mehr. Der Assistent deaktiviert keine macOS-Sicherheitsfunktionen. Sollte deine Sicherheitsrichtlinie oder die NW.js-Laufzeit den Start blockieren, die offizielle Original-App weiterverwenden und die Fehlermeldung melden.

## 3D-Modellbibliothek

- **Mitgeliefert:** Fertige 3D-Modelle können direkt ausgewählt und in Rotorflight installiert werden. Aktuell sind der originale TRON 7.0 ELITE mit Haube und ein generisches RC-Helikopter-Demomodell enthalten.
- **Meine Modelle:** Eigene CAD-Modelle importieren, ausrichten und mit den Einstellungen speichern. Beim nächsten Laden sind Skalierung, Drehpunkt, Position, Ausrichtung und CW/CCW wieder eingestellt.
- Die Bibliothek lässt sich nach Name oder Hersteller durchsuchen und als `.rflibrary` exportieren, auf einem anderen Computer importieren oder weitergeben.
- Bestehende `.rfmodel`-Patch-Dateien können ebenfalls importiert werden.
- Browser-Speicher wird verwendet, falls verfügbar. Bei einem Browser-/Versionswechsel ist der Bibliotheksexport als Backup wichtig.
- Die öffentliche Bibliothek liegt im Repository unter `models/catalog.json` und `models/`. Neue freigegebene Modelle hinzufügen, `python3 build.py` ausführen und veröffentlichen. Der Katalog wird offline in die HTML-Datei eingebettet.
- Keine Hersteller-Modelle ohne geklärte Nutzungsrechte veröffentlichen.

## Modell und Backup

- Bevorzugt ein vereinfachtes GLB-Modell aus Blender/CAD exportieren. STEP zuerst konvertieren.
- Die Vorschau zeigt Geometrie und Grundfarben; vorhandene unterstützte glTF-Texturen werden trotzdem mit exportiert.
- Automatische Grösse anhand des Referenzmodells (ohne Referenz: 179.1 Einheiten).
- CW und CCW wählen nur die zu ersetzende Datei aus. Unterschiedliche Rotorgeometrien separat patchen.
- `bell_cw.gltf` und `bell_ccw.gltf` werden ersetzt, Original-`.bin`-/Texturdateien bleiben unberührt.
- `rfmm-backup.json` speichert die Originaldateien mit SHA-256-Prüfsummen. Nicht löschen.
- Windows: «Original wiederherstellen» wählen. macOS: originale App öffnen oder mit «Original kopieren» aus einer Custom-App eine Restored-Kopie erzeugen.
- Nach einem Rotorflight-Update die gespeicherte Patch-Datei auf den neuen offiziellen Build anwenden.
- Ausrichtung im Status-Tab prüfen, insbesondere Roll, Nick und Gier; die Rotorkreise dienen ausschliesslich der Visualisierung. Keine Board-Ausrichtung ändern, nur weil das Custom-Modell falsch ausgerichtet ist.

## Teststand

Die Kernfunktionen wurden mit echten Rotorflight-2.3-Modelldateien und mit synthetischen Testmodellen geprüft. GitHub Actions enthält Windows- und macOS-Integrationstests. Echtes Startverhalten auf Windows/macOS mit dem vollständigen Rotorflight-Build und Flightcontroller-Verbindung müssen noch auf echten Systemen geprüft werden. Deshalb Beta.

Weitere Details stehen im [englischen README](README.md).
