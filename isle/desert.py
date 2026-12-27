"""DESERT AT NIGHT: a motel with a neon sign, a petrol station, an airfield, radio dishes, cactuses"""
from reg import *
@model('motel',far=1300)
def motel(m):
    """ten doors on two floors round a yard"""
    W,D,H=34,7.5,3.1;m.box(0,-1,0,W+3.4,1.15,D+3.2,'concrete')
    for f in(0,1):
        with m.at(0,.15+f*(H+.2),0):
            n=8;h=[]
            for i in range(n):x=-W/2+W*(i+.5)/n;h+=[dict(k='door',x=x-1.25,y=0,w=1.0,h=2.15,step=0),dict(x=x+.55,y=.75,w=1.7,h=1.3,nx=2,ny=1)]
            body(m,W,D,H,f=h,b=row(8,W,1.3,.9,.8),mt='wall')
            if m.L<2:
                for i in range(n+1):m.box(-W/2+W*i/n,0,D/2+1.55,.12,H,.12,'white',skip='tb')
                for i in range(n):x=-W/2+W*(i+.5)/n;m.box(x-.45,2.2,D/2+.1,.18,.22,.18,'neona',bottom=True)
        if f==0:m.box(0,H+.15,.8,W+.3,.2,D+1.9,'concrete',bottom=True);rail(m,(-W/2,D/2+1.6),(W/2,D/2+1.6),1.0,'accent',.28,y=H+.35)
    m.box(0,2*H+.45,.8,W+1.2,.35,D+3.0,'white','dark',bottom=True);m.box(0,2*H+.48,D/2+2.34,W+1.2,.14,.08,'neonb',bottom=True)
    for e in(-1,1):stairs(m,e*(W/2+1.0),.15,D/2+1.6,1.4,18,.183,.28,'concrete')
    if m.L==0:
        for i in range(0,8,2):m.box(-W/2+W*(i+.5)/8+.55,.2,D/2+.55,.9,.65,.5,'grey')
    m.solid.append((0,.8,W/2+1.6,D/2+1.3,7));[m.glows.append((x,2.4,D/2+2,2.4,'#ffb978',6)) for x in(-12,-4,4,12)]
@model('motelsign',far=2600)
def motelsign(m):
    """the sign by the road, tall enough to be seen from far away"""
    for x in(-1.5,1.5):m.box(x,0,0,.45,13,.45,'accent',skip='b')
    m.box(0,-.5,0,5,1.4,1.4,'stone')
    if m.L<2:
        for x in(-1.8,-.6,.6,1.8):leaves(m,x,1.2,0,.5,14,'leaf',.3,.8)
    m.prism([(-4.2,-.28),(4.2,-.28),(4.2,.28),(-4.2,.28)],8.2,11.0,'dark',bottom=True)
    for z,yw in((.29,0),(-.29,pi)):
        with m.at(0,0,z,yw):
            m.sign(0,8.3,0,8.1,2.6,'STARLITE',fg='#fff2fb',glow='#ff3f9f',bg='#1a1430',k=.86);m.box(0,6.3,-.2,5.6,1.7,.4,'dark',bottom=True);m.sign(0,6.4,.21,5.4,1.5,'MOTEL',fg='#e2fbff',glow='#24c4ff',bg='#101a2c',k=.86);m.box(0,5.0,-.12,3.4,1.0,.26,'dark',bottom=True);m.sign(0,5.05,.15,3.2,.9,'VACANCY',fg='#d8ffe0',glow='#28d866',bg='#0e1a16',k=.8)
            # a star with rays above
            P=[(math.sin(i/10*TAU)*(1.9 if i%2==0 else .8),12.9+math.cos(i/10*TAU)*(1.9 if i%2==0 else .8)) for i in range(10)];m.poly([(0,12.9,.12)]+[(a,b,.02) for a,b in P[::-1]]+[(P[-1][0],P[-1][1],.02)],'warm')
            if m.L<2:
                for i in range(24):t=i/24;m.box(-4.3+8.6*t,11.05,.0,.2,.2,.2,'neona' if i%2 else 'lamp',bottom=True)
    m.solid.append((0,0,2.4,.8,10));m.glows.append((0,5,0,4,'#ff7cc0',20))
