# Rotorflight Heli Visualizer

**Customize the 3D helicopter displayed in the official Rotorflight Configurator.** Replace the standard Jet Ranger with your own helicopter, CAD model, or colored and textured 3D model.

This is an independent, unofficial visual customization tool. It does **not** manage model profiles, flight-controller settings, firmware, mixer settings or flight tuning.

> **No custom Rotorflight build required.** Use the unmodified official desktop build. The tool replaces the two visual resource files, preserves original assets and verifies the patch.

[Deutsch / German instructions](README.de.md) · [Download / Releases](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases) · [Report a problem](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/issues)

## Preview — from Jet Ranger to TRON 7.0 ELITE

| Original Rotorflight model – Jet Ranger | Replacement – TRON 7.0 ELITE with original canopy |
|:---:|:---:|
| ![Original Rotorflight Jet Ranger, rendered from the original glTF](docs/preview/original.jpg) | ![TRON 7.0 ELITE 3D model rendered after patching the test installation](docs/preview/tron-7-0-elite.jpg) |

Both images are actual 3D model renders using the same camera and lighting, not live GUI screenshots or product photographs. The left image uses the [original Rotorflight 2.3.0 model](https://github.com/rotorflight/rotorflight-configurator/tree/release/2.3.0/resources/models); the right image uses the included TRON model **after a verified patch of an isolated copy of the original model resources**.

**Select the TRON 7.0 ELITE directly in the model catalogue.** The [self-contained 3D glTF](models/tron-7-0-elite.gltf) is derived from the original chassis **and original canopy STL** supplied by the TRON co-owner. The canopy is aligned with the original mounting positions. The chassis and canopy display mesh contains 73,563 triangles instead of the original 5,660,632; a further 448 triangles form the transparent rotor sweeps. The production STLs are not distributed.

The actual [official side artwork](https://tronhelicopters.com/wp-content/uploads/2025/10/master_elite-scaled.jpg) is projected onto the 3D canopy and boom, including the TRON logos. This is an embedded surface texture on authentic 3D geometry, not a flat image replacement. The opposite-side and upper graphics are derived from the available side reference rather than an original UV artwork file. The supplied kit geometry does not include individual rotor blades. The visualizer adds transparent main and tail rotor sweep disks on the CAD axes (approximate display diameters 1,620 mm and 300 mm, based on the supported blade lengths and grip spacing). These are static visual surfaces, not flight-controller settings.

The geometry conversion, [texture preparation](tools/prepare-elite-textures.py) and [rotor sweep generation](tools/add-rotor-discs.py) scripts are provided for maintainers. Blender is not required to use the visualizer.

<details>
<summary>Both sides of the actual textured 3D model</summary>

![Reference-side 3D render](docs/preview/tron-7-0-elite-side.jpg)

![Derived opposite-side 3D render](docs/preview/tron-7-0-elite-opposite.jpg)

</details>

<details>
<summary>Alternative included generic demonstration model</summary>

![Generic RC helicopter after applying the actual model patch](docs/preview/custom.jpg)

</details>

## Download and quick start

Download the **desktop app** from [GitHub Releases](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases). Choose the installer for your computer:

| Platform | Installer (v1.8.0 Beta) |
|---|---|
| Windows 10 / 11 (64-bit) | `Rotorflight-Heli-Visualizer-1.8.0-win-x64-Setup.exe` |
| macOS 14+ · Apple Silicon · **Compact** | `Rotorflight-Heli-Visualizer-1.8.0-compact-mac-arm64.zip` |
| macOS Apple Silicon (M1/M2/M3/M4 etc.) | `Rotorflight-Heli-Visualizer-1.8.0-mac-arm64.dmg` |
| macOS Intel | `Rotorflight-Heli-Visualizer-1.8.0-mac-x64.dmg` |

The release appears once all platform builds and tests have passed. No browser, command line, Python, Node.js, Blender or separate patch files are required.

1. Install the official Rotorflight Configurator separately, then close it completely.
2. Install Heli Visualizer: double-click the Windows setup, or unzip the Compact archive or open the macOS DMG and drag the app to Applications.
3. Open Heli Visualizer. It searches for Rotorflight automatically and preselects the **TRON 7.0 ELITE**. If several installations exist or none are found, choose the installation with the file picker.
4. Select another model if desired, then click **Ausgewähltes Modell installieren** (Install selected model).
5. Click **Rotorflight starten** (Launch Rotorflight) to open the customized configurator.

**Windows:** the two loose model files in the installed official build are replaced. Windows may request administrator approval for a protected installation directory.  
**Compact for Apple Silicon** uses Swift and WebKit and includes both models in about 4.3 MB. It patches writable Rotorflight Configurator 2.3.0 bundles with unsealed resources directly and stops on protected bundles. It never creates a Custom app. Export personal models from Electron before switching and import them into Compact.

**macOS (Electron DMG):** For writable NW.js bundles with linker-only signatures and unsealed resources, the desktop tool replaces the models directly. Launch Rotorflight as usual. “Original wiederherstellen” restores the backed-up models. Other installations use a separate Custom app under `~/Applications`.

> Beta installer signing: the Windows installer does not yet have a verified publisher signature, and the macOS desktop app and modified Rotorflight copy are locally ad-hoc signed, not Developer ID signed/notarized. SmartScreen or Gatekeeper may warn or prevent launch. Do not disable operating-system protections. Official publisher signing/notarization is planned before a public stable release.

Use **Erweiterte Optionen anzeigen** for model alignment, individual CW/CCW selection, personal library management, diagnostics and glTF / patch export. The legacy browser/assistant workflow remains available in the [v1.6.0 release](https://github.com/Vadergit/Rotorflight-Heli-Visualizer/releases/tag/v1.6.0).

## Features

- Automatic Rotorflight installation discovery and integrated native patch/restore.
- Included offline TRON model and personal model library.
- Live 3D geometry preview, GLB/glTF/STL/OBJ import, transform and CW/CCW target control.
- Original-file SHA-256 verification and backup; no flight settings or firmware changes.
- Runs locally, with no account, internet service or driver required.

## 3D model library

The **3D-Modellbibliothek** panel lets you search and select ready-to-use entries, including their saved scale, orientation, position, origin and CW/CCW target. Select a model, inspect the preview, then apply or export a patch as before.

- **Mitgeliefert (included):** an offline catalogue compiled into the standalone HTML. The catalogue contains the selectable TRON 7.0 ELITE original assembly with original canopy and an original generic RC helicopter demo.
- **Meine Modelle (personal):** import a model, configure it and use **Aktuelles Modell mit Einstellungen speichern**. Models and their presets are stored locally in the desktop app (IndexedDB). If storage is unavailable, the library works for the current session.
- **Backup/share:** export the personal library as a `.rflibrary` file; import it on another computer or a newer version. Existing ready-to-install `.rfmodel` files can also be imported without applying a second scale or transformation.
- Nothing is uploaded; the local library does not publish your CAD data or models to GitHub.

### Adding a shared, ready-to-use helicopter

1. Obtain a model that you have the rights to redistribute. Do not add third-party manufacturer assets without permission.
2. Export the configured model as a self-contained glTF 2.0. Place it in `models/`.
3. Add metadata to [models/catalog.json](models/catalog.json): unique ID, display name, manufacturer, author, rights/licence, filename and preset. Use the included demo as a schema example.
4. Run `python3 build.py` to embed the catalogue, and run the tests. Commit the model, manifest and generated HTML. A new release automatically includes the catalogue offline.

For a baked glTF exported by the visualizer, use `autoScale: false`, scale 1, zero rotation/position and `pivot: "original"` so the saved transformation is not applied twice. Use `target: "both"`, `"cw"` or `"ccw"`. Real TRON and other manufacturer models can be added later when approved model files are available.

## How model customization works

| Resource | Purpose |
|---|---|
| `bell_cw.gltf` | Standard model for clockwise main rotor |
| `bell_ccw.gltf` | Standard model for counter-clockwise main rotor |
| `bell_cw.bin`, `bell_ccw.bin` | Original geometry buffers (kept untouched) |
| `bell_cw.png`, `bell_ccw.png` | Original textures (kept untouched) |
| `rfmm-backup.json` | Exact original glTF contents and SHA-256 checksums, created locally |

Rotorflight uses its own mixer configuration to choose the matching model. Heli Visualizer replaces only the chosen glTF file(s) with a self-contained glTF document including geometry, supported textures and your transformation. The original external buffers and textures are never overwritten. The same model can be installed for both rotor directions, or separate files can be installed individually.

No aircraft configuration, firmware, compiled JavaScript, or Rotorflight source code is changed. See [the official model loader](https://github.com/rotorflight/rotorflight-configurator/blob/release/2.3.0/src/js/model.js).

### Recommended model preparation

- Prefer **GLB** for a single self-contained file.
- For glTF, select exactly one main `.gltf` and all required textures / binary files, or the model folder.
- Export STEP CAD geometry to GLB, OBJ or STL before loading. STEP is not imported directly.
- Simplify dense CAD meshes. The default camera expects a model around the size of the original visual model; the app reads that scale if available or uses 179.1 units, based on the inspected RF2.3 Jet Ranger.
- glTF uses Y-up. Compare front, side and top views, and set the origin and rotation correctly. The default centers the bounding box; for an accurate rotation pivot align the main rotor axis with the reference.
- The preview shows geometry and material base colors, not textures or animations. Full supported glTF textures are preserved in the written file. STL / OBJ import uses neutral material.
- No Draco, Meshopt, Basis/KTX2 or WebP compressed extension support. Imported source data is limited to 120 MB.
- CW / CCW controls which asset is replaced. It does not automatically mirror blades or alter rotor direction.

## Restore and update

**Windows:** select the same directory and choose **Original wiederherstellen** (*Restore original*) in the desktop app.

**macOS:** Choose **Original wiederherstellen** to restore the original files in place. For a separate Electron copy, the button switches back to the original app.

Backups verify byte-for-byte original contents and the last installed patch. If Rotorflight or another tool has changed a patched file, restoration refuses to overwrite it. Compact refuses to overwrite externally changed files. Keep `rfmm-backup.json`, original textures/buffers and your exported patch.

After updating Rotorflight, use the new official build and reapply the saved patch. Always check that roll, pitch and yaw in the visual display follow the actual helicopter, with blades removed. Do not change flight-controller alignment just to compensate for an incorrectly rotated custom model.

## Compatibility and beta status

- The model format and loader were checked against Rotorflight **2.3.0** and original model assets have been loaded in the core tests.
- The patcher supports official desktop installations exposing both loose glTF model files. Signed executable archives, closed `app.nw` packages, the official online web configurator and Android packages are not patched.
- On Windows, the [official portable ZIP](https://github.com/rotorflight/rotorflight-configurator/releases) is an alternative if the installer hides or locks loose files.
- On macOS, the official DMG must expose the loose model files inside its app bundle. Local signature integrity is verified, but this is not equivalent to Apple notarization or a guarantee of launch on every macOS/NW.js build.
- **v1.8.0 is beta.** Automated tests validate patch/restore on synthetic installations and code signing on a synthetic macOS bundle when the corresponding GitHub Actions jobs pass. Real Rotorflight GUI launch, USB connection and macOS Gatekeeper behavior must still be tested on actual machines. No physical flight-controller test has been performed here.

## Development

Source is under `src/`; the standalone HTML file is generated for offline use and committed for convenient downloads.

```bash
python3 build.py
node tests/visualizer.test.cjs
python3 build.py --check --zip
```

The macOS and Windows integration tests are platform-specific:

```bash
# macOS
bash mac/build.sh
bash mac/test.sh --fixture
bash tests/macos-test.sh
# Windows PowerShell
powershell -NoProfile -ExecutionPolicy Bypass -File tests/windows-test.ps1
```

The desktop wrapper is in `desktop/`. Developers can use `npm install`, `npm start`, `npm test`, and `npm run build:win` / `npm run build:mac` on the respective platforms. GitHub Actions runs the core and platform-specific tests before building the Windows NSIS installer and both macOS disk images. A new version on main is published as a prerelease after successful checks. The GitHub release is intended for testing, not a claim of official Rotorflight endorsement.

## Credits

Rotorflight is the open-source flight-control project at [rotorflight/rotorflight-configurator](https://github.com/rotorflight/rotorflight-configurator). This external tool is independent of that project. No original Rotorflight meshes, textures or binaries are distributed with this tool. The included TRON display model is supplied with the TRON co-owner’s permission.
