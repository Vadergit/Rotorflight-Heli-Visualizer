"""Convert the supplied true TRON Elite visual assembly; do not modify the source.
Usage: blender -b --python convert-elite-stl.py -- source.stl output.gltf
"""
import bpy, numpy as np, math, json, struct, base64, tempfile, sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

inp,out=map(Path,sys.argv[sys.argv.index('--')+1:])
f=np.memmap(inp,dtype=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')]),mode='r',offset=84)
a=f['a'];ends=np.r_[0,np.flatnonzero(a[1:]!=a[:-1])+1,len(a)]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,c,metal=0,rough=.45):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;m.diffuse_color=(*c,1)
    return m
black=mat('Black frame and hardware',(.028,.032,.038),.2,.62)
carbon=mat('Carbon fibre plates',(.024,.029,.035),.1,.68)
dark=mat('Anodised aluminium',(.09,.10,.12),.55,.38)
silver=mat('Machined metal',(.56,.59,.64),.72,.29)
grey=mat('Natural aluminium',(.35,.38,.42),.55,.4)
white=mat('White landing gear',(.85,.88,.91),.02,.41)
orange=mat('ELITE orange painted boom',(1,.17,.013),.08,.3)
blue=mat('ELITE shock blue fin',(.012,.19,.74),.07,.34)
bronze=mat('Metal hardware',(.62,.37,.085),.65,.39)
brass=mat('Brass hardware',(.72,.58,.18),.65,.35)
matmap={0:black,4228:carbon,11627:dark,24311:grey,30687:silver,313:bronze,565:brass}
parts=[]
for k,(lo,hi) in enumerate(zip(ends[:-1],ends[1:])):
    v=f['v'][lo:hi]
    # Sample surface-area estimates exactly; size favours big silhouette components over fine threads.
    delta=v.max(axis=(0,1))-v.min(axis=(0,1))
    area=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1).sum()*.5
    weight=max(4,math.sqrt(float(area)))*(.70+min(2,math.sqrt(float(delta.max())/100)))*math.pow((hi-lo)/10000,.15)
    parts.append((k,int(lo),int(hi),weight))
total=sum(p[3] for p in parts);budget=36000
objects=[]
for k,lo,hi,weight in parts:
    xyz=f['v'][lo:hi].reshape(-1,3)
    # Weld coordinates within 0.002 mm, far below display resolution.
    quant=np.round(xyz*500).astype(np.int32)
    uv,inv=np.unique(quant,axis=0,return_inverse=True)
    tris=inv.reshape(-1,3)
    keep=(tris[:,0]!=tris[:,1])&(tris[:,1]!=tris[:,2])&(tris[:,0]!=tris[:,2])
    tris=tris[keep]
    vs=uv.astype('float32')/500
    # STL axis convention X transverse, Y up, +Z tail. Main shaft at X=20, Z=0.
    # Blender is Z-up, nose +Y; convert to the same glTF axis convention as Rotorflight.
    vs=vs[:,[0,2,1]];vs[:,0]-=20;vs[:,1]*=-1
    me=bpy.data.meshes.new(f'CAD section {k:03}');me.from_pydata(vs.tolist(),[],tris.tolist());me.update()
    ob=bpy.data.objects.new(f'CAD section {k:03}',me);bpy.context.collection.objects.link(ob)
    material=matmap[int(a[lo])]
    if k==126:material=orange
    if k==159:material=blue
    if 56<=k<=62 and int(a[lo])==24311:material=white
    ob.data.materials.append(material)
    # Remove very fine tessellation while keeping CAD silhouettes and recognisable details.
    target=min(len(tris),max(24,int(budget*weight/total)))
    if k in (0,38,52,54,126,159):target=min(len(tris),max(target,500))
    if target<len(tris):
        bpy.context.view_layer.objects.active=ob
        mod=ob.modifiers.new('Display mesh optimisation','DECIMATE');mod.decimate_type='COLLAPSE';mod.ratio=target/len(tris);mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    me=ob.data
    for poly in me.polygons:poly.use_smooth=True
    if hasattr(me,'set_sharp_from_angle'):me.set_sharp_from_angle(angle=math.radians(46))
    objects.append(ob)
    if k%10==0:print(f'Converted {k+1}/{len(parts)} - {len(me.polygons)} polygons',flush=True)
# Remove entirely enclosed sections based on sampled exterior rays. Keep intact components
# rather than deleting partially visible faces, so outer contours remain closed.
verts=[];faces=[];face_owner=[];ranges=[]
for k,ob in enumerate(objects):
    offset=len(verts);verts.extend(tuple(v.co) for v in ob.data.vertices)
    start=len(faces);faces.extend(tuple(offset+j for j in p.vertices) for p in ob.data.polygons)
    face_owner.extend([k]*len(ob.data.polygons));ranges.append((start,len(faces)))
bvh=BVHTree.FromPolygons(verts,faces,all_triangles=True)
directions=[Vector((x,y,z)).normalized() for x in (-1,0,1) for y in (-1,0,1) for z in (-1,0,1) if any((x,y,z))]
hidden=[]
for k,ob in enumerate(objects):
    polys=list(ob.data.polygons)
    if not polys:continue
    # Large triangles and uniformly distributed smaller triangles.
    sample=sorted(polys,key=lambda p:p.area,reverse=True)[:32]+polys[::max(1,len(polys)//72)]
    visible=False
    for p in sample:
        center=p.center
        for d in (p.normal,-p.normal,*directions):
            loc,n,face,dist=bvh.ray_cast(center+d*.04,d,2500)
            if loc is None:
                visible=True;break
        if visible:break
    if not visible:
        hidden.append(k);bpy.data.objects.remove(ob,do_unlink=True)
print('Hidden sections excluded:',hidden,flush=True)
# Merge by material, preserve vertex positions and surface attributes.
groups={}
for ob in bpy.context.scene.objects:
    if ob.type=='MESH':groups.setdefault(ob.data.materials[0].name,[]).append(ob)
for name,group in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in group:ob.select_set(True)
    bpy.context.view_layer.objects.active=group[0]
    if len(group)>1:bpy.ops.object.join()
    bpy.context.object.name=name
print('Simplified polygons',sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH'),flush=True)
with tempfile.TemporaryDirectory() as tmp:
    glb=Path(tmp)/'elite.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
    data=glb.read_bytes();n,tag=struct.unpack_from('<II',data,12);doc=json.loads(data[20:20+n]);off=20+n;length,bintag=struct.unpack_from('<II',data,off);raw=data[off+8:off+8+length][:doc['buffers'][0]['byteLength']]
    doc['buffers'][0]['uri']='data:application/octet-stream;base64,'+base64.b64encode(raw).decode()
    doc['asset']['generator']='Rotorflight Heli Visualizer — original TRON 7.0 ELITE assembly'
    doc['asset']['extras']={'source':'TRON supplied STL assembly, simplified for display','geometry':'original supplied assembly; kit without canopy or blades','reference':'https://tronhelicopters.com/new-7-0-elite/'}
    out.write_text(json.dumps(doc,separators=(',',':'))+'\n')
    print('Exported',out,len(raw),'bytes',flush=True)
