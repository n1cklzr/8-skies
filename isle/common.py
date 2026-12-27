"""THINGS FOUND EVERYWHERE: trees, hedges, fences, signs, ramps, gates, boards to break through"""
from reg import *
@model('tree1',far=900)
def tree1(m):
    s=(8,6,4)[m.L];m.tube([(0,-.4,0),(.08,1.4,0),(0,2.6,.05),(.1,3.8,0)],[.36,.27,.22,.12],'bark',s)
    if m.L<2:m.tube([(0,2.2,0),(1.0,3.6,.3)],[.15,.07],'bark',s-2);m.tube([(0,2.4,0),(-.9,3.7,-.4)],[.14,.06],'bark',s-2)
    for x,y,z,r,n in((0,5.0,0,1.9,52),(1.3,4.3,.4,1.35,34),(-1.2,4.5,-.5,1.4,34),(.2,4.2,-1.3,1.2,28),(-.3,4.1,1.35,1.2,28)):leaves(m,x,y,z,r,n,'leaft',.52,.85)
    m.solid.append(('c',0,0,.5,6))
@model('tree2',far=900)
def tree2(m):
    """tall and slim, along avenues"""
    s=(7,5,4)[m.L];m.tube([(0,-.4,0),(.05,2,0),(0,5,0)],[.28,.2,.1],'barkl',s)
    for x,y,z,r,n in((0,4.2,0,1.25,34),(.25,5.7,.1,1.35,36),(-.2,7.1,-.1,1.15,30),(.05,8.3,0,.75,20)):leaves(m,x,y,z,r,n,'leaft',.45,1.05)
    m.solid.append(('c',0,0,.4,8))
@model('tree3',far=1000)
def tree3(m):
    """an umbrella pine"""
    s=(8,6,4)[m.L];m.tube([(0,-.4,0),(.3,3,0),(.1,6,.1),(.3,7.4,0)],[.36,.27,.2,.12],'bark',s)
    for x,y,z,r,n in((.2,8.4,0,2.4,58),(2.1,8.0,.5,1.7,34),(-1.8,8.0,-.4,1.8,36),(.4,8.0,-1.9,1.6,30),(0,8.0,1.9,1.6,30)):leaves(m,x,y,z,r,n,'pine',.5,.42)
    m.solid.append(('c',0,0,.5,7))
@model('blossom',far=800)
def blossom(m):
    s=(8,6,4)[m.L];m.tube([(0,-.3,0),(.1,1.2,0),(-.1,2.2,0)],[.3,.22,.15],'barkd',s)
    for p in([(-.05,1.8,0),(1.2,3.2,.3)],[(-.05,2,0),(-1.2,3.1,-.4)],[(0,1.9,0),(.1,3.4,1.0)]):m.tube(p,[.12,.05],'barkd',s-2) if m.L<2 else None
    for x,y,z,r,n in((0,4.0,0,1.5,44),(1.4,3.5,.3,1.1,30),(-1.4,3.4,-.5,1.15,30),(.1,3.5,1.3,1.0,26)):leaves(m,x,y,z,r,n,'bloomt',.42,.75)
    m.solid.append(('c',0,0,.4,5))
@model('hedge',far=350)
def hedge(m):
    """three metres of hedge along x"""
    for x in(-1,0,1):leaves(m,x,.62,0,.78,24,'leaft',.36,.95)
    m.solid.append((0,0,1.6,.6,1.3))
@model('flowers',far=130)
def flowers(m):
    n=(16,8,5)[m.L];R=m.r
    for i in range(n):
        a=i*2.4;d=.12*math.sqrt(i)*1.5+.05;x,z=math.sin(a)*d,math.cos(a)*d;h=.32+R.random()*.28;m.two((x-.02,0,z),(x+.02,0,z),(x+.03,h,z),(x+.0,h,z),'leaf');m.lathe([(.0,h-.03),(.10,h+.05),(0,h+.02)],5,'bloomt',x,0,z,ao=1)
    for i in range((8,5,3)[m.L]):a=i*1.9;x,z=math.sin(a)*.3,math.cos(a)*.3;m.two((x-.07,0,z),(x+.07,0,z),(x*1.9,.36,z*1.9),(x*1.9,.36,z*1.9+.01),'leafl')
