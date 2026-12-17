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

## Download und Installation

[GitHub Releases](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases) öffnen und die passende Installationsdatei herunterladen (v1.8.0 Beta, sobald der automatische Build erfolgreich ist):

| Betriebssystem | Datei |
|---|---|
| Windows 10 / 11, 64 Bit | `Rotorflight-Heli-Visualizer-1.8.0-win-x64-Setup.exe` |
| macOS 14+ · Apple Silicon · **Compact** | `Rotorflight-Heli-Visualizer-1.8.0-compact-mac-arm64.zip` |
| macOS Apple Silicon (M1, M2, M3, …) | `Rotorflight-Heli-Visualizer-1.8.0-mac-arm64.dmg` |
| macOS Intel | `Rotorflight-Heli-Visualizer-1.8.0-mac-x64.dmg` |

1. Den offiziellen Rotorflight Configurator installieren und vollständig schliessen.
2. Unter Windows die Setup-Datei doppelklicken. Auf dem Mac das Compact-ZIP entpacken oder das DMG öffnen und die App in «Programme» ziehen.
3. Heli Visualizer öffnen. Rotorflight wird automatisch gesucht und der **TRON 7.0 ELITE** ist bereits ausgewählt.
4. Bei Bedarf ein anderes Modell auswählen oder importieren; dann **Ausgewähltes Modell installieren** anklicken.
5. **Rotorflight starten** anklicken.

Keine zusätzlichen Programme, Browser, Terminalbefehle oder manuell exportierten Patch-Dateien erforderlich.

**Windows:** Die Modellressourcen der offiziellen Installation werden direkt geändert. Nur bei fehlendem Schreibzugriff erscheint eine Berechtigungsabfrage.  
**Compact für Apple Silicon** benötigt rund 4,3 MB. Die App nutzt Swift und WebKit und enthält beide Modelle. Sie installiert direkt im beschreibbaren Rotorflight Configurator 2.3.0 mit unversiegelten Ressourcen. Bei geschützten Ressourcen bricht sie ab. Es entsteht keine Custom-App. Persönliche Modelle vor dem Wechsel aus Electron exportieren und in Compact importieren.

**macOS (Electron DMG):** Bei beschreibbaren NW.js-Apps mit reiner Linker-Signatur und unversiegelten Ressourcen ersetzt die Desktop-App die Modelle direkt. Starte Rotorflight wie gewohnt. „Original wiederherstellen“ stellt die gesicherten Modelle zurück. Für andere Installationen erstellt das Tool eine separate Custom-App unter `~/Applications`.

**Hinweis zur Beta:** Die Windows-Setup-Datei besitzt noch keine verifizierte Herausgebersignatur; die macOS-App und die modifizierte Rotorflight-Kopie sind lokal ad hoc signiert, aber nicht von Apple notarisiert. SmartScreen oder Gatekeeper können deswegen warnen oder den Start verhindern. Betriebssystem-Schutzfunktionen nicht deaktivieren.

Über «Erweiterte Optionen anzeigen» sind Modell-Ausrichtung, Skalierung, CW/CCW, Bibliotheksverwaltung, Log und Exporte erreichbar. Die alte Browser-/Assistenten-Version bleibt in [v1.6.0](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases/tag/v1.6.0) verfügbar.

## 3D-Modellbibliothek

- **Mitgeliefert:** Fertige 3D-Modelle können direkt ausgewählt und in Rotorflight installiert werden. Aktuell sind der originale TRON 7.0 ELITE mit Haube und ein generisches RC-Helikopter-Demomodell enthalten.
- **Meine Modelle:** Eigene CAD-Modelle importieren, ausrichten und mit den Einstellungen speichern. Beim nächsten Laden sind Skalierung, Drehpunkt, Position, Ausrichtung und CW/CCW wieder eingestellt.
- Die Bibliothek lässt sich nach Name oder Hersteller durchsuchen und als `.rflibrary` exportieren, auf einem anderen Computer importieren oder weitergeben.
- Bestehende `.rfmodel`-Patch-Dateien können ebenfalls importiert werden.
- Die Modelle werden lokal in der Desktop-App gespeichert. Bei einem Versionswechsel ist der Bibliotheksexport als Backup wichtig.
- Die öffentliche Bibliothek liegt im Repository unter `models/catalog.json` und `models/`. Neue freigegebene Modelle hinzufügen, `python3 build.py` ausführen und veröffentlichen. Der Katalog wird offline in die HTML-Datei eingebettet.
- Keine Hersteller-Modelle ohne geklärte Nutzungsrechte veröffentlichen.

## Modell und Backup

- Bevorzugt ein vereinfachtes GLB-Modell aus Blender/CAD exportieren. STEP zuerst konvertieren.
- Die Vorschau zeigt Geometrie und Grundfarben; vorhandene unterstützte glTF-Texturen werden trotzdem mit exportiert.
- Automatische Grösse anhand des Referenzmodells (ohne Referenz: 179.1 Einheiten).
- CW und CCW wählen nur die zu ersetzende Datei aus. Unterschiedliche Rotorgeometrien separat patchen.
- `bell_cw.gltf` und `bell_ccw.gltf` werden ersetzt, Original-`.bin`-/Texturdateien bleiben unberührt.
- `rfmm-backup.json` speichert die Originaldateien mit SHA-256-Prüfsummen. Nicht löschen.
- «Original wiederherstellen» setzt die direkt installierten Modelle zurück. Bei einer separaten Kopie wählt Electron die ursprüngliche App aus.
- Nach einem Rotorflight-Update die neue offizielle Installation auswählen und das Modell erneut installieren.
- Ausrichtung im Status-Tab prüfen, insbesondere Roll, Nick und Gier; die Rotorkreise dienen ausschliesslich der Visualisierung. Keine Board-Ausrichtung ändern, nur weil das Custom-Modell falsch ausgerichtet ist.

## Teststand

Die Kernfunktionen wurden mit echten Rotorflight-2.3-Modelldateien und mit synthetischen Testmodellen geprüft. GitHub Actions enthält Windows- und macOS-Integrationstests. Echtes Startverhalten auf Windows/macOS mit dem vollständigen Rotorflight-Build und Flightcontroller-Verbindung müssen noch auf echten Systemen geprüft werden. Deshalb Beta.

Weitere Details stehen im [englischen README](README.md).
