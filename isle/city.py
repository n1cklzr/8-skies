"""MIDNIGHT CITY: shops with lit windows, apartment houses, towers, neon signs, a cinema, a clock tower, the train on stilts"""
from reg import *
def roofstuff(m,W,D,y,k=1):
    """what stands on flat roofs: a hut for the stairs, cooling units, pipes, a water tank"""
    if m.L==2:m.box(W*.18,y,-D*.12,3,2.4,3,'concrete');return
    m.box(W*.18,y,-D*.12,3,2.4,3,'concrete','grey');
    if m.L==0:
        with m.at(W*.18,y,-D*.12+1.5):door(m,1,2,.02,dict(col='grey',step=0))
        for i in range(3):ac(m,-W*.3+i*1.4,y,D*.18)
        m.tube([(-W*.3,y+.3,D*.18-.6),(W*.1,y+.3,D*.18-.6),(W*.1,y+.3,-D*.3)],.09,'steel',5)
    if k>1:
        x,z=-W*.24,-D*.2
        for a in(-1,1):
            for b in(-1,1):m.box(x+a*1.0,y,z+b*1.0,.16,2.0,.16,'iron',skip='tb')
        s=(14,8)[min(1,m.L)];m.cyl(x,y+1.9,z,1.55,2.6,'plank',s,cap=False);m.lathe([(1.75,4.45),(.0,5.5)],s,'dark',x,y,z)
def ground(m,W,D,H=4.2,shops=None,mt='wall',base='dark',acc=True,doorx=None,sides=True):
    """the ground floor along the street: shop windows, a door, a band above for the name"""
    n=shops or max(1,round((W-2)/4.6));g=[];dw=1.5
    room=W-1.2-(dw+.8);w=room/n
    x0=-W/2+.6;dx=x0+dw/2+.15 if doorx is None else doorx;x0+=dw+.8
    g.append(dict(k='door',x=dx,y=.0,w=dw,h=2.75,light=1,step=0,frame='dark',col='accwood'))
    for i in range(n):g.append(dict(k='shop',x=x0+w*(i+.5),y=.42,w=w-.55,h=H-1.35,deep=.35,frame='dark'))
    with m.at(0,0,D/2):wall(m,W,H,g,mt)
    s=[dict(k='shop',x=D/2-3.2,y=.42,w=4.4,h=H-1.35,deep=.3,frame='dark')]
    with m.at(W/2,0,0,pi/2):wall(m,D,H,[dict(s[0],x=-s[0]['x'])] if sides else (),mt)
    with m.at(-W/2,0,0,-pi/2):wall(m,D,H,s if sides else (),mt)
    with m.at(0,0,-D/2,pi):wall(m,W,H,[dict(k='garage',x=0,y=0,w=3,h=2.7,col='grey')],mt)
    m.box(0,-1,0,W+.12,1.35,D+.12,base,skip='tb') if m.L<2 else None
    return [(x0+w*(i+.5),w) for i in range(n)]
def cornice(m,W,D,y,mt='white',out=.35,h=.4):
    if m.L==2:out*=.6
    m.box(0,y,0,W+out*2,h,D+out*2,mt,bottom=True)
def floors(m,W,D,y,n,style=0,fh=3.4,bay=2.9,nr=1,mt='facade'):
    """upper floors on all four sides"""
    H=n*fh
    for yaw,L,d in((0,W,D),(pi,W,D),(pi/2,D,W),(-pi/2,D,W)):
        with m.at(0,y,0,yaw):
            k=max(1,round(L/bay));q=1 if m.L else max(1,round(H/9));p=1 if m.L else max(1,round(L/9))
            for i in range(q):
                for j in range(p):
                    a,b=n*i//q,n*(i+1)//q;c,e=k*j//p,k*(j+1)//p
                    if b>a and e>c:r=style+8*(nr%31);X=-L/2+L*c/k;Y=-L/2+L*e/k;m.quad((X,H*a/n,d/2),(Y,H*a/n,d/2),(Y,H*b/n,d/2),(X,H*b/n,d/2),mt,None,None,(r,[(c,a),(e,a),(e,b),(c,b)]))
    return y+H
def escape(m,x,z,y,n,fh=3.4,w=3.0):
    """iron stairs down the front"""
    if m.L==2:return
    for i in range(n):
        Y=y+i*fh;m.box(x,Y-.06,z+.6,w,.06,1.2,'iron',bottom=True);rail(m,(x-w/2,z+1.18),(x+w/2,z+1.18),.95,'iron',.3,y=Y)
        if m.L==0:
            for e in(-1,1):rail(m,(x+e*w/2,z+.05),(x+e*w/2,z+1.18),.95,'iron',.4,y=Y)
        if i<n-1:
            for e in(.35,.85):m.tube([(x-w*.32,Y,z+e),(x+w*.32,Y+fh,z+e)],.04,'iron',4)
            if m.L==0:
                for j in range(8):t=(j+.5)/8;m.box(x-w*.32+w*.64*t,Y+fh*t,z+.6,.22,.03,.5,'iron',bottom=True)
@model('shopA',far=1300)
def shopA(m):
    """four floors of brick over two shops, with iron stairs"""
    W,D,H=16,15,4.2;S=ground(m,W,D,H,2,'brickt');m.box(0,H,D/2+.06,W,.9,.25,'accentd',bottom=True)
    for x,w in S:awning(m,x,3.65,D/2,w-.3)
    y=floors(m,W,D,H,4,0,nr=3);cornice(m,W,D,y,'cream',.45,.55)
    for i in range(1,4):m.box(0,H+i*3.4-.1,D/2+.05,W,.18,.14,'cream',bottom=True) if m.L<2 else None
    escape(m,3.6,D/2,H+3.4,3);flat(m,W,D,y+.55,'brickt','dark',.8,cap='cream');roofstuff(m,W,D,y+.55,2);m.solid.append((0,0,W/2,D/2,24))