@model('reeds',far=220)
def reeds(m):
    R=m.r
    for i in range((22,12,7)[m.L]):a=i*2.4;d=.09*math.sqrt(i)*1.6;x,z=math.sin(a)*d,math.cos(a)*d;h=1.1+R.random()*.8;w=(.035,.06,.1)[m.L];m.two((x-w,0,z),(x+w,0,z),(x*1.5+.01,h,z*1.5),(x*1.5,h,z*1.5),'leaft')
@model('fence',far=260,soft=.35)
def fence(m):
    """three metres of wooden fence along x"""
    for x in(-1.5,0):m.box(x,-.2,0,.13,1.3,.13,'woodt',skip='b')
    for y in(.4,.82):m.box(0,y,.0,3.0,.13,.06,'woodt',bottom=True)
    m.solid.append((0,0,1.5,.12,1.1))
@model('wallst',far=400)
def wallst(m):
    """four metres of dry stone wall along x"""
    m.slab([(-2,-1),(2,-1),(2,.82),(1.2,.9),(.2,.84),(-.9,.92),(-2,.84)],-.26,.26,'stone');m.solid.append((0,0,2,.28,1))
@model('railg',far=500)
def railg(m):
    """four metres of guard rail along x. The road lies towards +z"""
    m.slab([(-.16,0),(-.05,.06),(-.12,.16),(-.05,.26),(-.16,.32),(-.18,.3),(-.09,.24),(-.16,.16),(-.09,.08),(-.18,.02)],0,0,'steel') if 0 else None
    for y0,y1,z0,z1 in((.50,.58,.0,.07),(.58,.66,.07,.0),(.66,.74,.0,.07),(.74,.82,.07,.0)):m.two((-2,y0,z0),(2,y0,z0),(2,y1,z1),(-2,y1,z1),'steel')
    for x in(-1,1):m.box(x,-.4,-.07,.10,1.2,.12,'steel',skip='b')
    if m.L==0:m.box(-1,.64,.08,.1,.08,.02,'hot')
    m.solid.append((0,0,2,.12,.85))
@model('cone',far=170,soft=.03)
def cone(m):m.box(0,0,0,.42,.05,.42,'hot' if 0 else 'red');m.lathe([(.16,.05),(.03,.68)],(10,7,5)[m.L],'red');m.lathe([(.125,.26),(.085,.42)],(10,7,5)[m.L],'white');m.solid.append(('c',0,0,.2,.6))
@model('block',far=260,soft=.3)
def block(m):
    """a striped barrier, two metres along x"""
    for i in range(6):x=-1+(i+.5)/3;m.box(x,.62,0,1/3,.28,.05,'red' if i%2 else 'white',bottom=True)
    for x in(-.8,.8):m.tube([(x,0,-.35),(x,.95,0)],.035,'steel',4);m.tube([(x,0,.35),(x,.95,0)],.035,'steel',4);m.ball(x,1.02,0,.09,'hot',6,4)
    m.solid.append((0,0,1,.3,1))
@model('tyres',far=260,soft=.2)
def tyres(m):
    q=(12,8,6)[m.L]
    for i in range(4):m.lathe([(.2,.02),(.30,.0),(.36,.07),(.36,.17),(.30,.24),(.2,.22)],q,'rubber' if i%2 else 'accent',(.03 if i%2 else -.02),i*.24,0)
    m.solid.append(('c',0,0,.4,1))
