"""WHITE VILLAGE COAST: white houses with blue doors, a church with a blue dome, windmills, things on the beach"""
from reg import *
SH=dict(shut=1,w=.95,h=1.35)
def pergola(m,x,y,z,w,d,h=2.4,vine='bloom'):
    for a in(-1,1):
        for b in(-1,1):m.box(x+a*(w/2-.1),y,z+b*(d/2-.1),.14,h,.14,'woodl',skip='b')
    for b in(-1,1):m.box(x,y+h,z+b*(d/2-.1),w+.4,.14,.12,'woodl',bottom=True)
    if m.L<2:
        n=int(w/.45) if m.L==0 else 4
        for i in range(n):m.box(x-w/2+.2+(w-.4)*i/(n-1),y+h+.14,z,.08,.10,d+.5,'woodl',bottom=True)
    if vine:
        for i in range((9,5,2)[m.L]):leaves(m,x-w/2+w*m.r.random(),y+h+.30,z-d*.4+d*.8*m.r.random(),.62+m.r.random()*.25,16,vine if i%3 else 'leaf',.34,.55)
def climber(m,x,y,z,h,mt='bloom'):
    """flowers that climb up a corner"""
    for i in range((7,4,2)[m.L]):t=i/((7,4,2)[m.L]-1);leaves(m,x+math.sin(i*2.1)*.35,y+.5+h*t,z+math.cos(i*1.7)*.12,.72-.2*t,18,mt if i else 'leaf',.36,.9)
@model('casa1',far=900)
def casa1(m):
    foot(m,9.4,8);body(m,9.4,8,3.4,f=[dict(k='door',x=-2.9,y=0,w=1.15,h=2.25,arch=1,step=1),dict(x=-.6,y=1.0,**SH),dict(x=2.7,y=.0,w=2.2,h=2.35,k='door',leaves=2,light=1)],r=row(2,8,1,.9,1.3,shut=1),l=row(3,8,1,.9,1.3),b=row(2,9.4,1.1,.9,1.2))
    with m.at(-1.9,3.4,-.6):
        body(m,5.6,6.8,3.1,f=[dict(k='door',x=1.3,y=0,w=1.0,h=2.1,light=1,step=0),dict(x=-1.2,y=.9,**SH)],l=row(2,6.8,.9,.9,1.3,shut=1),r=row(2,6.8,.9,.9,1.3),b=row(2,5.6,.9,.9,1.2));flat(m,5.6,6.8,3.1,h=.5)
    flat(m,9.4,8,3.4,h=.45,floor='cream');pergola(m,2.75,3.4,-.4,3.4,5.6);climber(m,-4.7,0,4.05,3.4)
    m.box(-3.6,3.4,3.0,.7,.45,.5,'tile',skip='b');leaves(m,-3.6,4.1,3.0,.42,18,'bloom',.3)
    m.box(-2.9,6.5,-3.2,.6,1.1,.6,'wall','white');m.solid.append((0,0,4.8,4.1,7))
