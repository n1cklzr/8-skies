"""THE SHAPE OF THE ISLAND: coast, mountains, canyon, rivers and all the roads. x is east, z is south, metres; the city stands at the middle.
Everything here is worked out once on the workshop computer, so that the island is the same on every phone."""
import math,numpy as np,shapely
from scipy import ndimage as ndi
from scipy.interpolate import CubicSpline
from scipy.linalg import solveh_banded
from scipy.spatial import cKDTree
from shapely.geometry import LineString,Polygon,Point,box
from shapely.ops import unary_union,substring
E=1920;G=6;N=2*E//G+1;xs=np.linspace(-E,E,N,dtype=np.float64);X,Z=np.meshgrid(xs,xs)
COAST,BRIDGE,CITY,SNOW,CANYON,JUNGLE,DESERT,HARBOUR=range(8)
CY=5.0;HY=3.6                                                     # how high the city and the port lie
HUB=[(-1150,850,230),(0,1400,300),(0,0,430),(-330,-1060,300),(800,-1060,330),(-1130,-330,260),(1260,-60,260),(1220,1080,250)]
LAG=190.
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix8(x,z):
    """how much of each of the eight skies there is at a place"""
    d=np.stack([np.hypot(x-a,z-b)-r for a,b,r in HUB]);w=np.maximum(0,1-(d-d.min(0))/LAG)**1.5;return w/w.sum(0)
_g={}
def noise(seed,scale,x,z):
    """soft bumps between -1 and 1"""
    if seed not in _g:_g[seed]=np.random.RandomState(seed).uniform(-1,1,(256,256))
    return ndi.map_coordinates(_g[seed],[np.asarray(z)/scale+128.3,np.asarray(x)/scale+128.7],order=3,mode='wrap')*1.15
def fbm(seed,scale,x,z,o=4,gain=.5):
    r=0;a=1;s=0
    for i in range(o):r=r+a*noise(seed+i*13,scale/2**i,x,z);s+=a;a*=gain
    return r/s
def ridge(seed,scale,x,z,o=4):
    r=0;a=1;s=0
    for i in range(o):r=r+a*(1-2*np.abs(noise(seed+i*17,scale/2**i,x,z)));s+=a;a*=.5
    return r/s
def hill(x,z,a,b,ra,rb,h,rot=0):
    c,s=math.cos(rot),math.sin(rot);u=(x-a)*c+(z-b)*s;v=-(x-a)*s+(z-b)*c;return h*np.exp(-(u/ra)**2-(v/rb)**2)
def curve(P,closed=False,step=2.):
    """a soft line through the given points, cut into equal steps"""
    P=np.array(P,float);n=len(P);Q=[]
    for i in range(n if closed else n-1):
        g=lambda k:P[k%n] if closed else P[min(n-1,max(0,k))]
        p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2);t=np.linspace(0,1,33)[:-1,None]
        if not closed:
            if i==0:p0=2*p1-p2
            if i==n-2:p3=2*p2-p1
        a=np.sqrt(np.hypot(*(p1-p0)))+1e-6;b=np.sqrt(np.hypot(*(p2-p1)))+1e-6;c=np.sqrt(np.hypot(*(p3-p2)))+1e-6
        m1=(p2-p1)+b*((p1-p0)/a-(p2-p0)/(a+b));m2=(p2-p1)+b*((p3-p2)/c-(p3-p1)/(b+c))
        Q.append((2*t**3-3*t**2+1)*p1+(t**3-2*t**2+t)*m1+(-2*t**3+3*t**2)*p2+(t**3-t**2)*m2)
    Q=np.concatenate(Q+[P[:1] if closed else P[-1:]]);s=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))];k=max(2,round(s[-1]/step));t=np.linspace(0,s[-1],k+1);R=np.c_[np.interp(t,s,Q[:,0]),np.interp(t,s,Q[:,1])];return R[:-1] if closed else R
