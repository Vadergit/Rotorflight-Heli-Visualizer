'use strict';
const fs=require('node:fs/promises'), path=require('node:path'), crypto=require('node:crypto');
const NAMES=['bell_cw.gltf','bell_ccw.gltf'], MANIFEST='rfmm-backup.json', MAX=240*1024*1024;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function regular(p){try{const s=await fs.lstat(p);return s.isFile()&&!s.isSymbolicLink()}catch{return false}}
async function read(p,max=MAX){if(!await regular(p))throw Error('Datei fehlt oder ist kein reguläres Modell: '+path.basename(p));if((await fs.stat(p)).size>max)throw Error('Datei zu gross: '+path.basename(p));return fs.readFile(p)}
async function modelDir(root,platform=process.platform){
 const variants=platform==='darwin'?['Contents/Resources/app.nw/resources/models','Contents/Resources/app.nw/public/resources/models','Contents/Resources/resources/models','Contents/Resources/models','resources/models']:['','resources/models','app.nw/resources/models','app.nw/public/resources/models','public/resources/models'];
 for(const rel of variants){const p=path.join(root,rel);if(await regular(path.join(p,NAMES[0]))&&await regular(path.join(p,NAMES[1])))return fs.realpath(p)}
 return null;
}
async function macCandidates(home,applications='/Applications'){
 const out=[];for(const base of [applications,path.join(home,'Applications')]){
  let files;try{files=await fs.readdir(base)}catch{continue}
  for(const f of files)if(/^rotorflight.*\.app$/i.test(f)&&! / - (Custom|Restored)( \d+)?\.app$/i.test(f)){const p=path.join(base,f);if(await modelDir(p,'darwin'))out.push(p)}
 }return out;
}
async function manifest(dir){
 const p=path.join(dir,MANIFEST);let raw;try{await fs.lstat(p)}catch(e){if(e.code==='ENOENT')return {schema:1,files:{}};throw e}
 raw=JSON.parse(await read(p));if(raw.schema!==1||!raw.files||typeof raw.files!=='object'||Array.isArray(raw.files))throw Error('Backup-Manifest beschädigt.');
 for(const [n,r] of Object.entries(raw.files)){if(!NAMES.includes(n)||typeof r.original!=='string'||! /^[a-f0-9]{64}$/.test(r.originalHash)||! /^[a-f0-9]{64}$/.test(r.patchedHash)||hash(Buffer.from(r.original,'base64'))!==r.originalHash)throw Error('Original-Backup beschädigt: '+n)}
 return raw;
}
async function inspect(dir){
 const m=await manifest(dir);let patched=0,changed=0,ref;
 for(const n of NAMES){const b=await read(path.join(dir,n)),h=hash(b),r=m.files[n];if(r){if(h===r.patchedHash&&h!==r.originalHash)patched++;else if(h!==r.originalHash)changed++}
  if(n===NAMES[0])ref=r&&h===r.patchedHash?Buffer.from(r.original,'base64'):b;
 }
 let doc=null,referenceError=null;
 try{
  doc=JSON.parse(ref);if(doc.asset?.version!=='2.0')throw Error('Kein glTF 2.0.');
  for(const x of [...(doc.buffers||[]),...(doc.images||[])]){
   if(!x.uri||x.uri.startsWith('data:'))continue;
   const uri=decodeURIComponent(x.uri);if(/[:\\?#]/.test(uri)||uri.startsWith('/')||uri.split('/').includes('..'))throw Error('Ungültige Referenzressource.');
   const file=await fs.realpath(path.resolve(dir,uri));const rel=path.relative(await fs.realpath(dir),file);
   if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Referenzressource ausserhalb des Modellordners.');
   const ext=path.extname(file).toLowerCase(),mime={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'}[ext]||'application/octet-stream';
   x.uri='data:'+mime+';base64,'+(await read(file)).toString('base64');
  }
 }catch(e){doc=null;referenceError=e.message}
 return {patched,changed,canRestore:patched>0&&!changed,reference:doc,referenceError};
}
function validatePatch(p){
 if(!p||p.schema!==1||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>2||new Set(p.targets).size!==p.targets.length||!p.targets.every(n=>NAMES.includes(n))||typeof p.gltf!=='string'||p.gltf.length>MAX||typeof p.sha256!=='string')throw Error('Ungültiger Patch.');
 const bytes=Buffer.from(p.gltf,'base64');if(hash(bytes)!==p.sha256)throw Error('Patch-Prüfsumme stimmt nicht.');
 const j=JSON.parse(bytes);if(j.asset?.version!=='2.0'||!Array.isArray(j.scenes)||!Array.isArray(j.meshes)||!Array.isArray(j.nodes))throw Error('Ungültiges glTF.');
 for(const b of j.buffers||[])if(typeof b.uri!=='string'||!b.uri.startsWith('data:'))throw Error('Externe Geometrie nicht erlaubt.');
 for(const i of j.images||[])if(i.uri&&!i.uri.startsWith('data:'))throw Error('Externe Texturen nicht erlaubt.');
 return {schema:1,targets:p.targets,gltf:p.gltf,sha256:p.sha256,name:String(p.name||'Modell').slice(0,100)};
}
async function winExecutable(dir){
 let p=dir;for(let i=0;i<6;i++){for(const n of ['rotorflight-configurator.exe','Rotorflight Configurator.exe','rotorflight.exe','nw.exe']){const f=path.join(p,n);if(await regular(f))return f}const next=path.dirname(p);if(next===p)break;p=next}return null;
}
async function canWrite(dir){const p=path.join(dir,'.rfhv-'+crypto.randomUUID()+'.tmp');try{await fs.writeFile(p,'',{flag:'wx'});await fs.unlink(p);return true}catch(e){if(['EACCES','EPERM','EROFS'].includes(e.code))return false;throw e}}
async function customDestination(source,folder){const base=path.basename(source,'.app').replace(/ - (Custom|Restored)( \d+)?$/,'');await fs.mkdir(folder,{recursive:true});for(let n=1;n<1000;n++){const p=path.join(folder,base+' - Custom'+(n===1?'':' '+n)+'.app');try{await fs.lstat(p)}catch(e){if(e.code==='ENOENT')return p;throw e}}throw Error('Zu viele Custom-App-Kopien.')}
module.exports={NAMES,hash,modelDir,macCandidates,inspect,validatePatch,winExecutable,canWrite,customDestination,regular};

// Only for writable NW.js bundles whose resources are not sealed.
async function directModels(dir,patch=null){
 const m=await manifest(dir), before=new Map(), after=new Map();
 const backup=path.join(dir,MANIFEST);
 const old=await regular(backup)?await read(backup):null;
 if(patch)patch=validatePatch(patch);
 for(const n of NAMES){
  const file=path.join(dir,n), bytes=await read(file), h=hash(bytes), r=m.files[n];
  if(r&&h!==r.originalHash&&h!==r.patchedHash)throw Error('Extern geändert: '+n);
  if(patch?!patch.targets.includes(n):!r)continue;
  before.set(file,bytes);
  if(patch){
   m.files[n]={original:r?r.original:bytes.toString('base64'),originalHash:r?r.originalHash:h,patchedHash:patch.sha256};
   after.set(file,Buffer.from(patch.gltf,'base64'));
  }else after.set(file,Buffer.from(r.original,'base64'));
 }
 const temp=await fs.mkdtemp(path.join(dir,'.rfhv-'));
 async function replace(file,bytes){
  const stage=path.join(temp,path.basename(file));
  await fs.writeFile(stage,bytes);
  await fs.rename(stage,file);
 }
 const written=[];
 try{
  if(patch)await replace(backup,Buffer.from(JSON.stringify(m)));
  for(const [file,bytes] of after){
   if(!(await read(file)).equals(before.get(file)))throw Error('Modell wurde zwischenzeitlich geändert.');
   await replace(file,bytes);written.push(file);
   if(!(await read(file)).equals(bytes))throw Error('Schreibprüfung fehlgeschlagen.');
  }
  if(!patch&&old)await fs.unlink(backup);
 }catch(e){
  for(const file of written)await replace(file,before.get(file));
  if(patch){if(old)await replace(backup,old);else await fs.rm(backup,{force:true})}
  throw e;
 }finally{await fs.rm(temp,{recursive:true,force:true})}
}
module.exports.directModels=directModels;
