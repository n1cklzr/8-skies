/* TRAFFIC AND PEOPLE on the island. Where every car and everybody on foot is follows from the clock alone, so friends see the same ones and nothing has to be sent.
   In the city all the streets keep one beat of twelve seconds, a green wave: cars never meet at a crossing. Whoever is in the way makes them brake; they catch up later. */
'use strict';
const Traffic=(()=>{
  const TAU=Math.PI*2,BEAT=12,NEAR=48,WALK=67.6,ROUND=WALK*8,PAVE=7.79;
  /* width, length, height, how heavy, horn, and the real car that takes its place close by */
  const TYPE={hatch:[1.76,3.9,1.46,1,'beep','pip'],sedan:[1.84,4.65,1.4,1.3,'beep','meister'],coupe:[1.8,4.3,1.28,1.1,'beep','dart'],suv:[1.95,4.7,1.78,1.7,'double','mesa'],taxi:[1.84,4.65,1.4,1.3,'double','meister'],van:[2,5.3,2.15,2,'double'],truck:[2.45,9.4,3.3,7,'truck'],bus:[2.5,11.2,3.05,7,'truck']};
  const PAINTS=['#e9ecef','#c9ced5','#2b2f36','#8d949c','#b3261e','#1f5fa8','#2f7d5b','#d9a441','#6b4a86','#3f7f97','#e07a3a','#f4efe4'],BUS=['#c8372d','#2b7a6b','#2e6fb0'],SHIRT=['#e2574c','#2f7d8f','#f0a51e','#5a3d86','#4a8fd0','#e9ecef','#3a8a52','#d86fa0','#22262e','#c9782c'];
  let lanes=null,folk=null,stops=[],cells=new Map(),T=null,on=false,active=new Map(),walkers=[],body=null,near={},far={},beat=0,most=0,busyT=0,calmNow=true;
  const W=()=>Island.inside,rnd=(a,b,c)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},wrap=(a,n)=>((a%n)+n)%n,clockNow=()=>Date.now()/1000%86400;

  /* ================= THE PLAN ================= */
  /* a way to drive: along one side of a road and back along the other, or for ever round the ring */
  function plan({roads,regionAt,wild,CITY_R}){
    if(lanes)return;lanes=[];
    for(const r of roads){
      const n=r.x.length,L=r.s[n-1]+(r.closed?Math.hypot(r.x[0]-r.x[n-1],r.z[0]-r.z[n-1]):0),town=r.street,o=town?3.35:r.closed?5.1:4.7,v=town?160/BEAT:r.closed?18.5:17,gap=town?160:r.closed?150:175;
      const add=(len,dir)=>{const k=Math.floor(len/gap),cars=[];for(let i=0;i<k;i++){if(rnd(r.id,i,401+dir)>(town?.62:.72))continue;const q=rnd(r.id,i,403+dir),t=town?q<.34?'hatch':q<.56?'sedan':q<.7?'taxi':q<.8?'coupe':q<.9?'suv':q<.96?'van':'bus':q<.24?'hatch':q<.46?'sedan':q<.6?'suv':q<.7?'coupe':q<.84?'van':q<.95?'truck':'bus',p=PAINTS[Math.floor(rnd(r.id,i,405+dir)*PAINTS.length)];
          cars.push({at:len/k*i+(rnd(r.id,i,407+dir)-.5)*(town?22:gap*.4),t,c:t=='taxi'?'#f4b821':t=='bus'?BUS[i%3]:t=='truck'?'#e9ecef':p,id:lanes.length*1000+i})}
        lanes.push({r,L,len,dir,v:v*(dir==2?1:1),o,town,cars,beat:town?(Math.abs(r.tx[0])>.5?BEAT/2:0):0})};
      if(r.closed){add(L,0);add(L,1)}else add(L*2,2);
    }
    /* shelters by the road, where people wait */
    for(const r of roads){if(r.street)continue;const n=r.x.length;for(let i=16;i<n-16;i++){if(r.bridge[i]||r.bridge[(i+3)%n]||Math.max(Math.abs(r.x[i]),Math.abs(r.z[i]))<CITY_R+90)continue;
      const s=rnd(r.id,i,421)<.5?1:-1,d=r.w/2+4.4,x=r.x[i]-r.tz[i]*d*s,z=r.z[i]+r.tx[i]*d*s;if(stops.some(q=>Math.hypot(q.x-x,q.z-z)<520)||Tricks.test.ramps.some(q=>Math.hypot(q.x-x,q.z-z)<70)||wild(x,z)<2.5)continue;
      const slope=Math.abs(r.y[(i+2)%n]-r.y[(i+n-2)%n]);if(slope>1.6)continue;stops.push({id:stops.length,x,z,y:r.y[i]-.35,yaw:Math.atan2(-r.tz[i]*s,r.tx[i]*s),tx:r.tx[i],tz:r.tz[i],s,r,i,world:regionAt(x,z)});i+=20}}
  }
  /* the spot at a distance along a road, o metres to its right */
  const out={x:0,y:0,z:0,tx:0,tz:0,up:0};
  function along(r,L,s,o){
    const n=r.x.length;if(r.closed)s=wrap(s,L);else s=clamp(s,0,L);let i=Math.min(n-1,Math.floor(s/L*n));while(i>0&&r.s[i]>s)i--;while(i<n-1&&r.s[i+1]<=s)i++;
    const j=r.closed?(i+1)%n:Math.min(n-1,i+1),e=(j>i?r.s[j]:L)-r.s[i]||1,t=clamp((s-r.s[i])/e,0,1),l=(a,b)=>a+(b-a)*t;let tx=l(r.tx[i],r.tx[j]),tz=l(r.tz[i],r.tz[j]);const k=Math.hypot(tx,tz)||1;tx/=k;tz/=k;
    out.x=l(r.x[i],r.x[j])-tz*o;out.z=l(r.z[i],r.z[j])+tx*o;out.y=l(r.y[i],r.y[j]);out.tx=tx;out.tz=tz;out.up=(r.y[j]-r.y[i])/e;return out;
  }
  /* where a car is after u metres of its way: out.yaw is where it looks */
  function spot(l,u){
    const {r,L,o}=l;if(r.closed){const p=along(r,L,l.dir?L-u:u,l.dir?-o:o);p.yaw=l.dir?Math.atan2(p.tx,p.tz):Math.atan2(-p.tx,-p.tz);if(l.dir)p.up=-p.up;return p}
    u=wrap(u,L*2);const m=o+1.5,q=Math.PI*o/2,back=u>L,w=back?u-L:u;
    if(w>q&&w<L-q){const s=m+(w-q)/(L-2*q)*(L-2*m),p=along(r,L,back?L-s:s,back?-o:o);p.yaw=back?Math.atan2(p.tx,p.tz):Math.atan2(-p.tx,-p.tz);if(back)p.up=-p.up;return p}
    /* turning round at the end of the road */
    const last=!back&&w>=L-q||back&&w<=q,a=(last?(back?w+q:w-L+q):(back?w-L+q:w+q))/(2*q)*Math.PI,p=last?along(r,L,L-m+Math.sin(a)*o,Math.cos(a)*o):along(r,L,m-Math.sin(a)*o,-Math.cos(a)*o),face=last?Math.atan2(-p.tx,-p.tz):Math.atan2(p.tx,p.tz);p.yaw=face+a;p.up=0;return p;
  }
  const due=(l,c,t)=>wrap(c.at+(t+l.beat)*l.v,l.len);

  /* ================= DRIVING ================= */
  /* once in a while: who is near enough to matter */
  function gather(me){
    const t=clockNow(),R=[430,360,280,210][ECO],l=[];
    for(const w of lanes)for(const c of w.cars){const h=active.get(c.id);let x,z;if(h){x=h.x;z=h.z}else{const p=spot(w,due(w,c,t));x=p.x;z=p.z}const d=Math.hypot(x-me.x,z-me.z);if(d<(h?.hit?500:R))l.push([d,w,c])}
    l.sort((a,b)=>a[0]-b[0]);if(l.length>most)l.length=most;const keep2=new Set();
    for(const [d,w,c] of l){keep2.add(c.id);if(active.has(c.id))continue;
      /* nothing appears out of nowhere close by, or right behind you */
      if(d<36)continue;
      if(d<R*.55&&busyT>1&&seen(...(p=>[p.x,p.z])(spot(w,due(w,c,t)))))continue;
      const u=due(w,c,t),p=spot(w,u),[wd,len,hi,m,horn]=TYPE[c.t];active.set(c.id,{id:c.id,l:w,c,t:c.t,u,now:w.v,x:p.x,y:p.y,z:p.z,yaw:p.yaw,up:p.up,w:wd,len,hi,m,horn,cross:0,hop:0,far:d,hit:null})}
    for(const [id,q] of active)if(!keep2.has(id)&&(q.far>150||!seen(q.x,q.z)))active.delete(id);
  }
  /* is this spot in front of the camera? */
  const seen=(x,z)=>{const m=W().me,sn=-Math.sin(m.yaw),cs=-Math.cos(m.yaw);return (x-m.x)*sn+(z-m.z)*cs>-25};
  function drive(q,dt,t,me,pals){
    q.far=Math.hypot(q.x-me.x,q.z-me.z);
    if(q.hit){const h2=q.hit;h2.t+=dt;q.push-=dt;q.x+=h2.x*dt;q.z+=h2.z*dt;q.yaw+=h2.w*dt;const v=Math.hypot(h2.x,h2.z),k=Math.max(0,v-(q.push>0?q.m>5?7:2.5:q.m>5?16:9)*dt)/(v||1);h2.x*=k;h2.z*=k;h2.w*=Math.exp(-dt*(v>2?1.2:5));q.y+=(W().floorAt(q.x,q.z).y-q.y)*Math.min(1,dt*12);q.hop=Math.max(0,q.hop-dt*3);q.now=0;
      /* only a bump: after a moment the driver finds the lane again and goes on */
      if(h2.t>2.6&&v<.4){const o=spot(q.l,q.u),u=wrap(q.u-(q.x-o.x)*Math.sin(o.yaw)-(q.z-o.z)*Math.cos(o.yaw),q.l.len),p=spot(q.l,u),w=Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw));if(Math.hypot(q.x-p.x,q.z-p.z)<7&&Math.abs(w)<1.25){q.off={x:q.x-p.x,z:q.z-p.z,w,k:1};q.hit=null;q.u=u;q.now=0;return}}
      if(h2.t>9&&(q.far>170||!seen(q.x,q.z)&&q.far>60)||h2.t>45)active.delete(q.id);return}
    const l=q.l,want=due(l,q.c,t);let lag=want-q.u;if(lag<-l.len/2)lag+=l.len;if(lag>l.len/2)lag-=l.len;
    if(lag>260&&(q.far>150||!seen(q.x,q.z))){active.delete(q.id);return}
    /* what stands in the way? */
    const sn=-Math.sin(q.yaw),cs=-Math.cos(q.yaw),reach=5+q.now*1.15;let room=1e9,who=null;
    const look=(x,z,w,b)=>{const dx=x-q.x,dz=z-q.z,a=dx*sn+dz*cs-q.len/2;if(a<-1||a>reach+11)return;if(Math.abs(dx*-cs+dz*sn)<w+q.w/2+.35&&a<room){room=a;who=b}};
    if(q.far<70)look(me.x,me.z,1,me);for(const p of pals.values())if(p.car&&!p.fresh)look(p.x,p.z,1,p);
    if(lag>.6||room<1e8)for(const o of active.values())if(o!==q&&(o.l===l||o.hit||o.now<3)&&Math.abs(o.x-q.x)<40&&Math.abs(o.z-q.z)<40)look(o.x,o.z,o.l===l?.4:o.w/2,o);else;
    else for(const o of active.values())if(o!==q&&(o.hit||o.l===l&&o.now<l.v*.8)&&Math.abs(o.x-q.x)<40&&Math.abs(o.z-q.z)<40)look(o.x,o.z,o.l===l?.4:o.w/2,o);
    const gap=who===me?11:2.4,go=room<gap?0:room<reach+gap?Math.max(0,(room-gap)*.85):lag>1?l.v*1.28:l.v;q.now+=clamp(go-q.now,-17*dt,5*dt);
    if(who&&q.now<1.5){q.cross+=dt;if((who===me||who.id!=null&&who.car)&&q.cross>1.3&&q.far<60){q.cross=-2-Math.random()*3;Sound.honk(q.horn,clamp(.75-q.far/90,.1,.6))}}else q.cross=Math.max(0,q.cross-dt);
    if(lag<=.6&&room>1e8&&Math.abs(q.now-l.v)<1.5){q.u=want;q.now=l.v}else q.u=wrap(q.u+q.now*dt,l.len);
    const p=spot(l,q.u);q.x=p.x;q.y=p.y;q.z=p.z;q.yaw=p.yaw;q.up=p.up;if(q.off){const o=q.off,e=o.k*o.k*(3-2*o.k);q.x+=o.x*e;q.z+=o.z*e;q.yaw+=o.w*e;if((o.k-=q.now*dt/16)<=0)q.off=null}q.hop=Math.max(0,q.hop-dt*3);
  }
  /* your car against the others. Both have weight: a small car flies, a bus hardly notices */
  function meet(nx,nz,me,dt){
    if(!on||calmNow)return null;let res=null;
    for(const q of active.values()){
      const dx=nx-q.x,dz=nz-q.z;if(dx*dx+dz*dz>120||me.y>q.y+q.hi-.25||me.y<q.y-3)continue;const sn=-Math.sin(q.yaw),cs=-Math.cos(q.yaw),fx=-Math.sin(me.yaw)*1.2,fz=-Math.cos(me.yaw)*1.2;
      for(const e of[1,0,-1]){
        const x=nx+fx*e-q.x,z=nz+fz*e-q.z,a=x*sn+z*cs,b=x*-cs+z*sn,r=1.02,oa=q.len/2+r-Math.abs(a),ob=q.w/2+r-Math.abs(b);if(oa<=0||ob<=0)continue;
        const side=ob<oa*.8,s=Math.sign(side?b:a)||1,n=side?[-cs*s,sn*s]:[sn*s,cs*s],d=side?ob:oa;nx+=n[0]*d;nz+=n[1]*d;res=[nx,nz];
        const vx=q.hit?q.hit.x:sn*q.now,vz=q.hit?q.hit.z:cs*q.now,v=(me.vx-vx)*n[0]+(me.vz-vz)*n[1];if(v>=0)break;
        const j=-v*1.3,m=q.m;me.vx+=n[0]*j*m/(1+m);me.vz+=n[1]*j*m/(1+m);
        if(v<-4||q.hit){q.off=null;q.hit||={x:vx,z:vz,w:0,t:0};q.hit.x-=n[0]*j/(1+m);q.hit.z-=n[1]*j/(1+m);q.hit.w+=clamp((x*n[1]-z*n[0])*-v*.09/m,-3,3);if(v<-2)q.hit.t=Math.min(q.hit.t,2);q.hop=Math.min(1,-v/22)}
        else q.now=Math.max(0,q.now+(n[0]*sn+n[1]*cs)*v*.5);      /* a push from behind helps it along, one from the front stops it */
        q.push=.2;if(Math.abs(me.v)<7&&(q.hit||q.now<2))me.wall=[n[0],n[1],W().clock+.1];
        W().bang(v);if(v<-9&&q.far<30&&!(q.said>W().clock)){q.said=W().clock+4;setTimeout(()=>on&&Sound.honk(q.horn,.5),500)}
        break;
      }
      /* a close pass fills the nitro a little */
      if(!res&&!q.hit&&!(q.near>W().clock)){const a=dx*sn+dz*cs,b=Math.abs(dx*-cs+dz*sn)-q.w/2-1;if(Math.abs(a)<q.len/2&&b<1.3&&b>0){const v=Math.hypot(me.vx-sn*q.now,me.vz-cs*q.now);if(v>20){q.near=W().clock+3;me.nos=Math.min(1,me.nos+.07);Sound.whoosh?.()}}}
    }
    return res;
  }

  /* ================= PEOPLE ================= */
  /* on the pavement round every block of the city, and at the shelters */
  function crowd(){
    if(folk)return;folk=[];
    for(let a=-3;a<3;a++)for(let b=-3;b<3;b++){const n=[17,13,9,6][ECO];for(let k=0;k<n;k++){const id=folk.length;folk.push({id,x:a*160+80,z:b*160+80,at:(k+rnd(id,1,431)*.8)*ROUND/n,v:(rnd(id,2,431)<.5?-1:1)*(1.15+rnd(id,3,431)*.6),in:(rnd(id,4,431)-.5)*3,ox:0,oz:0,hop:0,c:SHIRT[id%SHIRT.length],k:rnd(id,5,431)})}}
    for(const s of stops){const n=1+Math.floor(rnd(s.id,6,431)*3);for(let k=0;k<n;k++){const id=folk.length,q=(k-(n-1)/2)*1.3;folk.push({id,x:s.x+s.tx*q,z:s.z+s.tz*q,y:s.y+.42,face:s.yaw+(rnd(id,7,431)-.5)*1.2,v:0,ox:0,oz:0,hop:0,c:SHIRT[(id*3)%SHIRT.length],k:rnd(id,5,431)})}}
  }
  function step(p,t){
    if(!p.v){p.px=p.x;p.pz=p.z;p.py=p.y;p.yaw=p.face;return}
    const u=wrap(p.at+p.v*t,ROUND),q=WALK*2,e=Math.floor(u/q),s=u-e*q-WALK,o=WALK+p.in*.5,[x,z,f]=e==0?[s,-o,-Math.PI/2]:e==1?[o,s,Math.PI]:e==2?[-s,o,Math.PI/2]:[-o,-s,0];p.px=p.x+x;p.pz=p.z+z;p.py=PAVE;p.yaw=f+(p.v<0?Math.PI:0);
  }
  function walk(dt,me,pals){
    const t=clockNow(),R=[190,150,120,90][ECO];if(beat%20==1){walkers=folk.map(p=>{step(p,t);return [Math.hypot(p.px-me.x,p.pz-me.z),p]}).filter(q=>q[0]<R).sort((a,b)=>a[0]-b[0]).slice(0,body.max).map(q=>q[1])}
    const cars=[me,...pals.values()];let n=0;
    for(const p of walkers){step(p,t);
      /* everybody jumps out of the way in time */
      let x=p.px+p.ox,z=p.pz+p.oz,flee=false;for(const c of cars){if(c!==me&&(!c.car||c.fresh))continue;const v=Math.hypot(c.vx,c.vz),ux=v>1?c.vx/v:0,uz=v>1?c.vz/v:0,dx=x-c.x,dz=z-c.z,a=dx*ux+dz*uz,b=dx*-uz+dz*ux;if(Math.hypot(dx,dz)<2.7||v>3&&a>-3&&a<4+v*.42&&Math.abs(b)<2.6){const s=Math.sign(b)||1,k=Math.min(1,dt*13);let gx=v>1?-uz*s:dx/(Math.hypot(dx,dz)||1),gz=v>1?ux*s:dz/(Math.hypot(dx,dz)||1);const w=Math.max(.6,3.3-Math.abs(b));p.ox+=gx*w*k;p.oz+=gz*w*k;flee=true;if(p.hop<=0&&v>3)p.hop=1}}
      if(flee)p.wait=1.4;else if((p.wait=(p.wait||0)-dt)<0){const k=Math.exp(-dt*1.1);p.ox*=k;p.oz*=k}
      if(p.hop>0)p.hop-=dt*2.6;const y=p.py+(p.hop>0?Math.sin(clamp(p.hop,0,1)*Math.PI)*.75:0),off=Math.abs(p.ox)+Math.abs(p.oz)>.3;
      put(body,n,p.px+p.ox,y,p.pz+p.oz,off?Math.atan2(me.x-p.px,me.z-p.pz)+Math.PI:p.yaw,0,.92+p.k*.16,p.c);body.gait.setXY(n,p.k*TAU*7,p.v&&!off?Math.abs(p.v)*5.2:flee?16:0);n++}
    body.mesh.count=n;body.mesh.instanceMatrix.needsUpdate=body.gait.needsUpdate=true;if(body.mesh.instanceColor)body.mesh.instanceColor.needsUpdate=true;
  }

  /* ================= SHAPES ================= */
  const tint=[.09,1,.09,1,.09,1,.09,1],shine=[.12,0,.12,0,.12,0,.12,0];
  function wheels(S,w,zs,r){for(const z of zs)for(const e of[-1,1]){const x=e*(w/2-.02),n=8;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(q,x2,k=1)=>[x2,r+Math.cos(q)*r*k,z+Math.sin(q)*r*k];S.k=0;S.tri(...(e>0?[[x,r,z],p(b,x),p(a,x)]:[[x,r,z],p(a,x),p(b,x)]),'#17181b');S.tri(...(e>0?[[x+.01,r,z],p(b,x+.01,.6),p(a,x+.01,.6)]:[[x-.01,r,z],p(a,x-.01,.6),p(b,x-.01,.6)]),'#aeb4bb');if(e>0)S.quad(p(b,x),p(a,x),p(a,x-.25),p(b,x-.25),'#0f1013');else S.quad(p(a,x),p(b,x),p(b,x+.25),p(a,x+.25),'#0f1013')}}}
  /* a body from slices across: how far back, foot, top, half as wide at the bottom, half as wide at the top. Forward is -z */
  function hull(S,rows,col,uv){for(let i=0;i<rows.length-1;i++){const [z,b,t,w,v]=rows[i],[z2,b2,t2,w2,v2]=rows[i+1];S.quad([-v,t,z],[-v2,t2,z2],[v2,t2,z2],[v,t,z],col,uv);S.quad([w,b,z],[v,t,z],[v2,t2,z2],[w2,b2,z2],col,uv);S.quad([-w,b,z],[-w2,b2,z2],[-v2,t2,z2],[-v,t,z],col,uv)}
    const f=rows[0],r=rows[rows.length-1];S.quad([-f[3],f[1],f[0]],[-f[4],f[2],f[0]],[f[4],f[2],f[0]],[f[3],f[1],f[0]],col,uv);S.quad([r[3],r[1],r[0]],[r[4],r[2],r[0]],[-r[4],r[2],r[0]],[-r[3],r[1],r[0]],col,uv)}
  function lights(S,w,l,y,y2=y){const z=l/2+.012;for(const e of[-1,1]){const x=e*(w/2-.27),f=(d,y0,h2,c,k)=>{S.k=k;const a=[x-.18,y0,d],b=[x+.18,y0,d],q=[x+.18,y0+h2,d],r=[x-.18,y0+h2,d];d<0?S.quad(b,a,r,q,c):S.quad(a,b,q,r,c)};f(-z,y,.15,'#fff3cf',1);f(z,y2,.15,'#d8221a',5)}S.k=0}
  function car(S,t){
    const [w,l,H]=TYPE[t],a=w/2,z=l/2;
    if(t=='truck'||t=='bus'||t=='van'){
      S.k=4;const v=t=='van';
      if(t=='truck'){hull(S,[[-z,.5,1.5,a,a],[-z+.25,.5,2.75,a,a-.08],[-z+2.1,.5,2.75,a,a-.08]],'#c8372d',shine);S.quad([-a+.15,1.6,-z+.03],[-a+.2,2.55,-z+.21],[a-.2,2.55,-z+.21],[a-.15,1.6,-z+.03],'#1b2632',shine);S.k=4;hull(S,[[-z+2.3,.85,H,a,a],[z,.85,H,a,a]],'#ffffff',tint);S.k=0;S.box(0,.5,.6,w*.7,.35,l*.7,'#17191d')}
      else{const f=v?.95:.12;hull(S,v?[[-z,.35,.95,a,a-.05],[-z+f,.35,1.15,a,a-.04],[-z+f+.75,.35,H,a,a-.16],[z-.1,.35,H,a,a-.12],[z,.35,H-.15,a,a-.12]]:[[-z,.4,H-.35,a,a-.03],[-z+.3,.4,H,a,a-.08],[z-.2,.4,H,a,a-.08],[z,.4,H-.3,a,a-.05]],'#ffffff',tint);
        if(v)S.quad([-a+.1,1.18,-z+f-.01],[-a+.2,H-.12,-z+f+.66],[a-.2,H-.12,-z+f+.66],[a-.1,1.18,-z+f-.01],'#1b2632',shine);else S.quad([-a+.1,1.15,-z-.015],[-a+.12,H-.4,-z-.015],[a-.12,H-.4,-z-.015],[a-.1,1.15,-z-.015],'#1b2632',shine);
        for(const e of[-1,1]){const y0=v?1.2:1.25,y1=v?H-.35:H-.55,z0=-z+(v?1.5:.6),z1=v?-z+2.7:z-.7,X=y=>e*(a+.012-(v?.16:.08)*(y-.4)/(H-.4)),q=[[X(y0),y0,z0],[X(y0),y0,z1],[X(y1),y1,z1],[X(y1),y1,z0]];S.quad(...(e>0?[q[1],q[0],q[3],q[2]]:q),'#1b2632',shine)}
        if(!v){S.k=1;S.box(0,H-.42,-z-.02,1.5,.26,.05,'#ffd35c')}}
      S.k=0;lights(S,w,l,.62,v?.9:.8);wheels(S,w,v?[-z+.95,z-1.1]:t=='truck'?[-z+1.1,z-1.4,z-2.5]:[-z+2.2,z-2.7],v?.36:.5);return;
    }
    const low=t=='coupe',up=t=='suv',b=up?.42:.3,belt=up?1.08:low?.82:.88,hood=up?1.02:.76,S0=[[-z,b+.12,hood-.16,a-.2,a-.28],[-z+.32,b,hood-.02,a,a-.12],[-z+1.05,b,belt-.03,a,a-.06],[z-.6,b,belt,a,a-.06],[z-.12,b+.02,belt-.02,a-.02,a-.12],[z,b+.16,belt-.2,a-.12,a-.18]];S.k=4;hull(S,S0,'#ffffff',tint);
    /* windows, pillars and roof */
    const c0=-z+(up?1.15:t=='hatch'?.85:1.2),r0=c0+(up?.6:.95),r1=z-(t=='hatch'||up?.55:low?1.55:1.45),c1=z-(t=='hatch'||up?.12:.62),g=a-.09,k=a-(up?.22:.3);
    hull(S,[[c0,belt-.05,belt,g,g],[r0,belt-.05,H,g,k],[r1,belt-.05,H,g,k],[c1,belt-.05,belt,g,g]],'#1b2632',shine);S.quad([-k,H+.012,r0],[-k,H+.012,r1],[k,H+.012,r1],[k,H+.012,r0],'#ffffff',tint);
    if(t=='taxi'){S.k=1;S.box(0,H,(r0+r1)/2,.62,.17,.24,'#fff3c4');S.k=0;S.box(0,belt-.2,.1,w+.02,.09,1.7,'#17191d')}
    S.k=0;S.box(0,b+.02,-z+.03,w*.55,.14,.05,'#0b0d11');S.box(0,b+.2,z-.01,.5,.12,.04,'#f3f3ec');lights(S,w,l-.1,hood-.34,belt-.36);wheels(S,w,[-z+.78,z-.8],up?.38:.32);
  }
  /* somebody on foot. The second number says what swings: legs 1, arms 2; the third what colour it gets: shirt, trousers, skin, hair */
  function person(S){
    const b=(x,y,z,w,h2,d,sw,c,o={})=>{const uv=[sw,c,sw,c,sw,c,sw,c],q=S.quad;S.quad=(p1,p2,p3,p4,col)=>q(p1,p2,p3,p4,col,uv);S.box(x,y,z,w,h2,d,'#ffffff',o);S.quad=q};
    for(const e of[-1,1]){b(e*.1,.1,0,.15,.78,.17,e,2,{top:1.1});b(e*.1,0,-.05,.16,.12,.28,e,5);b(e*.29,.8,0,.11,.58,.13,-e*2,1)}
    b(0,.84,0,.42,.56,.24,0,1,{top:1.12});b(0,1.4,0,.13,.1,.13,0,3);b(0,1.48,0,.23,.27,.24,0,3);b(0,1.66,.03,.27,.14,.27,0,4,{top:.8});b(0,1.52,.1,.26,.18,.08,0,4);
  }
  /* many of one shape at once */
  function many(geo,max,foot){
    const m=W().surface();m.side=2;let v=m.vertexShader.replace('modelMatrix*vec4(position,1.)','modelMatrix*instanceMatrix*vec4(P0,1.)').replace('mat3(modelMatrix)*normal','mat3(instanceMatrix)*normal').replace('c=color.rgb;','c=color.rgb;vec3 P0=position;'+(foot?`
      float s=aux.y,q=s==0.?0.:(abs(s)>1.5?1.34:.86);if(s!=0.){float a=sin(time*gait.y+gait.x)*sign(s)*(gait.y>0.?.62:0.)*max(0.,q-P0.y);P0.z+=a;P0.y+=abs(a)*.12;}
      vec3 I=instanceColor;float h=fract(gait.x*.731),h3=fract(gait.x*2.17);if(aux.z<1.5&&aux.z>.5)c*=I;else if(aux.z<2.5&&aux.z>1.5)c*=mix(mix(vec3(.16,.2,.32),vec3(.13,.14,.16),step(.4,h)),vec3(.5,.44,.36),step(.78,h));else if(aux.z<3.5&&aux.z>2.5)c*=mix(mix(vec3(.96,.78,.65),vec3(.78,.54,.39),step(.45,h3)),vec3(.42,.27,.19),step(.75,h3));else if(aux.z<4.5&&aux.z>3.5)c*=mix(mix(vec3(.14,.1,.09),vec3(.42,.26,.14),step(.45,h)),vec3(.86,.7,.36),step(.8,h));else if(aux.z>4.5)c*=.1;`
      :'if(aux.z>.5&&aux.x>3.5&&aux.x<4.5)c*=instanceColor;'));
    if(foot)v='attribute vec2 gait;uniform float time;'+v;m.vertexShader=v;const mesh=new T.InstancedMesh(geo,m,max);mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,new T.Color(1,1,1));const o={mesh,max};if(foot){o.gait=new T.InstancedBufferAttribute(new Float32Array(max*2),2);geo.setAttribute('gait',o.gait)}W().scene.add(mesh);return o;
  }
  let M,Q,E,P,Z,C;const hues=new Map();
  function put(o,i,x,y,z,yaw,pitch,k,c,roll=0){E.set(pitch,yaw,roll,'YXZ');M.compose(P.set(x,y,z),Q.setFromEuler(E),Z.setScalar(k));o.mesh.setMatrixAt(i,M);let q=hues.get(c);if(!q){const v=hex(c);hues.set(c,q=[v[0]/255,v[1]/255,v[2]/255])}C.r=q[0];C.g=q[1];C.b=q[2];o.mesh.setColorAt(i,C)}
  function build(S,ox,oz,size,fine){
    for(const s of stops){if(s.x<ox||s.x>=ox+size||s.z<oz||s.z>=oz+size)continue;const c=Math.cos(s.yaw),n=Math.sin(s.yaw),at=(a,b)=>[s.x+a*c+b*n-ox,s.z-a*n+b*c-oz],y=s.y,B=(a,yy,b,w,h2,d,col,o={})=>{const [x,z]=at(a,b);S.box(x,y+yy,z,w,h2,d,col,{yaw:s.yaw,...o})};
      B(0,-3,0,5.6,3.4,3,'#8d949c');if(!fine){B(0,.4,1.1,4.6,2.5,.2,'#5f7f94');B(0,2.9,.3,5,.16,2.3,'#e9ecef');continue}
      for(const e of[-2.2,2.2])B(e,.4,1.1,.12,2.5,.12,'#3a3f47');S.k=4;B(0,.7,1.12,4.3,1.9,.06,'#7fa9bd');B(-2.24,.7,.35,.06,1.9,1.4,'#7fa9bd');S.k=0;B(0,2.9,.3,5,.16,2.4,'#e9ecef');B(0,.85,.75,3,.1,.5,'#a4622c');B(2.7,.4,-1.1,.09,2.6,.09,'#3a3f47');S.k=1;B(2.7,2.7,-1.1,.8,.8,.08,'#ffcb05');S.k=0}
  }
  const solid=(ox,oz,size,l)=>{for(const s of stops)if(s.x>=ox&&s.x<ox+size&&s.z>=oz&&s.z<oz+size)l.push([s.x+Math.sin(s.yaw)*1.1,s.z+Math.cos(s.yaw)*1.1,1.2])};
  const keepClear=(x,z,d)=>stops.some(c=>Math.abs(c.x-x)<d+6&&Math.abs(c.z-z)<d+6);

  /* ================= ON AND OFF ================= */
  function begin(){
    T=W().T;M=new T.Matrix4;Q=new T.Quaternion;E=new T.Euler;P=new T.Vector3;Z=new T.Vector3;C=new T.Color;on=true;active.clear();walkers=[];beat=0;busyT=0;most=[46,38,26,16][ECO];crowd();
    const S=W().Shape(4096);for(const t in TYPE){S.clear();car(S,t);far[t]=many(S.done(),t=='bus'||t=='truck'||t=='van'?12:20)}
    if(ECO<2){const made={};for(const t in TYPE){const id=TYPE[t][5];if(!id)continue;const g=made[id]||=W().plain(id);if(g)near[t]=many(made[id+'+']?g.clone():g,6);made[id+'+']=1}}
    S.clear();person(S);body=many(S.done(),[90,70,46,26][ECO],true);
  }
  function end(){if(!on)return;on=false;for(const o of[...Object.values(near),...Object.values(far),body])if(o){o.mesh.removeFromParent();o.mesh.geometry.dispose();o.mesh.material.dispose();o.mesh.dispose()}near={};far={};body=null;active.clear();walkers=[]}
  function frame(dt,me,pals){
    if(!on)return;beat++;const off=Island.busy;if(off!=calmNow){calmNow=off;busyT=0;active.clear();for(const o of[...Object.values(near),...Object.values(far),body])o.mesh.visible=!off}
    if(off)return;busyT+=dt;const t=clockNow();if(beat%24==1)gather(me);for(const q of active.values())drive(q,dt,t,me,pals);
    const n={},m={};const eye=W().eye,rx=Math.cos(me.yaw),rz=-Math.sin(me.yaw);
    /* a bus between the camera and your car would hide everything, so it is left out for that moment */
    const inside=q=>{const s=-Math.sin(q.yaw),c=-Math.cos(q.yaw),L=q.len/2+.6,B=q.w/2+.6,top=q.y+q.hi+.3;for(let e=-1;e<2;e++)for(let i=0;i<9;i++){const k=i/10,x=eye.x+(me.x+rx*e-eye.x)*k-q.x,z=eye.z+(me.z+rz*e-eye.z)*k-q.z;if(Math.abs(x*s+z*c)<L&&Math.abs(x*-c+z*s)<B&&eye.y+(me.y+.9-eye.y)*k<top)return true}return false};
    for(const q of active.values()){if(q.far<20&&inside(q))continue;const c=near[q.t],real=c&&q.far<NEAR&&(m[q.t]||0)<c.max,o=real?c:far[q.t],k=real?m:n,i=k[q.t]=(k[q.t]||0)+1;if(i>o.max)continue;put(o,i-1,q.x,q.y+q.hop*.5,q.z,q.yaw,Math.atan(q.up)+q.hop*.08,1,q.c.c,q.hit?clamp(q.hit.w*.05,-.2,.2):0)}
    for(const [l,k] of[[far,n],[near,m]])for(const i in l){const o=l[i].mesh;o.count=Math.min(l[i].max,k[i]||0);if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}}
    walk(dt,me,pals);
  }
  return {plan,build,solid,keepClear,begin,end,frame,meet,along,person,many,put:(...a)=>put(...a),get stops(){return stops},test:{spot,get lanes(){return lanes},get active(){return active},get walkers(){return walkers},due,clockNow,TYPE}};
})();
