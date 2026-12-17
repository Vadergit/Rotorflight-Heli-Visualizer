const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('src/visualizer.js','utf8'),lib=fs.readFileSync('src/library.js','utf8'),html=fs.readFileSync('Rotorflight-Heli-Visualizer.html','utf8');
const catalogue=html.match(/<script type="application\/json" id="builtinCatalog">([\s\S]*?)<\/script>/)[1];
assert.ok(html.includes(lib.trim()));assert.ok(html.includes(src.trim()));
const memory=new Map();
const idb={
 open(){const req={result:{objectStoreNames:{contains:()=>true},close(){},transaction(){const tx={objectStore(){return {getAll(){const r={result:Array.from(memory.values()).map(x=>structuredClone(x))};queueMicrotask(()=>r.onsuccess?.());return r},put(item){memory.set(item.id,structuredClone(item));queueMicrotask(()=>tx.oncomplete?.())},delete(id){memory.delete(id);queueMicrotask(()=>tx.oncomplete?.())}}}};return tx}}};queueMicrotask(()=>req.onsuccess?.());return req}
};
function environment(indexedDB){
 const els=new Map(),drawing=new Proxy({}, {get(){return ()=>{}},set(){return true}});
 function make(){return {value:'',checked:false,textContent:'',className:'',children:[],classList:{toggle(){},remove(){},add(){}},addEventListener(){},click(){},clientWidth:900,clientHeight:520,width:900,height:520,getContext(){return drawing},setPointerCapture(){},appendChild(v){this.children.push(v)},replaceChildren(){this.children=[]}}}
 function el(id){if(!els.has(id)){const o=make();if(id==='scale')o.value='1';if(id==='autoScale')o.checked=true;if(id==='target')o.value='both';if(id==='pivot')o.value='center';if(id==='libraryFilter')o.value='all';if(id==='builtinCatalog')o.textContent=catalogue;els.set(id,o)}return els.get(id)}
 const document={getElementById:el,querySelectorAll:()=>[],createElement:make,body:make()};
 const ctx=vm.createContext({console,document,window:{showDirectoryPicker(){}},TextEncoder,TextDecoder,Uint8Array,Float32Array,DataView,File,Blob,URL,atob,btoa,structuredClone,crypto,DOMException,Map,Set,ResizeObserver:class{observe(){}},requestAnimationFrame(){},devicePixelRatio:1,navigator:{clipboard:{writeText(){}}},setTimeout,confirm:()=>true,indexedDB});
 vm.runInContext(src,ctx);vm.runInContext(lib,ctx);
 return {ctx,el,run:s=>vm.runInContext(s,ctx)};
}
(async()=>{
 let {ctx,el,run}=environment(idb);await new Promise(r=>setTimeout(r,0));assert(run('libraryState.ready'));assert(run('libraryState.persistent'));assert.equal(run('libraryState.catalog.length'),2);
 assert.equal(run("entries().filter(e=>matchesLibrary(e,'generic','all')).length"),1);
 await run("loadLibraryModel(libraryState.catalog.find(m=>m.id==='tron-7-0-elite'))");assert(run('state.custom.count')>70000);assert.equal(run('state.custom.doc.images.length'),4);assert.equal(run('state.custom.doc.nodes.filter(n=>n.extras?.rotorSweep).length'),2);assert.equal(run('state.custom.triangles.filter(t=>t.opacity===0.22).length'),256);assert.equal(run('state.custom.triangles.filter(t=>t.opacity===0.15).length'),192);assert(run('state.custom.doc.meshes.some(m=>m.name==="Actual TRON 7.0 ELITE canopy")'));assert(run('state.custom.triangles.some(t=>t.color[2]>.6&&t.color[0]<.1)'));assert.equal(run('state.custom.triangles.length'),run('state.custom.count'));assert(run('state.custom.count')<85000);assert.equal(run('state.custom.doc.asset.generator'),'Rotorflight Heli Visualizer — original TRON 7.0 ELITE assembly with canopy');assert.equal(el('target').value,'both');assert.equal(el('pivot').value,'original');
 const tronPatched=JSON.parse(new TextDecoder().decode(run('newGLTF()')));assert.equal(tronPatched.asset.generator,'Rotorflight Heli Visualizer — original TRON 7.0 ELITE assembly with canopy');assert.equal(tronPatched.materials.filter(m=>m.alphaMode==='BLEND').length,2);assert.equal(tronPatched.nodes.filter(n=>n.extras?.rotorSweep).length,2);
 await run("loadLibraryModel(libraryState.catalog.find(m=>m.id==='generic-demo'))");assert(run('state.custom.count')>100);assert.equal(el('pivot').value,'original');
 el('rx').value='15';el('ry').value='90';el('scale').value='1.25';el('tx').value='2';el('target').value='cw';
 await run("saveCurrentModel('My demo','My manufacturer')");assert.equal(run('libraryState.personal.length'),1);assert.equal(memory.size,1);
 const saved=run('libraryState.personal[0]');assert.equal(saved.preset.rotation[1],90);assert.equal(saved.preset.scale,1.25);assert.equal(saved.preset.target,'cw');assert.equal(saved.preset.position[0],2);
 let restored=environment(idb);await new Promise(r=>setTimeout(r,0));assert.equal(restored.run('libraryState.personal.length'),1);
 await restored.run('loadLibraryModel(libraryState.personal[0])');assert.equal(restored.el('ry').value,90);assert.equal(restored.el('target').value,'cw');
 // Export/import in portable format and regenerate IDs.
 const raw=JSON.stringify(run('libraryExportDocument()'));ctx.files=[new File([raw],'my.rflibrary')];await run('importLibraryFiles(files)');assert.equal(run('libraryState.personal.length'),2);assert.notEqual(run('libraryState.personal[0].id'),run('libraryState.personal[1].id'));
 // A baked patch is usable without re-applying scale and rotation.
 const patch=await run("async function tempPatch(){const bytes=newGLTF();return {schema:1,targets:targets(),gltf:base64(bytes),sha256:await hash(bytes),name:'Ready model'};}tempPatch()");
 ctx.files=[new File([JSON.stringify(patch)],'ready.rfmodel')];await run('importLibraryFiles(files)');assert.equal(run('libraryState.personal.length'),3);assert.equal(run('libraryState.personal[2].preset.autoScale'),false);assert.equal(run('libraryState.personal[2].preset.pivot'),'original');
 ctx.files=[new File([JSON.stringify({...patch,sha256:'bad'})],'bad.rfmodel')];await assert.rejects(run('importLibraryFiles(files)'),/Prüfsumme/);assert.equal(run('libraryState.personal.length'),3);
 // Invalid remote dependencies are refused before mutating the library.
 const bad=JSON.parse(raw);bad.models[0].doc.buffers[0].uri='https://example.invalid/file.bin';ctx.files=[new File([JSON.stringify(bad)],'bad.rflibrary')];await assert.rejects(run('importLibraryFiles(files)'),/eingebettete Geometrie/);
 await run('deletePersonal(libraryState.personal[0].id)');assert.equal(memory.size,2);
 let fallback=environment(undefined);await new Promise(r=>setTimeout(r,0));assert.equal(fallback.run('libraryState.persistent'),false);assert(fallback.el('libraryStorage').textContent.includes('Sitzung'));
 await fallback.run('loadLibraryModel(libraryState.catalog[0])');await fallback.run("saveCurrentModel('Temporary','')");assert.equal(fallback.run('libraryState.personal.length'),1);
 console.log('PASS: embedded catalogue, search, demo mesh, save/restore preset, IndexedDB adapter, import/export, patch validation, delete, session fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
