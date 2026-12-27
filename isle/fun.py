"""WHAT THERE IS TO DO on the island: jumps, speed cameras, fast stretches, bends to drift through, boards to smash, treasures and houses to buy.
Everything is chosen here and written down in the list of spots, so that the game only has to look it up."""
import math,heapq,numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon
from shapely.strtree import STRtree
import place
from place import *
region=lambda x,z:int(np.argmin([math.hypot(x-h[0],z-h[1])-h[2] for h in HUB]))
def on(s,road,at):
    """a spot on a road: x,z,y, the way it goes, half its width"""
    r=s.by[road];i=at/r['step'];n=len(r['line']);j=int(i)%n;k=(j+1)%n if r['closed'] else min(j+1,n-1);f=i-int(i);p=r['line'][j]*(1-f)+r['line'][k]*f;t=r['t'][j]*(1-f)+r['t'][k]*f;t=t/np.hypot(*t);return float(p[0]),float(p[1]),float(r['y'][j]*(1-f)+r['y'][k]*f),float(t[0]),float(t[1]),r['w']/2
# name, road, metres, direction, ramp, metres for one, two and three stars. In the list that comes out: place, direction, the stars, and for some where the run-up begins and how far before the edge one may take off
JUMPS=[('Windmill leap','village',419,1,'dirtramp',(60,115,155)),('Beach flight','hills',556,1,'dirtramp',(45,80,125)),('Cape hop','cape',72,1,'ramp',(40,70,115)),
 ('Forest dive','forest',391,1,'dirtramp',(65,115,175)),('East side','v6',300,1,'ramp',(45,75,125)),('Into the dust','dustout',56,1,'dirtramp',(35,60,95)),
 ('Avalanche','summit',681,-1,'ramp',(75,150,220)),('Hairpin cut','summit',401,-1,'ramp',(75,140,200)),
 ('Over the highway','west',34,-1,'ramp',(45,75,125)),('Red rim','mesa2',191,1,'dirtramp',(65,115,150)),('Old mine jump','mesa',170,-1,'dirtramp',(70,105,135)),
 ('River jump','falls',211,-1,'dirtramp',(60,105,155)),('Lost road','temple',210,1,'dirtramp',(50,95,130)),
 ('Runway rocket','runway',430,1,'ramp',(60,120,190)),('Dust bowl one','dust',390,1,'dirtramp',(45,80,125)),('Dust bowl two','dust',820,1,'dirtramp',(45,80,125)),
 ('Port entry','dock1',62,1,'ramp',(35,55,95)),('Dock two','dock2',60,1,'ramp',(35,55,95))]
CAMS=[('ring',430,(180,250,320)),('ring',1650,(170,230,290)),('ring',2620,(180,250,320)),('runway',800,(190,260,330)),('ring',3800,(170,230,290)),('ring',5560,(160,220,280)),('ring',6900,(170,230,300)),('ring',8300,(170,230,290)),
 ('h3',300,(140,180,230)),('bay',1330,(150,210,270)),('vines',560,(150,200,250)),('canyon',560,(150,200,250)),('port',560,(150,210,270)),('lake',420,(130,170,215))]
# kind, name, road, from, to, average speed or points for the stars
ZONES=[('v','Bridge sprint','ring',60,860,(160,215,270)),('v','Desert straight','ring',2380,3120,(160,215,270)),('v','Tunnel run','ring',4700,5240,(150,200,250)),('v','Sea front','ring',7960,8560,(145,195,245)),('v','Promenade','bay',980,1620,(130,175,220)),('v','Jungle road','jungle',260,900,(125,165,205)),('v','Red walls','canyon',330,860,(130,170,210)),('v','Farm road','port',120,900,(135,180,225)),
 ('d','Serpentines','summit',60,620,(2000,6500,15000)),('d','City hill','alp',90,610,(1500,6000,14000)),('d','White village','village',50,640,(2000,7000,15500)),('d','Mud and roots','falls',30,430,(1500,4500,10500)),('d','Round the docks','dock4',110,780,(2000,8000,18000)),('d','Dust and sand','dust',520,1180,(2000,7500,17500)),('d','Bay bends','bay',2050,2700,(2000,7500,17500)),('d','Vineyards','vines',680,1200,(1500,6000,14000)),('d','Mesa slide','mesa',40,560,(1500,6000,14000))]
