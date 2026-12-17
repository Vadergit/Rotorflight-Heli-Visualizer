// macOS JavaScript for Automation (JXA); run with /usr/bin/osascript -l JavaScript.
// No third-party runtime, no sudo, no Gatekeeper changes.
"use strict";
var NAMES = ['bell_cw.gltf','bell_ccw.gltf'];
var MANIFEST = 'rfmm-backup.json';
var SCHEMA = 1;
var app;
var fm;
function quote(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }
function join(a,b) { return a.replace(/\/$/,'') + '/' + b; }
function dirname(p) { return p.slice(0,p.lastIndexOf('/')) || '/'; }
function basename(p) { return p.slice(p.lastIndexOf('/')+1); }
function shell(command) { return app.doShellScript(command); }
function exists(p) { return Boolean(fm.fileExistsAtPath($(p))); }
function canonical(p) { return ObjC.unwrap($(p).stringByStandardizingPath.stringByResolvingSymlinksInPath); }
function isDirectory(p) { try { shell('/bin/test -d '+quote(p)); return true; } catch(e) { return false; } }
function regular(p) { try { shell('/bin/test -f '+quote(p)+' && /bin/test ! -L '+quote(p)); return true; } catch(e) { return false; } }
function inside(path,root) { return canonical(path).indexOf(canonical(root)+'/')===0; }
function dataFromFile(p) {
    var d=$.NSData.dataWithContentsOfFile($(p));
    if (!d || d.isNil()) throw Error('Datei nicht lesbar: '+p);
    return d;
}
function dataFromB64(s) {
    if(typeof s!=='string' || !s.length) throw Error('Ungueltiger Base64-Inhalt.');
    var d=$.NSData.alloc.initWithBase64EncodedStringOptions($(s),0);
    if (!d || d.isNil()) throw Error('Base64-Daten sind beschaedigt.');
    return d;
}
function stringFromData(data) {
    var s=$.NSString.alloc.initWithDataEncoding(data,$.NSUTF8StringEncoding);
    if(!s || s.isNil()) throw Error('Datei ist nicht UTF-8.');
    return ObjC.unwrap(s);
}
function readText(p) { return stringFromData(dataFromFile(p)); }
function readB64(p) { return ObjC.unwrap(dataFromFile(p).base64EncodedStringWithOptions(0)); }
function writeData(p,data) {
    if(!data.writeToFileAtomically($(p),true)) throw Error('Schreiben fehlgeschlagen: '+p);
}
function writeText(p,s) { writeData(p,$(s).dataUsingEncoding($.NSUTF8StringEncoding)); }
function writeB64(p,s) { writeData(p,dataFromB64(s)); }
function hashFile(p) {
    var result=shell('/usr/bin/shasum -a 256 < '+quote(p)).split(/\s+/)[0];
    if(!/^[0-9a-f]{64}$/.test(result)) throw Error('SHA-256-Pruefung fehlgeschlagen.');
    return result;
}
function hashB64(b64,tmp) { var p=join(tmp,'check-bytes.tmp'); writeB64(p,b64); return hashFile(p); }
function validateGLTF(doc,embedded) {
    if(!doc || !doc.asset || doc.asset.version!=='2.0' || !Array.isArray(doc.scenes) || !doc.scenes.length) throw Error('Kein gueltiges glTF-2.0-Modell.');
    if(embedded) {
        if(!Array.isArray(doc.meshes) || !doc.meshes.length) throw Error('Patch enthaelt kein Mesh.');
        (doc.buffers||[]).forEach(function(b){if(typeof b.uri!=='string'||b.uri.indexOf('data:')!==0)throw Error('Externe Geometrie im Patch ist nicht erlaubt.');});
        (doc.images||[]).forEach(function(b){if(b.uri && (typeof b.uri!=='string'||b.uri.indexOf('data:')!==0))throw Error('Externe Texturen im Patch sind nicht erlaubt.');});
    }
}
function validatePatch(p,tmp) {
    if(!regular(p))throw Error('Patch-Datei nicht gefunden.');
    var size=Number(shell('/usr/bin/stat -f %z '+quote(p)));
    if(!isFinite(size)||size>240*1024*1024)throw Error('Patch-Datei zu gross.');
    var patch=JSON.parse(readText(p));
    if(patch.schema!==SCHEMA || !Array.isArray(patch.targets) || !patch.targets.length || patch.targets.length>2 ||
        patch.targets.some(function(n,i){return NAMES.indexOf(n)<0||patch.targets.indexOf(n)!==i;}) ||
        typeof patch.sha256!=='string'||!(/^[0-9a-f]{64}$/).test(patch.sha256)) throw Error('Ungueltiges RFModel-Format.');
    if(hashB64(patch.gltf,tmp)!==patch.sha256)throw Error('Patch-Pruefsumme stimmt nicht.');
    validateGLTF(JSON.parse(stringFromData(dataFromB64(patch.gltf))),true);
    return patch;
}
function validModelDir(dir,bundle) {
    if(!isDirectory(dir)||!inside(dir,bundle)) return false;
    return NAMES.every(function(n){var f=join(dir,n);return regular(f)&&inside(f,bundle);});
}
function findModels(bundle) {
    // Rotorflight's NW.js Desktop bundle normally has unpacked app.nw resources.
    // No arbitrary recursive search: never follow model symlinks outside the app.
    var paths=['Contents/Resources/app.nw/resources/models','Contents/Resources/app.nw/public/resources/models',
      'Contents/Resources/resources/models','Contents/Resources/models','resources/models'];
    for(var i=0;i<paths.length;i++){var p=join(bundle,paths[i]);if(validModelDir(p,bundle))return p;}
    throw Error('Keine frei zugaenglichen bell_cw.gltf und bell_ccw.gltf gefunden. Eine entpackte unterstützte Rotorflight-Desktop-App ist erforderlich.');
}
function loadManifest(dir) {
    var path=join(dir,MANIFEST);
    if(!exists(path))return {schema:SCHEMA,files:{}};
    if(!regular(path))throw Error('Backup ist keine regulaere Datei.');
    var m=JSON.parse(readText(path));
    if(m.schema!==SCHEMA||!m.files||typeof m.files!=='object'||Array.isArray(m.files))throw Error('Unbekanntes Backup-Format.');
    Object.keys(m.files).forEach(function(n){var r=m.files[n];if(NAMES.indexOf(n)<0||!r||typeof r.original!=='string'||
        !/^[0-9a-f]{64}$/.test(r.originalHash)||!(/^[0-9a-f]{64}$/).test(r.patchedHash))throw Error('Beschaedigtes Backup-Manifest.');});
    return m;
}
function applyPatch(dir,patch,tmp) {
    var m=loadManifest(dir);
    patch.targets.forEach(function(n){
        var f=join(dir,n),h=hashFile(f),r=m.files[n];
        if(r&&(h===r.patchedHash||h===r.originalHash)){
            if(hashB64(r.original,tmp)!==r.originalHash)throw Error('Original-Backup beschaedigt: '+n);
            r.patchedHash=patch.sha256;
        }else{
            validateGLTF(JSON.parse(readText(f)),false);
            var record={original:readB64(f),originalHash:h,patchedHash:patch.sha256};
            if(r) record.history=(r.history||[]).concat([{original:r.original,originalHash:r.originalHash,patchedHash:r.patchedHash}]);
            m.files[n]=record;
        }
    });
    writeText(join(dir,MANIFEST),JSON.stringify(m));
    patch.targets.forEach(function(n){var f=join(dir,n);writeB64(f,patch.gltf);if(hashFile(f)!==patch.sha256)throw Error('Schreibpruefung fehlgeschlagen: '+n);});
}
function restore(dir,tmp) {
    var m=loadManifest(dir),todo=[];
    if(!Object.keys(m.files).length)throw Error('Diese App-Kopie enthaelt kein Model-Backup.');
    NAMES.forEach(function(n){var r=m.files[n];if(!r)return;var f=join(dir,n),h=hashFile(f);
        if(h===r.originalHash)return;if(h!==r.patchedHash)throw Error('Datei wurde extern geaendert: '+n+'. Die neuere Version wird nicht ueberschrieben.');
        if(hashB64(r.original,tmp)!==r.originalHash)throw Error('Original-Backup beschaedigt: '+n);todo.push(n);
    });
    todo.forEach(function(n){var r=m.files[n],f=join(dir,n);writeB64(f,r.original);if(hashFile(f)!==r.originalHash)throw Error('Ruecksicherung fehlgeschlagen: '+n);});
    return todo.length;
}
function signCopy(bundle) {
    // Rotorflight 2.3.0 arm64 ships NW.js bundles with linker-only signatures.
    // Seal those bundles inside out, leaving vendor-signed components alone.
    var framework=bundle+'/Contents/Frameworks/nwjs Framework.framework';
    function sealLinkerBundle(path) {
        if (!inside(path,bundle)) throw Error('Ungültiger Bundle-Pfad: '+path);
        var info=shell('/usr/bin/codesign -dv '+quote(path)+' 2>&1');
        if (info.indexOf('linker-signed')!==-1)
            shell('/usr/bin/codesign --force --sign - --timestamp=none --preserve-metadata=entitlements,flags '+quote(path));
    }
    if (isDirectory(framework)) {
        var helpers=framework+'/Helpers';
        if (isDirectory(helpers)) {
            var files=ObjC.deepUnwrap(fm.contentsOfDirectoryAtPathError($(helpers),null));
            files.filter(function(name){return /^nwjs Helper.*[.]app$/.test(name);})
                 .forEach(function(name){sealLinkerBundle(helpers+'/'+name);});
        }
        sealLinkerBundle(framework);
    }
    var signed=true;
    try { shell('/usr/bin/codesign -d '+quote(bundle)); } catch(e) { signed=false; }
    var preserve=signed?' --preserve-metadata=entitlements,flags':'';
    shell('/usr/bin/codesign --force --sign - --timestamp=none'+preserve+' '+quote(bundle));
    shell('/usr/bin/codesign --verify --deep --strict '+quote(bundle));
}
function copyAndPatch(action,source,destination,patchPath) {
    if(action!=='apply'&&action!=='restore')throw Error('Unbekannte Aktion.');
    source=canonical(source);
    if(!/\.app$/i.test(source)||!isDirectory(source)||!regular(join(source,'Contents/Info.plist')))throw Error('Bitte eine macOS Rotorflight .app waehlen.');
    findModels(source); // Validate actual asset layout before making a large copy.
    var parent=canonical(dirname(destination)),name=basename(destination);
    if(!/\.app$/i.test(name)||!isDirectory(parent))throw Error('Ungueltiges Ziel fuer die App-Kopie.');
    destination=join(parent,name);
    if(exists(destination)||destination===source||inside(parent,source)||parent===source)throw Error('Ziel existiert bereits oder liegt in der Original-App. Bitte neuen Namen waehlen.');
    var temp=shell('/usr/bin/mktemp -d '+quote(join(parent,'.rhvisualizer.XXXXXX')));
    var stage=join(temp,name),finished=false;
    try{
        var patch=action==='apply'?validatePatch(patchPath,temp):null;
        shell('/usr/bin/ditto '+quote(source)+' '+quote(stage));
        var dir=findModels(stage),restored=0;
        if(action==='apply')applyPatch(dir,patch,temp);else restored=restore(dir,temp);
        signCopy(stage);
        if(exists(destination))throw Error('Ziel wurde inzwischen erstellt. Es wird nicht ueberschrieben.');
        // moveItemAtPath refuses to overwrite an existing destination (unlike mv).
        if(!fm.moveItemAtPathToPathError($(stage),$(destination),null))throw Error('Fertige App-Kopie konnte nicht verschoben werden.');
        finished=true;
        return {destination:destination,restored:restored,signature:'ad-hoc verified'};
    }finally{
        // Only remove the unique staging directory created by mktemp, no user files.
        try{shell('/bin/rm -rf '+quote(temp));}catch(cleanupError){}
    }
}
function pathChoice(p) { return String(p); }
function suggestedDestination(source,folder,restoreMode) {
    var base=basename(source).replace(/\.app$/i,'').replace(/ - (Custom|Restored)( \d+)?$/,'');
    var suffix=restoreMode?' - Restored':' - Custom',n=1,dest;
    do{dest=join(folder,base+suffix+(n===1?'':' '+n)+'.app');n++;}while(exists(dest));
    return dest;
}
function interactive() {
    var choice=app.displayDialog('Rotorflight Heli Visualizer\n\nNur eine separate App-Kopie wird verändert. Das offizielle Original bleibt unverändert. Bitte Rotorflight vor dem Patchen schliessen.',{buttons:['Abbrechen','Original kopieren','Modell installieren'],defaultButton:'Modell installieren',cancelButton:'Abbrechen'}).buttonReturned;
    var isRestore=choice==='Original kopieren';
    var patchPath=isRestore?null:pathChoice(app.chooseFile({withPrompt:'Exportierte .rfmodel-Patch-Datei auswählen'}));
    var source=pathChoice(app.chooseFile({withPrompt:isRestore?'Gepatchte Rotorflight-App auswählen':'Offizielle Rotorflight-App oder vorhandene Custom-App auswählen',ofType:['com.apple.application-bundle'],defaultLocation:Path('/Applications')}));
    var folder=pathChoice(app.chooseFolder({withPrompt:'Zielordner für die separate, beschreibbare App-Kopie auswählen (z. B. Schreibtisch)'}));
    var dest=suggestedDestination(source,folder,isRestore);
    app.displayDialog('Quelle:\n'+source+'\n\nNeue Kopie:\n'+dest+'\n\nDie Kopie wird lokal ad-hoc signiert. Sie ist danach nicht mehr durch den Rotorflight-Hersteller signiert/notarisiert. Gatekeeper wird nicht verändert.',{buttons:['Abbrechen','Kopie erstellen'],defaultButton:'Kopie erstellen',cancelButton:'Abbrechen'});
    var result=copyAndPatch(isRestore?'restore':'apply',source,dest,patchPath);
    app.displayDialog('App-Kopie erstellt und Code-Signatur technisch verifiziert.\n\n'+result.destination+'\n\nBitte mit der Kopie testen. macOS kann die Ausführung einer lokal signierten App je nach Sicherheitsrichtlinie blockieren.',{buttons:['OK'],defaultButton:'OK'});
    shell('/usr/bin/open -R '+quote(result.destination));
    return JSON.stringify(result);
}
function run(argv) {
    ObjC.import('Foundation');
    app=Application.currentApplication();app.includeStandardAdditions=true;
    fm=$.NSFileManager.defaultManager;
    // Explicit non-interactive interface for CI and advanced users.
    if(argv.length){
        if(argv[0]==='--apply'&&argv.length===4)return JSON.stringify(copyAndPatch('apply',argv[2],argv[3],argv[1]));
        if(argv[0]==='--restore'&&argv.length===3)return JSON.stringify(copyAndPatch('restore',argv[1],argv[2],null));
        throw Error('Usage: --apply patch.rfmodel source.app destination.app | --restore source.app destination.app');
    }
    try{return interactive();}
    catch(e){
        if(e.errorNumber===-128||String(e).indexOf('(-128)')>=0)return 'Abgebrochen.';
        app.displayDialog('Aktion fehlgeschlagen. Die Ausgangs-App wurde nicht verändert.\n\n'+String(e),{buttons:['OK'],defaultButton:'OK',withIcon:'stop'});
        throw e;
    }
}