@model('fuel',far=1500)
def fuel(m):
    """a petrol station: a bright roof over four pumps and a small shop behind"""
    m.box(0,-1,0,26,1.12,17,'concrete');m.box(0,5.0,2,20,.9,10,'white','grey',bottom=False)
    m.box(0,5.25,2,20.3,.32,10.3,'accent',skip='tb');m.box(0,5.75,2,20.2,.10,10.2,'neona',skip='tb');m.quad((-10,5.0,-3),(10,5.0,-3),(10,5.0,7),(-10,5.0,7),'grey')
    for x in(-6,0,6):
        for z in(-.5,4.5):m.box(x,4.93,z,1.7,.08,1.7,'lamp',bottom=True)
    for x in(-5.5,5.5):
        m.box(x,.1,2,1.4,.18,6.4,'yellow','concrete')
        for z in(-.6,4.6):m.box(x,.2,z,.5,4.9,.5,'white',skip='tb')
        for z in(.9,3.1):
            m.box(x,.25,z,.75,1.75,.62,'accent',bev=.05);m.box(x,2.0,z,.8,.35,.66,'white')
            for e in(-1,1):m.box(x+e*.38,1.25,z,.03,.45,.42,'cool');m.tube([(x+e*.4,1.6,z+.2),(x+e*.62,1.0,z+.24),(x+e*.42,.55,z+.2)],.03,'black',4) if m.L==0 else None
    with m.at(0,.1,-5.6):
        W,D,H=16,5.4,3.7;body(m,W,D,H,f=[dict(k='shop',x=-4.6,y=.35,w=5.4,h=2.5,deep=.2),dict(k='shop',x=1.6,y=.35,w=4.6,h=2.5,deep=.2),dict(k='door',x=6.0,y=0,w=1.4,h=2.5,light=1,step=0)],mt='wall');flat(m,W,D,H,'accent','dark',.6)
        m.solid.append((0,-5.6,W/2,D/2,4.2))
    m.box(0,5.9,6.6,9.4,1.6,.3,'dark',bottom=True)
    with m.at(0,5.95,6.77):m.sign(0,0,0,9.2,1.5,'GAS & GO',fg='#fff4d0',glow='#ffa52a',bg='#17131a',k=.8)
    for x in(-5.5,5.5):m.solid.append((x,2,.7,3.0,5))
    m.glows.append((0,4.8,2,4.5,'#e8f2ff',15))
@model('fuelsign',far=2200)
def fuelsign(m):
    m.box(0,0,0,.7,10,.5,'white');m.box(0,7.4,0,4.6,4.4,.6,'dark',bottom=True)
    for z,yw in((.31,0),(-.31,pi)):
        with m.at(0,7.5,z,yw):m.sign(0,2.2,0,4.4,2.0,'GAS',fg='#fff4d0',glow='#ffa52a',bg='#17131a',k=.86);m.sign(0,.05,0,4.4,2.0,'1.88|24 H',fg='#ff5a48',bg='#0c0c10',k=.86)
    m.solid.append((0,0,.5,.4,10));m.glows.append((0,4,0,3,'#ffc27a',12))
