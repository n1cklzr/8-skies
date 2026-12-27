"""RED CANYON: a western town, a mine, wooden bridges, red rocks"""
from reg import *
def rocky(m,o,y0,rows,mt,seed=1,jag=.12,top=None):
    """a rock from outlines piled up: rows of (height, scale, dx, dz)"""
    R=random.Random(seed);n=len(o);V=[[(x*s+dx+(R.random()-.5)*jag*abs(x or 1)*2*(1 if m.L<2 else .6),y0+h+(R.random()-.5)*jag*1.5,z*s+dz+(R.random()-.5)*jag*abs(z or 1)*2*(1 if m.L<2 else .6)) for x,z in o] for h,s,dx,dz in rows]
    for a,b in zip(V,V[1:]):
        for i in range(n):j=(i+1)%n;m.quad(a[i],a[j],b[j],b[i],mt)
    c=V[-1];e=tuple(sum(p[k] for p in c)/n for k in range(3));e=(e[0],e[1]+.2,e[2])
    for i in range(n):m.tri(c[i],c[(i+1)%n],e,top or mt)
def ringo(n,rx,rz,seed=1,j=.18):
    R=random.Random(seed);return [(math.sin(i/n*TAU)*rx*(1-j+R.random()*2*j),math.cos(i/n*TAU)*rz*(1-j+R.random()*2*j)) for i in range(n)]
for k,(rx,rz,h) in enumerate(((1.5,1.2,1.3),(2.6,1.9,2.4),(4.2,3.2,3.6),(1.0,1.6,.9))):
    def f(m,k=k,rx=rx,rz=rz,h=h):
        n=(9,7,5)[m.L];o=ringo(n,rx,rz,k+3);rocky(m,o,-.5,[(0,1.0,0,0),(h*.45,1.02,0,0),(h*.8,.8,.1,0),(h+.4,.42,.15,-.1)],'rockt',k,.10);m.solid.append(('c',0,0,min(rx,rz)*.95,h))
    model('rock%d'%(k+1),far=(300,500,900,240)[k])(f)
for k,(r,h,sl) in enumerate(((7,26,.8),(10,19,.9),(5,33,.75))):
    def f(m,k=k,r=r,h=h,sl=sl):
        """a tower of red rock in layers"""
        n=(12,9,7)[m.L];o=ringo(n,r,r*.8,k+11,.14);R=random.Random(k);rows=[(-6,1.35,0,0),(0,1.22,0,0)];y=0;s=1.05;i=0
        while y<h:d=h*(.10+.12*R.random());rows+= [(y+.4,s,0,0),(y+d*.82,s*.97,0,0),(y+d,s*(.86 if i%2 else 1.04),0,0)] if m.L==0 else [(y+d*.6,s,0,0),(y+d,s*(.88 if i%2 else 1.0),0,0)];y+=d;s*=.93 if i%2 else 1;i+=1
        rows.append((h+1,s*.8,0,0));rocky(m,o,0,rows,'rockt',k,.05);m.solid.append(('c',0,0,r*1.0,h))
    model('spire%d'%(k+1),far=3000)(f)
@model('balanced',far=1500)
def balanced(m):
    """a boulder that has been balancing for ten thousand years"""
    n=(10,8,6)[m.L];rocky(m,ringo(n,3.2,2.8,5),-1,[(0,1.2,0,0),(2.5,.9,0,0),(5,.55,.1,0),(7,.42,.2,0)],'rockt',2,.07);rocky(m,ringo(n,4.4,3.6,8),6.6,[(0,.35,.3,0),(1.2,.85,.4,0),(3.0,1.0,.5,0),(4.8,.8,.5,0),(5.8,.35,.4,0)],'rockt',4,.06);m.solid.append(('c',0,0,2.6,9))
@model('arch',far=3500,ao=9)
def arch(m):
    """a great bridge of rock that a road runs through, along z. Thirty metres wide inside"""
    n=(18,12,8)[m.L];k=(9,7,5)[m.L];R=random.Random(4);P=[]
    for i in range(n+1):
        t=i/n;a=pi*t;x=-math.cos(a)*(21+2*math.sin(a*3));y=math.sin(a)**.8*24-3;w=8.2-3.4*math.sin(a)+R.random()*1.1;P.append((x,y,w,a))
    V=[]
    for x,y,w,a in P:
        c,s=-math.cos(a),math.sin(a);V.append([(x+c*math.cos(q/k*TAU)*w*(.9+.2*R.random()),y+s*math.cos(q/k*TAU)*w*(.75+.2*R.random()),math.sin(q/k*TAU)*w*.9*(.9+.2*R.random())) for q in range(k)])
    for a,b in zip(V,V[1:]):
        for q in range(k):r=(q+1)%k;m.quad(a[q],a[r],b[r],b[q],'rockt')
    m.solid+= [('c',-21,0,8,30),('c',21,0,8,30)]
