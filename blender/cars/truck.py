import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'));from big import *
c=heavy('truck',9.4,2.45,3.45,[(3.35,1),(-2.15,2),(-3.35,2)],.48,.27,paint='#c8372d',rim='#c9ced5',gc=.42)
# the cab: upright, with a rounded face. It ends 2.15 m behind the nose
h=c.hL;back=h-2.15
def sec(y):
    e=ss(.45,0,min(h-y,y-back));t=2.93-.10*e;w=1-.015*e;b=.52+.04*e
    return [(x*w,z) for x,z in[(0,b),(.86,b),(1.12,b+.03),(1.175,b+.20),(1.19,1.30),(1.185,1.75),(1.15,2.35),(1.08,2.68),(.92,t-.05),(.5,t-.008),(0,t)]]
ys=[back,back+.04,back+.14,back+.34]+[back+.34+i*.24 for i in range(1,5)]+[h-.42,h-.24,h-.11,h-.035,h]
o=loft([[(x,y,z) for x,z in sec(y)] for y in ys],'paint',{2:.5}.items(),.75,2,'shell')
def bend(p,_):
    f=lim((p.y-h+1.1)/1.1)**2;k=min(1.1,abs(p.x)/1.2)**2.8;return (0,-f*(.26*k+.13*max(0,p.z-1.25)+.05*((p.z-1.3)/1.3)**2),0)
move(o,bend);c.shell=o;c.whole=dup(o,'whole');c.skin=tree(c.whole);kill(c.whole);c.paintm='paint'
g=c.gap(c.RR)
for sg in(1,-1):cut(c.shell,lathe([(0,0),(0,g),(1.2,g),(1.2,0)],'well',48,(sg*.70,3.35,c.RR),(0,0,0 if sg>0 else pi),'cut'))
c.meta['wx']={'f':1.165,'r':1.20}
x=View('x+');F=c.F
# face: windscreen, a black panel with a chrome grille, lamps in the bumper
c.panel([(-1.10,1.62),(1.10,1.62),(1.115,1.80),(1.06,2.50),(-1.06,2.50),(-1.115,1.80)],F,'glass',.012,.08,both=False)
c.panel([(-.86,.98),(.86,.98),(.90,1.50),(-.90,1.50)],F,'gloss',.008,.05,both=False)
for i in range(4):
    z=1.06+i*.105;P=[c.skin.ray(*F.ray(c.pt((q,z),F))) for q in(-.76,-.4,0,.4,.76)];rod([q[0]+q[1]*.018 for q in P],[.016,.02,.02,.02,.016],'chrome',sides=8)
words('NORRVIK',(0,c.skin.ray(V((0,9,1.565)),V((0,-1,0)))[0].y+.014,1.565),.11,'chrome','F',.006,1.35)
for sg in(1,-1):
    P=[c.skin.ray(*F.ray(c.pt(q,F))) for q in((sg*.14,1.60),(sg*.36,1.69),(sg*.88,1.86))];rod([q[0]+q[1]*.03 for q in P],[.014,.010,.008],'black',sides=6)
bump=slab(curved([(-1.21,h-.95),(-1.20,h-.14),(-1.08,h+.045),(-.8,h+.075),(.8,h+.075),(1.08,h+.045),(1.20,h-.14),(1.21,h-.95)],.10),'z',.40,.90,'black',.035,'bump',3)
cut(bump,lathe([(0,0),(0,g),(1.2,g),(1.2,0)],'black',48,(.70,3.35,c.RR),(0,0,0),'cut'));cut(bump,lathe([(0,0),(0,g),(1.2,g),(1.2,0)],'black',48,(-.70,3.35,c.RR),(0,0,pi),'cut'))
for sg in(1,-1):
    box((sg*.82,h+.062,.71),(.46,.035,.235),'gloss',.03,(0,0,sg*-.05))
    for q,r,m in((.93,.080,'bulb'),(.72,.080,'bulb')):
        y=h+.080-(.010 if q>.9 else 0);e=(0,0,pi/2);lathe([(-.03,r*1.25),(.012,r*1.25),(.016,r*1.1),(.004,r)],'chrome',24,(sg*q,y,.70),e);lathe([(.0,r),(.012,r*.7),(.018,0)],m,22,(sg*q,y,.70),e)
    box((sg*.40,h+.075,.50),(.30,.02,.08),'gloss',.01);lathe([(-.02,.04),(.01,.04),(.014,0)],'led',16,(sg*.40,h+.082,.50),(0,0,pi/2))
    c.panel([(.98,1.34),(1.13,1.34),(1.13,1.22),(.98,1.22)],F,'amber',.008,.02,.012) if sg>0 else None