@model('hangar',far=2200)
def hangar(m):
    """half a barrel of iron, open in front, light inside: a car fits in easily"""
    W,D=26,26;n=(16,10,6)[m.L];R=[(math.cos(i/n*pi)*W/2,math.sin(i/n*pi)*W/2*.72) for i in range(n+1)];m.box(0,-1,0,W,1.1,D,'concrete')
    for i in range(n):
        a,b=R[i],R[i+1];na,nb=[(math.cos(j/n*pi)*.8,math.sin(j/n*pi),0) for j in(i,i+1)];p=[(a[0],a[1],D/2),(a[0],a[1],-D/2),(b[0],b[1],-D/2),(b[0],b[1],D/2)];m.poly(p,'ribd',(na,na,nb,nb));q=[(x*.985,y*.985,z) for x,y,z in p[::-1]];m.poly(q,'ribd');m.quad((a[0],a[1],D/2),(b[0],b[1],D/2),(b[0]*.97,b[1]*.97,D/2+.02),(a[0]*.97,a[1]*.97,D/2+.02),'accent')
        if i%2==0 and m.L<2:
            for z in(-8,0,8):m.quad((a[0]*.97,a[1]*.97,z+.2),(b[0]*.97,b[1]*.97,z+.2),(b[0]*.97,b[1]*.97,z-.2),(a[0]*.97,a[1]*.97,z-.2),'iron') if 0 else None
    m.slab(R,-D/2,-D/2+.15,'rib')
    for z in(-8,0,8):
        for x in(-4,4):m.box(x,8.3,z,2.6,.12,.4,'lamp',bottom=True)
    with m.at(0,9.6,D/2+.1):m.box(0,-1.2,0,8,1.6,.16,'dark',bottom=True);m.sign(0,-1.1,.1,7.8,1.4,'HANGAR 8',fg='#ffe9b0',glow='#ff9a2a',bg='#14141c',k=.8)
    for e in(-1,1):m.solid.append((e*(W/2-.6),0,.9,D/2,8))
    m.solid.append((0,-D/2+.3,W/2,.5,9));m.glows.append((0,5,4,8,'#fff0cc',17))
@model('tower',far=2600)
def tower(m):
    """the control tower of the airfield"""
    m.box(0,-1,0,9,4.6,9,'white','grey');m.lathe([(2.6,3),(2.2,13),(3.9,15),(4.0,15.4)],8,'white',flat=True);m.lathe([(3.9,15.4),(4.7,18.4)],8,'cool' if 0 else 'warm',flat=True);m.lathe([(5.0,18.4),(5.0,18.9),(0,19.4)],8,'accent',flat=True);m.poly([(math.sin(i/8*TAU)*5,18.4,math.cos(i/8*TAU)*5) for i in range(7,-1,-1)],'grey')
    if m.L<2:
        for i in range(8):a=i/8*TAU;m.tube([(math.sin(a)*3.95,15.4,math.cos(a)*3.95),(math.sin(a)*4.75,18.4,math.cos(a)*4.75)],.09,'white',4)
        m.tube([(math.sin(i/8*TAU)*4.4,15.9,math.cos(i/8*TAU)*4.4) for i in range(8)],.05,'iron',4,True)
    m.tube([(0,19,0),(0,25,0)],.09,'steel',4);m.ball(0,25,0,.3,'redl',6,4);m.solid.append((0,0,4.5,4.5,16));m.glows.append((0,12,0,5,'#ffe0a8',14))
