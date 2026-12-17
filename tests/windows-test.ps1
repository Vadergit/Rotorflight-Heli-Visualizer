$ErrorActionPreference='Stop'
$repo=Split-Path -Parent $PSScriptRoot
Set-Location $repo
. "$repo\Windows-Patch-Assistant.ps1" -NoGui
$temp=Join-Path ([IO.Path]::GetTempPath()) ("rhvisualizer-"+[Guid]::NewGuid().ToString("N"))
try {
    & node tests/make-fixture.cjs $temp
    if ($LASTEXITCODE -ne 0) {throw "Fixture failed"}
    $dir=Get-Models $temp
    if (-not $dir) {throw 'Model folder detection failed'}
    $original=Get-Hash (Read-Bytes (Join-Path $dir 'bell_cw.gltf'))
    $patch=Read-Patch (Join-Path $temp 'custom.rfmodel')
    Install-Patch $dir $patch
    if ((Get-Hash (Read-Bytes (Join-Path $dir 'bell_ccw.gltf'))) -ne $patch.sha) {throw 'Patch failed'}
    Install-Patch $dir $patch
    if ((Restore-Original $dir) -ne 2) {throw 'Restore count failed'}
    if ((Get-Hash (Read-Bytes (Join-Path $dir 'bell_cw.gltf'))) -ne $original) {throw 'Restore failed'}
    Install-Patch $dir $patch
    $file=Join-Path $dir 'bell_cw.gltf'
    $newDoc=[IO.File]::ReadAllText($file) | ConvertFrom-Json
    $newDoc.asset.generator='Externally updated'
    [IO.File]::WriteAllText($file,($newDoc|ConvertTo-Json -Depth 100),$utf8)
    $blocked=$false
    try {Restore-Original $dir} catch {$blocked=$true}
    if (-not $blocked) {throw 'External update was overwritten'}
    Install-Patch $dir $patch
    Restore-Original $dir | Out-Null
    if (([IO.File]::ReadAllText($file)|ConvertFrom-Json).asset.generator -ne 'Externally updated') {throw 'Updated original not preserved'}
    $helper=Join-Path $repo 'Windows-Patch-Assistant.ps1'
    $located=& powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $helper -Action Locate -ModelDir $temp
    if ($LASTEXITCODE -ne 0 -or $located -ne $dir) {throw 'Desktop CLI locate failed'}
    & powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $helper -Action Apply -ModelDir $dir -PatchFile (Join-Path $temp 'custom.rfmodel')
    if ($LASTEXITCODE -ne 0 -or (Get-Hash (Read-Bytes (Join-Path $dir 'bell_ccw.gltf'))) -ne $patch.sha) {throw 'Desktop CLI patch failed'}
    & powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $helper -Action Restore -ModelDir $dir
    if ($LASTEXITCODE -ne 0) {throw 'Desktop CLI restore failed'}
    Write-Host 'PASS: Windows native assistant patch, restore, repeat patch, update detection'
} finally { if(Test-Path $temp){Remove-Item -LiteralPath $temp -Recurse -Force} }
