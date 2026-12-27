/* THE WAY THERE: the roads of the island as one net. From it come the blue line on the map that leads you to a place,
   and the lines that racers, robbers and gold cars follow. */
'use strict';
const Ways=(()=>{
  const {min,max,abs,hypot,sqrt,round,floor,ceil}=Math;
  /* how much people like to drive on what: a short cut over a dirt road has to be really shorter */
  const LIKE={ring:.82,road:1,street:1,lane:1.15,dirt:1.4,runway:4};
  let nodes=null;const cuts=new Map();              /* cuts: for every road the places where one can change to another, in order */

  /* ================= THE NET ================= */
  function build(){
    if(nodes)return;nodes=[];cuts.clear();const roads=Land.roads;for(const r of roads)cuts.set(r,[]);
    const node=(r,i)=>{const l=cuts.get(r);let c=l.find(c=>c.i==i);if(!c){c={i,n:nodes.length};nodes.push({r,i,x:r.x[i],z:r.z[i],to:[]});l.push(c)}return c.n},join=(a,b)=>{const d=hypot(nodes[a].x-nodes[b].x,nodes[a].z-nodes[b].z);if(!nodes[a].to.some(e=>e.n==b)){nodes[a].to.push({n:b,c:d,r:null});nodes[b].to.push({n:a,c:d,r:null})}};
    for(const r of roads){if(r.closed)continue;const n=r.x.length;
      for(const e of[0,n-1])for(const q of Land.roadsNear(r.x[e],r.z[e]).slice()){if(q.r===r||q.d>q.r.w/2+9)continue;const j=q.t>.5?(q.i+1)%q.r.x.length:q.i;join(node(r,e),node(q.r,j))}
      /* the streets of the city cross each other */
      if(r.street&&r.name[0]=='h')for(let i=0;i<n;i++)for(const s of roads){if(!s.street||s.name[0]!='v'||abs(s.x[0]-r.x[i])>1)continue;const j=s.z.findIndex(z=>abs(z-r.z[i])<1);if(j>=0)join(node(r,i),node(s,j))}}
    for(const [r,l] of cuts){l.sort((a,b)=>a.i-b.i);const m=l.length,k=LIKE[r.kind]||1;for(let a=0;a<(r.closed?m:m-1);a++){const p=l[a],q=l[(a+1)%m];if(p===q)continue;const c=((r.s[q.i]-r.s[p.i]+r.L)%r.L||r.L)*k;nodes[p.n].to.push({n:q.n,c,r,i:p.i,j:q.i,d:1});nodes[q.n].to.push({n:p.n,c,r,i:q.i,j:p.i,d:-1})}}
  }
  /* the nearest road to a spot, however far away it is */
  function roadAt(x,z,not){
    const l=Land.roadsNear(x,z);for(const f of l)if(f.d<f.r.w/2+14&&f.r.kind!=not)return {r:f.r,i:f.t>.5?(f.i+1)%f.r.x.length:f.i};
    let b=null,d=1e18;for(const r of Land.roads)if(r.kind!=not)for(let i=0;i<r.x.length;i+=2){const q=(r.x[i]-x)**2+(r.z[i]-z)**2;if(q<d){d=q;b={r,i}}}return b;
  }
  /* the points of a road from i to j, the way d leads. Both ends belong to it */
  function part(r,i,j,d,out){const n=r.x.length;for(let k=i,c=0;c<=n;c++){out.push([r.x[k],r.z[k],r.y[k],r.w,r.kind,r]);if(k==j)break;k=(k+d+n)%n}return out}
  /* the shortest way over roads. yaw: which way you are looking, because nobody likes to turn round at once */
  function route(x0,z0,x1,z1,yaw,ahead){const back=ahead?1e7:150;
    build();const A=roadAt(x0,z0,'runway'),B=roadAt(x1,z1);if(!A||!B)return null;const n=nodes.length,cost=new Float64Array(n+2).fill(1e18),from=Array(n+2).fill(null),done=new Uint8Array(n+2),S=n,G=n+1;
    const len=(r,i,j,d)=>{let l=(r.s[j]-r.s[i])*d;if(r.closed)l=(l+r.L)%r.L;return l},gates=(P,out)=>{const l=cuts.get(P.r),m=l.length,o=[];if(!m)return o;let a=-1,b=-1;for(let k=0;k<m;k++){if(l[k].i<=P.i)a=k;if(l[k].i>=P.i&&b<0)b=k}if(P.r.closed){if(a<0)a=m-1;if(b<0)b=0}
      const turn=d=>yaw==null||!out?0:(-Math.sin(yaw)*P.r.tx[P.i]-Math.cos(yaw)*P.r.tz[P.i])*d<-.3?back:0;if(b>=0)o.push({n:l[b].n,i:l[b].i,d:1,c:len(P.r,P.i,l[b].i,1)*(LIKE[P.r.kind]||1)+turn(1)});if(a>=0)o.push({n:l[a].n,i:l[a].i,d:-1,c:len(P.r,P.i,l[a].i,-1)*(LIKE[P.r.kind]||1)+turn(-1)});return o};
    const ends=new Map();for(const g of gates(B)){const w=ends.get(g.n);if(!w||w.c>g.c)ends.set(g.n,g)}
    cost[S]=0;const step=(a,b,c,how)=>{if(c<cost[b]){cost[b]=c;from[b]={a,how}}};
    if(A.r===B.r){for(const d of[1,-1]){const l=len(A.r,A.i,B.i,d);if(l>=0&&(A.r.closed||(B.i-A.i)*d>=0)){const turn=yaw!=null&&(-Math.sin(yaw)*A.r.tx[A.i]-Math.cos(yaw)*A.r.tz[A.i])*d<-.3?back:0;step(S,G,l*(LIKE[A.r.kind]||1)+turn,{r:A.r,i:A.i,j:B.i,d})}}}
    for(const g of gates(A,1))step(S,g.n,g.c,{r:A.r,i:A.i,j:g.i,d:g.d});
    for(;;){let a=-1,c=1e18;for(let k=0;k<n+2;k++)if(!done[k]&&cost[k]<c){c=cost[k];a=k}if(a<0||a==G)break;done[a]=1;if(a==S)continue;for(const e of nodes[a].to)step(a,e.n,c+e.c,e.r?e:null);const g=ends.get(a);if(g)step(a,G,c+g.c,{r:B.r,i:g.i,j:B.i,d:-g.d})}
    if(!from[G])return null;const legs=[];for(let k=G;k!=S;k=from[k].a)if(from[k].how)legs.unshift(from[k].how);return weave(legs);
  }
  /* puts parts of roads together to one line */
  function weave(legs){const p=[];for(const g of legs){const q=part(g.r,g.i,g.j,g.d,[]);if(p.length&&q.length){const a=p[p.length-1],b=q[0];if(hypot(a[0]-b[0],a[1]-b[1])<b[3]/2+9)q.length>1?q.shift():0;a.cut=1}p.push(...q)}return p}
  /* the same from a list like [['ring',200,900],['bay',0,1200]]: road, from metre, to metre. On the ring the numbers may go past the end */
  function along(segs){return weave(segs.map(([name,a,b])=>{const r=Land.by[name],n=r.x.length,at=m=>{const q=r.closed?(m%r.L+r.L)%r.L:clamp(m,0,r.L);let i=0;while(i<n-1&&r.s[i+1]<=q)i++;return i<n-1&&q-r.s[i]>r.s[i+1]-q?i+1:i};return {r,i:at(a),j:at(b),d:b>=a?1:-1}}))}

  /* ================= A LINE TO DRIVE ON ================= */
  /* rounds off the corners, and gives a point every five metres with its direction and how sharply it bends. closed: a lap */
  function line(p,o={}){
    if(!p||p.length<2)return null;const D=o.step||5;let q=p.slice();
    /* sharp corners become bends */
    for(let turn=0;turn<2;turn++){const out=[],n=q.length;for(let i=0;i<n;i++){const a=q[i],b=o.closed?q[(i+n-1)%n]:q[i-1],c=o.closed?q[(i+1)%n]:q[i+1];if(!b||!c){out.push(a);continue}const ux=a[0]-b[0],uz=a[1]-b[1],vx=c[0]-a[0],vz=c[1]-a[1],l=hypot(ux,uz)||1,m=hypot(vx,vz)||1,k=(ux*vx+uz*vz)/l/m;if(k>.94){out.push(a);continue}
      const r=min(l,m,turn?9:20)*(turn?.34:.62),P=[a[0]-ux/l*r,a[1]-uz/l*r],Q=[a[0]+vx/m*r,a[1]+vz/m*r];for(const t of[0,.25,.5,.75,1]){const s=1-t;out.push([s*s*P[0]+2*s*t*a[0]+t*t*Q[0],s*s*P[1]+2*s*t*a[1]+t*t*Q[1],a[2],a[3],a[4],a[5]])}}q=out}
    if(o.closed)q.push(q[0]);const s=[0];for(let i=1;i<q.length;i++)s[i]=s[i-1]+hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);const L=s[s.length-1],n=max(2,round(L/D)+(o.closed?0:1)),d=L/(o.closed?n:n-1),X=new Float32Array(n),Z=new Float32Array(n),Y=new Float32Array(n),W=new Float32Array(n),TX=new Float32Array(n),TZ=new Float32Array(n),B=new Float32Array(n),R=Array(n);
    for(let i=0,k=0;i<n;i++){const u=min(L-.001,i*d);while(k<s.length-2&&s[k+1]<=u)k++;const t=(u-s[k])/(s[k+1]-s[k]||1),a=q[k],b=q[k+1];X[i]=a[0]+(b[0]-a[0])*t;Z[i]=a[1]+(b[1]-a[1])*t;Y[i]=a[2]+(b[2]-a[2])*t;W[i]=min(a[3],b[3]);R[i]=a[5]}
    const at=i=>o.closed?(i+n)%n:clamp(i,0,n-1);for(let e=0;e<2;e++){const x=X.slice(),z=Z.slice();for(let i=0;i<n;i++){const a=at(i-1),b=at(i+1);if(a==i||b==i)continue;X[i]=x[i]*.5+(x[a]+x[b])*.25;Z[i]=z[i]*.5+(z[a]+z[b])*.25}}
    for(let i=0;i<n;i++){const a=at(i-1),b=at(i+1),l=hypot(X[b]-X[a],Z[b]-Z[a])||1;TX[i]=(X[b]-X[a])/l;TZ[i]=(Z[b]-Z[a])/l}
    for(let i=0;i<n;i++){const a=at(i-2),b=at(i+2),k=hypot(X[b]-X[a],Z[b]-Z[a])||1;B[i]=Math.asin(clamp(TX[a]*TZ[b]-TZ[a]*TX[b],-1,1))/k}   /* above nothing: to the right */
    return {n,d,L,closed:!!o.closed,x:X,z:Z,y:Y,w:W,tx:TX,tz:TZ,b:B,r:R};
  }
  /* where a car is that has gone so many metres along a line and keeps so far to the right of the middle */
  function on(l,s,side=0,out={}){
    if(l.closed)s=(s%l.L+l.L)%l.L;else s=clamp(s,0,l.L-.001);const f=s/l.d,i=min(l.n-1,floor(f)),t=f-i,j=l.closed?(i+1)%l.n:min(l.n-1,i+1),q=(a)=>a[i]+(a[j]-a[i])*t,tx=q(l.tx),tz=q(l.tz),k=hypot(tx,tz)||1;
    out.i=i;out.tx=tx/k;out.tz=tz/k;out.x=q(l.x)-out.tz*side;out.z=q(l.z)+out.tx*side;out.y=q(l.y);out.w=l.w[i];out.b=q(l.b);out.yaw=Math.atan2(-out.tx,-out.tz);return out;
  }
  /* the point of a line that is nearest to a spot. Looks only near the last one if there was one */
  function find(l,x,z,last=-1,wide=16){
    let b=0,d=1e18;const look=i=>{const q=(l.x[i]-x)**2+(l.z[i]-z)**2;if(q<d){d=q;b=i}};if(last<0)for(let i=0;i<l.n;i++)look(i);else for(let k=-wide;k<=wide;k++){const i=l.closed?(last+k+l.n)%l.n:last+k;if(i>=0&&i<l.n)look(i)}
    const s=b*l.d+(x-l.x[b])*l.tx[b]+(z-l.z[b])*l.tz[b];return {i:b,s,d:sqrt(d),side:(x-l.x[b])*-l.tz[b]+(z-l.z[b])*l.tx[b]};
  }
  /* how fast a car can go everywhere on a line: as fast as its tyres hold in the bends, and braking early enough before them */
  function speeds(l,top,hold,brake){
    const v=new Float32Array(l.n);for(let i=0;i<l.n;i++){const soft=l.r[i]?.kind=='dirt'?.86:1;const c=max(1e-4,abs(l.b[i]));/* no car turns on the spot: in the tightest bends it has less grip to use */v[i]=min(top*soft,sqrt(hold*soft*min(1,.55+.018/c)/c))}
    for(let k=0;k<(l.closed?2:1);k++)for(let i=l.n-1;i>=0;i--){const j=l.closed?(i+1)%l.n:i+1;if(j<l.n)v[i]=min(v[i],sqrt(v[j]*v[j]+2*brake*l.d))}return v;
  }

  /* ================= THE BLUE LINE ================= */
  /* one place at a time: a job or a race comes before the place you picked on the map */
  const wants={};let shown=null,goal=null,wait=0;const ORDER=['race','job','fun'];
  /* way: a line that is given, for example the one a rival drives. car: a goal that moves along it */
  function to(who,x,z,way,car){const w=wants[who];if(w&&w.way===way&&w.car===car&&(car||w.x==x&&w.z==z))return;wants[who]={x,z,way,car,thin:way&&thin(way,3)};wait=0}
  const thin=(l,k)=>{const n=floor((l.n-1)/k)+1,p=a=>Array.from({length:n},(_,i)=>a[i*k]),o={n,d:l.d*k,L:(n-1)*l.d*k,closed:false,at:0};for(const a of['x','z','y','w','tx','tz','b','r'])o[a]=p(l[a]);return o};
  function drop(who){if(wants[who]){delete wants[who];wait=0}}
  function clear(){for(const k in wants)delete wants[k];shown=goal=null}
  function frame(dt,me){
    if((wait-=dt)>0)return;wait=.8;const w=ORDER.map(k=>wants[k]).find(Boolean);if(!w){shown=goal=null;return}
    if(w.car){w.x=w.car.x;w.z=w.car.z}
    if(w.thin){const l=w.thin;let f=find(l,me.x,me.z,l.at,12);if(f.d>26)f=find(l,me.x,me.z);if(f.d<26){goal=w;shown=l;l.at=f.i;return}wait=2}
    if(shown&&goal===w&&!w.way){const f=find(shown,me.x,me.z);if(f.d<26||hypot(me.x-w.x,me.z-w.z)<60){shown.at=f.i;return}}
    goal=w;const p=route(me.x,me.z,w.x,w.z,me.yaw);shown=p&&p.length>1?line(p,{step:12}):null;if(shown)shown.at=0;
  }
  /* how far it still is, over the roads */
  const last=()=>goal.car&&shown===goal.thin?clamp(floor(goal.car.s/shown.d),shown.at,shown.n-1):shown.n-1;
  const far=me=>!goal?0:shown?(last()-shown.at)*shown.d+hypot(goal.x-shown.x[last()],goal.z-shown.z[last()]):hypot(goal.x-me.x,goal.z-me.z);
  function draw(q,at,k,big){
    if(!shown||!goal)return;q.save();q.lineJoin=q.lineCap='round';const me=Island.inside.me;for(const [c,w] of[['#0b2d5c',big?11:13],['#3fb2ff',big?6:7.5]]){q.strokeStyle=c;q.lineWidth=w;q.beginPath();q.moveTo(...at(me.x,me.z));for(let i=shown.at+1,e=last();i<=e;i++)q.lineTo(...at(shown.x[i],shown.z[i]));const g=goal.car||goal;q.lineTo(...at(g.x,g.z));q.stroke()}q.restore();
  }
  return {build,route,along,line,on,find,speeds,roadAt,to,drop,clear,frame,draw,far,get goal(){return goal},test:{get nodes(){return nodes},cuts}};
})();