@model('plane',far=1800)
def plane(m):
    """an old propeller plane with two engines, nose towards +z"""
    q=(16,10,6)[m.L];P=[(0,9.2),(.7,8.6),(1.15,7.2),(1.35,5.0),(1.35,-1.5),(1.1,-5),(.6,-8),(.2,-9.6)]
    for i in range(q):
        a,b=i/q*TAU,(i+1)/q*TAU
        for j in range(len(P)-1):
            (r0,z0),(r1,z1)=P[j],P[j+1];y=lambda r,z,t:2.5+max(0,(-z-1))*.13+math.cos(t)*r
            f=lambda r,z,t:(math.sin(t)*r,y(r,z,t),z);n=lambda t:(math.sin(t),math.cos(t),.1 if z0>5 else -.05);m.quad(f(r1,z1,a),f(r1,z1,b),f(r0,z0,b),f(r0,z0,a),'chrome' if math.cos((a+b)/2)<.35 else 'white',(n(a),n(b),n(b),n(a)))
    for e in(1,-1):
        W=[(e*1.0,2.0,3.2),(e*1.0,2.0,-.2),(e*13.5,3.0,.4),(e*13.5,3.0,1.7)];m.two(*W,'chrome');m.poly([(a,b+.22,c) for a,b,c in W][::-e],'chrome');m.box(e*13.5,2.9,1.05,.2,.3,1.4,'redl' if e<0 else 'greenl')
        with m.at(e*4.2,2.35,3.2,0,1,pi/2):m.lathe([(.55,-2.2),(.78,-1.2),(.8,1.0),(.55,1.5),(0,1.6)],q,'chrome');m.lathe([(.12,1.5),(.12,1.9),(0,2.0)],6,'dark')
        if m.L<2:
            for k in range(3):a=k/3*TAU+.4*e;m.two((e*4.2,2.35,5.0),(e*4.2+math.cos(a)*1.5-.1*math.sin(a),2.35+math.sin(a)*1.5+.1*math.cos(a),5.0),(e*4.2+math.cos(a)*1.55,2.35+math.sin(a)*1.55,5.02),(e*4.2+math.cos(a)*1.5+.1*math.sin(a),2.35+math.sin(a)*1.5-.1*math.cos(a),5.0),'dark')
        m.two((e*.3,3.9,-8.6),(e*.3,3.9,-6.9),(e*4.6,4.0,-7.9),(e*4.6,4.0,-8.9),'chrome');m.tube([(e*4.2,1.7,3.0),(e*4.2,.5,3.4)],.09,'steel',4)
        with m.at(e*4.2,.5,3.4,0,1,0,pi/2):m.cyl(0,-.16,0,.5,.32,'rubber',(12,8,5)[m.L])
    m.two((0,3.9,-6.4),(0,3.7,-9.3),(0,7.0,-10.0),(0,7.0,-8.6),'accent');m.two((-.72,3.35,7.2),(.72,3.35,7.2),(.62,3.62,6.3),(-.62,3.62,6.3),'glassd')
    if m.L<2:
        for e in(-1,1):
            for i in range(6):m.box(e*1.33,2.7,3.6-i*1.3,.06,.36,.42,'warm')
    m.solid.append((0,0,1.4,9,4.5));m.solid.append((0,1.5,13,1.4,3.4))
@model('sock',far=700,soft=0)
def sock(m):m.cyl(0,0,0,.07,6,'white',5);m.tube([(0,5.8,0),(.9,5.75,0),(1.8,5.6,0),(2.6,5.3,0)],[.42,.36,.28,.2],'hot',(8,6,4)[m.L]);m.solid.append(('c',0,0,.2,6))
@model('runl',far=900,soft=0)
def runl(m):m.box(0,0,0,.2,.35,.2,'dark');m.box(0,.35,0,.26,.22,.26,'neona')
@model('bigdish',far=3500)
def bigdish(m):
    """a radio telescope"""
    m.box(0,-1,0,9,3.4,9,'white','grey');m.cyl(0,2.4,0,2.4,7,'white',(12,8,5)[m.L],2.0)
    q=(26,16,10)[m.L]
    for e in(-1,1):m.slab([(-1.6,8.5),(1.6,8.5),(.6,13.5),(-.6,13.5)],e*3-.35,e*3+.35,'steel') if 0 else m.box(e*2.6,9,0,.8,5.2,2.2,'steel')
    with m.at(0,13.6,0,0,1,.62):
        P=[(1.0,0),(4,.55),(7.5,1.9),(11,4.1)];m.lathe(P,q,'white');m.lathe([(r*.985,y+.12) for r,y in P][::-1],q,'white');m.lathe([(11,4.1),(11.15,4.2),(10.85,4.25)],q,'accent')
        for i in range(3):a=i/3*TAU;m.tube([(math.sin(a)*9,3.0,math.cos(a)*9),(0,10,0)],.12,'steel',4)
        m.cyl(0,9.4,0,.7,1.3,'white',8);m.ball(0,11,0,.35,'redl',6,4);m.lathe([(2.6,-1.6),(1.2,.3)],8,'steel')
    m.solid.append((0,0,4.6,4.6,14));m.glows.append((0,3,5,4,'#ff8a70',9))
