/* THE LAND: the whole island as it was built in the workshop (see the isle folder), the same on every phone: hills, roads, water and everything that stands on them.
   Close by it is drawn with all its detail, further away more simply. The things are kept in squares of 64 metres. */
'use strict';
const Land=(()=>{
  const TAU=Math.PI*2,CELL=64,HASH=32,CH=32,{min,max,abs,floor,hypot,sqrt,round}=Math;
  let T=null,job=null,raw=null,base=0,M=null,pic=null,N=0,G=6,E=1920,H=null,SH=null,KD=null,TH=null,nearRoad=null,grainT=null;
  /* walls the workshop left out: porches, posts, the steps of the temple. Like `solid` of a model: a box (middle, half sizes, height) or a round thing */
  const MORE={clock:[[0,11.4,6,1.1,6]],diner:[[0,4.7,1.6,.9,3.2]],hotel:[['c',-3.3,11.9,.3,4],['c',3.3,11.9,.3,4]],grand:[['c',-3,11.5,.3,4],['c',3,11.5,.3,4]],chaletx:[-5.6,-1.9,2.2,5.5].map(x=>['c',x,7.4,.25,3]),minegate:[[0,-3.7,8.3,2.6,6],[0,-7.5,5.6,1.6,6]],stable:[['c',4.6,8.1,.7,1.2]],church:[['c',0,-7.2,2.9,6]],rock3:[['c',2,.3,2.6,3.2],['c',-1.9,-.3,2.4,3]],temple:[1,2,3,4,5].map(k=>[0,0,23-k*3.2,23-k*3.2,1.6+k*3.6])};
  const wallsOf=i=>{const m=TH.model[TH.m[i]];return m.walls||=[...(m.solid||[]),...(MORE[M.models[TH.m[i]]]||[])]};
  const roofs=new Map(),wide=[];
  const roads=[],by={},grid=new Map(),decks=new Map(),plates=[],keyOf=(a,b)=>(a+512)*4096+b+512,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

  /* ================= UNPACKING ================= */
  const u16=(o,n)=>{const a=new Uint16Array(n);for(let i=0;i<n;i++)a[i]=raw[o+i]|raw[o+n+i]<<8;return a},run=(o,n)=>{const a=new Int16Array(n);let v=0;for(let i=0;i<n;i++){const d=raw[o+i]|raw[o+n+i]<<8;v=(v+(d&1?-(d+1)/2:d/2))<<16>>16;a[i]=v}return a},part=k=>M.parts[k],at=k=>base+M.parts[k].at;
  const load=()=>job||=(async()=>{
    try{
      const get=async(u,f)=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r[f]()},[a,b,ok]=await Promise.all([get('isle.bin','arrayBuffer'),get('isle.webp','blob'),Props.load()]);if(!ok)throw 0;
      raw=await Models.unzip(a);const n=raw[0]|raw[1]<<8|raw[2]<<16|raw[3]<<24;base=4+n;M=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n)));
      const im=await new Promise((yes,no)=>{const i=new Image(),u=URL.createObjectURL(b);i.onload=()=>{URL.revokeObjectURL(u);yes(i)};i.onerror=no;i.src=u}),W=ECO>1?1024:2048;pic=document.createElement('canvas');pic.width=pic.height=W;const q=pic.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(im,0,0,W,W);unpack();
    }catch(e){raw=M=null;job=null}
    return !!M})();
  function unpack(){
    roads.length=plates.length=0;grid.clear();decks.clear();roofs.clear();wide.length=0;solidC.clear();
    /* heights: each number tells how far it is from what its neighbours let expect */
    const h=part('height'),o=at('height');N=h.n;G=h.step;E=h.edge;H=new Float32Array(N*N);const Q=new Int32Array(N*N),L=N*N;for(let j=0,i=0;j<N;j++)for(let k=0;k<N;k++,i++){const d=raw[o+i]|raw[o+L+i]<<8,v=d&1?-(d+1)/2:d/2,p=j&&k?Q[i-1]+Q[i-N]-Q[i-N-1]:k?Q[i-1]:j?Q[i-N]:0;Q[i]=v+p;H[i]=Q[i]/h.k-h.lift}
    const s=part('shade'),so=at('shade');SH=new Uint8Array(s.n*s.n);for(let j=0,i=0;j<s.n;j++){let v=0;for(let k=0;k<s.n;k++,i++)SH[i]=v=v+raw[so+i]&255}
    const kd=part('kind');KD=raw.slice(at('kind'),at('kind')+kd.n*kd.n);
    /* roads */
    M.roads.forEach((r,id)=>{const n=r.n,q=at('road_'+r.name),x=Array.from(run(q,n),v=>v/16),z=Array.from(run(q+2*n,n),v=>v/16),y=Array.from(run(q+4*n,n),v=>v/100),s=[0],tx=[],tz=[],bridge=Array(n).fill(0),tunnel=Array(n).fill(0),c=!!r.closed;for(let i=1;i<n;i++)s[i]=s[i-1]+hypot(x[i]-x[i-1],z[i]-z[i-1]);
      for(let i=0;i<n;i++){const a=c?(i+n-1)%n:max(0,i-1),b=c?(i+1)%n:min(n-1,i+1),l=hypot(x[b]-x[a],z[b]-z[a])||1;tx[i]=(x[b]-x[a])/l;tz[i]=(z[b]-z[a])/l}let f=0,k=0;for(let i=0;i<n;i++){if(k<r.flags.length&&r.flags[k][0]==i)f=r.flags[k++][1];bridge[i]=f&1;tunnel[i]=f>>1}
      const R={id,name:r.name,kind:r.kind,w:r.w,closed:c,street:r.kind=='street',x,z,y,s,tx,tz,bridge,tunnel,L:s[n-1]+(c?hypot(x[0]-x[n-1],z[0]-z[n-1]):0)};roads.push(R);by[r.name]=R;
      for(let i=0;i<(c?n:n-1);i++){const j=(i+1)%n,e=34;for(let a=floor((min(x[i],x[j])-e)/HASH);a<=floor((max(x[i],x[j])+e)/HASH);a++)for(let b=floor((min(z[i],z[j])-e)/HASH);b<=floor((max(z[i],z[j])+e)/HASH);b++){const k=keyOf(a,b),l=grid.get(k);l?l.push(id,i):grid.set(k,[id,i])}}});
    nearRoad=new Uint8Array(N*N);for(const r of roads)if(!r.street)for(let i=0;i<r.x.length;i++){if(r.tunnel[i]||r.bridge[i])continue;const e=r.w/2+11;for(let a=Math.ceil((r.z[i]-e+E)/G);a<=(r.z[i]+e+E)/G;a++)for(let b=Math.ceil((r.x[i]-e+E)/G);b<=(r.x[i]+e+E)/G;b++)if(a>=0&&b>=0&&a<N&&b<N)nearRoad[a*N+b]=1}
    for(const [p,y] of M.plates){const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);plates.push({p,y:y+(y>4?.14:0),x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),box:p.length==4})}
    /* the things */
    const t=part('things');let q=at('things');const n=t.n,cnt=u16(q,3600);q+=7200;const m=raw.slice(q,q+n);q+=n;const X=u16(q,n);q+=2*n;const Z=u16(q,n);q+=2*n;const Y=u16(q,n);q+=2*n;const W=u16(q,n);q+=2*n;const K=raw.slice(q,q+n);q+=n;const A=raw.slice(q,q+n);q+=n;const B=raw.slice(q,q+n);
    TH={n,m,x:Float32Array.from(X,v=>v/17-E),z:Float32Array.from(Z,v=>v/17-E),y:Float32Array.from(Y,v=>v/100-40),yaw:Float32Array.from(W,v=>v/65536*TAU),k:Float32Array.from(K,v=>v/100),a:A,b:B,gone:new Uint8Array(n),at:new Int32Array(3601),model:M.models.map(k=>Props.head.models[k])};for(let i=0;i<3600;i++)TH.at[i+1]=TH.at[i]+cnt[i];
    /* what one can drive on: ramps, boxes, wooden bridges */
    for(let i=0;i<n;i++){const D=TH.model[m[i]].deck;if(D?.length)for(const d of D)deck(i,d)}
    /* what one can fall on: the roofs of the buildings. And what is so long that it is felt far from its middle */
    for(let i=0;i<n;i++){const D=TH.model[m[i]];if(D.soft||D.leaf||D.deck||/^(rock|spire|arch|balanced|plane|wheel|minehead|span|head|snowrock)/.test(M.models[m[i]]))continue;for(const s of wallsOf(i)){if(s[0]=='c'?s[3]<3:min(s[2],s[3])<2||s[4]<1.5)continue;const o=wall(i,s);if(o.R>34)wide.push(o);o.s=s;
      for(let e=floor((o.x-o.R)/HASH);e<=floor((o.x+o.R)/HASH);e++)for(let f=floor((o.z-o.R)/HASH);f<=floor((o.z+o.R)/HASH);f++){const k=keyOf(e,f),l=roofs.get(k);l?l.push(o):roofs.set(k,[o])}}}
  }
  /* how high the roof of a building is over a spot of its floor, measured from the model itself the first time somebody lands there */
  const tops=new Map();
  function topsOf(o){
    let t=tops.get(o.s);if(t)return t;const name=M.models[TH.m[o.i]],s=o.s,nu=max(2,Math.ceil(s[2]*2/1.2)),nv=max(2,Math.ceil(s[3]*2/1.2)),h=new Float32Array((nu+1)*(nv+1));t={nu,nv,h};tops.set(s,t);h.fill(s[4]);if(name=='temple'||s[4]>14.5)return t;h.fill(0);
    const u=TH.model[TH.m[o.i]].u,S=Props.shape(name,0),P=S.pos.array,I=S.idx.array,du=s[2]*1.94/nu,dv=s[3]*1.94/nv,X=s[0]-s[2]*.97,Z=s[1]-s[3]*.97;
    for(let q=0;q<I.length;q+=3){const a=I[q]*4,b=I[q+1]*4,c=I[q+2]*4,ax=P[a]/u,az=P[a+2]/u,bx=P[b]/u,bz=P[b+2]/u,cx=P[c]/u,cz=P[c+2]/u,d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(abs(d)<1e-5)continue;
      for(let j=max(0,Math.ceil((min(az,bz,cz)-Z)/dv));j<=min(nv,floor((max(az,bz,cz)-Z)/dv));j++)for(let i=max(0,Math.ceil((min(ax,bx,cx)-X)/du));i<=min(nu,floor((max(ax,bx,cx)-X)/du));i++){const x=X+i*du,z=Z+j*dv,e=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,f=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;if(e<-1e-4||f<-1e-4||e+f>1.0001)continue;const y=(e*P[a+1]+f*P[b+1]+(1-e-f)*P[c+1])/u,k=j*(nu+1)+i;if(y>h[k])h[k]=y}}
    /* a chimney or a spire is no roof, and a gap is filled */
    for(let k=0;k<h.length;k++)h[k]=h[k]<s[4]*.4?s[4]*.7:min(h[k],s[4]+2.7);return t;
  }
  function roofY(o,x,z){
    if(o.c)return o.y1;const k=TH.k[o.i],t=topsOf(o),dx=x-o.x,dz=z-o.z,u=clamp((dx*o.cs-dz*o.sn)/o.a*.515+.5,0,.9999)*t.nu,v=clamp((dx*o.sn+dz*o.cs)/o.b*.515+.5,0,.9999)*t.nv,i=floor(u),j=floor(v),a=u-i,b=v-j,q=j*(t.nu+1)+i,h=t.h;
    return o.y0+k*((h[q]*(1-a)+h[q+1]*a)*(1-b)+(h[q+t.nu+1]*(1-a)+h[q+t.nu+2]*a)*b);
  }
  function deck(i,d){
    const x=TH.x[i],z=TH.z[i],k=TH.k[i],sn=Math.sin(TH.yaw[i]),cs=Math.cos(TH.yaw[i]),up=typeof d[0]=='string',o=up?{ramp:d[0],w:d[1]*k,p:d[2].map(q=>[q[0]*k,q[1]*k]),y:TH.y[i]}:{w:d[2]*k,l:d[3]*k,y:TH.y[i]+d[4]*k};o.i=i;o.sn=sn;o.cs=cs;const cx=up?0:d[0]*k,cz=up?0:d[1]*k;o.x=x+cx*cs+cz*sn;o.z=z-cx*sn+cz*cs;
    const a=up?o.p[0][0]:-o.l,b=up?o.p[o.p.length-1][0]:o.l,c=[[-o.w,a],[o.w,a],[o.w,b],[-o.w,b]].map(([u,v])=>[o.x+u*cs+v*sn,o.z-u*sn+v*cs]),X=c.map(q=>q[0]),Z=c.map(q=>q[1]);o.a=a;o.b=b;
    for(let e=floor(min(...X)/HASH);e<=floor(max(...X)/HASH);e++)for(let f=floor(min(...Z)/HASH);f<=floor(max(...Z)/HASH);f++){const k=keyOf(e,f),l=decks.get(k);l?l.push(o):decks.set(k,[o])}return o;
  }
  const deckY=(o,x,z)=>{const dx=x-o.x,dz=z-o.z,u=dx*o.cs-dz*o.sn,v=dx*o.sn+dz*o.cs;if(abs(u)>o.w||v<o.a||v>o.b)return null;if(!o.ramp)return o.y;const p=o.p;let i=0;while(i<p.length-2&&v>p[i+1][0])i++;return o.y+p[i][1]+(p[i+1][1]-p[i][1])*(v-p[i][0])/(p[i+1][0]-p[i][0])};

  /* ================= HOW HIGH IS IT HERE? ================= */
  /* the bare ground, exactly as it is drawn from close by */
  function ground(x,z){const u=clamp((x+E)/G,0,N-1.001),v=clamp((z+E)/G,0,N-1.001),i=floor(u),j=floor(v),s=u-i,t=v-j,k=j*N+i,a=H[k],b=H[k+1],c=H[k+N],d=H[k+N+1];return s+t<1?a+(b-a)*s+(c-a)*t:d+(c-d)*(1-s)+(b-d)*(1-t)}
  const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!=p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
  function plate(x,z){if(abs(x)<371.6&&abs(z)<371.6)return M.city.y+.14;for(const p of plates)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1&&(p.box||inside(p.p,x,z)))return p.y;return null}
  const found=[];
  /* the roads close to a spot, nearest first: r road, i point, t between it and the next, d distance from the middle, y height, b bridge */
  function roadsNear(x,z){
    found.length=0;const l=grid.get(keyOf(floor(x/HASH),floor(z/HASH)));if(!l)return found;
    for(let q=0;q<l.length;q+=2){const r=roads[l[q]],i=l[q+1],j=(i+1)%r.x.length,ax=r.x[i],az=r.z[i],bx=r.x[j]-ax,bz=r.z[j]-az,t=clamp(((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz||1),0,1),dx=x-ax-bx*t,dz=z-az-bz*t,d=dx*dx+dz*dz;let f=null;for(const o of found)if(o.r===r){f=o;break}if(!f)found.push({r,i,t,d,y:0});else if(d<f.d){f.i=i;f.t=t;f.d=d}}
    for(const f of found){const j=(f.i+1)%f.r.x.length;f.d=sqrt(f.d);f.y=f.r.y[f.i]+(f.r.y[j]-f.r.y[f.i])*f.t;f.b=f.r.bridge[f.i]||f.r.bridge[j];f.u=f.r.tunnel[f.i]||f.r.tunnel[j]}
    if(found.length>1)found.sort((a,b)=>a.d-a.r.w/2-b.d+b.r.w/2);return found;
  }
  /* what is under a wheel. y: how high the car is, because a bridge may pass above it */
  function under(x,z,y=1e9){
    const l=roadsNear(x,z),f=l[0]||null;let cave=null;for(const q of l)if(q.u&&q.d<q.r.w/2+1.6&&y<q.y+8.5)cave=q;
    const res={y:-99,road:false,f,ramp:false,dirt:false};
    if(cave){res.y=cave.y;res.road=true;res.f=cave;res.cave=true;return res}
    const p=plate(x,z),g=p??ground(x,z);res.y=g;res.road=p!=null;let near=null;
    for(const q of l){const w=q.r.w/2,e=q.d-w;if(q.y>y+1.8)continue;if(e<(q.b?1:0)){if(!near||q.y>near.y)near=q}else if(p==null&&!q.b&&e<1.7&&res.y<q.y){const k=q.y+(g-q.y)*e/1.7;if(k>res.y){res.y=k;res.f=q}}}
    if(near&&(near.y>res.y-1||near.b)){res.y=near.y;res.f=near;res.dirt=near.r.kind=='dirt';res.road=!res.dirt;res.over=near.b?near.d-near.r.w/2:null}
    const D=decks.get(keyOf(floor(x/HASH),floor(z/HASH)));if(D)for(const o of D){if(TH.gone[o.i])continue;const h=deckY(o,x,z);if(h!=null&&h>res.y&&h<=y+1.35){res.y=h;res.road=true;res.ramp=!!o.ramp;res.deck=o}}
    /* a roof under you: whoever is over the middle of a house can only have come from above */
    if(y<1e8){const L=roofs.get(keyOf(floor(x/HASH),floor(z/HASH)));if(L)for(const o of L){if(y<o.y0+1.5||y+1.35<res.y)continue;const dx=x-o.x,dz=z-o.z,d=o.c?o.a-hypot(dx,dz):min(o.a-abs(dx*o.cs-dz*o.sn),o.b-abs(dx*o.sn+dz*o.cs));if(d<=0||o.y1>y+7)continue;const h=roofY(o,x,z);if(h>res.y&&(h<=y+1.35||d>.3&&y>o.y0+2.2&&h<=y+4)){res.y=h;res.road=true;res.ramp=false;res.over=null;res.deck=o}}}
    return res;
  }
  /* grass 0, sand 1, rock 2, snow 3, ice 4 */
  const feel=(x,z)=>{const n=M.parts.kind.n,i=round((x+E)/G/2),j=round((z+E)/G/2);return KD[clamp(j,0,n-1)*n+clamp(i,0,n-1)]};
  const wet=(x,z)=>{for(const q of M.river)if(abs(q[0]-x)<16&&abs(q[1]-z)<16&&hypot(q[0]-x,q[1]-z)<15)return q[2];const l=M.lake;return hypot((x-l[0])/l[2],(z-l[1])/l[3])<1.06?l[4]:0};
  /* how much of each world there is at a place */
  const mixO=new Float64Array(8);
  function mix8(x,z,o=mixO){let lo=1e9;for(let w=0;w<8;w++){const h=M.hubs[w];o[w]=hypot(x-h[0],z-h[1])-h[2];lo=min(lo,o[w])}let s=0;for(let w=0;w<8;w++)s+=o[w]=max(0,1-(o[w]-lo)/M.lag)**1.5;for(let w=0;w<8;w++)o[w]/=s;return o}
  const region=(x,z)=>{let b=0,d=1e9;for(let w=0;w<8;w++){const h=M.hubs[w],q=hypot(x-h[0],z-h[1])-h[2];if(q<d){d=q;b=w}}return b};

  /* ================= THE LOOK OF THE GROUND AND THE ROADS ================= */
  let U=null,landM=null,roadM=null,seaM=null,chunks=[],tiles=[],scene=null,group=null,idx=[],sea=null;
  const GROUND=`uniform sampler2D picT,grain,shadeT;uniform vec4 picR;
    vec3 pic(vec2 p){return texture2D(picT,(p-picR.xy)*picR.z).rgb;}
    float hill(vec2 p){return texture2D(shadeT,(p-picR.xy)*picR.z).r;}`;
  const LVERT='attribute vec3 nrm;varying vec3 w,n;void main(){w=position;n=nrm;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  const LFRAG=()=>`precision highp float;varying vec3 w,n;${Air.SKY}${Air.FOG}${Air.LIGHT}${GROUND}
    void main(){vec3 N=normalize(n);float d=length(eye-w),near=1.-smoothstep(15.,110.,d),mid_=1.-smoothstep(80.,420.,d);vec4 A=texture2D(grain,w.xz*.011),B=texture2D(grain,w.zx*.047+.37);
      vec2 p=w.xz+(B.rg-.5)*3.2*mid_;vec3 b=pic(p);float white=smoothstep(.74,.86,min(b.r,b.b)),v=(A.r-.5)*.20+(B.g-.5)*.24*mid_,steep=smoothstep(.86,.70,N.y);
#if DETAIL>0
      if(near>.01){vec4 F=texture2D(grain,w.xz*.17);v+=((F.b-.5)*.40+(F.g-.5)*.30)*near;float green=smoothstep(.02,.16,b.g-max(b.r,b.b)*.93);b=mix(b,b*mix(vec3(.74,.80,.62),vec3(1.22,1.16,.86),F.r),green*near*.75);}
#endif
      if(steep>.01){float s=texture2D(grain,vec2(.31,w.y*.019+A.r*.05)).r,t=texture2D(grain,vec2((w.x+w.z)*.021,w.y*.05)).g;v+=((s-.5)*.75+(t-.5)*.5)*steep*(1.-.3*white);}
      b*=1.+v*(1.-.62*white*(1.-steep));float hl=hill(w.xz);vec4 bk=bakeAt(w.xz);vec3 L=mix(gnd,amb,.5+.5*N.y)+sun*max(0.,dot(N,sunD))*hl*sunny(w,N,bk.a);
      vec3 o=b*L+b*bk.rgb*1.15;o+=beam(w,b);if(w.y<1.2){float q=smoothstep(1.2,-.4,w.y);o*=1.-.18*q;}gl_FragColor=vec4(fogged(o,w),1.);}`;
  const RVERT='attribute vec4 uvk;attribute vec4 nk;varying vec3 w,n;varying vec4 u;void main(){vec3 p=position;w=p;float d=distance(p,cameraPosition);p.y+=clamp((d-90.)*.0042,0.,1.5);n=nk.xyz;u=uvk;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}';
  const RFRAG=()=>`precision highp float;varying vec3 w,n;varying vec4 u;${Air.SKY}${Air.FOG}${Air.LIGHT}${GROUND}
    float line(float x,float r){float e=fwidth(x);return (1.-smoothstep(r-e*.5,r+e,abs(x)))*min(1.,r*2.5/max(e,.001));}
    float grid_(vec2 p,float r){vec2 e=fwidth(p),f=abs(fract(p-.5)-.5);vec2 q=(1.-smoothstep(vec2(r)-e*.3,vec2(r)+e,f))*min(vec2(1.),r*2.2/max(e,vec2(.0001)));return max(q.x,q.y);}
    void main(){vec3 N=normalize(n);float k=floor(u.z+.5),hw=u.w;bool over=k>18.5;if(over)k=k<19.5?0.:k<20.5?1.:3.;float y=abs(u.x),d=length(eye-w),near=1.-smoothstep(15.,110.,d),m=0.,wet_=0.;vec4 A=texture2D(grain,w.xz*.013),B=texture2D(grain,w.xz*.071),C=texture2D(grain,vec2(u.x*.021,u.y*.0031)+.2);vec3 g=pic(w.xz+(B.rg-.5)*2.),b;bool cave=k==16.||k==18.;
      if(k<=3.||k==5.||k==6.||k==11.||k==12.||k==18.){                      /* tarmac */
        b=mix(vec3(.285,.292,.312),vec3(.40,.385,.36),k==3.?.75:k==5.?.55:.0);b=mix(b,g*.62,.16);float t=(A.r-.5)*.26+(C.r-.5)*.20+(C.g-.5)*.10;
#if DETAIL>0
        if(near>.01){vec4 F=texture2D(grain,w.xz*.23);t+=((F.b-.5)*.34+(B.b-.5)*.10)*near;}
#endif
        b*=1.+t;wet_=k==3.||k==5.?0.:1.;float ed=hw-y,wear=.62+.5*B.g;vec3 paint=vec3(.93,.92,.88),yel=vec3(.93,.72,.20);
        if(k==0.||k==18.){b*=1.-.10*(1.-smoothstep(.15,.7,abs(abs(mod(y,3.65)-1.82)-.8)));m=max(line(ed-.55,.085),line(y-3.65,.07)*step(fract(u.y/12.),.42));b=mix(b,yel,max(line(y-.17,.07),0.)*wear);}
        else if(k==1.){b*=1.-.10*(1.-smoothstep(.15,.7,abs(abs(y-2.7)-.8)));m=line(ed-.4,.07);float c=line(u.x,.07)*step(fract(u.y/10.),.5);b=mix(b,yel,c*wear);}
        else if(k==2.){m=line(u.x,.08)*step(fract(u.y/8.),.5);b*=1.-.08*(1.-smoothstep(.15,.7,abs(abs(y-3.3)-.8)));}
        else if(k==5.){m=max(line(ed-.9,.22),line(u.x,.24)*step(fract(u.y/60.),.55));m=max(m,step(y,9.8)*step(1.1,y)*step(.42,fract(y/1.9))*step(7.,u.y)*step(u.y,30.));}
        else if(k==11.){m=step(fract(u.x/1.1),.52)*step(.12,u.y)*step(u.y,2.68);}
        else if(k==12.)m=1.;
        b=mix(b,paint,m*wear);
        if(!over&&(k==0.||k==1.||k==3.||k==5.)){float q=smoothstep(.34,-.10,ed+(B.g-.5)*(k==3.?.55:.36)+(A.g-.5)*.30-(k==3.?.22:0.));b=mix(b,g*(1.+(B.b-.5)*.3*near),q);wet_*=1.-q;}
        else if(k==6.){float q=smoothstep(.1,.9,u.x+(B.g-.5)*.7);b=mix(b,g*(1.+(B.b-.5)*.3*near),q);wet_*=1.-q;}
      }
      else if(k==4.){float r=(1.-smoothstep(.1,.75,abs(y-1.15)))*(.7+.6*C.r);b=g*(1.+(A.r-.5)*.2+(B.b-.5)*.34*near);b*=1.-.17*r;b=mix(b,g*vec3(.95,1.04,.85),(1.-smoothstep(.0,.6,y+.8*(B.r-.5)))*.35);}
      else if(k==7.){float q=grid_(w.xz/1.25,.012);vec2 c=floor(w.xz/1.25);b=vec3(.60,.585,.56)*(1.+(h2(c)-.5)*.10*near+(A.r-.5)*.22);b*=1.-.32*q*near;}
      else if(k==8.){b=vec3(.72,.71,.69)*(1.+(B.b-.5)*.2);b*=1.-.3*line(fract(u.y)-.5,.012)*near;}
      else if(k==9.){b=vec3(.47,.465,.455)*(1.+(A.r-.5)*.5+(B.g-.5)*.25*near);b*=1.-.25*grid_(w.xz/4.,.004)*near;}
      else if(k==10.){b=g*(1.+(B.g-.5)*.3+(texture2D(grain,w.xz*.17).b-.5)*.45*near);}
      else if(k==13.){vec2 c=floor(w.xz/7.);b=mix(vec3(.60,.585,.55),g,.35)*(1.+(h2(c)-.5)*.09+(A.r-.5)*.30+(B.g-.5)*.12);b*=1.-.30*grid_(w.xz/7.,.004);}
      else if(k==14.){float gr=smoothstep(.02,.12,g.g-g.r*.98);vec2 c=floor(w.xz/.9);b=g*(1.+(h2(c)-.5)*.13*near+(A.r-.5)*.16);b*=1.-.30*grid_(w.xz/.9,.016)*near*(1.-gr);b*=1.+(B.b-.5)*.35*gr*near;}
      else if(k==17.){float c=floor(w.z/.26);b=vec3(.60,.46,.33)*(.86+.28*h2(vec2(c,floor(w.x/3.7+h2(vec2(c,2.))))))*(1.+(A.r-.5)*.2);b*=1.-.42*line(fract(w.z/.26)-.5,.05)*near;}
      else if(k==16.){float a=u.x,h=min(a,27.4-a);b=vec3(.62,.60,.56)*(1.+(A.g-.5)*.2);b=mix(b,vec3(.80,.78,.72)*(1.-.2*grid_(vec2(a,u.y)/.6,.03)*near),step(h,3.3));b=mix(b,vec3(.86,.42,.16),step(3.3,h)*step(h,3.62));b*=1.-.35*line(fract(u.y/9.)-.5,.006);
        float lamp=line(abs(a-13.7)-3.1,.22)*step(fract(u.y/9.),.5),q=abs(fract(u.y/9.)-.25);q=min(q,1.-q)*9.;float s=exp(-q*q/22.);vec3 L=vec3(1.,.84,.60)*(.24+.62*s*smoothstep(0.,9.,h+3.));vec3 o=b*L+beam(w,b);o=mix(o,vec3(1.,.94,.80)*1.15,lamp);gl_FragColor=vec4(o,1.);return;}
      else b=vec3(.5);
      vec3 o;
      if(cave){float q=abs(fract(u.y/9.)-.25);q=min(q,1.-q)*9.;o=b*vec3(1.,.84,.60)*(.40+.72*exp(-q*q/20.))+beam(w,b);gl_FragColor=vec4(o,1.);return;}
      float hl=hill(w.xz);vec4 bk=bakeAt(w.xz);vec3 L=mix(gnd,amb,.5+.5*N.y)+sun*max(0.,dot(N,sunD))*hl*sunny(w,N,bk.a);o=b*L+b*bk.rgb*1.25;
      /* tarmac shines a little, most of all at night */
      vec3 V=(eye-w)/d;float f=pow(1.-max(0.,V.y),5.);o=mix(o,skyAt(vec3(-V.x,V.y+.03,-V.z)),f*(.10+.30*night)*wet_*N.y);o+=bk.rgb*f*.35*wet_;
      o+=beam(w,b);gl_FragColor=vec4(fogged(o,w),1.);}`;
  const WVERT='attribute vec2 fl;varying vec3 w;varying vec2 f;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;f=fl;gl_Position=projectionMatrix*viewMatrix*p;}';
  const WFRAG=`precision highp float;varying vec3 w;varying vec2 f;${Air.SKY}${Air.FOG}uniform sampler2D deepT,grain;uniform vec4 picR;uniform vec3 amb;
    void main(){vec3 V=eye-w;float l=length(V);V/=l;float k=1./(1.+l*.012),k2=1./(1.+l*.05);vec2 q=(w.xz-picR.xy)*picR.z;float dp=f.x>.5?1.6:texture2D(deepT,q).r*16.+4.*(1.-step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.))*4.;
      vec2 fl=f.x>.5?vec2(time*.05*f.y):vec2(0.);vec4 A=texture2D(grain,w.xz*vec2(.010,.017)+time*vec2(.004,.003)-fl),B=texture2D(grain,w.zx*vec2(.052,.034)-time*vec2(.010,.006)+fl*.7),C=texture2D(grain,w.xz*.13+time*vec2(.022,-.017)),D=texture2D(grain,w.zx*.41-time*vec2(.05,.04));
      vec2 a=(A.rg-.5)*.20*(.3+.7*k)+(B.gr-.5)*.42*(.12+.88*k)+(C.rg-.5)*.75*k+(D.rg-.5)*.9*k2;vec3 N=normalize(vec3(a.x*.36,1.,a.y*.36)),R=reflect(-V,N);R.y=abs(R.y)+.01;float fr=.04+.70*pow(1.-max(0.,dot(V,N)),4.),s=1.-exp(-dp*.42);
      vec3 sh=mix(vec3(.22,.74,.70),vec3(.10,.30,.36),night),de=mix(vec3(.03,.30,.44),vec3(.02,.05,.12),night),c=mix(sh,de,s)*(.35+.75*amb);c*=1.+(B.g-.5)*.22*k+(A.r-.5)*.10;c=mix(c,skyAt(R),fr);float gl=max(0.,dot(R,sunD));c+=sunC*(pow(gl,220.)*1.1+pow(gl,38.)*.10)*(1.-night*.4);
      float foam=smoothstep(.75,.15,dp+(A.r-.5)*1.1+sin(time*.8+dp*4.+A.g*6.)*.18)*step(f.x,.5);foam=max(foam,f.x*f.y*smoothstep(.62,.80,B.g*.6+C.r*.45));c=mix(c,vec3(.95,.98,1.)*(.35+.65*amb),foam*.8);
      gl_FragColor=vec4(fogged(c,w),clamp(.42+dp*.32+fr+foam,0.,.97));}`;

  /* ---- the ground in squares ---- */
  function indexOf(l,skip){
    const st=1<<l,n=CH/st,k=n+1,I=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){if(skip?.has(j*n+i))continue;const a=j*k+i;I.push(a,a+k,a+1,a+1,a+k,a+k+1)}
    /* a hem hangs down all round, so that no gaps show between fine and coarse */
    const R=[];for(let i=0;i<n;i++)R.push(i);for(let j=0;j<n;j++)R.push(j*k+n);for(let i=n;i>0;i--)R.push(n*k+i);for(let j=n;j>0;j--)R.push(j*k);const o=k*k,L=R.length;for(let i=0;i<L;i++){const a=R[i],b=R[(i+1)%L],c=o+i,d=o+(i+1)%L;I.push(a,b,c,b,d,c)}return {I:new Uint16Array(I),R};
  }
  function corners(c,l){
    const st=1<<l,n=CH/st,k=n+1,ix=idx[l]||=(q=>({a:new T.BufferAttribute(q.I,1),R:q.R}))(indexOf(l)),V=k*k+ix.R.length,P=new Float32Array(V*3),Q=new Int8Array(V*3);let lo=1e9,hi=-1e9;
    for(let j=0,o=0;j<k;j++)for(let i=0;i<k;i++,o+=3){const a=c.i*CH+i*st,b=c.j*CH+j*st,q=b*N+a;let y=H[q];if(l&&nearRoad[q]){const r=st>>1;for(let e=-r;e<=r;e++)for(let f=-r;f<=r;f++){const g=clamp(b+e,0,N-1)*N+clamp(a+f,0,N-1);if(H[g]<y)y=H[g]}y-=.25*l}
      P[o]=a*G-E;P[o+1]=y;P[o+2]=b*G-E;lo=min(lo,y);hi=max(hi,y);const x=H[b*N+max(0,a-1)]-H[b*N+min(N-1,a+1)],z=H[max(0,b-1)*N+a]-H[min(N-1,b+1)*N+a],m=126/hypot(x,2*G,z);Q[o]=x*m;Q[o+1]=2*G*m;Q[o+2]=z*m}
    ix.R.forEach((a,i)=>{const o=(k*k+i)*3;P[o]=P[a*3];P[o+1]=P[a*3+1]-2-l*3;P[o+2]=P[a*3+2];Q[o]=Q[a*3];Q[o+1]=Q[a*3+1];Q[o+2]=Q[a*3+2]});return {P,Q,ix,lo,hi};
  }
  function shape(c,l){
    if(c.geo[l])return c.geo[l];const {P,Q,ix,lo,hi}=corners(c,l),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('nrm',new T.BufferAttribute(Q,3,true));if(!l&&c.skip)g.setIndex(new T.BufferAttribute(indexOf(0,c.skip).I,1));else g.setIndex(ix.a);const r=CH*G*.71;g.boundingSphere=new T.Sphere(new T.Vector3(c.x,(lo+hi)/2,c.z),hypot(r,(hi-lo)/2+4));return c.geo[l]=g;
  }
  const far=()=>[3600,3000,2200,1500][ECO],FAR=[[250,480,1000],[210,420,900],[130,300,700],[90,220,520]];
  /* far squares do not come one by one: all of the same fineness lie in one piece, so the chip gets a hundred of them in one go. Which of them are shown is a list that only changes when you come closer or drive away */
  let fields=[];
  function field(l){
    const n=CH>>l,k=n+1,own=k*k+4*n,mesh=new T.Mesh(new T.BufferGeometry(),landM),g=mesh.geometry,per=(n*n+4*n*2)*3,ix=idx[l]||=(q=>({a:new T.BufferAttribute(q.I,1),R:q.R}))(indexOf(l));
    const P=new T.BufferAttribute(new Float32Array(chunks.length*own*3),3),Q=new T.BufferAttribute(new Int8Array(chunks.length*own*3),3,true),I=new T.BufferAttribute(new Uint16Array(chunks.length*(n*n*6+4*n*6)),1);for(const a of[P,Q,I])a.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',P);g.setAttribute('nrm',Q);g.setIndex(I);g.setDrawRange(0,0);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;group.add(mesh);
    const o={l,has:new Set(),there:new Set(),list(){let m=0;const a=I.array,p=ix.a.array;for(const c of o.has){const b=c.nr*own;for(let i=0;i<p.length;i++)a[m++]=p[i]+b}I.clearUpdateRanges();if(m){I.addUpdateRange(0,m);I.needsUpdate=true}g.setDrawRange(0,m);mesh.visible=m>0},
      /* the corners of a square are worked out the first time it is needed */
      need(c){if(o.there.has(c.nr))return false;o.there.add(c.nr);const s=corners(c,l),at=c.nr*own*3;P.array.set(s.P,at);Q.array.set(s.Q,at);P.addUpdateRange(at,own*3);Q.addUpdateRange(at,own*3);P.needsUpdate=Q.needsUpdate=true;return true},mesh};return o;
  }
  function terrain(x,z,all){
    let made=0,new2=false,new3=false;const D=FAR[ECO],seen=far()+300;for(const c of chunks){const d=max(0,hypot(c.x-x,c.z-z)-CH*G*.6);let l=d<D[0]?0:d<D[1]?1:d<D[2]?2:d<seen?3:4;if(c.skip&&d<700)l=0;if(ECO>2&&!c.skip&&l<3)l++;if(l==c.l)continue;if(c.l>=0&&abs(l-c.l)==1&&l+c.l<7&&d>D[min(l,c.l)]-14&&d<D[min(l,c.l)]+14)continue;
      if(l<2){if(!c.geo[l]){if(!all&&made>2)continue;made++}if(!c.mesh){c.mesh=new T.Mesh(undefined,landM);c.mesh.matrixAutoUpdate=false;group.add(c.mesh)}c.mesh.geometry=shape(c,l)}else if(l<4){const f=fields[l];if(!f.there.has(c.nr)){if(!all&&made>2)continue;made++;f.need(c)}f.has.add(c)}
      if(c.mesh)c.mesh.visible=l<2;if(c.l==2||c.l==3)fields[c.l].has.delete(c);new2||=l==2||c.l==2;new3||=l==3||c.l==3;c.l=l}
    if(new2)fields[2].list();if(new3)fields[3].list();
  }
  function roadMesh(){
    /* packed in squares of 240 metres, drawn in squares of 720 */
    const big=new Map();for(const t of M.tiles){const k=floor(t[0]/3)*99+floor(t[1]/3),b=big.get(k)||{n:0,m:0,l:[]};b.l.push(t);b.n+=t[2];b.m+=t[3];big.set(k,b)}
    for(const b of big.values()){const P=new Float32Array(b.n*3),X=new Float32Array(b.n*4),Q=new Int8Array(b.n*4),I=new Uint16Array(b.m);let e=0,f=0;
      for(const [i,j,n,m] of b.l){let o=at(`tile_${i}_${j}`);const A=[0,1,2,3,4].map(k=>run(o+k*2*n,n));o+=10*n;const kind=raw.subarray(o,o+n),hw=raw.subarray(o+n,o+2*n),q=o+2*n,ix=run(o+5*n,m),x0=i*M.tile-E,z0=j*M.tile-E,S=k=>raw[q+k]<<24>>24,W=v=>(v&65535)>50000?v:v&65535;
        for(let k=0,a=e*3,c=e*4;k<n;k++,a+=3,c+=4){P[a]=W(A[0][k])/128+x0;P[a+1]=A[1][k]/100;P[a+2]=W(A[2][k])/128+z0;X[c]=A[3][k]/64;X[c+1]=A[4][k]/32;X[c+2]=kind[k];X[c+3]=hw[k]/8;Q[c]=S(k);Q[c+1]=S(n+k);Q[c+2]=S(2*n+k)}
        for(let k=0;k<m;k++)I[f+k]=(ix[k]&65535)+e;e+=n;f+=m}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uvk',new T.BufferAttribute(X,4));g.setAttribute('nk',new T.BufferAttribute(Q,4,true));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();g.boundingSphere.radius+=2;const mesh=new T.Mesh(g,roadM);mesh.matrixAutoUpdate=false;mesh.renderOrder=-1;group.add(mesh);tiles.push(mesh)}
  }
  function waters(){
    /* the sea, the river that falls over the cliff, and the lake */
    const g=new T.CircleGeometry(1,48);g.rotateX(-Math.PI/2);g.setAttribute('fl',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));sea=new T.Mesh(g,seaM);sea.renderOrder=5;sea.frustumCulled=false;group.add(sea);
    const R=M.river,n=R.length,P=[],F=[],I=[];for(let i=0;i<n;i++){const a=R[max(0,i-1)],b=R[min(n-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*17,nz=(b[0]-a[0])/l*17,fast=clamp((a[2]-b[2])/l*9,.15,1);P.push(R[i][0]-nx,max(.02,R[i][2]),R[i][1]-nz,R[i][0]+nx,max(.02,R[i][2]),R[i][1]+nz);F.push(1,fast,1,fast);if(i<n-1)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
    const o=P.length/3,[x,z,a,b,y]=M.lake;P.push(x,y,z);F.push(1,.1);for(let i=0;i<=36;i++){P.push(x+Math.cos(i/36*TAU)*a*1.14,y,z+Math.sin(i/36*TAU)*b*1.14);F.push(1,.1);if(i)I.push(o,o+i+1,o+i)}
    const w=new T.BufferGeometry();w.setAttribute('position',new T.Float32BufferAttribute(P,3));w.setAttribute('fl',new T.Float32BufferAttribute(F,2));w.setIndex(I);const m=new T.Mesh(w,seaM);m.renderOrder=6;group.add(m);
  }

  /* ================= EVERYTHING THAT STANDS ON IT ================= */
  let piles=[],lim=null,shadeP=new Map(),sun_=null,spins=[],fly=[],stamp=0,last=[1e9,0,0,0,0],shadowAt=[1e9,0,0,0,0];
  const NEAR1=[1.15,1,.62,.4],NEAR2=[1.15,1,.7,.5],REACH=[1.1,.92,.72,.55];
  function limits(){lim=TH.model.map(m=>m.r>300?{a:m.r+90,b:m.r+500,c:m.far*REACH[ECO]*.8,r:m.r}:({a:clamp(m.r*(m.leaf?4.4:6.5),15,m.leaf?58:76)*NEAR1[ECO],b:clamp(m.r*(m.leaf?11:17),36,m.leaf?160:230)*NEAR2[ECO],c:m.far*REACH[ECO]*.8,r:m.r}))}
  const col=i=>M.colours[i];
  /* sorts what can be seen into piles, one for each model and distance */
  const VER=[];let seenN=0;
  function look(cam,fx,fz,force){
    const x=cam.x,z=cam.z;if(!force&&hypot(x-last[0],z-last[1])<3.5&&fx*last[2]+fz*last[3]>.9965&&last[4]==stamp)return;last=[x,z,fx,fz,stamp];const e=cam.e,y=cam.y,rx=e[0],ry=e[1],rz=e[2],bx=e[8],by=e[9],bz=e[10],wide=sqrt(1+cam.half*cam.half);
    for(const p of piles)if(p){p.was=p.n;p.sum0=p.sum;p.n=0;p.sum=7}seenN=0;const t=TH,far=[2600,2100,1500,1050][ECO],ca=floor((x-far+E)/CELL),cb=floor((x+far+E)/CELL),da=floor((z-far+E)/CELL),db=floor((z+far+E)/CELL),side=cam.half;
    for(let j=max(0,da);j<=min(59,db);j++)for(let i=max(0,ca);i<=min(59,cb);i++){const c=j*60+i,s=t.at[c],end=t.at[c+1];if(s==end)continue;const cx=(i+.5)*CELL-E-x,cz=(j+.5)*CELL-E-z,cd=hypot(cx,cz);if(cd>far)continue;const f=cx*fx+cz*fz;
      /* outside of the picture, with some room for turning and for big things */
      if(cd>150&&abs(cx*-fz+cz*fx)>f*side+130)continue;if(cd>150&&f<-60)continue;
      for(let q=s;q<end;q++){if(t.gone[q])continue;const L=lim[t.m[q]],k=t.k[q],X=t.x[q]-x,Z=t.z[q]-z,d=hypot(X,Z)/k;if(d>L.c)continue;
        /* beside the picture or behind the camera: with as much room as you can turn before this is done again */
        const Y=t.y[q]-y,r=L.r*k,deep=-(bx*X+by*Y+bz*Z);if(deep<-r-10||abs(rx*X+ry*Y+rz*Z)>deep*side+r*wide+7)continue;
        const l=d<L.a?0:d<L.b?1:2,n=t.m[q]*3+l;let p=piles[n];if(!p){p=piles[n]=Props.pile(M.models[t.m[q]],l,8);p.sum=7;p.was=0;group.add(p.mesh)}
        p.sum=(p.sum*31+q)|0;p.put(t.x[q],t.y[q],t.z[q],k,0,Math.sin(t.yaw[q]/2),0,Math.cos(t.yaw[q]/2),col(t.a[q]),col(t.b[q]));seenN++}}
    /* a few copies of something small are not worth a pile of their own: they go to the finer ones, if there are any */
    for(let q=0;q<piles.length;q+=3)for(const l of[2,1]){const a=piles[q+l],b=piles[q+l-1];if(a?.n&&b?.n&&a.n*(b.M.L[l-1][1]-a.M.L[l][1])<2100){b.take(a);b.sum=(b.sum*31+a.sum)|0;a.n=0;a.sum=7}}
    for(const p of piles)if(p&&(p.n!=p.was||p.sum!=p.sum0))p.done();
  }
  /* parts that turn: sails, the big wheel, oil pumps. And what moves by the clock: the train, the cable car */
  function movers(){
    spins=[];const t=TH;for(let i=0;i<t.n;i++){const s=t.model[t.m[i]].spin;if(!s)continue;const k=t.k[i],sn=Math.sin(t.yaw[i]),cs=Math.cos(t.yaw[i]),[a,b,c]=s.p;spins.push({i,s,x:t.x[i]+(a*cs+c*sn)*k,y:t.y[i]+b*k,z:t.z[i]+(-a*sn+c*cs)*k,yaw:t.yaw[i],k,ca:col(t.a[i]),cb:col(t.b[i])})}
  }
  const moving=new Map(),mover=(name,l)=>{const k=name+l;let p=moving.get(k);if(!p){p=Props.pile(name,l,6);group.add(p.mesh);moving.set(k,p)}return p};
  const LOOP=(()=>{const P=[],r=50,h=180,q=(cx,cz,a0)=>{for(let i=0;i<=8;i++){const a=a0+i/8*Math.PI/2;P.push([cx+r*Math.sin(a),cz-r*Math.cos(a)])}};q(h-r,-h+r,0);q(h-r,h-r,Math.PI/2);q(-h+r,h-r,Math.PI);q(-h+r,-h+r,-Math.PI/2);const s=[0];for(let i=1;i<=P.length;i++)s[i]=s[i-1]+hypot(P[i%P.length][0]-P[i-1][0],P[i%P.length][1]-P[i-1][1]);return {P,s,L:s[P.length]}})();
  function onLoop(u){u=((u%LOOP.L)+LOOP.L)%LOOP.L;let i=0;while(LOOP.s[i+1]<u)i++;const a=LOOP.P[i],b=LOOP.P[(i+1)%LOOP.P.length],t=(u-LOOP.s[i])/(LOOP.s[i+1]-LOOP.s[i]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
  function move(cam,dt){
    const now=Date.now()/1000%86400;for(const p of moving.values())p.n=0;
    for(const o of spins){const d=hypot(o.x-cam.x,o.z-cam.z)/o.k,m=Props.head.models[o.s.m];if(d>m.far*REACH[ECO])continue;const l=d<120?0:d<420?1:2,a=o.s.nod?Math.sin(now*o.s.v)*.32:now*o.s.v,ch=Math.cos(o.yaw/2),sh=Math.sin(o.yaw/2),ca=Math.cos(a/2),sa=Math.sin(a/2);/* turned about its own axis, then with the house */mover(o.s.m,l).put(o.x,o.y,o.z,o.k,sh*sa,sh*ca,ch*sa,ch*ca,o.ca,o.cb)}
    /* two trains on the loop over the city, always at the same place for everybody */
    if(max(abs(cam.x),abs(cam.z))<1100)for(let e=0;e<2;e++)for(let c=0;c<4;c++){const u=now*13+e*LOOP.L/2-c*16.6,a=onLoop(u+7),b=onLoop(u-7),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=Math.atan2(-(a[1]-b[1]),a[0]-b[0]),d=hypot(x-cam.x,z-cam.z);if(d<1500*REACH[ECO])mover('train',d<70?0:d<300?1:2).put(x,M.city.y+8.05,z,1,0,Math.sin(yaw/2),0,Math.cos(yaw/2),0xe9ecef,e?0x2f6fa8:0xd8402f)}
    const C=M.spots.cable;if(C&&hypot(cam.x-C[0][0],cam.z-C[0][2])<1600){const n=C.length-1,yaw=Math.atan2(C[n][0]-C[0][0],C[n][2]-C[0][2]);for(let e=0;e<2;e++)for(let c=0;c<4;c++){let u=((now*.012+c/4)%1+1)%1;if(e)u=1-u;const f=u*n,i=min(n-1,floor(f)),t=f-i,sag=4*t*(1-t)*5,side=(e?-1:1)*3.4*1.2,x=C[i][0]+(C[i+1][0]-C[i][0])*t+Math.cos(yaw)*side,y=C[i][1]+(C[i+1][1]-C[i][1])*t-sag,z=C[i][2]+(C[i+1][2]-C[i][2])*t-Math.sin(yaw)*side,d=hypot(x-cam.x,z-cam.z);mover('cabin',d<80?0:d<300?1:2).put(x,y,z,1.15,0,Math.sin(yaw/2),0,Math.cos(yaw/2),0xffffff,c%2?0xd8402f:0xf0b01f)}}
    /* what was hit flies, turns over and stays lying for a while */
    for(let i=fly.length;i--;){const f=fly[i];f.t+=dt;if(!f.rest){f.vy-=21*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;const g=under(f.x,f.z,f.y+2).y+f.low;if(f.y<g&&f.vy<0){f.y=g;if(f.vy<-3.5){f.vy*=-.32;f.vx*=.6;f.vz*=.6;f.w*=.55}else{f.vy=0;const k=Math.exp(-dt*3.4);f.vx*=k;f.vz*=k;f.w*=Math.exp(-dt*5);if(hypot(f.vx,f.vz)<.3)f.rest=true}}f.a+=f.w*dt}
      const s=Math.sin(f.a/2),c=Math.cos(f.a/2),qx=f.ax*s,qz=f.az*s,sy=Math.sin(f.yaw/2),cy=Math.cos(f.yaw/2),d=hypot(f.x-cam.x,f.z-cam.z);if(d<260)mover(f.name,d<60?0:1).put(f.x,f.y,f.z,f.k,qx*cy-qz*sy,c*sy,qz*cy+qx*sy,c*cy,f.ca,f.cb);
      if(f.t>24&&d>90||f.t>90&&d>40||d>420){TH.gone[f.i]=0;stamp++;fly.splice(i,1)}}
    for(const p of moving.values())p.done();
  }
  /* sends a thing flying */
  function knock(i,vx,vz,v){
    if(TH.gone[i])return;TH.gone[i]=1;stamp++;const m=TH.model[TH.m[i]],l=v||1,big=m.r*TH.k[i]>2.2,up=big?1.5+v*.05:2+min(7,v*.17),go=big?.35:.9;
    fly.push({i,name:M.models[TH.m[i]],x:TH.x[i],y:TH.y[i]+.05,z:TH.z[i],vx:vx*go,vz:vz*go,vy:up,yaw:TH.yaw[i],k:TH.k[i],ax:vz/l,az:-vx/l,a:0,w:big?min(3,1+v*.05):4+v*.12,t:0,low:.12,rest:false,ca:col(TH.a[i]),cb:col(TH.b[i])});if(fly.length>[26,20,14,9][ECO]){const f=fly.shift();TH.gone[f.i]=0;stamp++}
  }

  /* ---- walls ---- */
  const solidC=new Map();
  function wall(q,s){const t=TH,k=t.k[q],sn=Math.sin(t.yaw[q]),cs=Math.cos(t.yaw[q]),m=t.model[t.m[q]],c=s[0]=='c',ox=(c?s[1]:s[0])*k,oz=(c?s[2]:s[1])*k;return {i:q,s,c,x:t.x[q]+ox*cs+oz*sn,z:t.z[q]-ox*sn+oz*cs,sn,cs,a:(c?s[3]:s[2])*k,b:c?0:s[3]*k,y0:t.y[q],y1:t.y[q]+s[4]*k,soft:m.soft||0,lid:!!m.deck,R:c?s[3]*k:hypot(s[2],s[3])*k}}
  function solids(a,b){
    const key=b*60+a;if(a<0||b<0||a>59||b>59)return [];let l=solidC.get(key);if(l)return l;l=[];const t=TH;
    for(let q=t.at[key];q<t.at[key+1];q++)for(const s of wallsOf(q))l.push(wall(q,s));
    solidC.set(key,l);if(solidC.size>90)solidC.delete(solidC.keys().next().value);return l;
  }
  /* pushes a round thing out of walls. hit(nx,nz) for every wall, gives(i,o) if it may be run over. skip: the ramp or box the car stands on, or the walls of the house whose roof it is on. From there it gets onto the next one, even if that is a bit higher */
  function push(x,z,y,r,hit,gives,skip=-1){
    const R=36,a0=floor((x-R+E)/CELL),a1=floor((x+R+E)/CELL),b0=floor((z-R+E)/CELL),b1=floor((z+R+E)/CELL);
    const feel1=o=>{const dx=x-o.x,dz=z-o.z;if(abs(dx)>o.R+r||abs(dz)>o.R+r||y>o.y1-(skip>=0&&o.lid?1.2:.45)||y<o.y0-4.5||TH.gone[o.i]||o.i===skip||o.s===skip?.s&&o.i==skip.i)return;
      /* over the edge of a roof, or on it */
      if(!o.c&&!o.lid&&y>o.y0+2.2&&o.a>=2&&o.b>=2&&o.y1<y+7&&y>roofY(o,x,z)-.45)return;
      if(o.c){const d=hypot(dx,dz),k=o.a+r;if(d>=k)return;if(o.soft&&gives(o.i,o))return;const l=d||1;x=o.x+dx/l*k;z=o.z+dz/l*k;hit(dx/l,dz/l);return}
      const u=dx*o.cs-dz*o.sn,v=dx*o.sn+dz*o.cs,ox=o.a+r-abs(u),oz=o.b+r-abs(v);if(ox<=0||oz<=0)return;if(o.soft&&gives(o.i,o))return;
      const s=ox<oz?Math.sign(u)||1:0,t=ox<oz?0:Math.sign(v)||1,nx=s*o.cs+t*o.sn,nz=-s*o.sn+t*o.cs,p=ox<oz?ox:oz;x+=nx*p;z+=nz*p;hit(nx,nz)};
    for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++)for(const o of solids(a,b))feel1(o);for(const o of wide)feel1(o);
    return [x,z];
  }

  /* how much of the way from one spot to another is free of houses, 0 to 1. For the camera */
  function free(x,z,y,X,Z){
    let t=1;const dx=X-x,dz=Z-z,R=34,a0=floor((min(x,X)-R+E)/CELL),a1=floor((max(x,X)+R+E)/CELL),b0=floor((min(z,Z)-R+E)/CELL),b1=floor((max(z,Z)+R+E)/CELL);
    for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++)for(const o of solids(a,b)){if(o.soft||o.y1<y+.4||o.y0>y+1||o.y1-o.y0<2.2||TH.gone[o.i])continue;const px=x-o.x,pz=z-o.z;if(o.c?o.a<.7:max(o.a,o.b)<.7)continue;
      if(o.c){const r=o.a+.35,A=dx*dx+dz*dz,B=px*dx+pz*dz,C=px*px+pz*pz-r*r,D=B*B-A*C;if(C<0||D<=0)continue;const q=(-B-sqrt(D))/A;if(q>0&&q<t)t=q;continue}
      const u=px*o.cs-pz*o.sn,v=px*o.sn+pz*o.cs,du=dx*o.cs-dz*o.sn,dv=dx*o.sn+dz*o.cs,A=o.a+.35,B=o.b+.35;if(abs(u)<A&&abs(v)<B)continue;let lo=0,hi=t;
      if(abs(du)<1e-6){if(abs(u)>A)continue}else{const p=(-A-u)/du,q=(A-u)/du;lo=max(lo,min(p,q));hi=min(hi,max(p,q))}
      if(abs(dv)<1e-6){if(abs(v)>B)continue}else{const p=(-B-v)/dv,q=(B-v)/dv;lo=max(lo,min(p,q));hi=min(hi,max(p,q))}
      if(lo<hi)t=lo}
    return t;
  }
  /* takes a thing away for good, or puts it back */
  const hide=(i,away=true)=>{if(!!TH.gone[i]!=away){TH.gone[i]=away?1:0;stamp++}};

  /* ================= LIGHT AND SHADOW ================= */
  let shadowRT=null,shadowCam=null,shadowS=null,castM=null,bakeRT=null;
  /* a picture of the island from above, painted once: where street lamps shine (colours) and where houses and trees throw their shade */
  function bake(ren){
    const W=[2048,2048,1024,512][ECO],R=[-E,-E,1/(2*E),0],rt=bakeRT=new T.WebGLRenderTarget(W,W,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),sc=new T.Scene(),cam=new T.Camera(),t=TH;
    const cast=new T.ShaderMaterial({depthTest:false,depthWrite:false,side:2,vertexShader:`attribute vec4 pos,iP,iQ;attribute vec2 iC;vec3 turn(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){vec3 w=turn(pos.xyz*iP.w,iQ);float h=max(0.,w.y),c=sqrt(1.-iC.x*iC.x*.8);vec2 p=iP.xz+w.xz-vec2(-.55,.83)*c/iC.x*h;gl_Position=vec4((p+${E}.)/${E}.-1.,0.,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,.12);}'});
    const P=[];const sunAt=(x,z)=>{const m=mix8(x,z);let e=0;for(let w=0;w<8;w++)e+=m[w]*Air.SUNS[w][0];return e};
    for(let i=0;i<t.n;i++){const m=t.model[t.m[i]],hi=m.hi[1]*t.k[i];if(hi<(ECO>1?4:1.6)||M.models[t.m[i]]=='span'||M.models[t.m[i]]=='portal'||(M.models[t.m[i]]=='railc'||M.models[t.m[i]]=='rails')&&ECO>1)continue;let p=P[t.m[i]];if(!p){p=P[t.m[i]]=Props.pile(M.models[t.m[i]],2,16,cast);sc.add(p.mesh)}p.put(t.x[i],t.y[i],t.z[i],t.k[i],0,Math.sin(t.yaw[i]/2),0,Math.cos(t.yaw[i]/2),sunAt(t.x[i],t.z[i]),0)}
    for(const p of P)p?.done();
    const g=new T.InstancedBufferGeometry(),L=[];g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const C=new T.Color();
    for(let i=0;i<t.n;i++){const m=t.model[t.m[i]];if(!m.glow?.length)continue;const sn=Math.sin(t.yaw[i]),cs=Math.cos(t.yaw[i]),k=t.k[i];for(const [x,y,z,r,c,reach] of m.glow){C.set(c);L.push(t.x[i]+(x*cs+z*sn)*k,t.z[i]+(-x*sn+z*cs)*k,reach*k*1.12,0,C.r,C.g,C.b)}}
    const n=L.length/7,b=new T.InstancedInterleavedBuffer(new Float32Array(L),7);g.setAttribute('iA',new T.InterleavedBufferAttribute(b,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(b,3,4));g.instanceCount=n;
    const lamp=new T.Mesh(g,new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:`attribute vec4 iA;attribute vec3 iB;varying vec2 u;varying vec3 c;void main(){u=position.xy;c=iB;vec2 p=iA.xy+position.xy*iA.z;gl_Position=vec4((p+${E}.)/${E}.-1.,0.,1.);}`,fragmentShader:'precision highp float;varying vec2 u;varying vec3 c;void main(){float d=length(u),a=max(0.,1.-d);gl_FragColor=vec4(c*c*a*a*(1.5-.5*a)*.95,1.);}'}));lamp.frustumCulled=false;lamp.renderOrder=9;sc.add(lamp);
    const was=ren.getClearAlpha(),wc=new T.Color();ren.getClearColor(wc);ren.setClearColor(0,1);ren.setRenderTarget(rt);ren.clear();ren.render(sc,cam);ren.setRenderTarget(null);ren.setClearColor(wc,was);
    for(const p of P)p?.mesh.geometry.dispose();g.dispose();cast.dispose();lamp.material.dispose();U.bakeT.value=rt.texture;U.bakeR.value.set(...R);
  }
  /* sharp shadows round your car: still things only, painted anew when you have driven a bit */
  const SR=[95,75][ECO]||70;
  function shadowOpen(){
    if(!Air.SHADOW)return;const W=ECO?1024:2048;shadowRT=new T.WebGLRenderTarget(W,W,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});shadowRT.depthTexture=new T.DepthTexture(W,W,T.UnsignedIntType);shadowRT.depthTexture.compareFunction=T.LessEqualCompare;shadowRT.depthTexture.minFilter=shadowRT.depthTexture.magFilter=T.LinearFilter;shadowCam=new T.OrthographicCamera(-SR,SR,SR,-SR,1,900);shadowS=new T.Scene();
    castM=new T.ShaderMaterial({colorWrite:false,side:2,vertexShader:'attribute vec4 pos,iP,iQ;vec3 turn(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){gl_Position=projectionMatrix*viewMatrix*vec4(turn(pos.xyz*iP.w,iQ)+iP.xyz,1.);}',fragmentShader:'void main(){}'});
    U.shadowT.value=shadowRT.depthTexture;U.shadowS.value=1.1/W;shadowAt=[1e9,0,0,0,0];
  }
  function shadows(ren,x,y,z,force){
    if(!shadowRT)return;const s=U.sunD.value;if(!force&&hypot(x-shadowAt[0],z-shadowAt[1])<14&&abs(s.x-shadowAt[2])+abs(s.y-shadowAt[3])<.02&&shadowAt[4]==stamp)return;shadowAt=[x,z,s.x,s.y,stamp];
    for(const p of shadeP.values())p.n=0;const t=TH,R=SR+45;for(let j=max(0,floor((z-R+E)/CELL));j<=min(59,floor((z+R+E)/CELL));j++)for(let i=max(0,floor((x-R+E)/CELL));i<=min(59,floor((x+R+E)/CELL));i++)for(let q=t.at[j*60+i];q<t.at[j*60+i+1];q++){if(t.gone[q])continue;const m=t.m[q],k=t.k[q],d=hypot(t.x[q]-x,t.z[q]-z);if(d>SR*1.45+t.model[m].r*k)continue;const l=d<34&&!ECO?0:d<80?1:2,n=m*3+l;let p=shadeP.get(n);if(!p){p=Props.pile(M.models[m],l,8,castM);shadeP.set(n,p);shadowS.add(p.mesh)}p.put(t.x[q],t.y[q],t.z[q],k,0,Math.sin(t.yaw[q]/2),0,Math.cos(t.yaw[q]/2),0,0)}
    for(const p of shadeP.values())p.done();
    /* moved in whole pixels, so that the edges do not crawl */
    const c=shadowCam;c.position.set(x+s.x*420,y+s.y*420,z+s.z*420);c.up.set(0,1,0);c.lookAt(x,y,z);c.updateMatrixWorld();const o=new T.Vector3(x,y,z).applyMatrix4(c.matrixWorldInverse),px=2*SR/shadowRT.width,f=v=>v-round(v/px)*px;c.position.addScaledVector(new T.Vector3().setFromMatrixColumn(c.matrixWorld,0),-f(new T.Vector3(0,0,0).applyMatrix4(c.matrixWorldInverse).x)).addScaledVector(new T.Vector3().setFromMatrixColumn(c.matrixWorld,1),-f(new T.Vector3(0,0,0).applyMatrix4(c.matrixWorldInverse).y));c.updateMatrixWorld();c.updateProjectionMatrix();
    ren.setRenderTarget(shadowRT);ren.clear();ren.render(shadowS,c);ren.setRenderTarget(null);U.shadowM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.4995,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }

  /* ================= ON AND OFF ================= */
  /* small pictures of noise, laid over the ground again and again */
  function grain(){
    if(grainT)return grainT;const n=ECO>1?128:256,D=new Uint8Array(n*n*4),rnd=(a,b,c)=>{let q=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;q=Math.imul(q^q>>>13,1274126177);return((q^q>>>16)>>>0)/4294967296},per=(m,s)=>{const v=new Float32Array(m*m);for(let i=0;i<m*m;i++)v[i]=rnd(i%m,i/m|0,s);const I=new Int16Array(n),F=new Float32Array(n);for(let x=0;x<n;x++){const a=x/n*m;I[x]=floor(a);const u=a-I[x];F[x]=u*u*(3-2*u)}return (x,y)=>{const i=I[x],j=I[y],a=(i+1)%m,b=(j+1)%m*m,p=F[x],q=F[y],t=v[j*m+i]+(v[j*m+a]-v[j*m+i])*p,w=v[b+i]+(v[b+a]-v[b+i])*p;return t+(w-t)*q}},a=per(6,401),b=per(13,402),c=per(32,403),d=per(64,404);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,e=d(x,y);D[i]=(a(x,y)*.62+b(x,y)*.38)*255;D[i+1]=(c(x,y)*.6+e*.4)*255;D[i+2]=(e*.4+rnd(x,y,405)*.6)*255;D[i+3]=255}
    const t=new T.DataTexture(D,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=ECO<1?4:ECO<2?2:1;t.needsUpdate=true;return grainT=t;
  }
  function open(three,sc,ren){
    T=three;scene=sc;grainT=null;U=Air.U;const small=(d,n)=>{const t=new T.DataTexture(d,n,n,T.RedFormat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t},deep=new Uint8Array(321*321);for(let j=0;j<321;j++)for(let i=0;i<321;i++)deep[j*321+i]=clamp(-H[j*2*N+i*2]/16,0,1)*255;
    const p=new T.CanvasTexture(pic);p.flipY=false;p.generateMipmaps=true;p.minFilter=T.LinearMipmapLinearFilter;p.anisotropy=ECO<2?4:2;Object.assign(U,{picT:{value:p},picR:{value:new T.Vector4(-E,-E,1/(2*E),0)},shadeT:{value:small(SH,part('shade').n)},deepT:{value:small(deep,321)},grain:{value:grain()}});Props.open(T,U.grain.value);
    const defines={DETAIL:ECO<3?1:0,SHADOW:Air.SHADOW};landM=new T.ShaderMaterial({defines,uniforms:U,vertexShader:LVERT,fragmentShader:LFRAG()});roadM=new T.ShaderMaterial({defines,uniforms:U,vertexShader:RVERT,fragmentShader:RFRAG(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});seaM=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:WVERT,fragmentShader:WFRAG});
    group=new T.Group();scene.add(group,Air.dome);idx=[];chunks=[];const n=(N-1)/CH,skip={};for(const h of M.holes){const i=h%(N-1),j=(h-i)/(N-1),k=floor(j/CH)*n+floor(i/CH);(skip[k]||=new Set).add((j%CH)*CH+i%CH)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){let hi=-99;for(let b=0;b<=CH;b+=4)for(let a=0;a<=CH;a+=4)hi=max(hi,H[(j*CH+b)*N+i*CH+a]);if(hi<-7)continue;chunks.push({nr:chunks.length,i,j,x:(i+.5)*CH*G-E,z:(j+.5)*CH*G-E,l:-1,geo:[],mesh:null,skip:skip[j*n+i]})}fields=[null,null,field(2),field(3)];
    /* nothing of the land ever moves as a whole, so nobody has to work out where it is again and again */
    roadMesh();waters();limits();movers();shadowOpen();bake(ren);group.updateMatrixWorld(true);group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false;last=[1e9,0,0,0,0];stamp++;
  }
  function close(){for(const c of chunks)for(const g of c.geo)g?.dispose();for(const f of fields)f?.mesh.geometry.dispose();fields=[];for(const t of tiles)t.geometry.dispose();for(const p of [...piles,...moving.values(),...shadeP.values()])p?.mesh.geometry.dispose();for(const f of fly)TH.gone[f.i]=0;chunks=[];tiles=[];piles=[];fly=[];moving.clear();shadeP.clear();shadowRT?.dispose();bakeRT?.dispose();shadowRT=bakeRT=null;U?.picT?.value.dispose();grainT?.dispose();grainT=null}
  /* before every picture. cam: the camera, half: how wide it sees */
  const eyeV={x:0,y:0,z:0,half:1,e:null};
  function frame(ren,cam,me,dt,all){
    const e=cam.matrixWorld.elements,l=hypot(e[8],e[10])||1,p=cam.position;eyeV.x=p.x;eyeV.y=p.y;eyeV.z=p.z;eyeV.e=e;eyeV.half=Math.tan(cam.fov*Math.PI/360)*cam.aspect*1.12+.1;terrain(p.x,p.z,all);look(eyeV,-e[8]/l,-e[10]/l,all);move(eyeV,dt);shadows(ren,me.x-e[8]/l*SR*.45,me.y,me.z-e[10]/l*SR*.45,all);const s=ECO>2?1800:4200;sea.scale.set(s,1,s);sea.position.set(p.x,0,p.z);sea.updateMatrix();sea.matrixWorld.copy(sea.matrix);
  }
  return {load,open,close,frame,ground,under,plate,roadsNear,roads,by,feel,wet,mix8,region,push,knock,solids,free,hide,grain,get data(){return M},get things(){return TH},get pic(){return pic},get E(){return E},get far(){return far()},get drawn(){return seenN},deck,test:{get chunks(){return chunks},get piles(){return piles},H:()=>H}};
})();
