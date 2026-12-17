"""Create an original, generic low-poly RC helicopter demonstration asset."""
import base64
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parts = {}
def tri(mat, a,b,c):
    parts.setdefault(mat,[]).extend((a,b,c))
def quad(mat,a,b,c,d):
    tri(mat,a,b,c);tri(mat,a,c,d)
def box(mat,center,size):
    x,y,z=center; dx,dy,dz=[s/2 for s in size]
    v=[(x+sx*dx,y+sy*dy,z+sz*dz) for sx,sy,sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    for i,j,k,l in [(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5),(0,1,5,4),(3,7,6,2)]:quad(mat,v[i],v[j],v[k],v[l])
def ringbody(mat,rings,n=12):
    # rings: Z coordinate, center Y, radius X, radius Y
    vs=[[(rx*math.cos(i*2*math.pi/n),cy+ry*math.sin(i*2*math.pi/n),z) for i in range(n)] for z,cy,rx,ry in rings]
    for j in range(len(vs)-1):
        for i in range(n):quad(mat,vs[j][i],vs[j][(i+1)%n],vs[j+1][(i+1)%n],vs[j+1][i])
    for j in [0,len(vs)-1]:
        z,cy,_,_=rings[j]
        for i in range(n):tri(mat,(0,cy,z),vs[j][i],vs[j][(i+1)%n])
def tube(mat,a,b,r,n=8):
    direction=[b[i]-a[i] for i in range(3)];length=math.sqrt(sum(t*t for t in direction));u=[t/length for t in direction]
    v=[u[1],-u[0],0] if abs(u[2])<.9 else [1,0,0]
    d=math.sqrt(sum(t*t for t in v));v=[t/d for t in v]
    w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    rings=[[[pt[k]+r*(v[k]*math.cos(i*2*math.pi/n)+w[k]*math.sin(i*2*math.pi/n)) for k in range(3)] for i in range(n)] for pt in [a,b]]
    for i in range(n):
        j=(i+1)%n;quad(mat,rings[0][i],rings[0][j],rings[1][j],rings[1][i])
        tri(mat,a,rings[0][j],rings[0][i]);tri(mat,b,rings[1][i],rings[1][j])
# Nose points towards -Z; main-shaft pivot is X=Z=0, Y up.
ringbody("Canopy",[(-48,-5,2,3),(-38,-4,11,12),(-19,-2,14,15),(-4,-1,11,13),(10,-3,7,8)])
ringbody("Windshield",[(-39,3,5,3),(-31,5,9,4),(-18,8,10,4),(-10,8,5,2)])
box("Frame",(0,-10,2),(12,13,31))
tube("Carbon",(0,-4,7),(0,1,80),2.3)
tube("Metal",(0,-1,0),(0,22,0),1.4)
box("Rotor head",(0,20,0),(12,4,5))
for x in [-1,1]:
    box("Blade",(x*46,22,0),(80,1.6,8))
    box("Tip",(x*84,22,0),(5,1.7,8))
    tube("Metal",(x*6,-15,-13),(x*17,-26,-13),1.6)
    tube("Metal",(x*6,-15,14),(x*17,-26,14),1.6)
    tube("Skid",(x*17,-26,-32),(x*17,-26,28),1.6)
    tube("Skid",(x*17,-26,-32),(x*17,-22,-38),1.6)
box("Carbon",(0,6,77),(2.1,19,10))
tube("Metal",(-4,0,80),(4,0,80),1.2)
box("Blade",(4,8,80),(1.1,13,3))
box("Blade",(4,-8,80),(1.1,13,3))
colors={"Canopy":[.83,.28,.07,1],"Windshield":[.12,.17,.23,1],"Frame":[.15,.18,.21,1],"Carbon":[.055,.066,.075,1],"Metal":[.53,.58,.62,1],"Rotor head":[.3,.33,.36,1],"Blade":[.12,.14,.17,1],"Tip":[.83,.28,.07,1],"Skid":[.29,.32,.35,1]}
raw=bytearray(); views=[];accessors=[];materials=[];primitives=[]
for name, vs in parts.items():
    off=len(raw)
    for p in vs:raw.extend(struct.pack("<fff",*p))
    v=len(views);views.append({"buffer":0,"byteOffset":off,"byteLength":len(raw)-off,"target":34962})
    a=len(accessors);accessors.append({"bufferView":v,"componentType":5126,"count":len(vs),"type":"VEC3","min":[min(p[k] for p in vs) for k in range(3)],"max":[max(p[k] for p in vs) for k in range(3)]})
    idx=len(materials);materials.append({"name":name,"doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":colors[name],"metallicFactor":0.0,"roughnessFactor":0.8}})
    primitives.append({"attributes":{"POSITION":a},"material":idx})
doc={"asset":{"version":"2.0","generator":"Rotorflight Heli Visualizer original generic demonstration"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0,"name":"Generic RC helicopter"}],"meshes":[{"primitives":primitives}],"materials":materials,"buffers":[{"byteLength":len(raw),"uri":"data:application/octet-stream;base64,"+base64.b64encode(raw).decode()}],"bufferViews":views,"accessors":accessors}
(ROOT/"models"/"generic-demo.gltf").write_text(json.dumps(doc,separators=(",",":"))+"\n")