@model('mast',far=3500)
def mast(m):
    """a tall radio mast"""
    H=48
    for i in range(3):a=i/3*TAU;m.tube([(math.sin(a)*1.6,0,math.cos(a)*1.6),(math.sin(a)*.3,H,math.cos(a)*.3)],.12,'red' if 0 else 'white',4)
    for k in range((12,7,4)[m.L]):
        t=(k+.5)/(12,7,4)[m.L];r=1.6-1.3*t;P=[(math.sin(i/3*TAU)*r,H*t,math.cos(i/3*TAU)*r) for i in range(3)];m.tube(P,.08,'red',3,True)
    m.tube([(0,H,0),(0,H+7,0)],.09,'steel',4);m.ball(0,H+7,0,.4,'redl',6,4);m.ball(0,H*.5,1.1,.3,'redl',6,4);m.solid.append(('c',0,0,1.7,40))
@model('lampr',far=700,soft=.75)
def lampr(m):
    """a tall lamp by the big road. The arm points to +z"""
    m.tube([(0,0,0),(0,8.4,0),(0,9.0,.5),(0,9.2,1.6)],[.12,.08,.07,.06],'steel',(6,5,3)[m.L]);m.box(0,9.1,2.0,.4,.14,1.1,'steel');m.box(0,9.05,2.0,.32,.05,1.0,'lamp',bottom=True);m.solid.append(('c',0,0,.24,8));m.glows.append((0,8.8,2.4,2.4,'#ffe2b8',13))
@model('post',far=170,soft=.06)
def post(m):m.box(0,0,0,.12,.95,.09,'white');m.box(0,.66,.0,.125,.16,.095,'black',skip='tb');m.box(0,.70,.05,.07,.09,.01,'hot');m.solid.append(('c',0,0,.12,.9))
@model('railp',far=260,soft=.3)
def railp(m):
    """four metres of white railing by the sea, along x"""
    for x in(-2,0):m.box(x,0,0,.09,1.05,.09,'white',skip='b')
    for y in(.42,.72,1.0):m.box(0,y,0,4.0,.05,.05,'white',bottom=True)
    m.solid.append((0,0,2,.1,1))
@model('piles',far=900)
def piles(m):
    """what a pier stands on"""
    q=(8,6,4)[m.L]
    for x in(-9,0,9):m.cyl(x,-9,0,.42,9,'woodd',q,cap=False)
    m.box(0,-.6,0,26,.6,.6,'woodd',bottom=True);m.tube([(-9,-5,0),(0,-.6,0)],.16,'woodd',4) if m.L<2 else None;m.tube([(9,-5,0),(0,-.6,0)],.16,'woodd',4) if m.L<2 else None
@model('portal',far=2200)
def portal(m):
    """the mouth of the tunnel. You drive in along +z; the front stands at z=-8"""
    k=(12,8,6)[m.L];A=[(math.cos(i/k*pi)*8.7,1.6+math.sin(i/k*pi)*6.9) for i in range(k+1)];A=[(8.7,-1)]+A+[(-8.7,-1)];H=12.6;W=17.5
    O=[(W,-1),(W,H*.72),(W*.72,H),(-W*.72,H),(-W,H*.72),(-W,-1)]
    for z,mt in((-8,'stone'),):
        # the front, as strips between the arch and the outer edge
        def out(p):
            x,y=p;a=max(abs(x)/W,.0001);t=min(W/max(1e-6,abs(x)),(H+1)/max(1e-6,y+1));return (x*t,-1+(y+1)*t)
        B=[out(p) for p in A]
        for i in range(len(A)-1):m.quad((A[i][0],A[i][1],z),(A[i+1][0],A[i+1][1],z),(B[i+1][0],B[i+1][1],z),(B[i][0],B[i][1],z),mt)
        for i in range(len(A)-1):
            if i in(0,len(A)-2):continue
            p,q=A[i],A[i+1];f=lambda v,s:(v[0]*s,1.6+(v[1]-1.6)*s,z-.35);m.quad(f(p,1.0),f(q,1.0),f(q,1.10),f(p,1.10),'concrete');m.quad(f(p,1.10),f(q,1.10),(q[0]*1.1,1.6+(q[1]-1.6)*1.1,z),(p[0]*1.1,1.6+(p[1]-1.6)*1.1,z),'concrete')
    for e in(-1,1):m.quad(*[(e*W,-1,-8),(e*W,-1,9),(e*W,H,9),(e*W,H,-8)][::-e],'stone')
    m.quad((-W,H,9),(W,H,9),(W,H,-8),(-W,H,-8),'moss' if 0 else 'concrete');m.box(0,H,-8,2*W+1,.7,.9,'concrete',bottom=True)
    for i in range(len(A)-1):m.quad((A[i][0],A[i][1],-8),(A[i][0],A[i][1],-4.4),(A[i+1][0],A[i+1][1],-4.4),(A[i+1][0],A[i+1][1],-8),'concrete')
    for e in(-1,1):m.box(e*6,H-2.2,-8.2,.9,.5,.3,'lamp',bottom=True);m.glows.append((e*6,H-2,-9,3,'#ffd9a0',14));m.solid.append((e*13.2,0,4.4,8,14))