@model('shopB',far=1300)
def shopB(m):
    """narrow and pale with bay windows"""
    W,D,H=12,15,4.2;S=ground(m,W,D,H,1,'wall',base='greystone');awning(m,S[0][0],3.65,D/2,S[0][1]-.2,1.5,.5,'accent','accent')
    y=floors(m,W,D,H,5,4,nr=5);cornice(m,W,D,H-.1,'white',.18,.35)
    for x in(-3.3,3.3):
        if m.L<2:
            with m.at(x,H+.5,D/2+.0):
                for yaw,dx,dz,w in((0,0,.85,2.3),(pi*.27,1.42,.42,1.0),(-pi*.27,-1.42,.42,1.0)):
                    with m.at(dx,0,dz,yaw):m.quad((-w/2,0,0),(w/2,0,0),(w/2,16.2,0),(-w/2,16.2,0),'facade',None,None,(4+8*7,[(0,0),(1,0),(1,5),(0,5)]))
                o=[(-1.85,-.05),(-1.2,.92),(1.2,.92),(1.85,-.05)];m.prism(o,16.2,16.6,'white',bottom=True);m.prism(o,-.4,.0,'white',bottom=True)
                for i in range(1,5):m.prism([(a*1.03,b*1.03) for a,b in o],i*3.4-.55,i*3.4-.4,'white',bottom=True)
        else:m.box(x,H+.5,D/2+.4,3,16,.8,'wall2')
    cornice(m,W,D,y,'white',.5,.6);flat(m,W,D,y+.6,'wall','grey',.7);roofstuff(m,W,D,y+.6);m.solid.append((0,0,W/2,D/2+.4,26))
@model('shopC',far=1300)
def shopC(m):
    """wide and low: three shops, two floors, a roof terrace with lights"""
    W,D,H=22,16,4.4;S=ground(m,W,D,H,3,'wall')
    for i,(x,w) in enumerate(S):awning(m,x,3.75,D/2,w-.4,1.5,.5,*(('accent','canvasw') if i%2==0 else ('canvasw','accent')))
    y=floors(m,W,D,H,2,3,3.6,2.4,nr=9);cornice(m,W,D,H,'white',.2,.3);cornice(m,W,D,y,'white',.4,.45);flat(m,W,D,y+.45,'wall','plank',.95)
    if m.L<2:
        n=(9,5)[m.L]
        for z in(-3.5,2.5):
            for x in(-8,0,8):m.box(x,y+.45,z,.08,3.0,.08,'iron',skip='tb')
            for i in range(n*2):t=(i+.5)/(n*2);x=-8+16*t;m.ball(x,y+3.35-.5*math.sin((x+8)/8*pi%pi),z,.11 if m.L==0 else .16,'lamp',4,2)
        for x,z in((-6,5.8),(-2,5.8),(3,5.8),(7,5.8)):m.box(x,y+.45,z,2.2,.5,.7,'woodl');leaves(m,x,y+1.2,z,.62,20,'leaf',.34,.7)
    m.solid.append((0,0,W/2,D/2,13))
@model('flatsA',far=1500)
def flatsA(m):
    """eight floors with balconies"""
    W,D,H=18,15,4.4;S=ground(m,W,D,H,2,'brickt',base='greystone');y=floors(m,W,D,H,8,0,3.2,3.0,nr=11);cornice(m,W,D,H-.05,'cream',.22,.4)
    for i in range(1,8):
        for x in(-6,0,6):
            Y=H+i*3.2
            if m.L==0:balcony(m,x,Y,D/2,2.7,1.2,'cream','iron',plants='leaf' if (i*3+int(x))%4==0 else None) if i<4 else (m.box(x,Y-.16,D/2+.6,2.7,.16,1.2,'cream',skip='b',bottom=True),rail(m,(x-1.3,D/2+1.15),(x+1.3,D/2+1.15),1,'iron',.45,y=Y))
            elif m.L==1:m.box(x,Y-.16,D/2+.55,2.7,.16,1.1,'cream',bottom=True);m.two((x-1.3,Y,D/2+1.1),(x+1.3,Y,D/2+1.1),(x+1.3,Y+.9,D/2+1.1),(x-1.3,Y+.9,D/2+1.1),'grey')
            else:m.box(x,Y-.1,D/2+.45,2.7,.9,.9,'grey')
    cornice(m,W,D,y,'cream',.35,.5);flat(m,W,D,y+.5,'brickt','dark',.8,cap='cream');roofstuff(m,W,D,y+.5,2);m.solid.append((0,0,W/2,D/2,34))
@model('flatsB',far=1500)
def flatsB(m):
    """long bands of windows, a glass corner for the stairs"""
    W,D,H=20,16,4.4;S=ground(m,W,D,H,3,'wall',base='dark');y=floors(m,W,D,H,7,1,3.4,3.2,nr=13);m.box(-W/2+1.7,H,D/2+.1,3.4,7*3.4+1.6,1.2,'accent',skip='')
    with m.at(-W/2+1.7,H,D/2+.72):m.facade(2.6,7*3.4,2,7,2,x=0,z=0,nr=4)
    for i in range(1,8):m.box(1.7,H+i*3.4-.2,D/2+.1,W-3.4,.22,.32,'white',bottom=True) if m.L<2 else None
    flat(m,W,D,y,'wall','dark',.9);roofstuff(m,W,D,y);m.box(-W/2+1.7,y,0,3,3.4,6,'accent');m.solid.append((0,0,W/2,D/2+.5,32))
