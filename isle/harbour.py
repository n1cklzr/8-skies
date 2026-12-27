"""NEON HARBOUR: containers, cranes, ships, halls, a ferris wheel, tanks"""
from reg import *
import city
CB=[(6.06,2.44,2.6),(12.19,2.44,2.6)]
def cont(m,L,mt='rib',door=True,open_=False):
    W,H=2.44,2.6
    m.box(0,0,0,L,.16,W,'accentd',bottom=True) if 0 else None
    s='' if not open_ else 'lr'
    if m.L==2:m.box(0,0,0,L,H,W,mt,skip=s);return
    m.box(0,.12,0,L-.16,H-.22,W-.08,mt,mt,skip=s);f='accentd'
    for x in(-L/2+.08,L/2-.08):
        for z in(-W/2+.08,W/2-.08):m.box(x,0,z,.16,H,.16,mt if 0 else 'wall2',skip='')
    for y in(0,H-.14):
        for z in(-W/2+.06,W/2-.06):m.box(0,y,z,L-.3,.14,.12,'wall2',bottom=True)
        if not open_:
            for x in(-L/2+.06,L/2-.06):m.box(x,y,0,.12,.14,W-.3,'wall2',bottom=True)
    if open_:
        for z,yw in((-W/2+.05,0),(W/2-.05,pi)):
            with m.at(0,0,z,yw):m.quad((-L/2,.12,0),(L/2,.12,0),(L/2,H-.1,0),(-L/2,H-.1,0),'ribd')
        m.quad((-L/2,H-.11,-W/2),(L/2,H-.11,-W/2),(L/2,H-.11,W/2),(-L/2,H-.11,W/2),'dark')
    elif m.L==0:
        for z in(-.62,-.25,.25,.62):m.box(L/2,.14,z,.05,H-.28,.05,'steel',skip='tb')
        for z in(-.25,.25):m.box(L/2+.03,1.0,z,.05,.06,.35,'steel')
@model('box20',far=900)
def box20(m):cont(m,6.06);m.solid.append((0,0,3.03,1.22,2.6));m.decks.append([0,0,3.03,1.22,2.6])
@model('box40',far=900)
def box40(m):cont(m,12.19);m.solid.append((0,0,6.1,1.22,2.6));m.decks.append([0,0,6.1,1.22,2.6])
@model('box3',far=1100)
def box3(m):
    """three high, a little crooked"""
    for i,(x,yaw,k) in enumerate(((0,0,'rib'),(.25,.012,'ribr'),(-.2,-.01,'rib'))):
        with m.at(x,i*2.6,0,yaw):cont(m,12.19,k)
    m.solid.append((0,0,6.2,1.26,7.8))
@model('tunnelbox',far=900)
def tunnelbox(m):
    """two containers side by side, open at both ends: wide enough to drive through"""
    for z in(-1.22,1.22):
        with m.at(0,2.75,z):cont(m,12.19,'rib')
    for z in(-3.5,3.5):
        with m.at(0,0,z):cont(m,12.19,'ribr')
    if m.L<2:
        for x in(-5.9,5.9):m.box(x,2.62,0,.3,.14,9.4,'steel',bottom=True);m.box(x,2.5,0,.1,.08,4.4,'neonb',bottom=True)
    m.solid.append((0,-3.5,6.1,1.3,2.6));m.solid.append((0,3.5,6.1,1.3,2.6))