@model('trailer',far=700)
def trailer(m):
    """a silver caravan"""
    o=[(-3.1,.55),(3.1,.55),(3.3,1.1),(3.2,2.3),(2.5,2.95),(-2.5,2.95),(-3.2,2.3),(-3.3,1.1)];m.slab(o,-1.15,1.15,'chrome','chrome')
    with m.at(0,0,1.16):m.quad((-.4,.65,0),(.45,.65,0),(.45,2.45,0),(-.4,2.45,0),'accent');[m.quad((x-.6,1.5,.01),(x+.6,1.5,.01),(x+.6,2.2,.01),(x-.6,2.2,.01),'warm') for x in(-1.9,1.75)]
    awning(m,1.75,2.7,1.15,2.6,1.7,.35);m.box(0,1.2,0,6.62,.1,2.34,'accent',skip='tb');m.box(0,.12,0,1.5,.5,2.1,'dark');m.tube([(3.2,.6,0),(4.2,.5,0)],.06,'dark',4)
    if m.L==0:
        for i in range(9):m.ball(.6+i*.3,2.5-.12*math.sin(i/8*pi)-.0,2.85,.06,'lamp',4,2)
    m.solid.append((0,0,3.3,1.25,3));m.glows.append((1,2,2.5,2,'#ffcf8a',5))
@model('pump',far=1300)
def pump(m):
    """an oil pump. Its beam nods"""
    m.box(0,0,0,7.5,.4,2.2,'concrete')
    for e in(-1,1):m.tube([(-1.0,.4,e*.8),(0,4.6,e*.2)],.12,'accent',4);m.tube([(1.0,.4,e*.8),(0,4.6,e*.2)],.12,'accent',4)
    m.box(-2.4,.4,0,1.6,1.5,1.2,'dark');m.cyl(3.2,0,0,.25,1.6,'steel',6);m.meta['spin']=dict(m='pumpb',p=[0,4.6,0],v=1.1,nod=.24);m.solid.append((0,0,3.7,1.1,4))
@model('pumpb',far=1300)
def pumpb(m):m.box(0,-.2,0,6.0,.55,.36,'accent',bottom=True);m.slab([(3.0,-.9),(3.5,-.5),(3.6,.3),(3.4,.9),(2.9,1.1),(2.9,-.9)],-.22,.22,'accent');m.tube([(3.45,-.4,0),(3.2 if 0 else 3.45,-3.2,0)],.03,'steel',3);m.box(-3.0,-.7,0,.9,1.3,.9,'dark',bottom=True)
@model('wtank',far=1600)
def wtank(m):
    """a water tower on four legs"""
    q=(18,10,7)[m.L]
    for a in(-1,1):
        for b in(-1,1):m.tube([(a*2.6,0,b*2.6),(a*1.7,9.4,b*1.7)],.15,'iron',4)
    if m.L<2:
        for y,k in((3,2.3),(6.4,2.0)):m.tube([(-k,y,-k),(k,y,-k),(k,y,k),(-k,y,k)],.07,'iron',3,True)
    m.lathe([(0,8.6),(1.6,8.9),(2.7,9.8),(2.8,13.2),(3.1,13.2),(0,15.2)],q,'accent');m.cyl(0,0,0,.2,8.8,'iron',5,cap=False);m.solid.append((0,0,2.7,2.7,14))
def limb(m,pts,r,mt='leaft',k=9):
    m.tube(pts,r,mt,(k,6,4)[m.L]);x,y,z=pts[-1];q=r[-1] if isinstance(r,(list,tuple)) else r;m.ball(x,y,z,q,mt,(k,6,4)[m.L],(4,3,2)[m.L] if m.L<2 else 3)
@model('saguaro',far=700)
def saguaro(m):
    limb(m,[(0,-.3,0),(0,1.5,0),(0,3.6,0),(0,5.2,0)],[.34,.40,.38,.26],'leaft',10);limb(m,[(.2,1.9,0),(1.0,2.0,0),(1.35,2.5,0),(1.38,3.9,0)],[.2,.24,.25,.19],'leaft',8);limb(m,[(-.2,2.5,0),(-.85,2.6,.1),(-1.15,3.0,.12),(-1.15,4.1,.12)],[.18,.21,.22,.16],'leaft',8);m.solid.append(('c',0,0,.5,5))
