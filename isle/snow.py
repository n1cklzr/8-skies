"""SNOW PASS: a village of wooden houses, firs under snow, a cable car, a ski jump"""
from reg import *
def snowroof(m,w,d,y,h,over=1.0,wallm='woodt'):
    """a roof with thick snow on it. The ridge runs along z, so that the gable looks at the road"""
    gable(m,w,d,y,h,'plank',over,.16,wallm,'woodl',along='z',cut=True)
    k=h/(w/2);X=w/2+over;Z=d/2+over-.12
    for e in(1,-1):
        a=[(e*(X+.05),y-over*k+.18,Z),(e*(X+.05),y-over*k+.18,-Z),(0,y+h+.2,-Z),(0,y+h+.2,Z)];up=(0,.34,0);b=[(p[0]-e*(.22 if i<2 else 0),p[1]+.40,p[2]*.985) for i,p in enumerate(a)];n=norm((e*k,1,0))
        m.quad(*(b if e>0 else b[::-1]),'snow',(n,)*4)
        if m.L<2:
            m.quad(*([a[1],a[0],b[0],b[1]] if e<0 else [a[0],a[1],b[1],b[0]]),'snow');m.quad(*([a[0],a[3],b[3],b[0]] if e<0 else [a[3],a[0],b[0],b[3]]),'snow');m.quad(*([a[2],a[1],b[1],b[2]] if e<0 else [a[1],a[2],b[2],b[1]]),'snow')
    if m.L==0:
        for e in(1,-1):
            for i in range(int(Z*2/.42)):z=-Z+.3+i*.42;l=.18+m.r.random()*.42;x=e*(X-.0);m.cyl(x,y-over*k+.02-l,z,.0,l,'ice',4,.045,cap=False)
def chimney_(m,x,z,y,h=1.7):m.box(x,y,z,.8,h,.8,'greystone');m.box(x,y+h,z,1.0,.28,1.0,'snow')
@model('chalet1',far=1000)
def chalet1(m):
    W,D=10,9;foot(m,W+.4,D+.4,'greystone');body(m,W,D,2.8,f=[dict(k='door',x=-2.6,y=0,w=1.2,h=2.2),dict(x=.4,y=.8,w=1.3,h=1.3,shut=1),dict(x=3.1,y=.8,w=1.3,h=1.3,shut=1)],b=row(3,W,.9,1,1.2),l=row(3,D,.9,1,1.2),r=row(3,D,.9,1,1.2),mt='greystone')
    with m.at(0,2.8,0):body(m,W+.5,D+.4,2.7,f=[dict(k='door',x=0,y=0,w=1.5,h=2.15,leaves=2,light=1,step=0)]+[dict(x=x,y=.7,w=1.1,h=1.3,shut=1,box='bloom') for x in(-3.2,3.2)],b=row(3,W,.7,1,1.2),l=row(3,D,.7,1,1.2,shut=1),r=row(3,D,.7,1,1.2,shut=1),mt='woodt')
    balcony(m,0,2.85,D/2+.2,W+.5,1.35,'wood','woodl',plants='bloom')
    with m.at(0,5.5,D/2+.2):m.quad((-.55,.5,.03),(.55,.5,.03),(.55,1.6,.03),(-.55,1.6,.03),'glass');m.box(0,.38,.05,1.3,.1,.1,'white')
    snowroof(m,W+.5,D+.4,5.5,3.3,1.15);chimney_(m,2.4,-1.8,7.3)
    if m.L==0:
        for i in range(12):m.cyl(-W/2-.7+(i%4)*.0,.0,0,.1,.1,'wood',5) if 0 else None
        for r in range(4):
            for c in range(8-r%2):
                with m.at(W/2+.55,.16+r*.27,-2.4+c*.32+(r%2)*.16,0,1,0,pi/2):m.cyl(0,-.45,0,.15,.9,'barkl',6,top='woodl')
    m.solid.append((0,.4,W/2+.6,D/2+.8,8));m.glows.append((-2.6,2.2,D/2+1.2,2,'#ffc67a',5))
