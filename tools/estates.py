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
 elif k==13:
  # Long parapet with a continuous stone face.
  for j in range(6):
   for i in range(7):
    box((i-3)*.84,0,j*.38,.827,1.4,.37,random.choice(['878476','a59f8c','99917d','b2a794']))
  box(0,0,2.28,6,1.64,.19,trim)
  for i in range(8):
   box((i-3.5)*.77,-.59,2.47,.49,.38,.52,stone)
 elif k==14:
  for side in [-1,1]:
   home(side*2,0,0,1.48,2.12,2.23,False,False)
   box(side*2,0,2.23,1.65,2.29,.2,stone)
  home(0,0,2.4,5.33,1.97,.93,False)
  for x in [-1.1,1.1]:box(x,-.92,0,.23,.24,2.5,trim)
  for x in range(-4,5):box(x*.24,-.94,1.97,.1,.095,.48,timber)
 elif k==16:
  for x in [-1.28,1.28]:
   home(x,.52,0,1.96,2.8,1.57)
  fence(0,-1.86,4.65)
 elif k==17:
  # A stepped library court with a tall reading room.
  for i in range(4):box(0,-1.99+i*.28,0,2.42-i*.13,.38,.13*(i+1),cream)
  box(0,.46,0,5.14,2.98,.51,stone)
  home(0,.52,.51,4.58,2.34,1.58)
  for x in [-2,-1,1,2]:
   beam((x,-1.05,.48),(x,-1.05,2.17),.108,cream)
  home(0,.56,2.6,2.62,1.74,1.08,False,nation!=2)
  if nation==2:ball(0,.57,3.67,1.49,1.14,1.01,'308180',20)
  for x in [-1.83,1.83]:
   box(x,-1.69,0,.73,.53,.73,stone)
   ball(x,-1.69,1.03,.42,.38,.65,'486637')
 elif k==18:
  # A white ward with two green awnings and a prominent medical sign.
  for x in [-1.76,1.76]:
   box(x,.13,0,1.65,3.38,1.48,'f3e8cf')
   for z in [.12,1.37]:box(x,.13,z,1.78,3.43,.12,trim)
   for y in [-1,-.24,.52,1.28]:box(x+.84,y,.51,.06,.4,.61,'31584d')
   for dx in [-.43,.43]:box(x+dx,-1.58,.42,.48,.1,.75,'31584d')
   for j in range(9):box(x,.13+(j-4)*.4,1.53,1.87,.398,.15,'428374' if j%2 else '36695c')
  box(0,.13,0,1.92,3.77,2.82,'ffeed8')
  roof(0,.13,2.82,1.99,3.85)
  box(0,-1.8,0,1.05,.2,1.32,timber)
  for w,h in [(1.34,.43),(.43,1.34)]:box(0,-1.9,2.09-h/2,w,.12,h,'b62223')
  for x in [-1.99,1.99]:
   for j in range(3):ball(x+j*.22,-1.97,.34,.24,.22,.33,'588148')
 elif k==12:
  # Round grain stores with straw caps and dark timber bands.
  for x,y,h,r in [(-1.45,.81,2.23,1.07),(.95,.83,2.76,1.14),(.02,-1.05,1.74,1.01)]:
   beam((x,y,.1),(x,y,h),r,'d79442',n=22)
   for j in range(16):
    a=j*pi/8
    beam((x+r*cos(a),y+r*sin(a),.1),(x+r*cos(a),y+r*sin(a),h),.046,light)
   for z in [.17,h*.6,h-.16]:beam((x,y,z),(x,y,z+.11),r+.055,timber,n=22)
   for j in range(4):
    beam((x,y,h+j*.25),(x,y,h+j*.25+.3),r*(1.18-j*.27),['d7a547','e7bc60','d59430','efd07a'][j],r*(.88-j*.27),20)
   ball(x,y,h+1,.12,.12,.19,trim)
   box(x,y-r,.21,.62,.17,.92,timber)
  for x,y in [(1.54,-1.46),(2,-.92),(2.28,-1.62),(-1.86,-1.41)]:
   ball(x,y,.45,.39,.36,.45,cream)
   beam((x,y,.77),(x,y,.97),.13,light,.23)
 elif k==11:
  # Open-front forge. The offset chimney stays visible at low zoom.
  home(-1,.9,0,2.94,1.76,1.69)
  roof(-1,-.91,1.76,2.96,1.6)
  for x in [-2.36,.36]:box(x,-1.64,0,.16,.16,1.83,trim)
  for i in range(12):
   w=max(.86,1.96-i*.16)
   box(1.55,.06,i*.35,w,w,.344,['685653','87736a','64514b'][i%3])
  for z in [3.62,4.12]:box(1.55,.06,z,1.13,1.13,.18,dark)
  box(1.55,.06,4.3,.71,.71,.02,'201919')
  box(1.55,-.93,.19,1.56,.48,1.16,dark)
  box(1.55,-1.2,.29,1.17,.11,.87,'ee5013')
  for j in range(5):ball(1.13+.2*j,-1.28,.48,.16,.14,.18+.25*(j%2),'ffcd43')
  for z,w in [(.07,1.43),(.41,.69),(.76,1.58)]:box(-.78,-1.78,z,w,.62,.33,'43414a')
 elif k==7:
  # Walled drill yard with tall standards.
  home(0,1.05,0,4.48,1.59,2.13)
  for side in [-1,1]:
   x=side*2.16
   box(x,-.86,0,.44,2.62,.96,stone)
   box(x,-.86,.97,.57,2.69,.16,trim)
   for j in range(3):
    y=-1.87+j*.9
    box(x,y,1.12,.47,.44,.45,stone)
   box(x,-1.94,0,.145,.145,4.12,timber)
   ball(x,-1.94,4.12,.137,.137,.18,gold)
   u=x-side*.49
   box(u,-1.94,3.93,1.28,.11,.11,gold)
   box(u,-1.94,2.14,.95,.09,1.79,'b82225')
   for z in [2.57,3.12]:
    for d in [-1,1]:beam((u,-2,z),(u+d*.34,-2,z+.32),.086,gold)
   for j in range(2):
    u=side*(1.11+.52*j)
    beam((u,-.41,.86),(u,-.61,.86),.43,gold,n=12)
    beam((u,-.6,.86),(u,-.69,.86),.36,'872725',n=12)
    ball(u,-.68,.86,.14,.12,.14,gold)
 elif k==8:
  # Open bays with permanent horse silhouettes, separate from roaming units.
  box(0,1.54,.06,5.06,.19,2.18,timber)
  roof(0,.57,2.17,5.14,2.34)
  for x in [-2.52,-.84,.84,2.52]:
   box(x,-.55,0,.18,.18,2.29,trim)
   box(x,.42,0,.14,2.62,1.26,light)
  for x,col in [(-1.68,'a96432'),(0,'e7d5b6'),(1.68,'563323')]:
   ball(x,.32,1.02,.52,.83,.64,col)
   beam((x,.15,1.07),(x,-.91,1.76),.43,col,.29)
   ball(x,-1.07,1.63,.32,.41,.4,col)
   ball(x,-1.4,1.45,.24,.26,.23,'473027')
   for side in [-1,1]:
    beam((x+.18*side,-.98,1.81),(x+.25*side,-.95,2.16),.099,col,.02)
    ball(x+.255*side,-1.28,1.72,.048,.048,.058,dark)
   box(x,-.84,.07,1.54,.13,.86,timber)
  fence(0,-2.05,5.33)
 elif k in [1,3,4,9,10,19,20]:
  if k==3:
   roof(-.4,.64,2.17,4.3,2.2)
   for x in [-2.34,1.51]:
    for y in [-.43,1.61]:box(x,y,0,.22,.22,2.23,timber)
   for j in range(7):beam((-2.3,.54,.26+j*.26),(1.58,.54,.26+j*.26),.14,light)
  elif k==4:
   home(-1.5,.85,0,1.85,1.63,1.39)
   for x in [.47,2.27]:beam((x,1.21,0),(1.33,1.21,3.8),.14,timber)
   beam((1.33,1.3,3.66),(1.33,-1.19,3.66),.16,light)
   beam((1.33,.83,2.04),(1.33,-.67,3.61),.09,timber)
   beam((1.33,-1.08,1.79),(1.33,-1.08,3.71),.039,dark)
   box(1.33,-1.08,1.45,1,.8,.64,stone)
   box(1.33,-1.08,1.6,1.05,.84,.11,dark)
  elif k==19:
   home(-1.19,1.03,0,2.42,1.55,1.42)
   for x in [-2.6,2.6]:
    for j in range(6):box(x,-2+.78*j,0,.12,.13,.91,timber)
    for z in [.31,.66]:box(x,-.06,z,.11,4.1,.12,light)
   for x,y in [(.68,.72),(1.35,-.6)]:
    ball(x,y,.57,.53,.39,.39,'f0e0b9')
    ball(x+.45,y-.21,.68,.25,.2,.24,'49352a')
    for dx in [-.27,.27]:box(x+dx,y-.17,0,.12,.12,.47,timber)
  elif k==20:
   home(-1.43,.83,0,1.9,1.87,1.54)
   beam((1,.33,0),(1,.33,4.04),.083,timber)
   for j in range(8):
    z=1.25+j*.32
    mesh([(1,.33,z),(1,.33,z+.32),(2.64-j*.2,.33,z+.32),(2.84-j*.2,.33,z)],[(0,1,2,3)],'f5ddab' if j%3 else '287988')
   for z in [.27,.55]:beam((-.48,.33,z),(2.36,.33,z),.23,light)
  else:home(-.48,.64,0,3.97,2.62,1.91)
  if k==1:
   box(-1.58,.57,1.9,.55,.58,1.76,stone);box(-1.58,.57,3.6,.69,.7,.21,timber)
  if k in [1,19]:fence(.1,-2.08,5.36)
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
  if k==9:
   for x in [-1.7,.05,1.8]:
    for r,color in [(.56,cream),(.37,red),(.19,cream),(.09,red)]:beam((x,-1.34,1),(x,-1.5+r*.2,1),r,color,n=20)
    box(x,-1.36,0,.13,.18,1,timber)
  if k==20:
   for j in range(6):box(1.96,-2+j*.36,.11,2.4,.34,.14,light)
   for i in [1.15,2.84]:box(i,-2,0,.16,.16,.72,timber)
 elif k==22:
  home(-.45,.96,0,4.1,2.02,2.12)
  for x in [-1.94,1.85]:
   box(x,-1.3,0,.18,.18,2.52,timber)
   beam((x,-1.3,1.65),(x*.64,-1.3,2.44),.075,light)
  box(0,-1.3,2.42,4.6,.25,.19,trim)
  for z in [.35,.64,.93]:beam((-1.55,-.62,z),(1.34,-.62,z),.16,light)
  for x in [-.95,1.23]:
   for i in range(12):
    def rim(t):return (x+.62*cos(t*pi/6),-1.66,.67+.62*sin(t*pi/6))
    beam(rim(i),rim(i+1),.085,timber)
    beam((x,-1.66,.67),rim(i),.04,light)
   beam((x,-1.8,.67),(x,-1.56,.67),.13,gold)
 elif k==23:
  home(-.62,.6,0,3.22,2.4,2.2)
  tower(1.18,.24,0,2.26)
  for i in range(4):box(-.63,-1.86+i*.28,0,2,.3,.12*(i+1),cream)
  for x in [-2.22,.98]:
   box(x,-1.42,0,.28,.28,1.48,stone)
   ball(x,-1.42,1.66,.22,.22,.3,gold)
 elif k==24:
  for x in [-.94,.94]:
   for y in [-.84,.84]:
    box(x,y,0,.21,.21,3.8,timber)
    beam((x,y,0),(-x,y,2.73),.08,light)
    beam((x,y,0),(x,-y,2.73),.08,light)
  box(0,0,2.7,2.64,2.34,.2,trim)
  fence(-1.5,-1.8,2)
  roof(0,0,3.76,2.48,2.17)
  for i in range(11):box(0,-1.82+.08*i,i*.26,.9,.15,.09,light)
  for x in [-.44,.44]:beam((x,-1.82,0),(x,-.96,2.84),.063,timber)
 elif k==25:
  for i in range(18):
   x=-2.64+i*.31;h=1.88+random.random()*.18
   beam((x,0,0),(x,0,h),.167,random.choice([light,timber,'90552c']))
   beam((x,0,h),(x,0,h+.34),.169,'dfb776',.01)
  for h in [.42,1.53]:box(0,-.19,h,5.6,.14,.18,timber)
  for x in [-2,0,2]:beam((x,-.96,0),(x,-.22,1.48),.12,light)
 elif k==26:
  for i in range(4):box(0,0,i*.22,5.6-i*.28,4.4-i*.22,.22,cream if i%2 else stone)
  for i in range(3):
   w=4.12-i*.92;z=.88+i*1.78
   home(0,0,z,w,w*.7,1.18,i==0)
   for x in [-1,1]:beam((x*w*.45,0,z+1.16),(x*w*.45,0,z+1.71),.12,gold,.035)
  beam((0,0,5.5),(0,0,6.85),.21,gold,.03)
  ball(0,0,6.46,.23,.23,.25,gold)
 elif k==27:
  home(-.55,.96,0,3.4,1.93,1.84)
  for x in [-.86,.86]:box(x,-.65,0,.25,.29,1.7,timber)
  box(0,-.65,1.65,2.36,.35,.25,light)
  box(0,-.55,0,1.55,.1,1.64,dark)
  for x in [-.53,.53]:box(x,-1.27,.1,.1,1.86,.1,light)
  for i in range(32):
   x=random.choice([-1.77,1.74])+random.uniform(-.57,.57)
   ball(x,random.uniform(-1.75,-.55),.31,.43,.44,random.uniform(.36,1.12),random.choice([gold,'e4a332','755e48']),7)
args=sys.argv[sys.argv.index('--')+1:]
for nation in range(3):
 tiles,wall,trim=[(['314653','466470','405866'],'ecc583','a6301c'),(['4e5268','63697b','454956'],'e1bf85',timber),(['ab4326','cf6137','bd4825'],'ead2a6','974230')][nation]
 for k in (map(int,args) if args else [*range(21), *range(22,28)]):
  random.seed(75+k)
  scale=12 if k==26 else 10.2 if k in [0,5,6,15,16,23,24] else 8.4
  transform=M.Translation(view@V((0,-scale*.23,0)))@M.Rotation(-pi/6,4,'Z')
  design(k)
  render('art/estates/%d-%d'%(nation,k),1024 if k in (0,15) else 512,scale)