c.lights+=[dict(back=False,x=.88,y=h,z=.70)]
box((0,h+.082,.70),(.62,.02,.16),'black',.01);box((0,h+.094,.70),(.52,.01,.11),'plate',.003)
# doors, steps, windows
c.panel([(3.94,1.52),(3.98,1.66),(3.70,2.44),(2.98,2.44),(2.98,1.52)],x,'glass',.006,.05,.05)
c.doors([[(4.06,1.02),(4.06,1.56),(3.78,2.54),(2.86,2.54),(2.86,1.02)]],[(3.12,1.38)],w=.010)
c.line([(4.35,1.36),(2.62,1.36)],x,.05,'white',lift=.004);c.line([(4.35,1.28),(2.62,1.28)],x,.02,'white',lift=.004)
# sun visor and lamps on the roof, a deflector that leads the wind over the box
P=[c.skin.ray(*F.ray(c.pt(q,F))) for q in((-1.04,2.56),(-.6,2.58),(0,2.585),(.6,2.58),(1.04,2.56))]
creased(sweep([[q[0]-q[1]*.02,q[0]+V((0,.20,.0)),q[0]+V((0,.21,-.03)),q[0]-V((0,.0,.05))] for q in P],'gloss',True,name='visor'),40)
for q in(-.78,-.39,0,.39,.78):lathe([(-.02,.045),(.02,.042),(.05,.028),(.056,0)],'amber',14,(q,h-.62,2.905),(0,-pi/2,0))
ys2=[2.62,2.75,3.0,3.3,3.6,3.85];zs=[3.40,3.39,3.30,3.14,3.0,2.92];o=loft([[(0,y,2.80),(1.04,y,2.80),(1.10,y,2.80+(z-2.8)*.5),(1.06,y,2.80+(z-2.8)*.86),(.9,y,z-.01),(0,y,z)] for y,z in zip(ys2,zs)],'paint',{1:1}.items(),.8,2,'spoiler')
# the box: white, ribbed, with a stripe; steel corners and a frame at the back
z0,z1=1.12,3.42;f0,f1=-h+.02,2.42
o=box((0,(f0+f1)/2,(z0+z1)/2),(2.44,f1-f0,z1-z0),'white',.035,None,3,'box')
for sg in(1,-1):
    for i in range(12):box((sg*1.222,f1-.42-i*(f1-f0-.84)/11,(z0+z1)/2),(.016,.035,z1-z0-.32),'white',.006)
    box((sg*1.222,(f0+f1)/2,z0+.05),(.03,f1-f0-.02,.12),'steel',.01);box((sg*1.222,(f0+f1)/2,z1-.05),(.03,f1-f0-.02,.10),'steel',.01)
    # a big colourful picture: a wave and a sun
    W_=[];X=sg*1.236;n=26;a,b=f1-.55,f0+.45
    top=[(a+(b-a)*i/n,1.72+.34*math.sin(i/n*7.2+.5)+.42*i/n) for i in range(n+1)];s_=slab([(a,z0+.16)]+top+[(b,z0+.16)],'x',X-.012*sg,X,'paint',0,'wave')
    top=[(a+(b-a)*i/n,1.50+.26*math.sin(i/n*7.2+.1)+.30*i/n) for i in range(n+1)];slab([(a,z0+.16)]+top+[(b,z0+.16)],'x',X-.008*sg,X+.004*sg,'accent' if 0 else 'cream',0,'wave2')
    lathe([(0,.0),(0,.36)][::-1],'sign' if 0 else 'candy',34,(X+.001*sg,f0+1.65,2.66),(0,0,0 if sg>0 else pi))
    slab(circle(f0+1.65,2.66,.36,34),'x',X-.01*sg,X+.002*sg,'paint',0,'sun')