@model('chalet2',far=1000)
def chalet2(m):
    """long, with a shop for skis below"""
    W,D=14,10;foot(m,W,D,'greystone');body(m,W,D,3.4,f=[dict(k='shop',x=-3.9,y=.5,w=4.6,h=2.2,frame='woodd'),dict(k='door',x=0,y=0,w=1.4,h=2.5,light=1),dict(k='shop',x=3.9,y=.5,w=4.6,h=2.2,frame='woodd')],b=row(4,W,1,1,1.3),l=row(3,D,1,1,1.3),r=row(3,D,1,1,1.3),mt='wall')
    with m.at(0,3.4,0):body(m,W,D,2.7,f=row(5,W,.7,1.1,1.35,shut=1,box='bloom'),b=row(5,W,.7,1.1,1.3),l=row(3,D,.7,1,1.3,shut=1),r=row(3,D,.7,1,1.3,shut=1),mt='woodt')
    m.box(0,3.3,D/2+.7,W+.2,.16,1.5,'wood',bottom=True);m.box(0,3.46,D/2+.7,W,.26,1.4,'snow')
    snowroof(m,W,D,6.1,4.0,1.2);chimney_(m,-3.4,-2,8);chimney_(m,3.6,1,8)
    with m.at(0,7.0,D/2+.02):body_=0;m.quad((-1.4,0,.03),(1.4,0,.03),(1.4,1.5,.03),(-1.4,1.5,.03),'glass')
    with m.at(0,2.72,D/2+1.46):m.box(0,0,.0,5.6,.62,.08,'dark',bottom=True);m.sign(0,.03,.05,5.5,.56,'SKI & SLED RENTAL',fg='#fff4dc',bg='#6b2f22',k=.78)
    if m.L==0:
        for i in range(5):m.box(6.5-.17*i,.1,D/2+.35,.09,2.0,.05,('red','accent','yellow')[i%3])
    m.solid.append((0,.3,W/2,D/2+.6,8));m.glows.append((-3.9,2,D/2+1.8,2.4,'#ffc67a',7));m.glows.append((3.9,2,D/2+1.8,2.4,'#ffc67a',7))
@model('chalet3',far=900)
def chalet3(m):
    """a small hut of logs"""
    W,D=6.4,6;foot(m,W,D,'greystone');body(m,W,D,2.5,f=[dict(k='door',x=-1.4,y=0,w=1.1,h=2.05),dict(x=1.2,y=.8,w=1.2,h=1.1,shut=1)],b=row(1,W,.8,1,1.1),l=row(1,D,.8,1.1,1.1),r=row(1,D,.8,1.1,1.1),mt='wood')
    if m.L==0:
        for i in range(8):
            for x in(-W/2,W/2):
                for z in(-D/2,D/2):
                    with m.at(x,.16+i*.31,z,0,1,pi/2):m.cyl(0,-.32,0,.15,.64,'woodl',6)
    snowroof(m,W,D,2.5,2.6,.8,'wood');chimney_(m,1.5,-1,3.8,1.5);m.solid.append((0,0,W/2+.2,D/2+.2,4.6));m.glows.append((-1.4,2,D/2+1,1.6,'#ffc67a',4))
