"""DEEP JUNGLE: a temple, stone heads, giant trees, huts on stilts, a hanging bridge"""
from reg import *
from canyon import rocky,ringo
mat('moss','#6f8a4c',STONE);mat('temple','#a99f82',STONE);mat('templed','#857c63',STONE)
@model('temple',far=4000,ao=5)
def temple(m):
    """a pyramid with a stair in front. A ramp of earth leads up the back: whoever is fast enough flies over the top"""
    y=-2;W=46;n=6
    for i in range(n):
        h=3.6;w=W-i*6.4
        for yaw in(0,pi/2,pi,-pi/2):
            with m.at(0,y,0,yaw):
                a,b=w/2,w/2-.7;m.quad((-a,0,a),(a,0,a),(b,h,b),(-b,h,b),'temple');m.quad((-b,h,b),(b,h,b),(b-2.6,h,b-2.6),(-b+2.6,h,b-2.6),'moss')
                if m.L==0 and i<5:
                    for x in(-.36,-.18,.18,.36):m.box(x*w,h*.18,a-.25,1.6,h*.55,.5,'templed',skip='b')
        y+=h
    y0=y;m.box(0,y0-.1,0,11,.6,11,'temple')
    for a in(-1,1):
        for b in(-1,1):m.box(a*3.6,y0+.5,b*3.6,2,4.4,2,'temple',skip='tb')
    m.box(0,y0+4.9,0,10.4,1.1,10.4,'templed',bottom=True);m.lathe([(6.6,0),(4.6,2.2),(2.4,4.2),(1.2,4.4),(0,5.6)],4,'temple',0,y0+6,0,flat=True);m.ball(0,y0+2,0,1.0,'gold',(12,8,5)[m.L],5);m.box(0,y0+.4,0,1.8,.9,1.8,'templed')
    # the great stair
    k=(40,14,1)[m.L];run=24;top=y0+.3;z0=W/2+7.4;H=top
    for i in range(k):a=i/k;h=H*(i+1)/k;z=z0-run*a;m.quad((-4,H*i/k,z),(4,H*i/k,z),(4,h,z),(-4,h,z),'temple') if m.L<2 else None;m.quad((-4,h,z),(4,h,z),(4,h,z-run/k),(-4,h,z-run/k),'temple') if m.L<2 else m.quad((-4,0,z0),(4,0,z0),(4,H,z0-run),(-4,H,z0-run),'temple')
    for e in(-1,1):
        p=[(e*4,-1,z0+.6),(e*4,-1,z0-run),(e*4,H+.8,z0-run),(e*4,.8,z0+.6)];q=[(x+e*1.4,y,z) for x,y,z in p];m.poly(p[::-e],'templed');m.poly(q[::e],'templed');m.poly([p[3],q[3],q[2],p[2]][::e] if 1 else 0,'moss');m.poly([p[0],q[0],q[3],p[3]][::e],'templed')
        m.box(e*4.7,-.5,z0+1.4,2.4,3.0,2.2,'temple');fire(m,e*4.7,2.5,z0+1.4)
    if m.L<2:
        for i in range(26 if m.L==0 else 12):
            s=m.r.randrange(4);lv=m.r.randrange(5);w=(W-lv*6.4)/2;x=(m.r.random()-.5)*w*1.6
            with m.at(0,-2+(lv+1)*3.6,0,s*pi/2):leaves(m,x,.3,w-1.4,.8+m.r.random()*.7,14,'jungle' if i%2 else 'junglel',.5,.6)
    for i in range(6):w=(W-i*6.4)/2;m.solid.append((0,0,w,w,-2+(i+1)*3.6)) if i==0 else None
    m.solid.append((0,W/2+2,5.4,6,12));m.glows.append((0,3,z0+2,6,'#ffb45a',16))
