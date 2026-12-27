"""THE BUILDING KIT: tools for modelling everything that stands on the island of 8 Skies.
Metres. x to the right, y up, z towards you: the front of a house looks along +z. Every model is made three times:
L=0 from close by, L=1 from a distance, L=2 from far away. A material has a colour, a kind (what the surface looks like up close) and may take
one of the two colours that each copy brings along (A: walls, B: doors, shutters, awnings)."""
import math,random,sys,os
import numpy as np
pi=math.pi;TAU=pi*2
# kinds of surface, known to the shader in props.js
PLAIN,GLOW,GLASS,FACADE,SHINY,TILE,WOOD,BRICK,STONE,LEAF,RIB,SHOP,SNOW,ROCK,SIGN,WATER,THATCH=range(17)
MAT={};DATA=(GLASS,FACADE,SHOP,SIGN);SIGNS=[]      # DATA: these carry numbers where others have a colour
def mat(name,col,kind=PLAIN,slot=0):
    c=col.lstrip('#');MAT[name]=([int(c[i:i+2],16) for i in(0,2,4)],kind,slot);return name
for a in(('wall','#ffffff',PLAIN,1),('wall2','#e9e6df',PLAIN,1),('accent','#ffffff',PLAIN,2),('accentd','#c9c9c9',PLAIN,2),('accwood','#ffffff',WOOD,2),('white','#f6f4ee'),('cream','#efe6d2'),('grey','#a9adb2'),('dark','#2b2f36'),('black','#15171b'),
 ('concrete','#b9b6ad'),('plinth','#cfc7b6',STONE),('stone','#c9bda4',STONE),('stoned','#9a917f',STONE),('greystone','#9b9fa6',STONE),('brick','#b5654a',BRICK),('brickt','#ffffff',BRICK,1),('tile','#c8663f',TILE),('tiled','#a84f34',TILE),('slate','#5a6470',TILE),('tilet','#ffffff',TILE,2),
 ('wood','#a5754a',WOOD),('woodd','#6b4630',WOOD),('woodl','#cfa877',WOOD),('woodt','#ffffff',WOOD,1),('plank','#8d6b4c',WOOD),('glass','#3a5468',GLASS),('glassd','#26343f',GLASS),('shop','#ffffff',SHOP),('iron','#2d3138',SHINY),('steel','#aab1ba',SHINY),('chrome','#dfe4ea',SHINY),('gold','#e0b04a',SHINY),('red','#d23a2e'),('redm','#c8372d',SHINY),('yellow','#f4b821'),('blue','#2a6fc0'),('bluem','#2f73c4',SHINY),
 ('dome','#2f73c4',SHINY),('lamp','#ffe6b0',GLOW),('neona','#ffffff',GLOW,1),('neonb','#ffffff',GLOW,2),('hot','#ff9a3c',GLOW),('warm','#ffdf9a',GLOW),('cool','#bfe9ff',GLOW),('greenl','#4be07a',GLOW),('redl','#ff4336',GLOW),
 ('leaf','#5b9a45',LEAF),('leafd','#3f7a3a',LEAF),('leafl','#7fb552',LEAF),('leaft','#ffffff',LEAF,1),('olive','#8fa377',LEAF),('cypress','#3c6b41',LEAF),('palm','#4f9a47',LEAF),('palmd','#7d8a3f',LEAF),('jungle','#2f8248',LEAF),('junglel','#58a84f',LEAF),('pine','#2c6350',LEAF),('pined','#23503f',LEAF),('bloom','#e0468f',LEAF),('bloomt','#ffffff',LEAF,2),
 ('bark','#7a5b43',WOOD),('barkd','#5b4130',WOOD),('barkl','#a08a6c',WOOD),('snow','#f5f9ff',SNOW),('ice','#bfe3f5',SHINY),('rock','#8d8f94',ROCK),('rockt','#ffffff',ROCK,1),('sand','#e8cf98'),('soil','#6b4a35'),('rib','#ffffff',RIB,1),('ribd','#c4c9ce',RIB),('ribr','#b04a3a',RIB),('thatch','#c9a765',THATCH),('canvas','#ffffff',PLAIN,2),('canvasw','#fbf7ee'),('rubber','#1b1c1f'),('water','#3fb6c9',WATER),
 ('facade','#ffffff',FACADE,1),('facade2','#ffffff',FACADE,2),('board','#ffffff',SIGN)):mat(*a)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
