'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const core=require('../desktop/core.cjs');
test('native model finder, original reference, hash guard and mac destination',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'rfhv-test-'));
 try{
  const app=path.join(root,'Rotorflight Configurator.app'),dir=path.join(app,'Contents','Resources','app.nw','resources','models');
  await fs.mkdir(dir,{recursive:true});const doc={asset:{version:'2.0'},nodes:[],scenes:[{}],meshes:[],buffers:[{uri:'model.bin'}]};
  const b=Buffer.from(JSON.stringify(doc));await fs.writeFile(path.join(dir,'model.bin'),Buffer.from([1,2,3]));
  for(const n of core.NAMES)await fs.writeFile(path.join(dir,n),b);
  assert.equal(await core.modelDir(app,'darwin'),await fs.realpath(dir));
  assert.deepEqual(await core.macCandidates(root,root),[app]);
  const s=await core.inspect(dir);assert.equal(s.reference.buffers[0].uri,'data:application/octet-stream;base64,AQID');assert.equal(s.patched,0);
  const patchDoc={...doc,buffers:[{uri:'data:application/octet-stream;base64,AQID'}]},pb=Buffer.from(JSON.stringify(patchDoc));
  const p={schema:1,targets:core.NAMES,gltf:pb.toString('base64'),sha256:core.hash(pb)};
  assert.equal(core.validatePatch(p).sha256,p.sha256);
  assert.throws(()=>core.validatePatch({...p,targets:['../example']}),/Ungültiger Patch/);
  assert.throws(()=>core.validatePatch({...p,sha256:'bad'}),/Prüfsumme/);
  await fs.writeFile(path.join(dir,'bell_cw.gltf'),pb);
  await fs.writeFile(path.join(dir,'rfmm-backup.json'),JSON.stringify({schema:1,files:{'bell_cw.gltf':{original:b.toString('base64'),originalHash:core.hash(b),patchedHash:core.hash(pb)}}}));
  await core.directModels(dir,{...p,targets:core.NAMES});
  assert.equal((await core.inspect(dir)).patched,2);
  await core.directModels(dir);
  for(const n of core.NAMES)assert.deepEqual(await fs.readFile(path.join(dir,n)),b);
  await core.directModels(dir,{...p,targets:[core.NAMES[0]]});
  const patched=await core.inspect(dir);assert.equal(patched.patched,1);assert.equal(patched.canRestore,true);
  await fs.writeFile(path.join(dir,'bell_cw.gltf'),Buffer.from('{}'));const changed=await core.inspect(dir);assert.equal(changed.changed,1);assert.equal(changed.canRestore,false);
  const dest=await core.customDestination(app,root);await fs.mkdir(dest);assert.notEqual(await core.customDestination(app,root),dest);
 }finally{await fs.rm(root,{recursive:true,force:true})}
});
