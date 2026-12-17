#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out="dist/Rotorflight Heli Visualizer.app"
mkdir -p "$out/Contents/MacOS"
node desktop/prepare.cjs
node <<'JS'
const fs=require('fs');
const bridge=`
const sendRF=(cmd,extra={})=>window.webkit.messageHandlers.rf.postMessage({cmd,...extra});
window.rotorflightDesktop={platform:'darwin',discover:()=>sendRF('discover'),choose:()=>sendRF('choose'),inspect:()=>sendRF('inspect'),apply:patch=>sendRF('apply',{patch}),restore:()=>sendRF('restore'),launch:()=>sendRF('launch')};
download=(name,bytes)=>sendRF('export',{name,bytes:base64(typeof bytes==='string'?enc.encode(bytes):bytes)}).catch(error);
`;
const html=fs.readFileSync('desktop/index.html','utf8').replace('<script src="ui.js"></script>',()=>'<script>'+bridge+fs.readFileSync('desktop/ui.js','utf8')+'</script>');
fs.writeFileSync('dist/native.html',html);
JS
cat > "$out/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Rotorflight Heli Visualizer</string>
<key>CFBundleIdentifier</key><string>ch.vadergit.rotorflight-heli-visualizer</string>
<key>CFBundleExecutable</key><string>Visualizer</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>$(cat VERSION)</string>
<key>CFBundleVersion</key><string>1</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
export MACOSX_DEPLOYMENT_TARGET=14.0
swiftc -Osize mac/main.swift -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __rfhtml -Xlinker dist/native.html -o "$out/Contents/MacOS/Visualizer"
strip -x "$out/Contents/MacOS/Visualizer"
codesign -fs - "$out"
codesign --verify --strict "$out"
du -sh "$out"
zip="dist/Rotorflight-Heli-Visualizer-$(cat VERSION)-compact-mac-$(uname -m).zip"
ditto -c -k --keepParent "$out" "$zip"
unzip -tq "$zip"
(cd dist && shasum -a 256 "${zip##*/}" > "${zip##*/}.sha256")