# ------------------------------------------------------------------ the coast
SHORE=curve([(-400,1390),(-470,1550),(-700,1570),(-960,1450),(-1190,1270),(-1350,1060),(-1490,800),(-1560,620),(-1690,540),(-1700,440),(-1570,350),(-1580,150),(-1530,-150),(-1490,-450),(-1400,-740),(-1230,-1010),(-1010,-1250),(-780,-1460),(-480,-1590),(-120,-1610),(200,-1520),(480,-1430),(760,-1470),(1060,-1490),(1360,-1330),(1570,-1080),(1700,-800),(1770,-500),(1780,-100),(1770,300),(1700,560),(1610,760),(1530,860),(1500,1000),(1500,1180),(1500,1330),(1250,1335),(1000,1335),(960,1460),(720,1570),(480,1540),(400,1390),(470,1220),(560,1000),(520,760),(430,610),(330,526),(100,520),(-100,520),(-330,526),(-430,610),(-500,790),(-510,1010),(-440,1220)],True,4)
LAND=Polygon(SHORE);PORT=Polygon([(1000,1010),(1090,922),(1165,868),(1500,868),(1500,1330),(985,1330),(985,1030)]);PROM=box(-331,364,331,520);PIER=box(120,515,212,640);PLATES=[(PORT,HY),(PROM,CY),(PIER,CY)]
def shore(x,z):
    """metres to the water: more than nothing on land, less than nothing at sea"""
    f=LAND.union(PORT).union(PROM);shapely.prepare(f);d=cKDTree(np.array(shapely.segmentize(f,3).exterior.coords)).query(np.c_[np.ravel(x),np.ravel(z)],workers=-1)[0].reshape(np.shape(x));return np.where(shapely.contains_xy(f,x,z),d,-d)