@model('casa2',far=900)
def casa2(m):
    foot(m,10,9);W=10
    body(m,W,6.4,3.7,f=[dict(k='door',x=-3.1,y=0,w=1.2,h=2.3,step=0),dict(x=0,y=.9,w=1.1,h=1.4),dict(x=3.1,y=.9,w=1.1,h=1.4)],r=row(2,6.4,1,.9,1.3,shut=1),l=row(2,6.4,1,.9,1.3,shut=1),b=row(3,W,1.2,.8,1.1)) if 0 else None
    with m.at(0,0,-1.3):body(m,W,6.4,3.7,f=[dict(k='door',x=-3.1,y=0,w=1.2,h=2.3,step=0),dict(x=0,y=.9,w=1.1,h=1.4),dict(x=3.1,y=.9,w=1.1,h=1.4)],r=row(2,6.4,1,.9,1.3,shut=1),l=row(2,6.4,1,.9,1.3,shut=1),b=row(3,W,1.2,.8,1.1))
    # an arcade in front
    with m.at(0,0,4.5):wall(m,W,3.7,[dict(x=x,y=0,w=2.3,h=2.85,arch=1,k='none',deep=.5) for x in(-3.1,0,3.1)],'wall')
    if m.L<2:
        with m.at(0,0,4.0,pi):wall(m,W,3.7,[dict(x=x,y=0,w=2.3,h=2.85,arch=1,k='none',deep=0) for x in(-3.1,0,3.1)],'wall')
        for e in(1,-1):
            with m.at(e*W/2,0,3.2,e*pi/2):wall(m,2.6,3.7,[dict(x=0,y=0,w=1.5,h=2.6,arch=1,k='none',deep=.4)],'wall')
        m.quad((-W/2,.02,4.5),(W/2,.02,4.5),(W/2,.02,1.9),(-W/2,.02,1.9),'stone')
    else:m.box(0,0,3.2,W,3.7,2.6,'wall',skip='tbf')
    with m.at(0,0,0):flat(m,W,9,3.7,h=.4)
    m.cyl(-1.6,3.7,-1.0,2.85,.75,'white',(20,12,8)[m.L]);dome(m,-1.6,4.45,-1.0,2.7,cross_=True)
    with m.at(3.1,3.7,-1.6):body(m,3.0,4.2,2.6,f=[dict(k='door',x=0,y=0,w=.95,h=2.0,step=0)],r=row(1,4.2,.8,.9,1.2,shut=1));m.lathe([(1.5,0),(1.42,.45),(1.06,1.0),(.6,1.3),(0,1.42)],(16,8,6)[m.L],'white',0,2.6,0,squash=1.4) if 0 else flat(m,3.0,4.2,2.6,h=.35)
    climber(m,4.6,0,4.75,2.8,'bloom')
    for x in(-4.4,1.55):m.lathe([(.0,0),(.28,0),(.36,.35),(.26,.62),(.31,.72)],8,'tile',x,0,5.0);leaves(m,x,.95,5.0,.42,16,'leaf',.32)
    m.solid.append((0,0,5.1,4.6,5))
@model('casa3',far=900)
def casa3(m):
    """a tall town house: a shop below, balconies above, tiles on top"""
    W,D=7.6,8.4;foot(m,W,D)
    body(m,W,D,3.6,f=[dict(k='shop',x=.95,y=.45,w=4.7,h=2.45),dict(k='door',x=-2.75,y=0,w=1.15,h=2.4)],b=row(2,W,1.1,1,1.3),l=row(2,D,1.3,.9,1.2),r=row(2,D,1.3,.9,1.2),mt='wall')
    m.box(0,3.6,0,W+.24,.16,D+.24,'white',bottom=True)
    up=lambda:row(3,W,.35,1.05,2.1,'win',shut=1,ny=3,sill=0)
    with m.at(0,3.76,0):body(m,W,D,3.1,f=up(),b=row(3,W,.9,.95,1.35),l=row(3,D,.9,.95,1.35,shut=1),r=row(3,D,.9,.95,1.35,shut=1))
    with m.at(0,6.86,0):body(m,W,D,2.9,f=row(3,W,.8,1.0,1.45,shut=1,box='bloom'),b=row(3,W,.8,.95,1.35),l=row(3,D,.8,.95,1.35,shut=1),r=row(3,D,.8,.95,1.35,shut=1))
    balcony(m,0,4.0,D/2,W-1.0,1.15,plants='bloom');gable(m,W,D,9.76,2.0);awning(m,.95,3.45,D/2,5.1)
    m.box(2.2,10.6,-2.0,.7,1.9,.7,'wall','tile');m.solid.append((0,0,3.9,4.3,11))
