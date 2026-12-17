"""Simplify actual TRON canopy STL while retaining its geometry and dimensions.
Usage: blender -b --python simplify-elite-canopy.py -- canopy.stl canopy.npz
"""
import bpy, numpy as np, sys, math
from pathlib import Path
p,out=map(Path,sys.argv[sys.argv.index('--')+1:])
f=np.memmap(p,dtype=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')]),mode='r',offset=84)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Fit to the main-shaft coordinate system: original canopy is centred
# at x=0 with its nose on +Z; chassis is already centred at main shaft.
xyz=f['v'].reshape(-1,3);q=np.round(xyz*1000).astype(np.int32)
uv,inv=np.unique(q,axis=0,return_inverse=True)
vs=uv.astype(np.float32)/1000
vs=vs[:,[0,2,1]]  # Blender coordinates: nose +Y, up +Z.
tri=inv.reshape(-1,3)[:,[0,2,1]]
good=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])
me=bpy.data.meshes.new('Original canopy');me.from_pydata(vs.tolist(),[],tri[good].tolist());me.update()
ob=bpy.data.objects.new('TRON original canopy',me);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
mod=ob.modifiers.new('Display tessellation','DECIMATE');mod.decimate_type='COLLAPSE';mod.ratio=min(1,16000/len(me.polygons));mod.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier=mod.name)
me=ob.data;me.calc_loop_triangles()
for p in me.polygons:p.use_smooth=True
me.update()
v=np.array([tuple(v.co) for v in me.vertices],dtype=np.float32);n=np.array([tuple(v.normal) for v in me.vertices],dtype=np.float32);f=np.array([tuple(t.vertices) for t in me.loop_triangles],dtype=np.uint32)
# Rotate Blender coordinates to glTF +Y up / nose -Z. No geometric deformation.
v=v[:,[0,2,1]];v[:,2]*=-1;n=n[:,[0,2,1]];n[:,2]*=-1
np.savez(out,vertices=v,normals=n,triangles=f)
print('Canopy:',len(v),'vertices',len(f),'triangles, bounds',v.min(0),v.max(0))
