/* THE ROAD ON THE CHIP: the land, the road and everything beside it never change, so each piece of 16 metres is worked out once, sent to the
   graphics chip and kept there until you have driven past it. A frame then only has to say where the road bends now. Traffic works the same way:
   one shape for each model. Used only when the painter (gl.js) is on; otherwise world.js and lite.js draw the road. */
'use strict';
const Track=(()=>{
  const N=4,NEAR=96,PATHS=new Float32Array(GPU.PATH*2),CH=new Float32Array(8),SUN=[0,0,0,1],TUNHAZE=[74,58,50],BASE={x:0,z:0};
  let pieces=new Map(),state='',job=null,W1=null,epoch=0;
  /* kinds of surface, as the program on the chip knows them */
  const THING=0,LAND=1,SEA=2,TAR=3,LIGHT=4,TLAND=5,TTHING=6,TLIGHT=7, SWAY=1,TIDE=2,SPARK=3,GLINT=4;
  const wiggle=z=>.27*sin(z/23)+.18*sin(z/9.1+2)+.55*sin(z/170),sideAt=(a,m,n,hz)=>a.map(([x,y,k,ax,ay])=>[0,0,m*(x+ax*n),y-k*hz+ay*n]);
  function section(z){const w=where(z,EASE),n=wiggle(z),hz=hill(z);return {w,L:sideAt(w.d.L,-1,n,hz),R:sideAt(w.d.R,1,n,hz)}}
  const LAP_=.03;                                        /* every strip reaches a hair under the one behind it, so no gap can open between them */

  /* ---------- the ground from strip i0 to i1 (one strip nearby, four at once far away) ---------- */
  function ground(o,i0,i1,near,base){
    const z0=i0*SEG,za=z0-base,zb=i1*SEG-base+LAP_,A=section(z0),B=section(i1*SEG),{w}=A,d=w.d,tun=inTunnel(z0),land=tun?TLAND:LAND,alt=near?(i0>>1)&1:.5,seaY=[A.L[0][3],A.R[0][3]];
    const flat=(l,r,c,k=0)=>{o.colour(c,k);o.quad([l,0,za],[r,0,za],[r,0,zb],[l,0,zb])},tar=(l,r,k)=>{if(tun){o.kind(TLAND);flat(l,r,d.road,k)}else{o.kind(TAR);o.colour(d.road);o.quad([l,0,za],[r,0,za],[r,0,zb],[l,0,zb],0,round(k*1000))}};
    if(tun){
      const c5=['#8b8f95','#5f636c','#42454f','#575b64','#7d8187'];o.kind(TLAND);
      c5.forEach((c,j)=>{o.colour(hex(c),(alt*2-1)*.05);const [a,b]=[TUBE[j],TUBE[j+1]];o.quad([a[0],a[1],za],[b[0],b[1],za],[b[0],b[1],zb],[a[0],a[1],zb])});
      o.colour(hex('#c9ccd0'));for(const m of[-1,1])o.quad([m*9.35,1.1,za],[m*9.35,1.7,za],[m*9.35,1.7,zb],[m*9.35,1.1,zb]);
      o.colour(hex('#ffd79a'),.1);for(let i=i0;i<i1;i++)if(i%3==0)for(const m of[-1,1]){const a=i*SEG-base,b=a+SEG;o.quad([m*8.4,8.9,a],[m*7.2,10.3,a],[m*7.2,10.3,b],[m*8.4,8.9,b])}
      flat(-9.4,9.4,hex('#6f7278'));
    }else{
      const rough=(hash(i0*1.7)-.5)*.12,pt=(q,j,z)=>[q[j][2],q[j][3],z];
      for(const [M,Q,c0,c1,c2,sea,m] of[[A.L,B.L,d.l0,d.l1,d.l2,d.sl,-1],[A.R,B.R,d.r0,d.r1,d.r2,d.sr,1]]){
        const band=(j,c,k,kind=LAND)=>{o.kind(kind);o.colour(c,k);o.quad(pt(M,j,za),pt(M,j+1,za),pt(Q,j+1,zb),pt(Q,j,zb))};
        if(sea>.5)band(0,c0,alt*.025,SEA);else band(0,c0,rough*.6);
        const y=M[0][3];
        if(sea>.6&&w.f==0)for(let j=0;j<3;j++){          /* sparkle */
          const i=i0,u=hash(i*3.3+j*17),k=w.id==HARBOUR?4:1,x=m*(24+u*u*240),l=(2+u*7)/k,ph=round((u*40%6.283)*1000),hi=round(.18*k*1000);
          o.kind(LAND,1,0,SPARK);if(w.id==HARBOUR)o.colour(hex(NEON[(i+j)%3>=0?(i+j)%3:0]),-.1);else o.colour(d.line,-.02);
          const p=[[x,0],[x+l,0],[x+l*.8,hi],[x+l*.2,hi]];for(const q of[0,1,2,0,2,3])o.v(p[q][0],y,za,ph,p[q][1])}
        if(sea>.6&&w.f<.5){                              /* the sun's reflection */
          o.kind(LAND,0,w.id==COAST?0:w.id==BRIDGE?1:2,GLINT);o.colour(w.id==BRIDGE?[255,226,150]:d.sun);
          for(let j=0;j<(near?4:6);j++){const s=floor(hash(i0*7.7+j*3.1)*32000);for(const q of[0,1,2,0,2,3])o.v(M[1][2],y,za,s,q+j*4)}}
        if(d.strata>.5){
          const T=[0,.16,.3,.52,.68,1],K=[.12,-.14,.05,-.2,.02],S2=(q,u,z)=>[q[1][2]+(q[2][2]-q[1][2])*u,q[1][3]+(q[2][3]-q[1][3])*u,z];o.kind(LAND);
          for(let j=0;j<5;j++){o.colour(c1,K[j]+rough);o.quad(S2(M,T[j],za),S2(M,T[j+1],za),S2(Q,T[j+1],zb),S2(Q,T[j],zb))}
        }else band(1,c1,sea>.5?0:rough);
        o.kind(LAND);o.colour(c2,alt*.03);o.quad(pt(M,2,za),[m*EDGE,0,za],[m*EDGE,0,zb],pt(Q,2,zb));
        if(w.id==COAST&&w.f==0&&m<0){                    /* waves on the beach */
          const ph=z=>round((z/14%6.283)*1000),p=[ph(z0),ph(i1*SEG)],e=(q,x,z,k,mv)=>o.v(q[1][2]+x,q[1][3],z,p[k],mv?-800:0),rib=(a,am,b,bm)=>{e(M,a,za,0,am);e(M,b,za,0,bm);e(Q,b,zb,1,bm);e(M,a,za,0,am);e(Q,b,zb,1,bm);e(Q,a,zb,1,am)};
          o.kind(LAND,0,0,TIDE);o.colour([255,255,255,.75]);rib(-1.2,1,.7,0);o.colour([130,215,210,.45]);rib(-6.2,1,-1.2,1)}
      }
    }
    /* tarmac and markings */
    tar(-EDGE,EDGE,.2);tar(-6.95,6.95,alt*.035);
    for(const l of LANES)for(const m of[-.92,.92])tar(l+m-.3,l+m+.3,-.06);
    if(near){const p=hash(i0*.37+3);if(!tun&&p>.93){const x=LANES[floor(p*997)%3]+(hash(i0)-.5);tar(x-.9,x+.9,-.13)}
      if(i0%3==1){o.kind(land,0);for(const x of[-2.15,2.15]){o.colour(hex(ROAD.two&&x<0?'#ffcf4a':d.night>.5||tun?'#fff3c4':'#dfe3e8'));o.box(x,.0175,za,.07,.0315)}}}
    /* lamps and neon light the road */
    if(tun||d.night>.6&&w.id!=DESERT){
      const wash=(c,f)=>{for(let i=i0;i<i1;i++){const a=i*SEG,p=f(a),q=f(a+SEG);if(p<.004&&q<.004)continue;const u=a-base,v=u+SEG+(i==i1-1?LAP_:0);o.kind(tun?TLIGHT:LIGHT,0);
        const P0=()=>o.colour(c,0,p),P1=()=>o.colour(c,0,q);P0();o.v(-EDGE,0,u);o.v(EDGE,0,u);P1();o.v(EDGE,0,v);P0();o.v(-EDGE,0,u);P1();o.v(EDGE,0,v);o.v(-EDGE,0,v)}},warm=[255,205,130];
      if(tun)wash(warm,v=>.05+.13*(.5+.5*cos(v/12*2*PI)));
      else{wash(warm,v=>.17*(.5+.5*cos((v-(w.id==HARBOUR?16:0))/32*2*PI))**2);
        if(w.id==HARBOUR&&w.f<.5)for(const [c,n] of[[[255,95,168],1],[[69,208,255],-1]])wash(c,v=>{const u=(((v-START[ROUTE.indexOf(HARBOUR)]+100)%200)+200)%200-100,k=u*n;return k<0&&k>-60?.24*(1+k/60)**2:k>=0&&k<16?.24*(1-k/16)**2:0})}
    }
    o.kind(land);o.colour(d.line);for(let i=i0;i<i1;i++)if(i%3==0)for(const x of ROAD.two?[2.15]:[-2.15,2.15])o.line(x,i*SEG-base,i*SEG-base+SEG+LAP_,.1);
    if(ROAD.two){o.colour(hex('#ffc72e'));for(const x of[-2.33,-1.97])o.line(x,za,zb,.09)}
    o.colour(d.line);for(const x of[-6.6,6.6])o.line(x,za,zb,.08);
    if(!tun)for(const [on,m] of[[d.rl,-1],[d.rr,1]])if(on>.5){
      if(near&&i0%2==0){o.colour(d.rail,-.35);o.box(m*(EDGE+.04),.375,za,.08,.375)}
      o.colour(d.rail);const x=m*EDGE;o.quad([x,.5,za],[x,.92,za],[x,.92,zb],[x,.5,zb])}
  }

  /* ---------- what stands beside strip i: the painters in world.js are watched while they draw it, and the shapes are kept ---------- */
  function scenery(o,i,near,base){
    const z=i*SEG,tun=inTunnel(z),A=section(z);if(tun&&inTunnel(z-SEG))return null;
    const r=GPU.record({S:near?100:2.75,near},r=>{DEEP=false;r.z0=z;roadside(recorder(i,z,A,r),tun);r.deep=DEEP});
    if(!r.list.length)return r.live;
    GPU.keep(r,o,z-base,(s,c)=>{o.kind(tun?TTHING:THING,c.hz?1:0,s.ch,s.sway?s.sway[0]:0);o.colour(c,0,s.al)},false);return r.live;
  }
  /* the painter's tools while it is being watched: same as easel() in world.js, but nothing is hazy, small or off the screen */
  function recorder(i,z,A,r){
    const a=[0,0,r.S],col=(c,k=0)=>{const v=k?[min(255,c[0]*(1+k)),min(255,c[1]*(1+k)),min(255,c[2]*(1+k))]:[c[0],c[1],c[2]];v.hz=1;return v},hx=(h,k)=>col(hex(h),k);
    return easel(i,z,a,A,A.w,hx,col,1,r);
  }

  /* ---------- pieces ---------- */
  /* a piece keeps, for each of its strips from far to near, where its ground and its scenery begin */
  function start(q,near){return {q,near,k:N-1,at:new Int32Array(N*2+1),live:[null,null,null,null],n:0}}
  function step(b){                                      /* does one strip; true when the piece is finished */
    const base=b.q*N*SEG,o=W1;if(b.k==N-1){o.clear();epoch=GPU.epoch;if(!b.near){const T=inTunnel(base);b.one=true;const id=where(base,EASE).id;for(let k=1;k<N;k++)if(inTunnel(base+k*SEG)!=T||where(base+k*SEG,EASE).id!=id)b.one=false}}
    const k=b.k,s=(N-1-k)*2;b.at[s]=o.n;
    if(b.near||!b.one)ground(o,b.q*N+k,b.q*N+k+1,b.near,base);else if(k==N-1)ground(o,b.q*N,b.q*N+N,false,base);
    b.at[s+1]=o.n;const l=scenery(o,b.q*N+k,b.near,base);b.live[k]=l&&l.length?l:null;b.at[N*2]=o.n;
    if(GPU.epoch!==epoch){b.k=N-1;return false}          /* the picture sheet was wiped halfway: start this piece again */
    return --b.k<0;
  }
  function finish(b){const old=pieces.get(b.q);b.mesh=GPU.mesh(W1,old?.mesh);if(old)old.mesh=null;pieces.set(b.q,b)}
  function whole(q,near){const b=start(q,near);job=null;while(!step(b));finish(b);return b}
  function wipe(){for(const p of pieces.values())if(p.mesh)GPU.dropMesh(p.mesh);pieces.clear();job=null}
  GPU.onReset.push(chip=>{if(chip){pieces.clear();job=null}else wipe();shapes.clear();coming1='';now=null});
  /* what the pieces depend on besides the place */
  const stateNow=()=>[ROUTE.join(),ROAD.two?1:0,CAM.show?1:0,GPU.gen,GPU.epoch,Holiday.id].join('/');
  /* builds a little of what is needed next: first a closer look at what is coming near, then what is about to appear on the horizon */
  let last=0;
  function prepare(ms){
    if(!GPU.on||GPU.lost)return;const end=performance.now()+ms,n0=floor(cz/SEG),q0=n0>>2;W1||(W1=GPU.writer(6000));
    do{
      if(!job){
        const near=q0+ceil_(NEAR/(N*SEG)),far=q0+VIEW/N;
        for(let q=q0;q<=near&&!job;q++){const p=pieces.get(q);if(!p||!p.near)job=start(q,true)}
        for(let q=far;q<=far+1&&!job;q++)if(!pieces.has(q))job=start(q,false);
        if(!job){ahead(end);return}
      }
      if(step(job)){finish(job);job=null}
    }while(performance.now()<end);
  }
  const ceil_=Math.ceil;

  /* ================= ONE FRAME =================
     shows the road from the horizon towards you; after(i) lets the caller draw what drives on strip i */
  function view(n0){
    for(let j=0;j<GPU.PATH;j++){const z=max((n0+j)*SEG,cz+1.2),r=z-cz;PATHS[j*2]=bend(z)-b0-b1*r-cx;PATHS[j*2+1]=camY-(hill(z)-h0-h1*.7*r)}
    const b=k=>calm||sin(CLOCK*3+k)>0?1:0,X=-b1*F;CH[0]=1;CH[1]=b(0);CH[2]=b(2.1);CH[3]=b(4.2);CH[4]=calm||hash(floor(CLOCK*7)+3)>.04?1:0;CH[5]=calm||hash(floor(CLOCK*7)+31)>.04?1:0;CH[6]=1;CH[7]=(1-wx.fog)*(1-wx.dark)*clamp(1-wx.rain*3,0,1);
    SUN[0]=W*WORLDS[COAST].sx+X;SUN[1]=W*WORLDS[BRIDGE].sx+X;SUN[2]=W*WORLDS[HARBOUR].sx+X;SUN[3]=(W/390)**.5;const [sx,sy,m]=GPU.shift();
    GPU.look({path:PATHS,W,H,sx,sy,m,HOR,F,PR:sharp,sight:SIGHT*SEG,clock:calm?0:CLOCK%7200,hazeFog:wx.fog*.97,fadeFog:wx.fog*.92,rain:wx.rain,haze:S.low,low:TUNHAZE,mid:S.mid,sun:SUN,ch:CH});
  }
  function lay(n0,after){
    W1||(W1=GPU.writer(6000));const s=stateNow();if(s!==state){state=s;wipe()}
    view(n0);const near=CAM.hood?1.6:3;let q1=null,p=null;
    for(const [q,v] of pieces)if(q<(n0>>2)-1||q>(n0>>2)+VIEW/N+6){GPU.dropMesh(v.mesh);pieces.delete(q)}
    for(let j=VIEW-1;j>=0;j--){
      const i=n0+j,q=i>>2,k=i&3,z=i*SEG;if(q!==q1){q1=q;p=pieces.get(q)||whole(q,q*N*SEG-cz<NEAR);if(!p.near&&q*N*SEG-cz<NEAR*.55)p=whole(q,true)}
      const s=(N-1-k)*2,a=p.at[s],b=p.at[z-cz<near?s+1:s+2];if(b>a)GPU.chunk(p.mesh,a,b-a,q*N*SEG-cz,(q*N-n0)*SEG);
      const l=p.live[k],mark=ROAD.marks.get(i);if((l||mark)&&z-cz>=near){const o=easelAt(i,z);if(o){if(l)for(const f of l)f(o);if(mark)gantry(o,mark.bg,mark.ink,mark.text,false,mark.flag,mark.ic);g.globalAlpha=1}}
      after(i);
    }
  }

  /* ================= TRAFFIC ================= */
  const shapes=new Map();
  /* the soft shadow beneath: the same picture for all of them, lying on the road */
  function under(o,w,L){const s=GPU.shade,x0=-w/2-.36,x1=w/2+.56,z0=-.5,z1=L+.42,q=[[x0,z0,s.u0,s.v1],[x1,z0,s.u1,s.v1],[x1,z1,s.u1,s.v0],[x0,z1,s.u0,s.v0]];o.kind(128,0,0);o.colour([15,10,30,.62]);for(const i of[0,1,2,0,2,3,0,2,1,0,3,2]){const [x,z,u,v]=q[i];o.t=((v<<16)|u)>>>0;o.v(x,0,z)}o.t=GPU.white}
  /* one model as seen from one side, by day (0), at dusk (1) or in the dark (2) */
  const dim=()=>NITE>.4?2:NITE>.3?1:0,named=(id,turn,cop,taxi,far,night)=>id+turn+(cop?'c':taxi?'t':'')+night+(far?'f':'')+(Models.ready?'n':'');
  function model(id,turn,cop,taxi,far){
    const night=dim(),s=shapes.get(named(id,turn,cop,taxi,far,night));if(s)return s;const j=sculpt(W2||(W2=GPU.writer(4000)),id,turn,cop,taxi,far,night);let q;do q=j.next();while(!q.done);return q.value;
  }
  /* makes it, pausing now and then */
  function* sculpt(o,id,turn,cop,taxi,far,night){
    const m=(yield*Models.lowly(id,turn,cop))||lowCar(id,turn),w=m.W,key=named(id,turn,cop,taxi,far,night);let count=0;o.clear();
    const set=(c,k,paint,amb)=>{o.kind(min(255,round(k*127.5)),paint?1:0,amb?255:0);o.colour(paint?[255,255,255]:c)},both=(a,b,c,d)=>{o.quad(a,b,c,d);o.quad(a,d,c,b)};
    under(o,w,m.L);
    const grey=hex('#aab0b7'),tyre=hex('#141519');
    if(m.own);else if(turn==90)for(const [a,R] of[[m.zf,m.rf],[m.zr,m.rr]])for(const [k,cc] of[[1,0],[.66,1]]){cc?set(grey,.9,0,1):set(tyre,1);for(let i=1;i<13;i++){const p=t=>[a-w/2+cos(t/14*2*PI)*R*k,R+sin(t/14*2*PI)*R*k,-.01-cc*.015];o.v(...p(0));o.v(...p(i));o.v(...p(i+1))}}
    else for(const [a,R,hw=w/2] of[[m.zf,m.rf,m.xf],[m.zr,m.rr,m.xr]]){
      set(hex('#121317'),1);for(const e of[-1,1])both([e*(hw-.02),0,a-R*.8],[e*(hw-m.tw),0,a-R*.8],[e*(hw-m.tw),R*1.5,a-R*.6],[e*(hw-.02),R*1.5,a-R*.6]);
      if(!far)for(const e of[-1,1])for(const [k,cc] of[[1,0],[.66,1]]){cc?set(grey,.9,0,1):set(tyre,1);for(let i=1;i<11;i++){const p=t=>[e*(hw-.01+cc*.015),R+sin(t/12*2*PI)*R*k,a+cos(t/12*2*PI)*R*k],b=e>0?[0,i,i+1]:[0,i+1,i];for(const q of b)o.v(...p(q))}}}
    const inks={};for(const f of m.faces){
      if(++count%60==0)yield;if(far&&f.a<(f.v.length<4?.0016:.02))continue;const v=f.v;
      if(v.length<4){                                     /* the Blender models: every corner has its own light */
        const n=f.mat+(f.mid&&cop?1:0),[body,glow,c]=inks[n]??=[f.mat=='paint',f.mat=='tail'||f.mat=='led'||f.mat=='sign'||((f.mat=='bulb'||f.mat=='lit')&&night),f.mat=='paint'?cop?hex(f.mid?'#f4f6f8':'#20252e'):[255,255,255]:f.mat=='tail'?hex(night>1?'#ff4336':LOWCOL.tail):f.mat=='led'||f.mat=='bulb'?[255,255,255]:f.mat=='lit'&&night?[255,223,160]:hex(LOWCOL[f.mat]||'#15171b')],coat=body&&!cop?1:0;
        o.colour(c);for(let e=0;e<3;e++){o.kind(glow?128:min(255,round((f.k[e]+(body?0:.1))*127.5)),coat,glow?0:255,round(f.up*1020));o.v(v[e][0],v[e][1],v[e][2])}continue}
      if(f.mat=='paint')cop?set(hex(f.mid?'#f4f6f8':'#20252e'),f.k,0,1):set(0,f.k,1,1);
      else if(f.mat=='tail')set(hex(night>1?'#ff4336':LOWCOL.tail),1);else if(f.mat=='drl'||f.mat=='head'&&night)set([255,255,255],1);else set(hex(LOWCOL[f.mat]||'#222222'),f.k+.15,0,1);
      o.quad(v[0],v[1],v[2],v[3]);
    }
    if(taxi){const c=hex('#fff3c4'),z=m.L*.45,q=(k,...p)=>{set(c,k,0,1);o.quad(...p)};q(.86,[-.4,1.42,z+.35],[-.4,1.42,z],[-.4,1.7,z],[-.4,1.7,z+.35]);q(.62,[.4,1.42,z],[.4,1.42,z+.35],[.4,1.7,z+.35],[.4,1.7,z]);q(1.12,[-.4,1.7,z],[.4,1.7,z],[.4,1.7,z+.35],[-.4,1.7,z+.35]);q(.8,[-.4,1.42,z],[.4,1.42,z],[.4,1.7,z],[-.4,1.7,z])}
    const mesh=GPU.mesh(o);mesh.deep=!!m.faces[0]?.v&&m.faces[0].v.length<4;return hold(key,mesh,m);
  }
  let W2=null,W3=null;
  function hold(key,mesh,m){const had=shapes.get(key);if(had){GPU.dropMesh(mesh);return had}if(shapes.size>220){const [k,s]=shapes.entries().next().value;shapes.delete(k);GPU.dropMesh(s.mesh)}const s={mesh,m};shapes.set(key,s);return s}
  /* vans, trucks and buses: watched once while world.js draws them, like the scenery */
  function lorry(c){
    const night=(NITE>.4?2:0)+(NITE>.6?1:0),key=c.t+c.c+(c.rig?'':night);let s=shapes.get(key);if(s)return s;const o=W2||(W2=GPU.writer(4000));o.clear();
    const r=GPU.record({S:100,near:true},r=>{r.z0=0;r.deep=true;(c.rig?Rigs.body:lorryBody)({rig:c.rig,t:c.t,c:c.c,w:c.w,l:c.l,x:0,z:0})});
    under(o,c.w,c.l);GPU.keep(r,o,0,(s,q)=>{o.kind(q.k==null?128:min(255,round(q.k*127.5)),0,q.k==null?0:255);o.colour(q,0,s.al)},true);const mesh=GPU.mesh(o);mesh.deep=!!c.rig;return hold(key,mesh,null);
  }
  const placeAt=(x,z)=>[bend(z)-b0-b1*(z-cz)+x-cx,camY-(hill(z)-h0-h1*.7*(z-cz))];
  /* skew and hop: how far a car that was hit has been knocked round, and how high it is off the road */
  function car(mesh,x,z,L,al,paint,skew=0,hop=0){const k=skew*L*.5,[oa,ya]=placeAt(x-k,z),[ob,yb]=placeAt(x+k,z+L);GPU.car(mesh,oa,ob,ya-hop,yb-hop*.4,z-cz,L,al,AMB,paint)}
  /* everything that may come by any moment is made a little at a time in quiet moments, on the road and in the menus, and not when it appears: the
     cars as they look in the light there is now, then the signs that take longest to paint, then the cars in the dark (every tunnel is dark), then the rest */
  let coming=[],coming1='',now=null;
  const KANJI='酒麺茶魚夜港歌灯市波';
  function ahead(end=0){
    if(!GPU.on||GPU.lost||!Models.ready)return false;const both=ROAD.two||U.view!='race',k=[dim(),both,GPU.gen,ROUTE.includes(HARBOUR)].join();
    if(k!==coming1){
      coming1=k;coming=[];const signs=()=>{for(const n in POWER)coming.push(()=>GPU.prime(n));if(ROUTE.includes(HARBOUR))for(const c of KANJI)coming.push(()=>GPU.prime('',c))};
      [...new Set([dim(),2,0,1])].reverse().forEach((n,i,all)=>{
        if(i==all.length-1)signs();
        for(const q of[['fjell',90,true,false],['meister',90,true,false],['fjell',0,true,false],['meister',0,true,false],['meister',0,false,true]])coming.push([...q,false,n],[...q,true,n]);
        for(const l of Object.values(LORRY))coming.push([l.id,0,false,false,false,n],[l.id,0,false,false,true,n]);
        for(const m of new Set(STREET))for(const t of both?[180,0]:[0])coming.push([m,t,false,false,false,n],[m,t,false,false,true,n])});
    }
    do{
      if(!now){let m;do m=coming.pop();while(m&&m.length&&shapes.has(named(...m)));if(!m)return false;if(!m.length)m();else now=sculpt(W3||(W3=GPU.writer(4000)),...m)}
      else if(now.next().done)now=null;
    }while(performance.now()<end);
    return true;
  }
  return {lay,prepare,ahead,car,model,lorry,wipe,get pieces(){return pieces},get shapes(){return shapes}};
})();