def way(name,lines,arrow):
    @model(name,far=700,soft=.7)
    def f(m):
        for x in(-1.5,1.5):m.box(x,0,-.06,.11,4.4,.11,'steel',skip='b')
        m.box(0,2.6,0,4.4,1.8,.08,'steel',bottom=True)
        with m.at(0,2.63,.05):m.sign(0,0,0,4.3,1.72,lines,fg='#ffffff',bg='#1557b0',rim='#ffffff',k=.5,px=72)
        m.solid.append((0,0,1.6,.15,4))
way('way1','COAST','l');way('way2','CITY','l');way('way3','HARBOUR','l');way('way4','DESERT','l');way('way5','CANYON','l');way('way6','SNOW PASS','l');way('way7','JUNGLE','l');way('way8','BRIDGE','l')
# ------------------------------------------------------------------ to play with
@model('ramp',far=700)
def ramp(m):
    """a steel ramp with neon edges. You come from -z and leave at +z, 2.4 metres up. Six wide, eleven long"""
    P=[(-5.5,0),(-3.6,.22),(-1.4,.72),(1.0,1.42),(3.4,2.06),(5.5,2.4)];W=6
    for (z0,y0),(z1,y1) in zip(P,P[1:]):
        for j in range(6 if m.L==0 else 2):
            n=6 if m.L==0 else 2;a,b=-W/2+W*j/n,-W/2+W*(j+1)/n;m.quad((a,y0,z0),(a,y1,z1),(b,y1,z1),(b,y0,z0),('yellow','dark')[j%2] if m.L==0 else 'yellow')
        for e in(-1,1):p=[(e*W/2,y0,z0),(e*W/2,y1,z1)];m.box(e*W/2,0,0,.01,.01,.01,'dark') if 0 else m.poly([(e*W/2,-2.6,z0),(e*W/2,-2.6,z1),(e*W/2,y1,z1),(e*W/2,y0,z0)][::-e],'dark');m.tube([(e*(W/2+.05),y0+.12,z0),(e*(W/2+.05),y1+.12,z1)],.07,'neonb',4)
    z,y=P[-1];m.quad((-W/2,-2.6,z),(W/2,-2.6,z),(W/2,y,z),(-W/2,y,z),'dark');m.solid.append((0,3.3,3,2.2,1.9))      # a wall at its back
    if m.L==0:
        for x in(-2.4,0,2.4):m.box(x,0,z+.1,.25,y,.2,'steel');
        for i in range(3):m.poly([(-1.1,.0,0)]*3,'white') if 0 else None
    m.decks.append(['ramp',W/2,[list(p) for p in P]])