@model('sts',far=4000)
def sts(m):
    """a great crane for ships. The water lies towards +z"""
    c='accent'
    for x in(-9,9):
        for z in(-8,8):
            m.box(x,0,z,2.2,1.4,3.4,'dark');m.box(x,1.4,z,1.3,38,1.3,c,skip='tb')
        m.tube([(x,3,-8),(x,3,8)],.6,c,4);m.tube([(x,38,-8),(x,38,8)],.7,c,4)
        if m.L<2:m.tube([(x,4,-8),(x,37,8)],.35,c,4)
    for z in(-8,8):
        m.box(0,37.5,z,19.4,1.7,1.4,c,bottom=True);m.box(0,12,z,19,1.1,1.0,c,bottom=True)
        if m.L<2:m.tube([(-9,13,z),(9,37,z)],.3,c,4)
    for x in(-2.6,2.6):m.box(x,39.2,9,.9,2.0,72,c,bottom=True)
    if m.L<2:
        for i in range((18,9)[m.L]):z=-26+70*(i+.5)/(18,9)[m.L];m.box(0,39.6,z,5.2,.4,.4,c,bottom=True)
    m.box(0,41.2,-18,8,5,12,'white','grey')
    for x in(-9,9):m.tube([(x,39,6),(0,60,2)],.55,c,4)
    m.tube([(0,60,2),(0,41.5,-26)],.22,'dark',3);m.tube([(0,60,2),(0,41.5,24)],.22,'dark',3);m.tube([(0,60,2),(0,41.5,44)],.22,'dark',3)
    m.box(3.4,36.3,16,2.6,2.7,3,'white',bottom=True)
    with m.at(3.4,36.6,17.52):m.quad((-1.2,0,0),(1.2,0,0),(1.2,2,0),(-1.2,2,0),'warm')
    for x in(-1.2,1.2):m.tube([(x,39,15),(x,24,15)],.05,'black',3)
    m.box(0,23.4,15,2.6,.6,6.2,'yellow',bottom=True)
    with m.at(0,20.7,15,pi/2):cont(m,12.19 if 0 else 6.06,'ribr')
    m.ball(0,60.6,2,.7,'redl',6,4);m.ball(0,41.8,45,.6,'redl',6,4);
    for x in(-9,9):
        for z in(-8,8):m.solid.append((x,z,1.2,1.9,30))
    for z in(-6,6):m.glows.append((0,30,z,6,'#dfe8ff',26))
    if m.L<2:
        for x in(-6,0,6):m.box(x,37.2,8.8,1.4,.3,.6,'cool',bottom=True);m.box(x,37.2,-8.8,1.4,.3,.6,'cool',bottom=True)
@model('ship',far=4500)
def ship(m):
    """a container ship, along z, bow at +z"""
    n=(12,8,5)[m.L];S=[]
    for i in range(n+1):
        t=i/n;z=58-116*t;w=9.4*min(1,(t*4.2)**.62) if t<.24 else 9.4*(1 if t<.86 else 1-.18*((t-.86)/.14)**2);b=w*(.55+.45*min(1,t*3.2));S.append([(b*.9,-3,z-(1-min(1,t*4))*-0),(w*.97,2.2,z+ (0 if t>.05 else 1)),(w,8.6+max(0,(.2-t))*14,z+(0 if t>.05 else 3))])
    for a,b in zip(S,S[1:]):
        for e in(1,-1):
            for j,c in((0,'red'),(1,'accent')):p=[(a[j][0]*e,*a[j][1:]),(b[j][0]*e,*b[j][1:]),(b[j+1][0]*e,*b[j+1][1:]),(a[j+1][0]*e,*a[j+1][1:])];m.poly(p[::e],c)
            p=[(a[2][0]*e,*a[2][1:]),(b[2][0]*e,*b[2][1:]),(b[2][0]*e,b[2][1]+1.1,b[2][2]),(a[2][0]*e,a[2][1]+1.1,a[2][2])];m.poly(p[::e],'white');m.poly(p[::-e],'white')
        m.quad((-a[2][0],a[2][1],a[2][2]),(a[2][0],a[2][1],a[2][2]),(b[2][0],b[2][1],b[2][2]),(-b[2][0],b[2][1],b[2][2]),'dark')
    a=S[-1];m.poly([a[2],a[1],a[0],(-a[0][0],*a[0][1:]),(-a[1][0],*a[1][1:]),(-a[2][0],*a[2][1:])][::-1],'accent')
    m.box(0,8.6,-44,17,16,11,'white');m.box(0,24.6,-43,21,4,8,'white');m.box(0,25.9,-38.9,20.4,1.6,.2,'warm');m.box(0,28.6,-45,3,6,4,'accent');m.tube([(0,28,-41),(0,37,-41)],.25,'white',4);m.ball(0,37.3,-41,.5,'redl',6,4)
    with m.at(0,8.6,-38.45):m.quad((-8,1,0),(8,1,0),(8,15,0),(-8,15,0),'facade2',None,1,(0+8*4,[(0,0),(6,0),(6,5),(0,5)]))
    R=m.r
    for r in range(5):
        for c in range(6):
            h=(3+((r*7+c*5)%3)) if m.L<2 else 4
            for k in range(h):
                with m.at(-6.5+c*2.6,8.7+k*2.62,28-r*13.2,pi/2):m.box(0,0,0,12.1,2.58,2.42,('rib','ribr','ribd','accent')[(r+c*3+k*2)%4],skip='' if k==h-1 else 't')
    if m.L==0:
        for e in(-1,1):m.box(e*6.4,6.5,49.5,.5,1.6,1.2,'dark')
    m.solid.append((0,0,9.4,57,30));m.glows.append((0,14,-36,7,'#ffe0a8',22))
