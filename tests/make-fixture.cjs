// Generates an original synthetic fixture, not Rotorflight artwork.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = process.argv[2]; if (!root) throw Error('Destination required');
fs.mkdirSync(root,{recursive:true});
const vertices = Buffer.alloc(72);
[0,0,0,180,0,0,0,40,0, 180,0,0,180,40,0,0,40,0].forEach((v,i)=>vertices.writeFloatLE(v,i*4));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRIEAAAAASUVORK5CYII=','base64');
const doc={asset:{version:'2.0',generator:'Synthetic test fixture'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[.7,.4,.3,1],baseColorTexture:{index:0}}}],textures:[{source:0}],images:[{uri:'bell_cw.png'}],buffers:[{byteLength:vertices.length,uri:'bell_cw.bin'}],bufferViews:[{buffer:0,byteLength:vertices.length}],accessors:[{bufferView:0,componentType:5126,count:6,type:'VEC3',min:[0,0,0],max:[180,40,0]}]};
const modeldir=path.join(root,'resources','models');fs.mkdirSync(modeldir,{recursive:true});
fs.writeFileSync(path.join(modeldir,'bell_cw.bin'),vertices);fs.writeFileSync(path.join(modeldir,'bell_cw.png'),png);
for(const name of ['bell_cw.gltf','bell_ccw.gltf'])fs.writeFileSync(path.join(modeldir,name),JSON.stringify(doc));
const patched=structuredClone(doc);patched.asset.generator='Custom patch test';patched.images[0].uri='data:image/png;base64,'+png.toString('base64');patched.buffers[0].uri='data:application/octet-stream;base64,'+vertices.toString('base64');
const payload=Buffer.from(JSON.stringify(patched));fs.writeFileSync(path.join(root,'custom.rfmodel'),JSON.stringify({schema:1,name:'Synthetic fixture',targets:['bell_cw.gltf','bell_ccw.gltf'],gltf:payload.toString('base64'),sha256:crypto.createHash('sha256').update(payload).digest('hex')}));