mat('soilt','#ffffff',ROCK,1)
@model('dirtramp',far=700)
def dirtramp(m):
    """a heap of earth with planks on it to jump over. You come from -z, 2.8 metres up, eight wide"""
    P=[(-9,-.2),(-6,.35),(-3,1.15),(0,2.05),(2.4,2.62),(4,2.8)];W=8;f=lambda z:next(a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]) for a,b in zip(P,P[1:]) if z<=b[0]+1e-6)
    for (z0,y0),(z1,y1) in zip(P,P[1:]):
        for e in(-1,1):m.poly([(e*W/2,y0,z0),(e*(W/2+y0*.9+1.5),-2.6,z0),(e*(W/2+y1*.9+1.5),-2.6,z1),(e*W/2,y1,z1)][::-e],'soilt',(norm((e*.7,.7,0)),)*4)
    n=(18,9,5)[m.L];Z=[-9+13*i/n for i in range(n+1)]
    for i,(a,b) in enumerate(zip(Z,Z[1:])):
        c=.05 if m.L==0 else 0;last=i>=n-(2 if m.L==0 else 1)
        if last:
            k=8 if m.L<2 else 4
            for j in range(k):u,v=-W/2+W*j/k,-W/2+W*(j+1)/k;m.quad((u,f(a),a),(u,f(b),b),(v,f(b),b),(v,f(a),a),('yellow','dark')[j%2])
        else:m.quad((-W/2,f(a+c),a+c),(-W/2,f(b),b),(W/2,f(b),b),(W/2,f(a+c),a+c),('woodl','wood','woodl')[i%3])
        if c:m.quad((-W/2,f(a),a),(-W/2,f(a+c),a+c),(W/2,f(a+c),a+c),(W/2,f(a),a),'dark')
    z,y=P[-1];m.quad((-W/2-4,-2.6,z+3),(W/2+4,-2.6,z+3),(W/2,y,z),(-W/2,y,z),'soilt');m.solid.append((0,1.7,4,2.3,2.2))
    for e in(-1,1):
        m.tri(*[(e*W/2,y,z),(e*(W/2+4),-2.6,z),(e*(W/2+4),-2.6,z+3)][::-e],'soilt')
        # a flag on each side shows from far away that there is something to jump
        x=e*(W/2+.55);m.box(x,y-1.6,z-.4,.14,6.2,.14,'steel');q=[(x,y+4.5,z-.4),(x,y+3.1,z-.4),(x+e*1.9,y+3.8,z-.4)];m.two(q[0],q[1],q[2],q[2],'signred') if 0 else (m.tri(*q,'yellow'),m.tri(*q[::-1],'yellow'))
    m.decks.append(['ramp',W/2,[list(p) for p in P]])
@model('startg',far=1500)
def startg(m):
    """a gate where a race begins. The road runs through along z, eighteen metres wide"""
    for e in(-1,1):
        m.box(e*9.6,0,0,1.0,7.4,1.0,'dark');m.box(e*9.6,-.5,0,2.2,1.0,2.2,'concrete')
        for z in(-.52,.52):m.box(e*9.6,.8,z,.3,6.2,.05,'neonb')
        m.solid.append((e*9.6,0,.9,.9,7))
    m.box(0,6.1,0,18.2,2.0,.9,'dark',bottom=True)
    for z,yw in((.47,0),(-.47,pi)):
        with m.at(0,6.25,z,yw):m.sign(0,0,0,11,1.7,'8 SKIES RACE',fg='#ffffff',glow='#ff3f6f',bg='#10131d',k=.86);[m.quad((x+i*.42-.21,j*.42,.01),(x+i*.42+.21,j*.42,.01),(x+i*.42+.21,j*.42+.42,.01),(x+i*.42-.21,j*.42+.42,.01),'white' if (i+j)%2 else 'black') for x in(-8.4,6.4) for i in range(6) for j in range(4)] if m.L<2 else None
    m.box(0,5.98,0,18.2,.12,1.0,'neona',bottom=True);m.glows.append((0,6,0,8,'#ffb0c8',16))
@model('smash',far=1200,soft=.02)
def smash(m):
    """a board that wants to be broken: hidden all over the island"""
    for x in(-1.6,1.6):m.box(x,0,-.1,.14,1.5,.14,'woodl',skip='tb')
    m.box(0,1.1,0,4.6,2.9,.16,'dark',bottom=True)
    for z,yw in((.09,0),(-.09,pi)):
        with m.at(0,1.15,z,yw):m.sign(0,0,0,4.5,2.8,'8|SMASH ME',fg='#fff6d0',glow='#ff7a1a',bg='#c8281e',rim='#ffd23f',k=.6,px=112)
    m.solid.append((0,0,2.3,.3,4))
