# Rotorflight Heli Visualizer – Anleitung

Das Tool tauscht den **3D-Helikopter im offiziellen Rotorflight Configurator** aus. Du verwendest weiterhin die normale Rotorflight-Installation. Kein eigener Build, keine Änderung der Flugcontroller-Einstellungen oder der Firmware.

## Vorschau – vom Jet Ranger zum TRON 7.0 ELITE

| Original – Jet Ranger | Zielvorstellung – TRON 7.0 ELITE |
|:---:|:---:|
| ![Originales Jet-Ranger-Modell von Rotorflight](docs/preview/original.jpg) | [![Offizielles Produktbild TRON 7.0 ELITE Shock Blue/White/Orange](https://tronhelicopters.com/wp-content/uploads/2025/10/master_elite-scaled.jpg)](https://tronhelicopters.com/new-7-0-elite/) |

Das rechte Bild zeigt den [TRON 7.0 ELITE](https://tronhelicopters.com/new-7-0-elite/) als gewünschtes Custom-Modell. Es handelt sich um das offizielle Produktbild, nicht um einen Screenshot eines bereits installierten 3D-Modells. Für die auswählbare Modellbibliothek wird noch eine freigegebene 3D-Datei benötigt. Das Bild wird von der Herstellerwebsite geladen; der Visualizer selbst funktioniert vollständig offline.

<details>
<summary>Nachweis des tatsächlichen Modellaustauschs – mitgeliefertes Demomodell</summary>

| Original – Jet Ranger | Ausgetauscht – Generic RC Helicopter Demo |
|:---:|:---:|
| ![Originales Jet-Ranger-Modell von Rotorflight](docs/preview/original.jpg) | ![Ausgetauschtes Demo-Modell nach dem Patchen](docs/preview/custom.jpg) |

Links aus der [originalen Rotorflight-2.3.0-Modelldatei](https://github.com/rotorflight/rotorflight-configurator/tree/release/2.3.0/resources/models) gerendert. Rechts aus der tatsächlichen glTF-Datei nach dem Patchen einer separaten Testkopie mit dem mitgelieferten Demo-Modell. Identische Kameraperspektive und Beleuchtung. Dies sind Modellrenderings, keine Live-Screenshots aus dem Rotorflight-GUI. Das originale Modell ist nicht Teil der mitgelieferten Modellbibliothek.

</details>

## Download

[GitHub Releases](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases) oder [Quellcode als ZIP](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/archive/refs/heads/main.zip). ZIP vollständig entpacken. Die aktuelle Version ist v1.2.0 (Beta).

## Windows

1. Rotorflight schliessen. `Start-Windows.cmd` doppelklicken.
2. Rotorflight-Installationsordner auswählen (oder direkt `resources/models`).
3. Eigenes GLB-/glTF-/STL-/OBJ-Modell importieren. Bei glTF alle zugehörigen Dateien auswählen.
4. Grösse, Ausrichtung und Position in der interaktiven Vorschau einstellen.
5. CW, CCW oder beide Drehrichtungen wählen.
6. **Modell in Rotorflight einsetzen** drücken und Rotorflight neu starten.

Wenn die Installation unter «Programme» geschützt ist: **Patch-Datei exportieren**, anschliessend `Windows-Patch-Assistant.cmd` öffnen, Installation und Patch-Datei wählen. Falls der Schreibzugriff verweigert wird, den Assistenten als Administrator starten.

## macOS (Apple Silicon und Intel)

1. `Start-macOS.command` oder die HTML-Datei in Chrome/Edge öffnen.
2. Optional den Modellordner der offiziellen App als Referenz wählen. Im Finder findest du ihn über «Paketinhalt zeigen» → `Contents/Resources/app.nw/resources/models`. Falls der Browser dort keinen Ordner wählen lässt, diesen Schritt überspringen.
3. Modell importieren, Grösse und Ausrichtung einstellen und **Patch-Datei exportieren**.
4. `Mac-Patch-Assistant.command` ausführen, «Modell installieren» wählen.
5. Die Patch-Datei und deine originale Rotorflight-App auswählen.
6. Einen beschreibbaren Zielordner wählen, z. B. den Schreibtisch. Der Assistent kopiert den **offiziellen Rotorflight-Build**, tauscht nur die ausgewählten glTF-Modelldaten in der Kopie und signiert diese lokal neu. Die Original-App bleibt unverändert.
7. Die neue Custom-App testen.

Falls eine `.command`-Datei nach dem Entpacken nicht direkt startet, im Terminal im entpackten Ordner `bash Start-macOS.command` bzw. `bash Mac-Patch-Assistant.command` ausführen.

**Wichtig zur App-Signatur:** Eine Änderung am Inhalt einer macOS-App macht die Herstellersignatur ungültig. Die Custom-Kopie erhält eine lokale Ad-hoc-Signatur; die Hersteller-Notarisierung gilt dafür nicht mehr. Der Assistent deaktiviert keine macOS-Sicherheitsfunktionen. Sollte deine Sicherheitsrichtlinie oder die NW.js-Laufzeit den Start blockieren, die offizielle Original-App weiterverwenden und die Fehlermeldung melden.

## 3D-Modellbibliothek

- **Mitgeliefert:** Fertige 3D-Modelle können direkt ausgewählt und in Rotorflight installiert werden. Aktuell ist ein generisches, eigens erstelltes Demo-Modell enthalten.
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
- Ausrichtung im Status-Tab prüfen, insbesondere Roll, Nick und Gier; ohne Rotorblätter. Keine Board-Ausrichtung ändern, nur weil das Custom-Modell falsch ausgerichtet ist.

## Teststand

Die Kernfunktionen wurden mit echten Rotorflight-2.3-Modelldateien und mit synthetischen Testmodellen geprüft. GitHub Actions enthält Windows- und macOS-Integrationstests. Echtes Startverhalten auf Windows/macOS mit dem vollständigen Rotorflight-Build und Flightcontroller-Verbindung müssen noch auf echten Systemen geprüft werden. Deshalb Beta.

Weitere Details stehen im [englischen README](README.md).