@model('officeA',far=2000)
def officeA(m):
    """a block of offices with stone piers, thirteen floors"""
    W,D,H=24,20,5.2;S=ground(m,W,D,H,4,'wall',base='greystone',sides=False);y=floors(m,W,D,H,12,3,3.5,2.0,nr=17)
    if m.L<2:
        for i in range(7):x=-W/2+W*i/6;m.box(x,H-1,D/2+.12,.7,12*3.5+1.6,.5,'wall2',skip='b');m.box(x,H-1,-D/2-.12,.7,12*3.5+1.6,.5,'wall2',skip='f')
        for i in range(5):
            z=-D/2+D*i/4
            for e in(-1,1):m.box(e*(W/2+.12),H-1,z,.5,12*3.5+1.6,.7,'wall2')
    cornice(m,W,D,H-1.0,'greystone',.4,.5);cornice(m,W,D,y,'wall2',.55,.8);flat(m,W,D,y+.8,'wall','dark',.8);m.box(0,y+.8,0,11,3.4,9,'wall2','dark');roofstuff(m,W*.9,D*.9,y+.8);m.solid.append((0,0,W/2+.3,D/2+.3,52))
@model('officeB',far=2000)
def officeB(m):
    """dark glass between white edges, sixteen floors, a garden on the step"""
    W,D=26,22;H=5;m.box(0,-1,0,W+.4,1.3,D+.4,'greystone')
    with m.at(0,0,0):
        for yaw,L,d in((0,W,D),(pi,W,D),(pi/2,D,W),(-pi/2,D,W)):
            with m.at(0,.3,d/2 if abs(yaw)!=pi/2 else 0,0) if 0 else m.at(0,.3,0,yaw):
                n=round(L/4.4)
                for i in range(n):x=-L/2+L*(i+.5)/n;m.quad((x-L/n/2,0,d/2-1),(x+L/n/2,0,d/2-1),(x+L/n/2,H,d/2-1),(x-L/n/2,H,d/2-1),'shop')
                for i in range(n+1):x=-L/2+L*i/n;m.box(x*.985,0,d/2-.35,.6,H,.6,'white',skip='tb')
    y=floors(m,W,D,H+.3,6,2,3.6,2.6,nr=19);cornice(m,W,D,H,'white',.15,.5);cornice(m,W,D,y,'white',.2,.5);y2=y+.5
    w,d,=W-7,D-6
    with m.at(-2.2,0,-1.6):
        y3=floors(m,w,d,y2,10,2,3.6,2.6,nr=23);cornice(m,w,d,y3,'white',.2,.6);flat(m,w,d,y3+.6,'white','dark',1.0);roofstuff(m,w,d,y3+.6)
        if m.L<2:
            for a in(-1,1):
                for b in(-1,1):m.box(a*w/2,y2,b*d/2,.7,10*3.6+.4,.7,'white',skip='tb')
    if m.L<2:
        for a in(-1,1):
            for b in(-1,1):m.box(a*W/2,H,b*D/2,.8,6*3.6+.8,.8,'white',skip='tb')
        for i in range(5):leaves(m,-W/2+2+i*4.6,y2+.7,D/2-1.3,1.1,24,'leaf',.5,.75)
    m.solid.append((0,0,W/2,D/2,60))
def beacon(m,y,x=0,z=0,h=14):
    m.tube([(x,y,z),(x,y+h,z)],[.35,.08],'steel',5);m.ball(x,y+h,z,.35 if m.L==0 else .55,'redl',6,4)
    if m.L==0:
        for i in range(3):m.box(x,y+h*(.3+.2*i),z,1.4,.08,.08,'steel',bottom=True)
@model('towerA',far=4000)
def towerA(m):
    """the tallest one: steps back three times and ends in a spire, golden light on the edges"""
    y=0
    m.box(0,-1,0,31,1.5,31,'greystone')
    for yaw in(0,pi/2,pi,-pi/2):
        with m.at(0,.5,0,yaw):
            for i in range(5):x=-12+i*6;m.quad((x-3,0,14.4),(x+3,0,14.4),(x+3,6.5,14.4),(x-3,6.5,14.4),'shop')
            for i in range(6):x=-15+i*6;m.box(x*.98,0,14.9,1.1,6.5,1.1,'wall2',skip='tb')
    y=7
    for W,n,nr in((30,10,1),(24,9,2),(18,8,3),(12,4,4)):
        cornice(m,W,W,y-.6,'wall2',.4,.8);y0=y;y=floors(m,W,W,y,n,3,3.6,2.0,nr=nr*5)
        if m.L<2:
            k=int(W/6)
            for yaw in(0,pi/2,pi,-pi/2):
                with m.at(0,0,0,yaw):
                    for i in range(k+1):x=-W/2+W*i/k;m.box(x,y0,W/2+.1,.8,y-y0+1.4,.5,'wall',skip='b')
        m.box(0,y,0,W+.5,.5,W+.5,'wall2','dark',bottom=True);
        for e in(-1,1):m.box(0,y+.5,e*(W/2-.2),W,.18,.2,'hot') ;m.box(e*(W/2-.2),y+.5,0,.2,.18,W,'hot')
        y+=.9
    m.lathe([(6,0),(4.4,3),(3.4,8),(1.6,14),(.5,22)],4,'steel',0,y,0,flat=True);beacon(m,y+21.5,h=16);m.solid.append((0,0,15.5,15.5,130))