@model('casa4',far=900)
def casa4(m):
    """a wide house with a tiled roof, arches, and a stair outside"""
    W,D=11.4,7.6;foot(m,W+1.6,D);body(m,W,D,3.3,f=[dict(k='garage',x=-3.4,y=0,w=2.9,h=2.4),dict(x=.2,y=1,w=1.0,h=1.4,arch=1),dict(x=3.0,y=1,w=1.0,h=1.4,arch=1)],b=row(4,W,1,.9,1.2),l=row(2,D,1,.9,1.2),r=row(2,D,1,.9,1.2))
    with m.at(0,3.3,0):body(m,W,D,3.0,f=[dict(x=-3.9,y=.85,**SH),dict(x=-1.3,y=.85,**SH),dict(k='door',x=4.55,y=0,w=1.05,h=2.15,step=0),dict(x=1.5,y=.85,**SH)],b=row(4,W,.9,.9,1.3,shut=1),l=row(2,D,.9,.9,1.3,shut=1),r=row(2,D,.9,.9,1.3,shut=1))
    hip(m,W,D,6.3,2.1);m.box(-3.2,7.4,-1.5,.75,1.7,.75,'wall','tile')
    # the stair climbs along the front to a landing at the upper door
    m.box(4.6,0,D/2+.65,2.2,3.3,1.3,'wall','stone',skip='b')
    with m.at(3.5,0,D/2+.65,-pi/2):stairs(m,0,0,0,1.3,1) if 0 else None
    n=(18,9,1)[m.L];run=4.9
    for i in range(n):h=3.3*(i+1)/(n+1);x=3.5-run+run*(i+.5)/n;m.box(x,0,D/2+.65,run/n+.001,h if m.L<2 else 1.8,1.3,'wall','stone',skip='bl' if i else 'b') if m.L<2 else None
    if m.L==2:m.slab([(-1.4,0),(3.5,0),(3.5,3.3)],D/2,D/2+1.3,'wall')
    else:
        m.tube([(-1.35,1.05,D/2+1.25),(3.5,4.3,D/2+1.25),(5.65,4.3,D/2+1.25),(5.65,4.3,D/2+.05)],.035,'iron',4)
        for i in range(8):x=-1.35+i*.692;m.box(x,max(0,(x+1.4)/4.9*3.3),D/2+1.25,.035,.98,.035,'iron',skip='tb')
        for x in(4.2,4.9,5.6):m.box(x,3.3,D/2+1.25,.035,1.0,.035,'iron',skip='tb')
    climber(m,-5.6,0,D/2+.1,5.4);m.solid.append((0,.3,5.8,4.5,8))
@model('casa5',far=700)
def casa5(m):
    """small, with a round roof like a loaf of bread"""
    W,D=6.2,9.0;foot(m,W,D);body(m,W,D,2.9,f=[dict(k='door',x=-1.5,y=0,w=1.05,h=2.15),dict(x=1.2,y=.95,**SH)],b=row(1,W,1,.9,1.2),l=row(3,D,1,.85,1.2,shut=1),r=row(3,D,1,.85,1.2,shut=1))
    n=(16,8,5)[m.L];R=[(math.cos(i/n*pi)*W/2,2.9+math.sin(i/n*pi)*W/2*.72) for i in range(n+1)];m.slab(R,-D/2,D/2,'wall') if m.L==2 else None
    if m.L<2:
        for z,e in((D/2,1),(-D/2,-1)):
            for i in range(n):m.poly([(0,2.9,z),(R[i][0],R[i][1],z),(R[i+1][0],R[i+1][1],z)][::e],'wall')
        for i in range(n):
            a,b=R[i],R[i+1];na,nb=[(math.cos(j/n*pi),math.sin(j/n*pi)*1.2,0) for j in(i,i+1)];m.quad((a[0],a[1],D/2+.12),(a[0],a[1],-D/2-.12),(b[0],b[1],-D/2-.12),(b[0],b[1],D/2+.12),'white',(na,na,nb,nb))
        with m.at(0,3.55,D/2):window(m,.7,.7,.0,dict(arch=1,sill=0))
    m.box(1.7,3.9,-2,.6,1.5,.6,'wall','white');climber(m,3.0,0,D/2+.1,2.2,'bloom');m.solid.append((0,0,3.2,4.6,5))
