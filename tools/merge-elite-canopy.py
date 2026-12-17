"""Combine reduced original chassis and canopy into an offline glTF.
The production STLs and full reference photo are not redistributed.
"""
from pathlib import Path
import sys, json, base64, numpy as np
from PIL import Image
base,canopy,tex,out=map(Path,sys.argv[1:5])
doc=json.loads(base.read_text());raw=bytearray(base64.b64decode(doc['buffers'][0]['uri'].split(',')[1]))
def view(data,target=None):
    raw.extend(b'\0'*((-len(raw))%4));i=len(doc['bufferViews'])
    item={'buffer':0,'byteOffset':len(raw),'byteLength':len(data)}
    if target:item['target']=target
    doc['bufferViews'].append(item);raw.extend(data);return i
def accessor(data,component,kind,target=None,bounds=False,normalized=False):
    i=len(doc['accessors']);v=view(data.tobytes(),target)
    a={'bufferView':v,'componentType':component,'count':len(data),'type':kind}
    if normalized:a['normalized']=True
    if bounds:a.update(min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist())
    doc['accessors'].append(a);return i
def get(i):
    a=doc['accessors'][i];bv=doc['bufferViews'][a['bufferView']]
    dt={5121:'<u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
    n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    start=bv.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(raw,dtype=dt,count=a['count']*n,offset=start).reshape(a['count'],n).copy()
def texmat(filename,name,roughness=.38):
    im=tex/filename
    imgidx=len(doc.setdefault('images',[]))
    doc['images'].append({'name':name,'bufferView':view(im.read_bytes()),'mimeType':'image/jpeg'})
    tid=len(doc.setdefault('textures',[]));doc['textures'].append({'source':imgidx,'sampler':0})
    mid=len(doc['materials']);doc['materials'].append({'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':tid},'baseColorFactor':[1,1,1,1],'metallicFactor':.03,'roughnessFactor':roughness}})
    return mid,np.array(Image.open(im).convert('RGB'))
doc['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}]
can_ref,can_ref_img=texmat('canopy-reference.jpg','ELITE original printed canopy')
can_opp,can_opp_img=texmat('canopy-opposite.jpg','ELITE opposite side derived artwork')
boom_ref,boom_ref_img=texmat('boom-reference.jpg','ELITE original boom lettering')
boom_opp,boom_opp_img=texmat('boom-opposite.jpg','ELITE opposite side boom lettering')
def uv_for(pos,canopy):
    z=-pos[:,2];y=pos[:,1]
    x=2*(940+.826*z)
    if canopy:
        py=2*(146.5-.826*y+.04*z+np.maximum(0,-y-115)*.055)
        left,top,right,bottom=(1490,230,2480,650)
    else:
        py=2*(143-.826*y+.04*z)
        left,top,right,bottom=(260,288,1590,465)
    return np.clip(np.stack(((x-left)/(right-left),(py-top)/(bottom-top)),axis=-1),0,1).astype('<f4')
def primitive(attrs,tri,material,uv=None,img=None):
    ids=tri.reshape(-1).astype('<u2' if int(tri.max())<65536 else '<u4')
    p={'attributes':dict(attrs),'indices':accessor(ids,5123 if ids.dtype.itemsize==2 else 5125,'SCALAR',34963),'material':material}
    if uv is not None:
        # Offline canvas uses actual texture samples as per-triangle linear
        # colours, while the exported glTF uses the full visible JPEG texture.
        center=uv[tri].mean(axis=1)
        ix=np.clip((center[:,0]*img.shape[1]).astype(int),0,img.shape[1]-1)
        iy=np.clip((center[:,1]*img.shape[0]).astype(int),0,img.shape[0]-1)
        c=img[iy,ix].astype(np.float32)/255
        linear=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
        cols=(np.clip(linear,0,1)*255+.5).astype(np.uint8)
        p['extras']={'previewTriangleColors':accessor(cols,5121,'VEC3',normalized=True)}
    return p
d=np.load(canopy);pos=d['vertices'].astype('<f4');normal=d['normals'].astype('<f4');tri=d['triangles'].astype('<u4')
uv=uv_for(pos,True)
attrs={'POSITION':accessor(pos,5126,'VEC3',34962,True),'NORMAL':accessor(normal,5126,'VEC3',34962),'TEXCOORD_0':accessor(uv,5126,'VEC2',34962)}
s=pos[tri,0].mean(axis=1)>=0
meshidx=len(doc['meshes']);doc['meshes'].append({'name':'Actual TRON 7.0 ELITE canopy','primitives':[primitive(attrs,tri[s],can_ref,uv,can_ref_img),primitive(attrs,tri[~s],can_opp,uv,can_opp_img)]})
nodeidx=len(doc['nodes']);doc['nodes'].append({'name':'Original canopy supplied by TRON','mesh':meshidx});doc['scenes'][doc.get('scene',0)]['nodes'].append(nodeidx)
# Apply the original boom lettering to the actual boom section while keeping
# non-boom CAD structure and materials intact.
for mesh in doc['meshes']:
    if mesh['name']!='CAD section 126':continue
    p=mesh['primitives'][0];attrs=dict(p['attributes']);pos=get(attrs['POSITION']);tri=get(p['indices']).reshape(-1,3).astype(np.uint32)
    ctr=pos[tri].mean(axis=1);paint=(ctr[:,2]>175)&(np.abs(ctr[:,1]+76.75)<19)
    uv=uv_for(pos,False);attrs['TEXCOORD_0']=accessor(uv,5126,'VEC2',34962)
    primes=[]
    for take,mat,img in [(paint&(ctr[:,0]>=0),boom_ref,boom_ref_img),(paint&(ctr[:,0]<0),boom_opp,boom_opp_img)]:
        if np.any(take):primes.append(primitive(attrs,tri[take],mat,uv,img))
    if np.any(~paint):primes.append(primitive(p['attributes'],tri[~paint],p['material']))
    mesh['primitives']=primes
# Photo depicts orange tail fin on the reference side, not blue.
for mat in doc['materials']:
    if mat.get('name')=='ELITE shock blue fin':
        mat['name']='ELITE orange fin (manufacturer reference)'
        mat['pbrMetallicRoughness']['baseColorFactor']=[1,.16,.012,1]
doc['buffers'][0]={'byteLength':len(raw),'uri':'data:application/octet-stream;base64,'+base64.b64encode(raw).decode()}
doc['asset']['generator']='Rotorflight Heli Visualizer — original TRON 7.0 ELITE assembly with canopy'
doc['asset']['extras']={'source':'TRON supplied STL assembly, simplified for display','geometry':'actual original supplied assembly and actual canopy; rotor blades not supplied','reference':'https://tronhelicopters.com/new-7-0-elite/','textureReference':'https://tronhelicopters.com/wp-content/uploads/2025/10/master_elite-scaled.jpg','textureNote':'Official side artwork projected onto actual geometry. Opposite side/top inferred, with readable text orientation.'}
out.write_text(json.dumps(doc,separators=(',',':'))+'\n')
print('Model triangles:',sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']),'bytes:',out.stat().st_size)