HOMES=[('casa2','ring',8010,-1),('light','cape',300,1),('loft','dock4',470,1),('flatsB',None,0,0),('hangar','dishes',560,-1),('chaletx','lake',905,1),('lodge','jungle',640,-1),('saloon','canyon',905,1)]
def early(s):
    """before anything grows: ramps with a free way for the flight, houses for sale, a place to play in the port"""
    r=s.r;F=s.spots['fun']=dict(jumps=[],cams=[],zones=[],boards=[],chests=[],homes=[]);R=s.head['ramp']['deck'][0][2]
    bigs=[(s.poly(i[0],i[1],i[3],i[4],i[5]),i[0]) for i in s.items if s.head[i[0]]['solid'] and not s.head[i[0]].get('soft') and i[0] not in('span','portal')];tree=STRtree([b[0] for b in bigs])
    s.free=[]
    for name,road,at,sg,model,goal in JUMPS:
        x,z,y,tx,tz,w=on(s,road,at);tx*=sg;tz*=sg;half=5.5 if model=='ramp' else 4.;foot=5.5 if model=='ramp' else 9.;cx,cz=x-tx*half,z-tz*half;fx,fz=cx-tx*foot,cz-tz*foot;q=on(s,road,at-sg*(half+foot));base=q[2]-.04
        k=1. if model=='ramp' else 1.;s.put(model,cx,cz,math.atan2(tx,tz),k,y=base,a='#ffc21f' if model=='ramp' else ('#b0935f','#8f7a50','#8f8a80','#8a7a66','#c46a3c','#7d6240','#d8ae74','#8f7a5a')[region(x,z)],b='#ff3f7f' if model=='ramp' else None,test=False,keep=True)
        far=goal[2]*1.25+45;way=LineString([(x-tx*70,z-tz*70),(x+tx*far,z+tz*far)]).buffer(6,cap_style='flat');hit=sorted({bigs[i][1] for i in tree.query(LineString([(x+tx*3,z+tz*3),(x+tx*far*.8,z+tz*far*.8)]).buffer(4.5,cap_style='flat'),predicate='intersects')})
        if hit:
            cor=LineString([(x+tx*3,z+tz*3),(x+tx*far*.8,z+tz*far*.8)]).buffer(4.5,cap_style='flat');gone=[i for i in s.items if i[0].startswith(('casa','wind','shed','cabin','hut','chalet','stilts','palm','tree','fir','rock','snowrock','olive','cypress','giant','jtree','bamboo','saguaro','joshua','deadtree','barn','hay','boulder','blossom')) and cor.intersects(s.poly(i[0],i[1],i[3],i[4],i[5]))]
            for i in gone:s.items.remove(i)
            if gone:print('   gave way:',[i[0] for i in gone])
        s.block(way);s.free.append(way);F['jumps'].append([name,round(x,1),round(y,1),round(z,1),round(math.atan2(tx,tz),3),*goal]);print('jump',name.ljust(16),'region',region(x,z),'on the way:',hit)
    # two that nobody had to build
    J=s.spots['jump'];F['jumps'].append(['Ski jump',round(J[0],1),round(J[2] if len(J)>2 else 155,1),round(J[1],1),0,100,150,190,-330,-1228]);B=s.spots['broken'];F['jumps'].append(['Broken bridge',round(B[0],1),round(B[2],1),round(B[1],1),round(PI,3),45,75,115,*[round(q,1) for q in on(s,'mesa',len(s.by['mesa']['line'])*s.by['mesa']['step']-110)[:2]]])
    for name,road,a,v in[(None,*c[:2],c[2]) for c in CAMS]:
        x,z,y,tx,tz,w=on(s,road,a);px,pz=x-tz*(w+1.7),z+tx*(w+1.7);s.put('camera',px,pz,math.atan2(-tx,-tz)+.35,1.15,y=max(s.ground(px,pz),y-.6),test=False);F['cams'].append([road,round(x,1),round(y,1),round(z,1),round(tx,3),round(tz,3),w,*v])
    for z in ZONES:F['zones'].append([z[0],z[1],z[2],z[3],z[4],*z[5]])
    for i,(m,road,a,sd) in enumerate(HOMES):
        f=s.foot(m);best=None
        if road is None:x,z=s.spots['lots'][1];x+=14;z-=44;yaw=0.;y=CY+.14;s.put(m,x,z,yaw,1,y=y,a='#d8c2ae',b='#e0702f',test=False);best=(x,z,yaw,y)
        else:
            q=s.by[road];L=len(q['line'])*q['step']
            for d,sd in sorted(((d,e) for d in range(-420,421,6) for e in(sd,-sd)),key=lambda q:abs(q[0])+(60 if q[1]!=sd else 0)):
                if not 30<a+d<L-30:continue
                x,z,y0,tx,tz,w=on(s,road,a+d);nx,nz=-tz*sd,tx*sd;yaw=math.atan2(-nx,-nz);off=w+15+f[3];px,pz=x+nx*off,z+nz*off;yard=shapely.affinity.rotate(shapely.box(px-17,pz+f[2]-1,px+17,pz+f[3]+16),-math.degrees(-yaw),origin=(px,pz)) if False else Polygon([(px+u*math.cos(yaw)+v*math.sin(yaw),pz-u*math.sin(yaw)+v*math.cos(yaw)) for u,v in((-16,f[2]-1),(16,f[2]-1),(16,f[3]+13.5),(-16,f[3]+13.5))])
                if s.hits(yard):continue
                c=np.array(yard.exterior.coords)[:4];h=sample(s.H,c[:,0],c[:,1])
                P=np.array([yard.exterior.interpolate(t).coords[0] for t in np.arange(0,yard.exterior.length,2.5)]+[(yard.centroid.x,yard.centroid.y)])   # no road may touch the yard anywhere
                if s.edge(P[:,0],P[:,1]).min()<.8 or h.max()-h.min()>9 or h.min()<1.6:continue
                y=float(np.clip(h.mean(),y0-1.2,y0+1.6));s.pads.append((yard.buffer(1),y-.1));s.block(yard);wall=dict(casa2='#fbf4e6',light='#ffffff',loft='#3f8f86',hangar='#b9bfc4',chaletx='#c08c58',lodge='#c4aa7c',saloon='#e2bd6a')[m];s.put(m,px,pz,yaw,1,y=y,a=wall,b=dict(light='#d8402f',loft='#ff5fa8',chaletx='#2f7d5b',lodge='#2f8d7a',saloon='#a8321f').get(m,'#2f7fa8'),test=False,keep=False);best=(px,pz,yaw,y);break
        if not best:raise SystemExit('no room for home '+m)
        x,z,yaw,y=best;F['homes'].append([m,round(x,1),round(y,2),round(z,1),round(yaw,3),round(f[3],1),round(max(-f[0],f[1]),1)]);print('home',m,'region',region(x,z),[round(v) for v in best[:2]])
    # shelters by the road, where people wait for the bus or a taxi
    F['stops']=[];rr=np.random.RandomState(5);last=[]
    for rd in s.L:
        if rd['kind'] not in('ring','road'):continue
        L=len(rd['line'])*rd['step']
        for a in range(60,int(L)-60,24):
            x,z,y,tx,tz,w=on(s,rd['name'],a);i=int(a/rd['step'])%len(rd['line'])
            if rd['bridge'][i] or rd['tunnel'][i] or y<2.4 or any(math.hypot(q[0]-x,q[1]-z)<430 for q in last):continue
            y1=on(s,rd['name'],a-12)[2];y2=on(s,rd['name'],a+12)[2]
            if abs(y2-y1)>1.3:continue
            for sd in((1,-1) if rr.randint(2) else (-1,1)):
                nx,nz=-tz*sd,tx*sd;px,pz=x+nx*(w+2.5),z+nz*(w+2.5);yaw=math.atan2(-nx,-nz);h=s.ground(px,pz)
                if abs(h-y)>2.2 or max(abs(px),abs(pz))<400:continue
                e=[q for q in s.L if q is not rd and np.hypot(q['line'][:,0]-px,q['line'][:,1]-pz).min()<q['w']/2+7]
                if e or not s.put('stop',px,pz,yaw,1,y=y-.03,road=.9,b='#ffcb05'):continue
                s.pads.append((s.poly('stop',px,pz,yaw,1,1.4),y-.08));last.append((x,z));F['stops'].append([round(px,1),round(y-.03,2),round(pz,1),round(yaw,3),rd['name'],round(a),sd]);break
    print('shelters',len(F['stops']))
    # the stunt park in the port
    k=s.spots['park'];F['jumps'].append(['Container hop',round(k[0],1),round(k[2],1),round(k[1],1),round(k[3],3),35,70,110,1190,1252,46])
