#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
trap 'rm -r "$temp"' EXIT
if [[ "${1:-}" == --fixture ]]; then
  target="$temp/Fixture.app"
  mkdir -p "$target/Contents/MacOS" "$target/Contents/Resources/app.nw"
  node tests/make-fixture.cjs "$target/Contents/Resources/app.nw"
  plutil -create xml1 "$target/Contents/Info.plist"
  plutil -insert CFBundleIdentifier -string rotorflight-configurator "$target/Contents/Info.plist"
  plutil -insert CFBundleExecutable -string fixture "$target/Contents/Info.plist"
  plutil -insert CFBundlePackageType -string APPL "$target/Contents/Info.plist"
  echo 'int main(void){return 0;}' | clang -x c - -o "$target/Contents/MacOS/fixture"
else
  ditto "/Applications/Rotorflight Configurator.app" "$temp/Fixture.app"
fi
sed '/^app.run()/d' mac/main.swift > "$temp/main.swift"
cat >> "$temp/main.swift" <<'SWIFT'
let fixture=try Models(URL(fileURLWithPath:CommandLine.arguments[1]))
desktop.selected=fixture
let records=try fixture.records()
if !records.isEmpty {try fixture.update(nil)}
let originals=try names.map{try fixture.read($0)}
let data=try Data(contentsOf:URL(fileURLWithPath:"models/tron-7-0-elite.gltf"))
let patch:JSON=["targets":names,"gltf":data.base64EncodedString(),"sha256":digest(data)]
try fixture.update(patch)
let current=try fixture.status()
guard current["patched"] as? Int == 2 else {exit(2)}
try fixture.update(nil)
guard try names.map({try fixture.read($0)})==originals else {exit(3)}
print("PASS native install and restore")
if CommandLine.arguments.contains("--fixture") {exit(0)}
DispatchQueue.main.asyncAfter(deadline:.now()+5){
 desktop.web.evaluateJavaScript("""
 JSON.stringify([document.title,document.getElementById('metricTri')?.innerText,document.getElementById('folderPath')?.innerText,document.querySelector('[role=status]')?.innerText,document.getElementById('canvas')?.toDataURL().length,typeof crypto.subtle,document.body.innerText.slice(-400)])
 """){value,error in
 print(value ?? "nil",error ?? "");exit((value as? String)?.contains("74") == true && desktop.selected != nil ? 0:1)
 }
}
app.run()
SWIFT
swiftc "$temp/main.swift" -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __rfhtml -Xlinker dist/native.html -o "$temp/test"
"$temp/test" "$temp/Fixture.app" "$@"
