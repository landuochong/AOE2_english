exec(open('tools/valley_mesh.py').read())
timber='633722';light='bc8245';dark='302432';gold='edb44b';stone='a49980';cream='ead39c';red='af4027'
def roof(x,y,z,w,d):
 h=d*[.23,.48,.31][nation]
 w+=.47;d+=.47
 # Sloped roof with individually raised seams and turned-up eaves
 def pt(u,v):
  flare=(abs(u)**4*.32+.12)*(1-v)**3 if nation==0 else 0
  return x+u*(w/2-v*d*[.34,0,.42][nation]), y+side*d/2*(1-v),z+h*(v**1.4 if nation==0 else v)+flare
 for side in [-1,1]:
  count=int(w*4)
  for i in range(count):
   u=i*2/count-1;v=u+2/count
   for j in range(5):
    pts=[pt(a,k/5) for a,k in [(u,j),(v,j),(v,j+1),(u,j+1)]]
    mesh(pts,[(0,1,2,3)],random.choice(tiles))
    beam(pts[0],pts[3],.029,tiles[1],n=5)
    if j==0:beam(*pts[:2],.074,trim)
  for u in [-1,1]:
   for j in range(5):
    a=pt(u,j/5);c=pt(u,(j+1)/5)
    mesh([(x+u*w/2,y,z),a,c],[(0,1,2)],tiles[0] if nation!=1 else cream)
    beam(a,c,.068,trim)
   beam(pt(u,0),(x+u*w/2,y,z),.075,trim)
   if nation==0:ball(*pt(u,0),.1,.1,.14,gold)
 beam(pt(-1,1),pt(1,1),.106,trim)
def home(x,y,z,w,d,h,door=True,top=True):
 box(x,y,z,w,d,h,wall)
 box(x,y,z,w+.14,d+.14,.26,stone)
 for a in [0,h-.15]:
  box(x,y,z+a+.08,w+.17,d+.17,.11,trim)
 for axis in range(2):
  length=[w,d][axis];num=max(2,round(length/1.25))
  for i in range(num+1):
   q=length*(i/num-.5)
   u,v=(x+w/2,y+q) if axis else (x+q,y-d/2)
   box(u,v,z,.145,.145,h,trim)
   if i==num:break
   dx,dy=(0,1) if axis else (1,0)
   u+=dx*length/num/2;v+=dy*length/num/2
   entry=door and not axis and i==num//2
   ww=length/num*.66;hh=h*(.81 if entry else .43)
   base=z+(.09 if entry else .39*h)
   for offset,width,depth,color in [(0,ww+.14,.1,light),(.02,ww,.13,dark),(0,.048,.2,trim)]:
    box(u,v,base+offset,width if dx else depth,depth if dx else width,hh,color)
   if entry:box(u,v-.22,z,ww+.38,.67,.18,stone)
   else:box(u,v,base+hh*.57,ww if dx else .19,.19 if dx else ww,.05,gold)
   if nation==1 and not entry:beam((u-.43*dx,v-.43*dy,z+.23),(u+.43*dx,v+.43*dy,base),.054,timber)
 if top:roof(x,y,z+h,w,d)
def tower(x,y,z,h):
 home(x,y,z,2.35,2.35,h,False,False)
 box(x,y,z+h,2.92,2.92,.24,stone)
 home(x,y,z+h+.24,2.53,2.53,1.27,False,nation!=2)
 if nation==2:
  ball(x,y,z+h+1.5,1.43,1.43,1.24,'478582',18)
  beam((x,y,z+h+2.7),(x,y,z+h+3.17),.115,gold,.012)
def fence(x,y,w):
 for i in range(7):box(x+w*(i/6-.5),y,0,.1,.1,.77,timber)
 for h in [.24,.56]:box(x,y,h,w+.1,.095,.09,light)