RIVER=curve([(-935,-540),(-985,-500),(-1040,-420),(-1080,-250),(-1170,-150),(-1230,-10),(-1330,70),(-1440,130),(-1600,150)],False,4);RL=np.interp(np.linspace(0,1,len(RIVER)),[0,.05,.12,.35,.6,.85,1],[23.4,23.4,21,14,7,.4,-.2])
LAKE=(-745,-600,95,62,50.);ICE=(-690,-1040,88,54,64.);CLIFF=[(-1000,-820),(-950,-640),(-940,-540),(-900,-420),(-820,-330)]
CANY=curve([(330,-960),(430,-975),(640,-1075),(900,-1125),(1150,-1010),(1330,-800),(1440,-540),(1500,-300)],False,6)
WEST=curve([(640,-1074),(655,-1160),(640,-1290),(604,-1362)],False,6)
SIDE=curve([(900,-1125),(770,-900),(690,-730),(560,-600),(440,-480)],False,6)
def near(P,x,z):t=cKDTree(P);d,i=t.query(np.c_[np.ravel(x),np.ravel(z)],workers=-1);return d.reshape(np.shape(x)),i.reshape(np.shape(x))
def natural():
    D=shore(X,Z);M=mix8(X,Z);wild=1-np.maximum(sm(150,40,np.hypot(np.maximum(0,np.abs(X-1240)-260),np.maximum(0,np.abs(Z-1090)-240))),sm(150,60,np.hypot(np.maximum(0,np.abs(X)-330),np.maximum(0,np.abs(Z-450)-70))));D=D+wild*11*fbm(5,120,X,Z,3)
    n=fbm(1,330,X,Z,5);n2=fbm(2,120,X,Z,4)
    h=5+13*sm(60,420,D)+9*n*sm(30,260,D)+2.2*n2
    # the coast: a village on a hillside, hills with vines behind
    h+=hill(X,Z,-905,650,230,170,74,.5)+hill(X,Z,-1130,520,140,150,42)+hill(X,Z,-650,760,150,220,30)+hill(X,Z,-740,1370,190,95,27)+hill(X,Z,-1640,490,75,60,20)
    # the jungle: bumpy, with a cliff that the river falls over
    h+=M[JUNGLE]*(9+11*n2);d,i=near(curve(CLIFF,False,4),X,Z);C=curve(CLIFF,False,4);T=np.gradient(C,axis=0);side=np.sign((X-C[i,0])*T[i,1]-(Z-C[i,1])*T[i,0])*d;up=sm(-7,9,-side)*sm(330,120,np.hypot(X+930,Z+590))
    # the high ground in the north west with the lake, the snow village on its shelf, and the mountain
    hi=sm(560,230,np.hypot((X+610)*.95,(Z+700)))*46;l=sm(-560,-660,X);h+=hi*(1-l+l*sm(-7,9,-side))
    v=sm(640,330,np.hypot((X+330)*.8,(Z+900)));h=h*(1-v)+v*(62+3*n2)
    r=np.hypot((X+330)*.93,Z+1392);rg=ridge(31,300,X,Z,5);h+=265*np.maximum(0,1-r/430)**1.3*(.95+.22*rg*sm(20,120,r)*sm(60,170,np.hypot((X+360)*.55,Z+1130)))+hill(X,Z,-700,-1230,150,130,70)*(.9+.3*rg)+hill(X,Z,60,-1240,190,150,88)*(.9+.35*rg)
    h+=hill(X,Z,215,-1010,62,300,92)*(.9+.3*rg)
    # red rock: a high plain, cut through by the canyon
    w=sm(640,470,np.hypot((X-850)*.9,Z+930))*sm(250,330,X);p=h*(1-w)+w*(72+9*n);dc,i=near(CANY,X,Z);W=44+30*sm(-.5,.7,noise(41,190,X,Z))+34*np.exp(-((X-905)/150)**2-((Z+1120)/150)**2);fl=24+sm(1250,1500,X)*-13+sm(560,330,X)*38;cut=sm(W,W+46+14*n2,dc);p=fl*(1-cut)+p*cut
    ds,i=near(SIDE,X,Z);W2=24+14*noise(43,120,X,Z);cut=sm(W2,W2+40,ds);p=np.where(w>0,(np.minimum(p,23+sm(-800,-480,Z)*-10))*(1-cut)+p*cut,p)
    # the valley of the western town
    dw,i=near(WEST,X,Z);cut=sm(44,78+12*n2,dw);p=np.where(w>0,np.minimum(p,26)*(1-cut)+p*cut,p)
    q=p/11+.35*noise(45,140,X,Z);st=(np.floor(q)+sm(.50,1,q-np.floor(q)))*11-.35*11*noise(45,140,X,Z);h=np.where(w>0,h*(1-w)+w*(p*.25+st*.75),h)
    for a,b,ra,ht in((985,-1184,36,43),(820,-1190,26,34),(1120,-1130,30,46),(930,-1055,22,26)):e=sm(ra+16,ra,np.hypot(X-a,Z-b)+7*n2);h=np.maximum(h,24+ht*e*(.7+.3*sm(ra,ra*.7,np.hypot(X-a,Z-b)))) if ht else h
    # the desert: flat, with dunes
    w=M[DESERT];dn=np.abs(noise(51,130,X+.4*Z,Z*.55))**.8*13*sm(.2,.75,fbm(53,300,X,Z,2)+.5);h=h*(1-w)+w*(8.5+2.5*n+dn)
    w=sm(1555,1580,X)*sm(480,430,Z)*sm(-690,-640,Z);h=h*(1-w)+w*8
    # beaches and cliffs
    cl=np.maximum.reduce([sm(-780,-1080,Z)*sm(1250,900,X),sm(-1050,-1250,Z),.9*np.exp(-((X+1640)/90)**2-((Z-490)/80)**2)]);b=np.where(D<26,D*.062,1.6+(D-26)*.13);b2=np.where(D<9,D*.25,2.2+(D-9)*2.6);h=np.minimum(h,b*(1-cl)+b2*cl)
    # lake, ice, river
    for a,b,ra,rb,y in(LAKE,ICE):e=np.hypot((X-a)/ra,(Z-b)/rb)+.07*n2;h=h*(1-sm(1.75,1.15,e))+sm(1.75,1.15,e)*(y+1.1+(e-1)*6);h=np.where(e<1.04,y-(0 if y==ICE[4] else 3.2)*sm(1.04,.7,e),h)
    d,i=near(RIVER,X,Z);lv=RL[i];e=sm(46,15,d);h=h*(1-e)+e*np.minimum(h,lv+1.0+.05*d);h=np.where(d<13,np.minimum(h,lv-1.9*sm(13,6,d)+.35),h)
    # the city and the port are flat
    c=sm(640,428,((np.abs(X)**5+np.where(Z>0,Z*.82,-Z)**5)**.2));h=h*(1-c)+c*(CY-.35)
    c=sm(290,22,np.hypot(np.maximum(0,np.abs(X-1242)-258),np.maximum(0,np.abs(Z-1097)-232)));h=h*(1-c)+c*(HY-.35)
    d2=shore(X,Z);edge=(X>980)&(X<1512)&(Z>860)&(Z<1345)|(np.abs(X)<332)&(Z>370)&(Z<540);h=np.where(edge&(d2<8.5),np.minimum(h,-9+(d2>4)*4.),h);h=np.where(D<0,np.minimum(h,np.maximum(-26,D*.11-.25)),h);h=np.where(edge&(d2<0),-9,h);return h,D
