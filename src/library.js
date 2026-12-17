"use strict";
// Separate offline catalogue and personal presets. No network access.
const libraryState={catalog:[],personal:[],active:null,db:null,ready:false,persistent:false,importing:false};
const LIBRARY_SCHEMA=1,LIBRARY_LIMIT=50,LIBRARY_BYTES=240*1024*1024;
function libraryPreset(){
 return normalizePreset({target:$('target').value,autoScale:$('autoScale').checked,scale:val('scale'),rotation:['rx','ry','rz'].map(val),position:['tx','ty','tz'].map(val),pivot:$('pivot').value});
}
function normalizePreset(p){
 if(!p||!['both','cw','ccw'].includes(p.target)||typeof p.autoScale!=='boolean'||!Number.isFinite(p.scale)||p.scale<=0||p.scale>100000||!['center','original'].includes(p.pivot)||![p.rotation,p.position].every(a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e8)))throw Error('Ungültige Modelleinstellungen.');
 return {target:p.target,autoScale:p.autoScale,scale:p.scale,rotation:[...p.rotation],position:[...p.position],pivot:p.pivot};
}
function applyLibraryPreset(p){
 p=normalizePreset(p);$('target').value=p.target;$('autoScale').checked=p.autoScale;$('scale').value=p.scale;$('pivot').value=p.pivot;
 ['rx','ry','rz'].forEach((id,i)=>$(id).value=p.rotation[i]);['tx','ty','tz'].forEach((id,i)=>$(id).value=p.position[i]);
}
function validText(v,max,required=false){
 if(v===undefined&&!required)return '';if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('Ungültige Modell-Metadaten.');return v.trim();
}
function validateLibraryRecord(item){
 if(!item||typeof item!=='object'||Array.isArray(item))throw Error('Ungültiger Bibliothekseintrag.');
 const name=validText(item.name,100,true),manufacturer=validText(item.manufacturer,100),description=validText(item.description,500),author=validText(item.author,100),license=validText(item.license,250);
 if(typeof item.id!=='string'||!(/^[a-zA-Z0-9_-]{1,100}$/).test(item.id))throw Error('Ungültige Modell-ID.');
 const doc=item.doc;if(!doc||doc.asset?.version!=='2.0'||!Array.isArray(doc.scenes)||!Array.isArray(doc.meshes)||!Array.isArray(doc.nodes))throw Error('Das Bibliotheksmodell ist kein glTF 2.0.');
 for(const b of doc.buffers||[])if(typeof b.uri!=='string'||!b.uri.startsWith('data:'))throw Error('Bibliotheksmodelle müssen eingebettete Geometrie haben.');
 for(const im of doc.images||[])if(im.uri&&(!im.uri.startsWith('data:')))throw Error('Bibliotheksmodelle müssen eingebettete Texturen haben.');
 return {id:item.id,name,manufacturer,description,author,license,doc,preset:normalizePreset(item.preset)};
}
function localId(){return 'local-'+(crypto.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))}
function entries(){return [...libraryState.catalog.map(item=>({item,source:'catalog'})),...libraryState.personal.map(item=>({item,source:'personal'}))]}
function matchesLibrary(entry,search,filter){
 return (filter==='all'||entry.source===filter)&&[entry.item.name,entry.item.manufacturer,entry.item.description,entry.item.author].join(' ').toLowerCase().includes(search.trim().toLowerCase());
}
function renderLibrary(){
 const list=$('libraryList');if(!list||typeof list.replaceChildren!=='function')return;
 const filter=$('libraryFilter').value||'all',search=$('librarySearch').value||'',all=entries(),shown=all.filter(e=>matchesLibrary(e,search,filter));
 $('libraryCount').textContent=all.length+' '+(all.length===1?'Modell':'Modelle');list.replaceChildren();
 if(!shown.length){const p=document.createElement('p');p.className='hint';p.textContent=filter==='personal'&&!search?'Noch keine eigenen Modelle gespeichert. Importiere ein Modell und speichere es hier.':'Keine passenden Modelle gefunden.';list.appendChild(p);return}
 for(const e of shown){
  const {item,source}=e,card=document.createElement('div');card.className='library-card'+(libraryState.active===item.id?' selected':'');
  const meta=document.createElement('div');meta.className='meta';const h=document.createElement('strong');h.textContent=item.name;meta.appendChild(h);
  const desc=document.createElement('p');desc.textContent=[item.manufacturer,source==='catalog'?'Mitgeliefert':'Meine Modelle',item.preset.target==='both'?'CW / CCW':item.preset.target.toUpperCase()].filter(Boolean).join(' · ');meta.appendChild(desc);
  if(item.description){const d=document.createElement('p');d.textContent=item.description;meta.appendChild(d)}
  card.appendChild(meta);
  const load=document.createElement('button');load.type='button';load.textContent=libraryState.active===item.id?'Erneut laden':'Auswählen';load.className=libraryState.active===item.id?'quiet':'primary';load.disabled=state.busy||libraryState.importing;load.onclick=run(async()=>loadLibraryModel(item));card.appendChild(load);
  if(source==='personal'){const del=document.createElement('button');del.type='button';del.textContent='Entfernen';del.className='quiet danger';del.disabled=state.busy||libraryState.importing;del.onclick=run(async()=>{if(confirm('Gespeichertes Modell „'+item.name+'“ aus der persönlichen Bibliothek entfernen?'))await deletePersonal(item.id)});card.appendChild(del)}
  list.appendChild(card)
 }
}
function refreshLibraryButtons(){
 if(!$('librarySave'))return;
 const blocked=state.busy||libraryState.importing||!libraryState.ready;
 $('librarySave').disabled=blocked||!state.custom;$('libraryImport').disabled=blocked;$('libraryExport').disabled=blocked||!libraryState.personal.length;renderLibrary();
}
function libraryOnExternalImport(){libraryState.active=null;$('libraryName').value=(state.custom?.name||'').replace(/\.[^.]+$/,'').slice(0,100);$('libraryManufacturer').value='';renderLibrary()}
async function loadLibraryModel(raw){
 const item=validateLibraryRecord(raw),doc=structuredClone(item.doc);
 await embed(doc,null,async()=>{throw Error('Externe Bibliotheksressource nicht erlaubt.')});
 const model=preview(doc);model.name=item.name;state.custom=model;state.view='custom';applyLibraryPreset(item.preset);libraryState.active=item.id;
 $('libraryName').value=item.name;$('libraryManufacturer').value=item.manufacturer;$('fileInfo').textContent=item.name+' · '+model.count.toLocaleString('de-CH')+' Dreiecke';log('Bibliotheksmodell ausgewählt: '+item.name);refresh();
}
function openLibraryDB(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(Error('Lokaler Browser-Speicher nicht verfügbar.'));return}
  const request=indexedDB.open('rotorflight-heli-visualizer-library',1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('models'))db.createObjectStore('models',{keyPath:'id'})};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||Error('Bibliothek konnte nicht geöffnet werden.'));request.onblocked=()=>reject(Error('Bibliothek ist in einem anderen Fenster blockiert.'));
 });
}
function dbGetAll(db){return new Promise((resolve,reject)=>{const tx=db.transaction('models','readonly'),request=tx.objectStore('models').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);tx.onabort=()=>reject(tx.error)})}
function dbChange(db,items,remove=false){return new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite'),store=tx.objectStore('models');for(const item of items)remove?store.delete(item):store.put(item);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Bibliothek konnte nicht gespeichert werden.'))})}
async function persistPersonal(items,remove=false){
 if(!libraryState.db)return;
 try{await dbChange(libraryState.db,items,remove)}catch(e){libraryState.persistent=false;libraryState.db.close();libraryState.db=null;storageStatus();log('Browser-Speicher nicht beschreibbar. Bibliothek bitte exportieren: '+(e?.message||e))}
}
function storageStatus(){$('libraryStorage').textContent=libraryState.persistent?'Eigene Modelle sind in diesem Browser gespeichert. Exportiere ein Backup, wenn du den Computer oder die Version wechselst.':'Nur für diese Sitzung gespeichert. Bitte die Bibliothek exportieren, damit die Modelle erhalten bleiben.'}
async function initLibrary(){
 try{const raw=JSON.parse($('builtinCatalog').textContent||'{"schema":1,"models":[]}');if(raw.schema!==LIBRARY_SCHEMA||!Array.isArray(raw.models))throw Error('Ungültiger Modellkatalog.');libraryState.catalog=raw.models.map(validateLibraryRecord)}catch(e){log('Mitgelieferter Modellkatalog nicht lesbar: '+e.message)}
 try{libraryState.db=await openLibraryDB();const items=await dbGetAll(libraryState.db);libraryState.personal=items.map(validateLibraryRecord);libraryState.persistent=true}
 catch(e){if(libraryState.db)libraryState.db.close();libraryState.db=null;libraryState.persistent=false}
 finally{libraryState.ready=true;storageStatus();refreshLibraryButtons()}
}
async function saveCurrentModel(name,manufacturer){
 if(!state.custom)throw Error('Kein Modell geladen.');
 if(libraryState.personal.length>=LIBRARY_LIMIT)throw Error('Maximal '+LIBRARY_LIMIT+' eigene Modelle. Bitte vorhandene Modelle exportieren und entfernen.');
 const item=validateLibraryRecord({id:localId(),name,manufacturer,description:'',author:'',license:'',doc:structuredClone(state.custom.doc),preset:libraryPreset()});
 if(enc.encode(JSON.stringify(item)).length>LIBRARY_BYTES)throw Error('Modell ist zu gross für die Bibliothek.');
 await persistPersonal([item]);libraryState.personal.push(item);libraryState.active=item.id;log('Modell in persönlicher Bibliothek gespeichert: '+item.name);refreshLibraryButtons();return item;
}
async function deletePersonal(id){
 if(!libraryState.personal.some(x=>x.id===id))throw Error('Modell nicht gefunden.');
 await persistPersonal([id],true);libraryState.personal=libraryState.personal.filter(x=>x.id!==id);if(libraryState.active===id)libraryState.active=null;refreshLibraryButtons();log('Modell aus Bibliothek entfernt.');
}
function libraryExportDocument(){return {schema:LIBRARY_SCHEMA,kind:'rotorflight-heli-library',models:structuredClone(libraryState.personal)}}
async function parseLibraryFile(file){
 if(file.size>LIBRARY_BYTES)throw Error('Bibliotheksdatei ist grösser als 240 MB.');
 const raw=JSON.parse(await file.text());
 if(raw.schema!==LIBRARY_SCHEMA)throw Error('Nicht unterstützte Bibliotheksversion.');
 if(raw.kind==='rotorflight-heli-library'){
  if(!Array.isArray(raw.models)||!raw.models.length||raw.models.length>LIBRARY_LIMIT)throw Error('Ungültige oder leere Bibliothek.');
  return raw.models.map(x=>validateLibraryRecord({...x,id:localId()}));
 }
 // Support the existing ready-to-install .rfmodel patch format without re-scaling.
 if(!Array.isArray(raw.targets)||raw.targets.length<1||raw.targets.length>2||new Set(raw.targets).size!==raw.targets.length||raw.targets.some(x=>!NAMES.includes(x))||typeof raw.gltf!=='string'||typeof raw.sha256!=='string')throw Error('Keine gültige .rflibrary- oder .rfmodel-Datei.');
 const bytes=unbase64(raw.gltf);if(await hash(bytes)!==raw.sha256)throw Error('Patch-Prüfsumme stimmt nicht.');
 const doc=JSON.parse(dec.decode(bytes)),name=String(raw.name||file.name).replace(/\.[^.]+$/,'').slice(0,100);
 return [validateLibraryRecord({id:localId(),name,manufacturer:'',doc,preset:{target:raw.targets.length===2?'both':raw.targets[0]===NAMES[0]?'cw':'ccw',autoScale:false,scale:1,rotation:[0,0,0],position:[0,0,0],pivot:'original'}})];
}
async function importLibraryFiles(files){
 if(!files.length)return;
 if(files.reduce((n,f)=>n+f.size,0)>LIBRARY_BYTES)throw Error('Bibliotheksimport ist grösser als 240 MB.');
 let items=[];for(const file of files)items.push(...await parseLibraryFile(file));
 if(libraryState.personal.length+items.length>LIBRARY_LIMIT)throw Error('Maximal '+LIBRARY_LIMIT+' eigene Modelle.');
 // Validate each mesh and all self-contained resources before changing the library.
 for(const item of items){const d=structuredClone(item.doc);await embed(d,null,async()=>{throw Error('Externe Bibliotheksressourcen sind nicht erlaubt.')});preview(d);item.doc=d;}
 await persistPersonal(items);libraryState.personal.push(...items);log(items.length+' Modell(e) in persönliche Bibliothek importiert.');refreshLibraryButtons();
}
$('librarySearch').addEventListener('input',renderLibrary);$('libraryFilter').addEventListener('change',renderLibrary);
$('librarySave').onclick=run(async()=>saveCurrentModel($('libraryName').value,$('libraryManufacturer').value));
$('libraryExport').onclick=run(async()=>{const json=JSON.stringify(libraryExportDocument());if(enc.encode(json).length>LIBRARY_BYTES)throw Error('Bibliothek ist grösser als 240 MB. Bitte Modelle einzeln exportieren.');download('Rotorflight-Heli-Library.rflibrary',json,'application/json');log('Persönliche Bibliothek exportiert.');});
$('libraryImport').onclick=()=>$('libraryFiles').click();$('libraryFiles').onchange=run(async()=>{const input=$('libraryFiles');try{await importLibraryFiles(Array.from(input.files))}finally{input.value=''}});
initLibrary();