@model('grand',far=2600)
def grand(m):
    """the grand hotel of the pass"""
    W,D=36,15;foot(m,W+1,D+1,'greystone');body(m,W,D,4,f=[dict(k='shop',x=x,y=.4,w=3.6,h=2.8,arch=0,frame='woodd') for x in(-14.4,-9.8,-5.2,5.2,9.8,14.4)]+[dict(k='door',x=0,y=0,w=2.6,h=3.1,leaves=2,light=1)],b=row(8,W,1,1.2,1.8),l=row(4,D,1,1.2,1.8),r=row(4,D,1,1.2,1.8),mt='greystone')
    for f in range(3):
        with m.at(0,4+f*3.1,0):
            body(m,W,D,3.1,f=row(12,W,.7,1.15,1.6,shut=1,box='bloom' if f==0 else None),b=row(12,W,.7,1.1,1.5),l=row(5,D,.7,1.1,1.5,shut=1),r=row(5,D,.7,1.1,1.5,shut=1),mt='wall');m.box(0,-.1,0,W+.4,.2,D+.4,'woodl',bottom=True)
    y=13.3;hip(m,W,D,y,5.2,'slate',.9)
    for e in(1,-1):
        k=5.2/(D/2);a=[(-W/2+3,y+.9,e*(D/2-.6)),(W/2-3,y+.9,e*(D/2-.6)),(W/2-D/2-1,y+5.6,e*.1),(-W/2+D/2+1,y+5.6,e*.1)];m.quad(*(a if e>0 else a[::-1]),'snow',(norm((0,1,e*.6)),)*4)
    for x in(-15,15):
        q=(16,10,7)[m.L];m.cyl(x*1.1,0,D/2-.6,2.9,15.5,'wall',q,cap=False);m.lathe([(3.5,15.3),(2.2,18.6),(.9,22),(0,25)],q,'slate',x*1.1,0,D/2-.6);m.lathe([(2.1,19.1),(.85,22.2),(0,25.2)],q,'snow',x*1.1,0,D/2-.6);m.box(x*1.1,25,D/2-.6,.08,1.6,.08,'gold')
        if m.L<2:
            for f in range(4):
                for a in(-.7,0,.7):
                    with m.at(x*1.1+math.sin(a)*2.9,1.4+f*3.4,D/2-.6+math.cos(a)*2.9,a):window(m,.9,1.7,.02,dict(sill=0))
    for x in(-9,-3,3,9):
        with m.at(x,y+.7,D/2-1.2):m.box(0,0,0,2,1.8,2.4,'wall');gable(m,2,2.4,1.8,1.2,'snow',.25,.14,'wall','woodl',along='z');m.quad((-.55,.3,1.23),(.55,.3,1.23),(.55,1.6,1.23),(-.55,1.6,1.23),'glass')
    m.box(0,3.6,D/2+2.2,7,.4,4.4,'woodl','snow',bottom=True)
    for x in(-3,3):m.box(x,0,D/2+4,.4,3.6,.4,'woodl',skip='tb')
    with m.at(0,10.9,D/2+.35):m.box(0,0,-.1,13,1.7,.3,'dark',bottom=True);m.sign(0,.08,.06,12.8,1.55,'GRAND HOTEL ALPINE',fg='#fff0c8',glow='#ffa83a',bg='#1b1a22',k=.8)
    m.solid.append((0,0,W/2,D/2+.5,17));m.solid.append(('c',-16.5,D/2-.6,3,20));m.solid.append(('c',16.5,D/2-.6,3,20));m.glows.append((0,3,D/2+3,3,'#ffd08a',12))
@model('kirche',far=2200)
def kirche(m):
    """a village church with an onion tower"""
    W,D=9,14;foot(m,W+1,D+6,'greystone');body(m,W,D,6,f=(),l=row(4,D,1.6,1.0,2.8,arch=1,sill=0),r=row(4,D,1.6,1.0,2.8,arch=1,sill=0),mt='white');gable(m,W,D,6,5,'slate',.5,.16,'white','woodl',along='z')
    for e in(1,-1):a=[(e*3.9,7.2,D/2+.4),(e*3.9,7.2,-D/2-.4),(e*.1,11.4,-D/2-.4),(e*.1,11.4,D/2+.4)];m.quad(*(a if e>0 else a[::-1]),'snow',(norm((e*.8,1,0)),)*4)
    with m.at(0,0,D/2+2):
        body(m,4.6,4.6,15,f=[dict(k='door',x=0,y=0,w=1.7,h=3,arch=1,leaves=2),dict(x=0,y=11.6,w=1.2,h=2,arch=1,sill=0,glass='dark')],l=[dict(x=0,y=11.6,w=1.2,h=2,arch=1,sill=0,glass='dark')],r=[dict(x=0,y=11.6,w=1.2,h=2,arch=1,sill=0,glass='dark')],mt='white');m.box(0,15,0,5.2,.4,5.2,'white',bottom=True)
        for yaw in(0,pi/2,-pi/2):
            with m.at(0,8.6,0,yaw):m.poly([(math.sin(-i/16*TAU)*1.1,1+math.cos(i/16*TAU)*1.1,2.34) for i in range(16)],'gold');m.poly([(math.sin(-i/16*TAU)*.95,1+math.cos(i/16*TAU)*.95,2.37) for i in range(16)],'warm');m.box(0,.98,2.4,.09,.75,.03,'black');m.poly([(0,.94,2.42),(.52,1.14,2.42),(.49,1.22,2.42),(0,1.04,2.42)],'black')
        m.lathe([(2.5,15.4),(2.0,16.4),(2.5,17.6),(2.9,18.8),(2.4,20.4),(1.0,21.6),(.5,22.6),(.9,23.3),(.4,24.2),(0,26.4)],(16,10,7)[m.L],'tiled' if 0 else 'greenc');m.box(0,26,0,.1,1.5,.1,'gold');m.box(0,26.8,0,.7,.1,.1,'gold')
    m.solid.append((0,0,W/2,D/2,11));m.solid.append((0,D/2+2,2.4,2.4,22))