@model('hall',far=1500)
def hall(m):
    """a warehouse with three gates and a saw-tooth roof"""
    W,D,H=30,22,7.5;m.box(0,-1,0,W+.3,1.35,D+.3,'concrete');body(m,W,D,H,f=[dict(k='garage',x=x,y=.35,w=5.2,h=4.8) for x in(-9.5,0,9.5)]+[dict(k='door',x=-13.6,y=.35,w=1.1,h=2.3,step=0)],mt='brickt',b=row(6,W,3.8,2.4,1.8),l=row(4,D,3.8,2.4,1.8),r=row(4,D,3.8,2.4,1.8))
    n=4
    for i in range(n):
        x0=-W/2+W*i/n;w=W/n;m.slab([(x0,H),(x0+w,H),(x0+w,H+.3),(x0+.2,H+3.4),(x0,H+3.4)],-D/2,D/2,'rib','ribd')
        with m.at(x0-.02,H+.4,0,-pi/2):m.quad((-D/2+.4,0,.02),(D/2-.4,0,.02),(D/2-.4,2.7,.02),(-D/2+.4,2.7,.02),'facade2',None,1,(2+8*i,[(0,0),(7,0),(7,1),(0,1)]))
    if m.L<2:
        for x in(-9.5,0,9.5):
            m.box(x,5.6,D/2+.8,6,.14,1.7,'ribd',bottom=True);m.box(x,6.1,D/2+.3,.5,.3,.5,'lamp',bottom=True)
            for e in(-1,1):m.box(x+e*2.9,.0,D/2+.35,.3,1.1,.3,'yellow')
    m.solid.append((0,0,W/2,D/2,10));[m.glows.append((x,5.5,D/2+2.5,3,'#ffc98a',9)) for x in(-9.5,0,9.5)]
@model('shed2',far=1200)
def shed2(m):
    """a hall of corrugated iron with a neon edge"""
    W,D,H=24,16,7;m.box(0,-1,0,W,H+1,D,'rib',skip='t');gable(m,W,D,H,2.6,'ribd',.4,.16,'rib','neonb')
    with m.at(0,0,D/2):
        m.box(0,0,.06,8,5.4,.14,'dark',skip='b')
        for i in range(8):m.box(0,.15+i*.65,.14,7.6,.5,.05,'accentd')
        m.box(0,5.5,.1,8.6,.2,.3,'neona',bottom=True)
        for x in(-8,8):m.quad((x-1.8,2.6,.03),(x+1.8,2.6,.03),(x+1.8,4.4,.03),(x-1.8,4.4,.03),'glass')
    m.solid.append((0,0,W/2,D/2,9.5));m.glows.append((0,5,D/2+3,3,'#ff8ad0',10))
