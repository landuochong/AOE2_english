"""Shared mesh builder for the river valley orthographic sprites. Blender 4.5."""
import bpy as b, sys, os, random
from math import sin,cos,pi,sqrt
from mathutils import Vector as V, Matrix as M
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.max_bounces=1
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=b.data.worlds.new('sky')
scene.world.color=(.51,.59,.72)
cam=b.data.objects.new('lens',b.data.cameras.new('orthographic'))
scene.collection.objects.link(cam)
cam.data.type='ORTHO'
scene.camera=cam
cam.rotation_euler=(pi/3,0,0)
view=cam.rotation_euler.to_matrix()
cam.location=view@V((0,0,65))
for d,p,col in [((-5,-4,8),3.6,(1,.84,.62)),((3,5,4),1.3,(1,.86,.65))]:
 sun=b.data.lights.new('sun','SUN')
 sun.energy=p;sun.color=col;sun.angle=.13
 light=b.data.objects.new('light',sun)
 scene.collection.objects.link(light)
 light.rotation_euler=V(d).to_track_quat('Z','Y').to_euler()
vertices=[];faces=[];ids=[];mats={}
transform=M.Identity(4)
def mesh(points,polys,col):
 if col not in mats:
  mat=b.data.materials.new(col);mat.use_nodes=True
  mat.node_tree.nodes['Principled BSDF'].inputs[0].default_value=tuple((k/255)**2.2 for k in bytes.fromhex(col))+(1,)
  mats[col]=mat
 start=len(vertices)
 vertices.extend(transform@V(p) for p in points)
 faces.extend(tuple(start+i for i in f) for f in polys)
 ids.extend([list(mats).index(col)]*len(polys))
def rings(rr,col,cap=True):
 n=len(rr[0]);fs=[]
 for row in range(len(rr)-1):
  for i in range(n):
   a=row*n+i;c=row*n+(i+1)%n
   fs.append((a,c,c+n,a+n))
 if cap:fs.extend([tuple(reversed(range(n))),tuple(range((len(rr)-1)*n,len(rr)*n))])
 mesh(sum(rr,[]),fs,col)
def box(x,y,z,w,d,h,col):
 rings([[(x+u*w/2,y+v*d/2,z+a) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]] for a in (0,h)],col)
def beam(a,b,r,col,s=None,n=8):
 q=(V(b)-V(a)).to_track_quat('Z','Y')
 rings([[V(pt)+q@V((rad*cos(2*pi*i/n),rad*sin(2*pi*i/n),0)) for i in range(n)] for pt,rad in [(a,r),(b,r if s is None else s)]],col)
def ball(x,y,z,w,d,h,col,n=10):
 rings([[(x+w*cos(t)*cos(i*2*pi/n),y+d*cos(t)*sin(i*2*pi/n),z+h*sin(t)) for i in range(n)] for t in (-1.53,-.92,-.41,0,.41,.92,1.53)],col)
def render(file,res,scale,nx=1,ny=1):
 me=b.data.meshes.new(file)
 me.from_pydata(vertices,[],faces)
 for mat in mats.values():me.materials.append(mat)
 me.polygons.foreach_set('material_index',ids)
 ob=b.data.objects.new('tile',me);scene.collection.objects.link(ob)
 scene.render.resolution_x=res*nx;scene.render.resolution_y=res*ny
 cam.data.ortho_scale=max(nx,ny)*scale
 scene.render.filepath=os.path.abspath(file+'.png')
 b.ops.render.render(write_still=True)
 b.data.objects.remove(ob,do_unlink=True);b.data.meshes.remove(me)
 vertices.clear();faces.clear();ids.clear()