@model('head',far=1300)
def head(m):
    """a stone head, taller than a bus"""
    n=(14,10,7)[m.L];o=[(math.sin(i/n*TAU)*2.4,math.cos(i/n*TAU)*2.1) for i in range(n)];V=[]
    for h,s,z in((-1,1.02,0),(.8,1.05,.05),(2.4,1.0,.1),(3.4,1.04,.12),(4.6,1.06,.0),(5.6,.96,-.1),(6.4,.7,-.2)):V.append([(x*s,h,y*s+z) for x,y in o])
    for a,b in zip(V,V[1:]):
        for i in range(n):j=(i+1)%n;m.quad(a[i],a[j],b[j],b[i],'temple')
    m.poly(V[-1],'moss');m.box(0,4.35,2.05,3.9,.55,.9,'temple',bottom=True);m.slab([(-.45,2.3),(.45,2.3),(.28,4.5),(-.28,4.5)],1.9,3.0,'temple');m.box(0,1.35,1.95,1.9,.30,.55,'templed',bottom=True);m.box(0,1.75,1.95,1.7,.22,.45,'temple',bottom=True)
    for e in(-1,1):m.box(e*1.0,3.45,1.95,.95,.55,.45,'templed',bottom=True);m.box(e*2.45,2.4,0,.5,2.3,.9,'temple',bottom=True)
    if m.L<2:leaves(m,-1.0,6.4,-.4,1.1,22,'jungle',.5,.6);leaves(m,1.8,5.8,-1.0,.8,16,'junglel',.45,.7);leaves(m,2.3,.4,1.0,.8,16,'jungle',.5,.8)
    m.solid.append(('c',0,0,2.6,6.5))
def fire(m,x,y,z,s=1):
    """a bowl with a fire in it"""
    q=(10,7,5)[m.L]
    with m.at(x,y,z,0,s):m.lathe([(.5,0),(.4,.3),(.95,.9),(1.0,1.05),(.8,1.0)],q,'templed');m.lathe([(.75,.9),(.6,1.5),(.25,2.3),(0,3.0)],max(5,q-2),'hot',ao=1);m.lathe([(.45,1.0),(.38,1.4),(0,2.2)],5,'warm',ao=1)
def ruin(m,hs):
    for i,h in enumerate(hs):
        x=(i-(len(hs)-1)/2)*3.2
        with m.at(x,0,0,.05*(i%3-1),1,0,.03*((i*5)%3-1)):
            m.box(0,-1,0,1.7,1.5,1.7,'templed');q=(10,8,5)[m.L];y=.5
            while y<h:m.cyl(0,y,0,.62-.02*(y%2),min(1.1,h-y),'temple',q,.60);y+=1.1
            if h>4:m.box(0,h,0,1.7,.5,1.7,'temple',bottom=True)
        m.solid.append(('c',x,0,.9,h))
@model('pillars',far=900)
def pillars(m):
    ruin(m,(5.5,5.5,2.6,5.5));m.box(-3.2,6.0,0,8.4,.9,1.5,'temple',bottom=True)
    if m.L<2:leaves(m,-4,6.9,0,.8,16,'jungle',.5,.6);leaves(m,.2,2.7,0,.7,14,'junglel',.4,.6)
@model('gateway',far=1500,ao=4)
def gateway(m):
    """an old gate, wide enough for the road, along z"""
    for e in(-1,1):
        m.box(e*8.2,-2,0,4.2,11,4,'temple');m.box(e*8.2,9,0,4.8,.7,4.6,'templed',bottom=True)
        if m.L==0:
            for y in(1.5,4.2,6.6):m.box(e*8.2,y,2.05,3.0,1.5,.3,'templed');m.box(e*8.2,y,-2.05,3.0,1.5,.3,'templed')
        m.solid.append((e*8.2,0,2.1,2,10));fire(m,e*8.2,9.7,0,1.3)
    m.box(0,7.2,0,12.4,2.0,2.8,'temple',bottom=True);m.box(0,9.2,0,13,.8,3.4,'moss',bottom=True)
    if m.L<2:
        for i in range(9):x=-6+i*1.5;l=.8+m.r.random()*2.2;m.tube([(x,7.3,1.45),(x+.1,7.3-l*.5,1.6),(x,7.3-l,1.5)],.06,'jungle',3);leaves(m,x,9.9,.8,.6,10,'jungle' if i%2 else 'junglel',.45,.5) if i%2==0 else None
    m.glows.append((0,8,0,6,'#ffb45a',16))
def crown(m,L,mt='jungle',mt2='junglel'):
    for x,y,z,r,n in L:leaves(m,x,y,z,r,n,mt,r*.36,.62,mt2=mt2)