@model('tank',far=1500)
def tank(m):
    q=(28,16,10)[m.L];m.lathe([(7,-1),(7,9),(6.7,9.3),(0,10.6)],q,'white');m.lathe([(7.06,6.2),(7.06,7.6)],q,'accent')
    if m.L<2:
        for i in range(24 if m.L==0 else 12):t=i/(24 if m.L==0 else 12);a=t*2.6;m.box(math.sin(a)*7.5,.3+t*9,math.cos(a)*7.5,.9,.08,.5,'iron',bottom=True)
        m.tube([(math.sin(a)*7.9,1.3+t*9,math.cos(a)*7.9) for t in[i/10 for i in range(11)] for a in[t*2.6]],.04,'iron',4)
        for i in range(12):a=i/12*TAU;m.box(math.sin(a)*6.7,9.2,math.cos(a)*6.7,.05,1,.05,'iron')
        m.tube([(math.sin(i/16*TAU)*6.7,10.2,math.cos(i/16*TAU)*6.7) for i in range(16)],.04,'iron',4,True)
    m.solid.append(('c',0,0,7.1,10))
@model('chimney',far=3000)
def chimney(m):
    q=(18,10,7)[m.L];m.lathe([(3.4,-1),(3.0,6),(2.1,38),(2.3,38.4),(2.3,39.4),(1.9,39.4),(1.9,38)],q,'brick')
    for y in(26,31,36):m.lathe([(2.6-y*.012,y),(2.55-y*.012,y+2)],q,'white')
    m.ball(2.4,38,0,.45,'redl',6,4);m.ball(-2.4,38,0,.45,'redl',6,4);m.solid.append(('c',0,0,3.4,30))
@model('wheel',far=4500)
def wheel(m):
    """the frame of the ferris wheel. The wheel itself turns"""
    for e in(-1,1):
        for x in(-13,13):m.tube([(x,0,e*4.2),(0,31,e*2.0)],[.9,.55],'white',(6,5,4)[m.L]);m.box(x,-1,e*4.2,3,2,3,'concrete')
        m.tube([(-7.2,14,e*3.2),(7.2,14,e*3.2)],.35,'white',4)
    m.tube([(0,31,-3),(0,31,3)],1.1,'steel',8);m.box(0,0,0,16,1.1,7,'concrete','plank');m.box(0,1.1,4.5,9,3,2,'accentd','dark')
    with m.at(0,1.6,5.52):m.sign(0,0,0,8,1.9,'SKY WHEEL',fg='#fff3fb',glow='#ff4fb0',bg='#171226',k=.8)
    m.meta['spin']=dict(m='wheelr',p=[0,31,0],v=.09);m.solid+= [(0,1,8,5,5),(-13,4.2,1.5,1.5,6),(13,4.2,1.5,1.5,6),(-13,-4.2,1.5,1.5,6),(13,-4.2,1.5,1.5,6)];m.glows.append((0,5,6,6,'#ff8fd0',24))
@model('wheelr',far=4500)
def wheelr(m):
    n=16;q=(32,24,16)[m.L];R=27
    for e in(-1.5,1.5):
        m.tube([(math.cos(i/q*TAU)*R,math.sin(i/q*TAU)*R,e) for i in range(q)],.28,'white',(5,4,3)[m.L],True);m.tube([(math.cos(i/q*TAU)*(R-3),math.sin(i/q*TAU)*(R-3),e) for i in range(q)],.16,'white',3,True) if m.L<2 else None
        for i in range(n):
            a=i/n*TAU;m.tube([(0,0,e*.7),(math.cos(a)*R,math.sin(a)*R,e)],.10,'white',3)
            c='neona' if i%2 else 'neonb'
            m.tube([(math.cos(a)*8,math.sin(a)*8,e*1.12),(math.cos(a)*(R-1),math.sin(a)*(R-1),e*1.12)],.13,c,3)
    for i in range(q):a,b=i/q*TAU,(i+1)/q*TAU;m.tube([(math.cos(a)*(R+.5),math.sin(a)*(R+.5),1.6),(math.cos(b)*(R+.5),math.sin(b)*(R+.5),1.6)],.16,'neona' if i%4<2 else 'neonb',3)
    for i in range(n):a=(i+.5)/n*TAU;m.tube([(math.cos(a)*R,math.sin(a)*R,-1.7),(math.cos(a)*R,math.sin(a)*R,1.7)],.14,'steel',4)
