"""BUILDS THE ISLAND: python world.py <props.bin> <out folder> [size of a picture to look at]
Writes isle.bin (heights, roads, things, road shapes) and isle.webp (the ground seen from above)"""
import sys,os,time,json,gzip,struct,pickle,hashlib,numpy as np
from land import *
import shapely,place,mesh
from paint import paint
zz=lambda d:np.where(d<0,-2*d-1,2*d).astype(np.uint16)
def planes(a):a=np.asarray(a,np.uint16).ravel();return (a&255).astype(np.uint8).tobytes()+(a>>8).astype(np.uint8).tobytes()
def d16(a):
    """differences from one number to the next, small ones first"""
    a=np.asarray(np.round(a),np.int64).ravel();d=np.diff(np.r_[0,a]);d=(d+32768)%65536-32768;return planes(zz(d))
def sunshade(H,el=.5):
    """which slopes lie in the shade of a mountain"""
    c=math.sqrt(1-el*el*.8);v=np.array([-.55*c,el,.83*c]);v/=np.linalg.norm(v);l=math.hypot(v[0],v[2]);tan=v[1]/l;s=np.ones_like(H)
    for k in range(1,70):
        q=k*7.+k*k*.12;h=sample(H,X+v[0]/l*q,Z+v[2]/l*q);s=np.minimum(s,np.clip((H+1.2+q*tan-h)/(q*.05+2)+.4,0,1))
    return ndi.gaussian_filter(s,.8)
def kinds(H,D,s):
    """what the wheels feel, every twelve metres: 0 grass 1 sand 2 rock 3 snow 4 ice 5 field 6 stone"""
    x,z=X[::2,::2],Z[::2,::2];h=H[::2,::2];M=mix8(x,z);k=np.zeros(x.shape,np.uint8);t=M.argmax(0);k[t==DESERT]=1;k[t==CANYON]=2;k[t==SNOW]=3;k[(h<2.6)&(t!=SNOW)]=1;k[np.hypot((x-ICE[0])/ICE[2],(z-ICE[1])/ICE[3])<1.02]=4;return k