# ------------------------------------------------------------------ the roads
def deck(x):x=np.abs(x);return 12.5+15.5*sm(470,60,x)
RING=[(-640,1421),(-540,1438),(-470,1440),(-235,1440),(0,1440),(235,1440),(470,1440),(530,1438),(630,1420),(770,1320),(870,1130),(1000,935),(1220,790),(1380,610),(1450,360),(1476,60),(1490,-240),(1445,-530),(1330,-800),(1145,-1010),(900,-1122),(640,-1072),(450,-972),(330,-940),(100,-900),(-80,-872),(-330,-862),(-590,-890),(-830,-980),(-1050,-890),(-1210,-650),(-1320,-390),(-1370,-110),(-1410,140),(-1445,380),(-1400,640),(-1285,880),(-1115,1110),(-880,1300)]
R=lambda n,kind,w,P,a=None,b=None,closed=False,g=.11,ls=70,**k:dict(name=n,kind=kind,w=w,P=P,a=a,b=b,closed=closed,g=g,ls=ls,**k)
STEP=120;LIM=360
def plan():
    L=[R('ring','ring',15,RING,closed=True,ls=110,g=.085)]
    for k in range(-3,4):L.append(R(f'h{k+3}','street',14,[(-LIM,k*STEP),(LIM,k*STEP)]))
    for k in range(-3,4):L.append(R(f'v{k+3}','street',14,[(k*STEP,-LIM),(k*STEP,LIM)]))
    L+=[R('alp','road',11,[(0,-360),(0,-450),(80,-530),(70,-630),(-60,-660),(-150,-720),(-160,-800),(-150,-868)],'h0','ring'),
     R('canyon','road',11,[(360,-360),(440,-450),(555,-585),(690,-735),(770,-900),(890,-1120)],'h0','ring'),
     R('route8','road',12,[(360,0),(520,0),(820,14),(1150,-14),(1474,-20)],'v6','ring'),
     R('port','road',12,[(360,240),(500,250),(680,370),(800,560),(880,760),(985,950)],'v6','ring'),
     R('vines','road',11,[(-360,240),(-500,262),(-640,380),(-740,560),(-900,770),(-1050,880),(-1180,850),(-1290,872)],'v0','ring'),
     R('jungle','road',11,[(-360,-120),(-520,-130),(-690,-40),(-860,-110),(-1010,-40),(-1190,-100),(-1368,-120)],'v0','ring'),
     R('lake','road',11,[(-360,-360),(-450,-430),(-540,-500),(-620,-505),(-790,-505),(-868,-590),(-820,-700),(-690,-730),(-620,-810),(-600,-890)],'v0','ring'),
     R('south','road',14,[(0,360),(0,410),(0,462)],'h6','bay'),
     R('bay','road',12,[(-650,1408),(-600,1290),(-600,1010),(-575,770),(-470,590),(-310,482),(-120,462),(0,462),(120,462),(310,482),(480,590),(610,750),(645,1000),(590,1230),(630,1412)],'ring','ring'),
     R('summit','lane',9,[(-600,-888),(-660,-960),(-600,-1035),(-490,-1040),(-430,-1085),(-500,-1130),(-600,-1150),(-630,-1215),(-560,-1258),(-470,-1272),(-390,-1276),(-346,-1264),(-331,-1240),(-330,-1221)],'ring',None,g=.145,ls=60,end=186),
     R('west','lane',10,[(640,-1074),(655,-1160),(640,-1290),(600,-1370)],'ring',None),
     R('mesa','dirt',9,[(585,-618),(680,-560),(830,-560),(960,-680),(990,-810),(985,-905),(985,-985)],'canyon',None,g=.17),
     R('mesa2','dirt',9,[(975,-1235),(960,-1330),(800,-1370),(660,-1340)],None,'west',g=.17),
     R('dishes','lane',9,[(1130,-13),(1110,-150),(1060,-290),(1120,-400),(1300,-440),(1470,-420)],'route8','ring'),
     R('dust','dirt',11,[(900,110),(1100,90),(1260,170),(1330,330),(1230,450),(1040,420),(900,470),(770,400),(740,230)],closed=True,g=.13,ls=50),
     R('dustin','dirt',9,[(1010,2),(1010,95)],'route8','dust'),
     R('dustout','dirt',9,[(684,372),(700,320),(748,262)],'port','dust'),
     R('air','lane',10,[(1475,40),(1560,40),(1622,40)],'ring','runway'),
     R('runway','runway',26,[(1645,-640),(1645,430)],g=.03),
     R('dock1','lane',11,[(1222,790),(1224,880),(1224,1000),(1224,1120),(1224,1300)],'ring',None),
     R('dock2','lane',11,[(880,1112),(1000,1104),(1224,1104),(1450,1104)],'ring',None),
     R('dock3','lane',11,[(1450,1104),(1450,960),(1450,890),(1350,880),(1224,880)],'dock2','dock1'),
     R('dock4','lane',11,[(1450,1104),(1450,1170),(1450,1240),(1443,1272),(1424,1291),(1394,1300),(1340,1300),(1280,1300),(1224,1300),(1160,1300),(1100,1300),(1062,1299),(1034,1290),(1015,1270),(1010,1240),(1010,1170),(1010,1106)],'dock2','dock2'),
     R('temple','dirt',9,[(-880,-108),(-930,-200),(-1000,-290),(-1080,-330),(-1200,-300),(-1328,-360)],'jungle','ring',g=.16,ls=45),
     R('falls','dirt',8,[(-1050,-318),(-1075,-420),(-1050,-520),(-1090,-640),(-1213,-642)],'temple','ring',g=.17,ls=45),
     R('village','lane',9,[(-1405,628),(-1290,640),(-1200,560),(-1110,600),(-1130,700),(-1040,760),(-895,762)],'ring','vines',g=.17,ls=40),
     R('mills','lane',8,[(-1110,600),(-1000,560),(-900,600),(-845,690)],'village','vines',g=.18,ls=40),
     R('light','lane',9,[(-1444,400),(-1540,440),(-1620,490),(-1655,505)],'ring',None,g=.16,ls=40),
     R('cape','lane',9,[(-890,1296),(-820,1400),(-690,1480),(-560,1433)],'ring','ring',g=.16,ls=45),
     R('forest','dirt',9,[(-150,-720),(60,-720),(190,-640),(330,-560),(440,-450)],'alp','canyon',g=.16,ls=50),
     R('farm','lane',9,[(-640,380),(-760,300),(-880,180),(-900,20),(-880,-105)],'vines','jungle',g=.14),
     R('hills','dirt',9,[(-575,770),(-690,840),(-800,980),(-960,1010),(-1110,1100)],'bay','ring',g=.17,ls=45),
     R('alley','lane',9,[(-330,-862),(-330,-905),(-250,-945),(-150,-930),(-100,-874)],'ring','ring',g=.12,ls=40)]
    return L