@model('gondola',far=2200)
def gondola(m):
    m.lathe([(0,-2.7),(1.1,-2.5),(1.35,-1.9),(1.35,-1.5)],(12,8,5)[m.L],'accent');m.lathe([(1.35,-.35),(.9,.05),(0,.2)],(12,8,5)[m.L],'accent');m.lathe([(1.25,-1.5),(1.25,-.35)],(12,8,5)[m.L],'warm');m.tube([(0,.2,0),(0,1.0,0)],.08,'steel',4)
@model('trawler',far=1300)
def trawler(m):
    n=(9,6,3)[m.L];S=[]
    for i in range(n+1):t=i/n;z=7.4-14.6*t;w=2.5*math.sin(min(1,t*1.7+.03)*pi/2)**.8*(1-.12*t**3);y=1.7+(1-t)**2*1.5;S.append([(w*.4,-.9,z-(1-t)*.0),(w*.86,.2,z+.1),(w,y,z+(1-t)*.6)])
    for a,b in zip(S,S[1:]):
        for e in(1,-1):
            for j,c in((0,'red'),(1,'accent')):p=[(a[j][0]*e,*a[j][1:]),(b[j][0]*e,*b[j][1:]),(b[j+1][0]*e,*b[j+1][1:]),(a[j+1][0]*e,*a[j+1][1:])];m.poly(p[::e],c)
            p=[(a[2][0]*e,*a[2][1:]),(b[2][0]*e,*b[2][1:]),(b[2][0]*e,b[2][1]+.4,b[2][2]),(a[2][0]*e,a[2][1]+.4,a[2][2])];m.poly(p[::e],'white');m.poly(p[::-e],'white')
        m.quad((-a[2][0],a[2][1],a[2][2]),(a[2][0],a[2][1],a[2][2]),(b[2][0],b[2][1],b[2][2]),(-b[2][0],b[2][1],b[2][2]),'plank')
    a=S[-1];m.poly([a[2],a[1],a[0],(-a[0][0],*a[0][1:]),(-a[1][0],*a[1][1:]),(-a[2][0],*a[2][1:])][::-1],'accent')
    m.box(0,1.8,1.6,2.9,2.4,3.2,'white','accent',bev=.05);m.box(0,3.05,1.6,2.96,.7,2.8,'warm',skip='tb');m.box(0,4.2,1.6,3.3,.14,3.7,'accent',bottom=True);m.tube([(0,4,-.5),(0,8.4,-.5)],.09,'woodl',5);m.tube([(0,7.6,-.5),(0,4.6,-6.4)],.06,'woodl',4);m.tube([(0,8.3,-.5),(0,3.0,7.4)],.02,'iron',3);m.ball(0,8.5,-.5,.14,'lamp',5,3)
    if m.L==0:
        for x in(-1.4,1.4):m.box(x,1.75,-3.4,.9,.6,.9,'yellow');
        for z in(3,0,-3):
            for e in(-1,1):m.lathe([(.2,-.25),(.32,-.12),(.32,.12),(.2,.25)],8,'rubber',e*2.55,1.0,z)
    m.solid.append((0,0,2.5,7.2,4));m.glows.append((0,3,0,2,'#ffe0a0',6))