def late(s):
    """when all is standing: boards and treasures in places one can really get to"""
    F=s.spots['fun'];r=np.random.RandomState(88);n=N;P=[];
    for i in s.items:
        m=s.head[i[0]]
        if m['solid'] and not m.get('soft') and i[0] not in('span','portal','railc'):P.append(s.poly(i[0],i[1],i[3],i[4],i[5],1.6))
    # where a car can go from the roads, on a grid of six metres
    ok=np.ones((n,n),bool)
    for p in P:
        x0,z0,x1,z1=p.bounds;a0,a1=int((x0+E)//G),int((x1+E)//G)+2;b0,b1=int((z0+E)//G),int((z1+E)//G)+2;gx,gz=X[b0:b1,a0:a1],Z[b0:b1,a0:a1]
        if gx.size:ok[b0:b1,a0:a1]&=~shapely.contains_xy(p,gx,gz)
    H=s.H;ok&=H>.5;gy,gx=np.gradient(H,G);steep=np.hypot(gx,gy);ok&=steep<.62;ed=s.edge(X,Z);seen=(ed<0)&ok;front=list(zip(*np.where(seen)))
    while front:
        nxt=[]
        for b,a in front:
            for db,da in((1,0),(-1,0),(0,1),(0,-1)):
                q,w=b+db,a+da
                if 0<=q<n and 0<=w<n and ok[q,w] and not seen[q,w] and abs(H[q,w]-H[b,a])<3.6:seen[q,w]=True;nxt.append((q,w))
        front=nxt
    tree=STRtree(P);free=lambda x,z,d:len(tree.query(Point(x,z),predicate='dwithin',distance=d))==0;flight=shapely.union_all(s.free);dist=lambda l,x,z:min([math.hypot(q[0]-x,q[1]-z) for q in l] or [1e9])
    reg=np.argmin(np.stack([np.hypot(X-h[0],Z-h[1])-h[2] for h in HUB]),0);want={k:np.where(seen&(reg==k)&(s.D>18)) for k in range(8)}
    lamps=[(i[1],i[3]) for i in s.items if not s.head[i[0]]['solid'] or s.head[i[0]].get('soft')];soft=cKDTree(np.array(lamps))
    def seek(kind,k,many,lo,hi,gap,room,others):
        l=F[kind];made=0;b,a=want[k];e=ed[b,a];good=np.where((e>lo)&(e<hi))[0];r.shuffle(good)
        for g in (gap,gap*.7,gap*.45):
            for i in good:
                if made>=many:return made
                x=float(X[0,a[i]]+r.uniform(-1.5,1.5));z=float(Z[b[i],0]+r.uniform(-1.5,1.5))
                if dist(l,x,z)<g or dist(others,x,z)<45 or not free(x,z,room) or steep[b[i],a[i]]>.3 or flight.distance(Point(x,z))<9:continue
                if kind=='boards':
                    if soft.query([x,z])[0]<2.2:continue
                    d,j=s.tree.query([x,z]);q=s.RP[j]
                    # a straight way from the road
                    if len(tree.query(LineString([(x,z),tuple(q)]).buffer(.3),predicate='intersects')):continue
                    if abs(s.ground(*q)-s.ground(x,z))>7:continue
                    yaw=math.atan2(q[0]-x,q[1]-z)+r.uniform(-.35,.35);y=place_y(s,x,z);s.put('smash',x,z,yaw,1,y=y-.08,test=False);l.append([round(x,1),round(z,1)])
                else:l.append([round(x,1),round(z,1)])
                made+=1
        return made
    def place_y(s,x,z):
        for p,y in PLATES:
            if p.contains(Point(x,z)):return y+(.14 if y>4 else 0)
        return CY+.14 if max(abs(x),abs(z))<371 else s.ground(x,z)
    a=[seek('boards',k,6,5.5,30,120,4.2,[]) for k in range(8)];b=[seek('chests',k,6 if k not in(CITY,JUNGLE) else 7,26 if k!=CITY else 14,150,120,3.4,F['boards']) for k in range(8)];print('boards',a,sum(a),'chests',b,sum(b),'one can reach',round(100*seen.sum()/(s.D>0).sum()),'% of the land')