@model('church',far=1600)
def church(m):
    W,D=8.6,15;foot(m,W+1,D+1);m.box(0,0,0,W+1.2,.35,D+1.2,'stone',skip='b')
    with m.at(0,.35,0):
        body(m,W,D,6.4,f=[dict(k='door',x=0,y=0,w=1.9,h=3.3,arch=1,leaves=2,step=0),dict(x=-2.9,y=1.7,w=.8,h=1.9,arch=1,sill=0),dict(x=2.9,y=1.7,w=.8,h=1.9,arch=1,sill=0)],l=row(4,D,2.3,.8,2.1,arch=1,sill=0),r=row(4,D,2.3,.8,2.1,arch=1,sill=0),mt='white')
        # the front goes on above the roof and carries the bells
        Z=D/2;out=[(-W/2-.15,6.4),(W/2+.15,6.4),(W/2+.15,7.0),(3.0,7.5),(2.7,8.3),(2.7,10.9),(1.5,11.9),(0,12.4),(-1.5,11.9),(-2.7,10.9),(-2.7,8.3),(-3.0,7.5),(-W/2-.15,7.0)]
        if m.L==2:m.slab(out,Z-.5,Z+.1,'white')
        else:
            m.slab(out[:3]+[(3.0,7.5),(2.7,8.3),(-2.7,8.3),(-3.0,7.5)]+out[-1:],Z-.55,Z+.1,'white')
            for x0,x1 in((-2.7,-2.15),(-.3,.3),(2.15,2.7)):m.box((x0+x1)/2,8.3,Z-.22,x1-x0,2.3,.65,'white',skip='tb')
            with m.at(0,8.3,Z+.1):
                for sg in(1,-1):
                    with m.at(0,0,0 if sg>0 else -.65,0 if sg>0 else pi):
                        for x in(-1.225,1.225):
                            r=.925;n=8
                            for i in range(n):
                                a,b=[(x+math.cos(j/n*pi)*r,1.35+math.sin(j/n*pi)*r) for j in(i,i+1)];m.quad((a[0],2.6,0),(b[0],2.6,0),(b[0],b[1],0),(a[0],a[1],0),'white') if 0 else m.quad((b[0],b[1],0),(a[0],a[1],0),(a[0],2.6,0),(b[0],2.6,0),'white')
                                m.quad((a[0],a[1],0),(b[0],b[1],0),(b[0],b[1],-.65),(a[0],a[1],-.65),'white') if sg>0 else None
            m.slab([(-2.7,10.88),(2.7,10.88),(1.5,11.9),(0,12.4),(-1.5,11.9)],Z-.55,Z+.1,'white')
            for x in(-1.225,1.225):m.lathe([(.46,0),(.40,.12),(.30,.45),(.22,.66),(0,.74)],12,'gold',x,9.0,Z-.22);m.box(x,9.72,Z-.22,1.7,.09,.09,'woodd')
        m.box(0,12.4,Z-.22,.12,1.2,.12,'dome');m.box(0,13.05,Z-.22,.62,.12,.12,'dome')
        n=(14,8,5)[m.L];R=[(math.cos(i/n*pi)*W/2,6.4+math.sin(i/n*pi)*1.7) for i in range(n+1)]
        for i in range(n):a,b=R[i],R[i+1];na,nb=[(math.cos(j/n*pi)*.6,math.sin(j/n*pi)+.2,0) for j in(i,i+1)];m.quad((a[0],a[1],Z-.5),(a[0],a[1],-Z),(b[0],b[1],-Z),(b[0],b[1],Z-.5),'white',(na,na,nb,nb))
        m.slab(R,-Z,-Z+.02,'white') if m.L<2 else None
        q=(24,14,8)[m.L];m.cyl(0,6.9,-2.6,3.75,2.3,'white',q);m.lathe([(3.95,0),(3.95,.22),(3.7,.3)],q,'white',0,9.1,-2.6);dome(m,0,9.35,-2.6,3.65,cross_=True,sq=.98)
        if m.L==0:
            for i in range(8):
                a=i/8*TAU
                with m.at(math.sin(a)*3.74,7.4,-2.6+math.cos(a)*3.74,a):window(m,.6,1.35,.02,dict(arch=1,sill=0))
        m.lathe([(2.6,0),(2.6,4.2),(2.2,5.0),(1.3,5.6),(0,5.8)],(14,8,6)[m.L],'white',0,0,-Z,arc=(pi/2,pi*1.5))
    m.solid.append((0,-.6,4.6,8.4,13))
@model('mill',far=1600)
def mill(m):
    q=(24,14,9)[m.L];m.lathe([(4.6,-3),(4.6,.5),(4.4,.62)],q,'stone');m.poly([(math.sin(i/q*TAU)*4.4,.62,math.cos(i/q*TAU)*4.4) for i in range(q)],'stone')
    m.lathe([(3.35,.6),(3.05,4),(2.85,7.6)],q,'white');m.lathe([(3.05,7.5),(3.1,7.75),(2.85,7.9)],q,'white');m.lathe([(3.5,7.6),(3.35,7.9),(1.7,9.8),(.25,11.0),(0,11.05)],q,'thatch')
    if m.L<2:
        with m.at(0,.62,3.30):door(m,1.2,2.2,.05,dict(arch=1))
        for a,y in((.9,4.6),(-1.0,3.2),(2.4,4.8),(3.6,3.4),(0,5.2)):
            with m.at(math.sin(a)*2.98,y,math.cos(a)*2.98,a):window(m,.65,.9,.03,dict(sill=0))
    m.tube([(0,8.5,-1),(0,8.7,4.05)],.18,'woodd',6);m.meta['spin']=dict(m='sail',p=[0,8.7,4.05],v=.55);m.solid.append(('c',0,0,4.4,11))