@model('bollard',far=140)
def bollard(m):m.lathe([(.26,0),(.2,.12),(.17,.42),(.30,.55),(.27,.66),(0,.7)],(10,7,5)[m.L],'iron');m.solid.append(('c',0,0,.3,.6))
@model('barrel',far=220,soft=.35)
def barrel(m):
    q=(14,8,6)[m.L];m.lathe([(.3,0),(.3,.02),(.3,.30),(.32,.32),(.30,.34),(.3,.62),(.32,.64),(.3,.66),(.3,.92),(.27,.92),(.27,.88),(0,.88)],q,'accent') if m.L==0 else m.cyl(0,0,0,.3,.92,'accent',q);m.solid.append(('c',0,0,.33,.95))
@model('pallet',far=200,soft=.3)
def pallet(m):
    """a crate on a pallet that breaks to pieces"""
    for z in(-.5,0,.5):m.box(0,0,z,1.25,.13,.12,'woodl')
    m.box(0,.13,0,1.2,1.05,1.2,'wood','woodl')
    if m.L==0:
        for y in(.15,1.05):
            for e in(-1,1):m.box(0,y,e*.62,1.26,.13,.05,'woodl');m.box(e*.62,y,0,.05,.13,1.26,'woodl')
        for a in(-1,1):
            for b in(-1,1):m.box(a*.60,.13,b*.60,.12,1.06,.12,'woodl')
    m.solid.append((0,0,.62,.62,1.2))
@model('fork',far=350)
def fork(m):
    """a forklift truck"""
    m.box(0,.35,-.1,1.15,.75,1.9,'yellow',bev=.06);m.box(0,1.1,-.75,1.1,.4,.6,'dark');m.box(0,.35,-1.15,1.15,.9,.35,'dark');m.box(0,1.1,-.1,.5,.45,.5,'black')
    for x in(-.5,.5):m.tube([(x,1.1,.6),(x,2.2,.35),(x,2.2,-.7),(x,1.1,-.95)],.045,'dark',4);m.box(x*.7,.1,1.0,.10,2.6,.12,'steel');m.box(x*.6,.08,1.65,.12,.05,1.2,'steel',bottom=True)
    m.box(0,2.2,-.18,1.1,.06,1.2,'dark',bottom=True)
    for x in(-.56,.56):
        for z in(.6,-.8):
            with m.at(x,.3,z,0,1,0,pi/2):m.cyl(0,-.12,0,.3,.24,'rubber',(12,8,5)[m.L])
    m.solid.append((0,.2,.7,1.4,2.2))
@model('pier',far=1200)
def pier(m):
    """eight metres of wooden landing stage along z, five wide. The deck lies at 0"""
    m.box(0,-.35,0,5,.35,8,'wood','plank',bottom=True)
    for x in(-2.3,2.3):
        for z in(-3.5,0):m.cyl(x,-7,z,.17,7.6,'barkd',(8,6,4)[m.L])
        if m.L<2:m.tube([(x,.55,-3.5),(x,.38,-1.75),(x,.55,0),(x,.38,2.2),(x,.55,4.5)],.035,'woodl',4)
@model('quay',far=1500)
def quay(m):
    """sixteen metres of quay wall along x, the water lies towards +z"""
    m.box(0,-9,0,16,9,2,'greystone','concrete',skip='');m.box(0,-.15,.95,16,.3,.4,'yellow',bottom=True)
    if m.L<2:
        for x in(-6,-2,2,6):m.box(x,-3,1.1,.5,2.2,.3,'rubber')

@model('windt',far=4400)
def windt(m):
    """a wind turbine, forty-six metres. Its wings turn"""
    q=(14,9,5)[m.L];m.lathe([(1.75,-1),(1.7,.6),(1.2,28),(.85,45.6)],q,'white');m.box(0,-1,0,5.4,1.5,5.4,'concrete');m.box(0,45.4,-1.4,2.3,2.5,6.6,'white',bottom=True,bev=.25 if m.L==0 else 0);m.box(0,45.4,-4.4,2.34,2.54,.5,'accent',bottom=True);m.ball(0,48.2,-3.4,.34,'redl',6,4)
    if m.L==0:m.box(0,.5,1.55,.9,2.0,.3,'dark')
    m.meta['spin']=dict(m='windr',p=[0,46.7,2.5],v=1.15);m.solid.append(('c',0,0,2.0,46))