def norm(a):l=math.sqrt(a[0]**2+a[1]**2+a[2]**2) or 1;return (a[0]/l,a[1]/l,a[2]/l)
class Mesh:
    def __init__(s,name,L=0,seed=1):
        s.name,s.L=name,L;s.T=[];s.st=[np.eye(4)];s.solid=[];s.meta={};s.r=random.Random(seed);s.aok=None;s.glows=[];s.decks=[]
    # ---- where the next things go
    def at(s,x=0,y=0,z=0,yaw=0,k=1,pitch=0,roll=0):
        """with m.at(2,0,1,yaw): what is made inside is moved and turned"""
        c,n=math.cos(yaw),math.sin(yaw);A=np.eye(4);R=np.array([[c,0,n],[0,1,0],[-n,0,c]])
        if pitch:q,w=math.cos(pitch),math.sin(pitch);R=R@np.array([[1,0,0],[0,q,-w],[0,w,q]])
        if roll:q,w=math.cos(roll),math.sin(roll);R=R@np.array([[q,-w,0],[w,q,0],[0,0,1]])
        A[:3,:3]=R*k;A[:3,3]=(x,y,z);return _In(s,A)
    def p(s,q):M=s.st[-1];return (M[0,0]*q[0]+M[0,1]*q[1]+M[0,2]*q[2]+M[0,3],M[1,0]*q[0]+M[1,1]*q[1]+M[1,2]*q[2]+M[1,3],M[2,0]*q[0]+M[2,1]*q[1]+M[2,2]*q[2]+M[2,3])
    def d(s,q):M=s.st[-1];return norm((M[0,0]*q[0]+M[0,1]*q[1]+M[0,2]*q[2],M[1,0]*q[0]+M[1,1]*q[1]+M[1,2]*q[2],M[2,0]*q[0]+M[2,1]*q[1]+M[2,2]*q[2]))
    def tri(s,a,b,c,m,n=None,ao=None,uv=None):
        P=[s.p(a),s.p(b),s.p(c)];f=cross(sub(P[1],P[0]),sub(P[2],P[0]))
        if f[0]**2+f[1]**2+f[2]**2<1e-12:return
        N=[s.d(q) for q in n] if n else [norm(f)]*3
        if uv is None and MAT[m][1] in DATA:uv=s.look([a,b,c],m)
        s.T.append((P,N,m,ao if ao is not None else s.aok,uv))
    def look(s,p,m):
        """windows and shops: where in the pane every corner lies, and a number that belongs to this pane at every distance"""
        d=norm(sub(p[1],p[0]));f=norm(cross(sub(p[1],p[0]),sub(p[2],p[0])));e=cross(f,d);U=[sum((q[i]-p[0][i])*d[i] for i in range(3)) for q in p];V=[sum((q[i]-p[0][i])*e[i] for i in range(3)) for q in p];a,b,c,g=min(U),max(U),min(V),max(V)
        k=[sum(s.p(q)[i] for q in p)/len(p) for i in range(3)];w=norm(cross(sub(s.p(p[1]),s.p(p[0])),sub(s.p(p[2]),s.p(p[0]))));t=sum(k[i]*w[i] for i in range(3));k=[round((k[i]-t*w[i])*4) for i in range(3)];r=(k[0]*7349+k[1]*1291+k[2]*3851+round(w[0]*3)*77+round(w[2]*3)*131)%251
        return (r,[(round((u-a)/(b-a or 1)*255),round((v-c)/(g-c or 1)*255)) for u,v in zip(U,V)])
    def poly(s,p,m,n=None,ao=None,uv=None):
        if uv is None and MAT[m][1] in DATA:uv=s.look(p,m)
        if len(p)==4 and ao is None and s.aok is None:
            P=[s.p(q) for q in p];f=cross(sub(P[2],P[0]),sub(P[3],P[1]))
            if f[0]**2+f[1]**2+f[2]**2<1e-12:return
            if min(math.dist(P[i],P[(i+1)%4]) for i in range(4))>1e-5:s.T.append((P,[s.d(q) for q in n] if n else [norm(f)]*4,m,None,uv));return
        for i in range(1,len(p)-1):s.tri(p[0],p[i],p[i+1],m,(n[0],n[i],n[i+1]) if n else None,(ao[0],ao[i],ao[i+1]) if isinstance(ao,(list,tuple)) else ao,uv and (uv[0],[uv[1][0],uv[1][i],uv[1][i+1]]))
    def quad(s,a,b,c,d,m,n=None,ao=None,uv=None):s.poly((a,b,c,d),m,n,ao,uv)
    def facade(s,W,H,bays,floors,style=0,m='facade',x=0,y=0,z=0,nr=0):
        """a tall wall full of windows, drawn by the shader. style 0 plain windows, 1 long bands, 2 all glass, 3 tall and narrow, 4 large panes"""
        r=style+8*(nr%31);s.quad((x-W/2,y,z),(x+W/2,y,z),(x+W/2,y+H,z),(x-W/2,y+H,z),m,None,1,(r,[(0,0),(bays,0),(bays,floors),(0,floors)]))
    def sign(s,x,y,z,w,h,text,both=False,**st):
        """a board with a name on it, centred on x, standing on y"""
        k=(text,tuple(sorted(st.items())),round(w/h,3))
        if k not in SIGNS:SIGNS.append(k)
        r=SIGNS.index(k);U=(r,[(0,0),(255,0),(255,255),(0,255)]);s.quad((x-w/2,y,z),(x+w/2,y,z),(x+w/2,y+h,z),(x-w/2,y+h,z),'board',None,1,U)
        if both:s.quad((x+w/2,y,z-both),(x-w/2,y,z-both),(x-w/2,y+h,z-both),(x+w/2,y+h,z-both),'board',None,1,U)
    def two(s,a,b,c,d,m):s.quad(a,b,c,d,m);s.quad(a,d,c,b,m)
    # ---- solid shapes
    def box(s,x,y,z,w,h,d,m,top=None,skip='',bev=0,bottom=False):
        """stands on y, centred on x and z. skip: sides left out (f b l r t)"""
        a,b,c,e=x-w/2,x+w/2,z-d/2,z+d/2;t=y+h;top=top or m
        if bev and s.L==0:
            q=bev
            for (x0,z0,x1,z1,k) in((a+q,e,b-q,e,'f'),(b,e-q,b,c+q,'r'),(b-q,c,a+q,c,'b'),(a,c+q,a,e-q,'l')):
                if k in skip:continue
                s.quad((x0,y,z0),(x1,y,z1),(x1,t-q,z1),(x0,t-q,z0),m)
                nx,nz=(z0-z1),(x1-x0);l=math.hypot(nx,nz);nx,nz=-nx/l*q,-nz/l*q;ix,iz=(0,-1) if k=='f' else (0,1) if k=='b' else (-1,0) if k=='r' else (1,0)
                if 't' not in skip:s.quad((x0,t-q,z0),(x1,t-q,z1),(x1+ix*q,t,z1+iz*q),(x0+ix*q,t,z0+iz*q),top)
            for (x0,z0,x1,z1) in((b-q,e,b,e-q),(b,c+q,b-q,c),(a+q,c,a,c+q),(a,e-q,a+q,e)):s.quad((x0,y,z0),(x1,y,z1),(x1,t-q,z1),(x0,t-q,z0),m)
            if 't' not in skip:
                s.quad((a+q,t,e-q),(b-q,t,e-q),(b-q,t,c+q),(a+q,t,c+q),top)
                for (X,Z,i,j) in((b,e,-1,-1),(b,c,-1,1),(a,c,1,1),(a,e,1,-1)):
                    p1,p2,p3=(X+i*q,t-q,Z),(X,t-q,Z+j*q),(X+i*q,t,Z+j*q);s.tri(*((p1,p2,p3) if i*j>0 else (p2,p1,p3)),top)
        else:
            if 'f' not in skip:s.quad((a,y,e),(b,y,e),(b,t,e),(a,t,e),m)
            if 'b' not in skip:s.quad((b,y,c),(a,y,c),(a,t,c),(b,t,c),m)
            if 'r' not in skip:s.quad((b,y,e),(b,y,c),(b,t,c),(b,t,e),m)
            if 'l' not in skip:s.quad((a,y,c),(a,y,e),(a,t,e),(a,t,c),m)
            if 't' not in skip:s.quad((a,t,e),(b,t,e),(b,t,c),(a,t,c),top)
        if bottom:s.quad((a,y,c),(b,y,c),(b,y,e),(a,y,e),m)
    def prism(s,o,y0,y1,m,top=None,bottom=False):
        """an outline (x,z) seen from above, pulled up"""
        A=sum(o[i][0]*o[(i+1)%len(o)][1]-o[(i+1)%len(o)][0]*o[i][1] for i in range(len(o)))
        if A>0:o=o[::-1]
        n=len(o)
        for i in range(n):a,b=o[i],o[(i+1)%n];s.quad((a[0],y0,a[1]),(b[0],y0,b[1]),(b[0],y1,b[1]),(a[0],y1,a[1]),m)
        if top!=0:
            for t in ears(o):s.tri(*[(o[i][0],y1,o[i][1]) for i in t],top or m)
        if bottom:
            for t in ears(o):s.tri(*[(o[i][0],y0,o[i][1]) for i in t[::-1]],m)
    def slab(s,o,z0,z1,m,side=None,back=True):
        """an outline (x,y) seen from the front, pulled from z0 to z1"""
        A=sum(o[i][0]*o[(i+1)%len(o)][1]-o[(i+1)%len(o)][0]*o[i][1] for i in range(len(o)))
        if A<0:o=o[::-1]
        if z1<z0:z0,z1=z1,z0
        n=len(o);E=ears(o)
        for t in E:s.tri(*[(o[i][0],o[i][1],z1) for i in t],m)
        if back:
            for t in E:s.tri(*[(o[i][0],o[i][1],z0) for i in t[::-1]],m)
        for i in range(n):a,b=o[i],o[(i+1)%n];s.quad((b[0],b[1],z1),(a[0],a[1],z1),(a[0],a[1],z0),(b[0],b[1],z0),side or m)
    def lathe(s,pr,seg,m,x=0,y=0,z=0,arc=None,flat=False,squash=1,ao=None):
        """turned on a lathe: (radius, height) from bottom to top, round and smooth"""
        a0,a1=arc or (0,TAU);n=len(pr);N=[]
        for i in range(n):
            a,b=pr[max(0,i-1)],pr[min(n-1,i+1)];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy) or 1;N.append((dy/l,-dx/l))
        for k in range(seg):
            u,v=a0+(a1-a0)*k/seg,a0+(a1-a0)*(k+1)/seg;cu,su,cv,sv=math.sin(u),math.cos(u),math.sin(v),math.cos(v)
            for i in range(n-1):
                (r0,h0),(r1,h1)=pr[i],pr[i+1];e0,e1=N[i],N[i+1]
                if flat or (i and False):e0=e1=None
                A,B,C,D=(x+cu*r0,y+h0,z+su*r0*squash),(x+cv*r0,y+h0,z+sv*r0*squash),(x+cv*r1,y+h1,z+sv*r1*squash),(x+cu*r1,y+h1,z+su*r1*squash)
                nn=None if flat else ((cu*e0[0],e0[1],su*e0[0]),(cv*e0[0],e0[1],sv*e0[0]),(cv*e1[0],e1[1],sv*e1[0]),(cu*e1[0],e1[1],su*e1[0]))
                if r0<1e-4:s.tri(A,C,D,m,nn and (nn[0],nn[2],nn[3]),ao)
                elif r1<1e-4:s.tri(A,B,C,m,nn and nn[:3],ao)
                else:s.quad(A,B,C,D,m,nn,ao)
    def cyl(s,x,y,z,r,h,m,seg=10,r2=None,cap=True,top=None):
        """a round post; the edge at the top is sharp"""
        r2=r if r2 is None else r2;s.lathe([(r,0),(r2,h)],seg,m,x,y,z)
        if cap and r2>.001:s.poly([(x+math.sin(k/seg*TAU)*r2,y+h,z+math.cos(k/seg*TAU)*r2) for k in range(seg)],top or m)
    def tube(s,pts,r,m,sides=5,closed=False):
        """a rod along a line of points"""
        n=len(pts);R=[]
        for i,p in enumerate(pts):
            a=pts[(i-1)%n] if closed else pts[max(0,i-1)];b=pts[(i+1)%n] if closed else pts[min(n-1,i+1)];d=norm(sub(b,a));u=norm(cross(d,(0,1,0) if abs(d[1])<.95 else (1,0,0)));v=cross(d,u);k=r[i] if isinstance(r,(list,tuple)) else r
            R.append([((p[0]+(u[0]*math.cos(t/sides*TAU)+v[0]*math.sin(t/sides*TAU))*k,p[1]+(u[1]*math.cos(t/sides*TAU)+v[1]*math.sin(t/sides*TAU))*k,p[2]+(u[2]*math.cos(t/sides*TAU)+v[2]*math.sin(t/sides*TAU))*k),tuple(u[e]*math.cos(t/sides*TAU)+v[e]*math.sin(t/sides*TAU) for e in range(3))) for t in range(sides)])
        for i in range(n if closed else n-1):
            A,B=R[i],R[(i+1)%n]
            for t in range(sides):w=(t+1)%sides;s.quad(A[w][0],A[t][0],B[t][0],B[w][0],m,(A[w][1],A[t][1],B[t][1],B[w][1]))
    def ball(s,x,y,z,r,m,seg=10,rows=6,sq=1,ao=None):
        s.lathe([(math.sin(i/rows*pi)*r,-math.cos(i/rows*pi)*r*sq) for i in range(rows+1)],seg,m,x,y,z,ao=ao)
    def done(s):return s