@model('sail',far=1200)
def sail(m):
    """the wheel of a windmill"""
    m.lathe([(0,-.25),(.28,-.25),(.28,.25),(0,.42)],8,'woodd') if 0 else m.box(0,-.25,0,.5,.5,.6,'woodd',bottom=True);n=10
    for i in range(n):
        a=i/n*TAU;c,s=math.cos(a),math.sin(a);w=.05 if m.L==0 else .08;m.quad((s*w,-c*w,.05),(c*5.2+s*w,s*5.2-c*w,.05),(c*5.2-s*w,s*5.2+c*w,.05),(-s*w,c*w,.05),'woodl');m.quad((s*w,-c*w,.04),(-s*w,c*w,.04),(c*5.2-s*w,s*5.2+c*w,.04),(c*5.2+s*w,s*5.2-c*w,.04),'woodl')
        b=a+.40;P=[(c*1.2,s*1.2,.03),(c*5.1,s*5.1,.03),(math.cos(b)*4.2,math.sin(b)*4.2,.22)];m.tri(*P,'canvasw');m.tri(*P[::-1],'canvasw')
    if m.L<2:
        for i in range(n):a,b=i/n*TAU,(i+1)/n*TAU;m.tube([(math.cos(a)*5.15,math.sin(a)*5.15,.05),(math.cos(b)*5.15,math.sin(b)*5.15,.05)],.025,'woodl',3)
@model('light',far=2600)
def light(m):
    """the lighthouse on the cape"""
    q=(26,16,9)[m.L];m.lathe([(6.2,-4),(6,1.0),(5.8,1.15)],q,'greystone');m.poly([(math.sin(i/q*TAU)*5.8,1.15,math.cos(i/q*TAU)*5.8) for i in range(q)],'stone');Y=1.15;R=lambda y:3.0-1.15*(y/20)**.8
    for i in range(5):a,b=i*4,(i+1)*4;m.lathe([(R(a),a),(R((a+b)/2),(a+b)/2),(R(b),b)],q,'white' if i%2==0 else 'red',0,Y,0)
    m.lathe([(1.85,20),(2.9,20.5),(2.9,20.85)],q,'white',0,Y,0);m.poly([(math.sin(i/q*TAU)*2.9,Y+20.85,math.cos(i/q*TAU)*2.9) for i in range(q)],'grey')
    if m.L<2:
        for h in(.55,1.05):m.tube([(math.sin(i/14*TAU)*2.8,Y+20.85+h,math.cos(i/14*TAU)*2.8) for i in range(14)],.04,'red',4,True)
        for i in range(14):m.box(math.sin(i/14*TAU)*2.8,Y+20.85,math.cos(i/14*TAU)*2.8,.06,1.05,.06,'red',skip='tb')
        for y,a in((1,0),(6,2.2),(11,4.1),(16,.4)):
            with m.at(math.sin(a)*R(y),Y+y,math.cos(a)*R(y),a):(door if y==1 else window)(m,1.1 if y==1 else .7,2.2 if y==1 else 1.1,.05,dict(arch=1,sill=0))
    m.lathe([(1.45,20.85),(1.45,21.6)],q,'white',0,Y,0);m.lathe([(1.4,21.6),(1.4,23.7)],(12,8,6)[m.L],'lamp',0,Y,0)
    if m.L<2:
        for i in range(8):m.box(math.sin(i/8*TAU)*1.42,Y+21.6,math.cos(i/8*TAU)*1.42,.08,2.1,.08,'dark',skip='tb')
    m.lathe([(1.95,23.6),(1.8,23.95),(.9,24.9),(.2,25.3),(.12,26.4),(0,26.4)],q,'red',0,Y,0);m.solid.append(('c',0,0,5.9,20))