@model('windr',far=4400)
def windr(m):
    q=(10,7,5)[m.L]
    with m.at(0,0,0,0,1,pi/2):m.lathe([(1.15,-.6),(1.1,.4),(.6,1.3),(0,1.6)],q,'white')
    for i in range(3):
        a=i/3*TAU;c,s=math.cos(a),math.sin(a);P=lambda r,w,z:(c*r-s*w,s*r+c*w,z)
        for (r0,a0,b0,z0),(r1,a1,b1,z1),col in(((.8,-.5,.5,.5),(4.5,-.45,1.75,.45),'white'),((4.5,-.45,1.75,.45),(15,-.35,1.05,.2),'white'),((15,-.35,1.05,.2),(19,-.28,.72,.1),'white'),((19,-.28,.72,.1),(22.5,-.1,.25,0),'red')):
            q4=[P(r0,a0,z0+.14),P(r1,a1,z1+.10),P(r1,b1,z1-.12),P(r0,b0,z0-.20)];m.poly(q4,col);m.poly([(x,y,z-.10) for x,y,z in q4][::-1],col)
@model('flood',far=2600)
def flood(m):
    """a tall mast with floodlights for the port"""
    m.cyl(0,-.5,0,.26,17.5,'steel',(8,6,4)[m.L],.16);m.box(0,-.5,0,1.5,1.0,1.5,'concrete');m.box(0,16.6,0,3.6,.18,.3,'steel',bottom=True)
    for x in(-1.35,-.45,.45,1.35):
        for e in(-1,1):
            with m.at(x,16.75,e*.28,0 if e>0 else pi,1,.5):m.box(0,0,0,.74,.52,.2,'steel',bottom=True);m.quad((-.32,.05,.105),(.32,.05,.105),(.32,.47,.105),(-.32,.47,.105),'lamp')
    m.solid.append(('c',0,0,.75,17));m.glows.append((0,17,0,5,'#fff0d2',30))
@model('trail',far=900)
def trail(m):
    """a parked trailer with a container on it, along x"""
    with m.at(0,1.28,0):cont(m,12.19,'rib')
    for z in(-.5,.5):m.box(0,1.0,z,12.0,.28,.16,'dark',bottom=True)
    for x in(-4.6,-3.4,-2.2):
        for z in(-.95,.95):
            with m.at(x,.5,z,0,1,0,pi/2):m.cyl(0,-.22,0,.5,.44,'rubber',(12,8,5)[m.L],bottom=True) if 0 else m.lathe([(0,-.22),(.5,-.22),(.5,.22),(0,.22)],(12,8,5)[m.L],'rubber')
    for z in(-.7,.7):m.box(3.6,0,z,.16,1.1,.16,'steel')
    m.box(-6.05,.72,0,.08,.34,2.3,'red' if 0 else 'dark',bottom=True);m.solid.append((0,0,6.1,1.25,3.9))
