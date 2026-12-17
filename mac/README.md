# Kompakter Heli Visualizer für macOS

Mit Swift, WebKit und Node.js im Projektordner `mac/build.sh` ausführen. Der Build nutzt das installierte macOS-SDK und erzeugt eine lokal signierte App für die Architektur des jeweiligen Macs in `dist/`. Die Mach-O-Datei `Contents/MacOS/Visualizer` enthält Oberfläche und Modelle. Auf dem Zielgerät werden weder Node.js noch Electron benötigt.

Der native Visualizer unterstützt den direkten Modellwechsel bei Rotorflight Configurator 2.3.0 für Apple Silicon mit unversiegelten Ressourcen. Vor der Installation Rotorflight vollständig schliessen. Bei geschützten App-Versionen bricht die Installation ab. Es wird keine Custom-App erzeugt.

`mac/test.sh` nach dem Build ausführen. Der Test setzt den Configurator unter `/Applications` voraus und arbeitet für Schreibtests mit einer temporären Kopie. Er prüft auch das Laden der WebKit-Oberfläche.

WebKit hat einen eigenen Bibliotheksspeicher. Persönliche Einträge aus Electron lassen sich über den Bibliotheksexport der bisherigen Version und den Import in der neuen Version übertragen.
