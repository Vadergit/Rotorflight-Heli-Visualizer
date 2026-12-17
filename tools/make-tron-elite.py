"""Build an original stylised TRON 7.0 ELITE visualisation, not manufacturing CAD.
Run from any directory: blender -b --python tools/make-tron-elite.py
Reference: https://tronhelicopters.com/new-7-0-elite/
"""
import bpy, math, json, base64, struct, tempfile
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
# Millimetres; Y is nose, Z up, pivot at the main shaft.
def material(name, color, metallic=0, roughness=.42):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Metallic'].default_value=metallic
    b.inputs['Roughness'].default_value=roughness
    m.diffuse_color=(*color,1)
    return m
blue=material('Shock blue',(.008,.24,.88),.10,.28)
white=material('Glacier white',(.91,.95,1),.06,.29)
orange=material('Fluorescent orange',(1,.20,.012),.05,.26)
navy=material('Deep blue',(.012,.025,.075),.10,.34)
carbon=material('Carbon frame',(.028,.032,.039),.2,.62)
dark=material('Black anodised aluminium',(.045,.055,.068),.63,.34)
silver=material('Machined aluminium',(.53,.61,.67),.78,.26)
blade=material('Carbon rotor blades',(.055,.066,.08),.12,.43)
rubber=material('Rubber',(.018,.018,.022),0,.82)
def mesh(name,vs,fs,mat,smooth=False):
    md=bpy.data.meshes.new(name);md.from_pydata(vs,[],fs);md.update()
    ob=bpy.data.objects.new(name,md);bpy.context.collection.objects.link(ob)
    for m in mat if isinstance(mat,list) else [mat]:md.materials.append(m)
    for p in md.polygons:p.use_smooth=smooth
    return ob
def box(name,mat,c,s):
    x,y,z=c; a,b,d=[t/2 for t in s]
    vs=[(x+i*a,y+j*b,z+k*d) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    return mesh(name,vs,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
def tube(name,mat,a,b,r,n=10,r2=None):
    a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.cross(Vector((0,0,1)))
    if u.length<.01:u=d.cross(Vector((1,0,0)))
    u.normalize();v=d.cross(u)
    vs=[tuple(p+rr*(u*math.cos(i*math.tau/n)+v*math.sin(i*math.tau/n))) for p,rr in [(a,r),(b,r if r2 is None else r2)] for i in range(n)]
    faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))]
    return mesh(name,vs,faces,mat,True)
def plate(name,mat,outline,x1,x2):
    # Outline is viewed from right, in (Y,Z).
    n=len(outline);vs=[(x,y,z) for x in (x1,x2) for y,z in outline]
    return mesh(name,vs,[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],mat)
# Tapered, flowing composite canopy. Axial sections: y, centre Z, half-width, half-height.
sections=[(-119,-4,47,55),(-80,-4,72,69),(-24,5,91,81),(50,7,103,92),(120,3,105,99),(190,-9,98,97),(258,-20,83,87),(318,-35,62,69),(368,-51,38,43),(394,-57,15,19),(403,-58,2,3)]
def section(y):
    for a,b in zip(sections,sections[1:]):
        if a[0]<=y<=b[0]:
            t=(y-a[0])/(b[0]-a[0]);return tuple(a[k]+t*(b[k]-a[k]) for k in (1,2,3))
    return sections[0][1:] if y<sections[0][0] else sections[-1][1:]
def profile(y,ang):
    cz,w,h=section(y)
    return (w*math.copysign(abs(math.cos(ang))**.82,math.cos(ang)),y,cz+h*math.copysign(abs(math.sin(ang))**.9,math.sin(ang)))
# Continuous, swept paint bands: move angular boundaries with the axial
# profile instead of quantising colour changes to a rectangular face grid.
ys=sorted(set([s[0] for s in sections]+list(range(-110,401,13))))
sub=[3,4,5,2,2,3,3]
def angles(y):
    shift=(y-105)/210
    edges=[-math.pi/2,-1.04-shift,-.52-shift,.48-shift,.56-shift,.73-shift,1.16,math.pi/2]
    # Keep a tiny minimum width at strongly tapered stripe ends.
    for i in range(1,len(edges)-1):
        edges[i]=max(edges[i-1]+.003,min(math.pi/2-(len(edges)-1-i)*.003,edges[i]))
    right=[edges[i]+(edges[i+1]-edges[i])*j/k for i,k in enumerate(sub) for j in range(k)]
    return right+[math.pi-edges[i+1]+(edges[i+1]-edges[i])*j/k for i,k in reversed(list(enumerate(sub))) for j in range(k)]
