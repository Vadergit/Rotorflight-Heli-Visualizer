# Changelog

## 1.8.0 — Compact Mac beta

- New Apple Silicon ZIP with a native Swift/WebKit executable, bundled TRON and demo models, and no Electron runtime.
- Direct install and verified restore in writable, unsealed Rotorflight 2.3.0 bundles. The compact app never creates a Custom copy.
- Electron DMGs remain available for Intel, existing personal libraries and the copy workflow. Fix NW.js helper signing for that workflow.
- WebKit uses separate library storage. Export personal models from Electron before switching.


## 1.7.0 — Desktop Beta

- Standalone Windows NSIS installer and macOS DMG for Apple Silicon and Intel.
- Native installation discovery, one-click model installation and restore, plus Rotorflight launch.
- TRON 7.0 ELITE preselected; advanced model tools still available.
- Native helper processes run behind the desktop interface. No external runtimes are required by users.
- macOS creates a separately ad-hoc-signed copy; Windows requests administrator approval only if needed.

## 1.6.0 — Beta
- Added transparent main and tail rotor sweep disks on the original TRON rotor axes, with an open centre to retain visible blade grips.
- Approximate display diameters: 1,620 mm main and 300 mm tail, based on blade sizes and CAD mounting positions. These are visual-only swept surfaces.
- The model preview now respects glTF material opacity. Both disks are preserved in the CW/CCW patch.
- Updated the before/after and side renders using the actual patched file.

## 1.5.0 — Beta
- Integrated the supplied original TRON 7.0 ELITE canopy geometry, aligned using the actual mounting positions.
- The manufacturer side-view artwork is projected onto the 3D canopy and tail boom, including branding. The opposite and top graphics are derived from that reference.
- Updated the original-versus-replacement renders using the installed test glTF.
- Added texture-derived colours to the offline model preview; the Rotorflight patch contains full embedded textures.
- Original STL production files and unmodified product photograph are not distributed. Rotor blades were not supplied.

## 1.4.0 — Beta
- Replaced the freely modelled TRON example with the supplied actual manufacturer assembly.
- Optimised CAD tessellation for real-time display; original STL is not distributed.
- The supplied kit assembly does not include a canopy or rotor blades. This is clearly identified in the catalogue and README.
- Rendered the replacement from the actual patched model files.

## 1.3.0 — Beta
- Added selectable, self-contained TRON 7.0 ELITE 3D visual approximation in Shock Blue / White / Orange.
- Includes the procedural geometry source and rendered before/after comparison from an actual test patch.
- Original generic demo remains available.

## 1.2.0 — Beta
- Added searchable offline shared catalogue and personal model library.
- Save and reload model geometry, scale, rotation, pivot, position and CW/CCW selection.
- Local browser persistence with portable .rflibrary backup/restore and .rfmodel import.
- Included one original generic demo asset; shared catalogue is ready for approved manufacturer models.

## 1.1.0 — Beta
- Renamed the project to Rotorflight Heli Visualizer.
- Added macOS native JXA/AppleScript assistant for Intel and Apple Silicon, using only built-in tools.
- Mac patching creates a separate locally ad-hoc signed copy of the official Rotorflight app; no modification of the original and no security-policy changes.
- Default reference scale based on inspected RF2.3 model (179.1 units).
- Clear English and German README, standalone HTML generator, platform launchers and CI tests.
- Retains direct Windows patching, protected-directory assistant, verification, updates and backup/restore.

## 1.0.0 — Initial beta (previous Model Manager prototype)
- GLB/glTF/STL/OBJ import, static 3D preview, transformations, CW/CCW, self-contained patch export and direct resource replacement.
