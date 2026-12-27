"""a picture of the island from above, to judge the map while it is being made"""
import numpy as np
from land import *
from PIL import Image,ImageDraw
def see(H,L,out,W=1500,col=None):
    k=W/(2*E)
    if col is None:
        gz,gx=np.gradient(H,G);s=1/np.sqrt(1+gx**2+gz**2);l=np.clip((.55*gx*1+.6*gz*1+.6)*s,.1,1.3);c=np.where(H[...,None]<0,np.array([40,110,170]),np.array([120,150,90])+np.clip(H,0,280)[...,None]*np.array([.45,.3,.55]));c=np.clip(c*l[...,None]*1.2,0,255).astype(np.uint8);im=Image.fromarray(c).resize((W,W),Image.BICUBIC)
    else:im=Image.fromarray(col).resize((W,W),Image.LANCZOS)
    d=ImageDraw.Draw(im);C=dict(ring='#ffd23f',road='#f2f2f2',street='#dddddd',lane='#ff9f6b',dirt='#8a5a32',runway='#9fb0ff')
    for r in L:
        p=[((a+E)*k,(b+E)*k) for a,b in r['line']]
        if r['closed']:p.append(p[0])
        d.line(p,fill=C[r['kind']],width=max(1,round(r['w']*k)))
        for (a,b),f,t in zip(p,r['bridge'],r['tunnel']):
            if f or t:d.ellipse((a-2,b-2,a+2,b+2),fill='#e0202f' if f else '#101010')
    return im
if __name__=='__main__':
    import time,sys;t=time.time();H,D=natural();print('natural',round(time.time()-t,1));L=roads(H,D);print('roads',round(time.time()-t,1));H2=carve(H,L);print('carve',round(time.time()-t,1),H2.min(),H2.max())
    for r in L:
        g=np.abs(np.diff(r['y']))/r['step'];x,z=r['line'].T;c=sample(H,x,z)-r['y'];k=r['t'];a=np.unwrap(np.arctan2(k[:,1],k[:,0]));cv=np.abs(np.diff(a)/r['step']).max() if len(a)>2 else 0;print(f"{r['name']:8} {len(x)*r['step']:6.0f} m  y {r['y'].min():5.1f}..{r['y'].max():5.1f}  steep {g.max()*100:4.1f}%  cut {c.max():5.1f} fill {-c.min():5.1f}  tightest {1/max(1e-6,cv):4.0f} m")
    see(H2,L,sys.argv[1]).save(sys.argv[1])