n=sum(sub)*2
side_mats=[2,0,1,3,2,0,3]
pattern=[m for m,k in zip(side_mats,sub) for _ in range(k)]
pattern+=list(reversed(pattern))
vs=[profile(y,a) for y in ys for a in angles(y)]
fs=[];mi=[]
for j in range(len(ys)-1):
    for i in range(n):
        fs.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
        mi.append(pattern[i])
fs+=[tuple(range(n)),tuple(reversed(range((len(ys)-1)*n,len(ys)*n)))];mi +=[3,0]
ob=mesh('Painted aerodynamic canopy',vs,fs,[blue,white,orange,navy],True)
for p,i in zip(ob.data.polygons,mi):p.material_index=i
# Carbon side frames, visible under the canopy and behind the cabin.
outline=[(104,-35),(66,-125),(-173,-125),(-255,-80),(-217,24),(-52,36)]
for s in (-1,1):
    plate('Carbon chassis',carbon,outline,*sorted([s*43,s*49]))
    plate('Rear frame highlight',dark,[(-225,-28),(-197,13),(-81,16),(-95,-73),(-182,-85)],*sorted([s*49,s*51]))
    for y,z in [(65,-83),(12,-112),(-84,-112),(-165,-104),(-210,-56),(-177,4),(-79,20)]:
        tube('Frame screw',silver,(s*48,y,z),(s*52,y,z),4,8)
    box('Servo',dark,(s*40,-66,44),(35,44,42))
    tube('Push rod',silver,(s*39,-62,61),(s*32,-8,112),2.4,8)
    # Canopy retaining knobs.
    tube('Canopy mount',dark,(s*48,-91,13),(s*69,-91,13),7,10)
# Motor, gear train, central mast.
tube('Motor',dark,(0,-106,-111),(0,-106,-22),49,24)
tube('Motor collar',silver,(0,-106,-26),(0,-106,-12),48,24)
tube('Main gear',dark,(0,0,-69),(0,0,-57),69,40)
tube('Main gear centre',silver,(0,0,-72),(0,0,-54),26,16)
tube('Main shaft',silver,(0,0,7),(0,0,150),7.5,12)
tube('Swashplate',dark,(0,0,75),(0,0,89),37,20)
tube('Swashplate rim',silver,(0,0,84),(0,0,91),33,20)
tube('Head block',dark,(0,0,122),(0,0,154),20,16)
# Rotor head and blade grips.
for s in (-1,1):
    tube('Feathering spindle',silver,(s*12,0,143),(s*55,0,143),9,10)
    box('Main blade grip',dark,(s*53,0,143),(47,29,19))
    tube('Grip bolt',silver,(s*68,0,132),(s*68,0,155),5,8)
    tube('Pitch link',silver,(s*29,14,89),(s*43,15,135),2.5,8)
    # Aerofoil, swept tips and identification stripes.
    def rotor_section(name,mat,start,end,width1,width2):
        coords=[(s*start,-width1*.5,142),(s*start,width1*.5,145),(s*end,width2*.5-6,145),(s*end,-width2*.5-6,142)]
        v=coords+[(x,y,z+4) for x,y,z in coords]
        return mesh(name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
    rotor_section('Main blade',blade,72,681,59,59)
    rotor_section('White blade marking',white,681,726,59,57)
    rotor_section('Blade tip',blade,726,773,57,38)
# Painted tail, tail case and stabiliser.
tube('Orange tail boom',orange,(0,-170,-19),(0,-944,1),20,24,r2=16)
tube('Boom clamp',dark,(0,-215,-18),(0,-245,-17),24,16)
for s in (-1,1):
    tube('Carbon boom brace',carbon,(s*45,-154,-114),(s*12,-561,-9),5,10)
plate('Blue vertical tail fin',blue,[(-881,16),(-950,109),(-992,103),(-977,-89),(-958,-114),(-935,-109),(-926,-31)],-5,5)
plate('Tail fin orange accent',orange,[(-957,100),(-989,97),(-984,42),(-970,59)],-5.3,5.3)
box('Tail gearbox',dark,(0,-951,1),(49,36,39))
tube('Tail shaft',silver,(-12,-958,1),(42,-958,1),5.3,10)
tube('Tail rotor hub',dark,(38,-958,1),(53,-958,1),11,12)
for s in (-1,1):
    box('Tail blade holder',dark,(48,-958,s*19+1),(11,17,31))
    # blades have taper in Y, pitch thickness in X
    v=[(46,-970,s*32+1),(50,-944,s*32+1),(50,-948,s*111+1),(46,-965,s*111+1)]
    mesh('Tail blade',v+[(x+3,y,z) for x,y,z in v],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],blade)