def front(m,W,H,name,col='wood',D=9,up=False,roofh=1.6,sign=None,bat=False):
    """a house of the old west: a tall false front, a porch on posts"""
    foot(m,W,D);h=3.4;body(m,W,D,h+(2.8 if up else 0),f=[dict(k='hole' if bat else 'door',x=0,y=0,w=1.5,h=2.4,leaves=2,step=0,light=1),dict(x=-W*.31,y=.8,w=W*.22,h=1.6,nx=3,ny=2),dict(x=W*.31,y=.8,w=W*.22,h=1.6,nx=3,ny=2)]+([dict(x=x,y=h+.5,w=.9,h=1.5) for x in(-W*.33,0,W*.33)] if up else []),b=row(2,W,1.2,1,1.2),l=row(2,D,1.2,1,1.2),r=row(2,D,1.2,1,1.2),mt=col)
    T=h+(2.8 if up else 0);gable(m,W,D-1,T,roofh,'plank',.2,.12,col,'woodd',along='z')
    o=[(-W/2-.1,h-.1),(W/2+.1,h-.1),(W/2+.1,H-.7),(W*.32,H-.7),(W*.32,H),(-W*.32,H),(-W*.32,H-.7),(-W/2-.1,H-.7)];m.slab(o,D/2+.0,D/2+.22,col,'woodd') if not up else m.slab([(-W/2-.1,T-.4),(W/2+.1,T-.4),(W/2+.1,H-.7),(W*.3,H-.7),(W*.3,H),(-W*.3,H),(-W*.3,H-.7),(-W/2-.1,H-.7)],D/2,D/2+.22,col,'woodd')
    m.box(0,H-.02,D/2+.12,W*.64+.3,.16,.5,'white',bottom=True)
    with m.at(0,(h+.55 if not up else T+.15),D/2+.24):m.sign(0,0,0,W*.72,1.15,sign or name,fg='#fff0cf',bg='#5a2f1c',k=.74)
    # porch
    m.box(0,-.6,D/2+1.3,W,.72,2.6,'plank');m.box(0,3.0,D/2+1.35,W+.3,.12,2.7,'plank','wood',bottom=True)
    for i in range(4):m.box(-W/2+.25+(W-.5)*i/3,.1,D/2+2.45,.16,2.95,.16,'woodl',skip='tb')
    if up:rail(m,(-W/2+.2,D/2+2.5),(W/2-.2,D/2+2.5),.95,'woodl',.3,y=3.12)
    if m.L==0:
        for x in(-W*.36,W*.36):rail(m,(x-W*.12,D/2+2.45),(x+W*.12,D/2+2.45),.85,'woodl',.25,y=.12);m.ball(x,2.55,D/2+2.3,.12,'lamp',5,3)
    if bat and m.L<2:
        for e in(-1,1):m.box(e*.38,.7,D/2+.02,.72,1.1,.05,'woodl')
    m.solid.append((0,1.3,W/2,D/2+1.3,T))
@model('saloon',far=1000)
def saloon(m):front(m,12,9.0,'SALOON','woodt',10,True,bat=True)
@model('bank',far=1000)
def bank(m):front(m,8.5,6.2,'BANK','brickt',9)
@model('sheriff',far=1000)
def sheriff(m):front(m,8,5.9,'SHERIFF','woodt',8)
@model('store',far=1000)
def store(m):front(m,10.5,6.3,'GENERAL STORE','woodt',10)
@model('stable',far=1000)
def stable(m):
    W,D=12,13;foot(m,W,D);body(m,W,D,4,f=[dict(k='hole',x=0,y=0,w=4.4,h=3.5)],mt='woodt',b=row(2,W,2,1,1),l=row(3,D,2,1,1),r=row(3,D,2,1,1));gable(m,W,D,4,3.6,'plank',.6,.16,'woodt','woodl',along='z')
    with m.at(0,5,D/2+.05):m.box(0,0,.03,1.5,1.7,.06,'woodl');m.quad((-.6,.1,.1),(.6,.1,.1),(.6,1.6,.1),(-.6,1.6,.1),'dark')
    if m.L<2:
        for e in(-1,1):m.box(e*3.4,0,D/2+.1,2.2,3.5,.1,'accwood')
        m.lathe([(.7,0),(.7,1.1)],10,'thatch',4.6,0,D/2+1.6);m.poly([(4.6+math.sin(i/10*TAU)*.7,1.1,D/2+1.6+math.cos(i/10*TAU)*.7) for i in range(10)],'thatch')
    m.solid.append((0,0,W/2,D/2,7))