@model('giant',far=1300)
def giant(m):
    """a jungle giant with roots like walls"""
    q=(9,7,5)[m.L];m.tube([(0,-1,0),(0,1.2,0),(.1,6,0),(.0,13,.2),(.3,18,0)],[1.5,1.0,.72,.6,.3],'barkl',q)
    if m.L<2:
        for i in range(6):a=i/6*TAU+.3;c,s=math.sin(a),math.cos(a);m.two((c*.6,-.6,s*.6),(c*3.4,-.6,s*3.4),(c*1.6,1.0,s*1.6),(c*.62,4.6,s*.62),'barkl')
        for p in([(0,11,0),(2.6,14.4,.6),(4.4,16,1)],[(0,12,0),(-2.4,14.6,-1),(-4,15.6,-1.6)],[(.1,13,0),(-.4,15.6,2.6),(-1,17,4.4)]):m.tube(p,[.34,.22,.1],'barkl',5)
        for i in range(5):a=i*1.9;x,z=math.sin(a)*3.4,math.cos(a)*3.4;m.tube([(x,16,z),(x*1.1,11,z*1.1),(x*1.05,7+i%3,z)],.05,'jungle',3)
    crown(m,[(0,19.4,0,4.4,70),(4.4,17.4,1.2,3.4,52),(-4,17,-1.6,3.5,52),(-1,18,4.4,3.3,48),(1.6,17.8,-4,3.1,44)]);m.solid.append(('c',0,0,1.3,16))
@model('jtree',far=1000)
def jtree(m):
    q=(8,6,4)[m.L];m.tube([(0,-.5,0),(.3,3,0),(-.1,6.5,.3)],[.42,.3,.18],'barkl',q);m.tube([(.2,4,0),(1.8,6.2,-.6)],[.2,.1],'barkl',q) if m.L<2 else None;crown(m,[(-.2,8,.3,2.7,54),(2.0,7.0,-.7,1.9,36),(-1.6,6.8,1.5,1.7,30)]);m.solid.append(('c',0,0,.55,8))
@model('banana',far=500,two=1)
def banana(m):
    m.tube([(0,-.3,0),(.1,1.4,0),(0,2.6,0)],[.2,.17,.1],'junglel',(7,5,4)[m.L]);k=(9,7,5)[m.L]
    for i in range(k):
        a=i*2.39996;L=2.6-.3*(i%3);N=(6,4,2)[m.L];c,s=math.sin(a),math.cos(a);P=[(c*L*t,2.4+1.5*math.sin(t*pi*.62)-1.5*t*t,s*L*t) for t in[j/N for j in range(N+1)]];w=lambda t:.44*math.sin(min(1,t*.96+.06)*pi)**.6
        for j in range(N):
            t0,t1=j/N,(j+1)/N;p,q=P[j],P[j+1]
            for e in(1,-1):
                sx,sz=s*e,-c*e;A=[p,q,(q[0]+sx*w(t1),q[1]-.14,q[2]+sz*w(t1)),(p[0]+sx*w(t0),p[1]-.14,p[2]+sz*w(t0))];n=norm((sx*.5,1,sz*.5));m.quad(*(A if e>0 else A[::-1]),'junglel',(n,)*4,.72+.28*t1)
    m.solid.append(('c',0,0,.3,3))
@model('fern',far=300,two=1)
def fern(m):
    k=(11,8,6)[m.L]
    for i in range(k):frond(m,0,.05,0,i*2.39996,1.7-.3*(i%3)*.5,.42,.9+.25*(i%2),1.1,'jungle' if i%3 else 'junglel',4)
@model('bamboo',far=600)
def bamboo(m):
    R=m.r
    for i in range((9,6,5)[m.L]):
        a=i*2.4;d=.25+i*.09;x,z=math.sin(a)*d,math.cos(a)*d;h=6+R.random()*4;lx,lz=x*(1.8+R.random()),z*(1.8+R.random());m.tube([(x,-.3,z),(x+(lx-x)*.3,h*.55,z+(lz-z)*.3),(lx,h,lz)],[.09,.08,.03],'junglel',(5,4,3)[m.L])
        if m.L==0:
            for t in(.6,.8,1.0):leaves(m,x+(lx-x)*t*t,h*t,z+(lz-z)*t*t,.55,8,'leafl',.62,.7,core=False)
        elif m.L==1:
            for t in(.65,.95):leaves(m,x+(lx-x)*t*t,h*t,z+(lz-z)*t*t,.62,18,'leafl',.62,.7,core=False)
        else:m.ball(lx,h*.85,lz,.9,'leafl',5,3)
    m.solid.append(('c',0,0,1.1,7))