@model('camera',far=700,soft=0)
def camera(m):
    """a speed camera"""
    m.box(0,0,0,.18,3.0,.18,'steel');m.box(0,2.9,.08,.7,.9,.75,'yellow',bev=.05);m.box(0,3.35,.47,.42,.3,.03,'black');m.box(0,3.02,.47,.42,.2,.03,'cool')
    if m.L==0:
        for i in range(4):m.box(-.26+i*.17,2.95,.46,.09,.06,.02,'black')
    m.solid.append(('c',0,0,.25,3.5))
@model('chest',far=500)
def chest(m):
    """a treasure"""
    m.box(0,0,0,1.2,.6,.8,'wood',bev=.03);n=(8,6,4)[m.L];o=[(.6*0+math.cos(i/n*pi)*.4,.6+math.sin(i/n*pi)*.34) for i in range(n+1)]
    with m.at(0,0,0,pi/2):m.slab(o,-.6,.6,'wood')
    for x in(-.45,0,.45):m.box(x,0,0,.1,.62,.84,'gold')
    m.box(0,.45,.42,.22,.26,.06,'gold')
@model('picnic',far=200,soft=.4)
def picnic(m):
    m.box(0,.72,0,1.8,.06,.8,'woodl',bottom=True)
    for z in(-.75,.75):m.box(0,.42,z,1.8,.05,.28,'woodl',bottom=True)
    for x in(-.65,.65):m.tube([(x,0,-.7),(x,.72,-.15)],.04,'woodl',4);m.tube([(x,0,.7),(x,.72,.15)],.04,'woodl',4);m.box(x,.38,0,.07,.05,1.6,'woodl')
    m.solid.append((0,0,.9,.85,.8))
@model('hay',far=350,soft=.4)
def hay(m):
    with m.at(0,.75,0,0,1,0,pi/2):m.cyl(0,-.65,0,.75,1.3,'thatch',(14,9,6)[m.L]);m.poly([(math.sin(-i/12*TAU)*.75,-.65,math.cos(i/12*TAU)*.75) for i in range(12)],'thatch')
    m.solid.append(('c',0,0,.85,1.5))
@model('buoy',far=600)
def buoy(m):q=(12,8,5)[m.L];m.lathe([(0,-.6),(.8,-.4),(.9,.1),(.5,.4)],q,'accent');m.lathe([(.4,.4),(.12,1.9)],q,'accent');m.ball(0,2.0,0,.17,'redl',6,4)
@model('pole',far=600,soft=0)
def pole(m):
    """a wooden pole for power lines"""
    m.cyl(0,-.5,0,.16,8.6,'bark',(7,5,3)[m.L],.11);m.box(0,7.2,0,2.4,.14,.12,'bark',bottom=True);m.box(0,6.4,0,1.8,.12,.12,'bark',bottom=True)
    if m.L==0:
        for x in(-1.1,-.6,.6,1.1):m.cyl(x,7.34,0,.05,.16,'white',5)
    m.solid.append(('c',0,0,.25,7))