mat('greenc','#5f9c8c',SHINY)
def fir(m,H,R,tiers,snow=1,mt='pine'):
    m.cyl(0,-.4,0,.26*H/10,H*.3,'barkd',(7,5,4)[m.L],cap=False)
    k=(11,8,6)[m.L];T=(tiers,max(3,tiers-2),3)[m.L]
    for i in range(T):
        t=i/T;y=H*(.14+.80*t);r=R*(1-t)**.85*(1+.0*i)+.18;h=H*(.86/T)*1.75;a0=i*.9;P=[];Q=[]
        for j in range(k):
            a=a0+j/k*TAU;f=1 if j%2==0 else .74;P.append((math.sin(a)*r*f,y-(.16*r if j%2==0 else .0),math.cos(a)*r*f));Q.append((math.sin(a),.55,math.cos(a)))
        top=(0,min(H,y+h),0)
        for j in range(k):
            b=(j+1)%k;m.tri(P[j],P[b],top,mt,(norm(Q[j]),norm(Q[b]),(0,1,0)),(.62+.2*t,.62+.2*t,.95));m.tri(P[b],P[j],(0,y+.12*r,0),mt,(norm((Q[b][0],-.4,Q[b][2])),norm((Q[j][0],-.4,Q[j][2])),(0,-1,0)),(.45,.45,.3)) if m.L<2 else None
            if snow:
                # snow lies on the outer half of every branch
                g=lambda p,s:(p[0]*s,p[1]+(top[1]-p[1])*(1-s)+.05+.03*r,p[2]*s);A,B,C,D=g(P[j],1.0),g(P[b],1.0),g(P[b],.50),g(P[j],.50)
                if (j*7+i*3)%4!=0 or m.L==2:m.quad(A,B,C,D,'snow',(norm(Q[j]),norm(Q[b]),norm(Q[b]),norm(Q[j])),(.86,.86,1,1))
    if snow:m.lathe([(.22,H*.93),(0,H+.05)],5,'snow',ao=1)
@model('fir1',far=900)
def fir1(m):fir(m,11,2.5,7);m.solid.append(('c',0,0,.5,9))
@model('fir2',far=900)
def fir2(m):fir(m,7.5,2.1,6);m.solid.append(('c',0,0,.45,6))
@model('fir3',far=1000)
def fir3(m):fir(m,15,3.0,9);m.solid.append(('c',0,0,.6,12))
@model('fir4',far=700)
def fir4(m):fir(m,9,2.3,6,0,'pined');m.solid.append(('c',0,0,.5,8))
@model('snowman',far=250,soft=.35)
def snowman(m):
    q=(14,9,6)[m.L];m.ball(0,.5,0,.62,'snow',q,(8,5,4)[m.L]);m.ball(0,1.32,0,.44,'snow',q,(8,5,4)[m.L]);m.ball(0,1.92,0,.30,'snow',q,(8,5,4)[m.L]);m.cyl(0,2.12,0,.34,.05,'black',q);m.cyl(0,2.16,0,.22,.34,'black',q);m.tube([(0,1.92,.26),(0,1.9,.62)],[.05,.005],'hot',5)
    if m.L==0:
        for x in(-.1,.1):m.ball(x,2.02,.27,.035,'black',5,3)
        for y in(1.2,1.4,1.55):m.ball(0,y,.40,.04,'black',5,3)
        for e in(-1,1):m.tube([(e*.4,1.45,0),(e*.95,1.8,.1)],.03,'barkd',4)
    m.lathe([(.33,1.62),(.36,1.70),(.3,1.76)],q,'accent');m.solid.append(('c',0,0,.6,2.3))