@model('saguaro2',far=600)
def saguaro2(m):limb(m,[(0,-.3,0),(0,1.2,0),(.05,2.6,0),(.05,3.4,0)],[.28,.34,.32,.22],'leaft',9);limb(m,[(0,1.3,.2),(0,1.4,.8),(0,1.8,1.0),(0,2.7,1.0)],[.16,.2,.2,.15],'leaft',7);m.solid.append(('c',0,0,.45,3.4))
@model('prickly',far=260)
def prickly(m):
    for x,y,z,r,a in((0,.4,0,.42,.2),(.35,.85,.1,.34,.8),(-.3,.9,0,.36,-.4),(.1,1.35,.05,.3,.3),(-.55,1.4,.05,.26,1.2),(.7,.45,.3,.3,1.6)):
        with m.at(x,y,z,a):m.lathe([(math.sin(i/6*pi)*r,-math.cos(i/6*pi)*r*1.15) for i in range(7)],(8,6,5)[m.L],'leaft',squash=.32)
@model('joshua',far=700)
def joshua(m):
    for pts in([(0,-.3,0),(.05,1.3,0),(.1,2.3,0)],[(.1,2.2,0),(-.7,3.0,.2),(-1.3,3.4,.3)],[(.1,2.2,0),(.9,3.1,-.1),(1.2,4.0,-.2)],[(.1,2.2,0),(.2,3.3,.5),(.0,4.3,.9)],[(.9,3.1,-.1),(1.8,3.4,.1)]):m.tube(pts,[.26,.2,.15][:len(pts)],'barkd',(6,5,3)[m.L])
    for x,y,z in((-1.4,3.6,.3),(1.2,4.3,-.2),(0,4.6,1.0),(2.0,3.6,.1)):
        n=(34,14,0)[m.L]
        if m.L==2:m.ball(x,y,z,.62,'leaft',5,3);continue
        for i in range(n):u=1-(i+.5)/n*1.6;f=i*2.4;c=math.sqrt(max(0,1-u*u));d=(c*math.sin(f),u,c*math.cos(f));t=norm(cross(d,(0,1,.01)));w=(.07,.13)[m.L];m.two((x+t[0]*w,y+t[1]*w,z+t[2]*w),(x-t[0]*w,y-t[1]*w,z-t[2]*w),(x+d[0]*.72,y+d[1]*.72,z+d[2]*.72),(x+d[0]*.70,y+d[1]*.70,z+d[2]*.70),'leaft')
    m.solid.append(('c',0,0,.35,4))
@model('tumble',far=200,soft=.05)
def tumble(m):
    """a ball of dry branches"""
    for i in range((14,8,4)[m.L]):
        a,b=i*2.4,i*1.1;c=[(math.sin(a+t*TAU)*math.cos(b)*.5,.5+math.sin(t*TAU)*math.sin(b)*.5+math.cos(a+t*TAU)*.2,math.cos(a+t*TAU)*.5) for t in[j/7 for j in range(7)]];m.tube(c,.018,'woodl',3,True)
    m.solid.append(('c',0,0,.5,1))
# ------------------------------------------------------------------ what grows between the cactuses, and somebody very large
@model('sage',far=230)
def sage(m):
    """a low dry bush"""
    for x,y,z,r in((0,.30,0,.55),(.6,.22,.28,.38),(-.5,.22,-.3,.36)):leaves(m,x,y,z,r,15,'leaft',.36,.66)
@model('dryg',far=170,two=1)
def dryg(m):
    """dry grass: long blades that lean over"""
    n=(16,9,5)[m.L];w=(.045,.07,.12)[m.L]
    for i in range(n):
        a=i*2.39996;d=.10+.22*((i*7)%5)/5;x,z=math.sin(a)*d,math.cos(a)*d;h=.55+.35*((i*3)%4)/4;l=.28+.25*((i*5)%3)/3;c,s=math.cos(a),math.sin(a);p=(x-c*w,-.05,z+s*w);q=(x+c*w,-.05,z-s*w);t=(x+s*l,h,z+c*l);m.tri(p,q,t,'leaft',((0,1,0),)*3,(.62,.62,1.))
