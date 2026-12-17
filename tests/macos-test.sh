#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
node tests/make-fixture.cjs "$TMP/fixture"
SOURCE="$TMP/Rotorflight Fixture.app"
CUSTOM="$TMP/Rotorflight Fixture - Custom.app"
RESTORED="$TMP/Rotorflight Fixture - Restored.app"
mkdir -p "$SOURCE/Contents/MacOS" "$SOURCE/Contents/Resources/app.nw"
ditto "$TMP/fixture/resources" "$SOURCE/Contents/Resources/app.nw/resources"
cat > "$SOURCE/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>org.example.rhino.visualizer.fixture</string>
<key>CFBundleName</key><string>Test Fixture</string>
<key>CFBundleExecutable</key><string>fixture</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
</dict></plist>
PLIST
printf 'int main(void){return 0;}\n' > "$TMP/main.c"
clang "$TMP/main.c" -o "$SOURCE/Contents/MacOS/fixture"
codesign --force --sign - "$SOURCE"
ASSET='Contents/Resources/app.nw/resources/models/bell_cw.gltf'
ORIGINAL="$(shasum -a 256 < "$SOURCE/$ASSET")"
ORIGINAL_EXE="$(shasum -a 256 < "$SOURCE/Contents/MacOS/fixture")"
osascript -l JavaScript src/macos-assistant.js --apply "$TMP/fixture/custom.rfmodel" "$SOURCE" "$CUSTOM"
test "$(shasum -a 256 < "$SOURCE/$ASSET")" = "$ORIGINAL"
test "$(shasum -a 256 < "$SOURCE/Contents/MacOS/fixture")" = "$ORIGINAL_EXE"
test "$(shasum -a 256 < "$CUSTOM/$ASSET")" != "$ORIGINAL"
codesign --verify --deep --strict "$SOURCE"
codesign --verify --deep --strict "$CUSTOM"
# Must never overwrite the existing destination.
if osascript -l JavaScript src/macos-assistant.js --apply "$TMP/fixture/custom.rfmodel" "$SOURCE" "$CUSTOM"; then
  echo 'ERROR: existing destination was overwritten'; exit 1
fi
osascript -l JavaScript src/macos-assistant.js --restore "$CUSTOM" "$RESTORED"
test "$(shasum -a 256 < "$RESTORED/$ASSET")" = "$ORIGINAL"
codesign --verify --deep --strict "$RESTORED"
echo 'PASS: macOS native assistant, original remains intact, copy signed and verified, restore, overwrite protection'