TUNNEL=(110,320)                                                  # the ring runs through the ridge between these x
def solve(h,ls,step,pins,closed,w=None):
    """a smooth way over bumpy ground; pins are heights that must be met: {number:(height,weight)}"""
    n=len(h);W=np.ones(n) if w is None else w.copy();y=h.astype(float).copy()
    for i,(v,k) in pins.items():y[i]=v;W[i]=k
    lam=(ls/step)**4
    if closed:
        m=min(n,int(6*ls/step)+4);r=lambda a:np.r_[a[-m:],a,a[:m]];Y=_band(r(y),r(W),lam);return Y[m:-m]
    return _band(y,W,lam)
def _band(y,W,lam):
    n=len(y);d0=np.zeros(n);d1=np.zeros(n);d2=np.zeros(n);d0[:-2]+=1;d0[1:-1]+=4;d0[2:]+=1;d1[:-2]+=-2;d1[1:-1]+=-2;d2[:-2]+=1;A=np.zeros((3,n));A[2]=W+lam*d0;A[1,1:]=lam*d1[:-1];A[0,2:]=lam*d2[:-2];return solveh_banded(A,W*y)
def tame(y,g,step,pins,closed):
    """no steeper than g, and through all the pins"""
    n=len(y);k=np.arange(n);d=np.abs(k[:,None]-k[None]);d=np.minimum(d,n-d) if closed else d;d=d*g*step
    for q in(1,.35):
        y=((y[None]+d).min(1)+(y[None]-d).max(1))/2
        if len(pins):i=np.array(list(pins));v=np.array([pins[j] for j in i]);y=np.clip(y,(v[None]-d[:,i]).max(1),(v[None]+d[:,i]).min(1))
        if q==1:
            m=max(1,int(16/step));f=np.hanning(2*m+3)[1:-1];f/=f.sum();e=np.r_[y[-m:],y,y[:m]] if closed else np.pad(y,m,mode='reflect',reflect_type='odd');y=np.convolve(e,f,'valid')
    return y