# ------------------------------------------------------------------ green
@model('cypress',far=700,soft=0)
def cypress(m):
    H=8.5;m.cyl(0,-.4,0,.16,1.2,'barkd',5,cap=False)
    if m.L==2:m.lathe([(.35,.5),(.85,2.2),(.75,4.6),(.38,7.2),(0,H)],6,'cypress',ao=.85);return
    n=(150,46)[m.L];prof=lambda t:.95*math.sin(min(1,t*1.9+.22)*pi/2)*(1-t**2.2)+.03
    m.lathe([(prof(i/7)*.72,.5+(H-.7)*i/7) for i in range(8)],(8,6)[m.L],'cypress',ao=.55)
    for i in range(n):
        t=(i+.5)/n;a=i*2.39996;r=prof(t);y=.5+(H-.4)*t;d=(math.sin(a),.35,math.cos(a));h=(.75,1.2)[m.L]*(1-t*.45);o=(d[0]*r*.75,y-.2,d[2]*r*.75);w=(.17,.30)[m.L];s=(math.cos(a)*w,0,-math.sin(a)*w);tip=(d[0]*(r*1.12),y+h,d[2]*(r*1.12));n0=norm((d[0],.4,d[2]));k=.72+.28*t+m.r.random()*.1
        m.tri((o[0]-s[0],o[1],o[2]-s[2]),(o[0]+s[0],o[1],o[2]+s[2]),tip,'cypress',(n0,)*3,(k*.75,k*.75,min(1,k*1.1)))
    m.solid.append(('c',0,0,.45,8))
@model('olive',far=600)
def olive(m):
    s=(7,5,4)[m.L];m.tube([(0,-.3,0),(.1,.6,.05),(.0,1.2,-.1),(.35,1.9,0)],[.34,.26,.22,.15],'barkl',s);m.tube([(.0,1.1,-.1),(-.5,1.8,.2)],[.2,.12],'barkl',s)
    for x,y,z,r in((.45,2.65,.1,1.15),(-.75,2.45,.35,.95),(-.05,3.05,-.55,.95)):leaves(m,x,y,z,r,46,'olive',.36,.78)
    m.solid.append(('c',0,0,.4,3))
@model('palm',far=800,two=1)
def palm(m):
    H=8.2;n=(9,4,2)[m.L];P=[(math.sin(i/n*1.3)*.9,-.3+(H+.3)*i/n,0) for i in range(n+1)];m.tube(P,[.30-.12*(i/n)**.6 for i in range(n+1)],'barkl',(8,6,4)[m.L]);X,Y,_=P[-1]
    if m.L==0:
        for i in range(7):a=i/7*TAU;m.ball(X+math.sin(a)*.2,Y-.12,math.cos(a)*.2,.17,'woodd',5,4)
    k=(15,11,8)[m.L]
    for i in range(k):a=i*2.39996;u=i/k;frond(m,X,Y,0,a,3.7-.5*u,.92,.45+1.25*u,2.6-2.0*u,'palm')
    if m.L==0:
        for i in range(6):frond(m,X,Y-.1,0,i*1.05+.3,2.4,.5,-.1,2.9,'palmd',4)
    m.solid.append(('c',0,0,.42,8))
@model('palm2',far=800,two=1)
def palm2(m):
    """two that grew together, one shorter"""
    for x,z,H,l,w in((-.35,0,7.4,-1.5,0),(.45,.3,5.2,1.7,2)):
        n=(8,4,2)[m.L];P=[(x+l*(i/n)**1.7,-.3+(H+.3)*i/n,z) for i in range(n+1)];m.tube(P,[.27-.11*(i/n)**.6 for i in range(n+1)],'barkl',(7,5,4)[m.L]);X,Y,Z=P[-1];k=(13,9,7)[m.L]
        for i in range(k):a=i*2.39996+w;u=i/k;frond(m,X,Y,Z,a,3.3-.5*u,.84,.4+1.2*u,2.4-1.9*u,'palm')
    m.solid.append(('c',0,0,.7,7))
@model('bougain',far=260)
def bougain(m):
    for x,y,z,r in((0,.7,0,.85),(.7,.55,.2,.62),(-.65,.5,-.15,.6)):leaves(m,x,y,z,r,34,'bloomt',.34,.85,mt2='leaf')
@model('bush',far=260)
def bush(m):
    for x,y,z,r in((0,.55,0,.75),(.65,.42,.2,.5),(-.55,.40,-.2,.5)):leaves(m,x,y,z,r,30,'leaft',.34,.8)
# ------------------------------------------------------------------ on the beach and in the village
@model('umbrella',far=320,soft=.25)
def umbrella(m):
    m.cyl(0,0,0,.035,2.35,'white',5,cap=False);n=8
    for i in range(n):
        a,b=i/n*TAU,(i+1)/n*TAU;c='canvas' if i%2 else 'canvasw';A,B=(math.sin(a)*1.5,1.95,math.cos(a)*1.5),(math.sin(b)*1.5,1.95,math.cos(b)*1.5);m.tri(A,B,(0,2.45,0),c);m.tri(B,A,(0,2.41,0),c)
        if m.L==0:m.two((A[0],1.80,A[2]),(B[0],1.80,B[2]),B,A,c)
    m.solid.append(('c',0,0,.3,2))