# doors at the back: two leaves, four bars, hinges, lamps
yb=f0-.002
for sg in(1,-1):
    box((sg*.595,yb-.008,(z0+z1)/2+.02),(1.13,.03,z1-z0-.24),'white',.012)
    for q in(.24,.86):
        rod([V((sg*q,yb-.045,z0+.14)),V((sg*q,yb-.045,z1-.10))],.018,'steel',sides=8)
        for z in(z0+.22,z0+1.1,z1-.2):box((sg*q,yb-.035,z),(.09,.04,.05),'steel',.006)
        box((sg*(q+(.10 if q<.5 else -.10)),yb-.055,z0+.78),(.24,.02,.04),'steel',.006)
    for z in(z0+.32,z0+.95,z0+1.6,z1-.25):box((sg*1.165,yb-.02,z),(.10,.05,.06),'steel',.008)
    box((sg*1.18,yb-.01,(z0+z1)/2),(.08,.05,z1-z0),'steel',.012)
    for z,m in((z1+.0,'tail'),):box((sg*1.08,yb-.03,z1-.05),(.16,.02,.05),m,.006)
box((0,yb-.01,z1-.03),(2.44,.05,.10),'steel',.012);box((0,yb-.01,z0+.03),(2.44,.06,.14),'steel',.012);box((0,yb-.026,(z0+z1)/2),(.02,.012,z1-z0-.3),'dark',0)
for sg in(1,-1):
    box((sg*.90,yb+.12,.82),(.52,.10,.20),'black',.02)
    for q,m in((1.06,'tail'),(.90,'amber'),(.74,'tail')):lathe([(-.02,.066),(.008,.066),(.018,.045),(.022,0)],m,20,(sg*q,yb+.068,.82),(0,0,-pi/2))
    box((sg*.86,yb+.30,.42),(.56,.02,.46),'black',.01)
c.lights+=[dict(back=True,x=.95,y=yb,z=.82)]
box((0,yb+.10,.60),(2.2,.09,.10),'steel',.015)
for i in range(16):box((-1.03+i*.1375,yb+.052,.60),(.13,.006,.07),'accent' if i%2 else 'white',0)
with part('one'):box((0,yb+.06,.84),(.60,.014,.15),'black',.005);box((0,yb+.050,.84),(.52,.012,.11),'plate',0,name='plate')
c.meta['plate']=[0,round(yb+.045,4),.84,.52,.11]
# underneath: the frame, a tank, side guards, boxes
for sg in(1,-1):
    box((sg*.42,-1.1,.92),(.10,6.9,.26),'dark',.01);box((sg*.42,2.9,.80),(.10,1.6,.2),'dark',.01)
    for z in(.60,.84):box((sg*1.17,-.02,z),(.03,2.55,.11),'steel',.01)
    for y in(-1.15,-.05,1.05):box((sg*1.15,y,.83),(.04,.06,.60),'black',.006)
with part('one'):
    o=lathe([(-.62,0),(-.62,.26),(-.59,.285),(.59,.285),(.62,.26),(.62,0)],'steel',28,(.90,1.55,.72),(0,0,pi/2));[rod([V((.90+math.cos(a/12*2*pi)*.295,1.55+q,.72+math.sin(a/12*2*pi)*.295)) for a in range(12)],.013,'black',True,sides=5) for q in(-.36,.36)]
    box((-.92,1.55,.72),(.50,1.1,.50),'black',.03);box((-1.175,1.55,.72),(.012,.9,.36),'steel',.004)
for y in(-2.15,-3.35):rod([V((-1.0,y,.48)),V((1.0,y,.48))],.09,'dark',sides=10)
for sg in(1,-1):                                           # mudguards over the twin wheels
    for y in(-2.15,-3.35):
        rows=[[V((sg*e,y+math.cos(a/14*pi)*.585,.50+math.sin(a/14*pi)*.585)) for a in range(1,14)] for e in(.60,1.20)];creased(sweep([*rows,*[[p+V((0,0,.012)) for p in r] for r in rows[::-1]],rows[0]],'black',name='guard'),40)
    for z,k in((.52,1.13),(.80,1.17)):box((sg*(k-.06),4.02,z),(.16,.40,.03),'steel',.008)
    box((sg*1.12,2.62,1.05),(.12,.18,1.0),'black',.03)
box((0,2.50,1.7),(1.7,.10,1.1),'black',.02)
ears(c,(1.02,h-.50,2.62),.30,.26,(.17,.09,.50))
c.done();wheels(c,1.195);c.floor(.62,.60);c.over=[(-h,3.4),(h,2.6)];run(c)
