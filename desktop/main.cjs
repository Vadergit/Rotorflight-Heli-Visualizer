'use strict';
const {app,BrowserWindow,ipcMain,dialog,shell,Menu}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),{pathToFileURL}=require('node:url');
const core=require('./core.cjs'), exec=promisify(execFile);
const mac=process.platform==='darwin',win=process.platform==='win32', page=path.join(__dirname,'index.html');
let window,selected=null,busy=false;
const helper=n=>app.isPackaged?path.join(process.resourcesPath,'helpers',n):path.join(__dirname,'..',n==='macos-assistant.js'?'src/'+n:n);
const psPath=()=>path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
async function ps(action,dir,file){
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',helper('Windows-Patch-Assistant.ps1'),'-Action',action];
 if(dir)args.push('-ModelDir',dir);if(file)args.push('-PatchFile',file);
 const {stdout}=await exec(psPath(),args,{windowsHide:true,timeout:300000,maxBuffer:1024*1024,encoding:'utf8'});
 return stdout.trim();
}
const settingsFile=()=>path.join(app.getPath('userData'),'installation.json');
async function saved(){try{return JSON.parse(await fs.readFile(settingsFile(),'utf8'))}catch{return {}}}
async function save(){if(!selected)return;try{await fs.mkdir(app.getPath('userData'),{recursive:true});await fs.writeFile(settingsFile(),JSON.stringify({source:selected.source,custom:selected.custom||null}),'utf8')}catch{/* selection is still valid for this session */}}
async function directAvailable(source,dir){
 if(!mac||!dir.startsWith((await fs.realpath(source))+'/Contents/Resources/'))return false;
 try{
  const {stderr}=await exec('/usr/bin/codesign',['-dv',source],{env:{...process.env,LC_ALL:'C'}});
  return stderr.includes('linker-signed')&&stderr.includes('Sealed Resources=none')&&await core.canWrite(dir);
 }catch{return false}
}
async function openSelection(source,custom=null){
 if(mac&&!source.toLowerCase().endsWith('.app'))throw Error('Bitte die Rotorflight .app auswählen.');
 const dir=await core.modelDir(source,process.platform)||(win?await ps('Locate',source):null);
 if(!dir)throw Error('Keine unterstützten Rotorflight-Modelldateien gefunden. Bitte die offizielle Desktop-Installation auswählen.');
 const real=await fs.realpath(dir);if(!await core.NAMES.reduce(async (ok,n)=>await ok&&await core.regular(path.join(real,n)),Promise.resolve(true)))throw Error('Modelldateien fehlen.');
 const exe=win?await core.winExecutable(real):null;
 // Only accept a persisted custom app in our own destination folder, with the expected name.
 if(mac&&custom){const folder=path.join(os.homedir(),'Applications');if(path.dirname(custom)!==folder||! / - Custom( \d+)?\.app$/i.test(custom)||!await core.modelDir(custom,'darwin'))custom=null}
 const direct=await directAvailable(source,real);
 if(direct)custom=null;
 if(mac&&!direct){const original=await core.inspect(real);if(original.patched||original.changed)throw Error('Bitte die unveränderte offizielle Rotorflight-App auswählen, nicht eine bereits gepatchte Kopie.');}
 selected={source,dir:real,exe,custom,direct};await save();return status();
}
async function status(){
 if(!selected)return null;
 const result=await core.inspect(selected.dir);
 return {...result,direct:selected.direct,path:selected.source,modelsPath:selected.dir,customPath:selected.custom||null,
   canRestore:mac?!!selected.custom||result.canRestore:result.canRestore,canLaunch:mac||!!selected.exe};
}
async function discover(){
 if(!win&&!mac)throw Error('Diese Desktop-Version unterstützt Windows und macOS.');
 const old=await saved();if(typeof old.source==='string'){try{return await openSelection(old.source,typeof old.custom==='string'?old.custom:null)}catch{}}
 if(win){const p=await ps('Detect');if(p)return openSelection(p)}
 else {const candidates=await core.macCandidates(os.homedir());if(candidates.length===1)return openSelection(candidates[0])}
 return null;
}
async function choose(){
 const res=await dialog.showOpenDialog(window,{title:'Rotorflight Configurator auswählen',defaultPath:mac?'/Applications':process.env.ProgramFiles,properties:mac?['openFile','openDirectory']:['openDirectory'],...(mac?{filters:[{name:'macOS-App',extensions:['app']}]}:{})});
 if(res.canceled||!res.filePaths.length)return status();
 return openSelection(res.filePaths[0]);
}
async function confirmAction(restore=false){
 const detail=selected.direct?(restore?'Die gesicherten Originalmodelle werden direkt in Rotorflight wiederhergestellt.':'Die Modelle werden direkt in '+selected.source+' ersetzt. Die Originalmodelle werden gesichert.'):mac?(restore?'Die offizielle App bleibt unverändert. Die Custom-App wird nicht gelöscht.':'Eine separate Rotorflight-App wird in deinem Benutzerordner „Applications“ erstellt. Sie wird lokal signiert; die offizielle App bleibt unverändert.'):'Nur die visuellen glTF-Dateien werden '+(restore?'wiederhergestellt.':'ersetzt. Originaldateien werden gesichert. Bei geschütztem Installationsordner erscheint eine Windows-Berechtigungsabfrage.');
 const r=await dialog.showMessageBox(window,{type:'question',title:'Rotorflight Heli Visualizer',message:'Rotorflight zuerst vollständig schliessen.',detail,buttons:['Abbrechen',restore?'Original wiederherstellen':'Modell installieren'],defaultId:1,cancelId:0});
 return r.response===1;
}
async function apply(patch){
 if(!selected)throw Error('Rotorflight zuerst auswählen.');
 const p=core.validatePatch(patch);if(!await confirmAction())return {cancelled:true};
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rfhv-'));
 try{
  const file=path.join(temp,'model.rfmodel');await fs.writeFile(file,JSON.stringify(p),{mode:0o600,flag:'wx'});
  if(win){const elevated=!await core.canWrite(selected.dir);await ps(elevated?'ElevateApply':'Apply',selected.dir,file)}
  else if(selected.direct){
   if(!await directAvailable(selected.source,selected.dir))throw Error('Installation geändert. Bitte neu auswählen.');
   await core.directModels(selected.dir,p);
  }else{
   const destination=await core.customDestination(selected.source,path.join(os.homedir(),'Applications'));
   await exec('/usr/bin/osascript',['-l','JavaScript',helper('macos-assistant.js'),'--apply',file,selected.source,destination],{timeout:300000,maxBuffer:1024*1024});
   if(!await core.modelDir(destination,'darwin'))throw Error('Custom-App wurde nicht korrekt erstellt.');
   selected.custom=destination;await save();
  }
  return {installation:await status(),message:mac&&!selected.direct?'Custom-App erstellt. Du kannst Rotorflight jetzt starten.':'Modell installiert. Original gesichert und Prüfsumme verifiziert.'};
 }finally{await fs.rm(temp,{recursive:true,force:true})}
}
async function restore(){
 if(!selected)throw Error('Rotorflight zuerst auswählen.');if(!await confirmAction(true))return {cancelled:true};
 if(win){await ps(await core.canWrite(selected.dir)?'Restore':'ElevateRestore',selected.dir)}
 else if(selected.direct){
  if(!await directAvailable(selected.source,selected.dir))throw Error('Installation geändert. Bitte neu auswählen.');
  await core.directModels(selected.dir);
 }else {selected.custom=null;await save()}
 return {installation:await status(),message:mac&&!selected.direct?'Original wieder ausgewählt. Die separate Custom-App bleibt erhalten.':'Originalmodelle wiederhergestellt.'};
}
async function launch(){
 if(!selected)throw Error('Rotorflight zuerst auswählen.');
 const target=mac?selected.custom||selected.source:selected.exe;if(!target)throw Error('Rotorflight-Programmdatei nicht gefunden.');
 const result=await shell.openPath(target);if(result)throw Error(result);return true;
}
const handlers={discover,choose,inspect:status,apply,restore,launch};
for(const [name,fn] of Object.entries(handlers))ipcMain.handle('rf:'+name,async(event,...args)=>{
 if(!window||event.sender!==window.webContents||event.senderFrame?.url!==pathToFileURL(page).href)throw Error('Nicht erlaubte Anfrage.');
 if(busy)throw Error('Eine Aktion läuft bereits.');busy=true;try{return await fn(...args)}catch(e){throw Error(String(e.stderr||e.message||e).trim().slice(0,2000))}finally{busy=false}
});
function create(){
 window=new BrowserWindow({width:1260,height:850,minWidth:820,minHeight:620,backgroundColor:'#17191c',title:'Rotorflight Heli Visualizer',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 window.webContents.on('will-navigate',e=>e.preventDefault());
 window.webContents.session.setPermissionRequestHandler((_wc,permission,cb)=>cb(permission==='clipboard-sanitized-write'));
 window.webContents.session.setPermissionCheckHandler((_wc,permission)=>permission==='clipboard-sanitized-write');
 if(!mac)Menu.setApplicationMenu(null);
 window.loadFile(page);
 window.on('closed',()=>window=null);
}
if(!app.requestSingleInstanceLock())app.quit();else{
 app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus()}});
 app.whenReady().then(create);
 app.on('activate',()=>{if(!window)create()});
 app.on('window-all-closed',()=>{if(!mac)app.quit()});
}
