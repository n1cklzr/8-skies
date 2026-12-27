/* THE MODELS: every car was modelled in Blender (see the blender folder) and packed into cars.bin.
   This unpacks them and fits what you bought in the garage: spoilers, rims, stripes, body kit.
   Three levels of detail. 0: garage, race photographs and your own car. 1: the island and slower phones. 2: traffic. */
'use strict';
const Models=(()=>{
  let head=null,raw=null,base=0,ready=false,job=null;const kept=new Map(),lows=new Map();
  /* for phones that cannot unzip by themselves */
  function inflate(s,p){
    let bit=0,buf=0,o=new Uint8Array(4e6),n=0;const need=k=>{while(bit<k){buf|=s[p++]<<bit;bit+=8}const v=buf&((1<<k)-1);buf>>>=k;bit-=k;return v},room=k=>{if(n+k>o.length){const q=new Uint8Array(max2(o.length*2,n+k));q.set(o);o=q}},max2=(a,b)=>a>b?a:b;
    const tree=l=>{const c=new Uint16Array(16),f=new Uint16Array(16),v=new Uint16Array(l.length);for(const x of l)c[x]++;c[0]=0;for(let i=1;i<16;i++)f[i]=f[i-1]+c[i-1];l.forEach((x,i)=>{if(x)v[f[x]++]=i});return {c,v}},
      sym=t=>{let c=0,a=0,i=0;for(let l=1;l<16;l++){c|=need(1);const k=t.c[l];if(c-k<a)return t.v[i+c-a];i+=k;a=(a+k)<<1;c<<=1}throw Error('zip')};
    const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    for(let last=0;!last;){
      last=need(1);const t=need(2);
      if(t==0){bit=buf=0;const l=s[p]|s[p+1]<<8;p+=4;room(l);o.set(s.subarray(p,p+l),n);n+=l;p+=l;continue}
      let L,D;if(t==1){L=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));D=tree(Array(30).fill(5))}
      else{const a=need(5)+257,b=need(5)+1,c=need(4)+4,l=Array(19).fill(0);for(let i=0;i<c;i++)l[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=need(3);const T=tree(l),q=[];while(q.length<a+b){const x=sym(T);if(x<16)q.push(x);else{const v=x==16?q[q.length-1]:0;for(let k=x==16?3+need(2):x==17?3+need(3):11+need(7);k--;)q.push(v)}}L=tree(q.slice(0,a));D=tree(q.slice(a))}
      for(;;){const x=sym(L);if(x<256){if(n>=o.length)room(1);o[n++]=x}else if(x==256)break;else{const l=LB[x-257]+need(LX[x-257]),y=sym(D),d=DB[y]+need(DX[y]);room(l);for(let i=0;i<l;i++,n++)o[n]=o[n-d]}}
    }
    return o.subarray(0,n);
  }
  async function unzip(b){
    if(typeof DecompressionStream!='undefined')try{return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}catch{}
    return inflate(new Uint8Array(b),10);
  }
  function load(){
    return job||(job=(async()=>{
      try{
        const r=await fetch('cars.bin');if(!r.ok)throw Error(r.status);raw=await unzip(await r.arrayBuffer());
        const n=raw[0]|raw[1]<<8|raw[2]<<16|raw[3]<<24;head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n)));base=4+n;
        /* the race asks the catalogue where the bonnet, the windscreen, the lights and the exhausts are */
        for(const c of CARS){const m=head.cars[c.body||c.id]?.meta;if(!m)continue;const b=m.lights.filter(l=>l.back);c.was={deck:c.deck,gh:c.gh,R:c.R,rf:c.rf,tw:c.tw};c.deck=m.deck;c.gh={...c.gh,z:[c.gh.z[0],c.gh.z[1],...m.screen]};c.ex=m.ex;c.R=m.RR;c.rf=m.RF;c.tw=m.tw;if(b.length)c.tail=[b.reduce((s,l)=>s+Math.abs(l.x),0)/b.length,b.reduce((s,l)=>s+l.z,0)/b.length]}
        ready=true;
      }catch(e){raw=head=null}
      return ready;
    })());
  }
  /* one piece as plain numbers. Positions are in metres: x right, y up, z back */
  function open(r,u=8000){
    const [,,n,m,at]=r,w=raw,p=new Float32Array(n*3),q=new Float32Array(n*3),a=new Float32Array(n),i=new Uint16Array(m);let c=base+at;
    for(let k=0;k<3;k++){let l=0;for(let j=0;j<n;j++){const v=w[c+j]|w[c+n+j]<<8;l=(l+(v&1?-(v+1)/2:v/2))<<16>>16;p[j*3+k]=l/u}c+=n*2}
    const X=new Int8Array(n),Y=new Int8Array(n);for(const s of[X,Y]){let l=0;for(let j=0;j<n;j++)s[j]=l=(l+w[c+j])<<24>>24;c+=n}
    for(let j=0;j<n;j++){let x=X[j]/127,y=Y[j]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const t=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(t))*(y<0?-1:1)}const l=Math.hypot(x,y,z)||1;q[j*3]=x/l;q[j*3+1]=y/l;q[j*3+2]=z/l;a[j]=w[c+j]/255}c+=n;
    let l=0;for(let j=0;j<m;j++){const v=w[c+j]|w[c+m+j]<<8;l=(l+(v&1?-(v+1)/2:v/2))<<16>>16;i[j]=l&65535}
    return {p,n:q,a,i};
  }
  function pieces(id,lev){
    const key=id+lev;let v=kept.get(key);if(v){kept.delete(key);kept.set(key,v);return v}
    const src=id=='wheels'?head.wheels[lev]:head.cars[id].L[lev];v=src.map(r=>({part:r[0],mat:head.mats[r[1]],g:open(r,head.cars[id]?.meta.u)}));kept.set(key,v);
    if(kept.size>9)for(const k of kept.keys())if(!k.startsWith('wheels')){kept.delete(k);break}return v;
  }
  /* cuts a piece in two along a line: where f is positive, and the rest */
  function split(g,f){
    const N=g.a.length,d=new Float32Array(N);let A=0,B=0;for(let j=0;j<N;j++){d[j]=f(g.p[j*3],g.p[j*3+1],g.p[j*3+2],g.n[j*3],g.n[j*3+1],g.n[j*3+2]);d[j]>0?A++:B++}
    if(!A)return [null,g];if(!B)return [g,null];
    const P=Array.from(g.p),Q=Array.from(g.n),K=Array.from(g.a),I=[],O=[],mid=new Map(),cut=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;let v=mid.get(k);if(v===undefined){const t=d[a]/(d[a]-d[b]);v=K.length;for(let e=0;e<3;e++){P.push(P[a*3+e]+(P[b*3+e]-P[a*3+e])*t);Q.push(Q[a*3+e]+(Q[b*3+e]-Q[a*3+e])*t)}K.push(K[a]+(K[b]-K[a])*t);mid.set(k,v)}return v};
    for(let t=0;t<g.i.length;t+=3){
      const v=[g.i[t],g.i[t+1],g.i[t+2]],s=v.map(q=>d[q]>0),n=s[0]+s[1]+s[2];if(n==3){I.push(...v);continue}if(!n){O.push(...v);continue}
      const one=n==1,e=s.findIndex(q=>q==one),a=v[e],b=v[(e+1)%3],c=v[(e+2)%3],x=cut(a,b),y=cut(a,c);(one?I:O).push(a,x,y);(one?O:I).push(x,b,c,x,c,y);
    }
    const all={p:P,n:Q,a:K},pick=l=>{const m=new Map(),o={p:[],n:[],a:[],i:[]};for(const v of l){let w=m.get(v);if(w===undefined){w=o.a.length;m.set(v,w);o.p.push(P[v*3],P[v*3+1],P[v*3+2]);o.n.push(Q[v*3],Q[v*3+1],Q[v*3+2]);o.a.push(K[v])}o.i.push(w)}return o};
    return [I.length?pick(I):null,O.length?pick(O):null];
  }
  const both=(g,...f)=>{for(const q of f){if(!g)return null;g=split(g,q)[0]}return g};
  /* collects pieces of the same material into one */
  function Bag(){
    const set={},add=(mat,g,fn)=>{const b=set[mat]??={p:[],n:[],u:[],c:[],i:[]},o=b.c.length/3,N=g.a.length,flip=fn(1,0,0,0)[0]<0&&fn(0,0,1,0)[2]>0;
        for(let j=0;j<N;j++){const q=fn(g.p[j*3],g.p[j*3+1],g.p[j*3+2],1),k=fn(g.n[j*3],g.n[j*3+1],g.n[j*3+2],0);b.p.push(q[0],q[1],q[2]);b.n.push(k[0],k[1],k[2]);const u=g.uv?g.uv(q,k):mat=='mesh'?Math.abs(k[0])>.7?[q[2]*20,q[1]*20]:[q[0]*20,q[1]*20]:mat=='carbon'?Math.abs(k[1])>.6?[q[0]*13,q[2]*13]:Math.abs(k[0])>.6?[q[2]*13,q[1]*13]:[q[0]*13,q[1]*13]:[0,0];b.u.push(u[0],u[1]);const a=mat=='paint'||mat=='stripe'?.3+.7*Math.sqrt(g.a[j]):g.a[j];b.c.push(a,a,a)}
        if(flip)for(let t=0;t<g.i.length;t+=3)b.i.push(o+g.i[t],o+g.i[t+2],o+g.i[t+1]);else for(let t=0;t<g.i.length;t++)b.i.push(o+g.i[t])};
    return {set,add};
  }
  /* where the white doors of a police car begin and end */
  const doors=(g,L)=>{const [a,b]=split(g,(x,y,z)=>L*.2-z),[c,d]=a?split(a,(x,y,z)=>z+L*.2):[null,null];return [b,c,d].filter(Boolean)};
  const same=(x,y,z)=>[x,y,z],mirror=(x,y,z)=>[-x,y,z];
  /* the whole car, dressed the way its owner chose. The answer looks like that of Studio's older shapes. The last few are kept, because trying on
     another colour or another set of wheels changes only a part of it: nobody may write in them */
  const last=new Map(),again=(key,make)=>{let v=last.get(key);if(v)last.delete(key);else v=make();last.set(key,v);if(last.size>6)last.delete(last.keys().next().value);return v};
  function build(c,cfg,lev){
    const src=c.body||c.id,M=head.cars[src].meta,W=cfg.wing&&cfg.wing!='stock'?cfg.wing:M.wing||'none',air=Math.max(M.aero||0,cfg.up?.aer||0),st=cfg.stripe||'none',K=cfg.rim??M.rim,cop=c.cop?1:0;
    return {bufs:again([src,lev,W,air,st,cop,cfg.seam?1:0].join(),()=>shell(M,src,lev,W,air,st,cop,cfg.seam)),wheels:again('w'+[src,lev,K].join(),()=>axles(M,lev,K)),info:{R:M.RR,RF:M.RF,zF:M.FY,zR:M.RY,wx:M.wx.r,tip:M.screen,ex:M.ex,real:1}};
  }
  function shell(M,src,lev,W,air,st,cop,seam){
    const body=Bag(),parts=new Set(['body','one','wing_'+W,'aero'+air]),hL=M.L/2;
    const two=(m,g)=>{if(m=='paint'&&seam)for(const q of doors(g,M.L)){body.add(m,q,same);body.add(m,q,mirror)}else{body.add(m,g,same);body.add(m,g,mirror)}};
    /* stripes are cut out of the paint itself, so they lie perfectly flat on every curve */
    const lane=st=='twin'?[.055,.215]:st=='center'?[-1,.16]:null,door=[-(M.FY+M.RY)/2-.08,M.side?M.side+.13:M.H*(M.chunky?.47:.37),Math.min(.25,M.H*.185)],lid=[M.screen?-(hL-(hL-(M.screen[1]*M.L-hL))*.32):0,.2];
    const disc=(g,x,y,r)=>both(g,...Array.from({length:20},(_,k)=>{const a=k/20*Math.PI*2,u=Math.cos(a),v=Math.sin(a);return (px,py,pz)=>r-(x(px,py,pz)*u+y(px,py,pz)*v)})),lift=g=>{for(let j=0;j<g.p.length;j++)g.p[j]+=g.n[j]*.0025;return g};
    for(const {part,mat,g} of pieces(src,lev)){
      if(!parts.has(part))continue;if(part=='one'){if(mat=='plate'){const [,,h,w,t]=[...M.plate];g.uv=(q,k)=>k[2]>.5?[q[0]/w+.5,(q[1]-M.plate[2])/t+.5]:[.02,.5]}body.add(mat,g,same);continue}
      if(mat!='paint'){two(mat,g);continue}
      /* a patrol car: white doors, and further down the lights on the roof */
      if(cop){const [f,m,r]=[split(g,(x,y,z)=>M.L*.2-z)].flatMap(([a,b])=>{const [q,e]=a?split(a,(x,y,z)=>z+M.L*.2):[null,null];return [b,q,e]});for(const q of[f,r])if(q)two('paint',q);if(m)two('stripe',m);continue}
      let rest=g;
      if(lane){
        const A=split(g,(x,y,z,a)=>x<.012&&Math.abs(a)>.85?-1:lane[1]-x);   /* a tail fin keeps the colour of the car */
        let s=A[0];rest=A[1];if(s&&lane[0]>0){const B=split(s,x=>x-lane[0]);s=B[0];if(B[1])two('paint',B[1])}if(s)two('stripe',s)}
      else if(st=='side'&&part=='body'){const y0=M.side??(M.chunky?.66:.115+(M.H>1.4?.17:.12)),a=-M.FY+M.RF*1.045+.05,b=-M.RY-M.RR*1.045-.05;const cut=(g,lo,hi)=>{let q=g,o=[];for(const f of[(x,y)=>y-lo,(x,y)=>hi-y,(x,y,z)=>z-a,(x,y,z)=>b-z,(x)=>x-M.W*.36]){const r=split(q,f);if(r[1])o.push(r[1]);q=r[0];if(!q)break}return [q,o]};
        let todo=[g];for(const [lo,hi] of[[y0,y0+.095],[y0+.125,y0+.147]]){const next=[];for(const t of todo){const [q,o]=cut(t,lo,hi);if(q)two('stripe',q);next.push(...o)}todo=next}for(const t of todo)two('paint',t);continue}
      else if(st=='number'&&part=='body'){
        let d=disc(both(g,x=>x-M.W*.33,(x,y,z,a)=>a-.35),(x,y,z)=>z-door[0],(x,y)=>y-door[1],door[2]);
        if(d){lift(d);const uv=s=>q=>[.5-s*(q[2]-door[0])/door[2]/2,.5+(q[1]-door[1])/door[2]/2];d.uv=uv(1);body.add('number',d,same);d.uv=uv(-1);body.add('number',d,mirror)}
        d=disc(both(g,(x,y,z,a,b)=>b-.4,(x,y,z)=>lid[0]+lid[1]*1.3-z),x=>x,(x,y,z)=>z-lid[0],lid[1]);if(d){lift(d);d.uv=q=>[.5-q[0]/lid[1]/2,.5+(q[2]-lid[0])/lid[1]/2];two('number',d)}}
      if(rest)two('paint',rest);
    }
    if(cop){let top=.8;for(const k in body.set){const P=body.set[k].p;for(let j=0;j<P.length;j+=3)if(Math.abs(P[j])<.6&&Math.abs(P[j+2])<.4&&P[j+1]>top)top=P[j+1]}const cube=(m,x,y,z,w,h2,d)=>{const p=[],n=[],a=[],i=[];for(const [u,v,q] of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[-1,1]){const k=p.length/3;for(const [e,f] of[[-1,-1],[1,-1],[1,1],[-1,1]]){const t=[0,0,0];t[u]=e;t[v]=f;t[q]=s;p.push(x+t[0]*w/2,y+t[1]*h2/2,z+t[2]*d/2);const o=[0,0,0];o[q]=s;n.push(...o);a.push(1)}s>0?i.push(k,k+1,k+2,k,k+2,k+3):i.push(k,k+2,k+1,k,k+3,k+2)}body.add(m,{p,n,a,i},same)};
      cube('black',0,top+.035,0,1.16,.07,.34);cube('tail',-.31,top+.135,0,.5,.13,.29);cube('blue',.31,top+.135,0,.5,.13,.29)}
    return body.set;
  }
  function axles(M,lev,K){
    const wheels=Bag(),chunky=M.chunky?1:0,want=new Set(['rim'+K,'tyre'+chunky,'hub']);
    if(!M.own)for(const {part,mat,g} of pieces('wheels',lev?1:0)){
      if(!want.has(part))continue;const tyre=part[0]=='t';
      for(const [z,R,x0] of[[-M.FY,M.RF,M.wx.f],[-M.RY,M.RR,M.wx.r]])for(const s of[1,-1]){const r=R*(chunky?.64:.775),X=x0-M.tw/2,kx=tyre?M.tw:r,k=tyre?R:r,off=tyre?0:M.tw/2-.004;
        wheels.add(mat,g,(x,y,q,at)=>at?[s*(X+off+x*kx),R+y*k,z+s*q*k]:[s*x,y,s*q])}
    }
    return wheels.set;
  }
  /* traffic: triangles, each corner with its own brightness, up: how far lamps and thin lines are lifted out of the paint, seen from behind (0), from the front (180) or from the side (90) */
  const low=(id,turn,cop)=>{const j=lowly(id,turn,cop);let q;do q=j.next();while(!q.done);return q.value};
  /* the same, a little at a time */
  function* lowly(id,turn=0,cop=false){
    const twin=CAR[id];if(twin?.body)id=twin.body;cop=!!(cop||twin?.cop);const key=id+turn+(cop?'c':'');if(lows.has(key))return lows.get(key);if(!ready)return null;
    const M=head.cars[id].meta,L=M.L,deep=turn==90?M.W:L,sun=[-.45/.984,.8/.984,.35/.984],spin=turn==180?p=>[-p[0],p[1],-p[2]]:turn==90?p=>[p[2],p[1],-p[0]]:p=>p,faces=[],on={tail:.12,led:.12,bulb:.14,plate:.1,amber:.11,redglass:.06,gloss:.05,chrome:.07,steel:.04,glass:.075,dark:.045,mesh:.035,black:.03,accent:.05,white:.03,lit:.075,sign:.12},parts=['body','one','wing_'+(M.wing||'none')];let count=0;
    for(const {part,mat,g:whole} of pieces(id,2)){
      if(!parts.includes(part))continue;for(const g of cop&&mat=='paint'?doors(whole,L):[whole])
      for(const s of part=='one'?[1]:[1,-1])for(let t=0;t<g.i.length;t+=3){
        if(++count%50==0)yield;const v=[],n=[],A=[];for(let e=0;e<3;e++){const j=g.i[t+(s<0?2-e:e)];v.push(spin([s*g.p[j*3],g.p[j*3+1],g.p[j*3+2]]));n.push(spin([s*g.n[j*3],g.n[j*3+1],g.n[j*3+2]]));A.push(g.a[j])}
        const f=cross(sub(v[1],v[0]),sub(v[2],v[0])),l=Math.hypot(...f);if(l<1e-6||f[2]/l<-.6||f[1]/l<-.6)continue;const m=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3),along=turn==180?-m[2]:turn==90?m[0]:m[2];
        faces.push({mat,a:l/2,k:n.map((q,e)=>(.62+.5*Math.max(0,q[0]*sun[0]+q[1]*sun[1]+q[2]*sun[2]))*(.62+.38*A[e])),v:v.map(p=>[p[0],p[1],deep/2-p[2]]),d:deep/2-m[2],up:on[mat]||0,mid:Math.abs(along)<L*.2});
      }
    }
    faces.sort((p,q)=>p.d-q.d);const a=M.RY+L/2,b=M.FY+L/2,o={faces,wx:M.wx.r,xr:turn==180?M.wx.f:M.wx.r,xf:turn==180?M.wx.r:M.wx.f,L:deep,W:turn==90?L:M.W,H:M.H,tw:M.tw,turn,zr:turn==180?L-b:a,zf:turn==180?L-a:b,rr:turn==180?M.RF:M.RR,rf:turn==180?M.RR:M.RF,own:!!M.own};lows.set(key,o);kept.delete(id+2);return o;
  }
  return {load,build,low,lowly,inflate,unzip,get ready(){return ready}};
})();