@model('stilts',far=900)
def stilts(m):
    """a hut on stilts with a roof of palm leaves"""
    W,D=6.4,5.6;Y=2.4
    for x in(-2.9,0,2.9):
        for z in(-2.5,2.5):m.cyl(x,-2,z,.13,Y+2.1,'barkl',(7,5,4)[m.L],cap=False)
    m.box(0,Y,.6,W+.4,.2,D+1.8,'plank',bottom=True)
    with m.at(0,Y+.2,0):body(m,W-.6,D-.6,2.4,f=[dict(k='door',x=-1.2,y=0,w=1.1,h=2.0,step=0),dict(x=1.3,y=.8,w=1.2,h=1.0)],l=row(2,D,.8,.9,1),r=row(2,D,.8,.9,1),b=row(2,W,.8,.9,1),mt='woodl')
    q=(4,4,4)[m.L];m.lathe([(4.9,Y+2.2),(4.8,Y+2.5),(2.4,Y+4.3),(.5,Y+5.6),(0,Y+5.7)],(16,10,6)[m.L],'thatch',squash=.86);m.lathe([(.2,Y+5.0),(4.9,Y+2.2)],(16,10,6)[m.L],'woodd',squash=.86) if m.L<2 else None
    rail(m,(-W/2,D/2+1.4),(W/2-1.6,D/2+1.4),.9,'barkl',.3,y=Y+.2);n=8
    with m.at(2.5,0,D/2+1.5):
        if m.L<2:[m.box(0,i*Y/n+.1,(n-i)*.24,1.1,.07,.3,'plank',bottom=True) for i in range(n)]
    m.solid.append((0,.4,3.2,3.4,6));m.glows.append((-1.2,3.6,3.4,2,'#ffc27a',6))
@model('totem',far=600)
def totem(m):
    y=0
    for i,c in enumerate(('woodt','accwood','woodl','woodt','accwood')):
        s=.72-.05*i;m.box(0,y,0,s*1.5,1.15,s*1.5,c,bev=.08);m.box(0,y+.62,s*.8,s*1.0,.18,.3,'woodd',bottom=True)
        if m.L==0:
            for e in(-1,1):m.box(e*s*.34,y+.72,s*.76,.22,.2,.12,'white',bottom=True);m.box(e*s*.34,y+.76,s*.83,.09,.1,.03,'black',bottom=True)
        if i in(1,3):
            for e in(-1,1):m.slab([(e*s*.7,y+.5),(e*2.0,y+.9),(e*1.8,y+.3),(e*s*.7,y+.1)][::1],-.09,.09,c)
        y+=1.15
    m.solid.append(('c',0,0,.75,6))
@model('tent',far=400)
def tent(m):
    """a tent of explorers"""
    for e in(1,-1):p=[(e*1.7,0,2),(e*1.7,0,-2),(0,2.1,-2),(0,2.1,2)];m.two(*p,'canvas')
    m.poly([(-1.7,0,-2),(0,2.1,-2),(1.7,0,-2)],'canvas');m.quad((-1.6,.02,2),(1.6,.02,2),(1.6,.02,-2),(-1.6,.02,-2),'wood');m.box(0,0,2,.06,2.1,.06,'woodl');m.ball(0,1.6,1.4,.14,'lamp',5,3);m.box(.8,0,2.8,.9,.6,.6,'wood',bev=.03);m.solid.append((0,0,1.6,2,2));m.glows.append((0,1.2,1.5,1.6,'#ffc27a',5))
@model('campfire',far=300)
def campfire(m):
    for i in range((9,7,5)[m.L]):a=i/(9,7,5)[m.L]*TAU;m.ball(math.sin(a)*.75,.08,math.cos(a)*.75,.2,'rock',5,3)
    for i in range(5):a=i/5*TAU;m.tube([(math.sin(a)*.6,.05,math.cos(a)*.6),(0,.6,0)],.07,'barkd',4)
    m.lathe([(.34,.1),(.26,.5),(0,1.25)],6,'hot',ao=1);m.lathe([(.2,.3),(.16,.55),(0,1.0)],5,'warm',ao=1);m.glows.append((0,.6,0,1.5,'#ff9a40',7))
@model('fallw',far=3000)
def fallw(m):
    """a waterfall, twenty-six metres high and ten wide. Water comes over the edge towards +z"""
    k=(8,6,3)[m.L];P=[(0,26.6,-2),(0,26.4,0),(0,25,1.2),(0,19,2.0),(0,10,2.5),(0,0,2.9)]
    for a,b in zip(P,P[1:]):
        for i in range(k):
            x0,x1=-5+10*i/k,-5+10*(i+1)/k;w=lambda x,p:(x,p[1],p[2]+.35*math.sin(x*1.7+p[1]*.2));m.quad(w(x0,b),w(x1,b),w(x1,a),w(x0,a),'water')
    for i in range((11,8,5)[m.L]):x=-5.4+10.8*i/((11,8,5)[m.L]-1);m.ball(x,.2,3.6+.4*math.sin(i*2),1.0,'snow',6,4)