@model('barn',far=1200)
def barn(m):
    """a red barn"""
    W,D=11,15;foot(m,W,D);body(m,W,D,4.2,f=[dict(k='garage',x=0,y=0,w=4.2,h=3.6,col='white')],b=row(2,W,1.6,1.1,1.1),l=row(4,D,1.6,1.1,1.1),r=row(4,D,1.6,1.1,1.1),mt='woodt')
    o=[(-W/2,4.2),(W/2,4.2),(W/2-1.4,7.0),(0,8.8),(-W/2+1.4,7.0)];m.slab(o,-D/2,D/2,'woodt');q=[(W/2+.4,3.6),(W/2-1.2,7.2),(0,9.1),(-W/2+1.2,7.2),(-W/2-.4,3.6)]
    for a,b in zip(q,q[1:]):m.quad((a[0],a[1],D/2+.5),(a[0],a[1],-D/2-.5),(b[0],b[1],-D/2-.5),(b[0],b[1],D/2+.5),'slate');m.quad((b[0],b[1]-.12,D/2+.5),(b[0],b[1]-.12,-D/2-.5),(a[0],a[1]-.12,-D/2-.5),(a[0],a[1]-.12,D/2+.5),'woodd')
    with m.at(0,5.2,D/2+.03):m.box(0,0,.02,1.7,1.7,.08,'white');m.quad((-.7,.12,.07),(.7,.12,.07),(.7,1.55,.07),(-.7,1.55,.07),'dark')
    m.solid.append((0,0,W/2,D/2,8))
@model('cabinw',far=700)
def cabinw(m):
    """a cabin in the woods"""
    W,D=7,6;foot(m,W,D);body(m,W,D,2.6,f=[dict(k='door',x=-1.6,y=0,w=1.1,h=2.1),dict(x=1.4,y=.8,w=1.5,h=1.1,shut=1)],b=row(2,W,.8,.9,1.1),l=row(1,D,.8,1.2,1.1),r=row(1,D,.8,1.2,1.1),mt='wood');gable(m,W,D,2.6,2.2,'slate',.6,.14,'wood','woodl');m.box(2,3.2,-1.2,.8,2.2,.8,'greystone');m.box(0,-.1,D/2+.9,W,.2,1.8,'plank',bottom=True)
    for x in(-W/2+.2,W/2-.2):m.box(x,.1,D/2+1.7,.14,2.3,.14,'woodl',skip='tb')
    m.quad((-W/2-.2,2.35,D/2+1.95),(W/2+.2,2.35,D/2+1.95),(W/2+.2,2.95,D/2+.1),(-W/2-.2,2.95,D/2+.1),'slate');m.solid.append((0,.3,W/2,D/2+.9,4.5));m.glows.append((-1.6,2,D/2+1,1.6,'#ffc67a',4))

def gate(m,text,**st):
    """a gate with a name on both sides, twelve metres wide, for places worth finding. The road runs through along z"""
    for e in(-1,1):
        m.box(e*6.2,0,0,.55,5.9,.55,'dark');m.box(e*6.2,-.5,0,1.5,.9,1.5,'concrete');m.solid.append((e*6.2,0,.5,.5,6))
        for i in range(6 if m.L<2 else 0):m.quad((e*6.2-.28,.9+i*.8,.285),(e*6.2+.28,1.2+i*.8,.285),(e*6.2+.28,1.6+i*.8,.285),(e*6.2-.28,1.3+i*.8,.285),'yellow');m.quad((e*6.2+.28,.9+i*.8,-.285),(e*6.2-.28,1.2+i*.8,-.285),(e*6.2-.28,1.6+i*.8,-.285),(e*6.2+.28,1.3+i*.8,-.285),'yellow')
    m.box(0,5.5,0,12.4,1.9,.5,'dark',bottom=True)
    for z,yw in((.262,0),(-.262,pi)):
        with m.at(0,5.62,z,yw):m.sign(0,0,0,10.6,1.62,text,k=.84,**st)
    m.box(0,5.42,0,12.4,.1,.56,'neona',bottom=True);m.glows.append((0,5.4,0,6,'#ffd89a',13))
@model('gate1',far=1300)
def gate1(m):gate(m,'SKI JUMP',fg='#ffffff',glow='#38c8ff',bg='#10131d')
@model('gate2',far=1300)
def gate2(m):gate(m,'BRIDGE OUT',fg='#17191d',glow='#ffcb05',bg='#ffcb05')
@model('gate3',far=1300)
def gate3(m):gate(m,'STUNT PARK',fg='#ffffff',glow='#ff3f6f',bg='#10131d')
