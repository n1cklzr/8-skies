/* TRAFFIC AND PEOPLE on the island. Where every car and everybody on foot is follows from the clock alone, so friends see the same ones and nothing has to be sent.
   In the city all the streets keep one beat of nine seconds, a green wave: cars never meet at a crossing. Whoever is in the way makes them brake; they catch up later. */
'use strict';
const Traffic=(()=>{
  const TAU=Math.PI*2,BLOCK=120,BEAT=9,WALK=50.4,ROUND=WALK*8,PAVE=5.14,END=11;
  /* width, length, height, how heavy, horn, and the model it is drawn with */
  const TYPE={hatch:[1.62,3.5,1.5,1,'beep','pip'],sedan:[1.84,4.7,1.42,1.3,'beep','meister'],coupe:[1.8,4,1.42,1.1,'beep','dart'],suv:[1.94,4.6,1.88,1.7,'double','mesa'],taxi:[1.84,4.7,1.5,1.3,'double','meister'],cop:[1.84,4.7,1.5,1.5,'double','patrol'],van:[2.04,5.5,2.42,2,'double','boxvan'],truck:[2.45,9.4,3.45,7,'truck','truck'],bus:[2.5,11.2,3.12,7,'truck','bus']},BIG={van:1,truck:1,bus:1};
  const PAINTS=['#e9ecef','#c9ced5','#2b2f36','#8d949c','#b3261e','#1f5fa8','#2f7d5b','#d9a441','#6b4a86','#3f7f97','#e07a3a','#f4efe4'],BUS=['#c8372d','#2b7a6b','#2e6fb0'],LOAD=['#2f6fa8','#c8502f','#2f7d5b','#e9ecef','#d9a441'],SHIRT=['#e2574c','#2f7d8f','#f0a51e','#5a3d86','#4a8fd0','#e9ecef','#3a8a52','#d86fa0','#22262e','#c9782c'];
  let lanes=null,folk=null,stops=[],parked=[],T=null,on=false,active=new Map(),walkers=[],body=null,near={},mid={},far={},beat=0,most=0,busyT=0,calmNow=true,quiet=false,last=[0,0];
  const W=()=>Island.inside,rnd=(a,b,c)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},wrap=(a,n)=>((a%n)+n)%n,clockNow=()=>Date.now()/1000%86400;

  /* ================= THE PLAN ================= */
  /* a way to drive: along one side of a road and back along the other, or for ever round the ring. On the ring there is a fast lane too */
  function plan({roads,regionAt,spots}){
    if(lanes)return;lanes=[];/* nobody drives where a ramp stands on the street */const ramps=spots.fun.jumps.map(j=>[j[1],j[3],j[2]]),paint=(t,i,k)=>t=='taxi'?'#f4b821':t=='bus'?BUS[i%3]:t=='truck'?LOAD[i%5]:t=='cop'?'#20252e':PAINTS[Math.floor(k*PAINTS.length)];
    for(const r of roads){
      if(r.kind!='street'&&r.kind!='ring'&&r.kind!='road')continue;const L=r.L,town=r.street;
      const add=(len,dir,o,v,gap,full,quick)=>{const k=Math.floor(len/gap),cars=[];for(let i=0;i<k;i++){if(rnd(r.id,i,401+dir)>full)continue;const q=rnd(r.id,i,403+dir),t=rnd(r.id,i,409+dir)<(town?.055:.075)?'cop':town?q<.32?'hatch':q<.53?'sedan':q<.68?'taxi':q<.78?'coupe':q<.87?'suv':q<.94?'van':'bus':quick?q<.3?'coupe':q<.7?'sedan':q<.85?'suv':'hatch':q<.2?'hatch':q<.4?'sedan':q<.55?'suv':q<.64?'coupe':q<.79?'van':q<.92?'truck':'bus';
          cars.push({at:len/k*i+(rnd(r.id,i,407+dir)-.5)*(town?20:gap*.4),t,c:paint(t,i,rnd(r.id,i,405+dir)),id:lanes.length*1000+i})}
        const l={r,L,len,dir,v,o,town,cars,beat:town?(Math.abs(r.tx[0])>.5?BEAT/2:0):0};for(let u=0;u<len;u+=3){const p=spot(l,u);if(ramps.some(q=>Math.hypot(q[0]-p.x,q[1]-p.z)<5.5&&Math.abs(q[2]-p.y)<5))return}lanes.push(l)};
      if(r.closed){for(const d of[0,1]){add(L,d,5.47,18.5,125,.74);add(L,d,1.82,27,300,.7,1)}lanes[lanes.length-1].v=lanes[lanes.length-3].v=27}
      else if(town)add(L*2,2,3.3,BLOCK/BEAT,BLOCK,.72);else add(L*2,2,2.7,17,145,.75);
    }
    /* cars that stand by the kerb in the city. A push moves them like the others */
    for(const r of roads)if(r.street)for(let b=0;b<6;b++)for(const e of[1,-1])for(let k=0;k<7;k++){if(rnd(r.id*7+b,k,441+e)>.3)continue;const s=b*BLOCK+22+k*12.5,p=along(r,r.L,s,5.95*e),q=rnd(r.id*7+b,k,443+e),t=q<.36?'hatch':q<.62?'sedan':q<.76?'coupe':q<.93?'suv':'van';parked.push({x:p.x,y:p.y,z:p.z,yaw:e>0?Math.atan2(-p.tx,-p.tz):Math.atan2(p.tx,p.tz),t,c:paint(t,k,rnd(r.id*7+b,k,445+e)),id:900000+parked.length})}
    for(const q of spots.fun.stops){const [x,y,z,yaw,road,m,s]=q,r=Land.by[road],i=Math.round(m/r.L*r.x.length)%r.x.length;stops.push({id:stops.length,x,z,y,yaw,s,r,i,tx:Math.cos(yaw),tz:-Math.sin(yaw),world:regionAt(x,z)})}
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
    u=wrap(u,L*2);const m=o+1.5+END,q=Math.PI*o/2,back=u>L,w=back?u-L:u;
    if(w>q&&w<L-q){const s=m+(w-q)/(L-2*q)*(L-2*m),p=along(r,L,back?L-s:s,back?-o:o);p.yaw=back?Math.atan2(p.tx,p.tz):Math.atan2(-p.tx,-p.tz);if(back)p.up=-p.up;return p}
    /* turning round before the end of the road */
    const last=!back&&w>=L-q||back&&w<=q,a=(last?(back?w+q:w-L+q):(back?w-L+q:w+q))/(2*q)*Math.PI,p=last?along(r,L,L-m+Math.sin(a)*o,Math.cos(a)*o):along(r,L,m-Math.sin(a)*o,-Math.cos(a)*o),face=last?Math.atan2(-p.tx,-p.tz):Math.atan2(p.tx,p.tz);p.yaw=face+a;p.up=0;return p;
  }
  const due=(l,c,t)=>wrap(c.at+(t+l.beat)*l.v,l.len);

  /* ================= DRIVING ================= */
  /* once in a while: who is near enough to matter */
  function gather(me,jump){
    const t=clockNow(),R=[430,360,280,210][ECO],l=[];if(quiet)active.clear();
    if(!quiet)for(const w of lanes)for(const c of w.cars){const h=active.get(c.id);let x,z;if(h){x=h.x;z=h.z}else{const p=spot(w,due(w,c,t));x=p.x;z=p.z}const d=Math.hypot(x-me.x,z-me.z);if(d<(h?.hit?500:R))l.push([d,w,c])}
    if(!quiet&&Math.max(Math.abs(me.x),Math.abs(me.z))<600)for(const c of parked){const h=active.get(c.id),d=Math.hypot((h||c).x-me.x,(h||c).z-me.z);if(d<R*.5&&(h||jump||d>R*.28||!seen(c.x,c.z)))l.push([d*1.3,null,c])}
    l.sort((a,b)=>a[0]-b[0]);if(l.length>most)l.length=most;const keep2=new Set();
    for(const [d,w,c] of l){keep2.add(c.id);if(active.has(c.id))continue;
      if(!w){const [wd,len,hi,m,horn]=TYPE[c.t];active.set(c.id,{id:c.id,l:null,park:true,c,t:c.t,u:0,now:0,x:c.x,y:c.y,z:c.z,yaw:c.yaw,up:0,w:wd,len,hi,m,horn,cross:0,hop:0,far:d,hit:null});continue}
      /* nothing appears out of nowhere close by, or right behind you */
      if(d<36)continue;
      if(d<R*.55&&!jump&&seen(...(p=>[p.x,p.z])(spot(w,due(w,c,t)))))continue;
      const u=due(w,c,t),p=spot(w,u),[wd,len,hi,m,horn]=TYPE[c.t];active.set(c.id,{id:c.id,l:w,c,t:c.t,u,now:w.v,x:p.x,y:p.y,z:p.z,yaw:p.yaw,up:p.up,w:wd,len,hi,m,horn,cross:0,hop:0,far:d,hit:null})}
    for(const [id,q] of active)if(!keep2.has(id)&&(q.far>150||!seen(q.x,q.z)))active.delete(id);
  }
  /* is this spot in front of the camera? */
  const seen=(x,z)=>{const m=W().me,sn=-Math.sin(m.yaw),cs=-Math.cos(m.yaw);return (x-m.x)*sn+(z-m.z)*cs>-25};
  function drive(q,dt,t,me,pals){
    q.far=Math.hypot(q.x-me.x,q.z-me.z);
    if(q.hit){const h2=q.hit;h2.t+=dt;q.push-=dt;q.x+=h2.x*dt;q.z+=h2.z*dt;q.yaw+=h2.w*dt;const v=Math.hypot(h2.x,h2.z),k=Math.max(0,v-(q.push>0?q.m>5?7:2.5:q.m>5?16:9)*dt)/(v||1);h2.x*=k;h2.z*=k;h2.w*=Math.exp(-dt*(v>2?1.2:5));q.y+=(W().floorAt(q.x,q.z,q.y+1.4).y-q.y)*Math.min(1,dt*12);q.hop=Math.max(0,q.hop-dt*3);q.now=0;
      /* only a bump: after a moment the driver finds the lane again and goes on */
      if(h2.t>2.6&&v<.4&&q.l){const o=spot(q.l,q.u),u=wrap(q.u-(q.x-o.x)*Math.sin(o.yaw)-(q.z-o.z)*Math.cos(o.yaw),q.l.len),p=spot(q.l,u),w=Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw));if(Math.hypot(q.x-p.x,q.z-p.z)<7&&Math.abs(w)<1.25){q.off={x:q.x-p.x,z:q.z-p.z,w,k:1};q.hit=null;q.u=u;q.now=0;return}}
      if(h2.t>9&&(q.far>170||!seen(q.x,q.z)&&q.far>60)||h2.t>45)active.delete(q.id);return}
    if(q.park)return;const l=q.l,want=due(l,q.c,t);let lag=want-q.u;if(lag<-l.len/2)lag+=l.len;if(lag>l.len/2)lag-=l.len;
    if(lag>260&&(q.far>150||!seen(q.x,q.z))){active.delete(q.id);return}
    /* what stands in the way? */
    const sn=-Math.sin(q.yaw),cs=-Math.cos(q.yaw),reach=5+q.now*1.15;let room=1e9,who=null;
    const look=(x,z,w,b)=>{const dx=x-q.x,dz=z-q.z,a=dx*sn+dz*cs-q.len/2;if(a<-1||a>reach+11)return;if(Math.abs(dx*-cs+dz*sn)<w+q.w/2+.35&&a<room){room=a;who=b}};
    if(q.far<70)look(me.x,me.z,1,me);for(const p of pals.values())if(p.car&&!p.fresh)look(p.x,p.z,1,p);
    if(lag>.6||room<1e8)for(const o of active.values())if(o!==q&&(o.l===l||o.hit||o.now<3&&!o.park)&&Math.abs(o.x-q.x)<40&&Math.abs(o.z-q.z)<40)look(o.x,o.z,o.l===l?.4:o.w/2,o);else;
    else for(const o of active.values())if(o!==q&&(o.hit||o.l===l&&o.now<l.v*.8)&&Math.abs(o.x-q.x)<40&&Math.abs(o.z-q.z)<40)look(o.x,o.z,o.l===l?.4:o.w/2,o);
    const gap=who===me?11:2.4,go=room<gap?0:room<reach+gap?Math.max(0,(room-gap)*.85):lag>1?l.v*1.28:l.v;q.now+=clamp(go-q.now,-17*dt,5*dt);
    if(who&&q.now<1.5){q.cross+=dt;if((who===me||who.id!=null&&who.car)&&q.cross>1.3&&q.far<60){q.cross=-2-Math.random()*3;Sound.honk(q.horn,clamp(.75-q.far/90,.1,.6))}}else q.cross=Math.max(0,q.cross-dt);
    if(lag<=.6&&room>1e8&&Math.abs(q.now-l.v)<1.5){q.u=want;q.now=l.v}else q.u=wrap(q.u+q.now*dt,l.len);
    const p=spot(l,q.u);q.x=p.x;q.y=p.y;q.z=p.z;q.yaw=p.yaw;q.up=p.up;if(q.off){const o=q.off,e=o.k*o.k*(3-2*o.k);q.x+=o.x*e;q.z+=o.z*e;q.yaw+=o.w*e;if((o.k-=q.now*dt/16)<=0)q.off=null}q.hop=Math.max(0,q.hop-dt*3);
  }
  /* your car against the others. Both have weight: a small car flies, a bus hardly notices */
  function meet(nx,nz,me,dt){
    if(!on||calmNow||Party.here)return null;let res=null;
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
        if(q.t=='cop'&&v<-3)Fun.cop(q);W().bang(v);if(v<-9&&q.far<30&&!(q.said>W().clock)){q.said=W().clock+4;setTimeout(()=>on&&Sound.honk(q.horn,.5),500)}
        break;
      }
      /* a close pass fills the nitro a little and counts for the combo */
      if(!res&&!q.hit&&!(q.near>W().clock)){const a=dx*sn+dz*cs,b=Math.abs(dx*-cs+dz*sn)-q.w/2-1;if(Math.abs(a)<q.len/2&&b<1.3&&b>0){const v=Math.hypot(me.vx-sn*q.now,me.vz-cs*q.now);if(v>17){q.near=W().clock+3;me.nos=Math.min(1,me.nos+.07);Sound.whoosh?.();if(!q.park)Tricks.close(v,b)}}}
    }
    return res;
  }

  /* ================= PEOPLE ================= */
  /* on the pavement round every block of the city, along the water, and at the shelters */
  function crowd(){
    if(folk)return;folk=[];const M=[11,9,6,4][ECO],who=(o,k)=>folk.push({id:folk.length,ox:0,oz:0,hop:0,c:SHIRT[(folk.length*k)%SHIRT.length],k:rnd(folk.length,5,431),...o});
    for(let a=-3;a<3;a++)for(let b=-3;b<3;b++)for(let k=0;k<M;k++){const id=folk.length;who({x:a*BLOCK+BLOCK/2,z:b*BLOCK+BLOCK/2,at:(k+rnd(id,1,431)*.8)*ROUND/M,v:(rnd(id,2,431)<.5?-1:1)*(1.15+rnd(id,3,431)*.6),in:(rnd(id,4,431)-.5)*2.2},1)}
    for(const [road,a,b,e,off,gap] of STROLL){const r=Land.by[road],len=b-a,n=Math.floor(len/gap/(1+ECO*.5));for(let k=0;k<n;k++){const id=folk.length;who({r,a,len,e,off:off+rnd(id,4,431)*1.6,at:(k+rnd(id,1,431)*.8)*len*2/n,v:1.1+rnd(id,3,431)*.6},1)}}
    for(const s of stops){const n=1+Math.floor(rnd(s.id,6,431)*3);for(let k=0;k<n;k++){const id=folk.length,q=(k-(n-1)/2)*1.25,f=.35+rnd(id,8,431)*.5;who({x:s.x+s.tx*q+Math.sin(s.yaw)*f,z:s.z+s.tz*q+Math.cos(s.yaw)*f,y:s.y+.06,face:s.yaw+Math.PI+(rnd(id,7,431)-.5)*1.2,v:0},3)}}
  }
  /* walks by the water: road, from, to, which side, metres from the edge of the road, metres between two people */
  const STROLL=[['ring',7930,8680,1,2.1,16],['bay',980,1620,-1,2.1,20],['village',120,600,1,1.4,34]];
  function step(p,t){
    if(!p.v){p.px=p.x;p.pz=p.z;p.py=p.y;p.yaw=p.face;return}
    if(p.r){const u=wrap(p.at+p.v*t,p.len*2),back=u>p.len,o=along(p.r,p.r.L,p.a+(back?2*p.len-u:u),p.e*(p.r.w/2+p.off));p.px=o.x;p.pz=o.z;p.py=W().floorAt(o.x,o.z,o.y+1).y;p.yaw=back?Math.atan2(o.tx,o.tz):Math.atan2(-o.tx,-o.tz);return}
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
      if(!W().sees(p.px+p.ox,y+1,p.pz+p.oz,1.2))continue;
      put(body,n,p.px+p.ox,y,p.pz+p.oz,off?Math.atan2(me.x-p.px,me.z-p.pz)+Math.PI:p.yaw,0,.92+p.k*.16,p.c);body.gait.setXY(n,p.k*TAU*7,p.v&&!off?Math.abs(p.v)*5.2:flee?16:0);n++}
    body.mesh.count=n;body.mesh.visible=n>0;body.mesh.instanceMatrix.needsUpdate=body.gait.needsUpdate=true;if(body.mesh.instanceColor)body.mesh.instanceColor.needsUpdate=true;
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
    if(ECO>1){for(const e of[-1,1]){b(e*.1,.1,0,.15,.78,.17,e,2,{top:1.1});b(e*.1,0,-.05,.16,.12,.28,e,5);b(e*.29,.8,0,.11,.58,.13,-e*2,1)}
      b(0,.84,0,.42,.56,.24,0,1,{top:1.12});b(0,1.4,0,.13,.1,.13,0,3);b(0,1.48,0,.23,.27,.24,0,3);b(0,1.66,.03,.27,.14,.27,0,4,{top:.8});b(0,1.52,.1,.26,.18,.08,0,4);return}
    /* round limbs: rings of x, y, z, half as wide, half as deep, one above the other */
    const N=ECO?6:8,limb=(R,sw,c)=>{const uv=[sw,c,sw,c,sw,c,sw,c];for(let i=0;i<R.length-1;i++)for(let j=0;j<N;j++){const at=(r,k)=>{const a=(k+.5)/N*TAU;return [r[0]+Math.sin(a)*r[3],r[1],r[2]+Math.cos(a)*r[4]]};S.quad(at(R[i],j),at(R[i],j+1),at(R[i+1],j+1),at(R[i+1],j),'#ffffff',uv)}},
      ball=(x,y,z,a,h2,d,c,sw=0,lo=-1,n=4)=>{const R=[];for(let i=0;i<=n;i++){const v=lo+(1-lo)*i/n,k=Math.sqrt(Math.max(0,1-v*v))+.02;R.push([x,y+v*h2,z,a*k,d*k])}limb(R,sw,c)};
    for(const e of[-1,1]){
      limb([[e*.095,.06,.01,.055,.062],[e*.1,.30,.005,.066,.076],[e*.1,.47,-.012,.07,.078],[e*.092,.72,0,.09,.105],[e*.08,.90,0,.092,.11]],e,2);b(e*.095,0,-.045,.10,.085,.27,e,5,{top:.86});
      limb([[e*.285,.86,-.02,.036,.04],[e*.272,1.12,.012,.047,.05],[e*.235,1.34,0,.062,.068],[e*.185,1.43,0,.045,.055]],-e*2,1);ball(e*.288,.82,-.026,.038,.062,.045,3,-e*2,-1,3)}
    limb([[0,.80,0,.17,.118],[0,.98,0,.162,.108],[0,1.20,-.006,.198,.126],[0,1.36,0,.205,.115],[0,1.45,.004,.11,.075],[0,1.47,.004,.05,.05]],0,1);
    limb([[0,1.42,.01,.05,.052],[0,1.54,0,.047,.052]],0,3);ball(0,1.625,-.012,.088,.122,.104,3,0,-1,5);ball(0,1.645,.012,.101,.126,.114,4,0,.12,3);ball(0,1.62,.045,.092,.115,.08,4,0,-.55,4);
  }
  /* many of one shape at once. All cars share one paint and all people another, so that the chip does not have to be told about the light again for each kind */
  let skins=[];
  function skin(foot){
    if(skins[foot?1:0])return skins[foot?1:0];const m=skins[foot?1:0]=W().surface();m.side=2;let v=m.vertexShader.replace('modelMatrix*vec4(position,1.)','modelMatrix*instanceMatrix*vec4(P0,1.)').replace('mat3(modelMatrix)*normal','mat3(instanceMatrix)*normal').replace('c=color.rgb;','c=color.rgb;vec3 P0=position;'+(foot?`
      float s=aux.y,q=s==0.?0.:(abs(s)>1.5?1.34:.86);if(s!=0.){float a=sin(time*gait.y+gait.x)*sign(s)*(gait.y>0.?.62:0.)*max(0.,q-P0.y);P0.z+=a;P0.y+=abs(a)*.12;}
      vec3 I=instanceColor;float h=fract(gait.x*.731),h3=fract(gait.x*2.17);if(aux.z<1.5&&aux.z>.5)c*=I;else if(aux.z<2.5&&aux.z>1.5)c*=mix(mix(vec3(.16,.2,.32),vec3(.13,.14,.16),step(.4,h)),vec3(.5,.44,.36),step(.78,h));else if(aux.z<3.5&&aux.z>2.5)c*=mix(mix(vec3(.96,.78,.65),vec3(.78,.54,.39),step(.45,h3)),vec3(.42,.27,.19),step(.75,h3));else if(aux.z<4.5&&aux.z>3.5)c*=mix(mix(vec3(.14,.1,.09),vec3(.42,.26,.14),step(.45,h)),vec3(.86,.7,.36),step(.8,h));else if(aux.z>4.5)c*=.1;`
      :'if(aux.z>.5&&aux.x>3.5&&aux.x<4.5)c*=instanceColor;'));
    if(foot)v='attribute vec2 gait;uniform float time;'+v;m.vertexShader=v;return m;
  }
  function many(geo,max,foot){
    const mesh=new T.InstancedMesh(geo,skin(foot),max);mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,new T.Color(1,1,1));const o={mesh,max};if(foot){o.gait=new T.InstancedBufferAttribute(new Float32Array(max*2),2);geo.setAttribute('gait',o.gait)}W().scene.add(mesh);return o;
  }
  let M,Q,E,P,Z,C;const hues=new Map();
  function put(o,i,x,y,z,yaw,pitch,k,c,roll=0){E.set(pitch,yaw,roll,'YXZ');M.compose(P.set(x,y,z),Q.setFromEuler(E),Z.setScalar(k));o.mesh.setMatrixAt(i,M);let q=hues.get(c);if(!q){const v=hex(c);hues.set(c,q=[v[0]/255,v[1]/255,v[2]/255])}C.r=q[0];C.g=q[1];C.b=q[2];o.mesh.setColorAt(i,C)}

  /* ================= ON AND OFF ================= */
  function begin(){
    T=W().T;skins=[];M=new T.Matrix4;Q=new T.Quaternion;E=new T.Euler;P=new T.Vector3;Z=new T.Vector3;C=new T.Color;on=true;quiet=false;active.clear();walkers=[];beat=0;busyT=0;most=[58,48,30,18][ECO];crowd();
    /* close by the real models, from a distance their simple version, far away a few flat sides */
    const S=W().Shape(4096),made=new Map(),of=(id,lev)=>{const k=id+lev;if(!made.has(k))made.set(k,W().plain(id,lev));else{const g=made.get(k)?.clone();return g}return made.get(k)};
    for(const t in TYPE){const id=TYPE[t][5],big=BIG[t];if(!big){S.clear();car(S,t);far[t]=many(S.done(),20)}
      const m=of(id,2);if(m)mid[t]=many(m,big?10:ECO>1?5:9);if(ECO<2){const g=of(id,1);if(g)near[t]=many(g,big?2:5)}}
    S.clear();person(S);body=many(S.done(),[90,70,46,26][ECO],true);
  }
  const all=()=>[...Object.values(near),...Object.values(mid),...Object.values(far)];
  function end(){if(!on)return;on=false;for(const o of[...all(),body])if(o){o.mesh.removeFromParent();o.mesh.geometry.dispose();o.mesh.material.dispose();o.mesh.dispose()}near={};mid={};far={};body=null;active.clear();walkers=[]}
  const SEE=[[30,150],[24,110],[0,62],[0,44]][ECO];
  function frame(dt,me,pals){
    if(!on)return;beat++;const off=Island.busy;if(off!=calmNow){calmNow=off;busyT=0;active.clear();for(const o of[...all(),body])o.mesh.visible=!off}
    if(off)return;const jump=!busyT||Math.abs(me.x-last[0])+Math.abs(me.z-last[1])>50;last=[me.x,me.z];busyT+=dt;const t=clockNow();if(jump||beat%24==1)gather(me,jump);for(const q of active.values())drive(q,dt,t,me,pals);
    const n={},f={},m={};const eye=W().eye,rx=Math.cos(me.yaw),rz=-Math.sin(me.yaw);
    /* a bus between the camera and your car would hide everything, so it is left out for that moment */
    const inside=q=>{const s=-Math.sin(q.yaw),c=-Math.cos(q.yaw),L=q.len/2+.6,B=q.w/2+.6,top=q.y+q.hi+.3;for(let e=-1;e<2;e++)for(let i=0;i<9;i++){const k=i/10,x=eye.x+(me.x+rx*e-eye.x)*k-q.x,z=eye.z+(me.z+rz*e-eye.z)*k-q.z;if(Math.abs(x*s+z*c)<L&&Math.abs(x*-c+z*s)<B&&eye.y+(me.y+.9-eye.y)*k<top)return true}return false};
    for(const q of active.values()){if(!W().sees(q.x,q.y,q.z,q.len/2+1)||q.far<20&&inside(q))continue;const big=BIG[q.t]?1.7:1;let o,k;
      if(near[q.t]&&q.far<SEE[0]*big&&(n[q.t]||0)<near[q.t].max){o=near[q.t];k=n}else if(mid[q.t]&&(q.far<SEE[1]*big||!far[q.t])&&(m[q.t]||0)<mid[q.t].max){o=mid[q.t];k=m}else{o=far[q.t];k=f}
      if(!o)continue;const i=k[q.t]=(k[q.t]||0)+1;if(i>o.max)continue;put(o,i-1,q.x,q.y+q.hop*.5,q.z,q.yaw,Math.atan(q.up)+q.hop*.08,1,q.c.c,q.hit?clamp(q.hit.w*.05,-.2,.2):0)}
    for(const [l,k] of[[far,f],[mid,m],[near,n]])for(const i in l){const o=l[i].mesh;o.count=Math.min(l[i].max,k[i]||0);o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}}
    walk(dt,me,pals);
  }
  /* takes a car out of the traffic, because somebody else drives it from here on */
  const take=q=>active.delete(q.id);
  /* no cars on the roads during a race: quiet */
  return {plan,begin,end,frame,meet,along,person,many,put:(...a)=>put(...a),take,TYPE,get cars(){return active.values()},get stops(){return stops},get quiet(){return quiet},set quiet(v){quiet=v;if(v)active.clear()},test:{spot,get lanes(){return lanes},get active(){return active},get walkers(){return walkers},due,clockNow,TYPE,parked}};
})();
