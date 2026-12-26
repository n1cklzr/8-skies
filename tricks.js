/* TRICKS: what there is to do on the island, alone or with friends. Drifting for points, ramps with slow motion and distance records,
   fifty hidden treasures and speed cameras. Everything lies in the same place on every phone, so nothing has to be sent. */
'use strict';
const Tricks=(()=>{
  const KIND=[[7,1.9,14],[7,4.2,20],[7.6,11,42]],MOST=50,PRIZES={10:400,20:700,30:1000,40:1500},SECRET='monster',TAU=Math.PI*2;   /* ramps: width, height, length */
  const ramps=[],cams=[],chests=[],cells=new Map(),CELL=64,key=(a,b)=>(a+512)*4096+b+512;
  let fly=null,slow=1,slowT=0,swing=0,pot=0,mult=1,time=0,rest=0,links=0,gone=0,T=null,puffs=[],puffAt=0,marks=null,mark=0,last=[null,null],chest=null,box=null,back=new Map(),beat=0,near=null,side=[],tex=null;
  const W=()=>Island.inside,got=()=>Save.tr.length;

  /* ================= WHERE EVERYTHING LIES ================= */
  function plan({roads,regionAt,wild,roadsNear,rnd,HUB,CITY_R}){
    if(ramps.length)return;const add=(r,i,k)=>{const n=r.x.length,j=(i+Math.round(KIND[k][2]/10))%n,o=r.w/4+(r.street?.1:0),[w,H,L]=KIND[k],R={id:ramps.length,k,w:r.street?5.4:w,H,L,x:r.x[i]-r.tz[i]*o,z:r.z[i]+r.tx[i]*o,tx:r.tx[i],tz:r.tz[i],y:r.y[i],up:(r.y[j]-r.y[i])/L};
      ramps.push(R);for(let u=-8;u<=L+8;u+=8)for(const v of[-w,0,w]){const c=key(Math.floor((R.x+R.tx*u-R.tz*v)/CELL),Math.floor((R.z+R.tz*u+R.tx*v)/CELL)),l=cells.get(c);if(!l)cells.set(c,[R]);else if(!l.includes(R))l.push(R)}return R};
    /* how far a jump from here would leave the road, and whether it runs uphill */
    const odd=(r,i,far)=>{const n=r.x.length;let bad=0;for(let k=1;k<=far;k++){const j=i+k;if(!r.closed&&j>=n-3)return 1e9;const q=j%n;if(r.bridge[q])return 1e9;const dx=r.x[q]-r.x[i],dz=r.z[q]-r.z[i];bad=Math.max(bad,Math.abs(dx*-r.tz[i]+dz*r.tx[i])*.6+Math.max(0,r.y[q]-r.y[i])*1.6)}return bad};
    const open=roads.filter(r=>!r.street),clear=(l,x,z,d)=>l.every(q=>Math.hypot(q.x-x,q.z-z)>d);
    for(let w=0;w<8;w++){let b=null,s=60;for(const r of open)for(let i=8;i<r.x.length-8;i++){if(r.bridge[i]||regionAt(r.x[i],r.z[i])!=w||Math.max(Math.abs(r.x[i]),Math.abs(r.z[i]))<CITY_R+60)continue;const q=odd(r,i,24);if(q<s){s=q;b=[r,i]}}if(b)Object.assign(add(b[0],b[1],2),{world:w})}
    for(const r of open)for(let i=12;i<r.x.length-20;i+=7){if(!clear(ramps,r.x[i],r.z[i],430)||Math.max(Math.abs(r.x[i]),Math.abs(r.z[i]))<CITY_R)continue;const k=odd(r,i,12)<14?1:0;if(odd(r,i,k?12:7)<(k?14:9))add(r,i,k)}
    for(const r of roads)if(r.street)for(let i=12;i<r.x.length-14;i+=16)if(rnd(r.id,i,301)<.13&&clear(ramps,r.x[i],r.z[i],150))add(r,i,rnd(r.id,i,302)<.5?1:0);
    for(const r of open)for(let i=30;i<r.x.length-12;i+=9){if(!clear(cams,r.x[i],r.z[i],1300)||!clear(ramps,r.x[i],r.z[i],190))continue;cams.push({id:cams.length,x:r.x[i],z:r.z[i],y:r.y[i],tx:r.tx[i],tz:r.tz[i],w:r.w/2,world:regionAt(r.x[i],r.z[i])})}
    /* treasures: some in the back streets, the others off the road in every world */
    for(let t=0,n=0;n<7&&t<200;t++){const a=Math.floor(rnd(t,1,311)*6)-3,b=Math.floor(rnd(t,2,311)*6)-3,x=a*160+80+(rnd(t,3,311)<.5?-22.5:22.5),z=b*160+80+(rnd(t,4,311)<.5?-22.5:22.5);if(!clear(chests,x,z,230))continue;chests.push({id:chests.length,x,z,y:7.8});n++}
    for(let t=0;chests.length<MOST&&t<6000;t++){const w=t%8,a=rnd(t,5,311)*TAU,d=200+rnd(t,6,311)*1050,x=HUB[w][0]+Math.cos(a)*d,z=HUB[w][1]+Math.sin(a)*d;if(Math.max(Math.abs(x),Math.abs(z))<CITY_R+40||!clear(chests,x,z,t<3000?380:240))continue;const y=wild(x,z);if(y<3||y>150||Math.abs(wild(x+5,z)-y)+Math.abs(wild(x,z+5)-y)>2.4)continue;const f=roadsNear(x,z)[0];if(f?f.d<f.r.w/2+14:t%3)continue;chests.push({id:chests.length,x,z,y:null})}
  }
  /* the height of a ramp at a spot, or nothing */
  function ramp(x,z){
    const l=cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(!l)return null;
    for(const r of l){const dx=x-r.x,dz=z-r.z,u=dx*r.tx+dz*r.tz;if(u<0||u>r.L)continue;if(Math.abs(dx*-r.tz+dz*r.tx)>r.w/2)continue;return r.y+r.up*u+r.H*(u/r.L)**1.35}return null;
  }
  const keepClear=(x,z,d)=>chests.some(c=>Math.abs(c.x-x)<d+7&&Math.abs(c.z-z)<d+7);
  function build(S,ox,oz,size,fine){
    const inside=q=>q.x>=ox&&q.x<ox+size&&q.z>=oz&&q.z<oz+size;
    /* a ramp: dark steel with arrows pointing up, kerbs in red and white, closed sides, and a red light on each corner */
    for(const r of ramps){if(!inside(r))continue;const n=r.k>1?12:8,lift=fine?.02:.9,at=(u,v,y)=>[r.x+r.tx*u-r.tz*v-ox,y+lift,r.z+r.tz*u+r.tx*v-oz],Y=u=>r.y+r.up*u+r.H*(Math.max(0,u)/r.L)**1.35,h=r.w/2,top=(a,b,v,w,c,e)=>S.quad(at(a,v,Y(a)+e),at(a,w,Y(a)+e),at(b,w,Y(b)+e),at(b,v,Y(b)+e),c);
      for(let i=0;i<n;i++){const a=i/n*r.L,b=(i+1)/n*r.L,k=i%2?'#e8402f':'#f4f4f0';top(a,b,-h+.7,h-.7,i==n-1?'#e8402f':'#414955',0);top(a,b,-h,-h+.7,k,0);top(a,b,h-.7,h,k,0);
        for(const e of[-1,1]){const g=r.y+r.up*a-1,g2=r.y+r.up*b-1,p=[at(a,e*h,g),at(b,e*h,g2),at(b,e*h,Y(b)),at(a,e*h,Y(a))],q=[at(a,e*(h+.03),Y(a)-.45),at(b,e*(h+.03),Y(b)-.45),at(b,e*(h+.03),Y(b)),at(a,e*(h+.03),Y(a))];S.quad(...(e>0?p:[p[1],p[0],p[3],p[2]]),'#5b6675');S.quad(...(e>0?q:[q[1],q[0],q[3],q[2]]),k)}}
      if(fine)for(let a=r.L*.12;a<r.L*.8;a+=r.L*.23)for(let k=0;k<3;k++){const f=q=>a+q*r.L*.05,u0=f(k),u1=f(k+1),v0=h*.52*(1-k/3),v1=h*.52*(1-(k+1)/3);for(const e of[-1,1]){const p=[at(u0,e*v0,Y(u0)+.05),at(u0+r.L*.075,e*v0,Y(u0+r.L*.075)+.05),at(u1+r.L*.075,e*v1,Y(u1+r.L*.075)+.05),at(u1,e*v1,Y(u1)+.05)];S.quad(...(e>0?p:[p[3],p[2],p[1],p[0]]),'#ffcb05')}}
      S.quad(at(r.L,h,r.y+r.up*r.L-1),at(r.L,-h,r.y+r.up*r.L-1),at(r.L,-h,Y(r.L)),at(r.L,h,Y(r.L)),'#434c59');S.k=1;for(const e of[-1,1]){const p=at(r.L-.3,e*(h-.35),Y(r.L));S.box(p[0],p[1],p[2],.4,.5,.4,'#ff5a3c')}
      if(r.k>1)for(const e of[-1,1]){const p=at(0,e*(h+1.2),r.y);S.k=0;S.box(p[0],p[1],p[2],.35,7,.35,'#4a5160');S.k=1;S.box(p[0],p[1]+7,p[2],1.1,1.1,1.1,'#ffcb05')}S.k=0}
    for(const c of cams){if(!inside(c))continue;const q=c.w+1.6,x=c.x-c.tz*q-ox,z=c.z+c.tx*q-oz,yaw=Math.atan2(c.tx,c.tz);S.box(x,c.y-1,z,.28,5,.28,'#59606c',{yaw});S.box(x,c.y+3.9,z,1,1.3,1.1,'#ffcb05',{yaw});S.k=1;S.box(x-c.tx*.6,c.y+4.2,z-c.tz*.6,.6,.6,.2,'#e8f4ff',{yaw});S.k=0}
  }

  /* ================= POINTS AND PAY ================= */
  const put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function pay(c){c=Math.round(c);if(c>0){addCoins(c);addXp(c);put('icoins',num(Save.coins))}return c}
  function show(big,small,m,cls=''){const e=$('itrick');if(!e)return;e.className=cls;put('itb',big);put('its',small);put('itm',m>1?`×${m}`:'');$('itm').hidden=!(m>1);e.classList.add('live');gone=0}
  function flash(cls){const e=$('itrick');if(!e)return;e.className=cls;void e.offsetWidth;e.classList.add('out');gone=1.8}
  const record=(k,v)=>{const was=Save.rec[k]||0;if(v<=was)return false;Save.rec[k]=Math.round(v);return was>0};
  function bankDrift(){const p=Math.round(pot);pot=time=links=0;mult=1;if(p<150){const e=$('itrick');if(e&&!gone)e.className='';return}
    const c=pay(Math.sqrt(p)/3),best=record('drift',p);tally('drift',p);show(num(p),best?`Best drift ever! +${c}`:`Drift. +${c}`,1);flash(best?'best':'good');Sound[best?'good':'coin'](5);keep(1)}
  function hit(v){if(pot>150&&v<-6){pot=time=links=0;mult=1;show('Crash!','Drift lost',1);flash('bad')}else if(v<-6)pot=0}

  /* ================= JUMPS ================= */
  function takeOff(me){const r=onRamp(me);fly={x:me.x,z:me.z,t:0,r,h:me.y};if(r){const g=21,drop=r.H,t=(me.vy+Math.sqrt(me.vy**2+2*g*drop))/g;fly.long=t;if(t>1.15&&!Island.busy){slowT=.95;swing=Math.random()<.5?1:-1}Sound.whoosh?.()}}
  const onRamp=me=>{for(const r of cells.get(key(Math.floor(me.x/CELL),Math.floor(me.z/CELL)))||[]){const dx=me.x-r.x,dz=me.z-r.z,u=dx*r.tx+dz*r.tz;if(u>-2&&u<r.L+6&&Math.abs(dx*-r.tz+dz*r.tx)<r.w/2+2)return r}return null};
  function land(me,ok=true){const f=fly;fly=null;slowT=0;swing=0;if(!f)return;const d=Math.hypot(me.x-f.x,me.z-f.z);if(!ok||d<(f.r?14:32)||f.t<.5)return;
    let k=1;if(f.r){const was=back.get(f.r.id);k=was!=null&&W().clock-was<75?.25:1;back.set(f.r.id,W().clock)}
    const best=record('jump',d*10),c=pay(d*.2*k);tally('jump',Math.round(d));show(`${d.toFixed(1)} m`,best?`Longest jump ever! +${c}`:`Jump. +${c}`,1);flash(best?'best':'good');Sound[best?'good':'coin'](6);me.nos=Math.min(1,me.nos+d/400);keep(1)}

  /* ================= EVERY FRAME ================= */
  function pace1(){return slow}
  function frame(dt,me){
    beat++;if(slowT>0){slowT-=dt;slow+=((calm?.6:.32)-slow)*Math.min(1,dt*9)}else slow+=(1-slow)*Math.min(1,dt*5);
    if(fly)fly.t+=dt*slow;
    /* drifting: points grow with speed and angle, and faster the longer it lasts */
    const d=me.drift;if(d&&!Island.busy&&d.t>.25){if(rest<0){rest=0;if(pot>0)links++}rest=0;time+=dt;pot+=Math.hypot(me.vx,me.vz)*Math.min(1,d.beta)*12*mult*dt;mult=Math.min(6,1+Math.floor(time/2)+Math.min(2,links));if(pot>40)show(num(pot),'Drift',mult)}
    else if(pot>0){rest-=dt;if(rest<-1.5)bankDrift()}
    if(gone>0&&(gone-=dt)<=0){const e=$('itrick');if(e&&!pot)e.className=''}
    smoke(dt,me);treasure(dt,me);watch(me);
  }
  /* ---- smoke and tyre marks ---- */
  function wake(){const w=W();T=w.T;const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);tex=new T.CanvasTexture(c);
    puffs=Array.from({length:[40,30,20,12][ECO]},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.renderOrder=6;w.scene.add(s);return {s,t:1,k:1}});
    const n=160,geo=new T.BufferGeometry(),idx=[];geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*12),3));for(let i=0;i<n;i++)idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);geo.setIndex(idx);marks=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x0c0d10,transparent:true,opacity:.42,depthWrite:false,side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));marks.frustumCulled=false;marks.renderOrder=1;w.scene.add(marks);mark=0;last=[null,null];
    const S=w.Shape(512);S.box(0,0,0,1.7,.85,1.15,'#8a4f22');S.cone(0,.85,0,.01,.01,.01,3,'#8a4f22');S.box(0,.85,0,1.7,.42,1.15,'#a4622c',{top:.82});for(const x of[-.62,.62])S.box(x,-.01,0,.16,1.3,1.2,'#ffcb05',{top:.97});S.box(0,.62,.6,.36,.42,.1,'#ffe27a');
    chest=new T.Group();const b=new T.Mesh(S.done(),w.surface());b.material.side=2;b.scale.setScalar(1.25);const beam=new T.Mesh(new T.CylinderGeometry(.35,.7,60,10,1,true),new T.MeshBasicMaterial({color:0xffd35c,transparent:true,opacity:.2,side:2,depthWrite:false,blending:T.AdditiveBlending}));beam.position.y=30;chest.add(b,beam);chest.visible=false;w.scene.add(chest)}
  function puff(x,y,z,k,c){const p=puffs[puffAt=(puffAt+1)%puffs.length];if(!p)return;p.t=0;p.k=k;p.c=c?new T.Color(shimmer(c)):null;p.s.position.set(x+(Math.random()-.5)*.5,y+.35,z+(Math.random()-.5)*.5)}
  function smoke(dt,me){
    const lit=Math.min(1,.45+W().bright*.6);for(const p of puffs){if(p.t>=1){p.s.visible=false;continue}p.t+=dt*slow*1.15;p.s.visible=p.t<1;p.s.material.opacity=.7*(1-p.t)*p.k;p.c?p.s.material.color.setRGB(p.c.r*lit,p.c.g*lit,p.c.b*lit):p.s.material.color.setRGB(lit,lit,lit);p.s.scale.setScalar(1.3+p.t*4.6);p.s.position.y+=dt*slow*1.1}
    const every=puffs.length>25?2:3;
    const from=(o,c,mine)=>{const sn=-Math.sin(o.yaw),cs=-Math.cos(o.yaw),L=c.wb/2,w=c.W/2-.15;[-1,1].forEach((e,i)=>{const x=o.x-sn*L+cs*w*e,z=o.z-cs*L-sn*w*e;if(beat%every==i)puff(x,o.y,z,1,(mine?Save.gear:Net.who(o.id)?.gear)?.smoke);if(!mine)return;const y=W().floorAt(x,z).y+.05,h=.14,a=[x-cs*h,y,z+sn*h,x+cs*h,y,z-sn*h],l=last[i];if(l&&beat%2==0){const A=marks.geometry.attributes.position;A.array.set([...l,...a],mark*12);A.needsUpdate=true;mark=(mark+1)%160;last[i]=a}else if(!l)last[i]=a})};
    if(me.drift&&!me.air)from(me,me.c,1);else last=[null,null];
    for(const p of W().pals.values())if(p.car&&!p.fresh&&p.flags&8&&p.far<220)from(p,p.car.c)
  }
  /* ---- treasures ---- */
  function treasure(dt,me){
    if(!chest)return;if(beat%15==0||!near){near=null;let d=1e9;for(const c of chests){if(Save.tr.includes(c.id))continue;const q=Math.hypot(c.x-me.x,c.z-me.z);if(q<d){d=q;near=c}}if(near){near.d=d;near.y??=W().floorAt(near.x,near.z).y}}
    chest.visible=!!near&&near.d<420&&!Island.busy;if(!chest.visible)return;if(near.d<140)near.y=W().floorAt(near.x,near.z).y;const t=W().clock;chest.position.set(near.x,near.y+.25+Math.abs(Math.sin(t*2.6))*.35,near.z);chest.children[0].rotation.y=t*1.3;
    if(Math.hypot(near.x-me.x,near.z-me.z)<5&&Math.abs(near.y-me.y)<4)open(near)
  }
  function open(c){Save.tr.push(c.id);near=null;const n=got(),extra=PRIZES[n]||0,x=pay(40+extra);tally('chest');show(`${n} of ${MOST}`,extra?`Treasure ${n}! +${x}`:`Treasure! +${x}`,1);flash('best');Sound.cash();buzz(60);secret();keep(1)}
  /* all fifty found: the secret car */
  function secret(){if(got()<MOST||Save.own[SECRET]||!CAR[SECRET])return;Save.own[SECRET]=newCfg(CAR[SECRET]);cheer(`You found them all! The ${CAR[SECRET].name} is yours`)}
  /* ---- speed cameras ---- */
  function watch(me){
    for(const c of cams){const dx=me.x-c.x,dz=me.z-c.z;if(dx*dx+dz*dz>3600){side[c.id]=0;continue}const s=dx*c.tx+dz*c.tz>0?1:-1,was=side[c.id];side[c.id]=s;if(!was||was==s||Math.abs(dx*-c.tz+dz*c.tx)>c.w+2||me.air||Island.busy)continue;snap(c,Math.round(Math.hypot(me.vx,me.vz)*10))}
  }
  const bestOf=id=>{let b=null;for(const f of Social.list){const v=f.cams?.[id];if(v>0&&(!b||v>b.v))b={n:f.n,v}}return b};
  function snap(c,v){if(v<150)return;const was=Save.cams[c.id]||0,f=bestOf(c.id),say=q=>`${pace(q/10)} ${paceUnit()}`;let n=0;const e=$('iflash');if(e){e.classList.remove('on');void e.offsetWidth;if(!calm)e.classList.add('on')}Sound.tap();
    if(v>was){Save.cams[c.id]=v;n=(v-was)*.36/5;if(f&&was<=f.v&&v>f.v)n+=25;n=pay(Math.max(1,n));keep(1)}
    show(say(v),v>was?(f?v>f.v?`You beat ${f.n}! +${n}`:`Your best here. ${f.n}: ${say(f.v)}`:`${was?'Your best here':'Speed camera'}! +${n}`):`Speed camera. Best ${say(f&&f.v>was?f.v:was)}`,1);flash(v>was?'good':'');
  }

  /* ================= ON AND OFF ================= */
  function begin(b){fly=null;slow=1;slowT=pot=time=rest=links=gone=0;mult=1;side=[];near=null;back.clear();box=b;b.append(h('div',{id:'iflash'}),h('div',{id:'itrick','aria-live':'polite'},h('div',{},h('b',{id:'itb'}),h('i',{id:'itm'})),h('span',{id:'its'})));wake();secret();
    if(!Save.rec.drift&&Net.game.kind!='cops')setTimeout(()=>{if(box==b&&!pot)Island.note('Tap Brake in a bend to drift')},9000)}
  function end(){for(const p of puffs){p.s.removeFromParent();p.s.material.dispose()}tex?.dispose();for(const o of[marks,chest])if(o){o.removeFromParent();o.traverse(e=>{e.geometry?.dispose();e.material?.dispose()})}puffs=[];marks=chest=tex=null;if(pot>150)bankDrift();pot=0;box=null}
  /* the maps */
  function draw(q,at,k,big){if(Island.busy)return;const me=W().me;q.save();q.textAlign='center';q.textBaseline='middle';
    for(const r of ramps){if(r.k<2&&(big||r.k<1))continue;const [x,y]=at(r.x,r.z),s=big?9:r.k>1?11:7;q.save();q.translate(x,y);q.rotate(Math.atan2(r.tx,-r.tz));q.fillStyle='#ffcb05';q.strokeStyle='#14171c';q.lineWidth=big?3:3.500;q.beginPath();q.moveTo(-s*.7,s*.7);q.lineTo(0,-s*.8);q.lineTo(s*.7,s*.7);q.closePath();q.stroke();q.fill();q.restore()}
    for(const c of cams){const [x,y]=at(c.x,c.z),s=big?4:5;q.fillStyle='#14171c';q.fillRect(x-s-1.5,y-s-1.5,s*2+3,s*2+3);q.fillStyle=Save.cams[c.id]?'#7bd94a':'#e8f4ff';q.fillRect(x-s,y-s,s*2,s*2)}
    for(const c of chests){const f=Save.tr.includes(c.id);if(big?!f:f||Math.hypot(c.x-me.x,c.z-me.z)>430)continue;const [x,y]=at(c.x,c.z),s=big?5:9;q.fillStyle='#14171c';q.beginPath();q.arc(x,y,s+2,0,7);q.fill();q.fillStyle=f?'#b98d45':'#ffcb05';q.beginPath();q.arc(x,y,s,0,7);q.fill();if(!f){q.fillStyle='#14171c';q.font='900 14px Overpass,sans-serif';q.fillText('?',x,y+1)}}q.restore()}
  /* what you have done here, on the map page */
  const list=()=>h('ul',{class:'deeds'},[['chest','Treasures',`${got()} of ${MOST}`],['jump','Longest jump',Save.rec.jump?`${(Save.rec.jump/10).toFixed(1)} m`:'None yet'],['drift','Best drift',Save.rec.drift?num(Save.rec.drift):'None yet'],['cam','Speed cameras',`${Object.keys(Save.cams).length} of ${cams.length}`]].map(([i,t,v])=>h('li',{},picto(i),h('span',{},t),h('b',{},v))));
  return {plan,ramp,build,keepClear,frame,takeOff,land,hit,begin,end,draw,list,secret,get slow(){return slow},get swing(){return slowT>0?swing:0},test:{ramps,cams,chests}};
})();