@model('loft',far=1100)
def loft(m):
    """a home made of containers: two side by side, one across on top with an end of glass, and a deck with plants on the roof"""
    W,D=12.2,4.9;m.box(0,-1.5,.4,W+1.6,1.6,D+2.4,'concrete')
    with m.at(0,.1,0):
        body(m,W,D,2.7,f=[dict(k='shop',room=1,x=-3.6,y=.12,w=4.4,h=2.25,frame='dark',deep=.1),dict(k='door',x=0,y=0,w=1.25,h=2.25,col='accent',light=1,step=0),dict(k='shop',room=1,x=3.6,y=.12,w=4.4,h=2.25,frame='dark',deep=.1)],b=row(4,W,1,1.3,1.1),l=[dict(y=.8,w=1.8,h=1.3)],r=[dict(y=.8,w=1.8,h=1.3)],mt='rib')
        m.box(0,2.7,0,W+.3,.18,D+.3,'dark','plank',bottom=True)
        for e in(-1,1):
            for z in(-D/2,D/2):m.box(e*(W/2-.05),0,z,.2,2.7,.2,'wall2',skip='tb')
    with m.at(3.4,2.98,.95):
        W2,D2=4.6,8.6;body(m,W2,D2,2.75,f=[dict(k='shop',room=1,x=0,y=.12,w=4.1,h=2.4,frame='dark',deep=.1)],b=[dict(y=.8,w=2.6,h=1.3,nx=3)],l=[dict(x=1.4,k='door',y=0,w=1.3,h=2.2,light=1,col='white',step=0),dict(x=-2.2,y=.9,w=1.8,h=1.2)],r=row(3,D2,.9,1.6,1.2),mt='ribr')
        m.box(0,2.75,0,W2+.35,.2,D2+.35,'dark',bottom=True);m.box(0,2.62,D2/2+.1,W2,.12,.08,'neonb',bottom=True);m.quad((-W2/2,0,D2/2),(-W2/2,0,-D2/2),(W2/2,0,-D2/2),(W2/2,0,D2/2),'dark')
        if m.L<2:
            for i in range(3):
                with m.at(-.9,3.0,-2.6+i*2.3,0,1,-.28):m.box(0,0,0,2.4,.06,1.5,'glassd',bottom=True)
    for x in(1.35,5.45):m.box(x,0,4.95,.2,3.0,.2,'dark',skip='tb')
    # the deck on the roof
    y=2.98;rail(m,(-W/2,D/2+.05),(.9,D/2+.05),1,'dark',.3,y=y);rail(m,(-W/2,-D/2),(-W/2,D/2+.05),1,'dark',.3,y=y);rail(m,(.9,-D/2),(-W/2,-D/2),1,'dark',.3,y=y)
    n=8 if m.L==0 else 4;m.cyl(-3.4,y,.1,.04,2.3,'white',5,cap=False)
    for i in range(n):a,b=i/n*TAU,(i+1)/n*TAU;A,B=(-3.4+math.sin(a)*1.6,y+1.95,.1+math.cos(a)*1.6),(-3.4+math.sin(b)*1.6,y+1.95,.1+math.cos(b)*1.6);c='canvas' if i%2 else 'canvasw';m.tri(A,B,(-3.4,y+2.45,.1),c);m.tri(B,A,(-3.4,y+2.4,.1),c)
    if m.L<2:
        for x in(-4.6,-2.1):m.box(x,y+.22,.5,.65,.1,1.5,'canvasw',bottom=True);m.box(x,y+.3,-.35,.65,.5,.1,'canvasw',bottom=True)
        for x,z in((-5.7,1.9),(-5.7,-1.9),(.3,1.9),(-1.2,-1.9)):m.cyl(x,y,z,.28,.5,'white',7,.34);leaves(m,x,y+.85,z,.5,12,'leaf',.32,1)
        for i in range(12):m.box(-W/2+.3+i*.6,y+1.06,D/2+.05,.09,.13,.09,'warm',bottom=True)
        for x in(-6.9,6.9):leaves(m,x,.45,2.2,.6,14,'leaf',.34,.8)
    with m.at(-W/2-.75,0,D/2-.2):stairs(m,0,0,0,1.2,16,.186,.29,'steel')
    m.solid.append((0,.0,W/2+.2,D/2+.2,3));m.solid.append((3.4,.95,2.4,4.4,6));m.glows.append((-3.6,2,D/2+1.8,2.4,'#ffd9a0',7));m.glows.append((3.4,3,6.6,2.8,'#ffd9a0',8))
