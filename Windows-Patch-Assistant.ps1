param([switch]$NoGui,
    [ValidateSet('Detect','Locate','Apply','Restore','ElevateApply','ElevateRestore')][string]$Action,
    [string]$ModelDir,[string]$PatchFile)
# Local patch helper for Windows PowerShell 5.1+. No network access.
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$names = @('bell_cw.gltf','bell_ccw.gltf')
$manifestName = 'rfmm-backup.json'
function Show-Info([string]$message) {
    [void][System.Windows.Forms.MessageBox]::Show($message,'Rotorflight Heli Visualizer','OK','Information')
}
function Confirm-Action([string]$message) {
    return [System.Windows.Forms.MessageBox]::Show($message,'Rotorflight Heli Visualizer','YesNo','Question') -eq 'Yes'
}
function Get-Hash([byte[]]$bytes) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Read-Bytes([string]$path) { return ,([IO.File]::ReadAllBytes($path)) }
function Write-Atomic([string]$path,[byte[]]$bytes) {
    $tmp = $path + '.rfmm-' + [Guid]::NewGuid().ToString('N') + '.tmp'
    try {
        [IO.File]::WriteAllBytes($tmp,$bytes)
        if ([IO.File]::Exists($path)) {
            # Windows PowerShell 5.1 marshals a null string as an empty path;
            # use a valid temporary backup destination for atomic replacement.
            $previous = $tmp + '.previous'
            [IO.File]::Replace($tmp,$path,$previous)
            try { [IO.File]::Delete($previous) } catch { Write-Warning "Temporary replacement backup retained: $previous" }
        }
        else { [IO.File]::Move($tmp,$path) }
    } finally { if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) } }
}
function Get-Models([string]$root) {
    if (-not (Test-Path -LiteralPath $root -PathType Container)) { return $null }
    $paths = @($root,(Join-Path $root 'resources\models'),(Join-Path $root 'app.nw\resources\models'),(Join-Path $root 'public\resources\models'))
    foreach ($p in $paths) {
        if ((Test-Path -LiteralPath (Join-Path $p $names[0]) -PathType Leaf) -and (Test-Path -LiteralPath (Join-Path $p $names[1]) -PathType Leaf)) { return $p }
    }
    $queue = New-Object 'System.Collections.Generic.Queue[object]'
    $queue.Enqueue(@{path=$root;depth=0})
    $visited=0
    while ($queue.Count -gt 0 -and $visited -lt 140) {
        $item=$queue.Dequeue(); $visited++
        if ((Test-Path -LiteralPath (Join-Path $item.path $names[0]) -PathType Leaf) -and (Test-Path -LiteralPath (Join-Path $item.path $names[1]) -PathType Leaf)) { return $item.path }
        if ($item.depth -ge 5) { continue }
        foreach ($d in @(Get-ChildItem -LiteralPath $item.path -Directory -ErrorAction SilentlyContinue)) {
            if ($d.Name -in @('node_modules','locales','images','assets','swiftshader','libraries','cache') -or $d.Name.StartsWith('.') -or ($d.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }
            $queue.Enqueue(@{path=$d.FullName;depth=($item.depth+1)})
        }
    }
    return $null
}
function Detect-Install {
    $roots = New-Object 'System.Collections.Generic.List[string]'
    foreach ($base in @($env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA)) {
        if (-not $base) { continue }
        foreach ($name in @('Rotorflight Configurator','rotorflight-configurator','Programs\Rotorflight Configurator','Programs\rotorflight-configurator')) {
            $roots.Add((Join-Path $base $name))
        }
    }
    foreach ($key in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*','HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*')) {
        foreach ($entry in @(Get-ItemProperty $key -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like '*Rotorflight*' })) {
            if ($entry.InstallLocation) { $roots.Add($entry.InstallLocation.Trim('"')) }
        }
    }
    $matches=@()
    foreach ($root in ($roots | Select-Object -Unique)) {
        $p=Get-Models $root
        if ($p) { $matches+= $p }
    }
    $matches=@($matches | Select-Object -Unique)
    if ($matches.Count -eq 1) { return $matches[0] }
    return $null
}
function Load-Manifest([string]$dir) {
    $path=Join-Path $dir $manifestName
    if (-not (Test-Path -LiteralPath $path)) { return [pscustomobject]@{schema=1;files=[pscustomobject]@{}} }
    $m=[IO.File]::ReadAllText($path) | ConvertFrom-Json
    if ($m.schema -ne 1 -or $null -eq $m.files) { throw 'Unbekanntes Backup-Format.' }
    foreach ($prop in $m.files.PSObject.Properties) {
        if ($prop.Name -notin $names -or -not $prop.Value.original -or -not $prop.Value.originalHash -or -not $prop.Value.patchedHash) { throw 'Backup-Manifest ist beschädigt.' }
    }
    return $m
}
function Save-Manifest([string]$dir,$m) {
    Write-Atomic (Join-Path $dir $manifestName) ($utf8.GetBytes(($m | ConvertTo-Json -Depth 100 -Compress)))
}
function Read-Patch([string]$file) {
    if ((Get-Item -LiteralPath $file).Length -gt 240MB) { throw 'Patch-Datei zu gross.' }
    $p=[IO.File]::ReadAllText($file) | ConvertFrom-Json
    if ($p.schema -ne 1 -or -not $p.gltf -or -not $p.sha256) { throw 'Ungültiges RFModel-Format.' }
    $targets=@($p.targets)
    if ($targets.Count -lt 1 -or $targets.Count -gt 2 -or @($targets | Select-Object -Unique).Count -ne $targets.Count) { throw 'Ungültige Zieldateien.' }
    foreach ($n in $targets) { if ($n -cnotin $names) { throw 'Ungültiger Dateiname im Patch.' } }
    [byte[]]$bytes=[Convert]::FromBase64String($p.gltf)
    if ((Get-Hash $bytes) -cne $p.sha256) { throw 'Patch-Prüfsumme stimmt nicht.' }
    $doc=$utf8.GetString($bytes) | ConvertFrom-Json
    if ($doc.asset.version -ne '2.0' -or -not $doc.scenes -or -not $doc.meshes) { throw 'Kein gültiges glTF-2.0-Modell.' }
    foreach ($b in $doc.buffers) { if (-not ($b.uri -clike 'data:*')) { throw 'Patch enthält externe Geometrie.' } }
    foreach ($im in $doc.images) { if ($im.uri -and -not ($im.uri -clike 'data:*')) { throw 'Patch enthält externe Texturen.' } }
    return @{bytes=$bytes;targets=$targets;sha=$p.sha256;name=$p.name}
}
function Install-Patch([string]$dir,$patch) {
    $old=Load-Manifest $dir
    $m=($old | ConvertTo-Json -Depth 100 -Compress) | ConvertFrom-Json
    $previous=@{}; $done=New-Object 'System.Collections.Generic.List[string]'
    foreach ($n in $patch.targets) {
        $path=Join-Path $dir $n; [byte[]]$b=Read-Bytes $path; $h=Get-Hash $b; $previous[$n]=$b
        $rec=$old.files.PSObject.Properties[$n]
        if ($rec -and ($h -eq $rec.Value.patchedHash -or $h -eq $rec.Value.originalHash)) {
            if ((Get-Hash ([Convert]::FromBase64String($rec.Value.original))) -ne $rec.Value.originalHash) { throw "Original-Backup ist beschädigt: $n" }
            $m.files.PSObject.Properties[$n].Value.patchedHash=$patch.sha
        } else {
            $doc=$utf8.GetString($b) | ConvertFrom-Json
            if ($doc.asset.version -ne '2.0') { throw "Zieldatei ist kein glTF 2.0: $n" }
            $record=[pscustomobject]@{original=[Convert]::ToBase64String($b);originalHash=$h;patchedHash=$patch.sha}
            if ($rec) {
                $history=@($rec.Value.history | Where-Object { $_ }) + @([pscustomobject]@{original=$rec.Value.original;originalHash=$rec.Value.originalHash;patchedHash=$rec.Value.patchedHash})
                $record | Add-Member -NotePropertyName history -NotePropertyValue $history
            }
            $m.files | Add-Member -NotePropertyName $n -NotePropertyValue $record -Force
        }
    }
    Save-Manifest $dir $m
    try {
        foreach ($n in $patch.targets) {
            $done.Add($n); $path=Join-Path $dir $n
            Write-Atomic $path $patch.bytes
            if ((Get-Hash (Read-Bytes $path)) -ne $patch.sha) { throw "Schreibprüfung fehlgeschlagen: $n" }
        }
    } catch {
        $err=$_.Exception.Message; $rollback=$true
        foreach ($n in $done) { try { Write-Atomic (Join-Path $dir $n) $previous[$n] } catch { $rollback=$false } }
        if ($rollback) { Save-Manifest $dir $old }
        else { throw "Schreibfehler und unvollständige Rücksicherung. Backup behalten: $manifestName. $err" }
        throw $err
    }
}
function Restore-Original([string]$dir) {
    $m=Load-Manifest $dir
    $todo=@(); $previous=@{}; $done=New-Object 'System.Collections.Generic.List[string]'
    foreach ($n in $names) {
        $rec=$m.files.PSObject.Properties[$n]; if (-not $rec) { continue }
        $r=$rec.Value; $path=Join-Path $dir $n; [byte[]]$b=Read-Bytes $path; $h=Get-Hash $b
        if ($h -eq $r.originalHash) { continue }
        if ($h -ne $r.patchedHash) { throw "Datei extern geändert: $n. Eine neuere Rotorflight-Version wird nicht überschrieben." }
        [byte[]]$original=[Convert]::FromBase64String($r.original)
        if ((Get-Hash $original) -ne $r.originalHash) { throw "Backup beschädigt: $n" }
        $todo+=@(@{name=$n;bytes=$original;sha=$r.originalHash}); $previous[$n]=$b
    }
    try {
        foreach ($t in $todo) {
            $done.Add($t.name); $path=Join-Path $dir $t.name
            Write-Atomic $path $t.bytes
            if ((Get-Hash (Read-Bytes $path)) -ne $t.sha) { throw "Rücksicherung fehlgeschlagen: $($t.name)" }
        }
    } catch {
        foreach ($n in $done) { try { Write-Atomic (Join-Path $dir $n) $previous[$n] } catch {} }
        throw
    }
    return $todo.Count
}