@model('towerB',far=4000)
def towerB(m):
    """round and all of glass"""
    q=(28,16,10)[m.L];R=13;n=26;fh=3.7;m.lathe([(15,-1),(15,.6),(14.6,.7)],q,'greystone');m.poly([(math.sin(i/q*TAU)*14.6,.7,math.cos(i/q*TAU)*14.6) for i in range(q)],'stone')
    for i in range(q):
        a,b=i/q*TAU,(i+1)/q*TAU;P=lambda t,r,y:(math.sin(t)*r,y,math.cos(t)*r);m.quad(P(a,R-1.2,.7),P(b,R-1.2,.7),P(b,R-1.2,6.2),P(a,R-1.2,6.2),'shop')
        k=1 if m.L else 4
        for j in range(k):u,v=n*j//k,n*(j+1)//k;m.quad(P(a,R,6.2+u*fh),P(b,R,6.2+u*fh),P(b,R,6.2+v*fh),P(a,R,6.2+v*fh),'facade',[(math.sin(t),0,math.cos(t)) for t in(a,b,b,a)],1,(2+8*3,[(i*2%200,u),(i*2%200+2,u),(i*2%200+2,v),(i*2%200,v)]))
    for y in(6.0,6.2+9*fh,6.2+18*fh,6.2+n*fh):m.lathe([(R+.1,-.2),(R+.6,0),(R+.6,.5),(R-.2,.7)],q,'white',0,y,0)
    Y=6.2+n*fh+.6;m.poly([(math.sin(i/q*TAU)*R,Y,math.cos(i/q*TAU)*R) for i in range(q)],'dark');m.lathe([(8,0),(8,5),(7.4,5.4),(0,5.4)],q,'neona',0,Y,0) if 0 else m.lathe([(8,0),(8,4.6)],q,'dark',0,Y,0);m.lathe([(8.25,4.6),(8.25,5.6)],q,'neonb',0,Y,0);m.poly([(math.sin(i/q*TAU)*8.25,Y+5.6,math.cos(i/q*TAU)*8.25) for i in range(q)],'dark');beacon(m,Y+5.6,h=12);m.solid.append(('c',0,0,14.6,110))
@model('towerC',far=4000)
def towerC(m):
    """two slim slabs joined by bridges"""
    m.box(0,-1,0,34,1.6,24,'greystone')
    for e,n in((-1,27),(1,22)):
        with m.at(e*9,.6,0):
            W,D=12,20
            for yaw,L,d in((0,W,D),(pi,W,D),(pi/2,D,W),(-pi/2,D,W)):
                with m.at(0,0,0,yaw):m.quad((-L/2,0,d/2),(L/2,0,d/2),(L/2,5,d/2),(-L/2,5,d/2),'shop')
            y=floors(m,W,D,5,n,4 if e<0 else 1,3.6,3.0,nr=6+e);cornice(m,W,D,4.6,'white',.3,.5);flat(m,W,D,y,'wall','dark',1.4);m.box(0,y,0,6,4,8,'wall2','dark');beacon(m,y+4,h=9)
            if m.L<2:
                for a in(-1,1):
                    for b in(-1,1):m.box(a*(W/2),5,b*(D/2),.5,n*3.6+1.4,.5,'accent',skip='tb')
    for y in(24,50,74):
        for z in(-3.5,3.5):m.quad((-3,y,z),(3,y,z),(3,y+3.4,z),(-3,y+3.4,z),'glass') if z>0 else m.quad((3,y,z),(-3,y,z),(-3,y+3.4,z),(3,y+3.4,z),'glass')
        m.box(0,y-.4,0,6,.4,7.4,'white',bottom=True);m.box(0,y+3.4,0,6,.4,7.4,'white',bottom=True)
    m.solid.append((0,0,17,12,110))
# ------------------------------------------------------------------ houses you remember
@model('cinema',far=1600)
def cinema(m):
    W,D,H=26,24,12;m.box(0,-1,0,W+.3,1.2,D+.3,'greystone');body(m,W,D,H,f=[dict(k='shop',x=x,y=.2,w=3.6,h=3.2,deep=1.2) for x in(-6.6,-2.2,2.2,6.6)]+[dict(k='win',x=x,y=1.0,w=1.6,h=2.4,nx=1,ny=1) for x in(-11,11)],mt='wall',l=row(3,D,6.5,1.2,2.2),r=row(3,D,6.5,1.2,2.2))
    flat(m,W,D,H,'wall','dark',.9)
    # the roof over the entrance with rows of bulbs, and the tall sign
    m.box(0,4.3,D/2+2.2,19,1.5,4.6,'accent','dark',bottom=True)
    with m.at(0,4.42,D/2+4.52):m.sign(0,0,0,18.4,1.26,'MIDNIGHT DRIVE  •  TONIGHT 9:00',fg='#1a1206',bg='#ffeec2',k=.8)
    for e in(-1,1):
        with m.at(e*9.52,4.42,D/2+2.2,e*pi/2):m.sign(0,0,0,4.3,1.26,'NOW ON',fg='#1a1206',bg='#ffeec2',k=.7)
    if m.L==0:
        for i in range(30):x=-9.2+18.4*i/29;m.ball(x,4.3,D/2+4.6,.10,'lamp',4,2);m.ball(x,5.85,D/2+4.6,.10,'lamp',4,2)
        for i in range(6):
            for j in range(3):m.ball(-8+i*3.2,4.27,D/2+.8+j*1.4,.13,'warm',4,2)
    m.slab([(-1.6,5.5),(1.6,5.5),(1.6,18),(1.2,19.4),(0,20.2),(-1.2,19.4),(-1.6,18)],D/2+.1,D/2+1.6,'accentd','accent')
    with m.at(0,6.2,D/2+1.64):m.sign(0,0,0,2.2,11.6,'CINEMA',fg='#ffe08a',glow='#ff8a2a',bg='#5a1420',k=.8)
    for e in(-1,1):
        for i in range(4):m.box(e*(3.2+i*2.2),6.4,D/2+.12,.5,H-6.6+1.0-i*.9,.35,'neonb' if i%2==0 else 'white',skip='b')
    m.solid.append((0,0,W/2,D/2,14));m.glows.append((0,4,D/2+4,3,'#ffcf7a',13))