@model('chapel',far=1500)
def chapel(m):
    W,D=7.5,12;foot(m,W,D);body(m,W,D,4.2,f=[dict(k='door',x=0,y=0,w=1.5,h=2.6,arch=1,leaves=2)],l=row(3,D,1.2,.8,1.9,arch=1),r=row(3,D,1.2,.8,1.9,arch=1),mt='woodt');gable(m,W,D,4.2,3.4,'plank',.4,.14,'woodt','white',along='z')
    with m.at(0,5.6,D/2-1.6):
        m.box(0,0,0,2.4,3.6,2.4,'woodt')
        for a in(-1,1):
            for b in(-1,1):m.box(a*1.0,3.6,b*1.0,.3,1.7,.3,'white',skip='tb')
        m.lathe([(.4,3.7),(.3,4.2),(0,4.5)],8,'gold');m.lathe([(2.0,5.3),(0,9.2)],4,'plank',flat=True);m.box(0,9,0,.1,1.2,.1,'white');m.box(0,9.6,0,.6,.1,.1,'white')
    m.solid.append((0,0,W/2,D/2,7))
@model('minehead',far=2200)
def minehead(m):
    """the tower over the shaft with its wheel"""
    m.box(0,-1,0,9,1.3,9,'stone','plank')
    for a in(-1,1):
        for b in(-1,1):m.tube([(a*3.2,0,b*3.2),(a*1.4,15,b*1.4)],.26,'wood',4)
    for y in(3.6,7.2,10.8):
        k=3.2-1.8*y/15
        for yaw in(0,pi/2,pi,-pi/2):
            with m.at(0,0,0,yaw):m.tube([(-k,y,k),(k,y,k)],.16,'wood',4);m.tube([(-k-.42,y-3.4,k+.42),(k,y,k)],.11,'wood',4) if m.L<2 else None
    m.box(0,15,0,3.8,.3,3.8,'plank',bottom=True);gable(m,3.6,3.6,17.6,1.4,'plank',.4,.12,'wood','woodd')
    for a in(-1,1):
        for b in(-1,1):m.box(a*1.5,15.3,b*1.5,.2,2.4,.2,'wood',skip='tb')
    m.meta['spin']=dict(m='minewheel',p=[0,16.2,0],v=.8);m.tube([(3.4,.2,0),(1.4,15.6,0)],.03,'iron',3);m.box(8.5,-1,0,7,5,6,'wood','plank',skip='t');
    with m.at(8.5,0,0):gable(m,7,6,4,2,'ribr',.4,.12,'wood','woodd')
    m.solid+= [(0,0,3.8,3.8,12),(8.5,0,3.5,3,5)];m.glows.append((0,4,4,3,'#ffc27a',9))
@model('minewheel',far=1500)
def minewheel(m):
    q=(18,12,8)[m.L];m.tube([(math.cos(i/q*TAU)*1.3,math.sin(i/q*TAU)*1.3,0) for i in range(q)],.09,'iron',4,True)
    for i in range(6):a=i/6*TAU;m.tube([(0,0,0),(math.cos(a)*1.3,math.sin(a)*1.3,0)],.05,'iron',3)
@model('minegate',far=900)
def minegate(m):
    """the mouth of a mine in the rock"""
    n=(10,8,6)[m.L];rocky(m,ringo(n,8,5,9,.1),-2,[(0,1.1,0,-4),(4,1.05,0,-4),(8,.8,0,-4.4),(10.5,.4,0,-5)],'rockt',3,.05);m.box(0,0,1.0,5.6,4.6,1.4,'black',skip='')
    for x in(-2.7,2.7):m.box(x,0,1.9,.5,4.4,.5,'wood')
    m.box(0,4.3,1.9,6.6,.55,.6,'wood',bottom=True);m.box(0,.02,4.5,.1,.12,6,'iron') if 0 else None
    for x in(-.7,.7):m.box(x,.02,4.6,.1,.1,6.4,'iron')
    with m.at(0,5.0,2.2):m.sign(0,0,0,5,1.1,'GOLD MINE No. 8',fg='#ffe2a0',bg='#4a2a18',k=.72)
    for x in(-2.7,2.7):m.ball(x,3.9,2.4,.2,'lamp',5,3)
    m.solid.append((0,-2.6,7,4,9));m.glows.append((0,3,3.5,2.5,'#ffb868',7))