if ($Action) {
    [Console]::OutputEncoding = $utf8
    try {
        if ($Action -eq 'Detect') { $p=Detect-Install; if ($p) { Write-Output $p }; exit 0 }
        if ($Action -eq 'Locate') { $p=Get-Models $ModelDir; if ($p) { Write-Output $p }; exit 0 }
        # Exact model directory only; never pass arbitrary commands or filenames.
        if (-not $ModelDir -or -not (Test-Path -LiteralPath (Join-Path $ModelDir $names[0]) -PathType Leaf) -or -not (Test-Path -LiteralPath (Join-Path $ModelDir $names[1]) -PathType Leaf)) { throw 'Rotorflight-Modellordner nicht erkannt.' }
        if ($Action -like 'Elevate*') {
            $childAction=$Action.Substring(7)
            $argsList=@('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',('"' + $PSCommandPath + '"'),'-Action',$childAction,'-ModelDir',('"' + $ModelDir.TrimEnd('\') + '"'))
            if ($childAction -eq 'Apply') { $argsList+=@('-PatchFile',('"' + $PatchFile + '"')) }
            $child=Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $argsList -Verb RunAs -WindowStyle Hidden -PassThru -Wait
            if ($child.ExitCode -ne 0) { throw 'Administrator-Patch fehlgeschlagen oder abgebrochen. Original-Backup bleibt erhalten.' }
        } elseif ($Action -eq 'Apply') { Install-Patch $ModelDir (Read-Patch $PatchFile) }
        elseif ($Action -eq 'Restore') { [void](Restore-Original $ModelDir) }
        exit 0
    } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }
}
if ($NoGui) { return }
$form=New-Object System.Windows.Forms.Form
$form.Text='Rotorflight Heli Visualizer – Windows-Patch-Assistent'
$form.Size=New-Object System.Drawing.Size(680,320)
$form.StartPosition='CenterScreen';$form.FormBorderStyle='FixedDialog';$form.MaximizeBox=$false
$form.Font=New-Object System.Drawing.Font('Segoe UI',10)
$font=New-Object System.Drawing.Font('Segoe UI',15,[System.Drawing.FontStyle]::Bold)
$title=New-Object System.Windows.Forms.Label;$title.Text='Rotorflight Desktop patchen';$title.Font=$font;$title.SetBounds(18,12,630,32);$form.Controls.Add($title)
$description=New-Object System.Windows.Forms.Label;$description.Text='Rotorflight vor dem Schreiben vollständig schliessen. Originaldateien werden automatisch gesichert.';$description.SetBounds(18,48,630,42);$form.Controls.Add($description)
$lbl=New-Object System.Windows.Forms.Label;$lbl.Text='Modelldateien / Installationsordner';$lbl.SetBounds(18,94,600,20);$form.Controls.Add($lbl)
$pathBox=New-Object System.Windows.Forms.TextBox;$pathBox.SetBounds(18,119,505,28);$form.Controls.Add($pathBox)
$browse=New-Object System.Windows.Forms.Button;$browse.Text='Auswählen';$browse.SetBounds(533,117,112,30);$form.Controls.Add($browse)
$browse.Add_Click({$d=New-Object System.Windows.Forms.FolderBrowserDialog;$d.Description='Rotorflight-Installationsordner oder resources/models auswählen';if ($d.ShowDialog() -eq 'OK') {$pathBox.Text=$d.SelectedPath};$d.Dispose()})
$apply=New-Object System.Windows.Forms.Button;$apply.Text='Patch-Datei wählen und anwenden';$apply.SetBounds(18,166,305,42);$form.Controls.Add($apply)
$restore=New-Object System.Windows.Forms.Button;$restore.Text='Original wiederherstellen';$restore.SetBounds(333,166,312,42);$form.Controls.Add($restore)
$status=New-Object System.Windows.Forms.Label;$status.Text='Bereit. Falls der Zugriff verweigert wird, den Assistenten als Administrator starten.';$status.SetBounds(18,222,630,48);$form.Controls.Add($status)
function Checked-Directory {
    if (Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like 'rotorflight-configurator*' }) { throw 'Rotorflight läuft noch. Bitte vollständig schliessen.' }
    $d=Get-Models ($pathBox.Text.Trim('" '))
    if (-not $d) { throw 'Kein Ordner mit bell_cw.gltf und bell_ccw.gltf gefunden. Entpackte Desktop-Installation wählen.' }
    return $d
}
function Report-Error($err) {
    $status.Text='Fehler – siehe Meldung.'
    [void][System.Windows.Forms.MessageBox]::Show(($err.Exception.Message + "`r`n`r`nBei fehlendem Schreibzugriff: Startdatei per Rechtsklick als Administrator ausführen."),'Rotorflight Heli Visualizer','OK','Error')
}
$apply.Add_Click({
    try {
        $dir=Checked-Directory
        $f=New-Object System.Windows.Forms.OpenFileDialog;$f.Filter='Rotorflight-Modellpatch (*.rfmodel)|*.rfmodel';$f.Title='Exportierte Patch-Datei wählen'
        if ($f.ShowDialog() -ne 'OK') {$f.Dispose();return}
        $patch=Read-Patch $f.FileName;$f.Dispose()
        if (-not (Confirm-Action ("Modell: " + $patch.name + "`r`nZiel: " + $dir + "`r`nDateien: " + ($patch.targets -join ', ') + "`r`n`r`nPatch anwenden?"))) {return}
        $status.Text='Schreibe und prüfe Modell...';$form.Refresh()
        Install-Patch $dir $patch
        $status.Text='Modell installiert und per SHA-256 geprüft. Rotorflight neu starten.'
        Show-Info $status.Text
    } catch { Report-Error $_ }
})
$restore.Add_Click({
    try {
        $dir=Checked-Directory
        if (-not (Confirm-Action ("Originalmodelle wiederherstellen?`r`n"+$dir))) {return}
        $count=Restore-Original $dir
        $status.Text="$count Originaldatei(en) wiederhergestellt. Rotorflight neu starten."
        Show-Info $status.Text
    } catch { Report-Error $_ }
})
try {$detected=Detect-Install;if ($detected) {$pathBox.Text=$detected;$status.Text='Rotorflight-Installation erkannt.'}}catch{}
[void]$form.ShowDialog()
$form.Dispose()
