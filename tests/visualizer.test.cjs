const fs=require('node:fs/promises'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const drawing=new Proxy({}, {get(){return ()=>{}},set(){return true}});
const src=require('fs').readFileSync('src/visualizer.js','utf8');
const html=require('fs').readFileSync('Rotorflight-Heli-Visualizer.html','utf8');assert.ok(html.includes(src.trim()));
const els=new Map();let nativeCanvas={getContext:()=>drawing};function el(id){if(!els.has(id)){let elem={value:'0',checked:false,textContent:'',className:'',classList:{toggle(){},remove(){},add(){}},addEventListener(){},click(){},clientWidth:900,clientHeight:520,width:900,height:520,getContext(){return nativeCanvas.getContext('2d')},setPointerCapture(){}};if(id==='scale')elem.value='1';if(id==='autoScale')elem.checked=true;if(id==='target')elem.value='both';if(id==='pivot')elem.value='center';els.set(id,elem)}return els.get(id)}
const document={getElementById:el,querySelectorAll:()=>[],createElement:()=>({click(){},remove(){}}),body:{appendChild(){}}};
const ctx=vm.createContext({console,document,window:{showDirectoryPicker:()=>{}},TextEncoder,TextDecoder,Uint8Array,Float32Array,DataView,File,Blob,URL,atob,btoa,structuredClone,crypto,DOMException,Map,Set,ResizeObserver:class{observe(){}},requestAnimationFrame:()=>{},devicePixelRatio:1,navigator:{clipboard:{writeText:()=>{}}},setTimeout,confirm:()=>true});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);
class RealDir {
 constructor(dir){this.dir=dir;this.name=path.basename(dir);this.failOnceName=null}
 async getFileHandle(name,options={}){const file=path.join(this.dir,name);if(!options.create)try{await fs.access(file)}catch{throw new DOMException('missing','NotFoundError')}
 const self=this;return {async getFile(){return new File([await fs.readFile(file)],name)},async createWritable(){let pending;return {async write(bytes){if(self.failOnceName===name){self.failOnceName=null;throw Error('Simulated write failure')}pending=Buffer.from(bytes)},async close(){await fs.writeFile(file,pending)},async abort(){}}}}}
 async getDirectoryHandle(name){let p=path.join(this.dir,name);try{if(!(await fs.stat(p)).isDirectory())throw Error()}catch{throw new DOMException('missing','NotFoundError')}return new RealDir(p)}
 async *entries(){for(let d of await fs.readdir(this.dir,{withFileTypes:true}))if(d.isDirectory()){let x=new RealDir(path.join(this.dir,d.name));x.kind='directory';yield [d.name,x]}}
 async queryPermission(){return 'granted'} async requestPermission(){return 'granted'}
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'rfmm-test-'));execFileSync(process.execPath,['tests/make-fixture.cjs',temp]);const dir=path.join(temp,'resources','models');

 const original=await fs.readFile(path.join(dir,'bell_cw.gltf'));ctx.rootHandle=new RealDir(temp);await run('connectRoot(rootHandle)');const ref=run('state.reference.bounds.longest');assert(ref>100&&ref<300);console.log('Synthetic reference:',ref,run('state.reference.count'),'triangles');
 const pos=Buffer.alloc(36);[0,0,0,2,0,0,0,1,0].forEach((x,i)=>pos.writeFloatLE(x,i*4));
 const d={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[2,1,0]}]};
 let j=Buffer.from(JSON.stringify(d));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]);let header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+j.length+8+pos.length,8);jh.writeUInt32LE(j.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(pos.length);bh.writeUInt32LE(0x004e4942,4);
 ctx.files=[new File([header,jh,j,bh,pos],'custom.glb')];await run('importFiles(files)');assert.equal(run('state.custom.count'),1);assert.ok(Math.abs(Number(el('metricSize').textContent)-ref)<.1);
 el('ry').value='90';assert.equal(run('patchedDoc().scenes[0].nodes.length'),1);
 const first=Buffer.from(run('newGLTF()'));assert.ok(JSON.parse(first).buffers[0].uri.startsWith('data:'));
 await run('makePatch(state.dir,targets(),newGLTF())');assert.deepEqual(await fs.readFile(path.join(dir,'bell_cw.gltf')),first);assert.deepEqual(await fs.readFile(path.join(dir,'bell_ccw.gltf')),first);
 const backup=JSON.parse(await fs.readFile(path.join(dir,'rfmm-backup.json')));assert.deepEqual(Buffer.from(backup.files['bell_cw.gltf'].original,'base64'),original);
 el('target').value='cw';el('rx').value='90';await run('makePatch(state.dir,targets(),newGLTF())');const rep=JSON.parse(await fs.readFile(path.join(dir,'rfmm-backup.json')));assert.equal(rep.files['bell_cw.gltf'].originalHash,backup.files['bell_cw.gltf'].originalHash);
 assert.equal(await run('restorePatch(state.dir)'),2);assert.deepEqual(await fs.readFile(path.join(dir,'bell_cw.gltf')),original);assert.deepEqual(await fs.readFile(path.join(dir,'bell_ccw.gltf')),original);
 await run('makePatch(state.dir,targets(),newGLTF())');const updated=JSON.parse(original);updated.asset.generator='Updated Rotorflight';await fs.writeFile(path.join(dir,'bell_cw.gltf'),JSON.stringify(updated));
 await assert.rejects(run('restorePatch(state.dir)'),/verändert/);await run('makePatch(state.dir,targets(),newGLTF())');assert.equal(await run('restorePatch(state.dir)'),1);assert.equal(JSON.parse(await fs.readFile(path.join(dir,'bell_cw.gltf'))).asset.generator,'Updated Rotorflight');
 // Rollback second-file failure
 el('target').value='both';const priorCW=await fs.readFile(path.join(dir,'bell_cw.gltf')),priorCCW=await fs.readFile(path.join(dir,'bell_ccw.gltf'));run("state.dir.failOnceName='bell_ccw.gltf'");await assert.rejects(run('makePatch(state.dir,targets(),newGLTF())'),/Simulated write failure/);assert.deepEqual(await fs.readFile(path.join(dir,'bell_cw.gltf')),priorCW);assert.deepEqual(await fs.readFile(path.join(dir,'bell_ccw.gltf')),priorCCW);
 ctx.files=[new File(['solid demo\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 2 0 0\nvertex 0 2 0\nendloop\nendfacet\nendsolid demo'],'model.stl')];await run('importFiles(files)');assert.equal(run('state.custom.count'),1);
 ctx.files=[new File(['v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4'],'model.obj')];await run('importFiles(files)');assert.equal(run('state.custom.count'),2);
 ctx.files=await Promise.all(['bell_cw.gltf','bell_cw.bin','bell_cw.png'].map(async n=>new File([await fs.readFile(path.join(dir,n))],n)));await run('importFiles(files)');assert.ok(run("state.custom.doc.images[0].uri.startsWith('data:image/png')"));assert.equal(run('state.custom.count'),run('state.reference.count'));
 // Missing asset rejection, no external download
 ctx.files=[ctx.files[0]];await assert.rejects(run('importFiles(files)'),/fehlt/);
 run('draw()');
 console.log('PASS: reference, multi-file glTF, GLB, STL, OBJ, embedded assets, patch/repatch/restore on filesystem, update detection, rollback, missing asset rejection, preview draw path');
 const macCtx=vm.createContext({...ctx,navigator:{platform:'MacIntel'},document,window:{showDirectoryPicker(){}},ResizeObserver:class{observe(){}},requestAnimationFrame:()=>{}});
 vm.runInContext(src,macCtx);assert.equal(vm.runInContext('isMac',macCtx),true);
 await assert.rejects(vm.runInContext('makePatch(null,[],null)',macCtx),/macOS/);
 await fs.rm(temp,{recursive:true,force:true});
})().catch(e=>{console.error(e);process.exitCode=1})