@model('cart',far=300,soft=.75)
def cart(m):
    """a cart full of gold ore"""
    m.slab([(-.8,.5),(.8,.5),(1.0,1.4),(-1.0,1.4)],-.62,.62,'ribr','iron');[m.ball(x,1.42,z,.32,'gold',5,3) for x,z in((-.5,.1),(.1,-.2),(.5,.2),(.0,.25))]
    for x in(-.5,.5):
        for z in(-.55,.55):
            with m.at(x,.24,z,0,1,pi/2):m.cyl(0,-.05,0,.24,.1,'iron',(10,7,5)[m.L])
    m.solid.append((0,0,1.0,.7,1.4))
@model('wagon',far=500,soft=0)
def wagon(m):
    m.box(0,.9,0,1.6,.6,3.6,'wood','plank',bottom=True);n=(8,5,3)[m.L]
    for j in range(n):
        a,b=j/n*pi,(j+1)/n*pi;p=lambda t,z:(math.cos(t)*.95,1.5+math.sin(t)*1.35,z);m.two(p(a,1.8),p(a,-1.8),p(b,-1.8),p(b,1.8),'canvasw')
    for x in(-.95,.95):
        for z,r in((-1.2,.75),(1.2,.6)):
            m.tube([(x,r+math.sin(i/12*TAU)*r,z+math.cos(i/12*TAU)*r) for i in range(12)],.05,'woodd',4,True)
            if m.L==0:
                for i in range(5):a=i/5*pi;m.tube([(x,r+math.sin(a)*r,z+math.cos(a)*r),(x,r-math.sin(a)*r,z-math.cos(a)*r)],.03,'woodl',3)
    m.solid.append((0,0,1.1,1.9,2.4))
@model('deadtree',far=600)
def deadtree(m):
    s=(6,5,3)[m.L]
    for pts,r in(([(0,-.3,0),(.1,1.5,0),(-.1,3.0,.1),(.2,4.4,0)],[.3,.24,.17,.06]),([(.05,1.8,0),(.9,2.7,.2),(1.3,3.7,.1)],[.14,.10,.03]),([(-.05,2.4,0),(-.9,3.1,-.3),(-1.4,3.3,-.2),(-1.7,4.0,-.3)],[.13,.09,.07,.02]),([(-.05,3.0,.1),(.2,3.7,.8),(.1,4.2,1.1)],[.09,.06,.02]),([(.9,2.7,.2),(1.6,2.9,.7)],[.07,.02])):m.tube(pts,r,'barkl',s)
    m.solid.append(('c',0,0,.35,4))
@model('trestle',far=2200)
def trestle(m):
    """ten metres of a wooden bridge along x, eight wide, deck at 0"""
    m.box(0,-.5,0,10,.5,9,'wood','plank',bottom=True)
    for z in(-4.3,4.3):
        for x in(-5,-2.5,0,2.5):m.box(x,0,z,.22,1.1,.22,'wood')
        m.box(0,.95,z,10,.16,.18,'woodl',bottom=True);m.box(0,.45,z,10,.12,.1,'woodl',bottom=True)
    m.decks.append([0,0,5,4.2,.02]);m.solid.append((0,-4.4,5,.2,1.1));m.solid.append((0,4.4,5,.2,1.1))
    for z in(-3.6,-1.2,1.2,3.6):m.tube([(0,-.5,z),(0,-22,z*1.5)],.24,'wood',4)
    for y in(-5,-10,-15):k=3.6*(1+.5*(-y)/22)+.4;m.box(0,y,0,.3,.4,k*2,'wood',bottom=True)
    if m.L<2:
        for y in(-.5,-5.5,-10.5):m.tube([(.2,y,-3.9),(.2,y-4.6,4.6)],.12,'wood',4);m.tube([(-.2,y,3.9),(-.2,y-4.6,-4.6)],.12,'wood',4)