@model('lodge',far=1300)
def lodge(m):
    """a lodge in a tree: a deck round the trunk, a big hut and a small one, lights on strings"""
    Y=2.6;k=(18,12,8)[m.L];m.cyl(0,Y-.3,0,7.4,.3,'plank',k);m.lathe([(0,Y-.3),(7.4,Y-.3)][::-1],k,'woodd') if m.L==0 else None
    for i in range(9):a=i/9*TAU+.2;m.cyl(math.sin(a)*6.6,-2.4,math.cos(a)*6.6,.17,Y+2.1,'barkl',(7,5,4)[m.L],cap=False)
    # the tree in the middle
    m.tube([(0,-.6,-2.2),(.1,2.6,-2.3),(-.1,8,-2.5),(.2,13.5,-2.2)],[1.7,1.25,1.0,.8],'bark',(10,7,5)[m.L])
    for i in range(6):a=i/6*TAU+.3;m.tube([(math.sin(a)*2.9,-.5,-2.2+math.cos(a)*2.9),(math.sin(a)*1.5,.5,-2.2+math.cos(a)*1.5),(math.sin(a)*.9,2.0,-2.3+math.cos(a)*.9)],[.25,.42,.3],'bark',(6,4,3)[m.L])
    for x,y,z,r,n in((0,14.6,-2.2,4.3,64),(3.6,13.2,-3.4,3.0,40),(-3.7,13.4,-1.4,3.2,42),(.6,12.8,1.2,2.6,34)):leaves(m,x,y,z,r,n,'leafd' if x<0 else 'leaf',1.25,.62)
    def hut(x,z,yaw,y,W,D,R):
        with m.at(x,y,z,yaw):
            body(m,W,D,2.5,f=[dict(k='shop',room=1,x=W*.16,y=.15,w=W*.46,h=2.1,frame='woodd',deep=.08),dict(k='door',x=-W*.3,y=0,w=1.15,h=2.1,step=0)],l=row(2,D,.8,1,1.1),r=row(2,D,.8,1,1.1),b=row(2,W,.8,1,1.1),mt='woodl');m.lathe([(R,2.15),(R*.97,2.5),(R*.52,4.2),(R*.12,5.6),(0,5.75)],(18,11,7)[m.L],'thatch',squash=.88)
            if m.L<2:m.lathe([(.2,4.9),(R,2.16)],(18,11,7)[m.L],'woodd',squash=.88)
    hut(-3.1,1.0,.30,Y,5.6,4.8,4.7);hut(3.9,.4,-.42,Y+.75,4.4,4.2,3.9);m.cyl(3.9,Y,.4,3.2,.75,'plank',(14,9,6)[m.L])
    # the railing with lanterns, open at the stairs
    if m.L<2:
        n=22
        for i in range(n):
            a,b=i/n*TAU,(i+1)/n*TAU
            if min(abs((a+b)/2),TAU-(a+b)/2)<.26:continue
            rail(m,(math.sin(a)*7.2,math.cos(a)*7.2),(math.sin(b)*7.2,math.cos(b)*7.2),1.0,'barkl',.34,y=Y)
        for i in range(0,n,2):a=i/n*TAU+.15;m.box(math.sin(a)*7.2,Y+1.05,math.cos(a)*7.2,.2,.3,.2,'warm',bottom=True)
        for e in(-1,1):
            p=[(e*7.0*t,Y+4.6-3.2*t-math.sin(t*pi)*.9,-2.2+(7.2*.35+2.2)*t) for t in[j/8 for j in range(9)]]
            for q in p[1:]:m.box(*q,.13,.17,.13,'warm',bottom=True)
    stairs(m,0,-.05,7.2+Y/.19*.3,2.6,14,.19,.3,'plank')
    if m.L<2:
        for x,z in((-6.6,6.6),(5.9,7.4),(8.6,1.5),(-8.8,-1)):
            for i in range(7):frond(m,x,.05,z,i*2.39996,1.9,.45,1.0,1.1,'jungle' if i%3 else 'junglel',4)
    m.solid.append(('c',0,0,7.0,7));m.solid.append((0,9.2,1.4,2.1,2.4));m.glows.append((-2.2,4,5.6,3,'#ffc27a',9));m.glows.append((3.4,4,4.6,2.6,'#ffc27a',7));m.glows.append((0,1,8.6,2,'#ffd9a0',6))
