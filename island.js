/* THE ISLAND: an open world for driving with friends. One seed, so it is the same island on every phone and nothing about it has to be sent.
   Made of square pieces that are built as you come near them. One small shader draws all of it. x is east, z is south, metres. */
'use strict';
const Island=(()=>{
  const SIZE=256,SEA=0,R0=4100,CITY_R=560,TAU=Math.PI*2;
  let T=null,ren=null,scene=null,cam=null,canvas=null,on=false,ready=false,U_={},mat=null,dome=null,sea=null,box=null,map=null,mapCtx=null,coinsMesh=null;
  const lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  const rnd=(x,z,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
  const noise=(x,z,s)=>{const i=floor(x),j=floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(rnd(i,j,s),rnd(i+1,j,s),a),lerp(rnd(i,j+1,s),rnd(i+1,j+1,s),a),b)};
  const hills=(x,z,s)=>noise(x/420,z/420,s)*.62+noise(x/150,z/150,s+1)*.28+noise(x/52,z/52,s+2)*.1;

  /* ================= WHERE THE EIGHT WORLDS LIE ================= */
  const HUB={[CITY]:[0,0],[COAST]:[-2600,1750],[BRIDGE]:[0,2900],[HARBOUR]:[2450,2000],[DESERT]:[3000,-200],[CANYON]:[2150,-2450],[SNOW]:[-300,-3000],[JUNGLE]:[-2750,-1200]};
  const near8=[],W8=new Float64Array(8);
  /* how much of each world there is at a spot; adds up to 1 */
  function mixAt(x,z){
    const wx=x+(noise(x/300,z/300,91)-.5)*340,wz=z+(noise(x/300,z/300,92)-.5)*340;let lo=1e9;
    for(let w=0;w<8;w++){const [a,b]=HUB[w];near8[w]=Math.hypot(wx-a,wz-b)+(w==CITY?620:w==BRIDGE?250:0);lo=min(lo,near8[w])}
    let t=0;for(let w=0;w<8;w++)t+=W8[w]=Math.exp((lo-near8[w])/110);for(let w=0;w<8;w++)W8[w]/=t;return W8;
  }
  const regionAt=(x,z)=>{const m=mixAt(x,z);let b=0;for(let w=1;w<8;w++)if(m[w]>m[b])b=w;return b};
  function wild(x,z){
    const m=mixAt(x,z),n=hills(x,z,3);let h=0;
    if(m[COAST]>.004)h+=m[COAST]*(5+n*34);
    if(m[BRIDGE]>.004)h+=m[BRIDGE]*(-26+n*10);
    if(m[CITY]>.004)h+=m[CITY]*(8+n*3);
    if(m[HARBOUR]>.004)h+=m[HARBOUR]*(3.5+n*3);
    if(m[DESERT]>.004)h+=m[DESERT]*(10+n*20+Math.sin((x+z*.4)/46+n*6)*1.6);
    if(m[CANYON]>.004){const q=noise(x/330,z/330,21)*4.2+noise(x/90,z/90,22)*.5,s=floor(q),f=q-s;h+=m[CANYON]*(12+(s+smooth(.62,.86,f))*34)}
    if(m[SNOW]>.004){const r=1-abs(noise(x/520,z/520,31)*2-1);h+=m[SNOW]*(34+r*r*190+n*45)}
    if(m[JUNGLE]>.004)h+=m[JUNGLE]*(7+n*62);
    const r=Math.hypot(x,z),a=Math.atan2(z,x),edge=R0+260*Math.sin(a*3+1)+170*Math.sin(a*7+2)+200*(noise(x/260,z/260,51)-.5);
    h=lerp(h,-30,smooth(edge-520,edge+40,r));
    return lerp(h,8,1-smooth(CITY_R+60,CITY_R+330,max(abs(x),abs(z))));
  }

  /* ================= THE ROADS =================
     a ring through every world, a grid of streets in the city, and spokes between them */
  const RING=[[-2600,1600],[-1900,2380],[-1000,2760],[0,2880],[1000,2760],[1800,2420],[2450,1900],[3020,950],[3120,-200],[2900,-1450],[2150,-2350],[950,-2920],[-300,-2960],[-1600,-2580],[-2650,-1350],[-3120,-150],[-3050,850]];
  const SPOKES=[[[480,320],[1100,520],[1700,1250],[2450,1900]],[[480,0],[1250,-260],[2200,120],[3120,-200]],[[480,-480],[900,-1000],[1650,-1450],[2150,-2350]],[[0,-480],[-160,-1150],[260,-1900],[-300,-2960]],[[-480,-160],[-1150,-420],[-1750,-1150],[-2650,-1350]],[[-480,160],[-1150,420],[-1700,1250],[-2600,1600]]];
  const roads=[],grid=new Map(),CELL=128,STEP=10;
  const keyOf=(i,j)=>i*4096+j;
  function curve(p,closed){
    const o=[],n=p.length,at=i=>closed?p[(i+n)%n]:p[clamp(i,0,n-1)];
    for(let i=0;i<(closed?n:n-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),k=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/STEP);
      for(let j=0;j<k;j++){const t=j/k,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t);o.push([f(0),f(1)])}}
    if(!closed)o.push(p[n-1].slice());return o;
  }
  function level(r,rounds){
    const n=r.x.length,k=11;for(let q=0;q<rounds;q++){const s=r.y.slice();for(let i=0;i<n;i++){let t=0,c=0;for(let j=-k;j<=k;j++){let a=i+j;if(r.closed)a=(a+n)%n;else if(a<0||a>=n)continue;t+=s[a];c++}r.y[i]=t/c}}
  }
  function lay(points,w,o={}){
    const r={id:roads.length,w,closed:!!o.closed,street:!!o.street,x:points.map(p=>p[0]),z:points.map(p=>p[1]),y:[],s:[],bridge:[],tx:[],tz:[]},n=points.length;
    for(let i=0;i<n;i++){const b=wild(r.x[i],r.z[i]);r.y[i]=b<3?17:max(b,3.4);r.bridge[i]=b<1.2}
    if(!r.street){level(r,4);
      /* no climb steeper than a real mountain road */
      for(let q=0;q<4;q++){for(let i=0;i<n*(r.closed?2:1);i++){const a=i%n,b=(i+1)%n;if(!r.closed&&!b)continue;r.y[b]=clamp(r.y[b],r.y[a]-1.25,r.y[a]+1.25)}level(r,1)}}
    /* both ends of a side road meet the road they join at its own height */
    if(o.ends)for(const [e,y] of[[0,o.ends[0]],[n-1,o.ends[1]]]){const d=y-r.y[e];for(let i=0;i<n;i++){const t=1-abs(i-e)/26;if(t>0)r.y[i]+=d*t*t*(3-2*t)}}
    let s=0;for(let i=0;i<n;i++){const a=r.closed?(i+n-1)%n:max(0,i-1),b=r.closed?(i+1)%n:min(n-1,i+1),l=Math.hypot(r.x[b]-r.x[a],r.z[b]-r.z[a])||1;r.tx[i]=(r.x[b]-r.x[a])/l;r.tz[i]=(r.z[b]-r.z[a])/l;r.s[i]=s;const c=(i+1)%n;s+=Math.hypot(r.x[c]-r.x[i],r.z[c]-r.z[i])}
    roads.push(r);
    for(let i=0;i<(r.closed?n:n-1);i++){const j=(i+1)%n,m=64;for(let a=floor((min(r.x[i],r.x[j])-m)/CELL);a<=floor((max(r.x[i],r.x[j])+m)/CELL);a++)for(let b=floor((min(r.z[i],r.z[j])-m)/CELL);b<=floor((max(r.z[i],r.z[j])+m)/CELL);b++){const k=keyOf(a+2048,b+2048);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(r.id,i)}}
    return r;
  }
  function survey(){
    if(roads.length)return;const ring=lay(curve(RING,true),17,{closed:true});
    const line=(x0,z0,x1,z1)=>{const p=[];for(let k=0;k<=96;k++)p.push([lerp(x0,x1,k/96),lerp(z0,z1,k/96)]);lay(p,14,{street:true})};
    for(let k=-3;k<=3;k++){line(k*160,-480,k*160,480);line(-480,k*160,480,k*160)}
    for(const p of SPOKES){const e=p[p.length-1];let b=0,d=1e9;for(let i=0;i<ring.x.length;i++){const q=Math.hypot(ring.x[i]-e[0],ring.z[i]-e[1]);if(q<d){d=q;b=i}}lay(curve(p,false),14,{ends:[8,ring.y[b]]})}
    const land={roads,regionAt,wild,roadsNear,rnd,HUB,CITY_R};Tricks.plan(land);Traffic.plan(land);Homes.plan(land);
  }
  /* the closest point of each road that is near, best first. The list is reused */
  const found=[];
  function roadsNear(x,z){
    found.length=0;const l=grid.get(keyOf(floor(x/CELL)+2048,floor(z/CELL)+2048));if(!l)return found;
    for(let q=0;q<l.length;q+=2){
      const r=roads[l[q]],i=l[q+1],j=(i+1)%r.x.length,ax=r.x[i],az=r.z[i],bx=r.x[j]-ax,bz=r.z[j]-az,t=clamp(((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz||1),0,1),dx=x-ax-bx*t,dz=z-az-bz*t,d=dx*dx+dz*dz;
      let f=null;for(const o of found)if(o.r===r){f=o;break}
      if(!f)found.push({r,i,t,d,y:0});else if(d<f.d){f.i=i;f.t=t;f.d=d}
    }
    for(const f of found){const j=(f.i+1)%f.r.x.length;f.d=Math.sqrt(f.d);f.y=lerp(f.r.y[f.i],f.r.y[j],f.t);f.b=f.r.bridge[f.i]||f.r.bridge[j]}
    if(found.length>1)found.sort((a,b)=>a.d-b.d);return found;
  }
  /* the land with the roads cut into it: just under the tarmac, then easing back to the wild height */
  function height(x,z){
    const h=wild(x,z),l=roadsNear(x,z);let K=0,a=0,b=0;
    for(const f of l){if(f.b)continue;const w=f.r.w/2,k=1-smooth(w+9,w+46,f.d);if(k<=0)continue;K=max(K,k);const q=k/(1+max(0,f.d-w))**2;a+=q*f.y;b+=q}
    return Homes.flat(x,z,b?lerp(h,a/b-.4,K):h);
  }

  /* ================= WRITING SHAPES ================= */
  /* what a corner is made of: place, direction, colour, and what kind of surface (0 plain, 1 glowing, 2 windows, 3 road, 4 shiny, 5 tail light) with two numbers */
  const hexed=new Map(),rgb=c=>{if(typeof c!='string')return c;let v=hexed.get(c);if(!v)hexed.set(c,v=hex(c));return v};
  function Shape(cap=4096){
    let P=new Float32Array(cap*3),N=new Int8Array(cap*4),C=new Uint8Array(cap*4),A=new Float32Array(cap*3),n=0;
    const grow=()=>{const f=(a,K)=>{const b=new K(a.length*2);b.set(a);return b};P=f(P,Float32Array);N=f(N,Int8Array);C=f(C,Uint8Array);A=f(A,Float32Array)};
    const put=(x,y,z,nx,ny,nz,c,k,u,v)=>{if((n+1)*3>P.length)grow();const i=n*3,j=n*4;P[i]=x;P[i+1]=y;P[i+2]=z;N[j]=nx*127;N[j+1]=ny*127;N[j+2]=nz*127;C[j]=c[0];C[j+1]=c[1];C[j+2]=c[2];C[j+3]=255;A[i]=k;A[i+1]=u;A[i+2]=v;n++};
    const S={put,k:0,
      tri(a,b,c,col,uv){col=rgb(col);const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.sqrt(x*x+y*y+z*z)||1;x/=l;y/=l;z/=l;const k=S.k;put(a[0],a[1],a[2],x,y,z,col,k,uv?uv[0]:0,uv?uv[1]:0);put(b[0],b[1],b[2],x,y,z,col,k,uv?uv[2]:0,uv?uv[3]:0);put(c[0],c[1],c[2],x,y,z,col,k,uv?uv[4]:0,uv?uv[5]:0)},
      quad(a,b,c,d,col,uv){S.tri(a,b,c,col,uv&&[uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]]);S.tri(a,c,d,col,uv&&[uv[0],uv[1],uv[4],uv[5],uv[6],uv[7]])},
      /* a box standing on y. o: yaw, roof colour, bays (windows), top (scale of the upper face) */
      box(x,y,z,w,h,d,col,o={}){
        const c=cos(o.yaw||0),s=sin(o.yaw||0),t=o.top??1,p=(a,b,e)=>{const k=b?t:1,X=a*w/2*k,Z=e*d/2*k;return [x+X*c+Z*s,y+(b?h:0),z-X*s+Z*c]};
        const f=[[-1,1],[1,1],[1,-1],[-1,-1]],was=S.k;
        for(let i=0;i<4;i++){const a=f[i],b=f[(i+1)%4],L=i%2?d:w;let uv=null;if(o.bays){S.k=o.shops?2.2:2;const m=max(1,round(L/o.bays)),q=max(1,round(h/(o.floor||3.6)));uv=[0,0,m,0,m,q,0,q]}S.quad(p(a[0],0,a[1]),p(b[0],0,b[1]),p(b[0],1,b[1]),p(a[0],1,a[1]),col,uv);S.k=was}
        if(t>0)S.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),o.roof||col);
      },
      /* a round post or cone: r at the foot, r2 at the top */
      cone(x,y,z,r,r2,h,m,col,lean=0){for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,q=(e,k,t)=>[x+cos(e)*k+(t?lean:0),y+(t?h:0),z+sin(e)*k];if(r2>.01)S.quad(q(b,r,0),q(a,r,0),q(a,r2,1),q(b,r2,1),col);else S.tri(q(b,r,0),q(a,r,0),[x+lean,y+h,z],col);if(r2>.3)S.tri([x+lean,y+h,z],q(b,r2,1),q(a,r2,1),col)}},
      /* a lump: a rough ball with flat sides */
      ball(x,y,z,r,sq,col,col2,m=6){const R=[[-.55,.8],[.25,1],[.8,.6]],q=(i,k)=>{const a=(i+k*.5)/m*TAU;return [x+cos(a)*r*R[k][1],y+r*sq*R[k][0],z+sin(a)*r*R[k][1]]};for(let i=0;i<m;i++){for(let k=0;k<2;k++)S.quad(q(i+1,k),q(i,k),q(i,k+1),q(i+1,k+1),k?col:col2||col);S.tri(q(i+1,2),q(i,2),[x,y+r*sq,z],col)}},
      get n(){return n},
      done(ox=0,oy=0,oz=0,rad=0,idx=null){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P.slice(0,n*3),3));g.setAttribute('normal',new T.BufferAttribute(N.slice(0,n*4),4,true));g.setAttribute('color',new T.BufferAttribute(C.slice(0,n*4),4,true));g.setAttribute('aux',new T.BufferAttribute(A.slice(0,n*3),3));if(idx)g.setIndex(idx);if(rad)g.boundingSphere=new T.Sphere(new T.Vector3(ox,oy,oz),rad);else g.computeBoundingSphere();return g},
      clear(){n=0;S.k=0}};
    return S;
  }

  /* ================= WHAT GROWS AND STANDS THERE ================= */
  const PLANT={
    palm(S,x,y,z,r){const h=6+r()*4,l=(r()-.5)*2.4;S.cone(x,y,z,.3,.2,h,5,'#8a6a48',l);const X=x+l,Y=y+h,a0=r()*6;for(let i=0;i<7;i++){const a=a0+i/7*TAU,c=cos(a),s=sin(a),A=[X,Y,z],M=[X+c*1.9,Y+.55,z+s*1.9],E=[X+c*3.7,Y-1.1,z+s*3.7],q=.62;S.tri(A,[M[0]-s*q,M[1],M[2]+c*q],[M[0]+s*q,M[1],M[2]-c*q],'#4f9a47');S.tri([M[0]-s*q,M[1],M[2]+c*q],E,[M[0]+s*q,M[1],M[2]-c*q],'#3f8a42')}},
    pine(S,x,y,z,r){const h=7+r()*7,k=h*.24;S.cone(x,y,z,.32,.25,h*.2,5,'#5b4130');for(let i=0;i<3;i++){const a=.16+i*.25;S.cone(x,y+h*a,z,k*(1-i*.24),0,h*.4,6,i%2?'#2c6a5b':'#235a4e')}S.cone(x,y+h*.86,z,k*.24,0,h*.2,6,'#f6faff')},
    tree(S,x,y,z,r){const h=3+r()*2;S.cone(x,y,z,.28,.2,h,5,'#6b4a33');S.ball(x,y+h+1.1,z,2.2+r(),.9,'#4f9a52','#3a7d46')},
    giant(S,x,y,z,r){const h=13+r()*10;S.cone(x,y,z,.9,.45,h,6,'#6e4a34');const k=4.6+r()*2.6;S.ball(x,y+h,z,k,.42,'#3c8a4d','#2c6a40',7);S.ball(x+k*.5,y+h+1.5,z+k*.2,k*.65,.45,'#4d9f56','#357a47',6)},
    fern(S,x,y,z,r){const a0=r()*6;for(let i=0;i<5;i++){const a=a0+i/5*TAU,c=cos(a),s=sin(a);S.tri([x-s*.3,y+.2,z+c*.3],[x+c*2,y+1.2,z+s*2],[x+s*.3,y+.2,z-c*.3],i%2?'#55b153':'#43a04a')}},
    cactus(S,x,y,z,r,c='#4e7d46'){const h=3+r()*3;S.cone(x,y,z,.42,.36,h,6,c);const s=r()<.5?1:-1,a=y+h*.45;S.box(x+s*.8,a,z,1.2,.45,.45,c);S.cone(x+s*1.3,a,z,.26,.22,h*.36,5,c)},
    rock(S,x,y,z,r,c='#b5522f',size=1){const k=(1+r()*2.6)*size;S.ball(x,y+k*.35,z,k,.8,c,null,5)},
    joshua(S,x,y,z,r){const c='#46526e';S.cone(x,y,z,.35,.28,3,5,c,.3);for(const [dx,h] of[[-1.3,1.8],[1.5,2.4],[.3,3]]){S.cone(x+.3,y+2.6,z,.2,.16,h,4,c,dx);S.ball(x+.3+dx,y+2.6+h,z,.9,.9,'#4f7269','#3e5c5c',5)}},
    umbrella(S,x,y,z,r){S.cone(x,y,z,.06,.06,2.2,4,'#f4efe4');S.cone(x,y+1.9,z,1.6,0,.7,8,['#e2362b','#ffcb3d','#2fa9d6','#ff7f50'][floor(r()*4)])},
    house(S,x,y,z,r){
      const w=7+r()*4,d=6+r()*3,h=4+r()*3.5,a=r()*3,dome=r()<.5,c=cos(a),s=sin(a),B=(u,v,e,W,h2,D,col,o={})=>S.box(x+u*c+e*s,y+v,z-u*s+e*c,W,h2,D,col,{yaw:a,...o}),blue='#2f6fbd';
      B(0,-3,0,w,h+3,d,'#f7f5ef',{roof:'#ece7db'});if(dome){B(0,h,0,5.4,.5,5.4,'#fdfcf8');S.ball(x,y+h+.7,z,2.5,.95,'#2f73c4','#2a66b0',S.fine?9:6)}else B(w*.16,h,0,w*.55,2.6,d*.7,'#fdfcf8',{roof:'#e2dccd'});
      if(!S.fine)return;
      /* shutters on every side, a door, a low wall, and flowers climbing up a corner */
      for(const e of[-1,1]){for(const u of[-.3,.3])B(w*u,1.3,e*(d/2+.03),1,1.4,.1,blue);B(e*(w/2+.03),1.5,0,.1,1.4,1,blue);if(h>5.6)B(0,h-1.9,e*(d/2+.03),1,1.2,.1,blue)}
      B(0,0,d/2+.04,1.2,2.2,.1,'#255a9c');B(0,-1,d/2+2.4,w*.8,1.5,.3,'#efeadd');if(r()<.6){const q=(r()<.5?-1:1)*w/2;S.ball(x+q*c+d/2*s,y+1.4,z-q*s+d/2*c,1.25,1.5,'#e0468f','#c23a7c',5)}},
    cypress(S,x,y,z,r){const h=6+r()*5;S.cone(x,y+.4,z,.9,.72,h*.45,6,'#2f5d3c');S.cone(x,y+.4+h*.45,z,.72,0,h*.55,6,'#376a45')},
    olive(S,x,y,z,r){const h=1.5+r();S.cone(x,y,z,.3,.2,h,4,'#77604a');S.ball(x,y+h+.7,z,1.8+r()*.6,.75,'#8ea36b','#6f8757',6);S.ball(x+1.1,y+h+1.2,z+.5,1.1,.75,'#9db07a','#7d9463',5)},
    /* small things beside the road that a car simply drives through */
    bush(S,x,y,z,r,c='#5f9148',c2='#47763a'){const k=.45+r()*.35,a=r()*6;for(let i=0;i<3;i++){const q=k*(1-i*.17),X=x+cos(a+i*2.2)*k*.8,Z=z+sin(a+i*2.2)*k*.8;S.ball(X,y+q*.4,Z,q,.9,i==1?c2:c,c2,5)}},
    tuft(S,x,y,z,r,c='#86ac52'){const a0=r()*6;for(let i=0;i<4;i++){const a=a0+i*1.57,X=cos(a),Z=sin(a),l=.35+r()*.5,A=[x-Z*.1,y,z+X*.1],B=[x+Z*.1,y,z-X*.1],E=[x+X*l,y+.55+r()*.5,z+Z*l];S.tri(A,B,E,c);S.tri(B,A,E,c)}},
    flowers(S,x,y,z,r,c){c=c||['#e2453f','#f4c430','#b987e0','#f3f1ea'][floor(r()*4)];for(let i=0;i<7;i++){const a=r()*6.3,d=r()*1.4,X=x+cos(a)*d,Z=z+sin(a)*d,h=.3+r()*.25;S.cone(X,y,Z,.035,.03,h,3,'#5f9148');S.cone(X,y+h,Z,.06,.17,.13,4,c);S.quad([X+.17,y+h+.13,Z],[X,y+h+.13,Z-.17],[X-.17,y+h+.13,Z],[X,y+h+.13,Z+.17],c)}},
    barrel(S,x,y,z){S.cone(x,y,z,.36,.36,1.05,8,'#e8672c');S.cone(x,y+.38,z,.372,.372,.26,8,'#f4f4f0')},
    cabin(S,x,y,z,r){const a=r()*3,c=cos(a),s=sin(a),q=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c];S.box(x,y-3,z,8,6.2,6.5,'#7a4b30',{yaw:a});S.k=1;S.box(x+3.3*s-1.6*c,y+1.1,z+3.3*c+1.6*s,1.4,1.2,.1,'#ffdf94',{yaw:a});S.k=0;S.quad(q(-4.8,2.9,4),q(4.8,2.9,4),q(4.8,6.2,0),q(-4.8,6.2,0),'#f8fbff');S.quad(q(4.8,2.9,-4),q(-4.8,2.9,-4),q(-4.8,6.2,0),q(4.8,6.2,0),'#e6eefa');S.tri(q(4,3.1,3.2),q(4,3.1,-3.2),q(4,6,0),'#6d4129');S.tri(q(-4,3.1,-3.2),q(-4,3.1,3.2),q(-4,6,0),'#6d4129')},
    temple(S,x,y,z){for(let i=0;i<5;i++)S.box(x,y-2+i*3.4,z,26-i*4.8,3.4,26-i*4.8,i%2?'#a59a7c':'#b8ad8d');S.box(x,y+15,z,5,4,5,'#8f8468');S.box(x,y-2,z+11,5,17,8,'#c7bc9b',{top:.62})},
    crates(S,x,y,z,r){const a=r()<.5?0:Math.PI/2;for(let i=0;i<3;i++)for(let k=0;k<1+floor(r()*3);k++)S.box(x+(a?0:i*2.7),y+k*2.6,z+(a?i*2.7:0),2.45,2.5,12,['#c8473a','#2f7fb5','#e0a03c','#4f9a86','#8a5aa8','#d9d2c4'][floor(r()*6)],{yaw:a})},
    shed(S,x,y,z,r){const w=22+r()*10,d=16,h=8+r()*4,n=['#ff5fa8','#45d0ff','#ffd35c'][floor(r()*3)],a=r()<.5?0:Math.PI/2;S.box(x,y-2,z,w,h+2,d,'#33344c',{yaw:a,roof:'#26273a',bays:7,floor:5});S.k=1;S.box(x,y+h,z,w+.5,.45,d+.5,n,{yaw:a});S.k=0},
    crane(S,x,y,z){const c='#d9663a';for(const [a,b] of[[-7,-5],[7,-5],[-7,5],[7,5]])S.box(x+a,y-2,z+b,1.1,30,1.1,c);S.box(x,y+26,z,16,2,12,c);S.box(x,y+30,z,3,3,52,c);S.box(x,y+33,z-4,1.4,12,1.4,c);S.k=1;S.box(x,y+45,z-4,1,1,1,'#ff463c');S.k=0},
    lamp(S,x,y,z,r,c='#4a5160',g='#ffe2a8',yaw=0){S.box(x,y,z,.18,7,.18,c);S.box(x+cos(yaw)*1.1,y+6.9,z-sin(yaw)*1.1,2.2,.14,.2,c,{yaw});S.k=1;S.box(x+cos(yaw)*2,y+6.72,z-sin(yaw)*2,.9,.18,.34,g,{yaw});S.k=0},
    mesa(S,x,y,z,r){const k=16+r()*18,h=24+r()*34;let Y=y-6,R=k;for(let i=0;i<4;i++){const q=h/4*(.7+r()*.6);S.cone(x,Y,z,R,R*.9,q,8,['#b9502c','#cf6b3c','#a84526','#d98950'][i]);Y+=q;R*=.88}},
    dish(S,x,y,z){S.cone(x,y,z,.7,.5,5,6,'#8791ab');S.cone(x,y+5,z,.6,5,2.6,10,'#ccd4e8')}
  };
  /* what is found where: name, how many per piece, how wide it is to bump into (0: drive through), seen from far, extra colours */
  const LIVES={
    [COAST]:[['palm',9,.5],['house',20,5.5,1],['umbrella',6,0],['tree',4,.5],['olive',9,.5],['cypress',9,.5]],
    [BRIDGE]:[['palm',7,.5],['tree',7,.5],['olive',5,.5],['bush',6,0]],
    [CITY]:[['tree',20,.5,0],['bush',8,0]],
    [SNOW]:[['pine',58,.6],['cabin',2.2,5,1],['rock',4,2,0,'#8d99b0']],
    [CANYON]:[['cactus',12,.6],['rock',14,2],['mesa',2.4,0,1],['bush',10,0,0,'#a88a4a','#8a6d38']],
    [JUNGLE]:[['giant',26,1.1,1],['fern',34,0],['temple',.2,15,1],['tree',12,.5],['bush',14,0,0,'#4aa04f','#33803f']],
    [DESERT]:[['joshua',12,.6],['cactus',11,.6,0,'#40607c'],['rock',8,2,0,'#56648f'],['dish',.5,2,1],['bush',9,0,0,'#55628a','#434f74']],
    [HARBOUR]:[['crates',11,6],['shed',4,14,1],['crane',.8,8,1],['lamp',6,.4],['barrel',5,0]]
  };
  /* what lines the big roads */
  const VERGE={[COAST]:[['tuft'],['flowers'],['bush'],['tuft'],['rock',.22,'#cfc4a8']],[BRIDGE]:[['tuft'],['bush'],['tuft']],[CITY]:[['bush'],['tuft']],[SNOW]:[['bush','#f3f7fd','#dbe5f3'],['bush','#eef4fc','#d5e0f0'],['tuft','#8fa08a']],[CANYON]:[['tuft','#c9a24e'],['rock',.25,'#a8502f'],['bush','#a88a4a','#8a6d38'],['tuft','#b8904a']],[JUNGLE]:[['fern'],['bush','#4aa04f','#33803f'],['flowers'],['tuft','#5cb350']],[DESERT]:[['tuft','#6a78a0'],['rock',.25,'#56648f'],['bush','#55628a','#434f74']],[HARBOUR]:[['barrel'],['tuft','#5a6070']]};
  /* ================= ONE PIECE OF THE ISLAND ================= */
  const W1={s:null},pieces=new Map(),LAND={};
  for(let w=0;w<8;w++){const d=WORLDS[w];LAND[w]={lo:w==COAST?hex('#f0d9a0'):w==HARBOUR?hex('#4a4c5e'):w==SNOW?d.l2:w==CANYON?hex('#dc9657'):w==JUNGLE?hex('#a5673a'):d.l2,mid:w==COAST?hex('#93a35c'):w==BRIDGE?hex('#8f9a63'):w==CITY?hex('#46505a'):w==SNOW?hex('#eef4fc'):w==CANYON?hex('#c9683c'):w==JUNGLE?hex('#3d8a48'):w==DESERT?hex('#46578a'):hex('#3a3f55'),hi:w==COAST?hex('#8d9a58'):w==SNOW?hex('#a7b6d0'):w==CANYON?hex('#a84526'):w==JUNGLE?hex('#2f7442'):w==DESERT?hex('#33426a'):d.r1,road:w==SNOW?hex('#565d6c'):d.road}}
  const tmpC=[0,0,0];
  function paintLand(x,z,y,steep,jit){
    const m=mixAt(x,z);tmpC[0]=tmpC[1]=tmpC[2]=0;
    for(let w=0;w<8;w++){if(m[w]<.01)continue;const q=LAND[w],b=smooth(2.2,5.5,y),s=smooth(.35,.75,steep);for(let i=0;i<3;i++)tmpC[i]+=m[w]*lerp(lerp(q.lo[i],q.mid[i],w==CANYON||w==DESERT?.6:b),q.hi[i],s)}
    const under=y<0?max(.55,1+y*.03):1;for(let i=0;i<3;i++)tmpC[i]=min(255,tmpC[i]*(.94+jit*.12)*under);return tmpC;
  }
  /* soft shadows on the ground under what stands there: middle, half length, half width */
  const DARK=[];
  function build(i,j,fine){
    const S=W1.s||=Shape(20000),ox=i*SIZE,oz=j*SIZE,n=fine?24:10,st=SIZE/n,m=n+3,H=new Float32Array((n+1)*(n+1)),G=new Float32Array(m*m),solid=[];S.clear();S.fine=fine;DARK.length=0;let lo=1e9,hi=-1e9;
    /* close by, one row more than needed on every side: then the light runs on into the next piece without a seam */
    for(let b=-1;b<=n+1;b++)for(let a=-1;a<=n+1;a++){const rim=a<0||b<0||a>n||b>n;if(rim&&!fine)continue;const y=height(ox+a*st,oz+b*st);G[(b+1)*m+a+1]=y;if(!rim){H[b*(n+1)+a]=y;lo=min(lo,y);hi=max(hi,y)}}
    const deep=hi<-9;
    if(!deep){
      const o=fine?1:0,g=(a,b)=>G[(b+1)*m+a+1],V=new Float32Array((n+1)*(n+1)*8);
      /* every corner: its slope, its colour, and how much rock or sand (below 0) and grass there is */
      for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){
        const a0=max(-o,a-1),a1=min(n+o,a+1),b0=max(-o,b-1),b1=min(n+o,b+1),dx=(g(a1,b)-g(a0,b))/((a1-a0)*st),dz=(g(a,b1)-g(a,b0))/((b1-b0)*st),y=H[b*(n+1)+a],c=paintLand(ox+a*st,oz+b*st,y,Math.hypot(dx,dz),rnd(i*n+a,j*n+b,5)),l=1/Math.sqrt(dx*dx+dz*dz+1),e=(b*(n+1)+a)*8;
        V[e]=-dx*l;V[e+1]=l;V[e+2]=-dz*l;V[e+3]=c[0];V[e+4]=c[1];V[e+5]=c[2];V[e+6]=W8[CANYON]-W8[DESERT];V[e+7]=(W8[COAST]+W8[JUNGLE]+W8[BRIDGE]+W8[CITY]*.6)*smooth(2.4,5,y);
      }
      const P=(a,b)=>[a*st,H[b*(n+1)+a],b*st],C1=[0,0,0],soft=(a,b)=>{const e=(b*(n+1)+a)*8;C1[0]=V[e+3];C1[1]=V[e+4];C1[2]=V[e+5];S.put(a*st,H[b*(n+1)+a],b*st,V[e],V[e+1],V[e+2],C1,7,V[e+6],V[e+7])};
      for(let b=0;b<n;b++)for(let a=0;a<n;a++){
        const k=b*(n+1)+a,p=H[k],q=H[k+1],r=H[k+n+1],s=H[k+n+2];if(max(p,q,r,s)<-9)continue;const steep=Math.hypot(q-p+s-r,r-p+s-q)/(2*st);
        if(steep<.55){soft(a,b);soft(a,b+1);soft(a+1,b);soft(a+1,b);soft(a,b+1);soft(a+1,b+1);continue}
        /* cliffs keep their edges */
        const c=paintLand(ox+(a+.5)*st,oz+(b+.5)*st,(p+q+r+s)/4,steep,rnd(i*n+a,j*n+b,5)).slice(),e=c.map(v=>min(255,v*(.95+.1*rnd(i*n+a,j*n+b,6)))),u=V[k*8+6],t=[u,0,u,0,u,0];S.k=7;S.tri(P(a,b),P(a,b+1),P(a+1,b),c,t);S.tri(P(a+1,b),P(a,b+1),P(a+1,b+1),e,t);S.k=0;
      }
      /* a short curtain round the edge hides the joint between fine and rough pieces */
      for(let k=0;k<n;k++)for(const [a,b,c,d] of[[k,0,k+1,0],[k+1,n,k,n],[0,k+1,0,k],[n,k,n,k+1]]){const p=P(a,b),q=P(c,d);if(max(p[1],q[1])<-9)continue;const e=(b*(n+1)+a)*8;S.quad([p[0],p[1]-9,p[2]],p,q,[q[0],q[1]-9,q[2]],[V[e+3],V[e+4],V[e+5]])}
    }
    tarmac(S,i,j,ox,oz,fine,solid);Tricks.build(S,ox,oz,SIZE,fine);Traffic.build(S,ox,oz,SIZE,fine);Traffic.solid(ox,oz,SIZE,solid);Homes.build(S,ox,oz,SIZE,fine);Homes.solid(ox,oz,SIZE,solid);
    const cx=ox+SIZE/2,cz2=oz+SIZE/2;
    if(abs(cx)<CITY_R+128&&abs(cz2)<CITY_R+128)town(S,i,j,ox,oz,fine,solid);
    if(!deep)scatter(S,i,j,ox,oz,fine,solid);
    if(!S.n)return {i,j,fine,mesh:null,H,n,st,solid};const dark=fine&&ECO<3&&DARK.length?blots(ox,oz,H,n,st):null;
    hi=max(hi,20)+60;lo=min(lo,0);const mesh=new T.Mesh(S.done(SIZE/2,(hi+lo)/2,SIZE/2,Math.hypot(SIZE*.72,(hi-lo)/2)),mat);mesh.position.set(ox,0,oz);mesh.matrixAutoUpdate=false;mesh.updateMatrix();if(dark)mesh.add(dark);
    return {i,j,fine,mesh,H,n,st,solid};
  }
  /* the shadows of one piece in one shape, lying on the land */
  function blots(ox,oz,H,n,st){
    const N=DARK.length/4,P=new Float32Array(N*12),U=new Float32Array(N*8),I=new Uint16Array(N*6),y=(x,z)=>{const u=clamp(x/st,0,n-.001),v=clamp(z/st,0,n-.001),a=floor(u),b=floor(v),s=u-a,t=v-b,k=b*(n+1)+a;return s+t<1?H[k]+(H[k+1]-H[k])*s+(H[k+n+1]-H[k])*t:H[k+n+2]+(H[k+n+1]-H[k+n+2])*(1-s)+(H[k+1]-H[k+n+2])*(1-t)};
    for(let i=0;i<N;i++){const [x,z,l,w]=DARK.slice(i*4,i*4+4),X=x-ox+.55*(l-w)*.8,Z=z-oz+.83*(l-w)*.8;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],q)=>{const px=X+.55*l*a-.83*w*b,pz=Z+.83*l*a+.55*w*b,k=i*4+q;P[k*3]=px;P[k*3+1]=y(px,pz)+.07;P[k*3+2]=pz;U[k*2]=a;U[k*2+1]=b});I.set([0,2,1,0,3,2].map(q=>q+i*4),i*6)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();const m=new T.Mesh(g,blotM);m.renderOrder=1;return m;
  }
  const ends=(r,i,o,y=0)=>{const k=r.w/2+o;return [r.x[i]-r.tz[i]*k,r.y[i]+y,r.z[i]+r.tx[i]*k,r.x[i]+r.tz[i]*k,r.z[i]-r.tx[i]*k]};
  function tarmac(S,i,j,ox,oz,fine,solid){
    const lift=fine?0:.9;
    for(const r of roads){
      const n=r.x.length,m=r.closed?n:n-1,w=r.w/2;
      for(let a=0;a<m;a++){
        const mx=r.x[a],mz=r.z[a];if(mx<ox||mx>=ox+SIZE||mz<oz||mz>=oz+SIZE)continue;const b=(a+1)%n,A=ends(r,a,0,lift+(r.street?r.id%2*.03:r.id?.02:.05)),B=ends(r,b,0,lift+(r.street?r.id%2*.03:r.id?.02:.05)),s0=r.s[a],s1=b?r.s[b]:s0+STEP;
        const p=(q,l)=>l?[q[0]-ox,q[1],q[2]-oz]:[q[3]-ox,q[1],q[4]-oz],col=LAND[regionAt(mx,mz)].road,br=r.bridge[a]||r.bridge[b];
        const cross=r.street&&abs(((r.s[a]+5+80)%160)-80)<13;
        const lit=!r.street&&!br&&WORLDS[regionAt(mx,mz)].night>.5;S.k=cross?3.6:r.street?3.2:lit?3.4:3;S.quad(p(A,0),p(A,1),p(B,1),p(B,0),col,[-w,s0,w,s0,w,s1,-w,s1]);S.k=0;
        if(br){
          /* a deck in the air: sides, railings, and the red towers and cables of a hanging bridge */
          const red='#d8432e';for(const l of[0,1]){const a0=p(A,l),b0=p(B,l),d=(q,y)=>[q[0],q[1]+y,q[2]];S.quad(d(a0,-2.2),d(b0,-2.2),d(b0,1.1),d(a0,1.1),'#a83226');S.quad(d(b0,-2.2),d(a0,-2.2),d(a0,1.1),d(b0,1.1),red);
            const sag=s=>{const q=(s%240)/240*2-1;return 3+31*q*q};S.quad(d(a0,sag(s0)),d(b0,sag(s0)+(sag(s1)-sag(s0))*(abs(sag(s1)-sag(s0))<9?1:0)),d(b0,sag(s0)+(sag(s1)-sag(s0))*(abs(sag(s1)-sag(s0))<9?1:0)+.8),d(a0,sag(s0)+.8),red);S.quad(d(b0,sag(s1)),d(a0,sag(s0)),d(a0,sag(s0)+.8),d(b0,sag(s1)+.8),red);
            if(fine){S.box(a0[0],a0[1],a0[2],.14,sag(s0),.14,red);if(a%4==0){S.k=1;S.box(a0[0],a0[1]+1.1,a0[2],.3,.3,.3,'#ffd9a0');S.k=0}}}
          {const u=(q,l)=>{const e=p(q,l);e[1]-=2.2;return e};S.quad(u(B,0),u(B,1),u(A,1),u(A,0),'#7a3a34')}
          if(floor(s0/240)!=floor(s1/240)){const y=r.y[a],yaw=Math.atan2(-r.tz[a],r.tx[a])+Math.PI/2;for(const l of[0,1]){const q=p(ends(r,a,1.9),l);S.box(q[0],y-46,q[2],2.6,82,3.2,red,{yaw})}const cx=r.x[a]-ox,cz2=r.z[a]-oz;for(const h of[9,20,33])S.box(cx,y+h,cz2,r.w+5,2,2.2,red,{yaw});S.k=1;for(const l of[0,1]){const q=p(A,l);S.box(q[0],y+36,q[2],1,1,1,'#ff5a46')}S.k=0}
        }else{
          const k0=ends(r,a,2.4,-1.4+lift),k1=ends(r,b,2.4,-1.4+lift),e=rgb(LAND[regionAt(mx,mz)].lo).map((v,q)=>v*.5+col[q]*.45);S.k=7;S.quad(p(k0,1),p(k1,1),p(B,1),p(A,1),e);S.quad(p(k1,0),p(k0,0),p(A,0),p(B,0),e);S.k=0;
          if(fine&&!r.street&&a%4==0)for(const l of[0,1]){const q=p(ends(r,a,1),l),v=S.n;S.box(q[0],q[1]-.3,q[2],.16,1.3,.16,'#f4f4f0');S.k=1;S.box(q[0],q[1]+.72,q[2],.18,.18,.18,l?'#ff5a3c':'#ffe9b0');S.k=0;solid.push([q[0]+ox,q[2]+oz,.1,v,S.n])}
          /* lamps stand every 45 metres, first on one side, then on the other: the light on the tarmac is painted at the same places */
          if(fine&&lit&&floor(s0/45)!=floor(s1/45)){const k=floor(s1/45),l=k%2?1:0,t=(k*45-s0)/(s1-s0),q0=p(ends(r,a,1.8),l),q1=p(ends(r,b,1.8),l),yaw=Math.atan2(-r.tz[a],r.tx[a])+(l?-1:1)*Math.PI/2,X=lerp(q0[0],q1[0],t),Z=lerp(q0[2],q1[2],t),v=S.n;PLANT.lamp(S,X,lerp(q0[1],q1[1],t)-.6,Z,null,'#4a5160','#ffe2a8',-yaw);solid.push([X+ox,Z+oz,.35,v,S.n])}
          if(fine&&!r.street)for(const l of[0,1]){const v=rnd(a*2+l,r.id,310);if(v>.62)continue;const q=p(ends(r,a,3.2+rnd(a*2+l,r.id,311)*7),l),X=q[0]+ox,Z=q[2]+oz,near=roadsNear(X,Z)[0];if(near&&near.d<near.r.w/2+2.6||Homes.keepClear(X,Z,1)||Tricks.keepClear(X,Z,1))continue;const L=VERGE[regionAt(X,Z)],[name,c1,c2]=L[floor(v/.62*L.length)];let e=0;const rr=()=>rnd(a*2+l,r.id,320+e++),y=height(X,Z)-.05;if(y<1.5)continue;if(name=='rock')PLANT.rock(S,q[0],y,q[2],rr,c2,c1);else{const v=S.n;PLANT[name](S,q[0],y,q[2],rr,c1,c2);if(name=='barrel')solid.push([X,Z,.3,v,S.n])}}
        }
      }
    }
  }
  /* the city: nine lots in every block, taller towards the middle, with a park here and there */
  const FACES=['#22384a','#3a2c3f','#40322c','#1f3a3c','#2d3148','#47363a','#2a3f5c','#5a3b34'];
  function town(S,i,j,ox,oz,fine,solid){
    for(let a=-3;a<3;a++)for(let b=-3;b<3;b++){
      const x0=a*160+80,z0=b*160+80;if(x0<ox||x0>=ox+SIZE||z0<oz||z0>=oz+SIZE)continue;const park=rnd(a,b,71)<.14,y=7.6;
S.k=9;S.box(x0-ox,y-1,z0-oz,PLATE*2,PAVED-y+1,PLATE*2,park?'#3f7a49':'#69707c');S.k=0;
      for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){
        const k=a*31+p,l=b*31+q,r=rnd(k,l,72),x=x0+p*45,z=z0+q*45;
        if(park){if(fine)for(let t=0;t<3;t++){const X=x+rnd(k,l,80+t)*30-15,Z=z+rnd(k,l,84+t)*30-15;let s=0;PLANT.tree(S,X-ox,y+.2,Z-oz,()=>rnd(k,l,90+t*7+s++));solid.push([X,Z,.5])}continue}
        const mid=1-min(1,Math.hypot(x,z)/620),h=12+r*26+mid*mid*150*rnd(k,l,73),w=27+rnd(k,l,74)*12,d=27+rnd(k,l,75)*12,c=FACES[floor(rnd(k,l,76)*8)];
        S.box(x-ox,y,z-oz,w,h,d,c,{bays:4.6,floor:4,roof:'#1b222d',shops:1});solid.push([x,z,w/2,d/2]);
        S.k=1;if(rnd(k,l,77)<.7)S.box(x-ox,y+4.4,z-oz,w+.5,.7,d+.5,['#ff4f5e','#ffc93c','#38d3c4','#ff7fc0','#7fc8ff','#ff8a3c'][floor(rnd(k,l,78)*6)]);if(h>90){S.box(x-ox,y+h+9,z-oz,.8,.8,.8,'#ff463c');S.k=0;S.box(x-ox,y+h,z-oz,.5,9,.5,'#8791a5')}S.k=0;
        if(h>60)S.box(x-ox,y+h,z-oz,w*.6,6,d*.6,c,{roof:'#1b222d'});
        else if(rnd(k,l,79)<.4){const e=rnd(k,l,81)<.5,col=['#ff4f8a','#38d3c4','#ffb02e','#7fa8ff'][floor(rnd(k,l,82)*4)];S.box(x-ox,y+h,z-oz,e?w*.7:.5,1.4,e?.5:d*.7,'#17191d');S.box(x-ox,y+h+1.4,z-oz,e?w*.72:.7,4.6,e?.7:d*.72,'#17191d');S.k=1;S.box(x-ox,y+h+1.8,z-oz,e?w*.68:.9,3.8,e?.9:d*.68,col);S.k=0}      /* a lit board on the roof */
      }
      if(fine)for(const m of[-1,1]){for(let t=-1;t<=1;t++){const v=S.n;PLANT.lamp(S,x0+t*50-ox,y+.1,z0+m*70-oz,null,'#59606c','#ffe2a8',m*-Math.PI/2);const u=S.n;PLANT.lamp(S,x0+m*70-ox,y+.1,z0+t*50-oz,null,'#59606c','#ffe2a8',m>0?0:Math.PI);solid.push([x0+t*50,z0+m*70,.35,v,u],[x0+m*70,z0+t*50,.35,u,S.n])}
        for(const t of[-25,25])for(const [X,Z] of[[x0+t,z0+m*66.5],[x0+m*66.5,z0+t]]){let e=0;S.box(X-ox,y+.1,Z-oz,2,.6,2,'#8b8f98');PLANT.tree(S,X-ox,y+.3,Z-oz,()=>rnd(X,Z,90+e++)*.6);solid.push([X,Z,.9])}}
    }
  }
  const SHADES={palm:[3.6,1.7],house:[8.5,6],tree:[3.4,2.4],olive:[2.9,2.1],cypress:[3.4,1.1],pine:[4,2.2],cabin:[7.5,5.6],rock:[2.6,2],cactus:[2,.8],giant:[8,5.4],joshua:[2.8,1.6],umbrella:[1.9,1.6],bush:[1.2,1],fern:[1.8,1.7],crates:[8,7],shed:[16,12],temple:[19,16],crane:[9,8],mesa:[34,28],dish:[4.5,3.6]};
  function scatter(S,i,j,ox,oz,fine,solid){
    let c=0;const r=()=>rnd(i*977+c++,j*613,17),W=regionAt(ox+SIZE/2,oz+SIZE/2);
    for(let q=0;q<8;q++){const w=(W+q)%8;if(q&&mixAt(ox+SIZE/2,oz+SIZE/2)[w]<.02)continue;
      for(const [name,many,wide,big,col,col2] of LIVES[w]){
        const count=floor(many)+(r()<many%1?1:0);
        for(let k=0;k<count;k++){
          const x=ox+r()*SIZE,z=oz+r()*SIZE,seed=floor(r()*1e6);if(!big&&!fine)continue;if(name=='house'&&noise(x/150,z/150,77)<.56)continue;if(regionAt(x,z)!=w||max(abs(x),abs(z))<CITY_R||Tricks.keepClear(x,z,wide)||Traffic.keepClear(x,z,wide)||Homes.keepClear(x,z,wide))continue;
          const f=roadsNear(x,z)[0],room=(name=='mesa'?44:name=='temple'?24:name=='shed'?24:name=='crane'?30:name=='crates'?12:wide+4);if(f&&f.d<f.r.w/2+room)continue;
          const y=height(x,z);if(name=='umbrella'?y<.8||y>4:y<(w==HARBOUR?1:2.4))continue;if(name!='mesa'&&name!='rock'){const g=abs(height(x+4,z)-y)+abs(height(x,z+4)-y);if(g>(name=='pine'||name=='giant'?6:3.4))continue}
          let s=0;const v=S.n;PLANT[name](S,x-ox,y-.15,z-oz,()=>rnd(seed,k,200+s++),...(col?[col,col2]:[]).filter(v=>v));if(name=='lamp'||name=='barrel'||name=='umbrella')solid.push([x,z,name=='lamp'?.35:.3,v,S.n]);else if(wide)solid.push([x,z,wide]);else if(name=='mesa')solid.push([x,z,16]);if(fine&&SHADES[name])DARK.push(x,z,...SHADES[name]);
        }
      }}
  }

  /* ================= DRAWING ================= */
  const SKYFN=`
    uniform vec3 top,mid,low,sunC,sunD;uniform float night,time,cloudy;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 skyAt(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(low,mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.2,.8,y));float s=max(0.,dot(d,sunD));return c+sunC*(pow(s,18.)*.22);}`;
  const FOG=`uniform vec3 eye;uniform float far;vec3 fogged(vec3 c,vec3 p){vec3 d=p-eye;float l=length(d);float f=smoothstep(.12,1.,l/far);return mix(c,skyAt(vec3(d.x,max(0.,d.y),d.z)/l),f*f*.4+f*.6);}`;
  /* one small picture of noise, laid over the land and the tarmac again and again: soft patches, spots, fine grain, and little flowers */
  let grainT=null;
  function grain(){
    if(grainT)return grainT;const n=ECO>1?128:256,D=new Uint8Array(n*n*4),per=(m,s)=>{const v=new Float32Array(m*m);for(let i=0;i<m*m;i++)v[i]=rnd(i%m,i/m|0,s);const I=new Int16Array(n),F=new Float32Array(n);for(let x=0;x<n;x++){const a=x/n*m;I[x]=floor(a);const u=a-I[x];F[x]=u*u*(3-2*u)}return (x,y)=>{const i=I[x],j=I[y],a=(i+1)%m,b=(j+1)%m*m,p=F[x],q=F[y],t=v[j*m+i]+(v[j*m+a]-v[j*m+i])*p,w=v[b+i]+(v[b+a]-v[b+i])*p;return t+(w-t)*q}},a=per(6,401),b=per(13,402),c=per(32,403),d=per(64,404);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,e=d(x,y);D[i]=(a(x,y)*.62+b(x,y)*.38)*255;D[i+1]=(c(x,y)*.6+e*.4)*255;D[i+2]=(e*.4+rnd(x,y,405)*.6)*255}
    for(let k=0;k<n*.7;k++){const X=floor(rnd(k,1,406)*n),Y=floor(rnd(k,2,406)*n);for(const [u,v] of[[0,0],[1,0],[0,1],[1,1]])D[((Y+v)%n*n+(X+u)%n)*4+3]=255}
    const t=new T.DataTexture(D,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=ECO<1?2:1;t.needsUpdate=true;return grainT=t;
  }
  let blotM=null;
  function shaders(){
    U_={top:{value:new T.Vector3},mid:{value:new T.Vector3},low:{value:new T.Vector3},sunC:{value:new T.Vector3},sunD:{value:new T.Vector3(.4,.5,.3)},night:{value:0},time:{value:0},cloudy:{value:ECO>2?0:1},eye:{value:new T.Vector3},far:{value:1500},sun:{value:new T.Vector3},amb:{value:new T.Vector3},gnd:{value:new T.Vector3},lampP:{value:new T.Vector3},lampD:{value:new T.Vector3(0,0,-1)},grain:{value:grain()}};
    blotM=new T.ShaderMaterial({uniforms:U_,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,vertexShader:'varying vec2 u;varying float l;void main(){u=uv;vec4 p=viewMatrix*modelMatrix*vec4(position,1.);l=length(p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'precision highp float;varying vec2 u;varying float l;uniform float night,far;void main(){float a=smoothstep(1.,.25,length(u))*(.55-.25*night)*(1.-smoothstep(.1,.45,l/far));gl_FragColor=vec4(.05,.06,.13,a);}'});
    mat=surface();
    dome=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({uniforms:U_,side:1,depthWrite:false,
      vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
      fragmentShader:`precision highp float;varying vec3 d;${SKYFN}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 n=normalize(d);vec3 c=skyAt(n);float s=dot(n,sunD);c=mix(c,min(vec3(1.),sunC+.25),smoothstep(.9986,.9990,s));
          if(night>.3&&n.y>.02){vec2 q=n.xz/(n.y+.35)*46.;vec2 i=floor(q);float k=h2(i);vec2 o=fract(q)-.5-(vec2(h2(i+7.),h2(i+13.))-.5)*.7;c+=vec3(.9,.93,1.)*step(.86,k)*smoothstep(.09,.02,length(o))*(night-.3)*1.4*smoothstep(.02,.2,n.y);}
          if(cloudy>.5&&n.y>.03){vec2 q=n.xz/(n.y+.12)*1.7+time*.006;float k=vn(q)*.6+vn(q*2.3+3.)*.28+vn(q*5.1)*.12;float a=smoothstep(.52,.78,k)*smoothstep(.03,.22,n.y);vec3 w=mix(mix(low,vec3(1.),.72),mid*1.25,night);c=mix(c,w*(.9+.18*smoothstep(.55,.9,k)),a*(.85-.45*night));}
          gl_FragColor=vec4(c,1.);}`}));dome.frustumCulled=false;dome.renderOrder=2;      /* last of the solid things and as far away as possible: only the sky that can be seen is painted */
    scene.add(dome);
    sea=new T.Mesh(new T.CircleGeometry(1,40),new T.ShaderMaterial({uniforms:U_,transparent:true,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`precision highp float;varying vec3 w;${SKYFN}${FOG}
        void main(){vec3 v=normalize(eye-w);float l=length(eye-w);float k=1./(1.+l*.012);vec2 a=vec2(sin(w.x*.21+time*1.1+sin(w.z*.13+time*.6)*1.6),sin(w.z*.24-time*.9+sin(w.x*.11-time*.5)*1.7))+vec2(sin(w.x*.9+w.z*.5+time*2.1),sin(w.z*.8-w.x*.6-time*1.8))*.45;
          vec3 n=normalize(vec3(a.x*.075*k,1.,a.y*.075*k));vec3 r=reflect(-v,n);r.y=abs(r.y);float f=.08+.8*pow(1.-max(0.,dot(v,n)),4.);vec3 deep=mix(vec3(.05,.42,.52),vec3(.03,.06,.15),night)*(.55+.6*mid);vec3 c=mix(deep,skyAt(r),f);c+=sunC*pow(max(0.,dot(r,sunD)),140.)*.9;gl_FragColor=vec4(fogged(c,w),.93);}`}));
    sea.rotation.x=-Math.PI/2;sea.renderOrder=5;scene.add(sea);
  }
  function surface(own={}){
    /* a car with a pattern on its paint: kind 6 on the outside, and otherwise the same as everything else */
    const pat=!!own.patM;
    return new T.ShaderMaterial({defines:{DETAIL:ECO<3?1:0,...(pat?{PAT:1}:{})},uniforms:{...U_,stop:{value:0},...own},side:own.two?2:0,vertexShader:`attribute vec4 color;attribute vec3 aux;varying vec3 c,n,w,a;
#ifdef PAT
varying vec3 q,qn;
#endif
void main(){
#ifdef PAT
q=position;qn=normal;
#endif
c=color.rgb;a=aux;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`precision highp float;varying vec3 c,n,w,a;uniform vec3 sun,amb,gnd,lampP,lampD;uniform float stop;uniform sampler2D grain;${SKYFN}${FOG}
#ifdef PAT
varying vec3 q,qn;uniform sampler2D patM;uniform vec3 patC;uniform vec2 patS;uniform float patK;${Pattern.GLSL}
#endif

        float line(float x,float r){float e=fwidth(x);return (1.-smoothstep(r-e*.5,r+e,abs(x)))*min(1.,r*2.5/max(e,.001));}
        void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 L=mix(gnd,amb,.5+.5*N.y)+sun*max(0.,dot(N,sunD));vec3 b=c;float k=floor(a.x+.05);
#ifdef PAT
if(k==6.){b=mix(b,patC*a.z,texture2D(patM,onCar(q,normalize(qn),patS)).r*patK);k=4.;}
#endif

          float pool=0.,d0=length(eye-w),near=1.-smoothstep(10.,95.,d0);
          if(k==7.){
            vec4 A=texture2D(grain,w.xz*.0047),B=texture2D(grain,w.zx*.021+.37);float flat_=smoothstep(.78,.93,N.y),gr=a.z*flat_,v=(A.r-.5)*.4+(B.r-.5)*.26+(B.g-.5)*.2;
#if DETAIL>0
            vec4 F=vec4(0.);if(near>.01){F=texture2D(grain,w.xz*.083);v+=((F.g-.5)*.3+(F.b-.5)*.34)*near;}
            if(a.y<0.)v+=sin((w.x*.8+w.z*.35)*1.3+A.r*30.)*.07*-a.y*near;
#endif
            if(a.y>0.){float s=texture2D(grain,vec2(.31,w.y*.0105+A.r*.03)).r;v+=(s-.5)*1.1*a.y*(1.-flat_*.8);}
            b=mix(b,b*vec3(1.17,1.03,.74),gr*smoothstep(.48,.72,A.r)*.6);b=mix(b,b*vec3(.7,.9,.68),gr*smoothstep(.5,.28,B.r)*.45);
            b*=1.+v*(1.-.72*smoothstep(.7,.95,min(b.r,b.b)));
#if DETAIL>0
            b=mix(b,A.g>.5?vec3(.93,.3,.28):vec3(.97,.86,.42),F.a*near*gr*smoothstep(.52,.62,B.r)*.75);
#endif
          }
          if(k==3.){
            float y=abs(a.y),st=step(3.1,a.x)*step(a.x,3.3),lx=st>.5?abs(y-3.2):abs(mod(y+2.6,5.2)-2.6),m=0.;vec4 R=texture2D(grain,vec2(a.y*.027,a.z*.0037));
            if(a.x<3.5){b*=1.-.1*(1.-smoothstep(.2,.65,abs(lx-.86)));if(st>.5){m=line(a.y,.09)*step(.45,fract(a.z/9.));m=max(m,line(y-6.4,.08));float z=abs(mod(a.z+80.,160.)-80.);m=max(m,step(10.6,z)*step(z,13.4)*step(y,6.)*step(.5,fract(a.y/1.15+.25)));}else m=max(line(y-7.7,.12),line(y-2.7,.09)*step(.58,fract(a.z/14.)));}
            b*=1.+(R.r-.5)*.2+(R.g-.5)*.1;
#if DETAIL>0
            if(near>.01)b*=1.+(texture2D(grain,w.xz*.11).b-.5)*.24*near;
#endif
            b=mix(b,vec3(.97,.95,.88),m*(.72+.4*R.g));
            if(night>.2){if(st>.5){float z=mod(a.z,160.),d=min(min(abs(z-30.),abs(z-80.)),abs(z-130.));pool=exp(-d*d/60.-(8.-y)*(8.-y)/34.);}else if(a.x>3.3&&a.x<3.5){float q=floor(a.z/45.+.5),d=a.z-q*45.,e=a.y+(mod(q,2.)*2.-1.)*-7.;pool=exp(-d*d/80.-e*e/52.);}}
          }
          if(k==9.){vec2 q=abs(mod(w.xz+480.,160.)-80.),g=abs(fract(w.xz/2.4)-.5);if(c.r>c.g*.8&&N.y>.5)b*=(1.-.12*step(.47,max(g.x,g.y))*near)*(1.+(texture2D(grain,w.xz*.03).r-.5)*.22);vec2 r=vec2(min(q.x,abs(q.x-50.)),q.y-71.),e=vec2(min(q.y,abs(q.y-50.)),q.x-71.);pool=exp(-dot(r,r)/40.)+exp(-dot(e,e)/40.);}
          vec3 o=b*L+b*vec3(1.,.8,.5)*pool*night*1.15;
          if(k==1.)o=c*(.92+.25*night);
          if(k==2.){vec2 f=fract(a.yz),i=floor(a.yz);vec2 e=fwidth(a.yz);float q=1.-smoothstep(.25,.9,max(e.x,e.y));float p=step(.2,f.x)*step(f.x,.8)*step(.28,f.y)*step(f.y,.8)*step(1.,a.z);float r=h2(i+floor(c.rg*255.+.5));vec3 lit=mix(vec3(1.,.83,.5),vec3(.6,.86,.95),step(.8,r));float on=step(.5,r)*night;vec3 g=mix(vec3(.16,.24,.32)*L+skyAt(vec3(N.x,.3,N.z))*.22,lit,on);o=mix(o,g,p*q);o+=vec3(.55,.42,.24)*.16*night*(1.-q);
            /* shops along the street: lit windows under striped awnings */
            if(a.x>2.1&&a.z<1.){float t=h2(vec2(floor(a.y*.5)+floor(c.r*255.+.5),floor(c.b*255.+.5))),lit2=.35+.65*night;vec3 s=t<.28?vec3(1.,.78,.4):t<.5?vec3(1.,.47,.62):t<.72?vec3(.36,.86,.82):t<.88?vec3(1.,.6,.28):vec3(.62,.7,1.);float pane=step(.05,f.x)*step(f.x,.95)*step(.06,f.y)*step(f.y,.7),aw=step(.74,f.y)*step(f.y,.97);vec3 glass=mix(vec3(.2,.26,.32)*L+skyAt(vec3(N.x,.3,N.z))*.25,s*(.42+.75*f.y)*(1.-.5*step(.44,abs(fract(f.x*2.)-.5)))*(1.-.45*step(f.y,.3)*step(.4,h2(vec2(floor(a.y*7.),floor(c.g*255.+.5))))),lit2*.95);o=mix(o,glass,pane);o=mix(o,mix(s,vec3(.96),step(.5,fract(a.y*3.))*q)*(L*.7+.34*night),aw);}}
          if(k==4.){vec3 v=normalize(eye-w);vec3 r=reflect(-v,N);float f=.05+.55*pow(1.-max(0.,dot(v,N)),3.);f=max(f,a.y);vec3 s=r.y>0.?skyAt(r):mix(low,gnd*.5,min(1.,-r.y*4.));o=mix(o,s,f)+min(vec3(1.),sunC)*pow(max(0.,dot(r,sunD)),70.)*.55;}
          if(k==5.)o=c*(.5+.5*night)+vec3(1.,.08,.04)*stop*.7+c*night*.4;
          if(night>.25&&k!=1.){vec3 d=w-lampP;float l=length(d);float q=dot(d/l,lampD);o+=b*vec3(1.,.92,.72)*(night-.25)*pow(smoothstep(.8,.995,q),1.5)*(1.-smoothstep(8.,85.,l))*smoothstep(1.,7.,l)*1.3;}
          gl_FragColor=vec4(fogged(o,w),1.);}`});
  }
  /* the sky, light and colours where you are, moving gently from world to world */
  const SUNS={[COAST]:[.75,1.05],[BRIDGE]:[.13,.95],[CITY]:[.6,.2],[SNOW]:[.34,.95],[CANYON]:[.85,1.1],[JUNGLE]:[.55,.95],[DESERT]:[.6,.34],[HARBOUR]:[.5,.24]};
  const mood=new Float64Array(8);let moodSet=false;
  function light(x,z,dt){
    const m=mixAt(x,z),k=moodSet?1-Math.exp(-dt*1.1):1;moodSet=true;let t=0;for(let w=0;w<8;w++)t+=mood[w]+=(m[w]-mood[w])*k;
    const sum=f=>{const o=[0,0,0];for(let w=0;w<8;w++){const c=f(w),q=mood[w]/t/255;o[0]+=c[0]*q;o[1]+=c[1]*q;o[2]+=c[2]*q}return o},one=f=>{let o=0;for(let w=0;w<8;w++)o+=f(w)*mood[w]/t;return o};
    const tp=sum(w=>WORLDS[w].top),md=sum(w=>WORLDS[w].mid),lw=sum(w=>WORLDS[w].low),sc=sum(w=>WORLDS[w].sun),el=one(w=>SUNS[w][0]),pw=one(w=>SUNS[w][1]),nt=one(w=>WORLDS[w].night),set=(u,a,q=1)=>U_[u].value.set(a[0]*q,a[1]*q,a[2]*q);
    set('top',tp);set('mid',md);set('low',lw);set('sunC',sc);U_.night.value=nt;const c=Math.sqrt(1-el*el*.8);U_.sunD.value.set(-.55*c,el,-.83*c).normalize();
    set('sun',[sc[0]*pw,sc[1]*pw*.97,sc[2]*pw*.9],.72);const a=lerp(.62,.78,nt);set('amb',[lerp(md[0],1,.45)*a,lerp(md[1],1,.45)*a,lerp(md[2],1,.5)*a]);set('gnd',[lerp(lw[0],.5,.5)*.5,lerp(lw[1],.5,.5)*.48,lerp(lw[2],.55,.5)*.52]);
  }

  /* ================= CARS ================= */
  const KIND4={gloss:.3,steel:.5,bezel:.2,reflector:.6,accent:.1,redglass:.12,paint:.0,glass:.12,glassF:.12,glassR:.12,glassS:.12,black:.08,chrome:.42,rim:.25,disc:.3,pipe:.14,lens:.2,stripe:.0,carbon:.08},COLS={gloss:'#0b0d11',well:'#08090b',steel:'#9aa1aa',bezel:'#171a20',reflector:'#c9d0d8',accent:'#d8202a',redglass:'#5c0a0a',led:'#ffffff',bulb:'#f4f8ff',glass:'#1b2632',glassF:'#1b2632',glassR:'#1b2632',glassS:'#1b2632',black:'#0e0f12',dark:'#191b1f',trim:'#101114',gap:'#07080a',hole:'#040405',chrome:'#b4bac2',pipe:'#83888f',carbon:'#1d1f24',mesh:'#1a1c20',slat:'#4a4f57',cross:'#4a4f57',slot:'#26292f',lens:'#2a313b',tail:'#d8221a',blue:'#2f7dff',cream:'#fff1dc',candy:'#ff7fb2',waffle:'#c98a45',red:'#c8201c',amber:'#d97a12',seat:'#8a3b2a',tyre:'#17181b',wall:'#26282c',disc:'#8d9299',nut:'#3a3e45',plate:'#f3f3ec',head:'#fff8e8',beam:'#fffaf0',drl:'#ffffff'};
  /* the game that is being played with friends, if any, and how it wants somebody's car to look */
  const act=()=>Flag.on?Flag:Party.on?Party:Chase,worn=id=>act().on&&act().coat(id);
  /* a police car is the same car in other colours, dark with white doors, and with lights on the roof. Painted over, not built again */
  const DOORS=[246,248,250],ENDS=[30,35,45];
  function dress(o,as){
    as=as||false;const key=as===true?'cop':as?as.join():'';if(!o||(o.worn||'')==key)return;o.worn=key;const cop=as===true;const g=o.body.geometry.attributes,l=o.coat;
    for(let i=0;i<l.length;i+=7){const v=l[i],k=l[i+1],c=cop?l[i+2]?DOORS:ENDS:as?as:[l[i+3],l[i+4],l[i+5]];g.color.setXYZ(v,c[0]*k/255,c[1]*k/255,c[2]*k/255);g.aux.setY(v,cop?.07:l[i+6])}
    g.color.needsUpdate=g.aux.needsUpdate=true;if(o.m.uniforms.patK)o.m.uniforms.patK.value=as?0:1;
    if(cop&&!o.bar){const B=Shape(256),top=new T.Group(),at=o.c.id=='brezza'?-(o.c.gh.z[2]-.5)*o.c.L:0,P=g.position,hi=(()=>{let y=.6;for(let i=0;i<P.count;i++)if(abs(P.getX(i))<.6&&abs(P.getZ(i)-at)<.4)y=max(y,P.getY(i));return y})();top.position.set(0,hi-o.c.H+.03,at);B.box(0,o.c.H-.03,0,1.16,.07,.34,'#17191d');top.add(new T.Mesh(B.done(),o.m));o.bar=['#ff2b2b','#2f7dff'].map((k,i)=>{const g=new T.Group(),x=i?.31:-.31,l=new T.Mesh(new T.BoxGeometry(.52,.17,.32),glowMat(k,0));l.position.set(x,o.c.H+.1,0);const s=new T.Sprite(glowMat(k,1));s.position.set(x*1.6,o.c.H+.25,0);g.add(l,s);top.add(g);return g});o.roof=top;o.hull.add(top)}
    else if(!cop&&o.bar){o.hull.remove(o.roof);o.roof.traverse(e=>e.isMesh&&e.geometry.dispose());o.bar=o.roof=null}
  }
  function carMesh(id,cfg,lod){
    /* nobody but the police looks like the police in a game of cops and robbers */
    const c=Net.game.kind=='cops'&&CAR[id].cop?CAR[CAR[id].body]:CAR[id],sh=Studio.shape(c,{...cfg,seam:1},lod),S=Shape(8192),group=new T.Group(),tilt=new T.Group(),hull=new T.Group(),pat=Pattern.has(cfg.pat)&&sh.info.real&&!c.cop,m=surface(pat?{patM:{value:Pattern.texture(T,cfg.pat,'island')},patC:{value:new T.Color(...rgb(cfg.patC||'#17191d').map(v=>v/255))},patS:{value:new T.Vector2(c.W/2,c.L)},patK:{value:1}}:{}),wheels=[],coat=[];group.add(tilt);tilt.add(hull);
    const col=k=>k=='paint'?cfg.paint:k=='stripe'?cfg.stripeC:k=='rim'?cfg.rimC||'#c9ced5':k=='cal'?cfg.cal||'#d8232a':COLS[k]||'#222428',type=k=>k=='tail'?5:k=='blue'||k=='led'||k=='bulb'||k=='head'||k=='beam'||k=='drl'?1:k=='paint'&&pat?6:k in KIND4?4:0;
    const pour=(set,at)=>{S.clear();const idx=[];for(const k in set){if(k=='cover'||k=='number')continue;const b=set[k],q=rgb(col(k)),t=type(k),f=k=='paint'?(cfg.fin=='chrome'?.75:cfg.fin=='matte'?0:cfg.fin=='metal'?.12:.07):KIND4[k]||0;const map=new Map(),N=b.p.length/3;for(let i=0;i<b.i.length;i+=3){if(at&&!at(b.p[b.i[i]*3],b.p[b.i[i]*3+2]))continue;for(let e=0;e<3;e++){const v=b.i[i+e];let w=map.get(v);if(w===undefined){w=S.n;map.set(v,w);const o=k=='paint'||sh.info.real&&t!=1&&t!=5?b.c?.[v*3]??1:1;if(!at&&(k=='paint'||k=='stripe'))coat.push(w,o,abs(b.p[b.i[i]*3+2]+b.p[b.i[i+1]*3+2]+b.p[b.i[i+2]*3+2])<c.L*.6?1:0,...q,f);S.put(b.p[v*3],b.p[v*3+1],b.p[v*3+2],b.n[v*3],b.n[v*3+1],b.n[v*3+2],o<1?[q[0]*o,q[1]*o,q[2]*o]:q,t,f,t==6?o:0);map.set(v,w)}idx.push(w)}}}return idx};
    const two=m;two.side=2;const add=(set,at)=>{const idx=pour(set,at);if(!idx.length)return null;return new T.Mesh(S.done(0,0,0,0,idx),two)};
    const body=add(sh.bufs);hull.add(body);
    const zf=-sh.info.zF,zr=-sh.info.zR,mids=(zf+zr)/2,has=Object.keys(sh.wheels).length;
    for(const [sx,front] of[[-1,1],[1,1],[-1,0],[1,0]]){
      const R=front?sh.info.RF:sh.info.R,X=sx*(c.W/2-c.tw/2),Z=front?zf:zr,turn=new T.Group(),spin=new T.Group();turn.position.set(has?0:X,R,Z);
      let w;if(has){w=add(sh.wheels,(x,z)=>x*sx>0&&(z<mids)==!!front);w.position.set(0,-R,-Z)}
      else{S.clear();S.k=0;const q=14,t=c.tw/2;for(let i=0;i<q;i++){const a=i/q*TAU,b=(i+1)/q*TAU,p=(e,r,x)=>[x,cos(e)*r,sin(e)*r];S.quad(p(a,R,-t),p(b,R,-t),p(b,R,t),p(a,R,t),'#17181b');for(const e of[-1,1]){S.tri([e*t,0,0],p(a,R,e*t),p(b,R,e*t),'#1c1d21');if(i%3)S.tri([e*(t+.012),0,0],p(a,R*.68,e*(t+.012)),p(b,R*.68,e*(t+.012)),cfg.rimC||'#c9ced5')}}w=new T.Mesh(S.done(),two)}
      spin.add(w);turn.add(spin);tilt.add(turn);wheels.push({turn,spin,R,front});
    }
    const shade=new T.Mesh(new T.PlaneGeometry(c.W*2.06,c.L*1.36),shadeMat());shade.rotation.x=-Math.PI/2;shade.position.y=.09;shade.renderOrder=1;tilt.add(shade);
    const S2=Shape(256);S2.k=1;const EX=sh.info.ex?.length?sh.info.ex:[[.42,.64,.06]],EY=EX[0][1];for(const [x,y,r] of EX)for(const e of x>.02?[-x,x]:[0]){const w=max(.09,r*1.6);S2.cone(e,-.05,EY-y,w,0,1,6,'#8fd0ff');S2.cone(e,-.05,EY-y,w*.6,0,.7,5,'#ffffff')}const fire=new T.Mesh(S2.done(),two);fire.rotation.x=Math.PI/2;fire.position.set(0,EY,c.L/2);fire.visible=false;hull.add(fire);
    scene.add(group);return {group,tilt,hull,ride:[0,0,0,0,0,0],ac:0,wheels,fire,m,c,body,coat,bar:null,roll:0,pitch:0,spin:0};
  }
  /* a car in one piece with white paint, for many of the same kind at once */
  function plain(id){
    const c=CAR[id],sh=Studio.shape(c,{...newCfg(c),seam:1},0);if(!sh.info.real)return null;const S=Shape(16384),idx=[],col=k=>k=='paint'||k=='stripe'?'#ffffff':k=='rim'?'#c9ced5':COLS[k]||'#222428';
    for(const set of[sh.bufs,sh.wheels])for(const k in set){if(k=='cover'||k=='number')continue;const b=set[k],q=rgb(col(k)),own=k=='paint'||k=='stripe',t=k=='tail'?5:['blue','led','bulb','head','beam','drl'].includes(k)?1:own||k in KIND4?4:0,f=own?.07:KIND4[k]||0,o0=S.n;for(let v=0;v<b.p.length/3;v++){const o=t!=1&&t!=5?b.c?.[v*3]??1:1;S.put(b.p[v*3],b.p[v*3+1],b.p[v*3+2],b.n[v*3],b.n[v*3+1],b.n[v*3+2],[q[0]*o,q[1]*o,q[2]*o],t,f,own?1:0)}for(const i of b.i)idx.push(o0+i)}
    return S.done(0,0,0,0,idx);
  }
  /* the lights on a police car: a lamp, and the glow around it */
  const glows={};function glowMat(k,halo){const n=k+halo;if(glows[n])return glows[n];if(!halo)return glows[n]=new T.MeshBasicMaterial({color:k});
    const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,k);r.addColorStop(.25,k+'99');r.addColorStop(1,k+'00');q.fillStyle=r;q.fillRect(0,0,64,64);return glows[n]=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})}
  let shadeM=null;const shadeMat=()=>shadeM||=new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    /* uneven ground beside the car must not cut the shadow off, so it counts as a bit nearer than it is */
    onBeforeCompile:s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 near9=projectionMatrix*(mvPosition+vec4(normalize(-mvPosition.xyz)*.3,0.));gl_Position.z=near9.z/near9.w*gl_Position.w;')},map:(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const q=c.getContext('2d');q.shadowColor='rgba(8,8,18,.85)';q.shadowBlur=10;q.shadowOffsetX=500;q.fillStyle='#000';q.beginPath();q.roundRect?q.roundRect(-486,15,36,98,10):q.rect(-486,15,36,98);q.fill();return new T.CanvasTexture(c)})()});
  function dropCar(o){scene.remove(o.group);o.group.traverse(e=>e.isMesh&&e.geometry.dispose());o.m.dispose();if(o.tag){o.tag.material.map.dispose();o.tag.material.dispose()}}
  /* the plate over a friend's car. In team games its stripe has the colour of the team */
  const hueOf=id=>act().on?act().tint(id):PCOL[id],wipe=s=>{s.removeFromParent();s.material.map.dispose();s.material.dispose()};
  function tagUp(p,o){const hue=hueOf(p.id);if(p.tag?.hue==hue)return;if(p.tag)wipe(p.tag);p.tag=nameTag(o,hue);p.tag.hue=hue;p.car.group.add(p.tag);p.tag.position.y=p.car.c.H+1.1}
  function nameTag(p,hue){
    const c=document.createElement('canvas');c.width=256;c.height=64;const q=c.getContext('2d');q.font='900 34px Overpass,sans-serif';const k=p.crew?40:0,w=min(248,q.measureText(p.name).width+48+k);q.fillStyle='#14171c';q.beginPath();q.roundRect(128-w/2,6,w,52,10);q.fill();q.fillStyle='#fbfaf6';q.beginPath();q.roundRect(132-w/2,10,w-8,44,7);q.fill();q.fillStyle=hue;q.fillRect(132-w/2,10,14,44);q.fillStyle='#14171c';q.textAlign='center';q.textBaseline='middle';q.fillText(p.name,135+k/2,35,w-34-k);if(k)Crest.on(q,p.crew.l,150-w/2,14,36);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));s.renderOrder=20;return s;
  }

  /* ================= DRIVING ================= */
  let me=null,pals=new Map(),input={},view=0,shakeT=0,clock=0,CD=null,ground0={},honkT=0,lastPos=null,earned=0,menuOpen=false,place=-1,beatN=0;
  const chunkAt=(x,z)=>pieces.get(keyOf(floor(x/SIZE)+2048,floor(z/SIZE)+2048));
  /* the pavement round the houses in the city */
  const PLATE=72.6,PAVED=7.88,paved=(x,z)=>abs(x)<480&&abs(z)<480&&abs(((x%160)+160)%160-80)<PLATE&&abs(((z%160)+160)%160-80)<PLATE;
  function landAt(x,z){
    if(paved(x,z))return PAVED;
    const p=chunkAt(x,z);if(!p||!p.fine)return height(x,z);const u=(x-p.i*SIZE)/p.st,v=(z-p.j*SIZE)/p.st,a=min(p.n-1,floor(u)),b=min(p.n-1,floor(v)),s=u-a,t=v-b,H=p.H,k=p.n+1,h0=H[b*k+a],h1=H[b*k+a+1],h2=H[(b+1)*k+a],h3=H[(b+1)*k+a+1];
    return s+t<1?h0+(h1-h0)*s+(h2-h0)*t:h3+(h2-h3)*(1-s)+(h1-h3)*(1-t);
  }
  /* what is under a wheel: the tarmac if there is any, else the land */
  function floorAt(x,z){
    if(Party.here)return {y:Party.floor(x,z)??-30,road:true,f:null};
    const up=Tricks.ramp(x,z),f=roadsNear(x,z)[0];if(up!=null)return {y:up,road:true,f,ramp:true};if(!f)return {y:landAt(x,z),road:false,f:null};const w=f.r.w/2;if(f.d<w)return {y:f.y,road:true,f};if(f.b&&f.d<w+3)return {y:f.y,road:true,f,over:f.d-w};
    const l=landAt(x,z);const firm=paved(x,z);return f.d<w+2.4?{y:lerp(f.y,l,(f.d-w)/2.4),road:firm,f}:{y:l,road:firm,f};
  }
  const NOWHERE={d:1e9};
  function place1(x,z,yaw){me.x=x;me.z=z;me.yaw=yaw;me.vx=me.vz=me.vy=0;me.y=floorAt(x,z).y;me.air=false;me.cy=null;me.gy=null;me.drift=me.wall=null;Tricks.land(me,false)}
  /* puts you on the nearest road, pointing along it */
  function toRoad(x=me.x,z=me.z,side=0){let b=null,d=1e18;for(const r of roads)for(let i=0;i<r.x.length;i+=2){const q=(r.x[i]-x)**2+(r.z[i]-z)**2;if(q<d){d=q;b=[r,i]}}const [r,i]=b,o=side||3.8;place1(r.x[i]-r.tz[i]*o,r.z[i]+r.tx[i]*o,Math.atan2(-r.tx[i],-r.tz[i]))}
  function drive(dt){
    if(me.loose>0)me.loose-=dt;const g=floorAt(me.x,me.z),sn=-sin(me.yaw),cs=-cos(me.yaw);let f=me.vx*sn+me.vz*cs,s=me.vx*-cs+me.vz*sn;      /* forward and sideways speed */
    const steerTo=clamp((input.right?1:0)-(input.left?1:0)+(Save.set.steer=='tilt'&&tilt.on?tilt.s*1.2:0),-1,1)*Save.set.sens;me.steer+=(clamp(steerTo,-1.4,1.4)-me.steer)*min(1,dt*(steerTo&&steerTo*me.steer>=0?7:11));
    const firm=!me.air,road=g.road;me.burn=!!(input.nos&&me.nos>0&&firm&&f>-1);me.nos=clamp(me.nos+(me.burn?-D.drain*.6:.045)*dt,0,1);
    const top=(D.top+(me.burn?D.boost:0))*(road?1:.62),gas=input.gas||input.nos,acc=(D.acc*(me.burn?1.9:1.15))*(1-clamp(f/top,-.2,1)**2);
    if(firm){
      if(gas)f+=max(0,acc)*dt;else f-=sign(f)*min(abs(f),(2.4+abs(f)*.06)*dt);
      /* the brake stops the car, waits a moment, and only then goes backwards */
      if(input.brake){if(f>.5){f=max(0,f-D.brk*dt);me.rest=.3}else if(me.rest>0){me.rest-=dt;f=0}else f=max(-13,f-9*dt)}else me.rest=0;
      if(f>top&&!me.drift)f-=(f-top)*min(1,dt*1.6);
      /* a tap on the brake in a bend starts a drift: the car keeps its speed and swings sideways until you steer out of it */
      if(!me.drift&&input.brake&&abs(me.steer)>.3&&f>13)me.drift={dir:sign(me.steer),beta:.05,t:0,out:0};
      if(me.drift){
        const o=me.drift,into=me.steer*o.dir;let V=Math.hypot(me.vx,me.vz),way=Math.atan2(-me.vx,-me.vz);o.t+=dt;o.beta+=(clamp(.42+.4*into,.06,.92)-o.beta)*min(1,dt*4.5);o.out=into<-.35||!gas&&abs(me.steer)<.2?o.out+dt:0;
        way-=o.dir*dt*(.62+.44*into)*(road?1:.8)/(1+V/70)*(D.turn||1);const want=top*(me.burn?.98:.8)*(1-.2*o.beta);V+=gas?(want-V)*dt*(V>want?.35:.6):-(3+V*.1)*dt;if(input.brake)V-=13*dt;V=max(0,V);
        let turn=way-o.dir*o.beta-me.yaw;turn=Math.atan2(sin(turn),cos(turn));me.yaw+=turn*min(1,dt*9);const a=way-me.yaw;f=V*cos(a);s=-V*sin(a);me.skid=true;
        if(V<8||o.out>.2){me.nos=min(1,me.nos+min(.35,o.t*.06));me.drift=null}
      }else{
        const grip=(road?7.5:3.6)*(me.loose>0?.12:1);me.skid=abs(s)>4&&f>10;s*=Math.exp(-grip*dt);
        /* against a wall the nose is pushed round until the car slides along it. The wheel decides which way */
        if(me.wall&&clock<me.wall[2]){const [a,b]=me.wall,into=-(sn*a+cs*b),q=cs*a-sn*b;if(into>.06&&(gas||f>3))me.yaw+=(abs(me.steer)>.3?-sign(me.steer):sign(q)||1)*min(2.6,into*(abs(q)<.1?1.4:3.8))*dt}
        const turn=me.steer*clamp(abs(f)/7,0,1)*sign(f||1)*1.75/(1+abs(f)/27)*(.8+D.lat*.022)*(D.turn||1);me.yaw-=turn*dt;const q=turn*dt,k=f*sin(q);s-=k*.55;f=f*cos(q);
      }
      /* hills pull */
      const e=2,up=(floorAt(me.x+sn*e,me.z+cs*e).y-floorAt(me.x-sn*e,me.z-cs*e).y)/(2*e);f-=clamp(up,-.6,.6)*7*dt;me.up=up;if(!road&&up>.75&&f>0)f*=1-min(1,dt*4);
    }
    const S1=-sin(me.yaw),C1=-cos(me.yaw);me.vx=S1*f-C1*s;me.vz=C1*f+S1*s;me.v=f;
    let nx=me.x+me.vx*dt,nz=me.z+me.vz*dt;
    /* trees, houses and rocks */
    for(let a=floor((nx-20)/SIZE);a<=floor((nx+20)/SIZE);a++)for(let b=floor((nz-20)/SIZE);b<=floor((nz+20)/SIZE);b++){const p=pieces.get(keyOf(a+2048,b+2048));if(!p)continue;for(const o of p.solid){
      if(o.length==5){if(o.down)continue;const dx=nx-o[0],dz=nz-o[1],r=o[2]+1.05,v=Math.hypot(me.vx,me.vz);if(dx*dx+dz*dz<r*r&&me.y<landAt(o[0],o[1])+(o[2]>.3?7:1.6)&&(v>4||o[2]<=.3))knock(p,o,v);else if(dx*dx+dz*dz<r*r&&v<=4){const l=Math.hypot(dx,dz)||1;nx=o[0]+dx/l*r;nz=o[1]+dz/l*r;hit([dx/l,dz/l])}continue}
      if(o.length==4){const dx=nx-o[0],dz=nz-o[1],ox=o[2]+1.1-abs(dx),oz=o[3]+1.1-abs(dz);if(ox>0&&oz>0){if(ox<oz)nx+=sign(dx)*ox;else nz+=sign(dz)*oz;hit(ox<oz?[sign(dx),0]:[0,sign(dz)])}}
      else{const dx=nx-o[0],dz=nz-o[1],r=o[2]+1.1,d=dx*dx+dz*dz;if(d<r*r&&!(me.air&&me.y-landAt(o[0],o[1])>7)){const l=Math.sqrt(d)||1;nx=o[0]+dx/l*r;nz=o[1]+dz/l*r;hit([dx/l,dz/l])}}}}
    if(Party.here)[nx,nz]=Party.collide(nx,nz,dt);
    else for(const p of pals.values()){if(!p.car)continue;const dx=nx-p.x,dz=nz-p.z,d=dx*dx+dz*dz;if(d<4.8&&abs(p.y-me.y)<2.5){const l=Math.sqrt(d)||1,k=2.2-l;nx+=dx/l*k;nz+=dz/l*k;hit([dx/l,dz/l],.5,true)}}
    {const q=Traffic.meet(nx,nz,me,dt);if(q)[nx,nz]=q}
    if(!Party.here){const q=Homes.meet(nx,nz)||Dash.meet(nx,nz);if(q){const l=Math.hypot(q[0]-nx,q[1]-nz)||1,n=[(q[0]-nx)/l,(q[1]-nz)/l];[nx,nz]=q;hit(n,.5)}}
    /* the side or the back of a ramp is a wall */
    let n=floorAt(nx,nz);if(n.ramp&&n.y>me.y+1.4){const l=Math.hypot(nx-me.x,nz-me.z)||1,b=[(me.x-nx)/l,(me.z-nz)/l];nx=me.x;nz=me.z;hit(b,.6);n=floorAt(nx,nz)}
    /* the railings of a bridge */
    if(n.f&&n.f.b&&me.y>n.f.y-3){const r=n.f.r,w=r.w/2-1.1;if(n.f.d>w&&n.f.d<w+6){const i=n.f.i,j=(i+1)%r.x.length,px=lerp(r.x[i],r.x[j],n.f.t),pz=lerp(r.z[i],r.z[j],n.f.t),dx=(nx-px)/n.f.d,dz=(nz-pz)/n.f.d;nx=px+dx*w;nz=pz+dz*w;hit([-dx,-dz],.3)}}
    me.x=nx;me.z=nz;const y=floorAt(nx,nz).y;
    const was=me.gy??y;me.gy=y;if(Party.here&&!me.air&&was-y>3){me.air=true;me.drift=null;me.vy=0;Tricks.land(me,false)}
    if(me.air){me.vy-=21*dt;me.y+=me.vy*dt;if(me.y<=y){if(me.vy<-7){shakeT=.35;Sound.thud()}me.y=y;me.air=false;me.vy=0;Tricks.land(me)}}
    else{const rise=(y-was)/max(dt,.001);if(rise<me.vy-13*dt-1.2&&me.v>15&&me.vy>1.5){me.air=true;me.drift=null;Tricks.takeOff(me);me.y+=me.vy*dt}else{me.vy=lerp(me.vy,clamp(rise,-30,30),min(1,dt*12));me.y+=(y-me.y)*min(1,dt*24)}}
    if(me.y<SEA-1.1&&!(n.f&&n.f.b&&me.y>5)&&Party.here)Party.splash();
    else if(me.y<SEA-1.1&&!(n.f&&n.f.b&&me.y>5)){Sound.whoosh?.();Tricks.land(me,false);note('Splash! Back to the road');toRoad();shakeT=.3}
    collect();
  }
  /* lamps, barrels and marker posts are knocked over. They stand again when the piece is built anew */
  const FALL=[];
  function knock(p,o,v){
    o.down=true;const big=o[2]>.3,k=big?.93:.985;me.vx*=k;me.vz*=k;me.v*=k;Sound.knock(big);if(big){shakeT=max(shakeT,.16);buzz(18)}if(!p.mesh)return;
    const g=p.mesh.geometry,P=g.attributes.position,X=g.attributes.aux,a=o[3],src=P.array.slice(a*3,o[4]*3),l=v||1,x=o[0]-p.i*SIZE,z=o[1]-p.j*SIZE;let y=1e9;for(let i=1;i<src.length;i+=3)y=min(y,src[i]);
    /* it falls forwards and to its own side of the car */
    const e=sign((o[0]-me.x)*me.vz-(o[1]-me.z)*me.vx)*(big?.7:.4),c=me.vx/l,s=me.vz/l;FALL.push({p,P,a,src,x,y,z,ux:c*cos(e)-s*sin(e),uz:s*cos(e)+c*sin(e),v:min(v,45),t:0,big});
    for(let i=a;i<o[4];i++)if(X.array[i*3]==1)X.array[i*3]=0;X.addUpdateRange(a*3,src.length);X.needsUpdate=true;
  }
  function fall(dt){
    for(let i=FALL.length;i--;){
      const f=FALL[i];if(f.p.gone){FALL.splice(i,1);continue}f.t+=dt;const big=f.big,t=min(1,f.t/(big?.75:.9)),a=big?1.52*(t<.8?(t/.8)**2:1-.05*sin((t-.8)/.2*Math.PI)):t*7.85,go=f.v*(big?.2:.62)*(1-(1-t)**2),hop=big?0:4*t*(1-t)*min(2.6,f.v*.07),c=cos(a),s=sin(a),D=f.P.array;
      for(let k=0;k<f.src.length;k+=3){const dx=f.src[k]-f.x,dy=f.src[k+1]-f.y,dz=f.src[k+2]-f.z,q=dx*f.ux+dz*f.uz,m=q*c+dy*s-q,j=f.a*3+k;D[j]=f.x+dx+(m+go)*f.ux;D[j+1]=f.y+max(.04,dy*c-q*s)+hop+(big?.1*s:0);D[j+2]=f.z+dz+(m+go)*f.uz}
      f.P.addUpdateRange(f.a*3,f.src.length);f.P.needsUpdate=true;if(t>=1)FALL.splice(i,1);
    }
  }
  /* the car has run into something that gives way */
  function bang(v){Tricks.hit(v);Jobs.bump(v);if(v<-9)me.drift=null;me.v=me.vx*-sin(me.yaw)+me.vz*-cos(me.yaw);if(v<-3&&clock-honkT>.25){honkT=clock;shakeT=min(.5,-v*.018);Sound.thud();buzz(30)}}
  function hit(n,k=1,soft){const v=me.vx*n[0]+me.vz*n[1];if(v<0){if(!soft)me.wall=[n[0],n[1],clock+.13];Tricks.hit(v);Jobs.bump(v);if(v<-5)me.drift=null;me.vx-=n[0]*v*1.25;me.vz-=n[1]*v*1.25;const sn=-sin(me.yaw),cs=-cos(me.yaw);me.v=me.vx*sn+me.vz*cs;if(v<-5&&clock-honkT>.25){honkT=clock;shakeT=min(.6,-v*.02*k);Sound.thud();buzz(30)}}}

  /* ---- coins lie along the roads and come back after a while ---- */
  const COINS=[],taken=new Map();
  function mint(){if(COINS.length)return;for(const r of roads){const e=r.street?24:46;for(let i=r.id*5%e+4;i<r.x.length-6;i+=e){const side=((i*7+r.id)%3-1)*r.w*.28;for(let k=0;k<5;k++){const q=(i+k)%r.x.length;COINS.push([r.x[q]-r.tz[q]*side,r.y[q]+1,r.z[q]+r.tx[q]*side])}}}}
  let nearCoins=[],coinT=0;
  function collect(){for(const i of nearCoins){const c=COINS[i];if(taken.has(i))continue;if((c[0]-me.x)**2+(c[2]-me.z)**2<7&&abs(c[1]-1-me.y)<3){taken.set(i,clock);earned+=1;me.nos=min(1,me.nos+.04);addCoins(1);Sound.coin(3);put('icoins',num(Save.coins))}}}
  function coinage(){if((coinT-=1)<0){coinT=20;nearCoins=[];for(let i=0;i<COINS.length;i++){const c=COINS[i];if(abs(c[0]-me.x)<260&&abs(c[2]-me.z)<260)nearCoins.push(i)}for(const [i,t] of taken)if(clock-t>150)taken.delete(i)}
    const M=coinage.m||=new T.Matrix4(),q=coinage.q||=new T.Quaternion(),e=coinage.e||=new T.Euler(),p=coinage.p||=new T.Vector3(),o=coinage.o||=new T.Vector3(1,1,1);let n=0;for(const i of nearCoins){if(taken.has(i)||n>=90)continue;const c=COINS[i];e.set(0,clock*2.6+i,0);M.compose(p.set(c[0],c[1]+.15,c[2]),q.setFromEuler(e),o);coinsMesh.setMatrixAt(n++,M)}coinsMesh.count=n;coinsMesh.instanceMatrix.needsUpdate=true}

  /* ---- friends ---- */
  function people(){
    if(!on)return;const l=Net.others;for(const [id,p] of pals)if(!l.some(o=>o.id==id&&o.look==p.look&&o.name==p.name)){Ribbon.drop(p);if(p.car){if(p.tag)p.car.tag=p.tag;dropCar(p.car)}pals.delete(id)}
    for(const o of l)if(!pals.has(o.id))pals.set(o.id,{id:o.id,look:o.look,name:o.name,car:null,x:0,y:0,z:0,yaw:0,v:0,vx:0,vz:0,steer:0,fresh:true});for(const p of pals.values())dress(p.car,worn(p.id));if(menuOpen)menu();
  }
  function crowd(dt){
    for(const p of pals.values()){
      const n=Net.news(p.id),o=Net.who(p.id);if(!o)continue;if(!n){if(p.car)p.car.group.visible=false;continue}
      if(!p.car){if(ready&&crowd.made==beatN)continue;crowd.made=beatN;p.car=carMesh(o.car,o.cfg,!ready&&ECO<2&&pals.size<4?1:0);dress(p.car,worn(p.id));p.tag=null}tagUp(p,o);
      const [x,z,yaw,vx,vz,f,st]=n.d,a=n.age,tx=x+vx*a,tz=z+vz*a,d=Math.hypot(tx-p.x,tz-p.z),k=min(1,dt*7);p.x+=vx*dt;p.z+=vz*dt;
      if(p.fresh||d>35){p.fresh=false;p.x=tx;p.z=tz;p.yaw=yaw;p.y=floorAt(tx,tz).y}else{p.x+=(tx-p.x)*k;p.z+=(tz-p.z)*k;let q=yaw-p.yaw;q=Math.atan2(sin(q),cos(q));p.yaw+=q*min(1,dt*10)}
      p.vx=vx;p.vz=vz;p.v=vx*-sin(p.yaw)+vz*-cos(p.yaw);p.steer=st;p.flags=f;p.vy=0;p.air=!!(f&4)&&n.d.length>7;const y=p.air?n.d[7]:floorAt(p.x,p.z).y;p.y+=(y-p.y)*min(1,dt*14);p.far=Math.hypot(p.x-me.x,p.z-me.z);
      p.car.group.visible=p.far<U_.far.value;pose(p.car,p,dt);p.car.fire.visible=!!(f&1);p.car.m.uniforms.stop.value=f&2?1:0;const s=clamp(1.2-p.far/900,.55,1)*.12*(cam.aspect<1?1.15:.8);p.tag.scale.set(s*2.6*(p.honk>clock?1.35:1),s*.65*(p.honk>clock?1.35:1),1);p.tag.visible=p.far<700&&!act().hides(p);if(p.say&&p.say.t<clock){p.car.group.remove(p.say.s);p.say.s.material.map.dispose();p.say.s.material.dispose();p.say=null}if(p.say)p.say.s.scale.set(s*3.6,s*.9,1);
    }
  }
  /* stands a car on the ground: nose up on a climb, leaning in a bend */
  function pose(o,p,dt){
    const L=o.c.wb/2,sn=-sin(p.yaw),cs=-cos(p.yaw),air=p.air,a=floorAt(p.x+sn*L,p.z+cs*L).y,b=floorAt(p.x-sn*L,p.z-cs*L).y,w=o.c.W/2,l=floorAt(p.x+cs*w,p.z-sn*w).y,r=floorAt(p.x-cs*w,p.z+sn*w).y,k=min(1,dt*(air?1.5:13));
    o.pitch+=((air?clamp(p.vy*.02,-.25,.25):clamp(Math.atan2(a-b,2*L),-.6,.6))-o.pitch)*k;o.roll+=((air?0:clamp(Math.atan2(r-l,2*w),-.5,.5))-o.roll)*k;
    o.group.position.set(p.x,p.y+(air?0:max(0,((a+b)/2-p.y)*.6)),p.z);o.group.rotation.set(0,p.yaw,0);o.tilt.rotation.set(o.pitch,0,o.roll+(o.c.bike?-p.steer*min(1,abs(p.v)/18)*.55:0),'YXZ');const wheel=p.wheel??p.steer;
    /* the body rides on springs: the nose lifts when you pull away and dives when you brake, it leans out of a bend and sinks in after a jump. The wheels stay on the ground */
    if(dt>0&&!o.c.bike){
      const s=o.ride,h=min(dt,.04),spring=(i,to,k,c)=>{s[i+1]+=((to-s[i])*k-s[i+1]*c)*h;s[i]+=s[i+1]*h},turn=o.w0==null?0:Math.atan2(sin(p.yaw-o.w0),cos(p.yaw-o.w0))/dt;
      o.ac+=((o.v0==null||calm?0:clamp((p.v-o.v0)/dt,-32,20))-o.ac)*min(1,dt*10);o.v0=p.v;o.w0=p.yaw;if(o.flew&&!air)s[5]-=min(3.2,abs(o.fell||0)*.22);o.flew=air;if(air)o.fell=p.vy;
      spring(0,clamp(o.ac*.0021,-.055,.032),150,11);spring(2,calm||air?0:clamp(-turn*p.v*.0025,-.078,.078),130,10);spring(4,0,190,11);s[4]=clamp(s[4],-.13,.09);o.hull.rotation.set(s[0],0,s[2]);o.hull.position.y=s[4];
    }
    o.spin-=p.v*dt;for(const q of o.wheels){q.spin.rotation.x=o.spin/q.R;q.turn.rotation.y=q.front?-wheel*.42:0}
  }

  /* ---- which pieces are built, nearest first ---- */
  let queue=[],lastKey='',REACH=1500,FINE=520;
  function plan(force){
    const i=floor(me.x/SIZE),j=floor(me.z/SIZE),k=i+','+j;if(k==lastKey&&!force)return;lastKey=k;queue=[];const n=Math.ceil(REACH/SIZE)+1;
    for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const cx=(i+a+.5)*SIZE,cz2=(j+b+.5)*SIZE,d=Math.hypot(cx-me.x,cz2-me.z);if(d>REACH+SIZE*.7||Math.hypot(cx,cz2)>R0+900)continue;const fine=d<FINE,q=pieces.get(keyOf(i+a+2048,j+b+2048));if(!q||fine&&!q.fine)queue.push([i+a,j+b,fine,d])}
    queue.sort((a,b)=>b[3]-a[3]);
    for(const [k2,p] of pieces){const d=Math.hypot((p.i+.5)*SIZE-me.x,(p.j+.5)*SIZE-me.z);if(d>REACH+SIZE*1.6||p.fine&&d>FINE+SIZE*1.8){if(p.fine&&d<REACH){queue.unshift([p.i,p.j,false,d]);continue}drop(k2,p)}}
  }
  function drop(k,p){p.gone=true;if(p.mesh){scene.remove(p.mesh);p.mesh.children[0]?.geometry.dispose();p.mesh.geometry.dispose()}pieces.delete(k)}
  function work(ms){const t=performance.now();let n=0;while(queue.length&&(!n||performance.now()-t<ms)){const [i,j,f]=queue.pop(),k=keyOf(i+2048,j+2048),old=pieces.get(k);if(old&&old.fine===f)continue;const p=build(i,j,f);if(old)drop(k,old);pieces.set(k,p);if(p.mesh)scene.add(p.mesh);n++}return queue.length}

  /* ---- the camera ---- */
  const look={yaw:0,d:0,s:0,r:0};
  const VIEWS=[[7.4,2.7,1.2],[11.5,4.4,1.3],[.2,1.35,1.2]];
  let posed=null;                                        /* set while a photo is being taken: {turn,h,back} */
  function film(dt){
    if(posed){const a=me.yaw+posed.turn,x=me.x+sin(a)*posed.back,z=me.z+cos(a)*posed.back;cam.position.set(x,max(me.y+posed.h,floorAt(x,z).y+.35),z);cam.lookAt(me.x,me.y+.65,me.z);if(cam.fov!=50){cam.fov=50;cam.updateProjectionMatrix()}return}
    const [b,u,t]=VIEWS[view],v=abs(me.v),back=me.v<-2&&input.brake;let q=me.yaw+(me.drift?me.drift.dir*me.drift.beta*.6:0)+(view==2||calm?0:Tricks.swing*.85+Party.gaze())-look.yaw;q=Math.atan2(sin(q),cos(q));look.yaw+=q*min(1,dt*(view==2?30:5.5));
    const tall=cam.aspect<1,far=b*(tall?1.12:1)+v*.028+look.s*.5,sn=-sin(look.yaw),cs=-cos(look.yaw);
    me.cy=me.cy==null?me.y:me.cy+(me.y-me.cy)*min(1,dt*9);const soft=calm||!Save.set.shake?0:1;look.s+=(clamp((me.car?.ac||0)/15,-1,1)*soft-look.s)*min(1,dt*3.5);look.r+=(clamp(q*.16,-.035,.035)*soft-look.r)*min(1,dt*4);
    if(view==2){const h=me.c.H+.12;cam.position.set(me.x+sn*.2,me.y+h,me.z+cs*.2);cam.lookAt(me.x+sn*20,me.y+h-.8+me.pitch0*18,me.z+cs*20)}
    else{const x=me.x-sn*far,z=me.z-cs*far,y=max(me.cy+u,floorAt(x,z).y+1.3,Party.here?2.5:-99);cam.position.set(x,y,z);cam.lookAt(me.x+sn*5,me.cy+t+(tall?.7:.3),me.z+cs*5);cam.rotateZ(look.r)}
    if(shakeT>0&&Save.set.shake&&!calm){shakeT=max(0,shakeT-dt);cam.position.x+=(random()-.5)*shakeT;cam.position.y+=(random()-.5)*shakeT}
    const fov=(tall?72:52)+min(14,v*.12)+(me.burn?5:0);if(abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*min(1,dt*4);cam.updateProjectionMatrix()}
  }

  /* ================= THE SCREEN ================= */
  const put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  /* in cops and robbers the horn is a gadget */
  const toot=()=>{if(act().tool?.())return;Net.honk();Sound.honk(Save.gear.horn)};
  function screen(){
    box=h('div',{id:'isle'});canvas=h('canvas',{class:'scene','aria-label':'The island'});
    const pedal=(k,cls,ic,t)=>{const b=h('button',{class:cls,'data-i':k,'aria-label':t||{left:'Steer left',right:'Steer right'}[k]},ic?picto(ic):null,h('span',{},t)),off=()=>{input[k]=false;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}input[k]=true;b.classList.add('on');if(k=='horn')toot()});for(const t2 of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t2,off);return b};
    map=h('canvas',{id:'imap',width:220,height:220});mapCtx=map.getContext('2d');
    box.append(canvas,h('div',{id:'itop'},h('span',{class:'ipurse'},h('i',{class:'coin'}),h('b',{id:'icoins'},num(Save.coins))),h('div',{class:'row'},h('button',{class:'sq t tapok','aria-label':'Change camera',onclick:press(()=>{view=(view+1)%VIEWS.length;look.yaw=me.yaw})},picto('camera')),solo?null:h('button',{class:'sq t tapok','aria-label':'Quick messages',onclick:press(()=>Talk.open())},picto('chat')),h('button',{class:'sq tapok','aria-label':'Map and menu',onclick:press(()=>{menuOpen=true;menu()})},picto('globe')))),
      map,h('div',{id:'iplace','aria-live':'polite'}),h('div',{id:'inote',class:'sign',role:'status'}),
      h('div',{id:'ipad'},h('div',{class:'ileft'},pedal('left','steer','buttonL',''),pedal('right','steer','buttonR','')),h('div',{id:'ispeed'},h('b',{id:'ikm'},'0'),h('span',{},paceUnit())),h('div',{class:'iright'},pedal('horn','pedal small','horn','Horn'),pedal('nos','pedal small nos',D.ev?'bat':'nos',D.ev?'Boost':'Nitro'),pedal('brake','pedal','','Brake'),pedal('gas','pedal gas','','Gas'))),
      h('div',{id:'imenu',class:'tapok',hidden:true}),h('div',{id:'iload'},h('b',{},'Building the island'),h('div',{class:'bar'},h('u',{id:'ibar'}))));
    document.body.append(box);
  }
  let atlas=null;
  function chart(){if(atlas)return atlas;const n=256,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),im=q.createImageData(n,n),k=9400/n;for(let b=0;b<n;b++)for(let a=0;a<n;a++){const x=(a-n/2)*k,z=(b-n/2)*k,y=wild(x,z),i=(b*n+a)*4;let p=[34,96,130];if(y>0){p=LAND[regionAt(x,z)].mid.map(v=>v*(.82+min(.4,y/300)))}else if(y>-6)p=[62,140,165];im.data[i]=p[0];im.data[i+1]=p[1];im.data[i+2]=p[2];im.data[i+3]=255}q.putImageData(im,0,0);
    const big=document.createElement('canvas');big.width=big.height=1024;const g2=big.getContext('2d');g2.drawImage(c,0,0,1024,1024);g2.lineJoin='round';for(const [w,s] of[[1,'#14171c'],[.55,'#fbfaf6']])for(const r of roads){g2.strokeStyle=s;g2.lineWidth=(r.street?3:7)*w;g2.beginPath();r.x.forEach((x,i)=>g2[i?'lineTo':'moveTo']((x/9400+.5)*1024,(r.z[i]/9400+.5)*1024));if(r.closed)g2.closePath();g2.stroke()}return atlas=big}
  const arrow=(q,x,y,a,c,s)=>{q.save();q.translate(x,y);q.rotate(a);q.fillStyle=c;q.strokeStyle='#14171c';q.lineWidth=s*.28;q.beginPath();q.moveTo(0,-s);q.lineTo(s*.72,s*.8);q.lineTo(0,s*.4);q.lineTo(-s*.72,s*.8);q.closePath();q.stroke();q.fill();q.restore()};
  function minimap(){
    const q=mapCtx,n=220,m=n/2,span=Party.on?20:act().on?112:150,sx=(me.x/9400+.5)*1024,sy=(me.z/9400+.5)*1024,k=n/span;q.clearRect(0,0,n,n);q.save();q.beginPath();q.arc(m,m,m-4,0,7);q.clip();q.fillStyle='#226082';q.fillRect(0,0,n,n);q.drawImage(chart(),m-sx*k,m-sy*k,1024*k,1024*k);
    for(const g of[Homes,Tricks,act(),Guide])g.draw(q,(x,z)=>[m+(x-me.x)/9400*1024*k,m+(z-me.z)/9400*1024*k],1024*k/9400);
    for(const p of pals.values()){if(!p.car||p.fresh)continue;const at=act().seen(p);if(!at)continue;let x=(at.x-me.x)/9400*1024*k,y=(at.z-me.z)/9400*1024*k;const d=Math.hypot(x,y);if(d>m-20){x*=(m-20)/d;y*=(m-20)/d}arrow(q,m+x,m+y,-p.yaw,act().on?act().tint(p.id):PCOL[p.id],13)}
    arrow(q,m,m,-me.yaw,act().on?act().tint(Net.me):PCOL[Net.me],16);q.restore();q.lineWidth=6;q.strokeStyle='#fbfaf6';q.beginPath();q.arc(m,m,m-4,0,7);q.stroke();
  }
  /* pages that fill the menu: jobs, races, houses. One of them can open by itself, for example at your front door */
  let leaf=null;const PAGES={jobs:()=>Jobs.page(),jobdone:q=>Jobs.donePage(q),dash:()=>Dash.page(),dashdone:q=>Dash.donePage(q),homes:q=>Homes.page(q),cars:()=>Homes.cars()},shut=()=>{menuOpen=false;leaf=null;menu()},sheet=(n,q)=>{if(!ready||act().on)return;leaf=[n,q];menuOpen=true;menu()};
  /* another car, right where you are */
  function swap(id){if(!ready||id==Save.cur||!Save.own[id])return;Save.cur=id;keep(1);MINE=myCar();FIT=myCfg();D=driveOf(MINE,FIT);dropCar(me.car);me.car=carMesh(id,FIT,ECO>2?0:1);dress(me.car,worn(Net.me));me.c=MINE;const b=box.querySelector('.nos');if(b)b.replaceChildren(picto(D.ev?'bat':'nos'),h('span',{},D.ev?'Boost':'Nitro'));Net.refresh();note(MINE.name)}
  function menu(){
    const e=$('imenu');if(!e||e.classList.contains('round'))return;e.hidden=!menuOpen;box?.classList.toggle('inmenu',menuOpen);if(!menuOpen){leaf=null;return}input={};if(leaf)return e.replaceChildren(h('div',{class:'isheet one leaf'},...[].concat(PAGES[leaf[0]](leaf[1])),h('button',{class:'cta quiet',onclick:press(shut)},picto('up'),'Drive on'))),e.scrollTo(0,0);
    const c=h('canvas',{width:600,height:600,class:'bigmap','aria-label':'Map of the island'}),q=c.getContext('2d');q.drawImage(chart(),0,0,600,600);q.font='900 19px Overpass,sans-serif';q.textAlign='center';q.lineWidth=5;q.strokeStyle='#14171c';q.fillStyle='#fff';
    const at=(x,z)=>[(x/9400+.5)*600,(z/9400+.5)*600];
    const chase=act().on;Homes.draw(q,at,600/9400,1);for(let w=0;w<8;w++){const [x,y]=at(...HUB[w]),t=['Coast','Bridge','City','Snow','Canyon','Jungle','Desert','Harbour'][w];q.strokeText(t,x,y+(w==CITY?44:34));q.fillText(t,x,y+(w==CITY?44:34))}
    for(const g of[Tricks,act(),Guide])g.draw(q,at,600/9400,1);
    for(const p of pals.values()){const s=p.car&&!p.fresh&&act().seen(p);if(s)arrow(q,...at(s.x,s.z),-p.yaw,chase?act().tint(p.id):PCOL[p.id],15)}arrow(q,...at(me.x,me.z),-me.yaw,chase?act().tint(Net.me):PCOL[Net.me],18);
    e.replaceChildren(h('div',{class:'isheet'+(Party.on?' one':'')},Party.on?null:h('div',{class:'mapcol'},c,KeyHelp.on?KeyHelp.isle():null),h('div',{class:'stack2'},chase?null:Tricks.list(),chase?null:h('div',{class:'todo'},[['jobs','taxi',Jobs.on?'At work':'Jobs'],['dash','goal',Dash.on?'In a race':'Races'],['homes','house','Houses'],['','photo','Photo']].map(([k,ic,t])=>h('button',{class:k=='jobs'&&Jobs.on||k=='dash'&&Dash.on?'on':'',onclick:press(()=>{if(k)sheet(k);else{shut();Photo.open('isle')}})},picto(ic),h('b',{},t),k=='homes'&&Homes.waiting?h('i',{class:'dotty'}):null))),h('button',{class:'cta',onclick:press(shut)},picto('up'),'Drive on'),
      ...(chase?[]:[...pals.values()]).map(p=>h('button',{class:'cta quiet',disabled:!p.car||p.fresh,onclick:press(()=>{toRoad(p.x,p.z,-3.8);moodSet=false;plan(true);work(60);shut();note(`Welcome to ${WORLDS[regionAt(me.x,me.z)].name}`)})},h('i',{class:'pdot',style:`background:${PCOL[p.id]}`}),`Go to ${p.name}`)),
      h('div',{class:Party.on?'stack2':'pair'},Party.on?null:h('button',{class:'cta quiet',onclick:press(()=>{toRoad();shut()})},'Back on the road'),Net.host?h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room'):h('button',{class:'cta quiet',onclick:press(()=>{if(!solo)Net.leave();Room.back()})},picto('exit'),'Leave')))));
  }
  let noteT=0;function note(t){const e=$('inote');if(!e)return;e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(noteT);noteT=setTimeout(()=>e.classList.remove('on'),2200)}
  function honked(id){const p=pals.get(id);if(!p)return;p.honk=clock+.6;Sound.honk(Net.who(id)?.gear?.horn,clamp(1.1-(p.far??400)/400,.12,1))}

  /* ================= COMING AND GOING ================= */
  let solo=false;
  async function enter(alone){
    if(on)return;solo=!!alone;if(!window.THREE||!Studio.ok){Net.tell('This phone cannot show the island.');cheer('This phone cannot show the island');return}
    T=window.THREE;on=true;ready=false;menuOpen=false;for(const k in glows)delete glows[k];U.view='open';$('shell').hidden=true;$('hud').hidden=$('pad').hidden=$('panel').hidden=true;$('mid2').hidden=true;cv.style.visibility='hidden';wholeScreen();MINE=myCar();FIT=myCfg();D=driveOf(MINE,FIT);input={};earned=0;moodSet=false;mood.fill(0);place=-1;
    screen();Sound.drive(null);const mineNow=box,bar=v=>{const e=$('ibar');if(e)e.style.width=round(v*100)+'%'},rest=()=>new Promise(r=>setTimeout(r,0));await new Promise(r=>setTimeout(r,60));if(box!==mineNow)return;
    try{ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{Room.back();Net.tell('This phone cannot show the island.');return}
    ren.outputColorSpace=T.LinearSRGBColorSpace;ren.toneMapping=T.NoToneMapping;ren.setClearColor(0x88aacc);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(on&&box===mineNow){Room.back();Net.tell('The phone ran out of graphics memory. Try the Low graphics setting.')}});
    scene=new T.Scene();cam=new T.PerspectiveCamera(60,1,.4,3200);[REACH,FINE]=[[2300,760],[1700,600],[1400,480],[1150,400]][ECO];survey();mint();await rest();if(box!==mineNow)return;
    shaders();U_.far.value=REACH;sea.scale.set(3000,3000,1);{const S=Shape(256);S.k=4;const m=14;for(const e of[-1,1])for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,p=(q,r)=>[cos(q)*r,sin(q)*r,e*.09];if(e>0)S.tri([0,0,.11],p(a,.7),p(b,.7),'#ffc62e');else S.tri([0,0,-.11],p(b,.7),p(a,.7),'#ffc62e')}for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,p=(q,z)=>[cos(q)*.7,sin(q)*.7,z];S.quad(p(b,.09),p(a,.09),p(a,-.09),p(b,-.09),'#c98a10')}
      const cm=surface();cm.vertexShader=cm.vertexShader.replace('modelMatrix*vec4(position,1.)','modelMatrix*instanceMatrix*vec4(position,1.)').replace('mat3(modelMatrix)*normal','mat3(instanceMatrix)*normal');coinsMesh=new T.InstancedMesh(S.done(),cm,90);coinsMesh.frustumCulled=false;scene.add(coinsMesh)}
    me={x:0,y:0,z:0,yaw:0,v:0,vx:0,vz:0,vy:0,steer:0,nos:.6,c:MINE,pitch0:0,air:false};
    /* everybody starts in a row beside the village coast */
    const r=roads[0],q=(r.x.length-24+(Net.me>>1)*2)%r.x.length,o=(Net.me%2?-1:1)*4.2;place1(r.x[q]-r.tz[q]*o,r.z[q]+r.tx[q]*o,Math.atan2(-r.tx[q],-r.tz[q]));if(Net.game.kind=='cops'){const [x,z,tx,tz]=Chase.startAt();place1(x,z,Math.atan2(-tx,-tz))}if(Party.here)place1(...Party.startAt());if(Net.game.kind=='flag')place1(...Flag.startAt());{const q=solo&&Homes.start();if(q)place1(...Homes.spot(q))}look.yaw=me.yaw;
    me.car=carMesh(MINE.id,FIT,ECO>2?0:1);await rest();if(box!==mineNow)return;people();chart();bar(.12);plan(true);const all=queue.length;
    while(queue.length){work(24);bar(.12+.86*(1-queue.length/all));await rest();if(box!==mineNow)return;if(queue.length<all*.45&&!queue.some(q=>q[2]))break}
    Holiday.island(inside,0,cam);size();ready=true;$('iload').remove();clock=0;last=performance.now();light(me.x,me.z,1);Tricks.begin(box);Traffic.begin();Guide.begin(box);Homes.begin(box);Jobs.begin(box);Dash.wake(box);if(Net.game.kind=='cops')Chase.begin();else if(Party.here)Party.begin();else if(Net.game.kind=='flag')Flag.begin();else if(Net.game.kind=='dash')Dash.begin();else note(solo?'Drift, jump and find the treasures':'Meet your friends on the map');
  }
  function leave(){
    if(!on)return;Photo.close(true);posed=null;Chase.end();Party.end(true);Flag.end();Talk.close();if(ready){Tricks.end();Traffic.end();Dash.sleep();Jobs.end();Homes.end();Guide.end()}leaf=null;on=ready=false;keep(1);for(const [k,p] of pieces)drop(k,p);for(const p of pals.values()){Ribbon.drop(p);if(p.car){p.car.tag=p.tag;dropCar(p.car)}}pals.clear();Ribbon.drop(me);if(me?.car)dropCar(me.car);Pattern.forget('island');Holiday.clearIsland();me=null;queue=[];lastKey='';
    try{dome?.geometry.dispose();sea?.geometry.dispose();coinsMesh?.geometry.dispose();shadeM?.map.dispose();shadeM?.dispose();ren?.dispose();ren?.forceContextLoss()}catch{}shadeM=null;dome=sea=mat=coinsMesh=scene=ren=null;box?.remove();box=null;canvas=null;cv.style.visibility='';U.view='room';Sound.drive(null);
  }
  function size(){if(!ren||!on)return;const w=innerWidth,h2=innerHeight,d=devicePixelRatio||1;ren.setPixelRatio(min(SHARPS[Save.set.gfx](d),[3,2,2,1.8][ECO]));ren.setSize(w,h2,false);cam.aspect=w/h2;cam.updateProjectionMatrix()}
  function frame(dt){
    if(!ready||!on)return;beatN++;clock+=dt;const still=act().frame(dt)||posed||Dash.frozen,keys=input;if(still){input={};const k=Math.exp(-dt*5);me.vx*=k;me.vz*=k}let left=dt*Tricks.slow;while(left>.0001){const d=min(left,1/40);drive(d);left-=d}
    U_.time.value=clock;light(me.x,me.z,dt);crowd(dt);me.wheel=me.drift?clamp(-me.drift.dir*me.drift.beta*1.2,-1,1):me.steer;pose(me.car,me,dt);me.pitch0=me.car.pitch;if(FALL.length)fall(dt);Tricks.frame(dt,me);Traffic.frame(dt*Tricks.slow,me,pals);Homes.frame(dt,me);Jobs.frame(dt*Tricks.slow,me);Dash.frame(dt,me);Ribbon.island(me,view!=2&&Save.gear.trail,dt,T,scene);for(const p of pals.values())if(p.car)Ribbon.island(p,!p.fresh&&!p.ghost&&Net.who(p.id)?.gear?.trail,dt,T,scene);Season.drove(abs(me.v)*dt);me.car.fire.visible=me.burn;if(me.burn)me.car.fire.scale.set(1,1+random()*.9,1);me.car.m.uniforms.stop.value=input.brake?1:0;me.car.group.visible=view!=2||!!posed;input=keys;
    plan();if(queue.length)work(ECO>1?2:4);coinage();film(dt);Holiday.island(inside,dt,cam);
    U_.eye.value.copy(cam.position);sea.position.set(cam.position.x,SEA,cam.position.z);U_.lampP.value.set(me.x-sin(me.yaw)*1.5,me.y+.8,me.z-cos(me.yaw)*1.5);U_.lampD.value.set(-sin(me.yaw),-.03,-cos(me.yaw)).normalize();
    ren.render(scene,cam);
    if(beatN%4==0){put('ikm',String(pace(abs(me.v))));const f=box.querySelector('.nos');if(f)f.style.setProperty('--n',me.nos.toFixed(2))}
    if(beatN%6==0)minimap();if(leaf&&beatN%4==1)thumbNext();
    if(beatN%20==0){const w=regionAt(me.x,me.z);if(w!=place){place=w;if(act().on)return;const e=$('iplace');e.textContent=WORLDS[w].name;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}}
  }
  function sing(){if(!ready||!me)return;Sound.play(tuned(Save.set.radio,max(0,place)));Sound.tense(max(act().tense(),Jobs.tense()));Sound.drive({v:abs(me.v),max:D.top+D.boost*.8,snd:MINE.snd,ev:MINE.ev,burn:me.burn,push:!!(input.gas||input.nos),idle:abs(me.v)<1.5,rev:input.gas?.5:.05,rain:0,skid:me.skid,siren:max(act().siren(),Jobs.siren()),heli:false})}
  const where=()=>ready&&me?[me.x,me.z,Math.atan2(sin(me.yaw),cos(me.yaw)),me.vx*Tricks.slow,me.vz*Tricks.slow,(me.burn?1:0)+(input.brake?2:0)+(me.air?4:0)+(me.drift?8:0),me.wheel??me.steer,me.y]:null;
  /* for games that are played on the island */
  const spot=id=>!ready?null:id==Net.me?[me.x,me.z]:(p=>p&&p.car&&!p.fresh?[p.x,p.z]:null)(pals.get(id));
  const redress=()=>{if(on)dress(me?.car,worn(Net.me))};
  /* a word above somebody's car */
  function speech(id,t){const p=pals.get(id);if(!p?.car)return;if(p.say){p.car.group.remove(p.say.s);p.say=null}const c=document.createElement('canvas');c.width=384;c.height=96;const q=c.getContext('2d');q.font='900 44px Overpass,sans-serif';const w=min(376,q.measureText(t).width+52);q.fillStyle='#ffcb05';q.beginPath();q.roundRect(192-w/2,8,w,66,18);q.fill();q.beginPath();q.moveTo(176,72);q.lineTo(208,72);q.lineTo(192,92);q.fill();q.fillStyle='#14171c';q.textAlign='center';q.textBaseline='middle';q.fillText(t,192,45,w-30);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));s.renderOrder=21;s.center.set(.5,-.55);s.position.y=p.car.c.H+1.1;p.car.group.add(s);p.say={s,t:clock+3}}
  const inside={shake(v){shakeT=max(shakeT,v)},get T(){return T},get scene(){return scene},get me(){return me},get pals(){return pals},get box(){return box},get bright(){const a=U_.amb.value;return(a.x+a.y+a.z)/3},get clock(){return clock},get eye(){return cam.position},Shape,surface,plain,bang,carMesh,dress,dropCar,pose,hub:w=>HUB[w],floorAt,toRoad,roads,land(x,z,yaw){place1(x,z,yaw);me.skid=me.burn=false;look.yaw=yaw;moodSet=false;menuOpen=false;menu();plan(true);work(60)}};
  const photo={canvas:()=>canvas,render(){film(0);ren.render(scene,cam);return canvas},set(o){if(o&&!posed)me.vx=me.vz=me.v=0;posed=o;input={};box?.classList.toggle('posing',!!o);if(!o&&me)look.yaw=me.yaw},world:()=>max(0,regionAt(me.x,me.z))};
  const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',ArrowUp:'gas',KeyW:'gas',Space:'nos',KeyH:'horn',KeyE:'horn'};
  addEventListener('keydown',e=>{if(U.view!='open'||posed)return;if(e.code=='Escape'&&!e.repeat){menuOpen=!menuOpen;menu();return}if(e.code=='KeyC'&&!e.repeat)view=(view+1)%VIEWS.length;const k=KEYS[e.code];if(k){if(k=='horn'){if(!e.repeat)toot()}else input[k]=true;e.preventDefault()}});
  addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)input[k]=false});addEventListener('blur',()=>{input={}});
  return {enter,leave,frame,size,people,speech,sheet,shut,swap,get busy(){return act().on},note,honked,where,sing,spot,redress,inside,photo,get on(){return on},get ready(){return ready},test:{height,wild,regionAt,roads,survey,go:(x,z,y)=>{place1(x,z,y);look.yaw=y;moodSet=false;plan(true);while(work(50));},get me(){return me},get input(){return input},pieces,get cam(){return cam},get ren(){return ren}}};
})();