@model('hotel',far=2000)
def hotel(m):
    W,D,H=22,17,5;S=ground(m,W,D,H,3,'wall',base='greystone',doorx=None);y=floors(m,W,D,H,9,0,3.3,2.75,nr=25)
    for i in(0,3,6):m.box(0,H+i*3.3-.15,0,W+.36,.3,D+.36,'white',bottom=True)
    m.box(0,3.7,D/2+1.9,8,.5,3.8,'accent','dark',bottom=True)
    for e in(-1,1):m.cyl(e*3.5,0,D/2+3.4,.12,3.7,'gold',8,cap=False)
    if m.L==0:
        for i in range(17):m.ball(-3.9+7.8*i/16,3.68,D/2+3.8,.09,'lamp',4,2)
    cornice(m,W,D,y,'white',.6,.7);flat(m,W,D,y+.7,'wall','dark',.8);roofstuff(m,W,D,y+.7)
    # letters on the roof and a tall sign on the corner
    for x in(-6.4,-2.1,2.1,6.4):m.box(x,y+.7,D/2-1.6,.2,2.4,.2,'iron',skip='tb')
    m.box(0,y+3.0,D/2-1.6,15,3.2,.3,'dark',bottom=True)
    with m.at(0,y+3.1,D/2-1.44):m.sign(0,0,0,14.6,3.0,'HOTEL LUNA',fg='#ffd9ec',glow='#ff3d8b',bg='#12121c',k=.82)
    m.box(W/2+.9,8,D/2-.8,1.6,16,.5,'dark',bottom=True)
    for z,yw in((D/2-.54,0),(D/2-1.06,pi)):
        with m.at(W/2+.9,8.3,z,yw):m.sign(0,0,0,1.4,15.4,'HOTEL',fg='#d8fbff',glow='#22b8ff',bg='#0d1420',k=.86)
    m.solid.append((0,0,W/2,D/2,42));m.glows.append((0,3,D/2+2,3,'#ffd08a',9))
@model('clock',far=2600)
def clock(m):
    """the town hall with its clock tower"""
    W,D=30,18;m.box(0,-1,0,W+3,2,D+3,'greystone','stone');stairs(m,0,0,D/2+4.4,12,6,.17,.5,'greystone')
    with m.at(0,1,0):
        body(m,W,D,9,f=[dict(k='door',x=0,y=0,w=2.6,h=4,arch=1,leaves=2,step=0)]+[dict(x=s*x,y=.9,w=1.3,h=2.6,arch=1,sill=0) for s in(-1,1) for x in(5.4,8.6,11.8)]+[dict(x=s*x,y=5.4,w=1.3,h=2.2) for s in(-1,1) for x in(5.4,8.6,11.8)],b=row(6,W,1.2,1.3,2.4)+row(6,W,5.4,1.3,2.2),l=row(4,D,1.2,1.3,2.4)+row(4,D,5.4,1.3,2.2),r=row(4,D,1.2,1.3,2.4)+row(4,D,5.4,1.3,2.2),mt='stone')
        cornice(m,W,D,4.4,'cream',.15,.3);cornice(m,W,D,9,'cream',.5,.6);hip(m,W-1,D-1,9.6,4,'slate',.4)
        for x in(-3.2,-1.1,1.1,3.2):m.cyl(x*1.5,0,D/2+2.2,.42,6.6,'cream',(12,8,5)[m.L],.36)
        m.box(0,6.6,D/2+1.4,12,.9,3.4,'cream',bottom=True);m.slab([(-6.2,7.5),(6.2,7.5),(0,10)],D/2-.2,D/2+3.1,'cream')
        T=7;y=9
        for yaw in(0,pi/2,pi,-pi/2):
            with m.at(0,y,D/2-4.5,yaw):
                with m.at(0,0,T/2):wall(m,T,13,[dict(x=0,y=3.5,w=1.4,h=3.4,arch=1)],'stone')
                with m.at(0,8.6,T/2):
                    s=(24,14,8)[m.L];m.poly([(math.sin(-i/s*TAU)*2.35,2+math.cos(i/s*TAU)*2.35,.12) for i in range(s)],'gold');m.poly([(math.sin(-i/s*TAU)*2.05,2+math.cos(i/s*TAU)*2.05,.16) for i in range(s)],'warm')
                    if m.L<2:
                        m.box(-.06,2,.2,.16,1.7,.05,'black');m.poly([(0,1.9,.24),(1.15,2.35,.24),(1.1,2.5,.24),(0,2.1,.24)],'black')
                        for i in range(12):a=i/12*TAU;m.box(math.sin(a)*1.75,2+math.cos(a)*1.75-.1,.18,.12,.2,.03,'black')
        with m.at(0,y+13,D/2-4.5):
            cornice(m,T,T,0,'cream',.5,.6)
            for a in(-1,1):
                for b in(-1,1):m.box(a*2.7,.6,b*2.7,1.2,4.2,1.2,'stone',skip='tb')
            m.ball(0,2.6,0,1.1,'gold',(12,8,5)[m.L],5);cornice(m,T,T,4.8,'cream',.4,.5);m.lathe([(5.2,5.3),(3.4,8),(2.6,11),(0,17)],4,'slate',flat=True);m.tube([(0,16.5,0),(0,20,0)],.12,'gold',4)
    m.solid.append((0,0,W/2+1,D/2+1,13));m.solid.append((0,D/2-4.5,4,4,40));m.glows.append((0,5,D/2+3,3,'#ffd08a',10))
