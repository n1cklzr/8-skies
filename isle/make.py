"""Builds every model and packs them into props.bin: python make.py [names...]   (needs Blender's python module only for its ray caster)
header (JSON, length in the first four bytes): mats [[r,g,b,kind,slot]], models {name:{L:[[points,indices,offset]...],u,meta}}"""
import sys,os,json,gzip,struct,time,importlib
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from reg import *
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
DISTRICTS=['coast','city','harbour','desert','canyon','snow','jungle','common','bridgem']
for d in DISTRICTS:
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),d+'.py')):importlib.import_module(d)
RAYS=[]
for n in(72,40,24):
    H=[]
    for i in range(n):u=(i+.5)/n;a=i*2.39996;r=math.sqrt(u);H.append((r*math.cos(a),r*math.sin(a),math.sqrt(1-u)))
    RAYS.append(H)
def shade(m,reach):
    """how much sky every corner sees"""
    P=[];I=[]
    for t in m.T:
        if t[2] in('glass','glassd'):pass
        k=len(P);P+=[V(q) for q in t[0]];I.append((k,k+1,k+2))
    e=60;k=len(P);g=m.meta.get('ground',0);P+=[V((-e,g,-e)),V((-e,g,e)),V((e,g,e)),V((e,g,-e))];I+=[(k,k+1,k+2),(k,k+2,k+3)];T=BVHTree.FromPolygons(P,I);H=RAYS[m.L];C={}
    def ao(p,n):
        key=(round(p[0]*200),round(p[1]*200),round(p[2]*200),round(n[0]*20),round(n[1]*20),round(n[2]*20))
        if key in C:return C[key]
        n=V(n);t=n.cross(V((0,1,0)) if abs(n[1])<.9 else V((1,0,0))).normalized();b=n.cross(t);o=V(p)+n*.02;c=0
        for x,y,z in H:
            h=T.ray_cast(o,t*x+b*y+n*z,reach)
            if h[0] is not None:c+=1-min(1,h[3]/reach)**.7
        C[key]=v=.22+.78*max(0,1-c/len(H));return v
    return ao
def pack(m):
    reach=max(1.2,min(5,m.meta.get('ao',max(max(abs(c) for c in q) for t in m.T for q in t[0])*.45)));ao=shade(m,reach);K={};P=[];N=[];A=[];X=[];I=[];D=[];Q=[]
    for p,n,mt,k,uv in m.T:
        F=[];c=[sum(q[e] for q in p)/len(p) for e in range(3)]
        for i in range(len(p)):
            q=p[i];w=n[i]
            # pulled a little towards the middle, so that corners inside a wall do not come out black
            a=ao([q[e]*.94+c[e]*.06 for e in range(3)],w) if k is None else k[i] if isinstance(k,(list,tuple)) else k
            key=(round(q[0]*500),round(q[1]*500),round(q[2]*500),round(w[0]*40),round(w[1]*40),round(w[2]*40),mt,round(a*20) if k is not None else -1,(uv[0],uv[1][i]) if uv else 0);j=K.get(key)
            if j is None:j=K[key]=len(P);P.append(q);N.append(w);A.append([0,0]);X.append(mt);D.append((uv[0],*uv[1][i]) if uv else (0,0,0))
            A[j][0]+=a;A[j][1]+=1;F.append(j)
        Q.append((F,k is None))
    A=[a/n for a,n in A]
    # neighbours share their light, which takes the grain out of it
    for _ in range(2 if m.L<2 else 1):
        B=[a*2 for a in A];C=[2]*len(A)
        for F,own in Q:
            if own:
                for a,b in zip(F,F[1:]+F[:1]):B[a]+=A[b];C[a]+=1;B[b]+=A[a];C[b]+=1
        A=[b/c for b,c in zip(B,C)]
    for F,own in Q:
        if len(F)==3:I+=F
        elif abs(A[F[0]]-A[F[2]])<=abs(A[F[1]]-A[F[3]]):I+=[F[0],F[1],F[2],F[0],F[2],F[3]]
        else:I+=[F[1],F[2],F[3],F[1],F[3],F[0]]
    return np.array(P,np.float64),np.array(N),np.array(A),X,np.array(I),np.array(D)
