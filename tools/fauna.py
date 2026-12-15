"""Orthographic animal cycles. Four feeding poses, eight travelling poses."""
exec(open('tools/valley_mesh.py').read())
scene.cycles.samples=14
coat={'deer':'b16532','horse':'8b4829','donkey':'938272','cow':'f4eee0','sheep':'f5e8cd','pig':'e69378','boar':'60412e','wolf':'766d65','bear':'64412d','rabbit':'c8a378','hen':'bd5427','bird':'e3e8ec','fish':'45918b'}
dark='312120';white='fff0d3';tan='ddba80'
def animal():
 if kind=='fish':
  ball(0,0,1,.91,.31,.41,color)
  ball(.57,0,1,.34,.31,.34,'7cb7aa')
  for s in [-1,1]:
   ball(.63,.29*s,1.07,.066,.044,.072,dark,6)
   beam((-.67,0,1),(-1.16,.37*sin(t),1+s*.32),.088,'d77a39',.148)
   beam((.24,0,1),(-.13,.52*s,.88),.12,'b0c8a5',.02)
  return
 if kind in ('bird','hen'):
  fly=kind=='bird'
  ball(0,0,.78,.6,.44,.43,color)
  ball(.45,0,1.14-eat*.29,.28,.26,.3,color)
  beam((.66,0,1.13-eat*.29),(.98,0,1.09-eat*.29),.127,'e6ac23',.01)
  if not fly:ball(.45,0,1.43-eat*.29,.18,.06,.12,'d02312')
  for s in [-1,1]:
   ball(.56,.213*s,1.18-eat*.29,.045,.038,.052,dark,6)
   if fly:
    tip=1.32*s
    mesh([(.35,0,1),(.23,tip*.6,1.1+.46*sin(t)),(-.28,tip,1+.81*sin(t)),(-.46,tip*.66,.9+.38*sin(t)),(-.47,0,1)],[(0,1,3,4),(1,2,3)],white)
   else:
    beam((-.33,0,.8),(-.82,.21*s,1.26),.23,dark,.072)
    beam((0,.15*s,.68),(.23*s*sin(t),.15*s,.08),.055,tan)
  return
 tall=kind in ('deer','horse','donkey')
 heavy=kind in ('cow','bear','boar','pig','sheep')
 h=(1.29 if tall else 1.04 if heavy else .91)+.044*cos(t*2)
 w=.81 if tall or heavy else .69
 thick=.48 if heavy else .35
 fur=dark if kind in ('sheep','horse') else color
 ball(-.09,0,h,w,thick,thick,color,12)
 if kind=='bear':
  ball(.27,0,h+.16,.59,.51,.54,color)
 if kind=='boar':
  for j in range(9):
   x=-.59+.11*j
   beam((x,0,h+.26),(x-.11,0,h+.49+.12*sin(j*pi/10)),.126,dark,.018)
 if kind=='wolf':
  ball(.23,0,h-.03,.36,.342,.36,'b5aa95')
 if kind=='rabbit':
  ball(-.39,0,h,.52,.413,.46,color)
 if kind=='cow':
  for x in [-.5,.21]:ball(x,0,h+.08,.25,.48,.39,dark)
 if kind=='sheep':
  for i in range(14):ball((i%5-2)*.29-.1,(-1 if i<5 else 1 if i<10 else 0)*.295,h+(.29 if i>=10 else .06),.29,.26,.28,color,7)
 for s in [-1,1]:
  for front in [-1,1]:
   x=.5*front-.09;y=s*thick*.58
   a=t+pi*(s>0)+pi*(front>0)
   step=.34*sin(a) if walking else 0
   knee=(x+step*.48-front*.074,y,h*.48+abs(step)*.14)
   foot=(x+step,y,.09+(max(0,cos(a))*.2 if walking else 0))
   r=.158 if heavy else .095
   beam((x,y,h),knee,r*1.55,color,r*.73)
   beam(knee,foot,r*.73,fur,r*.55)
   ball(*foot,r*.94,r*.79,.09,dark,7)
 tail={'deer':.27,'rabbit':.12,'pig':.16,'sheep':.14}.get(kind,.65)
 beam((-.67,0,h+.12),(-.75-tail*.53,.13*sin(t),h-tail),.152,white if kind in ('deer','rabbit') else dark,.077)
 angle=(1.06 if tall else .36)-eat*(1.98 if tall else 1.35)
 length=.95 if tall else .73
 X=.39+length*cos(angle);Z=h+length*sin(angle)
 beam((.34,0,h),(X,0,Z),thick*.91,color,.18)
 if kind in ('horse','donkey'):beam((.21,0,h+.18),(X-.08,0,Z+.22),.145,dark,.083)
 ball(X,0,Z,.305,.244,.26,fur)
 ball(X+.24,0,Z-.122,.24,.184,.154,tan if kind not in ('pig','boar') else 'bc7660')
 for s in [-1,1]:
  ball(X+.126,.214*s,Z+.05,.049,.039,.05,'191619',6)
  base=(X-.11,.12*s,Z+.14)
  if kind=='bear':ball(X-.09,.203*s,Z+.2,.113,.094,.104,color)
  elif kind=='rabbit':beam(base,(X-.35,s*.26,Z+.74),.088,fur,.073)
  else:beam(base,(X-.24,s*.26,Z+(.56 if kind=='donkey' else .34)),.106,fur,.036)
  if kind=='boar':beam((X+.27,.15*s,Z-.22),(X+.46,.22*s,Z+.018),.057,white,.008)
  if kind=='cow':beam(base,(X,.53*s,Z+.34),.092,white,.01)
  if kind=='deer':
   tip=(X-.27,s*.39,Z+.74)
   beam(base,tip,.047,tan,.019)
   for i in range(2):beam(V(base).lerp(V(tip),.32+i*.31),(X+.12-i*.15,s*(.3+i*.1),Z+.55+i*.18),.037,tan,.009)
for kind in (sys.argv[sys.argv.index('--')+1:] or coat):
 color=coat[kind]
 cell=4.12 if kind in ('deer','horse','donkey') else 3.66
 for row in range(8):
  for col in range(12):
   walking=col>=4
   t=(col-4)*pi/4 if walking else col*pi/3
   eat=0 if walking else (1-cos(t))*.5
   transform=M.Translation(view@V(((col-5.5)*cell,(3.5-row)*cell-cell*.261,0)))@M.Rotation(row*pi/4,4,'Z')
   animal()
 render('art/fauna/'+kind,192,cell,12,8)