@model('pebble',far=200)
def pebble(m):
    """a few stones"""
    for x,z,r,sq in((0,0,.42,.62),(.75,.3,.27,.7),(-.55,.55,.22,.6),(.3,-.65,.19,.7),(-.8,-.35,.15,.8)):
        with m.at(x,-.05,z,x*7):m.lathe([(r*.95,0),(r,r*sq*.55),(r*.62,r*sq),(0,r*sq*1.08)],(7,5,4)[m.L],'rockt',flat=True,squash=.8)
@model('dino',far=2200)
def dino(m):
    """fourteen metres of concrete by the road, with neon along its back"""
    k=(14,9,6)[m.L];S=[(-10.5,1.1,.6,.14),(-8.6,1.7,.35,.34),(-6.2,2.6,.05,.72),(-3.8,3.8,-.05,1.25),(-1.6,4.5,0,1.75),(.6,4.6,0,1.85),(2.6,4.9,0,1.5),(4.1,6.0,0,1.02),(5.2,7.6,.02,.74),(6.0,9.3,.05,.62),(6.6,10.5,.08,.62)]
    m.tube([(q[0],q[1],q[2]) for q in S],[q[3] for q in S],'wall',k);m.ball(6.6,10.5,.08,.62,'wall',k,6)
    # head, mouth, eyes
    m.tube([(6.3,10.7,.08),(7.2,10.95,.08),(8.2,10.75,.08),(8.75,10.6,.08)],[.6,.74,.52,.3],'wall',k);m.ball(8.75,10.6,.08,.3,'wall',k,5)
    for e in(-1,1):m.ball(7.15,11.35,.08+e*.52,.22,'white',(8,6,4)[m.L],5);m.ball(7.27,11.40,.08+e*.62,.12,'black',(8,6,4)[m.L],4)
    if m.L==0:
        for e in(-1,1):m.tube([(8.6,10.42,.08+e*.27),(7.9,10.40,.08+e*.53),(7.2,10.52,.08+e*.72)],.035,'dark',4)
    for x,y,r in((-1.9,3.7,.82),(2.5,3.9,.72)):
        for e in(-1,1):m.tube([(x,y,e*1.0),(x+.1,1.9,e*1.28),(x,.15,e*1.25)],[r*1.05,r*.72,r*.8],'wall',(9,7,5)[m.L])
    # the light along its back
    n=(17,9,0)[m.L]
    for i in range(n):
        t=i/(n-1)*(len(S)-1.4);j=int(t);f=t-j;a,b=S[j],S[min(j+1,len(S)-1)];x,y,z,r=[a[q]+(b[q]-a[q])*f for q in range(4)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy);nx,ny=-dy/l,dx/l;h=.34+.55*math.sin(min(1,i/(n-1)*1.1)*pi);px,py=x+nx*r*.96,y+ny*r*.96;w=.34;ux,uy=dx/l*w,dy/l*w
        for q in(1,-1):m.poly([(px-ux,py-uy,z+.05*q),(px+ux,py+uy,z+.05*q),(px+nx*h,py+ny*h,z+.05*q)][::q],'neonb')
    m.box(0,-1.2,0,15,1.35,5.4,'concrete')
    for zz,yw in((2.95,0),(-2.95,pi)):
        with m.at(0,.0,zz,yw):m.box(0,.1,-.12,7.4,1.5,.24,'dark',bottom=True);m.sign(0,.18,.03,7.2,1.34,'REXY SAYS HI',fg='#eafff0',glow='#2fe07a',bg='#10161a',k=.82)
    m.solid.append((0,0,7.4,2.7,1.3));m.solid.append((.3,0,3.4,1.9,6));m.glows.append((0,1.2,4.2,3,'#7dffb0',12));m.glows.append((-2,7,0,3,'#ff8ad0',10))