def work(name):
    """one model in all three versions, or what is left of it from last time if nothing has changed"""
    import hashlib,pickle,inspect
    fn,seed,meta=MODELS[name];src=inspect.getsourcefile(fn);key=hashlib.sha1(b''.join(open(f,'rb').read() for f in(src,os.path.join(HERE,'kit.py'),os.path.join(HERE,'make.py')))+name.encode()).hexdigest();f=CACHE and os.path.join(CACHE,name+'.pkl')
    if f and os.path.exists(f):
        k,v=pickle.load(open(f,'rb'))
        if k==key:return name,v
    out=[]
    for l in range(3):
        del SIGNS[:];m=Mesh(name,l,seed);m.meta=dict(meta);fn(m);P,N,A,X,I,D=pack(m);out.append((P,N,A,X,I,D,list(SIGNS)))
        if l==0:info=(m.solid,m.glows,m.decks,m.meta.get('spin'))
    if f:pickle.dump((key,(out,info)),open(f,'wb'))
    return name,(out,info)
HERE=os.path.dirname(os.path.abspath(__file__));CACHE=os.environ.get('PROPS_CACHE','')
# trees and bushes: they may get simpler closer by than houses
LEAFY=set('sage dryg tree1 tree2 tree3 blossom giant jtree olive bamboo bush palm palm2 bougain hedge banana fir1 fir2 fir3 fir4 cypress fern reeds deadtree joshua saguaro saguaro2 prickly flowers'.split())
def main():
    import multiprocessing as mp
    want=sys.argv[1:];mats=[];body=[];at=0;out={};t0=time.time();tot=[0,0,0];signs=[];dst=os.environ.get('PROPS',os.path.join(HERE,'..','props.bin'));zz=lambda d:np.where(d<0,-2*d-1,2*d).astype(np.uint16)
    names=[n for n in MODELS if not want or n in want]
    with mp.get_context('fork').Pool(4) as pool:done=pool.map(work,names,chunksize=1)
    for name,(vs,(solid,glow,deck,spin)) in done:
        meta=MODELS[name][2];L=[];M=dict(meta);unit=None;cnt=[]
        for l in range(3):
            P,N,A,X,I,D,sg=vs[l]
            if l==0:
                r=np.abs(P).max()+.01;unit=min(2000,int(32700/r));M['u']=unit;M['lo']=[round(float(v),2) for v in P.min(0)];M['hi']=[round(float(v),2) for v in P.max(0)];M['solid']=solid;M['glow']=glow
                if deck:M['deck']=deck
                if spin:M['spin']=spin
            n=len(P);assert n<65536,(name,n)
            # the signs of this model get their numbers in the list of all signs
            if sg:
                for s in sg:
                    if s not in signs:signs.append(s)
                D=D.copy();b=np.array([x=='board' for x in X]);D[b,0]=[signs.index(sg[v]) for v in D[b,0]]
            p=np.round(P*unit).astype(np.int32).astype(np.int16);s=np.abs(N).sum(1,keepdims=True);o=N/s;ox,oy,oz=o.T;f=oz<0;tx=np.where(f,(1-np.abs(oy))*np.where(ox<0,-1,1),ox);ty=np.where(f,(1-np.abs(ox))*np.where(oy<0,-1,1),oy)
            q=[]
            for k in range(3):d=zz(np.diff(p[:,k].astype(np.int32),prepend=0).astype(np.int16).astype(np.int32));q+=[(d&255).astype(np.uint8),(d>>8).astype(np.uint8)]
            for k in(tx,ty):v=np.round(k*127).astype(np.int32);q.append((np.diff(v,prepend=0)&255).astype(np.uint8))
            q.append(np.round(np.clip(A,0,1)*255).astype(np.uint8))
            for x in X:
                if x not in mats:mats.append(x)
            q.append(np.array([mats.index(x) for x in X],np.uint8));q+=[D[:,k].astype(np.uint8) for k in range(3)];d=zz(np.diff(I.astype(np.int32),prepend=0).astype(np.int16).astype(np.int32));q+=[(d&255).astype(np.uint8),(d>>8).astype(np.uint8)]
            b=np.concatenate(q).tobytes();body.append(b);L.append([n,len(I),at]);at+=len(b);tot[l]+=len(I)//3;cnt.append(len(I)//3)
        for k in('ao','ground'):M.pop(k,None)
        if name in LEAFY:M['leaf']=1
        out[name]=dict(L=L,**M)
        if os.environ.get('LIST'):print(name.ljust(10),cnt)
    h=json.dumps(dict(mats=[[*MAT[x][0],MAT[x][1],MAT[x][2]] for x in mats],models=out,signs=[[t,dict(st),a] for t,st,a in signs]),separators=(',',':')).encode();raw=struct.pack('<I',len(h))+h+b''.join(body);open(dst,'wb').write(gzip.compress(raw,9,mtime=0));print('models',len(out),'triangles',tot,'signs',len(signs),'unpacked',len(raw),'packed',os.path.getsize(dst),'seconds',round(time.time()-t0,1))
main()