@model('diner',far=900)
def diner(m):
    """long and silver, round at the ends, red neon round the roof"""
    W,D,H=17,7.5,3.4;R=2.4;q=(6,3,2)[m.L]
    def ring(r,g=0):
        o=[]
        for cx,cz,a0 in((W/2-R,D/2-R,0),(-W/2+R,D/2-R,-pi/2),(-W/2+R,-D/2+R,-pi),(W/2-R,-D/2+R,-pi*1.5)):
            for i in range(q+1):a=a0+pi/2-pi/2*i/q;o.append((cx+math.sin(a)*(r),cz+math.cos(a)*(r)))
        return o
    m.prism(ring(R+.1),-1,.35,'greystone');m.prism(ring(R),.35,1.25,'accent');m.prism(ring(R+.03),1.2,1.32,'chrome');o=ring(R-.06);u=0
    for i in range(len(o)):
        a,b=o[i],o[(i+1)%len(o)];L=math.hypot(b[0]-a[0],b[1]-a[1]);k=max(1,round(L/2.4));
        for j in range(k):p=[a[e]+(b[e]-a[e])*j/k for e in(0,1)];r=[a[e]+(b[e]-a[e])*(j+1)/k for e in(0,1)];m.quad((r[0],1.3,r[1]),(p[0],1.3,p[1]),(p[0],2.6,p[1]),(r[0],2.6,r[1]),'shop') if 0 else m.quad((p[0],1.3,p[1]),(r[0],1.3,r[1]),(r[0],2.6,r[1]),(p[0],2.6,p[1]),'shop')
    m.prism(ring(R+.05),2.6,H,'chrome','grey');m.prism(ring(R+.35),H,H+.22,'white','grey',True);m.prism(ring(R+.30),H+.22,H+.36,'neonb',0);m.prism(ring(R+.12),2.72,2.84,'neona',0)
    m.box(0,0,D/2+.9,3.2,2.75,1.9,'chrome','grey')
    with m.at(0,0,D/2+1.86):m.quad((-1.1,.35,0),(1.1,.35,0),(1.1,2.55,0),(-1.1,2.55,0),'shop')
    m.box(0,H+.3,D/2-.6,9.6,2.2,.3,'dark',bottom=True)
    with m.at(0,H+.4,D/2-.43):m.sign(0,0,0,9.3,2.0,"MOLLY'S DINER",fg='#fff0c4',glow='#ff4a3a',bg='#160f16',rim='#ff5a48',k=.7)
    m.solid.append((0,0,W/2+.1,D/2+.1,5.5));m.glows.append((0,2,D/2+2.5,2.5,'#ffc27a',10))
@model('garagep',far=1300)
def garagep(m):
    """a car park on five levels"""
    W,D=30,30
    for i in range(6):
        y=i*3.2;m.box(0,y-.3 if i else -1,0,W,.45 if i else 1.1,D,'concrete','grey',bottom=True)
        if i:
            for e in(-1,1):m.box(0,y+.15,e*(D/2-.1),W,.95,.2,'wall');m.box(e*(W/2-.1),y+.15,0,.2,.95,D,'wall')
    for x in(-14,-4.7,4.7,14):
        for z in(-14,-4.7,4.7,14):m.box(x,0,z,.7,16,.7,'concrete',skip='tb')
    m.box(0,0,0,22,15.8,22,'dark',skip='tb')
    for i in range(5):
        for e in(-1,1):m.box(0,i*3.2+2.7,e*13,24,.10,.5,'cool')
    m.box(-W/2-.2,2,D/2+.1,2.6,16,.5,'accent')
    with m.at(-W/2-.2,2.4,D/2+.37):m.sign(0,0,0,2.2,15,'P  PARK',fg='#ffffff',bg='#1f5fd0',k=.8)
    m.solid.append((0,0,W/2,D/2,17))
# ------------------------------------------------------------------ neon that is hung on other houses
def tall(name,text,**st):
    @model(name,far=700)
    def f(m):
        m.box(.95,0,0,1.5,7.6,.34,'dark',bottom=True)
        for z,yw in((.18,0),(-.18,pi)):
            with m.at(.95,.15,z,yw):m.sign(0,0,0,1.3,7.3,text,**st)
        if m.L<2:m.box(.95,-.12,0,1.62,.12,.44,'neonb',bottom=True);m.box(.95,7.6,0,1.62,.12,.44,'neonb')
        for y in(.9,6.5):m.box(.1,y,0,.3,.12,.12,'iron')
def wide(name,text,w=7,h=1.5,**st):
    @model(name,far=700)
    def f(m):
        m.box(0,0,.16,w,h,.28,'dark',skip='b',bottom=True)
        with m.at(0,.05,.31):m.sign(0,0,0,w-.12,h-.1,text,**st)
        if m.L==0 and st.get('tube',1):
            for y in(-.05,h):m.box(0,y,.3,w+.1,.07,.09,'neonb',bottom=True)