@model('snowrock',far=500)
def snowrock(m):
    from canyon import rocky,ringo
    n=(9,7,5)[m.L];rocky(m,ringo(n,2.4,1.9,6,.10),-.5,[(0,1,0,0),(1.0,1.02,0,0),(1.7,.80,.1,0)],'rock',1,.05,top='snow');rocky(m,ringo(n,2.4,1.9,6,.10),.95,[(0,.90,.05,0),(.35,.93,.05,0),(.75,.74,.1,0),(1.05,.36,.1,0)],'snow',2,.03);m.solid.append(('c',0,0,1.9,2))
@model('pylon',far=2600)
def pylon(m):
    """carries the cable car. The ropes run along z"""
    for e in(-1,1):m.tube([(e*2.2,-2,0),(e*.5,15,0)],.3,'steel',(6,5,4)[m.L])
    for y in(4,8,12):k=2.2-1.7*(y+2)/17;m.tube([(-k,y,0),(k,y,0)],.14,'steel',4)
    m.box(0,15,0,7.6,.5,.7,'accent',bottom=True)
    for e in(-1,1):
        m.box(e*3.4,14.5,0,.3,.6,2.6,'dark',bottom=True)
        if m.L==0:
            for i in range(4):m.ball(e*3.4,14.55,-1+i*.66,.17,'rubber',6,3)
    m.solid.append((0,0,2.4,.6,12))
@model('cabin',far=1600)
def cabin(m):
    """a cabin of the cable car. It hangs from 0"""
    m.tube([(0,0,0),(0,-1.4,0)],.06,'steel',4);m.box(0,-3.7,0,1.9,2.2,2.3,'accent',bev=.2,bottom=True);m.box(0,-2.95,0,1.96,1.0,1.9,'warm',skip='tb');m.box(0,-2.95,0,1.5,1.0,2.36,'warm',skip='tb');m.box(0,-1.52,0,1.7,.14,2.0,'snow')
@model('jump',far=2600)
def jump(m):
    """the ski jump: a car can race down and fly. It runs along z, starts high at -z and leaves at z=0, 4 metres up. 10 wide"""
    P=[]
    for i in range(25):
        t=i/24;z=-92+92*t;y=34*(1-t)**1.9+4.0*t**3+.4;P.append((z,y+ (1.2*max(0,t-.8)/.2)*0))
    W=10;st=(1,2,4)[m.L];Q=P[::st]
    for (z0,y0),(z1,y1) in zip(Q,Q[1:]):
        m.quad((-W/2,y0,z0),(-W/2,y1,z1),(W/2,y1,z1),(W/2,y0,z0),'snow');m.quad((-W/2,y1-.7,z1),(-W/2,y0-.7,z0),(W/2,y0-.7,z0),(W/2,y1-.7,z1),'steel')
        for e in(-1,1):p=[(e*W/2,y0-.7,z0),(e*W/2,y1-.7,z1),(e*W/2,y1+.9,z1),(e*W/2,y0+.9,z0)];m.poly(p[::-e],'accent');q=[(x-e*.2,y,z) for x,y,z in p];m.poly(q[::e],'accentd')
    for z,y in P[1:-1:4]:
        for e in(-1,1):m.box(e*4.2,-6,z,.6,y+5.4,.6,'steel',skip='tb')
        if m.L<2 and y>6:m.tube([(-4.2,1,z),(4.2,y-1,z)],.12,'steel',4)
    m.box(0,P[-1][1]-.8,.06,W,1.7,.1,'neona') if 0 else m.box(0,P[-1][1]-.55,.1,W,.35,.12,'neonb',skip='tb')
    m.decks.append(['jump',W/2,[[round(z,2),round(y,2)] for z,y in P[::2]]]);m.meta['ao']=4
@model('sled',far=160,soft=.35)
def sled(m):
    for x in(-.25,.25):m.tube([(x,.05,-.7),(x,.05,.5),(x,.18,.72),(x,.36,.7)],.03,'woodl',4)
    for i in range(3):m.box(-.2+i*.2,.28,-.05,.16,.04,1.3,'accwood',bottom=True)
    m.solid.append((0,0,.3,.7,.5))