def sample(H,x,z):return ndi.map_coordinates(H,[(np.asarray(z)+E)/G,(np.asarray(x)+E)/G],order=1,mode='nearest')
def lay(name,P,closed,st):
    """the middle line of a road. Metre 0 of the ring stays where it always was, whatever points it is drawn from: races, cameras and houses count from there"""
    q=curve(P,closed,st);return np.roll(q,-int(np.argmin(np.hypot(q[:,0]+560,q[:,1]-1433.5))),axis=0) if name=='ring' else q
def roads(H,D):
    L=plan();by={r['name']:r for r in L}
    for r in L:
        st=10. if r['kind'] in('street','runway') else 5.;Q=np.array(r['P'],float)
        r['line']=lay(r['name'],Q,r['closed'],st)
    # ends lie exactly on the road they belong to
    order=[];left=[r['name'] for r in L]
    while left:
        go=[n for n in left if all(not by[n][e] or by[n][e] in order for e in('a','b'))];order+=go;left=[n for n in left if n not in go]
    for n in order:
        r=by[n]
        for e,k in(('a',0),('b',-1)):
            t=r[e]
            if not t:continue
            T=by[t]['line'];p=np.array(r['P'][k],float);A=T;B=np.roll(T,-1,0) if by[t]['closed'] else T[1:];A=A[:len(B)];u=np.clip(((p-A)*(B-A)).sum(1)/((B-A)**2).sum(1),0,1);q=A+(B-A)*u[:,None];j=np.argmin(np.hypot(*(q-p).T));r['P']=list(r['P']);r['P'][k]=tuple(q[j]);r['at_'+e]=(t,j+u[j])
        r['line']=lay(n,r['P'],r['closed'],10. if r['kind'] in('street','runway') else 5.)
    for n in order:
        r=by[n];P=r['line'];x,z=P.T;m=len(P);st=np.hypot(*(P[1]-P[0]));h=sample(H,x,z);d=sample(D,x,z);pins={};w=np.ones(m);r['step']=st;r['bridge']=np.zeros(m,int);r['tunnel']=np.zeros(m,int)
        if r['kind']=='street':r['y']=np.full(m,CY);continue
        if n=='ring':
            on=(np.abs(x)<560)&(z>1300);over=(np.abs(x)<470)&(z>1300);r['bridge'][over]=1
            for i in np.where(on)[0]:pins[i]=(deck(x[i]),300)
            t=(x>TUNNEL[0]-30)&(x<TUNNEL[1]+30)&(z<-600)&(z>-1100)
            for i in np.where(t)[0]:pins[i]=(np.interp(x[i],[TUNNEL[0]-30,TUNNEL[1]+30],[63,56]),200)
            r['tunnel'][(x>TUNNEL[0])&(x<TUNNEL[1])&(z<-600)&(z>-1100)]=1
        if r['kind']=='runway':r['y']=np.full(m,8.);continue
        flat=(np.maximum(np.abs(x)-331,0)+np.maximum(np.abs(z-444)-80,0)<4)|((x>1000)&(z>870)&(x<1510)&(z<1340))
        for i in np.where(flat)[0]:pins[i]=(HY if x[i]>900 else CY,100)
        # over water: a bridge
        dr,ir=near(RIVER,x,z);wet=(dr<19)&(RL[ir]>-.5);lv=RL[ir]
        for i in np.where(wet)[0]:r['bridge'][i]=1;pins[i]=(max(lv[i]+4.6,h[i]),3)
        h=np.maximum(h,3.2)
        for e,k in(('a',0),('b',-1)):
            if r.get('at_'+e):
                t,j=r['at_'+e];q=by[t]['y'];j0=int(j)%len(q);v=q[j0]*(1-j%1)+q[(j0+1)%len(q)]*(j%1) if by[t]['closed'] or j0+1<len(q) else q[j0]
                for c in range(int(np.ceil((by[t]['w']/2+7)/st))+1):pins[c if k==0 else m-1-c]=(v,3000)
        if r.get('end'):
            for c in range(4):pins[m-1-c]=(r['end'],3000)
        fix=[i for i in pins if pins[i][1]>=100];y=solve(h,r['ls'],st,pins,r['closed']);y=tame(y,r['g'],st,{i:pins[i][0] for i in fix},r['closed'])
        for i in fix:
            if pins[i][1]>=300:y[i]=pins[i][0]
        r['y']=y
        if n=='ring':
            # level where other roads join, and never steep in between
            lv={}
            for q in L:
                for e in('a','b'):
                    if q.get('at_'+e) and q['at_'+e][0]=='ring':
                        j=q['at_'+e][1];k=np.abs((np.arange(m)-j+m/2)%m-m/2)*st;v=np.interp(j,np.arange(m),y);f=sm(60,14,k);y=y*(1-f)+v*f
                        for i in np.where(k<15)[0]:lv[int(i)]=float(v)
            hold={**{i:float(y[i]) for i in pins if pins[i][1]>=300},**lv};y=tame(y,.085,st,hold,True)
            for i in hold:y[i]=hold[i]
            r['y']=y
    for r in L:
        P=r['line'];d=(np.roll(P,-1,0)-np.roll(P,1,0)) if r['closed'] else np.gradient(P,axis=0);r['t']=d/np.hypot(*d.T)[:,None];r['s']=np.arange(len(P))*r['step']
    return L