# White landing gear: sweeping moulded struts and rounded skids.
for s in (-1,1):
    for y in (54,-148):
        points=[(s*42,y,-111),(s*65,y,-136),(s*96,y,-173),(s*111,y,-193)]
        for a,b in zip(points,points[1:]):tube('Landing gear strut',white,a,b,9,10)
    points=[(s*111,-247,-193),(s*111,166,-193),(s*111,198,-187),(s*111,228,-171),(s*111,240,-159)]
    for a,b in zip(points,points[1:]):tube('Landing skid',white,a,b,8.8,12)
    for y in (-183,112):tube('Skid anti-slip band',rubber,(s*111,y-6,-193),(s*111,y+6,-193),9.1,12)
# Geometry lettering (no bitmap logos or linked fonts). Fit and project text onto both sides.
font_path=Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf')
font=bpy.data.fonts.load(str(font_path)) if font_path.exists() else None
def lettering(word,mat,y,z,width,height,side,canopy=True):
    bpy.ops.object.text_add();o=bpy.context.object;o.data.body=word
    if font:o.data.font=font
    o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.resolution_u=2
    o.data.size=1;o.data.extrude=0
    bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.name=word
    mn=[min(v.co[k] for v in o.data.vertices) for k in (0,1)];mx=[max(v.co[k] for v in o.data.vertices) for k in (0,1)]
    for v in o.data.vertices:
        yy=y+side*((v.co.x-(mn[0]+mx[0])/2)*width/(mx[0]-mn[0]))
        zz=z+(v.co.y-(mn[1]+mx[1])/2)*height/(mx[1]-mn[1])
        if canopy:
            cz,w,h=section(yy);sn=max(-.99,min(.99,(zz-cz)/h));c=math.sqrt(1-abs(sn)**(2/.9));xx=w*c**.82+1.8
        else:
            base=-19+(yy+170)/(-774)*20;r=20+(yy+170)/(-774)*(-4)
            zz+=base;xx=math.sqrt(max(1,r*r-(zz-base)**2))+1
        v.co=(side*xx,yy,zz)
    o.data.materials.append(mat)
for side in (-1,1):
    lettering('TRON',navy,114,7,157,31,side)
    lettering('7.0 ELITE',navy,112,-24,124,18,side)
    lettering('TRON HELICOPTERS',white,-571,0,245,13,side,False)
# Recalculate normals and combine individual parts by their complete material list.
groups={}
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':groups.setdefault(tuple(m.name for m in o.data.materials),[]).append(o)
for objs in groups.values():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1:bpy.ops.object.join()
    o=bpy.context.object
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
# Export one embedded glTF, no external files. Remove unused vertex attributes.
with tempfile.TemporaryDirectory() as tmp:
    glb=Path(tmp)/'tron.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
    data=glb.read_bytes();n,tag=struct.unpack_from('<II',data,12)
    doc=json.loads(data[20:20+n]);off=20+n;length,bintag=struct.unpack_from('<II',data,off)
    assert tag==0x4e4f534a and bintag==0x004e4942
    raw=data[off+8:off+8+length][:doc['buffers'][0]['byteLength']]
    doc['buffers'][0]['uri']='data:application/octet-stream;base64,'+base64.b64encode(raw).decode()
    doc['asset']['generator']='Rotorflight Heli Visualizer TRON 7.0 ELITE visual approximation'
    doc['asset']['extras']={'reference':'https://tronhelicopters.com/new-7-0-elite/','note':'Original visual approximation; not manufacturer CAD.'}
    (ROOT/'models'/'tron-7-0-elite.gltf').write_text(json.dumps(doc,separators=(',',':'))+'\n')
    print('Exported',len(raw),'bytes of embedded geometry')
