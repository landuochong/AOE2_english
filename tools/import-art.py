"""Copy unmodified upstream sprites and project Rouver island 3 into map coordinates."""
from pathlib import Path
import sys,json,sqlite3,shutil
from collections import defaultdict
src=Path(sys.argv[1]).resolve()
out=Path('art/uh')
for f in ['LICENSE','AUTHORS.md','licenses/CC-BY-SA','licenses/GPL']:
 shutil.copyfile(src/'doc'/f,out/Path(f).name)
shutil.copyfile(src/"content/maps/rouver.sqlite",out/"rouver.sqlite")
base=src/'content/gfx'
files={}
def copy(name,path,anim=False):
 paths=sorted(base.glob(path+'/*.png'),key=lambda p:int(p.stem))
 if not paths: raise ValueError(path)
 if not anim: paths=paths[:1]
 files[name]=[]
 for p in paths:
  dest=out/p.relative_to(base)
  dest.parent.mkdir(parents=True,exist_ok=True)
  shutil.copyfile(p,dest)
  files[name].append(str(dest))
def obj(name,path,angle=45):
 copy(name,path+'/idle/'+str(angle))
for i in range(5):obj('rock'+str(i),'terrain/ambient/as_rock'+str(i))
for i,p in enumerate(sorted((base/'terrain/trees').iterdir())):
 copy('tree'+str(i),str(p.relative_to(base))+'/idle_full/45')
for i in [0,1,2]: obj('tent'+str(i),'buildings/sailors/residential/as_tent'+str(i),135)
obj('depot','buildings/sailors/storagetent/*',135)
obj('hall','buildings/pioneers/mainsquare/*',135)
obj('town','buildings/settlers/tavern/*',135)
obj('square','buildings/citizens/mainsquare/*',135)
for sex in ['male','female']:
 for angle in range(0,360,45):
  copy(sex+str(angle),f'units/inhabitant/pioneer/as_pioneer{sex}0/move/{angle}',True)
  copy(sex+'idle'+str(angle),f'units/inhabitant/pioneer/as_pioneer{sex}0/idle/{angle}')
obj('hut','buildings/pioneers/residential/as_hut0',135)
obj('tower','buildings/pioneers/tower_wooden/*',135)
obj('lumber','buildings/sailors/lumberjack/*',135)
obj('pit','buildings/citizens/as_stone_pit0',135)
copy('farm','buildings/citizens/as_cornfield0/idle_full/45')
obj('ore','terrain/resources/as_stonedeposit0')
obj('dock','buildings/sailors/fisherman/*',135)
obj('boat','units/ships/fishers/*',135)
for i in [45,225,315]:copy('deer'+str(i),'units/animals/as_reddeer0/idle/'+str(i),True)
copy('fish','terrain/resources/as_fish0/idle/45',True)
for unit,angle in [('lumberjack',225),('carrier',45),('hunter',135),('fisherman',315)]:
 for action in ['move','move_full','work','idle']:
  if action=='work' and unit=='carrier': continue
  copy(unit+action,'units/'+unit+'/*/'+action+'/'+str((angle+180)%360 if action=='move_full' else angle),True)
for angle in range(0,360,45):
 for action in ['move_full','idle_full','work','idle']:
  copy('wood'+action+str(angle),f'units/lumberjack/*/{action}/{angle}',True)
for num in [4,5,6,8,13,28,51,52]:
 shutil.copyfile(src/f'content/gui/icons/resources/32/{num:03}.png',out/f'item{num}.png')
for angle in range(0,360,45):
 copy('farmer'+str(angle),f'units/farmer/*/move/{angle}',True)
 copy('farmeridle'+str(angle),f'units/farmer/*/idle/{angle}')
copy('farmeridle','units/farmer/*/idle/45',True)
copy('ocean','base/moderate/ts_deep0/straight/45')
db=sqlite3.connect('file:'+str(src/'content/maps/rouver.sqlite')+'?mode=ro',uri=True)
tiles=[]
for x,y,t,action,rotation in db.execute('select x,y,ground_id,action_id,rotation from ground where island_id=3 order by y-x'):
 for sign in [1,-1]:
  u=(815 if sign==1 else 1035)+sign*(x+y-231)*30
  v=411+sign*(y-x+9)*15
  if not (-450<u<1650 and -370<v<1140):continue

  style=['deep','shallow','shallow-deep','grass','grass-beach','beach-shallow','beach'][t]
  rot=(rotation+(180 if sign<0 else 0))%360 if t in [2,4,5] else 45
  key=style+str((x*y+x)%6 if t==3 else 0)+'/'+action+'/'+str(rot)
  if key not in files:copy(key,'base/moderate/ts_'+key)
  tiles.append([u,v,t,key,sign])
Path('art/manifest.js').write_text('const sources='+json.dumps(files,separators=(',',':'))+', mapTiles='+json.dumps(sorted(tiles,key=lambda a:a[1]),separators=(',',':'))+';\n')
print(len(tiles),sum(map(len,files.values())))