def carve(H,L):
    """lays the ground against the roads: cuttings and embankments"""
    P=[];Y=[];W=[];K=[]
    for r in L:
        if r['kind']=='street':continue
        x,z=r['line'].T;b=r['bridge']|r['tunnel'];g=np.ones(len(x),bool)
        for i in range(len(x)):
            if b[i] and b[max(0,i-1)] and b[min(len(x)-1,i+1)]:g[i]=False
        n=len(x);f=np.interp(np.arange(0,n-(0 if r['closed'] else .999),.5),np.arange(n+1),np.r_[x,x[0]] if r['closed'] else np.r_[x,x[-1]]);k=np.arange(0,n-(0 if r['closed'] else .999),.5);c=lambda a:np.interp(k,np.arange(n+1),np.r_[a,a[0] if r['closed'] else a[-1]]);u=g[np.minimum(n-1,np.floor(k).astype(int))]
        P.append(np.c_[c(x),c(z)][u]);Y.append(c(r['y'])[u]);W.append(np.full(u.sum(),r['w']/2));K.append(np.full(u.sum(),len(K)))
    P=np.concatenate(P);Y=np.concatenate(Y);W=np.concatenate(W);K=np.concatenate(K);q=np.c_[X.ravel(),Z.ravel()];d,i=cKDTree(P).query(q,k=24,distance_upper_bound=95,workers=-1);h=H.ravel().copy();ok=np.isfinite(d);ii=np.where(ok,i,0);dy=Y[ii]-h[:,None];e=np.where(ok,d-W[ii],1e3);sl=7+np.abs(dy)*1.15;w=np.where(ok,1-sm(9.5,9.5+sl,e),0);w8=w**2+1e-9;top=w.max(1);pull=np.where(e<9.5,np.exp(-np.maximum(0,e)/2.2),np.exp(-9.5/2.2)*w8);y=(pull*Y[ii]*ok).sum(1)/np.maximum(1e-12,(pull*ok).sum(1));m=top>0;h[m]=h[m]*(1-top[m])+top[m]*(y[m]-.34)
    # never above a road that runs close by
    o=np.where(ok,K[ii],-1);near=np.ones_like(ok)
    for j in range(24):near[:,j]=d[:,j]<=np.where(o==o[:,j:j+1],d,1e9).min(1)+.35   # of every road only the place right beside, or the ground sinks away on slopes
    inn=np.where(ok&near&(e<8.6),Y[ii]-.34,1e9).min(1);h=np.minimum(h,inn);return h.reshape(H.shape)
