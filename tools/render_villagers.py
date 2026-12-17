"""Blender 4.5 background script for Danimal's CC BY-SA Flare NPC sources.
Arguments after -- are role, output directory, optional preview.
Trade sets (outbound, working, returning):
logger forester timber / stonehand quarry stonehaul /
goldhand prospect goldhaul / hunter tracking meathaul."""
import bpy as b,sys,os,math
from mathutils import Matrix as M,Vector as V
from math import sin,cos,pi
role,dest,*preview=sys.argv[sys.argv.index('--')+1:]
output=role
work=role in ['worker','forester','quarry','prospect','tracking']
loads={'stonehaul':'stonehand','goldhaul':'goldhand','meathaul':'hunter','timber':'porter'}
trade=loads.get(role,{'quarry':'stonehand','prospect':'goldhand','tracking':'hunter'}.get(role,role))
coats={'stonehand':(.085,.22,.33),'goldhand':(.76,.34,.028),'hunter':(.44,.068,.025)}
if trade in coats:role='male'
if output=='timber':role='porter'
role={'worker':'male','forester':'porter','logger':'porter'}.get(role,role)
uniforms={'guard':(.055,.14,.26),'captain':(.52,.048,.024),'scout':(.095,.21,.067),'medic':(.9,.81,.59)}
if output in uniforms:role='male'
woman=role=='female'
old=b.context.scene
old.frame_set(1)
obj=b.data.objects['HumanFemale.002' if woman else 'HumanMale']
rig=next(o for o in old.objects if o.type=='ARMATURE')
pose=rig.pose.bones
world=rig.matrix_world.copy()
base={p.name:world@p.matrix for p in pose}
rig.animation_data_clear()
scene=b.data.scenes.new('River')
def material(name,color):
 m=b.data.materials.new(name)
 m.diffuse_color=(*color,1)
 m.use_nodes=True
 node=m.node_tree.nodes.get("Principled BSDF")
 node.inputs['Base Color'].default_value=(*color,1)
 node.inputs['Roughness'].default_value=.82
 return m
palette={'Skin':(.72,.37,.19),'Leather':(.12,.044,.017),'LightLeather':(.32,.12,.03),'Black':(.019,.009,.006),'Metal':(.88,.59,.15),'DarkHair':(.064,.021,.009),'HairHighlights':(.18,.056,.011),'WhiteCloth':(.96,.8,.55),'PantsCloth':(.12,.16,.19) if not woman else (.038,.26,.24),'VestCloth':{'male':(.12,.29,.52),'female':(.56,.09,.036),'farmer':(.53,.19,.036),'porter':(.09,.26,.14)}[role]}
if trade in coats:palette['VestCloth']=coats[trade]
if output in uniforms:palette['VestCloth']=uniforms[output]
steel=material('steel',(.24,.32,.4));brass=material('brass',(.77,.45,.083))
colors=[material('cloth',palette.get(m.name.split('.')[0],(.4,.2,.1))) for m in obj.material_slots]
straw=material('straw',(.48,.255,.055));band=material('ribbon',(.4,.044,.016)); bark=material('bark',(.2,.063,.018)); core=material('wood',(.87,.5,.19))
# Each view uses the same orthographic camera and fixed world lighting.
cam=b.data.objects.new('camera',b.data.cameras.new('camera'))
scene.collection.objects.link(cam);scene.camera=cam
tilt=math.radians(28)
cam.rotation_euler=(pi/2-tilt,0,0)
rot=cam.rotation_euler.to_matrix()
cam.location=rot@V((0,0,60))
columns=3 if preview else (10 if work else 17)
rows=8
cell=2.86 if work else 2.55
cam.data.type='ORTHO';cam.data.ortho_scale=max(columns*cell,rows*cell)
scene.world=b.data.worlds.new('sky');scene.world.color=(.54,.59,.68)
for direction,power,tint in [((-4,-6,8),2.5,(1,.88,.72)),((3,4,3),2,(1,.82,.52)),((5,-3,2),.84,(.68,.84,1))]:
 sun=b.data.lights.new('light','SUN');sun.energy=power;sun.color=tint;sun.angle=.28
 lamp=b.data.objects.new('lamp',sun);lamp.rotation_euler=V(direction).to_track_quat('Z','Y').to_euler()
 scene.collection.objects.link(lamp)
def spin(point,ang,axis='Y'):
 return M.Translation(point)@M.Rotation(ang,4,axis)@M.Translation(-point)
def cylinder(bottom,top,r,R,mat,cap):
 d=V(top)-V(bottom); q=d.to_track_quat('Z','Y')
 n=24
 verts=[V(origin)+q@V((size*cos(i*2*pi/n),size*sin(i*2*pi/n),0)) for origin,size in [(bottom,r),(top,R)] for i in range(n)]
 faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))]
 me=b.data.meshes.new('prop');me.from_pydata(verts,[],faces);me.materials.append(mat);me.materials.append(cap)
 for p in me.polygons[-2:]:p.material_index=1
 return me