@model('lounger',far=200,soft=.3)
def lounger(m):
    m.box(0,.30,.1,.62,.09,1.3,'canvasw',bottom=True)
    with m.at(0,.34,-.55,0,1,.75):m.box(0,0,-.35,.62,.08,.75,'canvasw',bottom=True)
    if m.L==0:
        for x in(-.25,.25):
            for z in(-.4,.6):m.box(x,0,z,.05,.3,.05,'woodl',skip='tb')
        m.box(0,.395,.35,.56,.03,.5,'canvas',skip='b')
    m.solid.append(('c',0,0,.6,.5))
@model('cafe',far=220,soft=.3)
def cafe(m):
    """a table with three chairs"""
    m.cyl(0,0,0,.05,.72,'iron',6,cap=False);m.cyl(0,0,0,.26,.04,'iron',10);m.cyl(0,.72,0,.42,.04,'white',(14,8,6)[m.L])
    for a in(.4,2.5,4.6):
        with m.at(math.sin(a)*.75,0,math.cos(a)*.75,a):
            m.box(0,.44,0,.42,.05,.42,'accent',bottom=True);m.box(0,.5,.2,.42,.45,.04,'accent')
            if m.L==0:
                for x in(-.17,.17):
                    for z in(-.17,.17):m.box(x,0,z,.035,.44,.035,'iron',skip='tb')
    if m.L==0:m.cyl(.1,.76,.05,.05,.12,'accent',6);m.cyl(-.12,.76,-.1,.04,.22,'glassd',6)
    m.solid.append(('c',0,0,.7,1))
@model('boat',far=700)
def boat(m):
    """a small fishing boat"""
    n=(9,5,3)[m.L];S=[]
    for i in range(n+1):
        t=i/n;z=2.9-5.8*t;w=1.05*math.sin(min(1,t*1.55+.03)*pi/2)**.8*(1-.18*t**4);y=.95-.45*math.sin(t*pi)*.8+(1-t)*.25;S.append([(0,-.25+(1-t)**3*.8,z),(w*.62,-.10+(1-t)**3*.6,z),(w,y,z)])
    for i_,(a,b) in enumerate(zip(S,S[1:])):
        for e in(1,-1):
            for j,c in((0,'accent'),(1,'white')):p=[(a[j][0]*e,*a[j][1:]),(b[j][0]*e,*b[j][1:]),(b[j+1][0]*e,*b[j+1][1:]),(a[j+1][0]*e,*a[j+1][1:])];m.poly(p[::e],c);m.poly([(q[0]*.90,max(q[1]+.05,.02),q[2]*.95) for q in p][::-e],'woodl') if i_>0 else None
        m.quad((-a[1][0],.22,a[0][2]),(a[1][0],.22,a[0][2]),(b[1][0],.22,b[0][2]),(-b[1][0],.22,b[0][2]),'plank')
        for e in(1,-1):m.tube([(a[2][0]*e,a[2][1],a[2][2]),(b[2][0]*e,b[2][1],b[2][2])],.05,'accent',4)
    m.poly([(S[-1][2][0],S[-1][2][1],S[-1][2][2]),(S[-1][1][0],S[-1][1][1],S[-1][1][2]),(-S[-1][1][0],S[-1][1][1],S[-1][1][2]),(-S[-1][2][0],S[-1][2][1],S[-1][2][2])][::-1],'white')
    for z in(1.2,-.2,-1.6):m.box(0,.55,z,1.7,.07,.3,'woodl',bottom=True)
    if m.L==0:m.box(0,.3,-2.95,.25,.9,.3,'dark');m.tube([(.8,.7,.3),(1.6,.75,-1.9)],.035,'woodl',4)
    m.solid.append((0,0,1.1,2.9,1.2))
