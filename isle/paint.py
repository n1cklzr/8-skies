"""THE GROUND SEEN FROM ABOVE: grass, fields, sand, rock, snow, paths. One picture for the whole island"""
import numpy as np
from land import *
from scipy.ndimage import gaussian_filter as blur,zoom
from PIL import Image,ImageDraw
def rgb(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)
def paint(H,D,L,s,W=2048):
    ax=(np.arange(W,dtype=np.float32)+.5)/W*2*E-E;x,z=np.meshgrid(ax,ax);u=lambda a,o=1:ndi.map_coordinates(a.astype(np.float32),[(z+E)/G,(x+E)/G],order=o,mode='nearest');px=2*E/W
    h=u(H,3 if W>2500 else 1);d=u(D);M=np.stack([u(m) for m in mix8(X,Z).astype(np.float32)]);gz,gx=np.gradient(blur(h,1.2),px);sl=np.hypot(gx,gz);n1=fbm(201,210,x,z,3).astype(np.float32);n2=fbm(202,46,x,z,3).astype(np.float32);n3=noise(203,9,x,z).astype(np.float32);n4=np.random.RandomState(4).normal(0,1,(W,W)).astype(np.float32)
    def mix(a,b,t):t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
    def tones(*c):
        """from dark to bright along the noise"""
        c=[rgb(q) for q in c];t=np.clip(.5+.55*n1+.30*n2+.10*n3,0,.999)*(len(c)-1);i=t.astype(int);f=(t-i)[...,None];c=np.array(c);return c[i]*(1-f)+c[np.minimum(i+1,len(c)-1)]*f
    P={COAST:tones('#6f8a3c','#8fa24a','#a9ae58','#c9b870'),BRIDGE:tones('#64893c','#7e9f48','#98ad54'),CITY:tones('#5f8638','#789a44','#93ab52'),SNOW:tones('#dfe8f2','#edf3f9','#f8fbfe'),CANYON:tones('#b5623c','#c67447','#d58c5a','#dfa172'),JUNGLE:tones('#41702f','#548437','#6b9840','#82a64a'),DESERT:tones('#cf9f66','#dcb27a','#e6c591','#edd5a8'),HARBOUR:tones('#7b8a54','#949a62','#a9a676')}
    C=np.zeros((W,W,3),np.float32)
    for k in range(8):C+=M[k][...,None]*P[k]
    # the desert: bright crests of dunes, ripples in the sand, gravel, and ground where something grows
    w=M[DESERT];dn=np.abs(noise(51,130,x+.4*z,z*.55)).astype(np.float32);n5=fbm(205,70,x,z,3).astype(np.float32);n6=fbm(81,75,x,z,2).astype(np.float32);n7=fbm(206,120,x,z,3).astype(np.float32)
    C=mix(C,rgb('#b98a58'),sm(.05,.5,n7)*w*.62);C=mix(C,rgb('#a8895a'),sm(-.1,.5,n6)*w*.55);C=mix(C,rgb('#f3dfb6'),sm(.12,.0,dn)*w*.75);C=mix(C,rgb('#9c6f45'),sm(.5,.85,dn)*w*.35)
    C*=(1+.075*np.sin((x*.55+z*.84+26*n5+9*n2)*2*np.pi/11)*w*sm(.45,.0,np.abs(n7))+.05*n3*w)[...,None]
    # fields: patches with rows in the country between the city and the coast
    rs=np.random.RandomState(77);S=[(-1180+a*92+rs.uniform(-30,30),130+b*92+rs.uniform(-30,30)) for a in range(8) for b in range(11)]+[(420+a*92+rs.uniform(-30,30),560+b*92+rs.uniform(-30,30)) for a in range(6) for b in range(8)];S=np.array(S);dd,ii=cKDTree(S).query(np.c_[x.ravel(),z.ravel()],k=2,workers=-1,distance_upper_bound=140);gap=(dd[:,1]-dd[:,0]).reshape(W,W);c0=ii[:,0].reshape(W,W);c0=np.where(c0<len(S),c0,0);kind=rs.randint(0,7,len(S))[c0];ang=rs.uniform(0,np.pi,len(S))[c0];e=s.edge(x,z).astype(np.float32);flat=sm(.26,.12,blur(sl,4));fm=((M[COAST]+M[CITY]+M[BRIDGE]+M[HARBOUR])>.85)*flat*sm(7,13,e)*sm(5,11,np.nan_to_num(gap,posinf=0))*sm(40,70,d)*sm(455,480,np.maximum(np.abs(x),np.where(z>0,z*.8,-z)))*np.isfinite(dd[:,0]).reshape(W,W)
    F=np.array([rgb(q) for q in('#d9b957','#8d6fb0','#e3c23f','#7f9f3e','#b98a5c','#9fb04f','#c9a85a')]);G2=np.array([rgb(q) for q in('#c7a548','#7f9a4c','#7d9a3c','#6a8a34','#a3764c','#8aa044','#b3944c')]);row=.5+.5*np.sin((x*np.cos(ang)+z*np.sin(ang))*2*np.pi/7.6);own=np.where((c0*7)%5<3,1,0);C=mix(C,F[kind]*row[...,None]+G2[kind]*(1-row[...,None]),fm*own*.92)
    # woods stand on dark ground, houses on trodden earth
    im=Image.new('L',(W,W),0);q=ImageDraw.Draw(im);im2=Image.new('L',(W,W),0);q2=ImageDraw.Draw(im2);k=W/(2*E)
    for n,a,y,b,yaw,sc,_,_,_ in s.items:
        f=s.head[n]
        if n in TREES:
            r=TREES[n]*sc*k;q.ellipse(((a+E)*k-r,(b+E)*k-r,(a+E)*k+r,(b+E)*k+r),fill=255)
        elif n[:4] in('casa','chal','cabi','barn','stil','hall','shed','mote','fuel','dine','salo','bank','sher','stor','stab','chap','chur','kirc','gran'):q2.polygon([((v[0]+E)*k,(v[1]+E)*k) for v in s.poly(n,a,b,yaw,sc,3.2).exterior.coords],fill=255)
    wood=blur(np.asarray(im,np.float32)/255,2.2);yard=blur(np.asarray(im2,np.float32)/255,.9)
    soil=np.zeros((8,3),np.float32);soil[:]=rgb('#6b7a3c');soil[SNOW]=rgb('#c3d0dd');soil[JUNGLE]=rgb('#3d5a28');soil[CANYON]=rgb('#8f4f32');soil[DESERT]=rgb('#b98d5c');C=mix(C,np.einsum('kij,kc->ijc',M,soil),wood*.72)
    soil[:]=rgb('#b59c74');soil[SNOW]=rgb('#d7e0ea');soil[JUNGLE]=rgb('#8a7048');soil[CANYON]=rgb('#b87a52');soil[DESERT]=rgb('#d9b888');yd=np.einsum('kij,kc->ijc',M,soil);C=mix(C,yd,yard*.8)
    # rock where it is steep
    R=np.zeros((8,3),np.float32);R[:]=rgb('#a39a84');R[COAST]=rgb('#c0b194');R[SNOW]=rgb('#80828f');R[JUNGLE]=rgb('#7c7862');R[DESERT]=rgb('#c0946a');rock=np.einsum('kij,kc->ijc',M,R)*(1+.13*n2+.10*n3)[...,None]
    band=np.array([rgb(q) for q in('#8f3f2a','#b9562f','#c46a40','#e0956a','#a84c30','#d07c4c','#eab488','#b9562f')]);t=(h/3.6+n1*1.2+n2*.5)%8;i=t.astype(int);f=sm(.35,.65,t-i)[...,None];st=band[i%8]*(1-f)+band[(i+1)%8]*f;rock=rock*(1-M[CANYON][...,None])+st*M[CANYON][...,None]
    lim=.62+.10*n2+.28*M[JUNGLE]+.10*M[COAST]-.12*M[CANYON]+.10*M[SNOW];C=mix(C,rock,sm(lim-.10,lim+.12,sl))
    # snow lies wherever it is high in the north, also beyond the village
    sn=sm(88,112,h+14*n2)*sm(.98,.72,sl+.1*n3)*(M[SNOW]+M[JUNGLE]*.0+M[CITY]*.0>.05)*(1-M[CANYON]);C=mix(C,P[SNOW],sn);C=mix(C,rgb('#c9dff0'),sm(1.06,1.0,np.hypot((x-ICE[0])/ICE[2],(z-ICE[1])/ICE[3])+.02*n2)*(h<ICE[4]+.6)*.85)
    # the shore: dry sand, wet sand, pebbles at the river
    cl=sm(.55,.9,sl);sand=sm(3.7,2.3,h+.7*n2+.2*n3)*sm(95,55,d)*(1-cl)*(1-.85*M[SNOW]);C=mix(C,tones('#e2cb98','#ecd9ab','#f2e3bd'),sand);C=mix(C,rgb('#bfa273'),sm(.75,.1,h)*(1-cl)*.9);C=mix(C,rgb('#d9c79a'),sm(-.1,-1.,h)*.6);C=mix(C,rgb('#5f8f86'),sm(-3,-11,h)*.8)
    dr,ir=near(RIVER,x[::4,::4],z[::4,::4]);dr=zoom(dr,4,order=1)[:W,:W].astype(np.float32);C=mix(C,rgb('#9a8f76')*(1+.12*n3)[...,None],sm(19,12,dr+2*n2)*(d>0)*.9);C=mix(C,rgb('#5f7f5a'),sm(9,5,dr)*.5)
    e2=np.hypot((x-LAKE[0])/LAKE[2],(z-LAKE[1])/LAKE[3])+.05*n2;C=mix(C,rgb('#b8a67e'),sm(1.16,1.05,e2)*.85);C=mix(C,rgb('#4f7f78'),sm(1.0,.7,e2)*.8)
    # beside the roads, and under them
    soil[:]=rgb('#a8966c');soil[SNOW]=rgb('#c9d3dd');soil[JUNGLE]=rgb('#7d6a45');soil[CANYON]=rgb('#b0704a');soil[DESERT]=rgb('#d3b080');soil[COAST]=rgb('#b9a577');soil[HARBOUR]=rgb('#9a9682');vg=np.einsum('kij,kc->ijc',M,soil);C=mix(C,vg,sm(3.4,.4,e+1.5*n3+.8*n2)*(d>0)*.88)
    soil[:]=rgb('#94784f');soil[SNOW]=rgb('#b8c3cd');soil[CANYON]=rgb('#a5613d');soil[DESERT]=rgb('#c49a68');soil[JUNGLE]=rgb('#80633d');tr=np.einsum('kij,kc->ijc',M,soil)
    im=Image.new('L',(W,W),0);q=ImageDraw.Draw(im)
    for r in L:
        if r['kind']=='dirt':
            p=[((a+E)*k,(b+E)*k) for a,b in r['line']];p+=p[:1] if r['closed'] else [];q.line(p,fill=255,width=round(r['w']*k),joint='curve')
    C=mix(C,tr*(1+.08*n3)[...,None],blur(np.asarray(im,np.float32)/255,.8)*.95)
    # city, port and airfield
    c=sm(3,0,np.maximum(np.maximum(np.abs(x)-372,0),np.maximum(np.maximum(-z-372,z-521),0)));C=mix(C,rgb('#8f8c86'),c*(np.abs(z-444)>77));im=Image.new('L',(W,W),0);q=ImageDraw.Draw(im);q.polygon([((a+E)*k,(b+E)*k) for a,b in PORT.exterior.coords],fill=255);C=mix(C,rgb('#a19d92')*(1+.07*n2+.04*n3)[...,None],np.asarray(im,np.float32)/255)
    c=sm(6,0,np.maximum(np.maximum(1572-x,x-1626),np.maximum(-185-z,z-285)));C=mix(C,rgb('#b3aa97')*(1+.05*n2)[...,None],c)
    c=(np.maximum(np.abs(x),0)<331)&(z>372)&(z<521);C=mix(C,rgb('#cdbf9f')*(1+.05*n2)[...,None],c*1.);lawn=c&(np.abs(z-452)<6)|c&(z>372)&(z<392);C=mix(C,rgb('#6f9a42')*(1+.1*n2)[...,None],lawn*.95)
    for a,b in((-300,-60),(-300,60)):
        g=(np.maximum(np.abs(x-a),np.abs(z-b))<49);C=mix(C,rgb('#6f9c42')*(1+.12*n2+.05*n3)[...,None],g*1.);w=g&((np.minimum(np.abs((x-a)-(z-b)),np.abs((x-a)+(z-b)))/1.41<3)|(np.abs(np.hypot(x-a,z-b)-14)<4.5));C=mix(C,rgb('#d6c49c'),blur(w.astype(np.float32),.7))
    # what light the hills leave: hollows are darker, ridges brighter
    hb=np.maximum(h,0);ao=np.clip((hb-blur(hb,18))*.012,-.22,.12)+np.clip((hb-blur(hb,5))*.03,-.12,.08);C*=(1+ao+.030*n4*(1-.6*M[SNOW]))[...,None];return np.clip(C,0,255).astype(np.uint8),wood
TREES=dict(giant=7,jtree=4,palm2=3,bamboo=3,banana=2,fern=1.5,fir1=3.4,fir2=2.8,fir3=4,fir4=3.4,tree1=4,tree2=2.6,tree3=4.6,olive=2.6,blossom=3,bush=1.6,cypress=1.8)