if __name__=='__main__':
    t=time.time();say=lambda *a:print(round(time.time()-t,1),*a,flush=True);from PIL import Image,ImageDraw
    head=place.load(sys.argv[1]);out=sys.argv[2];H,D=natural();L=roads(H,D);H=carve(H,L);say('land')
    # the tunnel: high ground behind its mouths, a way in through the hill
    ring=[r for r in L if r['name']=='ring'][0];ti=np.where(ring['tunnel'])[0];mouths=[];holes=[]
    ends=[(ti[0],1),(ti[-1],-1)]
    for i,sg in ends:
        p=ring['line'][i];tt=ring['t'][i]*sg;y=ring['y'][i];a=(X-p[0])*tt[0]+(Z-p[1])*tt[1];b=np.abs(-(X-p[0])*tt[1]+(Z-p[1])*tt[0]);front=(a<0)&(a>-34)&(b<13);H=np.where(front,np.minimum(H,y-.34),H);back=(a>=0)&(a<60)&(b<17);H=np.where(back,np.maximum(H,y+11.2),H);side=(a>=-3)&(a<9)&(b>=17)&(b<24);H=np.where(side,np.maximum(H,y+8),H)
        cx,cz=X[:-1,:-1]+G/2,Z[:-1,:-1]+G/2;a=(cx-p[0])*tt[0]+(cz-p[1])*tt[1];b=np.abs(-(cx-p[0])*tt[1]+(cz-p[1])*tt[0]);q=np.where((np.abs(a)<7.6)&(b<11.5));holes+=[int(j*(N-1)+k) for j,k in zip(*q)];mouths.append((float(p[0]),float(y),float(p[1]),math.atan2(tt[0],tt[1])))
    s=place.everything(H,D,L,head)
    for x,y,z,yaw in mouths:s.put('portal',x,z,yaw,1,y=y,test=False)
    # no scraps of land left over in the sea
    lab,k=ndi.label(H>0);big=np.bincount(lab.ravel());H=np.where((lab>0)&(big[lab]<14),-1.2,H)
    say('placed',len(s.items));
    if os.environ.get('PAINT')=='0' and os.path.exists(out+'/isle.pkl'):C=pickle.load(open(out+'/isle.pkl','rb'))[4]
    else:C,wood=paint(H,D,L,s);Image.fromarray(C).save(out+'/isle.webp',quality=84,method=4);say('painted',os.path.getsize(out+'/isle.webp'))
    B,allr,pc=mesh.build(H,L);say('roads')
    # small things may not stand on the tarmac where two roads meet
    small={n for n in head if head[n].get('soft') and n!='smash'}|{'stop','mast'};tar=allr.buffer(.3);shapely.prepare(tar);on=shapely.contains_xy(tar,[i[1] for i in s.items],[i[3] for i in s.items]);gone=[i for i,o in zip(s.items,on) if o and i[0] in small];s.items=[i for i,o in zip(s.items,on) if not(o and i[0] in small)];say('taken off the road',len(gone),sorted({i[0] for i in gone}))
    # ---- packing ----
    body=[];at=0;info={}
    def add(part,b,**m):
        global at
        info[part]=dict(at=at,**m);body.append(b);at+=len(b)
    q=np.round((H+40)*20).astype(np.int64);p=np.zeros_like(q);p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];p[0,1:]=q[0,:-1];p[1:,0]=q[:-1,0];add('height',planes(zz(q-p)),n=N,step=G,edge=E,lift=40,k=20)
    sh=np.round(sunshade(H)[::2,::2]*255).astype(np.uint8);dd=np.diff(np.concatenate([np.zeros((sh.shape[0],1),np.int16),sh.astype(np.int16)],1),axis=1);add('shade',(dd&255).astype(np.uint8).tobytes(),n=sh.shape[0]);k=kinds(H,D,s);add('kind',k.tobytes(),n=k.shape[0])
    R=[]
    for r in L:
        n=len(r['line']);f=(r['bridge']>0)|(r['tunnel']>0)*2;R.append(dict(name=r['name'],kind=r['kind'],w=r['w'],closed=int(r['closed']),n=n,flags=[[int(i),int(f[i])] for i in range(n) if f[i]!=(f[i-1] if i else 0)]));add('road_'+r['name'],d16(r['line'][:,0]*16)+d16(r['line'][:,1]*16)+d16(r['y']*100))
    names=sorted({i[0] for i in s.items});cols=sorted({c for i in s.items for c in(i[6],i[7])});assert len(names)<256 and len(cols)<256,(len(names),len(cols));ci={c:i for i,c in enumerate(cols)};cell=lambda i:int((i[3]+E)//64)*60+int((i[1]+E)//64);I=sorted(s.items,key=lambda i:(cell(i),names.index(i[0])));cnt=np.zeros(3600,np.int64)
    for i in I:cnt[cell(i)]+=1
    u8=lambda a:np.asarray(a,np.uint8).tobytes();add('things',planes(cnt)+u8([names.index(i[0]) for i in I])+planes([round((i[1]+E)*17) for i in I])+planes([round((i[3]+E)*17) for i in I])+planes([round((i[2]+40)*100) for i in I])+planes([round(i[4]/(2*math.pi)*65536)%65536 for i in I])+u8([min(255,round(i[5]*100)) for i in I])+u8([ci[i[6]] for i in I])+u8([ci[i[7]] for i in I]),n=len(I))
    T=[]
    for (i,j),(K,V,Q) in sorted(B.t.items()):
        # corners in the order in which they are used, that packs better
        o=list(dict.fromkeys(Q));inv={a:b for b,a in enumerate(o)};V=np.array([V[a] for a in o]);Q=np.array([inv[a] for a in Q]);assert len(V)<65536 and V[:,[0,2]].min()>-15000 and V[:,[0,2]].max()<50000 and abs(V[:,[1,3,4]]).max()<32768,(i,j,V.min(0),V.max(0));T.append([i,j,len(V),len(Q)])
        add(f'tile_{i}_{j}',b''.join(d16(V[:,k]) for k in range(5))+u8(V[:,5])+u8(V[:,6])+b''.join(np.asarray(V[:,k],np.int8).tobytes() for k in(7,8,9))+d16(Q))
    spots={k:v for k,v in s.spots.items()};ringd=lambda x,z:0
    meta=dict(v=1,E=E,hubs=[list(h) for h in HUB],lag=LAG,city=dict(y=CY,step=STEP,lim=LIM,plan=place.PLAN),harbour=HY,roads=R,models=names,colours=cols,tiles=T,tile=mesh.TILE,holes=holes,mouths=mouths,plates=[[[[round(a,2),round(b,2)] for a,b in list(p.exterior.coords)[:-1]],y] for p,y in PLATES],river=[[round(float(a),1),round(float(b),1),round(float(c),2)] for (a,b),c in list(zip(RIVER,RL))[::3]],lake=list(LAKE),ice=list(ICE),spots=json.loads(json.dumps(spots,default=float)),parts=info)
    j=json.dumps(meta,separators=(',',':')).encode();raw=struct.pack('<I',len(j))+j+b''.join(body);z=gzip.compress(raw,9,mtime=0);open(out+'/isle.bin','wb').write(z);say('packed',len(z),'header',len(j),{k:len(gzip.compress(b,9)) for k,b in zip(info,body) if k in('height','shade','kind','things')},'roads+tiles',len(gzip.compress(b''.join(b for k,b in zip(info,body) if k[:4] in('road','tile')),9)))
    pickle.dump((H,D,L,s.items,C),open(out+'/isle.pkl','wb'))
    if len(sys.argv)>3:
        W=int(sys.argv[3]);im=Image.fromarray(C).resize((W,W),Image.LANCZOS) if W!=C.shape[0] else Image.fromarray(C);d=ImageDraw.Draw(im);k=W/(2*E)
        CC=dict(ring='#3f4248',road='#4a4d52',street='#4f5257',lane='#66625c',runway='#5a5d62')
        for r in L:
            if r['kind']=='dirt':continue
            p=[((a+E)*k,(b+E)*k) for a,b in r['line']];p+=p[:1] if r['closed'] else [];d.line(p,fill=CC[r['kind']],width=max(1,round(r['w']*k)))
        for n,x,y,z,yaw,q,a,b,tag in s.items:
            f=head[n];r=max(f['hi'][0]-f['lo'][0],f['hi'][2]-f['lo'][2])
            if r>5.5 and not f.get('two'):d.polygon([((u+E)*k,(v+E)*k) for u,v in s.poly(n,x,z,yaw,q).exterior.coords],fill='#%06x'%(a if a!=0xffffff else 0xc8b8a0))
        im.save(out+'/map3.png')
    say('done')