@model('sailboat',far=1500)
def sailboat(m):
    n=(9,5,3)[m.L];S=[]
    for i in range(n+1):t=i/n;z=4.2-8*t;w=1.25*math.sin(min(1,t*1.5+.02)*pi/2)**.8;y=1.1+(1-t)*.35;S.append([(0,-.5,z),(w*.7,-.2,z),(w,y,z)])
    for a,b in zip(S,S[1:]):
        for e in(1,-1):
            for j,c in((0,'accent'),(1,'white')):p=[(a[j][0]*e,*a[j][1:]),(b[j][0]*e,*b[j][1:]),(b[j+1][0]*e,*b[j+1][1:]),(a[j+1][0]*e,*a[j+1][1:])];m.poly(p[::e],c)
        m.quad((-a[2][0],a[2][1],a[2][2]),(a[2][0],a[2][1],a[2][2]),(b[2][0],b[2][1],b[2][2]),(-b[2][0],b[2][1],b[2][2]),'woodl')
    a=S[-1];m.poly([a[2],a[1],(-a[1][0],*a[1][1:]),(-a[2][0],*a[2][1:])][::-1],'white');m.box(0,1.15,-.3,1.3,.55,2.6,'white','white',bev=.1);m.box(0,1.35,-.3,1.34,.2,1.9,'glassd',skip='tb')
    m.cyl(0,1.2,.6,.06,9.6,'steel',6,.04);m.tube([(0,2.4,.6),(0,2.3,-3.2)],.05,'steel',4)
    for p,c in(([(0,2.5,.5),(0,2.4,-3.1),(.35,5.0,-1.7),(0,10.6,.5)],'canvasw'),([(0,2.0,4.0),(0,2.2,.9),(-.3,4.5,1.9),(0,9.6,.75)],'canvas')):m.two(*p,c)
    m.solid.append((0,0,1.4,4.2,3))
@model('lantern',far=420,soft=.55)
def lantern(m):
    """an old street lamp of cast iron"""
    m.lathe([(.20,0),(.20,.12),(.12,.3),(.09,.7),(.055,1.1),(.05,3.1),(.10,3.2),(.04,3.3)],(8,6,4)[m.L],'iron')
    m.lathe([(.12,3.3),(.21,3.85)],6,'lamp',flat=True);m.lathe([(.28,3.85),(.10,4.05),(.03,4.2),(0,4.3)],6,'iron',flat=True)
    m.solid.append(('c',0,0,.22,4));m.glows.append((0,3.6,0,2.6,'#ffd48a',5.5))
@model('bench',far=200,soft=.45)
def bench(m):
    for i in range(3):m.box(0,.44,-.18+i*.17,1.7,.05,.14,'woodl',bottom=True)
    for i in range(2):m.box(0,.62+i*.19,-.30-.02*i,1.7,.14,.05,'woodl')
    for x in(-.7,.7):m.box(x,0,-.02,.07,.44,.5,'iron',skip='b');m.box(x,.44,-.28,.07,.52,.06,'iron')
    m.solid.append((0,0,.9,.35,.9))
@model('pot',far=160,soft=.35)
def pot(m):
    m.lathe([(0,0),(.24,0),(.36,.38),(.27,.62),(.33,.72),(.28,.72)],(10,7,5)[m.L],'tile');leaves(m,0,1.0,0,.46,26,'bloomt',.32,.95,mt2='leaf');m.solid.append(('c',0,0,.4,1))
@model('hut',far=500)
def hut(m):
    """a bar on the beach under a roof of straw"""
    for x in(-2.2,2.2):
        for z in(-1.5,1.5):m.cyl(x,0,z,.09,2.7,'woodl',6,cap=False)
    m.box(0,0,1.2,4.4,1.05,.35,'accwood','woodl');m.box(0,0,-1.3,4.4,1.9,.3,'wood');m.box(-2.1,0,0,.3,1.05,2.6,'accwood','woodl')
    if m.L==0:
        for i in range(8):m.cyl(-1.8+i*.5,1.25,-1.12,.06,.3,('glassd','accent','gold')[i%3],6);
        m.box(0,1.2,-1.12,4.0,.05,.3,'woodl')
        for i in range(4):m.cyl(-1.5+i,0,2.0,.05,.7,'iron',5);m.cyl(-1.5+i,.7,2.0,.2,.08,'accent',8)
    q=(16,10,6)[m.L];m.lathe([(3.9,2.35),(3.8,2.6),(2.2,3.5),(.4,4.7),(0,4.75)],q,'thatch',flat=False,squash=.8);m.lathe([(.1,4.2),(3.9,2.35)],q,'woodd',squash=.8) if m.L<2 else None
    m.solid.append((0,0,2.5,1.8,3))
