"""Convert Natural Earth 1:10m land polygons to compact scan lines. No runtime downloads."""
import sys,struct,zipfile,math,json
# Each crop: west, south, east, north. Rows run north to south.
maps = {
 "英伦群岛":(-12,49,3,59.5),
 "丹麦群岛":(6.8,54.1,15.4,57.95),
 "濑户内海":(130.65,33.05,135.6,35.06),
 "爱琴海":(21.25,35,29.15,41.2),
 "渤海湾":(116.75,36.55,124.7,41.0),
 "地中海":(-6.7,30.2,36.8,46.4),
 "波罗的海":(9,53.2,31,61.5),
 "海峡两岸":(116.0,21.5,123,26.2),
 "日本列岛":(126,30,146.5,45.8),
 "挪威峡湾":(4.65,59.15,7.7,61.35),
}
z=zipfile.ZipFile(sys.argv[1])
buf=z.read("ne_10m_land.shp")
pos=100
rings=[]
while pos<len(buf):
 size=struct.unpack_from(">i",buf,pos+4)[0]*2
 pos+=8
 n,total=struct.unpack_from("<ii",buf,pos+36)
 ix=list(struct.unpack_from("<%di"%n,buf,pos+44))+[total]
 points=list(struct.iter_unpack("<dd",buf[pos+44+4*n:pos+44+4*n+total*16]))
 for start,end in zip(ix,ix[1:]):
  ring=points[start:end]
  xx,yy=zip(*ring)
  rings.append((min(xx),min(yy),max(xx),max(yy),ring))
 pos+=size
W,H=512,256
def crop(w,s,e,n):
 rows=[[] for _ in range(H)]
 for l,b,r,t,ring in rings:
  if l>e or b>n or r<w or t<s:continue
  scaled=[((x-w)*W/(e-w),(n-y)*H/(n-s)-.5) for x,y in ring]
  for (x,y),(u,v) in zip(scaled,scaled[1:]):
   if y>v:x,y,u,v=u,v,x,y
   for j in range(max(0,math.ceil(y)),min(H,math.ceil(v))):
    rows[j].append(round(x+(u-x)*(j-y)/(v-y)))
 result=[]
 for row in rows:
  row.sort()
  result.append([p for a,b in zip(row[::2],row[1::2]) if max(a,0)<min(b,W) for p in (max(a,0),min(b,W))])
 return result
data={k:crop(*v) for k,v in maps.items()}
for k,rows in data.items():
 print(k)
 for row in rows[::18]:
  print("".join("#" if any(a<=i<b for a,b in zip(row[::2],row[1::2])) else "." for i in range(0,W,9)))
with open('art/coastlines.js','w') as f:
 f.write('// Made with Natural Earth. https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/\nconst coastlines='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