NEON=dict(bg='#10131d')
tall('neon1','NOODLES',fg='#ffd7cf',glow='#ff4b35',**NEON);tall('neon2','ARCADE',fg='#d5f7ff',glow='#1fa8ff',**NEON);tall('neon3','KARAOKE',fg='#ffe0f4',glow='#ff3fa6',**NEON);tall('neon4','PIZZA',fg='#fff1c9',glow='#ff9a1f',**NEON);tall('neon5','JAZZ BAR',fg='#eadcff',glow='#8f55ff',**NEON);tall('neon6','SUSHI',fg='#dcffe9',glow='#1fd07a',**NEON)
wide('board1','RADIO 88',7,1.5,fg='#ffe9b8',glow='#ff7a2a',**NEON);wide('board2','BLUE NOTE',7,1.5,fg='#d9f2ff',glow='#2f8cff',**NEON);wide('board3','RECORDS & CO',8,1.4,fg='#1a1206',bg='#ffd35c',k=.7);wide('board4','TOKYO DRIFT GARAGE',9,1.5,fg='#ffdce9',glow='#ff2f6d',**NEON);wide('board5','BAKERY',5,1.3,fg='#fff7e6',bg='#7a3d22',k=.72);wide('board6','NIGHT MARKET',8,1.5,fg='#e2ffe8',glow='#22c86a',**NEON);wide('board7','FLOWERS',5,1.3,fg='#ffffff',bg='#2f8a5b',k=.72);wide('board8','CAFE LUNA',6,1.4,fg='#fff0d0',glow='#ffa040',**NEON)
def poster(name,a,b,fg,bg,rim):
    @model(name,far=1300)
    def f(m):
        """a big picture on a roof"""
        m.box(0,2.2,0,13,5.6,.4,'dark',bottom=True)
        with m.at(0,2.4,.22):m.sign(0,0,0,12.6,5.2,a+'|'+b,fg=fg,bg=bg,rim=rim,k=.5,px=128)
        for x in(-5,-1.7,1.7,5):
            m.box(x,0,-.1,.18,2.4,.18,'iron',skip='tb')
            if m.L<2:m.tube([(x,0,-2.4),(x,5.4,-.25)],.07,'iron',4)
        if m.L<2:
            for x in(-4.5,0,4.5):m.tube([(x,2.3,.3),(x,1.9,1.5)],.05,'iron',4);m.box(x,1.8,1.5,.9,.2,.3,'lamp',bottom=True)
poster('poster1','8 SKIES','FM 88.8','#ffffff','#1d4ed0','#ffd23f');poster('poster2','NITRO COLA','ICE COLD. VERY FAST.','#fff3d6','#c4242b','#ffffff');poster('poster3','NORRVIK','TRUCKS THAT KEEP GOING','#ffffff','#16202e','#f4b821')
# ------------------------------------------------------------------ on the street
@model('lampc',far=500,soft=.7)
def lampc(m):
    """a street lamp. The arm points to +z, over the road"""
    m.cyl(0,0,0,.16,.5,'iron',(8,6,4)[m.L]);m.tube([(0,.4,0),(0,6.4,0),(0,7.1,.35),(0,7.35,1.1),(0,7.4,2.1)],[.09,.075,.07,.06,.05],'iron',(6,5,3)[m.L]);m.box(0,7.28,2.25,.32,.14,.95,'iron',bottom=False);m.box(0,7.22,2.25,.26,.06,.85,'lamp',bottom=True)
    if m.L==0:m.box(0,3.4,.02,.05,.05,1.0,'iron');m.box(.0,2.3,.55,.03,1.05,.75,'accent',bottom=True)
    m.solid.append(('c',0,0,.24,7));m.glows.append((0,7.1,2.25,2.2,'#ffd9a0',10))
@model('signal',far=300,soft=0)
def signal(m):
    """the post of a traffic light. Its lamps are drawn by traffic.js. The arm points to -x"""
    m.cyl(0,0,0,.17,.4,'dark',(8,6,4)[m.L]);m.cyl(0,.3,0,.085,5.7,'dark',(8,6,4)[m.L]);m.tube([(0,5.7,0),(-4.4,5.95,0)],.07,'dark',(6,4,3)[m.L]);m.box(-4.4,5.05,0,.42,1.25,.34,'black',bottom=True);m.box(0,3.0,0,.38,1.15,.32,'black',bottom=True)
    if m.L==0:
        for x,y in((-4.4,5.05),(0,3.0)):
            for i in range(3):m.box(x,y+.36+i*.36,.24,.3,.05,.2,'black',bottom=True)
        m.box(0,1.0,.12,.14,.22,.06,'yellow')
    m.solid.append(('c',0,0,.24,6))
@model('stop',far=350,soft=0)
def stop(m):
    """a bus shelter. Open to +z"""
    for x in(-2,2):
        for z in(-.7,.7):m.box(x,0,z,.09,2.5,.09,'iron',skip='tb')
    m.box(0,2.5,0,4.6,.12,1.9,'iron','dark',bottom=True);m.box(0,2.42,0,3.8,.05,.2,'cool',bottom=True);m.two((-2,.2,-.7),(2,.2,-.7),(2,2.4,-.7),(-2,2.4,-.7),'glass');m.box(-.4,.44,-.35,2.6,.07,.4,'woodl',bottom=True)
    if m.L<2:
        for x in(-1.4,.6):m.box(x,0,-.35,.07,.44,.3,'iron',skip='tb')
        m.box(2,.3,0,.14,1.9,1.3,'dark')
        for e,yw in((1,pi/2),(-1,-pi/2)):
            with m.at(2+e*.08,.4,0,yw):m.sign(0,0,0,1.15,1.7,'GO|8',fg='#ffffff',bg='#d8372c',k=.7)
        m.box(2.6,0,.6,.07,3,.07,'iron');m.box(2.6,2.4,.6,.06,.6,.6,'yellow')
    m.solid.append((0,-.3,2.2,.6,2.6));m.glows.append((0,2.2,.4,2,'#cfe8ff',4))
@model('hydrant',far=130,soft=.3)
def hydrant(m):
    s=(10,6,4)[m.L];m.lathe([(.2,0),(.2,.08),(.13,.1),(.13,.55),(.17,.58),(.15,.7),(.05,.82),(0,.84)],s,'red')
    if m.L==0:
        with m.at(0,.42,0,0,1,pi/2):m.cyl(0,-.22,0,.06,.44,'steel',6)
    m.solid.append(('c',0,0,.25,.9))
