"""Prepare side-projection paint from TRON manufacturer product photo.
Source image: https://tronhelicopters.com/wp-content/uploads/2025/10/master_elite-scaled.jpg
This is a surface texture for actual CAD geometry, not a replacement 2D model.
"""
from pathlib import Path
import sys, numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt,binary_erosion,map_coordinates
photo,canopy,out=map(Path,sys.argv[1:4])
out.mkdir(parents=True,exist_ok=True)
im=Image.open(photo).convert('RGB')
assert im.size==(2560,764),'Expected official uncropped side image'
rgb=np.array(im)
dt=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('a','<u2')])
faces=np.memmap(canopy,dtype=dt,mode='r',offset=84)['v']
# Fitted to both mounting holes and exterior silhouette of original canopy.
def proj(z,y):return (2*(940+.826*z),2*(146.5-.826*y+.04*z+np.maximum(0,-y-115)*.055))
mask=Image.new('L',im.size,0);d=ImageDraw.Draw(mask)
px,py=proj(faces[:,:,2],faces[:,:,1])
for tri in np.stack((px,py),axis=-1):d.polygon([tuple(v) for v in tri],fill=255)
# Use geometry mask with a narrow safety margin to avoid background, frame
# or anti-aliased edges being painted onto the visible shell.
from scipy.ndimage import binary_dilation
m=binary_dilation(np.asarray(mask)>0,iterations=12)
# Trace the actual visible outer silhouette to guard against tiny differences
# between perspective of product photo and CAD projection.
shape=Image.new('L',im.size,0);sd=ImageDraw.Draw(shape)
poly=[(769,165),(810,146),(843,138),(916,135),(950,136),(1007,134),(1046,125),(1078,138),(1067,145),(1106,157),(1149,178),(1182,205),(1215,235),(1228,253),(1225,262),(1198,284),(1143,312),(1089,312),(1056,309),(1070,295),(1060,284),(1036,254),(1014,230),(992,209),(980,196),(948,190),(839,187),(789,182)]
sd.polygon([(int(x*2),int(y*2)) for x,y in poly],fill=255)
m &= binary_erosion(np.asarray(shape)>0,iterations=2)
def fill_mask(data,valid):
    # Retain photographed colours inside silhouette; extend underlying paint
    # past border so no background pixels appear at thin surface rims.
    _,ix=distance_transform_edt(~valid,return_indices=True)
    return data[ix[0],ix[1]]
texture=fill_mask(rgb,m)
# Other side: preserve the actual mirrored graphics but reverse the text
# orientation in three local printed areas so logos remain readable.
# Opposite-side/top original artwork is not supplied; this is a derived texture.
def reflect_text(data,cx,cy,long,wide,angle):
    cx*=2;cy*=2;long*=2;wide*=2
    x0=max(0,int(cx-long-wide));x1=min(data.shape[1],int(cx+long+wide+1))
    y0=max(0,int(cy-long-wide));y1=min(data.shape[0],int(cy+long+wide+1))
    yy,xx=np.mgrid[y0:y1,x0:x1];c=np.cos(angle);s=np.sin(angle)
    u=(xx-cx)*c+(yy-cy)*s;v=-(xx-cx)*s+(yy-cy)*c
    w=np.minimum(np.clip((long/2-np.abs(u))/5,0,1),np.clip((wide/2-np.abs(v))/5,0,1))
    srcx=cx-u*c-v*s;srcy=cy-u*s+v*c
    sampled=np.stack([map_coordinates(data[:,:,k],(srcy,srcx),order=1,mode='nearest') for k in range(3)],axis=-1)
    data[y0:y1,x0:x1]=np.round(sampled*w[:,:,None]+data[y0:y1,x0:x1]*(1-w[:,:,None])).astype(np.uint8)
side2=texture.copy()
reflect_text(side2,1052.5,180.5,103,28,.33)
reflect_text(side2,942,168.6,94,17,.32)
reflect_text(side2,1100.5,304.1,58,12,0)
# Crop just the surface artwork. UV transform refers to these full-resolution
# pixel bounds; all images are embedded into the final glTF.
crop=(1490,230,2480,650)
for name,data in [('canopy-reference.jpg',texture),('canopy-opposite.jpg',side2)]:
    Image.fromarray(data).crop(crop).save(out/name,quality=94,subsampling=0)
# Tail artwork: crop and extend the genuinely exposed painted boom surface.
mask2=Image.new('L',im.size,0);d=ImageDraw.Draw(mask2)
d.polygon([(2*x,2*y) for x,y in [(188,160),(780,190),(780,212),(188,177)]],fill=255)
tm=binary_erosion(np.asarray(mask2)>0,iterations=2)
tail=fill_mask(rgb,tm)
other=tail.copy();reflect_text(other,480,185,320,33,.047)
for name,data in [('boom-reference.jpg',tail),('boom-opposite.jpg',other)]:
    Image.fromarray(data).crop((260,288,1590,465)).save(out/name,quality=94,subsampling=0)
print('Prepared original side-projection artwork and alternate side in',out)