class _In:
    def __init__(s,m,A):s.m,s.A=m,A
    def __enter__(s):s.m.st.append(s.m.st[-1]@s.A);return s.m
    def __exit__(s,*a):s.m.st.pop()
def ears(o):
    """cuts any outline without holes into triangles, counter-clockwise ones"""
    I=list(range(len(o)));T=[];A=sum(o[i][0]*o[(i+1)%len(o)][1]-o[(i+1)%len(o)][0]*o[i][1] for i in range(len(o)));sg=1 if A>0 else -1
    def ar(a,b,c):return ((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*sg
    g=0
    while len(I)>3 and g<9999:
        g+=1
        for k in range(len(I)):
            i,j,l=I[k-1],I[k],I[(k+1)%len(I)];a,b,c=o[i],o[j],o[l]
            if ar(a,b,c)<=1e-9:continue
            if any(q not in(i,j,l) and ar(a,b,o[q])>=-1e-9 and ar(b,c,o[q])>=-1e-9 and ar(c,a,o[q])>=-1e-9 for q in I):continue
            T.append((i,j,l));I.pop(k);break
        else:break
    if len(I)==3:T.append(tuple(I))
    return T
# ================================================================= PARTS OF HOUSES
def span(a,b,step):
    n=max(1,round((b-a)/step));return [a+(b-a)*i/n for i in range(n+1)]
def wall(m,W,H,holes=(),mt='wall',x0=None,y0=0,z=0,deep=.16,plinth=0,pm='plinth',grid=2.4):
    """a wall that looks along +z with openings cut into it. holes: dicts with x (middle), y, w, h, k (what fills it) and more for that"""
    x0=-W/2 if x0 is None else x0;H_=[]
    for h in holes:H_.append({'x':0,'y':1,'w':1,'h':1.4,'k':'win',**h})
    if m.L==2:
        m.quad((x0,y0,z),(x0+W,y0,z),(x0+W,y0+H,z),(x0,y0+H,z),mt)
        for h in H_:
            q=FILL_FAR.get(h['k'],'glass')
            if q:a,b,c,d=h['x']-h['w']/2,h['x']+h['w']/2,h['y'],h['y']+h['h'];m.quad((a,c,z+.05),(b,c,z+.05),(b,d,z+.05),(a,d,z+.05),h.get('far',q))
        return
    X=sorted({x0,x0+W,*[round(q,4) for h in H_ for q in(h['x']-h['w']/2,h['x']+h['w']/2)]});Y=sorted({y0,y0+H,*([plinth] if plinth else []),*[round(q,4) for h in H_ for q in(h['y'],h['y']+h['h'])],*[round(h['y']+h['h']-h['w']/2,4) for h in H_ if h.get('arch')]})
    if m.L==0:
        X=sorted({q for a,b in zip(X,X[1:]) for q in span(a,b,grid)});Y=sorted({q for a,b in zip(Y,Y[1:]) for q in span(a,b,grid)})
    inside=lambda a,b:next((h for h in H_ if h['x']-h['w']/2-1e-4<a<h['x']+h['w']/2+1e-4 and h['y']-1e-4<b<h['y']+h['h']+1e-4),None)
    # neighbouring fields without an opening become one again
    for j in range(len(Y)-1):
        i=0
        while i<len(X)-1:
            a,b,c,d=X[i],X[i+1],Y[j],Y[j+1];h=inside((a+b)/2,(c+d)/2)
            if not h:m.quad((a,c,z),(b,c,z),(b,d,z),(a,d,z),pm if plinth and d<=plinth+1e-4 else mt)
            i+=1
    for h in H_:
        a,b,c,d=h['x']-h['w']/2,h['x']+h['w']/2,h['y'],h['y']+h['h'];q=h.get('deep',deep)
        if h.get('arch'):
            r=h['w']/2;n=8 if m.L==0 else 4;A=[(h['x']+math.cos(t/n*pi)*r,d-r+math.sin(t/n*pi)*r) for t in range(n+1)]     # from right to left over the top
            for i in range(n):
                p,k=A[i],A[i+1];X_=b if (p[0]+k[0])/2>h['x'] else a;m.tri((p[0],p[1],z),(X_,d,z),(k[0],k[1],z),mt) if True else 0
            m.tri((b,d-r,z),(b,d,z),(A[0][0],A[0][1],z),mt);m.tri((A[n//2][0],A[n//2][1],z),(b,d,z),(h['x'],d,z),mt);m.tri((h['x'],d,z),(a,d,z),(A[n//2][0],A[n//2][1],z),mt)
            for i in range(n):p,k=A[i],A[i+1];m.quad((p[0],p[1],z-q),(p[0],p[1],z),(k[0],k[1],z),(k[0],k[1],z-q),h.get('rev',mt))
            m.quad((a,c,z),(a,c,z-q),(a,d-r,z-q),(a,d-r,z),h.get('rev',mt));m.quad((b,c,z-q),(b,c,z),(b,d-r,z),(b,d-r,z-q),h.get('rev',mt));m.quad((a,c,z-q),(a,c,z),(b,c,z),(b,c,z-q),h.get('sillm',mt))
        else:
            R=h.get('rev',mt);m.quad((a,c,z),(a,c,z-q),(a,d,z-q),(a,d,z),R);m.quad((b,c,z-q),(b,c,z),(b,d,z),(b,d,z-q),R);m.quad((a,d,z-q),(b,d,z-q),(b,d,z),(a,d,z),R)
            if c>y0+.01:m.quad((a,c,z),(b,c,z),(b,c,z-q),(a,c,z-q),R)
        with m.at(h['x'],c,z-q):FILL[h['k']](m,h['w'],h['h'],q,h)
def frame(m,w,h,t,d,mt,z=0,arch=False):
    """a frame round an opening, t wide and d deep, in front of z"""
    if arch:
        r=w/2;n=8 if m.L==0 else 4;out=[(-w/2,0)]+[(-math.cos(i/n*pi)*r,h-r+math.sin(i/n*pi)*r) for i in range(n+1)]+[(w/2,0)];inn=[(-w/2+t,0)]+[(-math.cos(i/n*pi)*(r-t),h-r+math.sin(i/n*pi)*(r-t)) for i in range(n+1)]+[(w/2-t,0)]
        for i in range(len(out)-1):a,b,c,e=out[i],out[i+1],inn[i+1],inn[i];m.quad((a[0],a[1],z+d),(e[0],e[1],z+d),(c[0],c[1],z+d),(b[0],b[1],z+d),mt);m.quad((e[0],e[1],z+d),(e[0],e[1],z),(c[0],c[1],z),(c[0],c[1],z+d),mt)
        m.box(0,0,z+d/2,w-2*t,t,d,mt,skip='blr');return
    a,b=w/2,w/2-t
    m.quad((-a,0,z+d),(a,0,z+d),(b,t,z+d),(-b,t,z+d),mt);m.quad((a,0,z+d),(a,h,z+d),(b,h-t,z+d),(b,t,z+d),mt);m.quad((a,h,z+d),(-a,h,z+d),(-b,h-t,z+d),(b,h-t,z+d),mt);m.quad((-a,h,z+d),(-a,0,z+d),(-b,t,z+d),(-b,h-t,z+d),mt)
    if m.L==0:m.quad((-b,t,z+d),(b,t,z+d),(b,t,z),(-b,t,z),mt);m.quad((-b,t,z),(-b,h-t,z),(-b,h-t,z+d),(-b,t,z+d),mt);m.quad((b,t,z+d),(b,h-t,z+d),(b,h-t,z),(b,t,z),mt)
def window(m,w,h,q,o):
    """glass in a frame with bars, a sill, and shutters if wanted"""
    A=o.get('arch');g=o.get('glass','glass');f=o.get('frame','white')
    if A:
        r=w/2;n=8 if m.L==0 else 4;m.poly([(-w/2,0,.02),(w/2,0,.02)]+[(math.cos(i/n*pi)*r,h-r+math.sin(i/n*pi)*r,.02) for i in range(n+1)],g)
    else:m.quad((-w/2,0,.02),(w/2,0,.02),(w/2,h,.02),(-w/2,h,.02),g)
    if m.L==0:
        frame(m,w,h,.07,.07,f,.02,A)
        for i in range(1,o.get('nx',2)):x=-w/2+w*i/o.get('nx',2);m.box(x,0,.045,.045,h-(w/2*.1 if A else 0),.05,f,skip='tb')
        for i in range(1,o.get('ny',2)):y=h*i/o.get('ny',2);m.box(0,y-.02,.045,w,.04,.05,f,skip='lrb')
        if o.get('sill',1):m.box(0,-.09,q+.05,w+.24,.09,.26,o.get('sillm','white'),skip='b')
    s=o.get('shut')
    if s and m.L<2:
        sw=w*.5
        for e in(-1,1):
            x=e*(w/2+sw/2+.03)
            if m.L==0:
                with m.at(x,0,q+.012,e*-.0):
                    m.box(0,-.02,.03,sw,h+.04,.05,'accentd' if s==2 else 'accent',skip='b')
                    for i in range(int(h/.16)):m.box(0,.09+i*.155,.062,sw-.16,.10,.018,'accentd',skip='bt')
            else:m.quad((x-sw/2,0,q+.04),(x+sw/2,0,q+.04),(x+sw/2,h,q+.04),(x-sw/2,h,q+.04),'accent')
    if o.get('box') and m.L==0:
        m.box(0,-.30,q+.17,w*.96,.22,.24,'wood',skip='b')
        for i in range(7):m.ball(-w*.42+w*.84*i/6,-.04+m.r.random()*.05,q+.2+m.r.random()*.05,.13+m.r.random()*.04,o['box'] if i%2 else 'leaf',5,3,ao=.95)
def door(m,w,h,q,o):
    c=o.get('col','accwood');A=o.get('arch')
    if A:r=w/2;n=8 if m.L==0 else 4;m.poly([(-w/2,0,.03),(w/2,0,.03)]+[(math.cos(i/n*pi)*r,h-r+math.sin(i/n*pi)*r,.03) for i in range(n+1)],c)
    else:m.quad((-w/2,0,.03),(w/2,0,.03),(w/2,h,.03),(-w/2,h,.03),c)
    if m.L:return
    frame(m,w,h,.09,.09,o.get('frame','white'),.03,A);k=o.get('leaves',1)
    for i in range(k):
        W=(w-.2)/k;x=-w/2+.1+W*(i+.5)
        for y0,y1 in((.12,h*.42),(h*.48,h*(.72 if A else .92))):
            if o.get('light') and y0>.2:m.box(x,y0,.05,W-.2,y1-y0,.03,'glassd',skip='b')
            else:m.box(x,y0,.045,W-.2,y1-y0,.03,'accentd' if c.startswith('acc') else c,skip='b')
        m.box(x+(W/2-.07)*(1 if i==0 and k>1 else -1 if k>1 else 1),h*.44,.07,.05,.05,.09,'gold')
    if o.get('step',1):m.box(0,-.16,q+.25,w+.5,.17,.62,o.get('stepm','stone'),skip='b')
def shopwin(m,w,h,q,o):
    """a shop: a lit room behind glass, with thin bars"""
    m.quad((-w/2,0,.02),(w/2,0,.02),(w/2,h,.02),(-w/2,h,.02),'shop',ao=0. if o.get('room') else None)       # room: somebody lives here, no shelves
    if m.L==0:
        frame(m,w,h,.08,.08,o.get('frame','dark'),.02);n=max(1,round(w/1.5))
        for i in range(1,n):m.box(-w/2+w*i/n,0,.05,.055,h,.06,o.get('frame','dark'),skip='tb')
        m.box(0,h*.80,.05,w,.05,.06,o.get('frame','dark'),skip='lr')
def hole(m,w,h,q,o):
    if o.get('back','dark'):m.quad((-w/2,0,.01),(w/2,0,.01),(w/2,h,.01),(-w/2,h,.01),o.get('back','dark'))
def garage(m,w,h,q,o):
    c=o.get('col','accent');m.quad((-w/2,0,.02),(w/2,0,.02),(w/2,h,.02),(-w/2,h,.02),c)
    if m.L==0:
        n=max(3,round(h/.55))
        for i in range(n):m.box(0,h*i/n+.03,.035,w-.12,h/n-.06,.05,c,skip='b')
        frame(m,w,h,.09,.10,'white',.02)
FILL=dict(win=window,door=door,shop=shopwin,hole=hole,garage=garage,none=lambda *a:None);FILL_FAR=dict(win='glass',door='accent',shop='shop',hole='dark',garage='accent',none=None)
def body(m,w,d,h,f=(),b=(),l=(),r=(),y=0,mt='wall',plinth=0,**k):
    """four walls round a rectangle. f, b, l, r: the openings in the front, back, left and right wall"""
    with m.at(0,y,0):
        with m.at(0,0,d/2):wall(m,w,h,f,mt,plinth=plinth,**k)
        with m.at(0,0,-d/2,pi):wall(m,w,h,b,mt,plinth=plinth,**k)
        with m.at(w/2,0,0,pi/2):wall(m,d,h,r,mt,plinth=plinth,**k)
        with m.at(-w/2,0,0,-pi/2):wall(m,d,h,l,mt,plinth=plinth,**k)
def foot(m,w,d,mt='plinth',deep=3,out=.06):
    """goes down into the ground, so that a house may stand on a slope"""
    m.box(0,-deep,0,w+out*2,deep+.02,d+out*2,mt,skip='')
def row(n,W,y,w,h,k='win',x=0,**o):
    """n equal openings side by side"""
    return [dict(x=x-W/2+W*(i+.5)/n,y=y,w=w,h=h,k=k,**o) for i in range(n)]
def flat(m,w,d,y,mt='wall',floor='cream',h=.55,t=.22,cap='white'):
    """a flat roof behind a low wall"""
    m.quad((-w/2,y,d/2),(w/2,y,d/2),(w/2,y,-d/2),(-w/2,y,-d/2),floor)
    if m.L==2:h*=.8
    for x,z,W,D in((0,d/2-t/2,w,t),(0,-d/2+t/2,w,t),(w/2-t/2,0,t,d-2*t),(-w/2+t/2,0,t,d-2*t)):m.box(x,y,z,W,h,D,mt,cap)
    if m.L==0 and cap:
        for x,z,W,D in((0,d/2-t/2,w+.1,t+.12),(0,-d/2+t/2,w+.1,t+.12),(w/2-t/2,0,t+.12,d-2*t),(-w/2+t/2,0,t+.12,d-2*t)):m.box(x,y+h,z,W,.08,D,cap,bottom=True)
def gable(m,w,d,y,h,mt='tile',over=.45,t=.16,wallm='wall',end='white',along='x',cut=True):
    """a roof with two sides; the ridge runs along x (or z)"""
    if along=='z':
        with m.at(0,0,0,pi/2):return gable(m,d,w,y,h,mt,over,t,wallm,end,'x',cut)
    k=h/(d/2);ez=d/2+over;ey=y-over*k;X=w/2+(over if cut else 0);N=8 if m.L==0 else 1
    for sg in(1,-1):
        for i in range(N if m.L==0 else 1):
            a,b=-X+2*X*i/(N if m.L==0 else 1),-X+2*X*(i+1)/(N if m.L==0 else 1);p=[(a,ey+t,ez*sg),(b,ey+t,ez*sg),(b,y+h+t,0),(a,y+h+t,0)];m.poly(p if sg>0 else p[::-1],mt)
        if m.L<2:
            m.poly([(-X,ey,ez*sg),(X,ey,ez*sg),(X,ey+t,ez*sg),(-X,ey+t,ez*sg)][::sg],end);m.poly([(-X,ey,ez*sg),(-X,y+h,0),(X,y+h,0),(X,ey,ez*sg)][::sg],'woodd')
            for e in(1,-1):m.poly([(e*X,ey,ez*sg),(e*X,y+h,0),(e*X,y+h+t,0),(e*X,ey+t,ez*sg)][::-sg*e],end)
    if wallm:
        for e in(1,-1):
            q=[(e*w/2,y,d/2),(e*w/2,y,-d/2),(e*w/2,y+h,0)];m.poly(q[::e],wallm)
    if m.L==0:
        n=max(3,round(X*2/.55))
        for i in range(n):x=-X+2*X*(i+.5)/n;m.box(x,y+h+t-.05,0,X*2/n+.04,.14,.24,mt,skip='b')
def hip(m,w,d,y,h,mt='tile',over=.5,t=.16,end='white',ridge=None):
    """a roof that slopes on all four sides"""
    W,D=w/2+over,d/2+over;k=h/(d/2);ey=y-over*k*.6;R=max(0,(w-d)/2) if ridge is None else ridge;T=y+h+t
    n=6 if m.L==0 else 1
    for sg in(1,-1):
        p=[(-W*sg,ey+t,D*sg),(W*sg,ey+t,D*sg),(R*sg,T,0),(-R*sg,T,0)]
        for i in range(n):
            u,v=i/n,(i+1)/n;L=lambda a,b,q:tuple(a[e]+(b[e]-a[e])*q for e in range(3));m.quad(L(p[0],p[1],u),L(p[0],p[1],v),L(p[3],p[2],v),L(p[3],p[2],u),mt)
        m.tri((W*sg,ey+t,D*sg),(W*sg,ey+t,-D*sg),(R*sg,T,0),mt)
        if m.L<2:
            m.quad((-W*sg,ey,D*sg),(W*sg,ey,D*sg),(W*sg,ey+t,D*sg),(-W*sg,ey+t,D*sg),end);m.quad((W*sg,ey,D*sg),(W*sg,ey,-D*sg),(W*sg,ey+t,-D*sg),(W*sg,ey+t,D*sg),end)
    if m.L<2:m.quad((-W,ey,-D),(W,ey,-D),(W,ey,D),(-W,ey,D),'woodd')
    if m.L==0:
        for sg in(1,-1):
            for e in(1,-1):m.tube([(e*R,T,0),(e*W,ey+t,D*sg)],.10,mt,4)
        if R>.1:m.tube([(-R,T,0),(R,T,0)],.11,mt,4)
def rail(m,a,b,h=1.0,mt='iron',gap=.16,top=None,y=0):
    """a railing from (x,z) to (x,z)"""
    if m.L==2:return
    L=math.hypot(b[0]-a[0],b[1]-a[1]);yaw=math.atan2(-(b[1]-a[1]),b[0]-a[0])
    with m.at((a[0]+b[0])/2,y,(a[1]+b[1])/2,yaw):
        m.box(0,h-.05,0,L+.04,.05,.07,top or mt,bottom=True)
        if m.L==0:
            m.box(0,.08,0,L,.035,.04,mt,bottom=True);n=max(2,round(L/gap))
            for i in range(n+1):x=-L/2+L*i/n;q=.045 if i in(0,n) else .022;m.box(x,0 if i in(0,n) else .1,0,q,h-.05,q,mt,skip='t')
        else:
            for y2 in(.3,.6):m.box(0,y2*h,0,L,.03,.03,mt)
def balcony(m,x,y,z,w,d=1.1,mt='wall',rm='iron',h=1.0,plants=None):
    """stands out from a wall that looks along +z"""
    m.box(x,y-.16,z+d/2,w,.16,d,mt,'cream',skip='b',bottom=True)
    if m.L==0:
        for e in(-1,1):m.slab([(0,0),(0,-.45),(.5,0)],-.05,.05,mt) if 0 else m.box(x+e*(w/2-.25),y-.42,z+.16,.14,.27,.32,mt)
    if m.L==2:m.quad((x-w/2,y,z+d),(x+w/2,y,z+d),(x+w/2,y+h*.7,z+d),(x-w/2,y+h*.7,z+d),rm if rm!='iron' else 'grey') if rm!='iron' else None;return
    a,b,c=x-w/2+.05,x+w/2-.05,z+d-.05;rail(m,(a,c),(b,c),h,rm,y=y);rail(m,(a,z+.02),(a,c),h,rm,y=y);rail(m,(b,c),(b,z+.02),h,rm,y=y)
    if plants and m.L==0:
        for i in range(int(w/.42)):u=a+.2+i*.42;m.ball(u,y+.18+m.r.random()*.12,c-.16,.17+m.r.random()*.06,plants if i%2 else 'leaf',5,3,ao=.95)
def awning(m,x,y,z,w,d=1.3,drop=.55,a='accent',b='canvasw',n=None):
    """striped cloth over a shop"""
    n=n or max(3,round(w/.45));n=n if m.L==0 else (n if m.L==1 else 1)
    for i in range(n):
        u,v=x-w/2+w*i/n,x-w/2+w*(i+1)/n;c=a if i%2==0 else b;m.quad((u,y-drop,z+d),(v,y-drop,z+d),(v,y,z+.02),(u,y,z+.02),c)
        if m.L<2:m.quad((u,y-.03,z+.02),(v,y-.03,z+.02),(v,y-drop-.03,z+d),(u,y-drop-.03,z+d),c);m.quad((u,y-drop-.24,z+d),(v,y-drop-.24,z+d),(v,y-drop,z+d),(u,y-drop,z+d),c);m.quad((v,y-drop-.24,z+d-.01),(u,y-drop-.24,z+d-.01),(u,y-drop,z+d-.01),(v,y-drop,z+d-.01),c)
    if m.L==0:
        for e in(-1,1):m.tri(*[(x+e*w/2,y,z+.02),(x+e*w/2,y-drop,z+d),(x+e*w/2,y-drop,z+.02)][::1 if e>0 else -1],a);m.tube([(x+e*(w/2-.05),y-drop-.02,z+d-.03),(x+e*(w/2-.05),y-drop-.02,z)],.02,'iron',4)
def stairs(m,x,y,z,w,n,up=.18,run=.29,mt='stone',yaw=0):
    """n steps that climb away from +z"""
    with m.at(x,y,z,yaw):
        if m.L==2:m.slab([(0,0)],0,0,mt) if 0 else m.quad((-w/2,0,0),(w/2,0,0),(w/2,n*up,-n*run),(-w/2,n*up,-n*run),mt);return
        for i in range(n):
            a,b=i*up,(i+1)*up;z0=-i*run;m.quad((-w/2,a,z0),(w/2,a,z0),(w/2,b,z0),(-w/2,b,z0),mt);m.quad((-w/2,b,z0),(w/2,b,z0),(w/2,b,z0-run),(-w/2,b,z0-run),mt)
            for e in(1,-1):m.poly([(e*w/2,-.0,z0),(e*w/2,-.0,z0-run),(e*w/2,b,z0-run),(e*w/2,b,z0)][::e],mt)
def dome(m,x,y,z,r,mt='dome',sq=1,seg=None,cross_=False):
    seg=seg or (20,12,8)[m.L];n=(7,4,3)[m.L];m.lathe([(math.cos(i/n*pi/2)*r,math.sin(i/n*pi/2)*r*sq) for i in range(n+1)],seg,mt,x,y,z)
    if cross_ and m.L<2:m.box(x,y+r*sq,z,.09,.9,.09,'white');m.box(x,y+r*sq+.5,z,.5,.09,.09,'white')
def ac(m,x,y,z):
    """a cooling unit on a roof or wall"""
    m.box(x,y,z,.9,.62,.42,'white',bev=.03)
    if m.L==0:m.poly([(x-.13+math.sin(i/10*TAU)*.23,y+.31+math.cos(i/10*TAU)*.23,z+.215) for i in range(10,0,-1)],'dark');m.box(x+.31,y+.1,z+.215,.16,.42,.01,'grey',skip='b')
def leaves(m,x,y,z,r,n,mt='leaf',size=.5,sq=1,inner=.55,mt2=None,seed=None,droop=0,up=-.35,core=True):
    """a crown of leaves: many small tufts on a ball, soft light as if it were one round thing. Darker inside"""
    R=random.Random(seed or m.r.randrange(1<<30))
    if m.L==2:
        rows=3;m.lathe([(math.sin(i/rows*pi)*r*1.03,-math.cos(i/rows*pi)*r*sq*(1.,1.5)[0<i<rows]) for i in range(rows+1)],6,mt,x,y,z,ao=.9);return
    k=(1,.45)[m.L];n=max(8,int(n*k));size*=(1,1.55)[m.L]
    S=8 if m.L==0 else 6;rows=5 if m.L==0 else 4
    for i in range(rows if core else 0):
        for j in range(S):
            q=[]
            for a,b in((i,j),(i,j+1),(i+1,j+1),(i+1,j)):t=a/rows*pi;f=b/S*TAU;q.append((math.sin(t)*math.sin(f),-math.cos(t),math.sin(t)*math.cos(f)))
            P=[(x+u*r*.74,y+v*r*.74*sq,z+w*r*.74) for u,v,w in q];ao=[.42+.38*(v*.5+.5) for u,v,w in q]
            if i==0:m.poly([P[0],P[2],P[3]],mt,[q[0],q[2],q[3]],[ao[0],ao[2],ao[3]])
            elif i==rows-1:m.poly(P[:3],mt,q[:3],ao[:3])
            else:m.quad(*P,mt,q,ao)
    for i in range(n):
        u=1-(i+.5)/n*(1-up) if up>-1 else 0;f=i*2.39996+R.random()*.7;c=math.sqrt(max(0,1-u*u));d=(c*math.sin(f),u,c*math.cos(f));e=r*(.72+R.random()*.34);o=(x+d[0]*e,y+d[1]*e*sq-droop*c*c,z+d[2]*e)
        # a tuft: a bent star of pointed leaves lying on the ball
        t=norm(cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0)));b=cross(d,t);w=R.random()*TAU;h=size*(.75+R.random()*.6);pts=(5,3)[m.L];tilt=.35+R.random()*.35;mm=mt2 if mt2 and R.random()<.35 else mt;bright=.78+.26*(d[1]*.5+.5)+R.random()*.06
        for j in range(pts):
            a=w+j/pts*TAU;D=[t[q]*math.cos(a)+b[q]*math.sin(a) for q in range(3)];E=[t[q]*math.cos(a+1.57)+b[q]*math.sin(a+1.57) for q in range(3)];hw=h*.30
            tip=tuple(o[q]+D[q]*h+d[q]*h*tilt*(.5+.5*((j*7)%3)/2)-(0,h*.18,0)[q] for q in range(3));m1=tuple(o[q]+D[q]*h*.5+E[q]*hw+d[q]*h*tilt*.55 for q in range(3));m2=tuple(o[q]+D[q]*h*.5-E[q]*hw+d[q]*h*tilt*.55 for q in range(3));n_=[norm(tuple(d[q]+D[q]*.35 for q in range(3))) for _ in(0,)][0]
            m.tri(o,m2,m1,mm,(d,n_,n_),(bright*.80,bright*.95,bright*.95));m.tri(m1,m2,tip,mm,(n_,n_,n_),(bright*.95,bright*.95,min(1,bright*1.12)))
def frond(m,x,y,z,yaw,L,w,rise,fall,mt='palm',n=8,ao=(.62,1)):
    """one long leaf of a palm: a bent rib with leaflets on both sides"""
    c,s=math.sin(yaw),math.cos(yaw);P=[]
    N=n if m.L==0 else 4 if m.L==1 else 2
    for i in range(N+1):t=i/N;P.append((x+c*L*t*(1-.10*t),y+rise*math.sin(min(1,t*1.25)*pi*.5)-fall*t*t,z+s*L*t*(1-.10*t)))
    W=lambda t:w*max(.16,math.sin(min(1,t*.98+.14)*pi)**.7)
    for i in range(N):
        a,b=P[i],P[i+1];ta,tb=i/N,(i+1)/N;ga=ao[0]+(ao[1]-ao[0])*ta;gb=ao[0]+(ao[1]-ao[0])*tb
        for e in(1,-1):
            sx,sz=s*e,-c*e;dn=.38;nn=norm((sx*.45,1,sz*.45))
            if m.L==0:
                # leaflets that touch each other at the rib and end in points which hang a little
                q=2
                for k in range(q):
                    u0,u1=k/q,(k+1)/q;t=ta+(tb-ta)*(u0+u1)/2;A=tuple(a[j]+(b[j]-a[j])*u0 for j in range(3));B=tuple(a[j]+(b[j]-a[j])*u1 for j in range(3));ww=W(t);O=lambda f,g,h:(A[0]*(1-f)+B[0]*f+sx*ww*g+c*ww*h,A[1]*(1-f)+B[1]*f-ww*dn*g*g,A[2]*(1-f)+B[2]*f+sz*ww*g+s*ww*h)
                    M1,M2,T=O(0,.55,.26),O(1,.55,.20),O(.6,1.0,.56);g1=ga*.86;p=[A,B,M2,M1] if e>0 else [B,A,M1,M2];m.quad(*p,mt,(nn,)*4,[g1,g1,gb,gb]);p=(M1,M2,T) if e>0 else (M2,M1,T);m.tri(*p,mt,(nn,)*3,(gb,gb,min(1,gb*1.06)))
            else:
                wa,wb=W(ta)*.86,W(tb)*.86;p=[a,b,(b[0]+sx*wb,b[1]-wb*dn,b[2]+sz*wb),(a[0]+sx*wa,a[1]-wa*dn,a[2]+sz*wa)];g=[ga*.9,gb*.9,gb,ga]
                if e<0:p=p[::-1];g=g[::-1]
                m.quad(*p,mt,(nn,)*4,g)
