"""WHAT STANDS WHERE: every house, tree, lamp and boat of the island"""
import math,gzip,json,struct,numpy as np,shapely
from collections import defaultdict
from shapely.geometry import Polygon,Point,LineString,box
from shapely.strtree import STRtree
from land import *
PI=math.pi
def hexc(s):return int(s[1:],16)
WALLS=dict(coast=['#fbf4e6','#f6e3c4','#f2cfa4','#eebf98','#f4d9c9','#e9ecdf','#f7efd8','#e8b48c','#dfe7e6','#f3dc9f'],city=['#b98a72','#a86f58','#c4a68c','#8f8a86','#b7b0a6','#7f6a62','#d0c0a8','#95715f','#a9a39c','#c98f6c'],glass=['#9aa3ad','#7f8a96','#b9bfc4','#6f7682','#a89f94','#8d97a8'],snow=['#c79a68','#b98552','#d7b184','#a9744a','#efe3cf','#e8d2ae'],west=['#c9a47c','#b5876a','#a9b4b8','#cfc0a4','#b98a6e','#d2b48c'],port=['#8fa3b0','#b55a45','#5f8290','#c9c2b2','#7c8f7a','#d0a15a'],jungle=['#b99a6c','#a88a5c','#c4aa7c'],rock=['#c8744a','#b9623e','#d58a5c'],grey=['#8a8880','#9a968c','#7c7b76'],box=['#c8452f','#2f6fa8','#2f8d6b','#e0a52a','#7d4a8d','#d9d5cc','#c96b2c','#3f7f8f'])
ACC=dict(coast=['#2f7fa8','#3f9a8c','#2a6fb0','#c8502f','#4a8a4f','#d79a2a'],city=['#b8323a','#2f6f8f','#2f7d5b','#d9a441','#6b4a86','#e0702f'],snow=['#a83a2c','#2f7d5b','#2a5f9a','#8a3a5c'],west=['#7a3b2a','#2f5f6f','#8a6a2a'],port=['#f0b01f','#d8402f','#2f6fa8'],boat=['#d8402f','#2f7fb8','#f0b01f','#2f9a7a','#e9ecef'])
LEAF=dict(coast=['#7d9a3e','#8aa648','#6f8f3c','#97a94e'],city=['#6f9a3c','#5f8f3a','#86a845'],jungle=['#4f8f35','#3f7f30','#64a03c','#79ad42'],bridge=['#7a9a44','#6d9140','#8ea64a'],lake=['#6a9138','#84a043','#a8a03c','#c48f34'],desert=['#a3a25c','#8f9a55'],cactus=['#6c9a54','#7ba65c','#5e8c4c','#88a862'],sage=['#8f9468','#a39c66','#7f8a5e','#b0a46c'],straw=['#d9c07a','#c9a95f','#e0cc8c'],autumn=['#d98a2c','#c96a2a','#e0ad3a','#a8902f'])
BLOOM=['#f4a6c0','#f7d6e2','#e86a8e','#f2c24a','#b98ad8','#e8508a']
class Site:
    def __init__(s,H,D,L,head):
        s.H=H;s.D=D;s.L=L;s.by={r['name']:r for r in L};s.head=head;s.items=[];s.r=np.random.RandomState(8);s.shapes=[];s.cell=defaultdict(list);s.pads=[];s.count=defaultdict(int);s.zone=[];s.spots={}
        P=[];W=[];Y=[]
        for r in L:
            x,z=r['line'].T;n=len(x);k=np.arange(0,n-(0 if r['closed'] else .999),.4 if r['step']<8 else .25);c=lambda a:np.interp(k,np.arange(n+1),np.r_[a,a[0] if r['closed'] else a[-1]]);P.append(np.c_[c(x),c(z)]);W.append(np.full(len(k),r['w']/2));Y.append(c(r['y']))
        s.RP=np.concatenate(P);s.RW=np.concatenate(W);s.RY=np.concatenate(Y);s.tree=cKDTree(s.RP)
    def edge(s,x,z):
        """metres from the edge of the nearest road"""
        d,i=s.tree.query(np.c_[np.ravel(x),np.ravel(z)],k=6,workers=-1);return (d-s.RW[i]).min(1).reshape(np.shape(x))
    def ground(s,x,z):return float(sample(s.H,[x],[z])[0])
    def foot(s,n):
        """where a thing touches the ground: x0,x1,z0,z1"""
        m=s.head[n];b=[(q[0]-q[2],q[0]+q[2],q[1]-q[3],q[1]+q[3]) if q[0]!='c' else (q[1]-q[3],q[1]+q[3],q[2]-q[3],q[2]+q[3]) for q in m['solid']]
        if not b:return m['lo'][0],m['hi'][0],m['lo'][2],m['hi'][2]
        b=np.array(b);return b[:,0].min(),b[:,1].max(),b[:,2].min(),b[:,3].max()
    def poly(s,n,x,z,yaw,k=1,m=0):
        a,b,c,d=[v*k for v in s.foot(n)];a-=m;b+=m;c-=m;d+=m;sn,cs=math.sin(yaw),math.cos(yaw);return Polygon([(x+u*cs+v*sn,z-u*sn+v*cs) for u,v in((a,c),(b,c),(b,d),(a,d))])
    def hits(s,p):
        x0,z0,x1,z1=p.bounds
        for i in range(int(x0//40),int(x1//40)+1):
            for j in range(int(z0//40),int(z1//40)+1):
                for q in s.cell[i,j]:
                    if q.intersects(p):return True
        return False
    def block(s,p):
        x0,z0,x1,z1=p.bounds
        for i in range(int(x0//40),int(x1//40)+1):
            for j in range(int(z0//40),int(z1//40)+1):s.cell[i,j].append(p)
    def pick(s,l):return l[s.r.randint(len(l))]
    def put(s,n,x,z,yaw=0,k=1,y=None,a=None,b=None,m=1,road=1.5,test=True,pad=False,keep=True,slope=None,tag=None):
        """puts a thing down if there is room for it"""
        if n not in s.head:raise KeyError(n)
        q=s.foot(n);m=min(m,.3) if m==1 and max(q[1]-q[0],q[3]-q[2])<1.8 else m;p=s.poly(n,x,z,yaw,k,m) if test or keep else None
        if test:
            if s.hits(p):return False
            c=np.array(p.exterior.coords);mid=(c[:-1]+c[1:])/2;q=np.r_[c[:4],mid,[[x,z]]]
            if road is not None and s.edge(q[:,0],q[:,1]).min()<road:return False
        if y is None:
            if pad:
                c=np.array(p.exterior.coords)[:4];h=sample(s.H,c[:,0],c[:,1])
                if h.max()-h.min()>(slope or 5) or h.min()<1.2:return False
                y=float(h.min()*.35+h.max()*.65);s.pads.append((s.poly(n,x,z,yaw,k,1.5),y-.12))
            else:y=s.ground(x,z)
        if keep:s.block(s.poly(n,x,z,yaw,k,0))
        c=lambda v,d:0xffffff if v is None else hexc(v);s.items.append([n,x,y,z,yaw,k,c(a,0),c(b,0),tag]);s.count[n]+=1;return True
    def pads_in(s):
        """level ground under houses"""
        H=s.H
        for p,y in s.pads:
            x0,z0,x1,z1=p.buffer(11).bounds;i0,i1=int((x0+E)//G),int((x1+E)//G)+2;j0,j1=int((z0+E)//G),int((z1+E)//G)+2;gx,gz=X[j0:j1,i0:i1],Z[j0:j1,i0:i1];d=shapely.distance(p,shapely.points(gx,gz));w=1-sm(3.5,11,d);e=s.edge(gx,gz);w=w*sm(6,10,e);H[j0:j1,i0:i1]=H[j0:j1,i0:i1]*(1-w)+w*y
        s.pads=[]
    def along(s,name,step,side=0,off=0,a=0,b=1e9):
        """walks along a road: x,z,yaw looking at the road,distance,number of the point"""
        r=s.by[name];L=len(r['line'])*r['step'];v=a
        while v<min(b,L-(0 if r['closed'] else r['step'])):
            i=v/r['step'];j=int(i)%len(r['line']);k=(j+1)%len(r['line']);f=i-int(i);p=r['line'][j]*(1-f)+r['line'][k]*f;t=r['t'][j]*(1-f)+r['t'][k]*f;t/=np.hypot(*t);n=np.array([-t[1],t[0]])*side;q=p+n*(r['w']/2+off);yield q[0],q[1],(math.atan2(-n[0],-n[1]) if side else math.atan2(t[0],t[1])),v,j;v+=step
    def scatter(s,names,n,area,seed,gap=3,k=(.85,1.2),dens=None,road=4,leaf=None,bloom=None,smax=.8,hmin=2.6,hmax=1e9,shore=6,keep=True,wall=None):
        """many things at random, thinned out by a density"""
        R=np.random.RandomState(seed);x0,z0,x1,z1=area;c=R.uniform(0,1,(n,2))*[x1-x0,z1-z0]+[x0,z0];x,z=c.T;h=sample(s.H,x,z);ok=(h>hmin)&(h<hmax)&(sample(s.D,x,z)>shore);g=np.hypot(sample(s.H,x+4,z)-sample(s.H,x-4,z),sample(s.H,x,z+4)-sample(s.H,x,z-4))/8;ok&=(g<smax)&(s.edge(x,z)>road)
        if dens is not None:ok&=R.uniform(size=n)<dens(x,z)
        made=0
        for i in np.where(ok)[0]:
            nm=names[R.randint(len(names))];q=R.uniform(k[0],k[1]);p=Point(x[i],z[i]).buffer(gap*q/2,3)
            if s.hits(p):continue
            if keep:s.block(p)
            s.items.append([nm,x[i],h[i]-.12-g[i]*.35,z[i],R.uniform(0,2*PI),q,hexc(leaf[R.randint(len(leaf))]) if leaf else (hexc(wall[R.randint(len(wall))]) if wall else 0xffffff),hexc(bloom[R.randint(len(bloom))]) if bloom else 0xffffff,None]);s.count[nm]+=1;made+=1
        return made
def load(f):b=gzip.decompress(open(f,'rb').read());n=struct.unpack('<I',b[:4])[0];return json.loads(b[4:4+n])['models']
# ================================================================== THE CITY
PLAN=['SSDDSG','SSDDDS','PSDQDS','PNNDDS','SNNNSG','SSHHSS']
def city(s):
    r=s.r;rail=180
    # the railway on stilts
    for q in range(-6,7):
        for a,b,yw in((q*20,-rail,0),(q*20,rail,0),(-rail,q*20,PI/2),(rail,q*20,PI/2)):s.put('railc' if q%6 else 'rails',a,b,yw,y=CY,test=False)
    for cx,cz,a0 in((130,-130,0),(130,130,PI/2),(-130,130,PI),(-130,-130,-PI/2)):
        for i in range(4):a=a0+(i+.5)*PI/8;s.put('railc',cx+50*math.sin(a),cz-50*math.cos(a),-a,.985,y=CY,test=False)
    for i in range(6):
        for j in range(6):
            t=PLAN[j][i];cx,cz=i*120-300,j*120-300;s.block(Point(-9999,0).buffer(1))
            vert=i in(1,4) and 1<=j<=4;hori=j in(1,4) and 1<=i<=4;free=[]
            if vert and j!=1:free.append('n')
            if vert and j!=4:free.append('s')
            if hori and i!=1:free.append('w')
            if hori and i!=4:free.append('e')
            sides={'s':(0,0,1),'n':(PI,0,-1),'e':(PI/2,1,0),'w':(-PI/2,-1,0)}
            def front(sd,names,a=-48,b=48,wall=None,gap=1.2,back=0,acc=None):
                """houses side by side along one edge of the block"""
                yaw,dx,dz=sides[sd];ux,uz=math.cos(yaw),-math.sin(yaw);u=a;zones=[(-8,8)] if sd in free else [];wall=wall or WALLS['city'];n=0
                while u<b-7:
                    nm=s.pick(names);x0,x1,z0,z1=s.foot(nm);w=x1-x0
                    c=[q for q in names if s.foot(q)[1]-s.foot(q)[0]<=b-u]
                    if w>b-u:
                        if not c:break
                        nm=max(c,key=lambda q:s.foot(q)[1]-s.foot(q)[0]);x0,x1,z0,z1=s.foot(nm);w=x1-x0
                    hit=next((q for q in zones if u<q[1] and u+w>q[0]),None)
                    if hit:
                        d=[q for q in names if u+s.foot(q)[1]-s.foot(q)[0]<=hit[0]+.5]
                        if not d:u=hit[1];continue
                        nm=max(d,key=lambda q:s.foot(q)[1]-s.foot(q)[0]);x0,x1,z0,z1=s.foot(nm);w=x1-x0
                    v=48-z1-back;px=cx+ux*(u-x0)+dx*v;pz=cz+uz*(u-x0)+dz*v
                    if s.put(nm,px,pz,yaw,y=CY+.14,a=s.pick(wall),b=s.pick(acc or ACC['city']),m=-.3,road=None):s.dress.append((nm,px,pz,yaw,w,z1,t));n+=1;u+=w+gap
                    else:u+=3
                return n
            if t=='S' or t=='N':
                N=['shopA','shopB','shopC','flatsA','shopA','shopB'] if t=='S' else ['shopA','shopC','shopB','shopC','cinema'];q=[x for x in N if x!='cinema'] if s.count['cinema']>1 else N
                front('s',q);front('n',q);front('e',q,-27,27);front('w',q,-27,27)
            elif t=='D':
                k=(i*7+j*3)%4;T=[('towerA','officeA'),('towerB','officeB'),('towerC','officeA'),('officeB','towerB')][k]
                for q,sd in((T[0],'s'),(T[1],'n')):
                    yaw,dx,dz=sides[sd];w=s.foot(q);e=26 if sd=='s' else -26
                    s.put(q,cx+(e if (i+j)%2 else -e),cz+dz*(46-w[3]),yaw,y=CY+.14,a=s.pick(WALLS['glass']),b=s.pick(ACC['city']),m=0,road=None)
                front('s',['shopA','shopB','officeA'],-48,48);front('n',['shopB','shopC','shopA'],-48,48);front('e',['shopA','officeA','shopB'],-24,24);front('w',['shopB','shopA'],-24,24)
                for a in range(3):s.put('tree2',cx-12+a*12,cz+(r.rand()-.5)*8,0,1,y=CY+.14,a=s.pick(LEAF['city']),m=1,road=None)
            elif t=='G':
                s.put('garagep',cx-28,cz-26,PI,y=CY+.14,a=s.pick(WALLS['glass']),road=None);front('w',['shopB','shopA'],-4,46);s.spots.setdefault('lots',[]).append((cx+14,cz+10))
                for a in range(6):s.put('lampc',cx-4+a%3*24,cz+(-6 if a<3 else 34),PI/2,y=CY+.14,road=None)
            elif t=='Q':
                s.put('clock',cx,cz-33,0,y=CY+.14,a='#e9dcc4',b='#5f9c8c',road=None);s.put('fountain',cx,cz+12,0,y=CY+.14,road=None)
                for a in(-1,1):
                    for b in range(5):s.put('tree2',cx+a*(24 if b%2 else 38),cz-10+b*13,0,1.05,y=CY+.14,a=LEAF['city'][b%3],road=None);s.put('bench',cx+a*31,cz-10+b*13,a*-PI/2,y=CY+.14,road=None,b='#4a6a4f')
                for a in(-1,1):s.put('lantern',cx+a*12,cz+26,0,1.1,y=CY+.14,road=None);s.put('lantern',cx+a*12,cz-4,0,1.1,y=CY+.14,road=None);s.put('news',cx+a*40,cz+42,0 if a<0 else -PI/2,y=CY+.14,road=None,b=s.pick(ACC['city']))
            elif t=='P':
                s.put('fountain',cx,cz,0,1.1,y=CY+.1,road=None)
                for a in range(8):
                    g=a/8*2*PI+.39;s.put('bench',cx+math.sin(g)*12,cz+math.cos(g)*12,g+PI,y=CY+.1,road=None,b='#4a6a4f')
                    if a%2:s.put('lantern',cx+math.sin(g)*17,cz+math.cos(g)*17,0,1.1,y=CY+.1,road=None)
                for a in range(-14,15,3):
                    for e in(-1,1):
                        if abs(a)>3:s.put('hedge',cx+a*3,cz+e*47.5,0,y=CY+.1,a='#5f8a3a',road=None,m=-.2);s.put('hedge',cx+e*47.5,cz+a*3,PI/2,y=CY+.1,a='#5f8a3a',road=None,m=-.2)
                for a in range(90):
                    u,v=r.uniform(-43,43,2)
                    if min(abs(u-v),abs(u+v))/1.41<5 or math.hypot(u,v)<19:continue
                    q=r.rand();nm='tree1' if q<.42 else 'blossom' if q<.62 else 'tree2' if q<.72 else 'bush' if q<.86 else 'flowers' if q<.95 else 'picnic';s.put(nm,cx+u,cz+v,r.uniform(0,6),r.uniform(.85,1.25),y=CY+.05,a=s.pick(LEAF['city']+LEAF['autumn'][:1]),b=s.pick(BLOOM),m=.6,road=None)
            elif t=='H':
                front('s',['hotel','shopC','hotel'],-48,48);front('n',['shopA','shopC','shopB'],-48,48);front('e',['shopA','shopB'],-22,22);front('w',['shopA','shopB'],-22,22)
            # lamps, trees and small things on the pavement
            for sd,(yaw,dx,dz) in sides.items():
                ux,uz=math.cos(yaw),-math.sin(yaw)
                for q,u in enumerate((-44,-30,-15,0,15,30,44)):
                    if sd in free and abs(u)<4 and 0:continue
                    v=52.2;x,z=cx+ux*u+dx*v,cz+uz*u+dz*v
                    if q in(1,3,5):
                        if (i+j+q)%2 or q==3:s.put('lampc',x,z,yaw,y=CY+.14,road=None,test=False,keep=False)
                    elif q in(2,4) and t!='G':s.put('tree2' if (i+j)%3 else 'blossom',x,z,0,.8,y=CY+.1,a=s.pick(LEAF['city']),b=s.pick(BLOOM),road=None,test=False,keep=False)
                    else:
                        g=r.rand();nm='bin' if g<.3 else 'hydrant' if g<.5 else 'news' if g<.58 else 'bench' if g<.72 else None
                        if nm:s.put(nm,x-dx*(1.5 if nm=='news' else 0),z-dz*(1.5 if nm=='news' else 0),yaw,y=CY+.14,road=None,test=False,keep=False,b=s.pick(ACC['city']))
    # signals over the inner crossings, shelters where the bus stops
    for i in range(-2,3):
        for j in range(-2,3):
            if (i+j)%2==0:
                for a,b,yw in((1,1,PI),(-1,-1,0)):s.put('signal',i*120+a*8.6,j*120+b*8.6,yw+PI/2*0,y=CY+.14,road=None,test=False,keep=False)
    # names over the shops, neon on the corners, pictures on the roofs
    for q,(nm,x,z,yaw,w,d,t) in enumerate(s.dress):
        sn,cs=math.sin(yaw),math.cos(yaw);at=lambda u,v:(x+u*cs+v*sn,z-u*sn+v*cs);H=max(b[4] if b[0]!='c' else b[4] for b in s.head[nm]['solid']);hot=t in 'NH'
        if nm.startswith('shop') and (hot or r.rand()<.55):bx,bz=at(0,d+.32);s.put(f'board{1+r.randint(8)}',bx,bz,yaw,min(1,w/9.5),y=CY+4.5,test=False,keep=False)
        if nm[:4] in('shop','flat','hote') and (r.rand()<(.85 if hot else .22)):bx,bz=at((w/2-1.2)*(1 if r.rand()<.5 else -1),d+1.3);s.put(f'neon{1+r.randint(6)}',bx,bz,yaw+PI/2,1,y=CY+6.5+r.rand()*3,test=False,keep=False,a=s.pick(['#ff3f6f','#29d3ff','#ffb52e','#7dff6a']),b=s.pick(['#29d3ff','#ff3f6f','#c56bff']))
        if nm=='shopC' and r.rand()<.5:bx,bz=at(0,d-6);s.put(f'poster{1+q%3}',bx,bz,yaw,1,y=CY+H+.1,test=False,keep=False)
def water(s):
    """the promenade along the bay, the pier with the big wheel"""
    r=s.r;y=CY+.14
    for i,(x,n) in enumerate(((-290,'hotel'),(-235,'cafe5'),(-180,'hotel'),(-115,'cafe5'),(-60,'hotel'),(60,'diner'),(115,'cafe5'),(180,'hotel'),(240,'cafe5'),(292,'hotel'))):
        if n!='cafe5':s.put(n,x,412,0,y=y,a=s.pick(WALLS['coast'] if n=='hotel' else ['#e9ecef']),b=s.pick(ACC['city']),road=2)
        else:
            s.put('hut',x,430,0,1.2,y=y,road=2,b=s.pick(ACC['coast']))
            for q in range(7):a=q*.9;s.put('cafe',x-9+q*3.2,444+(q%2)*3,a,y=y,road=2,b=s.pick(ACC['coast']))
    for x in range(-322,330,18):
        s.put('palm' if (x//18)%2 else 'palm2',x,480,r.uniform(0,6),r.uniform(.85,1.1),y=y,a=s.pick(LEAF['coast']),road=1.5)
        if (x//18)%2:s.put('lantern',x+8,484,0,1.15,y=y)
        s.put('bench',x+4,509,0,y=y,b='#2f7fa8')
        if abs(x)>14:s.put('palm2' if (x//18)%2 else 'palm',x+6,452,r.uniform(0,6),r.uniform(.8,1),y=y,a=s.pick(LEAF['coast']),road=1.5)
    for x in range(-323,332,16):s.put('quay',x,519,0,y=CY,test=False,keep=False)
    for x in range(-329,331,4):
        if not 119<x+2<213:s.put('railp',x+2,518.4,0,y=y,test=False,keep=False)
    for z in range(521,639,4):
        for x in(121,211):s.put('railp',x,z+1,PI/2,y=y,test=False,keep=False)
    for x in range(123,212,4):s.put('railp',x,639,0,y=y,test=False,keep=False)
    for z in range(525,640,14):
        for x in(126,152,180,206):s.put('piles',x,z,0,y=CY-.55,test=False,keep=False)
    s.put('wheel',166,592,0,y=CY,a='#e9ecef',b='#ff3f6f',road=None);s.put('hut',134,560,PI/2,y=y,b='#d8402f',road=None);s.put('hut',198,560,-PI/2,y=y,b='#2f7fb8',road=None);s.put('hut',134,610,PI/2,y=y,b='#f0b01f',road=None)
    for q in range(8):s.put('lantern',124+q%2*84,528+q//2*30,0,1.1,y=CY+.1,road=None)
    for q in range(10):s.put('cafe',146+q%5*10,546+q//5*6,q,y=CY+.1,road=None,b=s.pick(ACC['coast']))
    # boats on the bay
    for i in range(46):
        x=r.uniform(-430,440);z=r.uniform(560,1350);d=sample(s.D,[x],[z])[0]
        if d<-35 and not(100<x<240 and z<680):s.put('sailboat' if i%3 else 'boat',x,z,r.uniform(0,6),r.uniform(.9,1.4),y=0,a='#ffffff',b=s.pick(ACC['boat']),road=None,m=6)
    s.put('buoy',-60,900,0,y=0,b='#d8402f',road=None);s.put('buoy',60,1150,0,y=0,b='#2f9a7a',road=None)
def nearroads(s,names,road,side,a,b,step,off,wall,acc,pad=True,jit=2,k=(.95,1.08),slope=6,road2=2.2):
    n=0
    for x,z,yaw,v,j in s.along(road,step,side,off,a,b):
        nm=s.pick(names);f=s.foot(nm);q=s.r.uniform(*k);d=f[3]*q+s.r.uniform(0,jit);px,pz=x-math.sin(yaw)*d,z-math.cos(yaw)*d
        if s.put(nm,px,pz,yaw+s.r.uniform(-.05,.05),q,a=s.pick(wall),b=s.pick(acc),pad=pad,slope=slope,m=1.2,road=road2):n+=1
    return n
def coast(s):
    r=s.r;W=WALLS['coast'];A=ACC['coast'];C=['casa1','casa2','casa3','casa4','casa5'];q=[]
    y=s.ground(-1158,612);s.put('church',-1163,624,.55,1.15,a='#fbf4e6',b='#c8502f',pad=True,slope=16)
    for x,z in((-985,590),(-935,628),(-880,655)):s.put('mill',x,z,-.9,1.25,a='#fbf4e6',b='#c8502f',pad=True,slope=16)
    s.put('light',-1668,508,-1.2,1.1,a='#ffffff',b='#d8402f',pad=True,slope=20)
    for a,b,sd in((0,9e3,1),(0,9e3,-1)):q.append(nearroads(s,C,'village',sd,18,680,12.5,2.0,W,A,slope=9))
    q.append(nearroads(s,C,'mills',1,20,340,16,3,W,A,slope=9));q.append(nearroads(s,C,'mills',-1,20,340,16,3,W,A,slope=9))
    R=s.by['ring'];x,z=R['line'].T;v=np.arange(len(x))*R['step'];i0=v[np.argmin(np.hypot(x+1420,z-560))];i1=v[np.argmin(np.hypot(x+980,z-1235))];s.spots['seafront']=(float(i0),float(i1))
    q.append(nearroads(s,C,'ring',-1,i0,i1,13.5,4.5,W,A,slope=9));V=s.by['vines'];lv=len(V['line'])*V['step'];q.append(nearroads(s,C,'vines',1,lv-330,lv-16,14,2.5,W,A,slope=9));q.append(nearroads(s,C,'vines',-1,lv-330,lv-16,14,2.5,W,A,slope=9))
    # rows of houses further up the hill
    for k in range(260):
        x,z=r.uniform(-1390,-960),r.uniform(560,1130);d=s.edge(np.array([x]),np.array([z]))[0]
        if 9<d<52 and sample(s.D,[x],[z])[0]>150:
            e=8;gx=sample(s.H,[x+e],[z])[0]-sample(s.H,[x-e],[z])[0];gz=sample(s.H,[x],[z+e])[0]-sample(s.H,[x],[z-e])[0];yaw=round(math.atan2(-gx,-gz)/(PI/4))*PI/4;s.put(s.pick(C),x,z,yaw,r.uniform(.92,1.08),a=s.pick(W),b=s.pick(A),pad=True,slope=8,m=2.4,road=3)
    # the sea front: palms, lamps, beach
    for x,z,yaw,v,j in s.along('ring',17,1,2.6,i0-80,i1+60):s.put('palm' if int(v/17)%2 else 'palm2',x,z,r.uniform(0,6),r.uniform(.85,1.1),a=s.pick(LEAF['coast']),road=1.2)
    for x,z,yaw,v,j in s.along('ring',34,1,2.2,i0-72,i1+60):s.put('lantern',x,z,0,1.25,road=1.2)
    for k in range(900):
        v=r.uniform(i0-120,i1+80);j=int(v/R['step'])%len(R['line']);p=R['line'][j]+np.array([-R['t'][j][1],R['t'][j][0]])*r.uniform(24,150);d=sample(s.D,[p[0]],[p[1]])[0];h=s.ground(*p)
        if 5<d<26 and .4<h<2.6:
            f=math.atan2(p[0]-R['line'][j][0],p[1]-R['line'][j][1])
            if s.put('umbrella',p[0],p[1],0,m=1.6,b=s.pick(A)):
                for e in(-1,1):s.put('lounger',p[0]+math.cos(f)*e*1.1,p[1]-math.sin(f)*e*1.1,f,test=False,keep=False,b=s.pick(A))
        elif 26<d<40 and k%9==0:s.put('hut',p[0],p[1],math.atan2(p[0]-R['line'][j][0],p[1]-R['line'][j][1])+PI,1.1,m=4,b=s.pick(A))
        elif -60<d<-14 and k%5==0:s.put('boat' if k%2 else 'sailboat',p[0],p[1],r.uniform(0,6),1.1,y=0,m=5,road=None,b=s.pick(ACC['boat']))
        elif 2<d<5 and k%4==0:s.put('boat',p[0],p[1],r.uniform(0,6),1,m=2,b=s.pick(ACC['boat']))
    # vines, olive trees and cypresses between the city and the coast
    for road,a,b,st in(('vines',60,900,15),('farm',20,600,15),('hills',60,600,18)):
        for x,z,yaw,v,j in s.along(road,st,1 if int(a)%2 else -1,3.2,a,b):s.put('cypress',x,z,0,r.uniform(.85,1.2),a='#4c6b35',road=1.8)
        for x,z,yaw,v,j in s.along(road,st*2,-1 if int(a)%2 else 1,3.2,a,b):s.put('cypress',x,z,0,r.uniform(.8,1.1),a='#4c6b35',road=1.8)
    for road,sd,a in(('vines',1,250),('vines',-1,470),('farm',1,150),('farm',-1,330),('hills',1,180),('hills',-1,420),('bay',1,700),('bay',1,420),('bay',-1,1000),('farm',1,470),('jungle',1,170),('port',1,330),('port',-1,640),('bay',-1,1900),('bay',1,2200)):
        nearroads(s,['casa4','barn','casa2'],road,sd,a,a+30,30,16,W,A,slope=10);nearroads(s,['barn'],road,sd,a+26,a+40,30,20,['#b8432f','#a83a2c','#c9a47c'],A,slope=10)
def jungle(s):
    r=s.r;W=WALLS['jungle'];y=min(s.ground(-1165+a,-392+b) for a in(-24,0,24) for b in(-24,0,34));s.put('temple',-1165,-392,0,y=y+.2,road=3,a='#ffffff');s.spots['temple']=(-1165,-392,y+.2)
    s.put('fallw',-931,-547,math.atan2(-50,40),y=23.2,road=None,test=False)
    for road,v,k in(('jungle',395,1),('temple',26,.95),('temple',540,.95)):
        for x,z,yaw,vv,j in s.along(road,10,0,0,v,v+5):s.put('gateway',x,z,yaw,k,y=s.by[road]['y'][j]-.1,test=False)
    for road,sd,v in(('temple',1,250),('temple',-1,310),('temple',1,420),('falls',1,90),('jungle',1,560),('jungle',-1,640),('ring',-1,0)):
        if road=='ring':continue
        for x,z,yaw,vv,j in s.along(road,9,sd,5,v,v+5):s.put('head',x,z,yaw,r.uniform(.8,1.1),road=2)
    for road,sd,v in(('temple',-1,170),('falls',-1,200),('falls',1,330),('jungle',1,470),('temple',1,480)):
        for x,z,yaw,vv,j in s.along(road,9,sd,6,v,v+5):s.put('pillars',x,z,yaw,1,road=2)
    for x,z in((-1010,-470),(-1003,-462),(-1017,-460),(-1000,-478)):s.put('tent',x,z,r.uniform(0,6),1.1,b=s.pick(ACC['coast']))
    s.put('campfire',-1009,-464,0,1.2)
    for road,sd,a,b in(('jungle',1,820,1070),('jungle',-1,780,1070),('ring',1,0,0)):
        if road!='ring':nearroads(s,['stilts'],road,sd,a,b,24,5,W,ACC['coast'],slope=9)
    for road,sd,a in(('jungle',1,900),('jungle',-1,850),('temple',1,200),('temple',-1,400)):
        for x,z,yaw,vv,j in s.along(road,9,sd,2,a,a+5):s.put('totem',x,z,yaw,1,a='#b5703c',b=s.pick(ACC['coast']),road=1)
def snow(s):
    r=s.r;W=WALLS['snow'];A=ACC['snow'];C=['chalet1','chalet2','chalet3','chalet1'];R=s.by['ring'];x,z=R['line'].T;v=np.arange(len(x))*R['step'];f=lambda a,b:v[np.argmin(np.hypot(x-a,z-b))]
    # the slope below the ski jump stays free
    s.block(Polygon([(-388,-1225),(-272,-1225),(-268,-884),(-392,-884)]))
    y=155.1;s.spots['jump']=(-330,-1128,y+4.4-3.6);g=s.ground(-330,-1128);print('ski jump: ground at the end',round(g,1),'at the start',round(s.ground(-330,-1220),1))
    s.put('jump',-330,-1128,0,y=y-3.6,test=False,b='#d8402f',a='#e9ecef');s.put('gate1',-330,-1224,0,1,y=185.9,test=False)
    s.put('grand',-196,-988,0,1,a='#efe3cf',b='#a83a2c',pad=True,slope=20);s.put('kirche',-452,-930,.2,1,a='#ffffff',pad=True,slope=20)
    for a,b in((f(-90,-873),f(-620,-890)),):
        a,b=min(a,b),max(a,b);nearroads(s,C,'ring',1,a,b,16.5,3.5,W,A,slope=9);nearroads(s,C,'ring',-1,a,b,16.5,3.5,W,A,slope=9)
    nearroads(s,C,'alley',1,20,300,17,2.5,W,A,slope=9);nearroads(s,C,'alley',-1,20,300,17,2.5,W,A,slope=9);nearroads(s,C,'lake',1,900,1040,18,3,W,A,slope=9);nearroads(s,C,'alp',-1,560,690,18,3,W,A,slope=9)
    for x0,z0,yw in((-592,-1020,-1),(-640,-978,.4),(-745,-985,.9),(-770,-1090,2.2)):s.put('chalet3',x0,z0,yw,1,a=s.pick(W),b=s.pick(A),pad=True,slope=9)
    for road,sd,a,b in(('lake',1,480,640),('lake',-1,520,820)):nearroads(s,['cabinw'],road,sd,a,b,46,7,WALLS['snow'],A,slope=9)
    # the cable car
    a=np.array([-118.,-958.]);b=np.array([-215.,-1318.]);n=4;d=b-a;yaw=math.atan2(d[0],d[1]);P=[]
    for i in range(n+1):p=a+d*i/n;y=s.ground(*p);s.put('pylon',p[0],p[1],yaw,1.2,y=y-.3,b='#d8402f',test=False);P.append((float(p[0]),float(y-.3+14.7*1.2),float(p[1])))
    s.spots['cable']=P
    for x0,z0,yw in(((-118+9,-940,0)),):s.put('chalet2',x0,z0,yw,1,a='#efe3cf',b='#a83a2c',pad=True,slope=14)
    for q in range(26):
        t=r.uniform(-1,1);nm=s.pick(['snowman','sled','logs','snowman']);x0,z0=r.uniform(-640,-90),r.uniform(-985,-800);s.put(nm,x0,z0,r.uniform(0,6),1.1,b=s.pick(A),m=1)
def canyon(s):
    r=s.r;W=WALLS['west'];A=ACC['west'];q=['saloon','bank','store','sheriff','store','bank'];R=s.by['west']
    for sd in(1,-1):
        v=26;k=0 if sd>0 else 3
        while v<250 and k<12:
            nm=(['saloon','store','bank','stable'] if sd>0 else ['sheriff','store','chapel','bank'])[k%4] ;f=s.foot(nm);w=f[1]-f[0];it=next(s.along('west',5,sd,1.6,v+w/2,v+w/2+5),None)
            if it is None:break
            x,z,yaw,vv,j=it;d=f[3];s.put(nm,x-math.sin(yaw)*d,z-math.cos(yaw)*d,yaw,1,a=s.pick(W),b=s.pick(A),y=R['y'][j]-.05,m=.3,road=.6);v+=w+2.6;k+=1
    x,z=R['line'][-1];t=R['t'][-1];yaw=math.atan2(-t[0],-t[1]);p=R['line'][-1]+t*19;s.put('minegate',p[0],p[1],yaw,1.25,y=R['y'][-1]-.3,a='#c8744a',test=False);n=np.array([-t[1],t[0]]);p=R['line'][-1]+n*24-t*8;s.put('minehead',p[0],p[1],yaw,1,y=s.ground(*p),road=None)
    for i in range(5):p=R['line'][-1]-t*(4+i*7)-n*(9+i%2*2);s.put('cart' if i%2==0 else 'wagon',p[0],p[1],r.uniform(0,6),1,b='#7a3b2a',road=.5)
    # the arch over the big road, spires, balanced rocks
    C=s.by['ring'];x,z=C['line'].T
    for a,b,k in((1255,-905,1.05),(520,-1013,.95)):j=int(np.argmin(np.hypot(x-a,z-b)));t=C['t'][j];s.put('arch',x[j],z[j],math.atan2(t[0],t[1]),k,y=C['y'][j]-1.2,a='#c8744a',test=False)
    for nm,x0,z0,k in(('spire1',760,-1150,1.1),('spire2',1062,-1040,1.0),('spire3',845,-1068,1.0),('balanced',742,-1010,1.2),('spire1',1330,-900,.9),('spire3',1395,-690,.9),('balanced',1210,-1010,1.1),('spire2',560,-1090,.8),('balanced',690,-640,1.1),('spire3',500,-620,.8),('balanced',1420,-840,1.3)):s.put(nm,x0,z0,r.uniform(0,6),k,y=s.ground(x0,z0)-1,a=s.pick(WALLS['rock']),road=4)
    # the broken bridge: from the high plain over the road to a lonely rock
    for z0,n in((-989,6),):
        y=float(s.by['mesa']['y'][-1])
        for i in range(n):s.put('trestle',985,z0-i*10,PI/2,1,y=y,test=False)
        s.spots['broken']=(985,z0-n*10+5,y);s.put('gate2',985,z0+24,0,1,y=y-.1,b='#ffcb05',test=False)
    y=s.ground(985,-1184)
    for i in range(3):s.put('trestle',984,-1214-i*10,PI/2,1,y=y,test=False)
def desert(s):
    r=s.r;W=WALLS['west'];A=ACC['city'];E8='route8'
    def at(road,v,sd,off,nm,k=1,turn=0,**o):
        x,z,yaw,vv,j=next(s.along(road,5,sd,off,v,v+5));d=s.foot(nm)[3]*k;return s.put(nm,x-math.sin(yaw)*d,z-math.cos(yaw)*d,yaw+turn,k,y=o.pop('y',None),pad=o.pop('pad',True),slope=9,a=o.pop('a',s.pick(W)),b=o.pop('b',s.pick(A)),road=o.pop('road',2),**o)
    at(E8,520,1,20,'motel',a='#f2cfa4',b='#e0508a');at(E8,486,1,5,'motelsign',pad=False);at(E8,560,-1,12,'fuel',a='#e9ecef',b='#d8402f');at(E8,596,-1,4,'fuelsign',pad=False);at(E8,640,-1,14,'diner',a='#e9ecef',b='#d8402f');at(E8,455,-1,16,'garagep',.7) if 0 else None
    at(E8,704,-1,9,'dino',a='#86b562',b='#ff4fa0')
    for i,v in enumerate((690,712,734,756)):at(E8,v,1,18+i%2*6,'trailer',turn=.3-i*.2)
    at(E8,300,1,14,'wtank',1.2,pad=False);at(E8,930,-1,16,'wtank',1.2,pad=False)
    for v in(180,400,820,1010):at(E8,v,1 if v%400 else -1,9,f'poster{1+(v//10)%3}',1.0,pad=False)
    for i in range(7):x,z=820+i%4*52+r.uniform(-8,8),-190-(i//4)*62+r.uniform(-8,8);s.put('pump',x,z,.6,1,b='#d8402f',m=5)
    for x,z in((1030,-350),(1105,-345),(1180,-330),(1060,-430)):s.put('bigdish',x,z,2.2,1.25,pad=True,slope=9,road=3,a='#ffffff')
    for i,z in enumerate((-60,-24,120,156)):s.put('hangar',1585,z,PI/2,1,y=8,a=s.pick(WALLS['port']),b=s.pick(A),road=6)
    s.put('tower',1592,78,PI/2,1,y=8,a='#e9ecef',b='#d8402f',road=3)
    for x,z,yw in((1612,-104,1.2),(1606,-150,1.4),(1606,205,1.7),(1612,250,1.3)):s.put('plane',x,z,yw,.8,y=8,b=s.pick(ACC['boat']),road=4)
    s.put('sock',1668,-300,0,1.2,y=8,road=2);s.put('sock',1668,200,0,1.2,y=8,road=2)
    for z in range(-640,431,30):
        for x in(1630.5,1659.5):s.put('runl',x,z,0,1,y=8,test=False,keep=False)
def port(s):
    r=s.r;y=HY+.02;B=WALLS['box']
    def stack(x,z,yaw,n,small=False):
        for i in range(n):s.put('box20' if small else 'box40',x,z,yaw+r.uniform(-.015,.015),1,y=y+i*2.6,a=s.pick(B),test=i==0,road=1.5,m=-.05,keep=i==0,tag='stack' if i else None)
    # the yard with containers: lanes between them, wide enough to race through
    for a in range(3):
        for b in range(9):
            for e in(0,1):
                x=1032+a*62+e*14;z=1130+b*17.4
                if (a*5+b*3+e)%11==4:continue
                stack(x+7*0,z,0,[1,2,3,2,4,1,3,2][(a*3+b*5+e*2)%8]);stack(x,z+2.7,0,[2,3,1,3,2,1,2,4][(a*3+b*7+e)%8]) if (a+b)%3 else None
    # cranes and the ship on the south side
    for x in(1262,1330,1396):s.put('sts',x,1300,0,1,y=HY,b='#f0b01f',test=False)
    s.put('ship',1345,1349,PI/2,1,y=0,a='#2f5f8f',b='#c8402f',test=False);s.put('ship',1100,1352,PI/2,.9,y=0,a='#a83a2c',b='#c8402f',test=False)
    for x,z,yw,n in((1268,918,0,'hall'),(1306,918,0,'hall'),(1344,918,0,'hall'),(1382,918,0,'hall'),(1420,935,-PI/2,'shed2'),(1268,1068,PI,'hall'),(1306,1068,PI,'hall'),(1344,1072,PI,'shed2'),(1376,1072,PI,'shed2')):s.put(n,x,z,yw,1,y=y,a=s.pick(WALLS['port']),b=s.pick(ACC['port']),road=2,m=.5)
    for x,z in((1085,948),(1110,948),(1085,973),(1110,973),(1085,998),(1110,998),(1180,900),(1204,900)):s.put('tank',x,z,0,1.15,y=y,a='#dfe3e6',road=2)
    for x,z in((1140,955),(1163,955),(1186,955)):s.put('chimney',x,z,0,1,y=y,a='#b98a72',road=2)
    s.put('hall',1170,995,-PI/2,1.0,y=y,a='#8fa3b0',b='#f0b01f',road=2);s.put('hall',1062,1068,PI,1.0,y=y,a='#b55a45',b='#f0b01f',road=2);s.put('garagep',1175,1060,PI/2,.9,y=y,a='#9aa3ad',road=2)
    # a stunt park between the boxes: up a ramp, over containers, up another one and across the gap. Then a tunnel of boxes, a table to hop over, and ten barrels to bowl at
    def boxes(x,z,yw,n,h=0.):
        d=(math.sin(yw),math.cos(yw));c=(math.cos(yw),-math.sin(yw))
        for i in range(n):
            for e in(-1,0,1):s.put('box40',x+d[0]*(i+.5)*12.2+c[0]*e*2.46,z+d[1]*(i+.5)*12.2+c[1]*e*2.46,yw-PI/2,1,y=y+h,a=s.pick(WALLS['box']),test=False)
    def ramp(x,z,yw,h=0.,up=1):d=5.5;s.put('ramp',x+math.sin(yw)*d,z+math.cos(yw)*d,yw if up else yw+PI,1,y=y+h,a='#ffc21f',b='#45d0ff',test=False)
    ramp(1246,1252,PI/2,.24);boxes(1257,1252,PI/2,2);ramp(1270.4,1252,PI/2,2.6);boxes(1292,1252,PI/2,2);ramp(1316.4,1252,PI/2,.24,0);s.put('gate3',1233,1252,PI/2,1,y=y,test=False);s.spots['park']=(1281.4,1252,y+5.0,PI/2)
    ramp(1402,1282,PI,.24);boxes(1402,1271,PI,1);ramp(1402,1258.8,PI,.24,0)
    for x in(1290,1318,1346):s.put('tunnelbox',x,1180,0,1,y=y,a=s.pick(WALLS['box']),b=s.pick(WALLS['box']),test=False)
    s.block(LineString([(1212,1252),(1420,1252)]).buffer(6));s.block(LineString([(1402,1300),(1402,1200)]).buffer(5));s.block(LineString([(1262,1180),(1425,1180)]).buffer(3.5))
    for i in range(4):
        for k in range(i+1):s.put('barrel',1396+i*1.5,1180+(k-i/2)*1.7,0,1,y=y,b=s.pick(ACC['port']),test=False)
    for x,z,yw in((1260,1135,0),(1416,1140,.8),(1330,1136,.2),(1262,1215,PI/2),(1365,1225,.3)):stack(x,z,yw,1+r.randint(3))
    for i in range(30):x,z=r.uniform(1245,1435),r.uniform(1125,1285);s.put(s.pick(['tyres','cone','cone','barrel','pallet','tyres']),x,z,r.uniform(0,6),1,y=y,b=s.pick(ACC['port']),road=2,m=2)
    for i in range(16):x,z=r.uniform(1010,1440),r.uniform(890,1290);s.put(s.pick(['fork','pallet','barrel','barrel']),x,z,r.uniform(0,6),1,y=y,b=s.pick(ACC['port']),road=1.5,m=1)
    # light over the whole yard, trailers in a row, and more boxes
    for x,z in((1040,905),(1118,920),(1235,905),(1330,985),(1430,985),(1040,1020),(1130,1035),(1235,1020),(1062,1112),(1124,1112),(1186,1112),(1240,1112),(1330,1120),(1430,1122),(1240,1200),(1335,1212),(1440,1210),(1240,1290),(1366,1284),(1440,1290),(1120,1290),(1050,1290)):s.put('flood',x,z,0,1,y=y,road=2.5,m=.6)
    for i in range(7):s.put('trail',1262+i*5.2,975,PI/2,1,y=y,a=s.pick(B),road=2,m=.2)
    for i in range(6):s.put('trail',1362+i*5.2,1008,PI/2,1,y=y,a=s.pick(B),road=2,m=.2)
    for i in range(5):s.put('trail',1215,1140+i*5.4,0,1,y=y,a=s.pick(B),road=2,m=.2)
    for x,z,n in((1290,1218,3),(1303,1218,2),(1316,1218,4),(1290,1222,2),(1316,1222,3),(1350,1150,2),(1363,1150,3),(1376,1150,2),(1290,1148,3),(1303,1148,2)):stack(x,z,0,n)
    for x in range(993,1500,16):s.put('quay',x,1329,0,y=HY,test=False,keep=False)
    for z in range(873,1330,16):s.put('quay',1499,z,PI/2,y=HY,test=False,keep=False)
    for x in range(1000,1490,14):s.put('bollard',x,1327.4,0,y=y,test=False)
    for z in range(880,1325,14):s.put('bollard',1497.4,z,0,y=y,test=False)
    for i,z in enumerate((905,960,1015,1070,1150,1210)):s.put('trawler',1507,z,PI+(.04 if i%2 else -.03),1,y=0,a=s.pick(['#2f5f8f','#2f7d5b','#a83a2c']),b=s.pick(ACC['boat']),test=False)
    for x in(1040,1100,1160,1240,1300,1360,1420,1480):s.put('lampr',x,1313,PI,1.1,y=y,road=1)
    for z in(900,950,1000,1050,1150,1200,1250):s.put('lampr',1484,z,-PI/2,1.1,y=y,road=1)
def plain(s):
    """between the desert and the port: wind turbines, hay on the fields, a stop for lorries, and a yard with old planes"""
    r=np.random.RandomState(31);W=WALLS['west'];A=ACC['port']
    n=0
    for x,z in((1105,610),(1215,655),(1330,610),(1440,650),(1165,770),(1290,745),(1405,770),(1530,720),(1560,840),(1060,740)):
        for dx,dz in((0,0),(18,0),(-18,0),(0,18),(0,-18),(26,26),(-26,-26)):
            if s.put('windt',x+dx,z+dz,2.35,1,road=9,m=2,slope=14,b='#d8402f'):n+=1;break
    print('turbines',n)
    # the stop for lorries at the ring, where the road to the port begins
    def at(road,v,sd,off,nm,k=1,turn=0,**o):
        x,z,yaw,vv,j=next(s.along(road,5,sd,off,v,v+5));d=s.foot(nm)[3]*k;return s.put(nm,x-math.sin(yaw)*d,z-math.cos(yaw)*d,yaw+turn,k,y=o.pop('y',None),pad=o.pop('pad',True),slope=9,a=o.pop('a',s.pick(W)),b=o.pop('b',s.pick(A)),road=o.pop('road',2),**o)
    print('lorry stop',at('ring',2235,1,16,'fuel',a='#e9ecef',b='#2f7fb8'),at('ring',2275,1,18,'diner',a='#e9ecef',b='#d8402f'),at('ring',2255,1,5,'fuelsign',pad=False),at('ring',2320,1,20,'motel',a='#dfe8ee',b='#2f7fb8'),[bool(at('ring',2180-i*6,1,14,'trail',pad=False,turn=PI/2)) for i in range(5)],at('ring',2150,1,14,'wtank',1.1,pad=False))
    # hay on both sides of the roads: nothing stops you from driving through it
    h=0
    for road,a,b,sd in(('port',430,760,1),('port',180,420,-1),('ring',2420,2700,-1),('dustout',10,110,1),('dustout',10,110,-1),('farm',60,560,1),('village',380,640,-1)):
        for off in(9,19,29,39):
            for x,z,yaw,v,j in s.along(road,17,sd,off,a+off%4,b):
                if r.uniform()<.62 and s.put('hay',x+r.uniform(-2,2),z+r.uniform(-2,2),r.uniform(0,6),1,road=5,slope=2,m=.5):h+=1
    print('hay',h)
    for road,v,sd in(('port',470,1),('ring',2560,-1),('port',250,-1)):at(road,v,sd,52,'barn',1.1,a='#a83a2c',b='#ffffff')
    # planes that do not fly any more
    k=0
    for i in range(9):
        x,z=1545+(i%3)*42+r.uniform(-5,5),505+(i//3)*46+r.uniform(-5,5);k+=bool(s.put('plane',x,z,r.uniform(0,6),.82,b=s.pick(ACC['boat']),road=5,slope=4))
    print('planes',k)
def bridge(s):
    s.put('span',0,1440,0,1,y=0,test=False);s.spots['bridge']=(0,1440)
    nearroads(s,['cabinw','casa2'],'cape',1,60,380,70,8,WALLS['coast'],ACC['coast'],slope=9)
def wild(s):
    """woods, bushes, rocks and flowers"""
    r=s.r;M=lambda x,z:mix8(x,z);dt=lambda x,z:np.maximum(np.abs(x),np.where(z>0,z*.82,-z))
    n1=lambda x,z:sm(-.15,.35,fbm(71,150,x,z,3))
    out=lambda x,z:sm(425,470,dt(x,z))
    c=[]
    c.append(s.scatter(['giant'],900,(-1500,-760,-700,260),101,13,(.8,1.15),lambda x,z:M(x,z)[JUNGLE]*.9,7,LEAF['jungle'],smax=.7))
    c.append(s.scatter(['jtree','jtree','palm2','bamboo','jtree'],5200,(-1560,-820,-640,320),102,6.5,(.8,1.3),lambda x,z:M(x,z)[JUNGLE]*(.35+.65*n1(x,z)),4.5,LEAF['jungle'],smax=.8))
    c.append(s.scatter(['banana','fern','fern','banana','bush'],4200,(-1560,-820,-640,320),103,3.2,(.8,1.3),lambda x,z:M(x,z)[JUNGLE]*.62,2.2,LEAF['jungle'],smax=.9,keep=False))
    f=lambda x,z:sm(.35,.75,M(x,z)[SNOW])
    c.append(s.scatter(['fir1','fir2','fir3','fir1','fir2'],12000,(-1050,-1560,420,-700),104,5.6,(.8,1.35),lambda x,z:f(x,z)*(.10+.85*n1(x,z)),4.5,smax=.85,hmax=205))
    c.append(s.scatter(['snowrock'],500,(-1050,-1560,420,-700),105,6,(.7,1.8),lambda x,z:f(x,z)*.5,6,smax=1.1))
    g=lambda x,z:sm(620,380,np.hypot(x+640,z+640))*(1-f(x,z))*(1-M(x,z)[JUNGLE])*out(x,z)
    c.append(s.scatter(['fir4','tree1','fir4','tree3','tree2'],8000,(-1100,-1000,-330,-330),106,6,(.8,1.3),lambda x,z:g(x,z)*(.15+.85*n1(x,z)),5,LEAF['lake'],smax=.7))
    # woods all round the city and on the way to the coast, park like
    p=lambda x,z:(M(x,z)[CITY]*out(x,z)+M(x,z)[BRIDGE]+.5*M(x,z)[COAST]+.55*M(x,z)[HARBOUR]*sm(20,60,np.maximum(np.abs(x-1242)-258,np.abs(z-1097)-232)))
    c.append(s.scatter(['tree1','tree1','tree3','tree2','tree1'],17000,(-1500,-660,1000,1560),107,6.5,(.8,1.35),lambda x,z:p(x,z)*(.10+.9*n1(x,z)**1.5),5,LEAF['bridge']+LEAF['coast'][:2],smax=.6))
    c.append(s.scatter(['blossom'],1400,(-1300,300,900,1500),108,7,(.8,1.2),lambda x,z:p(x,z)*.45,4,bloom=BLOOM,smax=.5))
    c.append(s.scatter(['olive'],2600,(-1400,150,-420,1350),109,7.5,(.85,1.25),lambda x,z:sm(.2,.7,M(x,z)[COAST]+.5*M(x,z)[CITY]*sm(-400,-500,x))*sm(.0,.4,fbm(73,170,x,z,2)),4,smax=.6))
    c.append(s.scatter(['bush','bougain','bush','reeds'],6500,(-1560,-200,1100,1560),110,2.6,(.8,1.6),lambda x,z:p(x,z)*.42,2.2,LEAF['coast'],BLOOM,smax=.9,keep=False))
    c.append(s.scatter(['flowers'],3600,(-1450,-300,1000,1500),111,1.6,(.9,1.7),lambda x,z:p(x,z)*sm(.1,.5,fbm(75,60,x,z,2)),1.6,None,BLOOM,smax=.5,keep=False))
    # sand and cactuses, red rocks
    d=lambda x,z:np.maximum(M(x,z)[DESERT],0)*sm(1600,1560,x)
    c.append(s.scatter(['saguaro','saguaro','saguaro2','joshua','prickly'],2300,(560,-800,1600,760),112,7,(.8,1.4),lambda x,z:(d(x,z)*.8+M(x,z)[CANYON]*.32)*out(x,z),4,LEAF['cactus'],smax=.55))
    c.append(s.scatter(['prickly'],1000,(480,-1400,1600,760),113,4,(.7,1.5),lambda x,z:(d(x,z)*.6+M(x,z)[CANYON]*.62)*out(x,z),3,LEAF['cactus'],smax=.7))
    c.append(s.scatter(['tumble','rock1','deadtree'],1400,(480,-1400,1600,760),119,4,(.7,1.5),lambda x,z:(d(x,z)*.6+M(x,z)[CANYON]*.62)*out(x,z),3,wall=WALLS['rock'],smax=.7))
    # low and dry between them, thick in some places and thin in others
    q=lambda x,z:(d(x,z)+M(x,z)[CANYON]*.45)*out(x,z)*sm(-.15,.45,fbm(81,75,x,z,2))
    c.append(s.scatter(['sage','sage','sage','deadtree'],6500,(400,-1400,1600,760),121,2.6,(.7,1.7),lambda x,z:q(x,z)*.85,2.4,LEAF['sage'],smax=.6,keep=False))
    c.append(s.scatter(['dryg'],9000,(400,-1400,1600,760),122,1.2,(.8,1.7),lambda x,z:q(x,z)*.8,1.2,LEAF['straw'],smax=.6,keep=False))
    c.append(s.scatter(['pebble'],2600,(400,-1400,1600,760),123,2.6,(.6,1.8),lambda x,z:(d(x,z)*.5+M(x,z)[CANYON]*.5)*out(x,z),2.2,wall=WALLS['rock'],smax=.8,keep=False))
    c.append(s.scatter(['rock2','rock3','rock4','rock2'],1500,(330,-1480,1560,-300),114,8,(.7,1.6),lambda x,z:M(x,z)[CANYON]*.75,6,wall=WALLS['rock'],smax=1.3))
    c.append(s.scatter(['rock1','rock2','rock4'],1500,(-1650,-1200,-300,1560),115,6,(.6,1.3),lambda x,z:(1-f(x,z))*.35,5,wall=WALLS['grey'],smax=1.3))
    c.append(s.scatter(['palm','palm2'],1500,(-1680,300,-500,1560),116,7,(.8,1.15),lambda x,z:sm(60,30,sample(s.D,x,z)),4,LEAF['coast'],hmin=1.3,shore=9))
    c.append(s.scatter(['palm','palm2'],500,(400,520,900,1560),117,8,(.8,1.15),lambda x,z:sm(60,30,sample(s.D,x,z)),4,LEAF['coast'],hmin=1.3,shore=9))
    print('grown',c)
def roadside(s):
    r=s.r;R=s.by['ring'];x,z=R['line'].T;st=R['step'];n=len(x)
    def rails(road,far=.55,both=True):
        """guard rails where the ground falls away"""
        q=s.by[road];hw=q['w']/2
        for sd in(1,-1):
            for a,b,yaw,v,j in s.along(road,4,sd,1.15):
                if q['tunnel'][j]:continue
                y=q['y'][j];nx,nz=-math.sin(yaw),-math.cos(yaw);d=[y-s.ground(a+nx*e,b+nz*e) for e in(15,22)];br=q['bridge'][j]
                if road=='ring' and abs(a)<470 and b>1300:continue
                if (br or d[1]>6 and d[0]>2.6) and s.edge(np.array([a+nx*.6]),np.array([b+nz*.6]))[0]>.9:s.put('railg',a,b,yaw,1,y=y-.12,test=False,keep=False)
    for q in('ring','alp','canyon','port','vines','jungle','lake','bay','summit','village','mills','cape','light'):rails(q)
    for a,b,yaw,v,j in s.along('ring',48,1,1.6):
        if not R['bridge'][j] and not R['tunnel'][j]:s.put('post',a,b,yaw,y=R['y'][j]-.15,road=1.0,m=.1)
    for a,b,yaw,v,j in s.along('ring',48,-1,1.6):
        if not R['bridge'][j] and not R['tunnel'][j]:s.put('post',a,b,yaw,y=R['y'][j]-.15,road=1.0,m=.1)
    for road,a,b in(('ring',None,None),('bay',0,3000),('port',0,1010),('route8',0,320),('dock2',20,560),('dock1',20,500)):
        q=s.by[road]
        for sd in(1,-1):
            for k,(x0,z0,yaw,v,j) in enumerate(s.along(road,44,sd,1.9,(a or 0)+(22 if sd>0 else 0),b or 1e9)):
                if q['bridge'][j] or q['tunnel'][j]:continue
                m=mix8(np.array([x0]),np.array([z0]))[:,0]
                if road=='ring' and m[HARBOUR]+m[BRIDGE]+m[SNOW]*.7<.5:continue
                s.put('lampr',x0,z0,yaw,1,y=q['y'][j]-.15,road=1.2,m=.1)
    # poles with wires, signs that show the way
    for road,sd in(('farm',-1),('route8',-1),('lake',-1)):
        for x0,z0,yaw,v,j in s.along(road,38,sd,7):s.put('pole',x0,z0,yaw+PI/2,1,road=4)
    W=dict(ring=[]);names={COAST:'way1',CITY:'way2',HARBOUR:'way3',DESERT:'way4',CANYON:'way5',SNOW:'way6',JUNGLE:'way7',BRIDGE:'way8'}
    for road,a,b in(('alp',CITY,SNOW),('canyon',CITY,CANYON),('route8',CITY,DESERT),('port',CITY,HARBOUR),('vines',CITY,COAST),('jungle',CITY,JUNGLE),('lake',CITY,SNOW)):
        q=s.by[road];L=len(q['line'])*q['step']
        for x0,z0,yaw,v,j in s.along(road,5,-1,2.6,40,45):s.put(names[b],x0,z0,math.atan2(-q['t'][j][0],-q['t'][j][1]),1,y=q['y'][j]-.2,road=.7,m=0)
        for x0,z0,yaw,v,j in s.along(road,5,1,2.6,L-50,L-45):s.put(names[a],x0,z0,math.atan2(q['t'][j][0],q['t'][j][1]),1,y=q['y'][j]-.2,road=.7,m=0)
    s.put('mast',-560,-690,0,1.2,road=5);s.put('mast',760,650,0,1,road=5);s.put('mast',120,-1260,0,.9,road=5)
def everything(H,D,L,head):
    s=Site(H,D,L,head);s.dress=[]
    # the ground gives way to the ski jump
    J=head['jump']['deck'][0][2];jy=155.1-3.6;top=np.interp(Z+1128,[p[0] for p in J],[p[1] for p in J])+jy;w=sm(26,11,np.abs(X+330))*(Z<-1118)*(Z>-1224);H[:]=np.where(w>0,np.minimum(H,H*(1-w)+w*(top-2.2)),H)
    import fun
    for f in(city,water,coast,jungle,snow,canyon,desert,port,plain,bridge):f(s)
    fun.early(s);s.pads_in();roadside(s);wild(s);fun.late(s);return s