@model('logs',far=350)
def logs(m):
    for r,c in((0,0),(0,1),(0,2),(0,3),(1,0),(1,1),(1,2),(2,0),(2,1)):
        with m.at(-1.05+c*.7+r*.35,.34+r*.6,0,0,1,pi/2):m.cyl(0,-2.2,0,.34,4.4,'barkl',(9,6,4)[m.L],top='woodl');
    for z in(-1.4,1.4):m.box(-1.6,0,z,.14,1.8,.14,'wood');m.box(1.6,0,z,.14,1.8,.14,'wood')
    m.solid.append((0,0,1.6,2.2,1.9))
@model('chaletx',far=1300)
def chaletx(m):
    """the big chalet somebody could live in: a gable of glass, a balcony all along, a garage below"""
    W,D=12.5,11;foot(m,W+.6,D+.6,'greystone');body(m,W,D,3.0,f=[dict(k='garage',x=-3.7,y=0,w=3.8,h=2.5,col='woodd'),dict(k='door',x=.1,y=0,w=1.5,h=2.35,light=1,leaves=2),dict(x=3.8,y=.7,w=3.2,h=1.6,nx=4)],b=row(3,W,.9,1.2,1.3),l=row(3,D,.9,1.1,1.3),r=row(3,D,.9,1.1,1.3),mt='greystone')
    X,Z=W+.5,D+.4
    with m.at(0,3.0,0):body(m,X,Z,3.1,f=[dict(k='shop',room=1,x=0,y=.1,w=6.3,h=3.0,frame='woodd',deep=.08)]+[dict(x=x,y=.8,w=1.3,h=1.5,shut=1,box='bloom') for x in(-4.8,4.8)],b=row(4,X,.7,1.1,1.4),l=row(4,Z,.7,1.1,1.4,shut=1),r=row(4,Z,.7,1.1,1.4,shut=1),mt='woodt')
    balcony(m,0,3.05,Z/2,X,2.0,'wood','woodl',plants='bloom')
    if m.L<2:
        for x in(-5.6,-1.9,2.2,5.6):m.box(x,0,Z/2+1.8,.28,2.9,.28,'woodd',skip='tb')
    h=4.5;top=lambda x:h*(1-abs(x)/(X/2))
    with m.at(0,6.1,Z/2+.03):
        m.poly([(-3.15,0,0),(3.15,0,0),(3.15,top(3.15)-.45,0),(0,h-.75,0),(-3.15,top(3.15)-.45,0)],'shop',None,0.)
        if m.L==0:
            for x in(-3.15,-1.6,0,1.6,3.15):m.box(x,0,.05,.12,top(x)-(.75 if x==0 else .5),.1,'woodd',skip='tb')
            m.box(0,-.06,.05,6.5,.16,.12,'woodd',bottom=True)
    snowroof(m,X,Z,6.1,h,1.35);chimney_(m,3.6,-2.2,8.2,2.6);chimney_(m,-3.9,1.2,8.0,2.2)
    # a tub with hot water, wood for the fire, skis by the door
    m.cyl(5.2,0,Z/2+4.4,1.25,.85,'woodl',(14,9,6)[m.L],cap=False);m.cyl(5.2,.60,Z/2+4.4,1.18,.08,'water',(14,9,6)[m.L])
    if m.L==0:
        for r in range(5):
            for c in range(9-r%2):
                with m.at(-W/2-.5,.16+r*.27,-2.6+c*.32+(r%2)*.16,0,1,0,pi/2):m.cyl(0,-.45,0,.15,.9,'barkl',6,top='woodl')
        for i in range(4):m.box(1.35+.18*i,.05,Z/2+.18,.09,2.0,.05,('red','accent','yellow','white')[i])
    m.solid.append((0,.2,X/2+.1,Z/2+.5,9));m.solid.append(('c',5.2,Z/2+4.4,1.3,1));m.glows.append((0,3,Z/2+2.6,3.4,'#ffc67a',11));m.glows.append((5.2,1.2,Z/2+4.4,1.8,'#9fe8ff',5))