@model('bin',far=130,soft=.25)
def bin_(m):
    m.lathe([(.26,0),(.30,.75),(.32,.78),(.30,.86),(.16,.98),(0,1.0)],(10,7,4)[m.L],'accentd');m.solid.append(('c',0,0,.34,1))
@model('news',far=160,soft=.5)
def news(m):
    """a kiosk with newspapers"""
    m.box(0,0,0,2.6,2.5,1.7,'accwood','dark',bev=.05);m.box(0,2.5,0,3.2,.15,2.4,'dark',bottom=True)
    with m.at(0,1.0,.86):m.quad((-1.1,0,.01),(1.1,0,.01),(1.1,1.3,.01),(-1.1,1.3,.01),'shop')
    m.box(0,.85,1.05,2.4,.08,.5,'woodl',bottom=True);awning(m,0,2.5,.85,2.8,1.0,.3);m.solid.append((0,0,1.4,1,2.7));m.glows.append((0,1.5,1.3,1.6,'#ffd49a',4))
@model('fountain',far=700)
def fountain(m):
    q=(28,16,9)[m.L];m.lathe([(6.4,0),(6.4,.75),(6.2,.85),(5.8,.85),(5.7,.45)],q,'greystone');m.poly([(math.sin(i/q*TAU)*5.75,.5,math.cos(i/q*TAU)*5.75) for i in range(q)],'water');m.lathe([(1.2,.3),(.8,1.4),(.6,2.3),(2.6,2.9),(2.7,3.1),(2.3,3.1)],q,'greystone');m.poly([(math.sin(i/q*TAU)*2.4,3.05,math.cos(i/q*TAU)*2.4) for i in range(q)],'water');m.lathe([(.4,3),(.3,4.3),(1.2,4.6),(1.25,4.75),(0,4.8)],(12,8,6)[m.L],'greystone')
    n=(12,8,5)[m.L]
    for i in range(n):a=i/n*TAU;m.tube([(math.sin(a)*2.6,3.1,math.cos(a)*2.6),(math.sin(a)*3.3,2.9,math.cos(a)*3.3),(math.sin(a)*3.9,1.8,math.cos(a)*3.9),(math.sin(a)*4.2,.5,math.cos(a)*4.2)],[.05,.07,.09,.12],'cool',3)
    m.solid.append(('c',0,0,6.5,1.2));m.glows.append((0,3,0,4,'#8fd8ff',11))
def railway(m,post=True):
    """twenty metres of the railway on stilts, along x. The rails lie at 8 metres"""
    if post:
        m.cyl(0,-1,0,.75,7.9,'concrete',(12,8,5)[m.L],cap=False)
        with m.at(0,0,0,pi/2):m.slab([(-3.2,6.9),(-.8,5.9),(.8,5.9),(3.2,6.9),(3.2,7.2),(-3.2,7.2)],-.7,.7,'concrete')
        m.solid.append(('c',0,0,.9,7))
    for z in(-2.0,2.0):m.box(0,7.2,z,20,.75,.5,'iron',bottom=True)
    m.box(0,7.9,0,20,.16,5.6,'dark',bottom=True)
    for z in(-.78,.78):m.box(0,8.06,z,20,.14,.10,'steel')
    if m.L==0:
        for i in range(20):m.box(-9.5+i,8.05,0,.24,.07,2.4,'plank')
        for i in range(10):
            for z in(-2.28,2.28):m.box(-9+i*2,7.25,z,.09,.62,.06,'iron')
    for z in(-2.75,2.75):rail(m,(-10,z),(10,z),1.0,'iron',.8,y=8.05)
    m.decks.append([0,0,10,2.8,8.1])
@model('railc',far=1300)
def railc(m):railway(m)
@model('rails',far=1300)
def rails(m):
    """the same without its post, for where it crosses a street"""
    railway(m,False)
@model('train',far=1600)
def train(m):
    """one carriage, sixteen metres, along x"""
    L=15.6;o=[(-1.35,.0),(1.35,.0),(1.42,.5),(1.42,2.2),(1.25,2.75),(.8,2.95),(-.8,2.95),(-1.25,2.75),(-1.42,2.2),(-1.42,.5)]
    with m.at(0,.55,0,pi/2):
        m.slab(o,-L/2,L/2,'white','white')
        for e in(-1,1):
            with m.at(e*1.435,0,0,e*pi/2):
                m.quad((-L/2+.1,.55,0),(L/2-.1,.55,0),(L/2-.1,.95,0),(-L/2+.1,.95,0),'accent')
                for i in range(7):x=-L/2+1.3+i*2.17;m.quad((x-.85,1.1,.005),(x+.85,1.1,.005),(x+.85,2.1,.005),(x-.85,2.1,.005),'warm')
                if m.L<2:
                    for x in(-3.4,3.4):m.box(x,.1,.02,1.5,2.25,.03,'accentd');m.quad((x-.6,1.1,.045),(x+.6,1.1,.045),(x+.6,2.1,.045),(x-.6,2.1,.045),'warm')
        for e in(1,-1):
            with m.at(0,0,e*(L/2+.01),0 if e>0 else pi):
                m.quad((-1.1,1.15,.01),(1.1,1.15,.01),(1.0,2.5,.01),(-1.0,2.5,.01),'glassd')
                for x in(-.95,.95):m.box(x,.65,.02,.3,.22,.04,'warm' if e>0 else 'redl')
    for x in(-5.2,5.2):m.box(x,.05,0,3,.55,1.9,'black')
    if m.L==0:
        for x in(-4,0,4):m.box(x,3.5,0,2.2,.3,1.4,'grey')
