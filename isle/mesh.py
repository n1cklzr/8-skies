"""THE ROADS AND PAVEMENTS AS SHAPES. Cuts the roads where they meet, rounds the corners, lays kerbs, zebra crossings and the tunnel.
Every corner carries: place, (metres across, metres along), kind of ground, half the width of the road"""
import numpy as np,shapely
from collections import defaultdict
from land import *
RING4,ROAD,STREET,LANE,DIRT,RUNWAY,PLAIN,SLABS,KERB,LOT,LAWN,ZEBRA,LINE,CONC,PROME,DECK,TUBE,PLANK,RINGT,RINGB,ROADB,LANEB=range(22)
OVER={RING4:RINGB,ROAD:ROADB,LANE:LANEB}  # on a bridge the edges do not crumble
KIND=dict(ring=RING4,road=ROAD,street=STREET,lane=LANE,dirt=DIRT,runway=RUNWAY)
TILE=240
class Bag:
    def __init__(s):s.t=defaultdict(lambda:[{},[],[]])
    def tri(s,p,uv,kind,hw,n=(0,1,0)):
        cx=sum(q[0] for q in p)/3;cz=sum(q[2] for q in p)/3;i=int((cx+E)//TILE);j=int((cz+E)//TILE);K,V,I=s.t[i,j];nn=n if isinstance(n[0],(tuple,list,np.ndarray)) else (n,n,n)
        for q,(u,v),m in zip(p,uv,nn):
            k=(round((q[0]+E-i*TILE)*128),round(q[1]*100),round((q[2]+E-j*TILE)*128),round(u*64),round(v*32),kind,round(hw*8),round(m[0]*126),round(m[1]*126),round(m[2]*126))
            if k not in K:K[k]=len(V);V.append(k)
            I.append(K[k])
    def quad(s,a,b,c,d,ua,ub,uc,ud,kind,hw=0,n=(0,1,0)):s.tri((a,b,c),(ua,ub,uc),kind,hw,n if not isinstance(n[0],(tuple,list)) else (n[0],n[1],n[2]));s.tri((a,c,d),(ua,uc,ud),kind,hw,n if not isinstance(n[0],(tuple,list)) else (n[0],n[2],n[3]))
def tris(poly):
    """a flat shape cut into triangles, all facing up"""
    if poly.is_empty:return
    for g in (poly.geoms if hasattr(poly,'geoms') else [poly]):
        if g.area<.02:continue
        a,b,c,d=g.bounds
        if max(c-a,d-b)>130:
            for i in range(int(a//120),int(c//120)+1):
                for j in range(int(b//120),int(d//120)+1):yield from tris(g.intersection(box(i*120,j*120,i*120+120,j*120+120)))
            continue
        for t in shapely.constrained_delaunay_triangles(g).geoms:
            c=list(t.exterior.coords)[:3];a=(c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[1][1]-c[0][1])*(c[2][0]-c[0][0]);yield c if a<0 else [c[0],c[2],c[1]]
def build(H,L):
    B=Bag();P=[r for r in L if r['kind']!='dirt'];ln={};poly={}
    for r in L:
        q=r['line'];ln[r['name']]=LineString(np.r_[q,q[:1]] if r['closed'] else q);poly[r['name']]=ln[r['name']].buffer(r['w']/2,cap_style='square' if r['kind']=='street' else 'flat',join_style='round')
    tree=cKDTree(np.concatenate([np.array(shapely.segmentize(ln[r['name']],1.5).coords) for r in P]));own=np.concatenate([np.full(len(shapely.segmentize(ln[r['name']],1.5).coords),i) for i,r in enumerate(P)]);ys=[]
    for r in P:
        g=shapely.segmentize(ln[r['name']],1.5);c=np.array(g.coords);s=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];n=len(r['line']);k=np.arange(n+(1 if r['closed'] else 0))*(s[-1]/(n if r['closed'] else n-1));ys.append(np.interp(s,k,np.r_[r['y'],r['y'][:1]] if r['closed'] else r['y']))
    ys=np.concatenate(ys);hw=np.array([r['w']/2 for r in P])[own]
    def Y(p):
        d,i=tree.query(p,k=40);w=np.exp(-np.maximum(0,d-hw[i])/1.2-d/60);return float((w*ys[i]).sum()/w.sum())
    # where roads meet
    J=[]
    for r in P:
        for e in('a','b'):
            if r.get('at_'+e) and r['at_'+e][0]!='runway':J.append(tuple(r['line'][0 if e=='a' else -1]))
    J+=[(a*STEP,b*STEP) for a in range(-3,4) for b in range(-3,4)];C=[]
    for p in J:
        for c in C:
            if min(math.hypot(p[0]-q[0],p[1]-q[1]) for q in c)<27:c.append(p);break
        else:C.append([p])
    cuts=defaultdict(list);zebra=[];pieces=[]
    for c in C:
        m=np.mean(c,axis=0);city=max(abs(m[0]),abs(m[1]))<LIM+2 and len(c)==1;rad=5 if city else 9;R=34 if city else 62;disc=Point(m).buffer(R,32);near=[r for r in P if poly[r['name']].distance(Point(m))<R*.4]
        loc={r['name']:poly[r['name']].intersection(disc) for r in near};U=unary_union(list(loc.values()));Z=U.buffer(rad,quad_segs=5).buffer(-rad,quad_segs=5).intersection(disc.buffer(-.5));fil=Z.difference(U.buffer(.01));keep=Z
        for r in near:
            o=unary_union([loc[k] for k in loc if k!=r['name']]);z=loc[r['name']].intersection(o);parts=[z]+[f for f in (fil.geoms if hasattr(fil,'geoms') else [fil]) if not f.is_empty and f.area>.05 and f.distance(loc[r['name']])<.05];pts=np.concatenate([shapely.get_coordinates(q) for q in parts if not q.is_empty] or [np.zeros((0,2))])
            if not len(pts):continue
            g=ln[r['name']];s=np.array([g.project(Point(p)) for p in pts]);T=g.length;s0=g.project(Point(m))
            if r['closed']:s=(s-s0+T/2)%T-T/2+s0
            a,b=s.min()-.4,s.max()+.4
            if not r['closed']:a=0 if a<1.5 else a;b=T if b>T-1.5 else b
            cuts[r['name']].append((a,b));lo=(max(0,a-70),a) ;hi=(b,min(T,b+70)) if not r['closed'] else (b,b+70)
            for u,v in(lo,hi):
                if v-u>.5:
                    if r['closed']:g2=LineString(np.r_[r['line'],r['line'],r['line'][:1]]);u2,v2=(u+T,v+T) if u<0 else (u,v);q=substring(g2,u2,v2)
                    else:q=substring(g,u,v)
                    keep=keep.difference(q.buffer(r['w']/2+.0,cap_style='flat').buffer(.001))
            if city and r['kind']=='street':
                for v,sg in((a,-1),(b,1)):
                    if 3<v<T-3:zebra.append((r,v,sg))
        g=[q for q in (keep.geoms if hasattr(keep,'geoms') else [keep]) if q.area>2];g=max(g,key=lambda q:q.area) if g else None
        if g is None:continue
        g=g.simplify(.02);pieces.append(g)
        for t in tris(g):
            v=[(x,Y((x,z)),z) for x,z in t];B.tri(v,[(0,0)]*3,PLAIN,0)
        # the ground beside it, except where a road goes on
        if not city or 1:
            co=np.array(g.exterior.coords);co=co if shapely.is_ccw(g.exterior) else co[::-1]
            for a,b in zip(co,co[1:]):
                mid=(a+b)/2;d=b-a;l=math.hypot(*d);n=np.array([d[1],-d[0]])/max(l,1e-6)
                if l<.05 or any(ln[r['name']].distance(Point(mid))<.25 for r in near) and l>5:continue
                ya,yb=Y(a),Y(b);p,q=a+n*1.7,b+n*1.7;B.quad((a[0],ya,a[1]),(b[0],yb,b[1]),(q[0],yb-.45,q[1]),(p[0],ya-.45,p[1]),(0,0),(0,l),(1.7,l),(1.7,0),PLAIN,0)
    # the roads between
    def mouth(r,c,y):
        for o in L:
            if o['name']==r['name'] or not poly[o['name']].contains(Point(c)):continue
            i=int(np.argmin(np.hypot(o['line'][:,0]-c[0],o['line'][:,1]-c[1])))
            if abs(o['y'][i]-y)<2.5:return True
        return False
    for r in L:
        T=ln[r['name']].length;n=len(r['line']);st=T/(n if r['closed'] else n-1);w=r['w']/2;kind=KIND[r['kind']];iv=sorted(cuts[r['name']]);f=lambda s,a:np.interp(s,np.arange(-1,n+2)*st,np.r_[a[-1:],a,a[:2]] if r['closed'] else np.r_[a[:1],a,a[-1:],a[-1:]][:n+3])
        run=[]
        if r['closed']:
            if not iv:run=[(0,T)]
            for (a,b),(c,d) in zip(iv,iv[1:]+[(iv[0][0]+T,0)] if iv else []):run.append((b,c))
        else:
            p=0
            for a,b in iv:
                if a-p>.5:run.append((p,a))
                p=max(p,b)
            if T-p>.5:run.append((p,T))
        dy=-.05 if kind==DIRT else 0
        for a,b in run:
            S=[a]+[k*st for k in range(int(a//st)+1,int(math.ceil(b/st))) if k*st-a>.6 and b-k*st>.6]+[b]
            if kind in(STREET,RUNWAY):k_=max(2,math.ceil((b-a)/40));S=[a+(b-a)*k/k_ for k in range(k_+1)]
            row=[]
            for s in S:
                q=s%T if r['closed'] else s;x,z,y=f(q,r['line'][:,0]),f(q,r['line'][:,1]),f(q,r['y'])+dy;t=np.array([f(q,r['t'][:,0]),f(q,r['t'][:,1])]);t/=np.hypot(*t);i=int(round(q/st))%n;row.append((x,y,z,-t[1],t[0],s,r['bridge'][min(i,n-1)],r['tunnel'][min(i,n-1)]))
            v0=(a//120)*120
            for p,q in zip(row,row[1:]):
                at=lambda k,o,d=0:(k[0]+k[3]*o,k[1]+d,k[2]+k[4]*o);br=p[6] and q[6];tu=p[7] or q[7];big=r['name']=='ring' and br and abs(p[0])<472 and p[2]>1300;va=(p[5]-v0)%960;vb=va+q[5]-p[5]
                B.quad(at(p,-w),at(p,w),at(q,w),at(q,-w),(-w,va),(w,va),(w,vb),(-w,vb),RINGT if tu else OVER.get(kind,kind) if br else kind,w)
                if big:
                    for e in(-1,1):Q=[at(p,e*w),at(p,e*8.35),at(q,e*8.35),at(q,e*w)];U=[(e*w,va),(e*8.35,va),(e*8.35,vb),(e*w,vb)];B.quad(*(Q if e>0 else Q[::-1]),*(U if e>0 else U[::-1]),CONC,w)
                elif tu:
                    k=12;A=[(8.6,0)]+[(math.cos(i/k*math.pi)*8.6,1.6+math.sin(i/k*math.pi)*6.8) for i in range(k+1)]+[(-8.6,0)];l=0
                    for e in(-1,1):Q=[at(p,e*w),at(p,e*8.6),at(q,e*8.6),at(q,e*w)];U=[(0,va),(1.1,va),(1.1,vb),(0,vb)];B.quad(*(Q if e>0 else Q[::-1]),*(U if e>0 else U[::-1]),CONC,w)
                    for (o1,h1),(o2,h2) in zip(A,A[1:]):
                        l2=l+math.hypot(o2-o1,h2-h1);nx,ny=(h1-h2),(o2-o1);nl=math.hypot(nx,ny);nx,ny=-nx/nl*-1,ny/nl;c=-((o1+o2)/2*nx+((h1+h2)/2-3)*ny);nx,ny=(nx,ny) if c>0 else (-nx,-ny);N=(p[3]*nx,ny,p[4]*nx);Q=[at(p,o1,h1),at(q,o1,h1),at(q,o2,h2),at(p,o2,h2)];U=[(l,va),(l,vb),(l2,vb),(l2,va)]
                        a_=np.array(Q[1])-Q[0];b_=np.array(Q[2])-Q[0];g=np.dot(np.cross(a_,b_),N);B.quad(*(Q if g>0 else Q[::-1]),*(U if g>0 else U[::-1]),TUBE,w,N);l=l2
                elif br:
                    for e in(-1,1):
                        # no kerb across the mouth of a side road
                        if any(mouth(r,(k[0]+k[3]*e*(w+.5)+(m[0]-k[0])*u,k[2]+k[4]*e*(w+.5)+(m[2]-k[2])*u),k[1]) for k,m in((p,q),) for u in(0,.5,1)):continue
                        Q=[at(p,e*w),at(p,e*(w+1)),at(q,e*(w+1)),at(q,e*w)];U=[(0,va),(1,va),(1,vb),(0,vb)];B.quad(*(Q if e>0 else Q[::-1]),*(U if e>0 else U[::-1]),CONC,w);Q=[at(p,e*(w+1)),at(p,e*(w+1),-1.5),at(q,e*(w+1),-1.5),at(q,e*(w+1))];U=[(0,va),(1.5,va),(1.5,vb),(0,vb)];B.quad(*(Q if e>0 else Q[::-1]),*(U if e>0 else U[::-1]),CONC,w,(p[3]*e,0,p[4]*e))
                    B.quad(at(p,w+1,-1.5),at(p,-w-1,-1.5),at(q,-w-1,-1.5),at(q,w+1,-1.5),(0,va),(9,va),(9,vb),(0,vb),CONC,w,(0,-1,0))
                elif kind!=STREET:
                    for e in(-1,1):Q=[at(p,e*w),at(p,e*(w+1.7),-.45),at(q,e*(w+1.7),-.45),at(q,e*w)];U=[(e*w,va),(e*(w+1.7),va),(e*(w+1.7),vb),(e*w,vb)];B.quad(*(Q if e>0 else Q[::-1]),*(U if e>0 else U[::-1]),kind,w)
    for r,v,sg in zebra:
        g=ln[r['name']];p=np.array(g.interpolate(v+sg*2.6).coords[0]);q=np.array(g.interpolate(v+sg*5.4).coords[0]);t=(q-p)/np.hypot(*(q-p));n=np.array([-t[1],t[0]]);w=6.6;y=CY+.012;P4=[p-n*w,p+n*w,q+n*w,q-n*w];U4=[(0,0),(13.2,0),(13.2,2.8),(0,2.8)];Q=[(c[0],y,c[1]) for c in P4];B.quad(*Q,*U4,ZEBRA)
        p=q+t*1.2;q=p+t*.45;s_=1 if sg<0 else -1;o=n*(s_*3.4);a_,b_=p+o,q+o;w=3.1;Q=[(c[0],y,c[1]) for c in(a_-n*w,a_+n*w,b_+n*w,b_-n*w)];B.quad(*Q,(0,0),(6.2,0),(6.2,.45),(0,.45),LINE)
    # pavements, yards, the promenade, the port
    allr=unary_union([poly[r['name']] for r in P]+pieces);pr=shapely.prepare(allr)
    def raised(area,inner,wide,top=.14,y=CY,walk=SLABS):
        g=area.difference(allr).buffer(-.02).simplify(.03)
        for q in(g.geoms if hasattr(g,'geoms') else [g]):
            if q.area<8:continue
            edge_=[q.exterior]+list(q.interiors)
            for ring_ in edge_:
                c=np.array(shapely.segmentize(ring_,60).coords);ccw=shapely.is_ccw(ring_);c=c if ccw==(ring_ is q.exterior) else c[::-1];l=0
                for a,b in zip(c,c[1:]):
                    d=b-a;k=math.hypot(*d)
                    if k<.01:continue
                    n=(d[1]/k,0,-d[0]/k);B.quad((a[0],y-.15,a[1]),(a[0],y+top,a[1]),(b[0],y+top,b[1]),(b[0],y-.15,b[1]),(-.29,l),(0,l),(0,l+k),(-.29,l+k),KERB,0,n);l=(l+k)%900
            k=q.buffer(-.32);
            for t in tris(q.difference(k)):B.tri([(x,y+top,z) for x,z in t],[(0,x+z) for x,z in t],KERB,0)
            if inner is None:
                for t in tris(k):B.tri([(x,y+top,z) for x,z in t],[(0,0)]*3,walk,0)
                continue
            i=q.buffer(-wide,join_style='mitre')
            for t in tris(k.difference(i)):B.tri([(x,y+top,z) for x,z in t],[(0,0)]*3,walk,0)
            for t in tris(i):B.tri([(x,y+top,z) for x,z in t],[(0,0)]*3,inner,0)
    import place
    for i in range(6):
        for j in range(6):cx,cz=i*120-300,j*120-300;raised(box(cx-60,cz-60,cx+60,cz+60),{'P':LAWN,'Q':PROME,'G':PLAIN}.get(place.PLAN[j][i],LOT),4.5)
    o=box(-372,-372,372,372).difference(box(-361,-361,361,361)).difference(box(-331,361,331,380));raised(o,None,0)
    raised(PROM.difference(box(-361,-361,361,361)),PROME,3.6);
    for area,y,kind in((PORT,HY-.012,CONC),(box(1572,-185,1633,285),7.985,CONC)):
        for t in tris(area.difference(allr.buffer(-.05)).simplify(.02)):B.tri([(x,y,z) for x,z in t],[(0,0)]*3,kind,0)
    for t in tris(PIER.difference(PROM)):B.tri([(x,CY+.14,z) for x,z in t],[(0,0)]*3,PLANK,0)
    c=[(120,520),(120,640),(212,640),(212,520)]
    for a,b in zip(c,c[1:]):d=(b[0]-a[0],b[1]-a[1]);k=math.hypot(*d);n=(-d[1]/k,0,d[0]/k);B.quad((a[0],CY-.6,a[1]),(b[0],CY-.6,b[1]),(b[0],CY+.14,b[1]),(a[0],CY+.14,a[1]),(0,0),(k,0),(k,.7),(0,.7),PLANK,0,n)
    return B,allr,pieces