import bmesh
def lump(center,radii,mat,seed=0):
 bm=bmesh.new()
 bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
 for i,v in enumerate(bm.verts):
  v.co=V(center)+V([v.co[j]*radii[j]*(1+.115*sin(i*7+seed)) for j in range(3)])
 me=b.data.meshes.new('load');bm.to_mesh(me);bm.free();me.materials.append(mat)
 return me
slate=material('stone',(.35,.39,.46));chalk=material('pale',(.62,.59,.5))
gold=material('ore',(1,.49,.025));sunny=material('yellow',(1,.81,.14))
red=material('meat',(.65,.034,.015));fat=material('bone',(.98,.84,.57));moss=material('moss',(.065,.18,.078))
for col in range(columns):
 t=(col-1)*2*pi/(columns-1)
 walk=col>0 and not work
 hit=sin(col*pi/columns)**4
 swing=cos(t) if walk else 0
 shift=M.Translation((0,.026*sin(t) if walk else 0,.023*cos(2*t) if walk else 0))
 tr={}
 for p in pose:
  name=p.name; part=name.split('.')[0];side=1 if name.endswith('Right') else -1
  delta=tr[p.parent.name] if p.parent else shift
  a=0
  if part=="Thigh":a=-side*.34*swing-.09 if walk else 0
  elif part=='Shin':a=.09+.58*max(0,-side*sin(t)) if walk else 0
  elif part=='Foot':a=-.12 if walk else 0
  elif part=='Upperarm':a=side*.32*swing
  elif part=='Forearm':a=-.13 if walk else 0
  if output=='porter' and name=='Upperarm.Right':a=-.98
  if output=='porter' and name=='Forearm.Right':a=-1.1
  if output in loads:
   if part=='Upperarm':a=-.43
   if part=='Forearm':a=-.48
  if work:
   if name=='Back':delta=spin(V((0,0,1.1)),hit*.47-.09)
   if name=='Hip':delta=M.Identity(4)
   if name=='Upperarm.Right':a=-1.18+.86*hit
   if name=='Forearm.Right':a=-.66+.6*hit
   if name=='Upperarm.Left':a=-.35
  if output=='tracking':
   if name=='Back':delta=spin(V((0,0,1.1)),.23+.21*hit)
   if part=='Upperarm':a=-.45-.18*hit
   if part=='Forearm':a=-.67
   if name=='Head':a=-.19
  delta=delta@spin(base[name].translation,a)
  tr[name]=delta
  p.matrix=world.inverted()@delta@base[name]
  b.context.view_layer.update()
 graph=b.context.evaluated_depsgraph_get()
 ev=obj.evaluated_get(graph)
 me=b.data.meshes.new_from_object(ev)
 me.transform(ev.matrix_world)
 for idx,mat in enumerate(colors):me.materials[idx]=mat
 zmin=min(v.co.z for v in me.vertices);zmax=max(v.co.z for v in me.vertices)
 parts=[me]
 head=[]
 hair=material('hair',(.065,.024,.014))
 if role=='farmer':
  z=1.845
  x=.045
  head.extend([cylinder((x,0,z-.037),(x,0,z+.034),.253,.155,straw,straw),cylinder((x,0,z+.025),(x,0,z+.125),.158,.103,straw,straw),cylinder((x,0,z+.027),(x,0,z+.062),.163,.146,band,band)])
  for item in head:item.transform(spin(V((x,0,z)),-.21))
 if not woman:
  cap=hair if role!='porter' else band
  head.extend([cylinder((.049,0,1.784),(.049,0,1.853),.132,.101,cap,cap),cylinder((.049,0,1.853),(.043,0,1.89),.101,.047,cap,cap)])
  head.append(cylinder((-.025,0,1.695),(-.025,0,1.797),.076,.084,hair,hair))
  for y in [-.044,.029]:
   head.append(cylinder((.162,y-.022,1.74),(.178,y+.018,1.74),.013,.011,hair,hair))
  head.append(cylinder((.133,-.012,1.613),(.127,-.012,1.666),.041,.062,hair,hair))
 if output in uniforms:
  helmet=output in ('guard','captain')
  cap=steel if helmet else colors[next(i for i,m in enumerate(obj.material_slots) if m.name.startswith('VestCloth'))]
  edge=brass if helmet else band
  head.extend([cylinder((.045,0,1.76),(.045,0,1.808),.199,.18,edge,edge),cylinder((.045,0,1.805),(.04,0,1.934),.172,.078,cap,cap)])
  if output=='captain':head.append(cylinder((.04,0,1.934),(-.11,0,2.062),.046,.058,band,band))
  if helmet:
   for side in [-1,1]:
    shoulder=tr['Upperarm.'+('Right' if side<0 else 'Left')]@V((.035,.218*side,1.472))
    parts.append(cylinder(shoulder-V((0,0,.105)),shoulder+V((0,0,.04)),.14,.109,steel,brass))
  if output=='medic':
   parts.append(cylinder(shift@V((.046,-.205,.91)),shift@V((.046,-.205,1.114)),.13,.139,bark,core))
 if trade in coats:
  cloth={'stonehand':slate,'goldhand':gold,'hunter':moss}[trade]
  head.extend([cylinder((.04,0,1.766),(.04,0,1.81),.185,.179,cloth,cloth),cylinder((.04,0,1.81),(-.028,0,1.982 if trade=='hunter' else 1.92),.181,.045 if trade=='hunter' else .117,cloth,cloth)])
  if trade=='hunter':
   parts.append(cylinder(tr['Back']@V((-.17,0,1.28)),tr['Back']@V((-.16,0,1.51)),.32,.194,moss,moss))
  else:
   head.append(cylinder((.187,0,1.795),(.238,0,1.795),.058,.05,brass,sunny if trade=='goldhand' else chalk))
 for item in head:item.transform(tr['Head']);parts.append(item)
 if work and output!='tracking':
  hand=tr['Hand.Right']@base['Hand.Right'].translation
  a=-.38+hit*2.32
  d=V((sin(a),0,cos(a)))
  n=V((cos(a),0,-sin(a)))
  end=hand+d*.39
  parts.append(cylinder(hand-d*.14,end,.024,.023,bark,bark))
  if output in ('quarry','prospect'):
   for sign in (-1,1):parts.append(cylinder(end,end+n*.245*sign-d*.06,.067,.012,steel,slate))
  else:parts.append(cylinder(end-n*.095,end+n*.115,.059,.072,colors[4],hair))
 if output in loads:
  hands=[tr['Hand.'+side]@base['Hand.'+side].translation for side in ('Right','Left')]
  mid=(hands[0]+hands[1])*.5
  origin=mid+V((.055,0,.018))
  def point(x,y,z):return origin+V((x,y,z))
  if output=='timber':
   for x,z in [(-.098,0),(.098,0),(0,.15)]:
    parts.append(cylinder(point(x,-.57,z),point(x,.57,z),.098,.093,bark,core))
    for end in [-1,1]:parts.append(cylinder(point(x,end*.57,z),point(x,end*.575,z),.052,.052,straw,straw))
   for y in [-.32,.32]:parts.append(cylinder(point(0,y,.05),point(0,y+.034,.05),.207,.207,straw,straw))
  if output in ('stonehaul','goldhaul'):
   for j,(x,y,z) in enumerate([(0,-.245,0),(.02,.22,.01),(.06,0,0),(-.02,-.06,.15)]):
    parts.append(lump(point(x,y,z),(.165,.205,.147),slate if j%2==0 or output=='goldhaul' else chalk,j))
    if output=='goldhaul':
     for k in range(3):parts.append(lump(point(x+.119*cos(k*2),y+.14*sin(k*2),z+.091),(.084,.09,.078),gold if k%2 else sunny,k))
  if output=='meathaul':
   parts.extend([cylinder(point(0,-.56,.09),point(0,.12,0),.058,.088,fat,fat),lump(point(0,-.56,.09),(.098,.072,.088),fat),lump(point(0,.065,0),(.208,.4,.209),red),lump(point(.012,.268,0),(.213,.175,.215),fat),lump(point(.023,.296,.008),(.2,.181,.201),red),lump(point(.045,.464,.014),(.061,.025,.06),fat)])
 if output=='porter':
  z=1.615+shift.translation.z
  parts.append(cylinder((-.69,-.25,z),(.69,-.25,z),.113,.121,bark,core))
 for row in range(rows):
  pos=rot@V(((col-(columns-1)/2)*cell,((rows-1)/2-row)*cell-.76,0))
  matrix=M.Translation(pos)@M.Rotation(row*pi/4,4,'Z')@M.Translation((0,0,-zmin))
  for part in parts:
   actor=b.data.objects.new(role,part);scene.collection.objects.link(actor);actor.matrix_world=matrix
scene.render.engine='CYCLES';scene.cycles.samples=4 if preview else 16
scene.cycles.max_bounces=1;scene.cycles.use_denoising=False
scene.render.resolution_x=columns*192;scene.render.resolution_y=rows*192
scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=os.path.join(dest,output+'.png')
b.ops.render.render(scene=scene.name,write_still=True)
