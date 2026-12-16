"""Original River Valley sprite sheet. Run from project root in Blender 4.5."""
import os, sys
from math import sin, cos, pi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import valley_mesh as v
from valley_mesh import box, beam, ball, M, V

wood, dark, gold, iron, rim = '9f5c30','4e291e','eeb657','343643','777889'
planks=['92532c','b5713b','9d5e30','ce8a4a']
def wheel(x,y,side,spin):
    def pt(a,r,s=0):
        return (x+cos(a)*r,y+s*side,.49+sin(a)*r)
    for j in range(16):
        a=j*pi/8+spin
        beam(pt(a,.42),pt(a+pi/8,.42),.078,iron)
        beam(pt(a,.37,.035),pt(a+pi/8,.37,.035),.055,wood)
        if j%2==0:beam(pt(a,0),pt(a,.38),.044,planks[3])
    beam(pt(0,0,-.09),pt(0,0,.12),.145,iron)
    ball(*pt(0,0,.12),.083,.07,.083,gold)

def sprite(spin,lunge):
    base=v.transform
    for side in [-1,1]:
        for x in [-1.48,0,1.48]:wheel(x,side*.94,side,spin)
        box(0,side*.79,.53,4,.23,.26,dark)
        for j in range(11):
            box((j-5)*.35,side*.79,.8,.338,.13,.42,planks[j%4])
        for x in [-1.78,-.72,.72,1.78]:
            box(x,side*.84,.72,.15,.17,1.1,iron)
            for z in [.88,1.1,1.65]:ball(x,side*.94,z,.042,.035,.042,gold)
        box(0,side*.82,1.7,4.18,.22,.17,dark)
        for j in range(9):
            v.transform=base@M.Translation((0,side*(j+.5)*.127,2.57-(j+.5)*.082))@M.Rotation(-side*.575,4,'X')
            box(0,0,0,4.15,.144,.096,planks[(j*3)%4])
            for x in [-1.99,-.93,.93,1.99]:
                box(x,0,.081,.167,.161,.067,iron)
                if j%2==0:ball(x,0,.12,.036,.036,.029,gold)
        v.transform=base
        for x in [-2.07,2.07]:
            beam((x,0,2.66),(x,side*1.2,1.87),.077,rim)
        # Crimson pennants and an enamel crest.
        for x in [-1.42,1.42]:
            y=side*.966
            v.mesh([(x-.19,y,1.8),(x+.19,y,1.8),(x+.18,y,1.39),(x,y,1.22),(x-.18,y,1.39)],[(0,1,2,3,4)],'b21e23')
            ball(x,y+side*.025,1.57,.102,.03,.11,gold)
    beam((-2.15,0,2.66),(2.15,0,2.66),.1,iron)
    for x in [-2.13,2.13]:ball(x,0,2.66,.119,.119,.119,gold)
    v.transform=base@M.Translation((lunge,0,.08*sin(lunge*pi)))
    beam((-2.55,0,1.35),(2.76,0,1.35),.3,wood,n=14)
    for x in [-2.52,2.18,2.56]:
        beam((x,0,1.35),(x+.13,0,1.35),.332,iron,n=14)
    ball(2.92,0,1.35,.52,.391,.43,rim)
    ball(3.28,0,1.27,.28,.34,.28,iron)
    for side in [-1,1]:
        ball(3.17,.312*side,1.46,.094,.06,.063,gold)
        for j in range(11):
            a=j*.49
            ball(2.85+.29*cos(a),.4*side,1.4+.29*sin(a),.115,.108,.112,'d89942')
    v.transform=base

v.scene.cycles.samples=10
v.scene.cycles.use_denoising=True
span=9
for row in range(8):
    for col in range(9):
        center=v.view@V(((col-4)*span,(3.5-row)*span-1.1,0))
        v.transform=M.Translation(center)@M.Rotation(row*pi/4,4,'Z')
        sprite(-min(col,3)*pi/16,[0,0,0,0,-.33,-.12,.26,.64,.88][col])
v.render('art/ram',256,span,9,8)