def design(k):
 box(0,0,-.1,5.6,4.45,.16,'99794d' if k in [2,4,8] else stone)
 if k in (0,15):
  home(0,.54,0,5,2.87,2.24,True,k==0)
  if k==0:
   home(-.4,.63,2.46,3.25,2,1.56,False,nation!=2)
   if nation==2:
    ball(-.4,.63,4,1.62,1.26,1.46,'42958a',24)
    beam((-.4,.63,5.34),(-.4,.63,5.94),.15,gold,.02)
   for i in [-1,1]:home(1.96*i,-1.03,0,1.33,2.04,1.62,False)
   for i in range(4):box(0,-2+i*.29,0,2.4,.33,.1+i*.102,cream)
  else:
   for i in [-1,1]:tower(i*1.79,-.68,0,2.69)
   home(0,1.15,2.26,2.65,1.67,2.35)
 elif k==2:
  for i in range(9):
   x=-2.45+i*.61
   box(x,0,0,.36,4.19,.16,'80502a')
   for j in range(14):
    y=-1.9+j*.29
    for sign in [-1,1]:
     beam((x,y,.15),(x+sign*.2,y,random.uniform(.42,.8)),.097,random.choice(['d7ad36','8d9d2c','f8cd4d']),.013,5)
  fence(0,-2.15,5.46);fence(0,2.15,5.46)
 elif k==5:tower(0,0,0,3.3)
 elif k==6:
  beam((0,0,0),(0,0,3.85),1.75,wall,1.18,18)
  beam((0,0,3.84),(0,0,5.13),1.54,tiles[0],.065,18)
  box(0,-1.51,0,.84,.41,1.6,timber)
  for z in [1.55,3.6]:beam((0,0,z),(0,0,z+.16),1.59 if z<2 else 1.34,trim,n=18)
 elif k in [13,14]:
  for x in [-2.09,2.09]:tower(x,0,0,1.83)
  home(0,0,1.91,2.06,1.98,.86,False,k==14)
  if k==13:
   box(0,0,0,2,1.86,2,wall)
   for i in range(5):box(-.8+i*.4,0,2.74,.24,1.92,.42,stone)
 elif k in [16,17,18]:
  home(-.76,0,0,3.18,3.5,2.2)
  if k==16:tower(1.35,.03,0,2.56)
  elif k==17:home(1.47,.44,0,1.49,3,2.96,False)
  else:
   home(1.52,0,0,1.51,3.5,1.6,False)
   for w,h in [(1.13,.29),(.29,1.13)]:box(-.76,-1.87,1.42-h/2,w,.13,h,red)
 elif k in [1,3,4,7,8,9,10,11,12,19,20]:
  home(-.48,.64,0,3.97 if k!=4 else 2.8,2.62,1.91 if k!=7 else 2.71)
  if k in [1,11]:
   box(-1.58,.57,1.9,.55,.58,1.76,stone);box(-1.58,.57,3.6,.69,.7,.21,timber)
  if k in [1,8,19]:fence(.1,-2.08,5.36)
  if k==3:
   for j in range(3):
    for i in range(5-j):
     y=-1.96+i*.38+j*.19;z=.27+j*.32
     beam((-2,y,z),(1.3,y,z),.19,timber)
     beam((1.3,y,z),(1.33,y,z),.14,light)
   for x in [1.87,2.19,2.51]:box(x,.21,0,.25,.42,2.18,light)
  if k==4:
   for i in range(23):
    ball(random.uniform(-.5,2.4),random.uniform(-2,-.65),.26,.52,.43,random.uniform(.31,1.1),random.choice([stone,'666268','cebd98']),6)
  if k==7:
   for x in [-1.93,1.08]:
    box(x,-.84,.6,.79,.11,1.96,red)
    box(x,-.925,.65,.12,.09,1.82,gold)
    box(x,-.91,2.55,.95,.15,.11,light)
   for x in [-2.22,2.22]:
    box(x,-1.74,.01,.16,.16,3.63,timber)
    ball(x,-1.74,3.67,.13,.13,.15,gold)
    mesh([(x,-1.74,3.57),(x+1.16,-1.82,3.12),(x,-1.74,2.72)],[(0,1,2)],red)
   for i in range(4):box(-.45,-2+i*.32,0,1.64,.34,.1+.08*i,stone)
  if k==8:
   roof(-.49,-1.22,1.67,4.33,1.25)
   for i in [-2.46,-1.13,.22,1.47]:box(i,-1.84,0,.15,.15,1.74,timber)
   for j in range(3):box(2.12,.01,j*.46,1.12,1.15,.45,'d2a642')
  if k==19:
   for i in range(3):
    beam((1.97,.62+i*.47,0),(1.97,.62+i*.47,1.33),.36,'c59839',.31)
   for x in [-2,1.6]:box(x,-1.45,.04,.73,.99,.36,light)
  if k==10:
   for i in range(11):box(-2+i*.39,-1.25,1.48,.39,1.48,.14,cream if i%2 else red if k==10 else trim)
   for x in [-2,1.9]:box(x,-1.9,0,.1,.1,1.5,timber)
   for i in range(6):
    x=-1.77+i*.67
    box(x,-1.65,0,.62,.73,.5,light)
    for a in [-.16,.13]:ball(x+a,-1.68,.57,.16,.19,.19,[red,gold,'769431'][i%3])
  if k in [9,11,12]:
   for x in [-1.7,.05,1.8]:
    if k==9:
     for r,color in [(.56,cream),(.37,red),(.19,cream),(.09,red)]:beam((x,-1.34,1),(x,-1.5+r*.2,1),r,color,n=20)
     box(x,-1.36,0,.13,.18,1,timber)
    else:
     for j in range(2 if k==12 else 1):beam((x,-1.46,j*.71),(x,-1.46,j*.71+.7),.38,light,n=12)
   if k==11:
    beam((1.88,.1,0),(1.88,.1,2.81),.86,'544642',.4)
    beam((1.88,.1,2.81),(1.88,.1,3),.53,stone)
  if k==20:
   for j in range(6):box(1.96,-2+j*.36,.11,2.4,.34,.14,light)
   for i in [1.15,2.84]:box(i,-2,0,.16,.16,.72,timber)
args=sys.argv[sys.argv.index('--')+1:]
for nation in range(3):
 tiles,wall,trim=[(['314653','466470','405866'],'ecc583','a6301c'),(['4e5268','63697b','454956'],'e1bf85',timber),(['ab4326','cf6137','bd4825'],'ead2a6','974230')][nation]
 for k in (map(int,args) if args else range(21)):
  random.seed(75+k)
  scale=10.2 if k in [0,5,6,15,16] else 8.4
  transform=M.Translation(view@V((0,-scale*.23,0)))@M.Rotation(-pi/6,4,'Z')
  design(k)
  render('art/estates/%d-%d'%(nation,k),1024 if k in (0,15) else 512,scale)
