/* TRICKS: driving for points. Drifts, near misses, flights and smashed things add up to one score with a multiplier; whoever crashes loses it.
   Here are also the fifty hidden treasures, the forty-eight yellow boards, and smoke, dust and tyre marks.
   Everything lies in the same place on every phone, so nothing has to be sent. */
'use strict';
const Tricks=(()=>{
  const MOST=50,PRIZES={10:400,20:700,30:1000,40:1500},SECRET='monster',HOLD=3,TOP=8,MUD=['#8d9468','#e6d3a6','#c58a60','#ffffff','#eaf6ff'];
  let F=null,ramps=[],boards=null,fly=null,slow=1,slowT=0,swing=0,pot=0,mult=1,hold=0,links=0,drift=0,slide=0,word='',gone=0,T=null,puffs=[],puffAt=0,marks=null,mark=0,last=[null,null],chest=null,beam=null,wood=null,bits=[],box=null,beat=0,near=null,tex=null,chests=[];
  const W=()=>Island.inside,got=()=>Save.tr.length;
  /* the boards somebody has smashed: twenty-four in each number */
  const hasBoard=i=>(Save.st[i<24?'bo0':'bo1']||0)>>i%24&1,boardsGot=()=>{let n=0;for(let i=0;i<48;i++)n+=hasBoard(i);return n};

  function plan({spots}){if(F)return;F=spots.fun;chests=F.chests.map(([x,z],id)=>({id,x,z,y:null}))}
  /* which thing on the island is which board or ramp */
  function look(){
    if(boards)return;boards=new Map();const t=Land.things,name=i=>Land.data.models[t.m[i]];ramps=F.jumps.map(()=>-1);
    for(let i=0;i<t.n;i++){const n=name(i);if(n=='smash'){let b=0,d=1e9;F.boards.forEach(([x,z],k)=>{const q=Math.hypot(x-t.x[i],z-t.z[i]);if(q<d){d=q;b=k}});boards.set(i,b)}else if(n=='ramp'||n=='dirtramp'){let b=-1,d=14;F.jumps.forEach((j,k)=>{const q=Math.hypot(j[1]-t.x[i],j[3]-t.z[i]);if(q<d){d=q;b=k}});if(b>=0)ramps[b]=i}}
  }

  /* ================= POINTS AND PAY ================= */
  const put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function pay(c,x=1){c=Math.round(c);if(c>0){addCoins(c);addXp(c*x);put('icoins',num(Save.coins))}return c}
  function show(big,small,m,cls=''){const e=$('itrick');if(!e)return;if(!e.classList.contains('live')||e.dataset.c!=cls){e.className=cls;e.dataset.c=cls;e.classList.add('live')}put('itb',big);put('its',small);put('itm',m>1?`×${m}`:'');$('itm').hidden=!(m>1);gone=0}
  function flash(cls){const e=$('itrick');if(!e)return;e.className=cls;e.dataset.c='-';void e.offsetWidth;e.classList.add('out');gone=1.7}
  const record=(k,v)=>{const was=Save.rec[k]||0;if(v<=was)return false;Save.rec[k]=Math.round(v);return was>0};
  /* something worth points: it goes on top, and the next one counts more */
  function add(p,t,step=.5){if(Island.busy)return;pot+=p*Math.floor(mult);mult=Math.min(TOP,mult+step);hold=HOLD;links++;word=t;show(num(pot),t,Math.floor(mult))}
  function clearPot(){pot=drift=slide=links=hold=0;mult=1;word=''}
  function bank(){const p=Math.round(pot),d=Math.round(drift);if(p<150){clearPot();const e=$('itrick');if(e&&!gone)e.className='';return}
    const c=pay(Math.sqrt(p)/3),b=record('combo',p);if(d>150){record('drift',d);tally('drift',d)}Fun.did('combo',{p,d});show(num(p),b?`Best combo ever! +${c}`:`+${c} coins`,1);flash(b?'best':'good');Sound[b?'good':'coin'](5);clearPot();keep(1)}
  function hit(v){if(v>-6.5)return;if(pot>150){clearPot();show('Crash!','Points lost',1);flash('bad')}else clearPot()}
  /* a car missed by a hair */
  function close(v){const face=v>47;add(face?320:90+v*3,face?'Head-on!':'Close one!',face?1:.5)}
  /* v: how fast you ran into it, s: how firm it stands */
  function smash(i,s,v){
    if(boards?.has(i)){const id=boards.get(i),t=Land.things;Land.hide(i);if(!Island.busy)splinter(t.x[i],t.y[i]+1.6,t.z[i],W().me);if(hasBoard(id)||Island.busy)return true;Save.st[id<24?'bo0':'bo1']=(Save.st[id<24?'bo0':'bo1']||0)|1<<id%24;const n=boardsGot(),x=pay(30+(n%12==0?250:0));add(250,'Board smashed!',1);Island.note(n<48?`Yellow boards: ${n} of 48. +${x}`:`All 48 boards! +${x}`);Sound.good();buzz(50);Fun.did('board',{n});keep(1);return true}
    if(s>.02){add(s>.5?70:s>.1?30:12,s>.5?'Bang!':'Smash!',.25);Fun.wild(s>.4?1:.35)}return false;
  }

  /* ================= FLYING ================= */
  function takeOff(me){
    const v=Math.hypot(me.vx,me.vz)||1,ux=me.vx/v,uz=me.vz/v;let j=-1;if(F&&!Island.busy)F.jumps.forEach((q,i)=>{const s=Math.sin(q[4]),c=Math.cos(q[4]),x=me.x-q[1],z=me.z-q[3],a=x*s+z*c;if(a<8&&a>-(q[10]||13)&&Math.abs(x*c-z*s)<8&&Math.abs(me.y-q[2])<7&&s*ux+c*uz>.6)j=i});
    fly={x:me.x,z:me.z,t:0,j,h:me.y};
    /* how long will it take? A long flight begins slowly */
    let y=me.y,vy=me.vy,t=0;while(t<6){t+=.1;vy-=2.1;y+=vy*.1;if(y<=W().floorAt(me.x+me.vx*t,me.z+me.vz*t,y+1).y)break}fly.long=t;
    if(t>1.15&&(j>=0||me.deck||t>1.7)&&!Island.busy&&!Dash.on){slowT=.95;swing=Math.random()<.5?1:-1}if(t>.7)Sound.whoosh?.();
  }
  function land(me,ok=true){
    const f=fly;fly=null;slowT=0;swing=0;if(!f)return;const d=Math.hypot(me.x-f.x,me.z-f.z);if(!ok||d<12||f.t<.45||Island.busy)return;
    if(me.soil>=0)for(let k=0;k<5;k++)puff(me.x+(Math.random()-.5)*2.4,me.y,me.z+(Math.random()-.5)*2.4,.8,MUD[me.soil]||'#b98f63',1.5);me.nos=Math.min(1,me.nos+d/400);tally('jump',Math.round(d));const best=record('jump',d*10);
    if(d>20)add(d*7,`${d.toFixed(0)} m through the air`,1);if(f.j>=0)Fun.jumped(f.j,d);else if(best&&d>25){Island.note(`Longest jump ever: ${d.toFixed(1)} m`);Sound.good()}Fun.did('jump',{d,j:f.j});keep(1)}
  /* into the water */
  function splash(me){clearPot();for(let k=0;k<12;k++)puff(me.x+(Math.random()-.5)*4,me.y+.4,me.z+(Math.random()-.5)*4,1.1,'#dff4ff',2.2);const e=$('itrick');if(e)e.className=''}

  /* ================= EVERY FRAME ================= */
  function frame(dt,me){
    beat++;if(slowT>0){slowT-=dt;slow+=((calm?.6:.32)-slow)*Math.min(1,dt*9)}else slow+=(1-slow)*Math.min(1,dt*5);
    const d=me.drift,live=d&&d.t>.25&&!Island.busy;
    if(fly){fly.t+=dt*slow;if(fly.t>.55&&!Island.busy){const m=Math.hypot(me.x-fly.x,me.z-fly.z);if(m>12)show(`${m.toFixed(0)} m`,'In the air',1,'air')}}
    /* drifting: points grow with speed and angle, and faster the longer it lasts */
    if(live){const p=Math.hypot(me.vx,me.vz)*Math.min(1,d.beta)*12*Math.floor(mult)*dt;pot+=p;drift+=p;hold=HOLD*.75;Fun.drifted(p);const was=Math.floor(slide/1.8);slide+=dt;if(Math.floor(slide/1.8)>was)mult=Math.min(TOP,mult+1);word='Drift';if(pot>40&&!fly)show(num(pot),'Drift',Math.floor(mult))}
    else{slide=0;if(hold>0&&!fly&&(hold-=dt)<=0)bank();else if(pot>0&&!fly&&beat%4==0&&!gone)show(num(pot),word,Math.floor(mult))}
    if(beat%3==0){const e=$('itt');if(e)e.style.transform=`scaleX(${pot>0?clamp(hold/HOLD,0,1).toFixed(2):0})`}
    if(gone>0&&(gone-=dt)<=0){const e=$('itrick');if(e&&!pot){e.className='';e.dataset.c='-'}}
    smoke(dt,me);treasure(dt,me);chips(dt);
  }

  /* ---- smoke, dust, spray and tyre marks ---- */
  function wake(){const w=W();T=w.T;const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,64,64);tex=new T.CanvasTexture(c);
    puffs=Array.from({length:[48,36,22,12][ECO]},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.renderOrder=6;w.scene.add(s);return {s,t:1,k:1,g:1}});
    const n=160,geo=new T.BufferGeometry(),idx=[];geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*12),3));for(let i=0;i<n;i++)idx.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);geo.setIndex(idx);marks=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x0c0d10,transparent:true,opacity:.42,depthWrite:false,side:2,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));marks.frustumCulled=false;marks.renderOrder=1;w.scene.add(marks);mark=0;last=[null,null];
    chest=Props.pile('chest',0,1);w.scene.add(chest.mesh);beam=new T.Mesh(new T.CylinderGeometry(.35,.7,60,10,1,true),new T.MeshBasicMaterial({color:0xffd35c,transparent:true,opacity:.2,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}));beam.visible=false;w.scene.add(beam);
    wood=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),22);wood.frustumCulled=false;wood.count=0;for(let i=0;i<22;i++)wood.setColorAt(i,new T.Color(1,1,1));w.scene.add(wood);bits=[]}
  function puff(x,y,z,k,c,g=1){const p=puffs[puffAt=(puffAt+1)%puffs.length];if(!p)return;p.t=0;p.k=k;p.g=g;p.c=c?new T.Color(shimmer(c)):null;p.s.position.set(x+(Math.random()-.5)*.5,y+.35,z+(Math.random()-.5)*.5)}
  function smoke(dt,me){
    const lit=Math.min(1,.45+W().bright*.6);for(const p of puffs){if(p.t>=1){p.s.visible=false;continue}p.t+=dt*slow*1.15;p.s.visible=p.t<1;p.s.material.opacity=.7*(1-p.t)*p.k;p.c?p.s.material.color.setRGB(p.c.r*lit,p.c.g*lit,p.c.b*lit):p.s.material.color.setRGB(lit,lit,lit);p.s.scale.setScalar((1.3+p.t*4.6)*p.g);p.s.position.y+=dt*slow*1.1}
    const every=puffs.length>25?2:3;
    const from=(o,c,mine)=>{const sn=-Math.sin(o.yaw),cs=-Math.cos(o.yaw),L=c.wb/2,w=c.W/2-.15;[-1,1].forEach((e,i)=>{const x=o.x-sn*L+cs*w*e,z=o.z-cs*L-sn*w*e;if(beat%every==i)puff(x,o.y,z,1,mine&&o.soil>=0?MUD[o.soil]||'#b98f63':(mine?Save.gear:Net.who(o.id)?.gear)?.smoke);if(!mine)return;const y=W().floorAt(x,z,o.y+1).y+.05,h=.14,a=[x-cs*h,y,z+sn*h,x+cs*h,y,z-sn*h],l=last[i];if(l&&beat%2==0){const A=marks.geometry.attributes.position;A.array.set([...l,...a],mark*12);A.needsUpdate=true;mark=(mark+1)%160;last[i]=a}else if(!l)last[i]=a})};
    if(me.drift&&!me.air)from(me,me.c,1);else{last=[null,null];const v=Math.abs(me.v);
      /* dust behind the wheels off the road, spray in shallow water */
      if(!me.air&&v>9&&beat%(ECO>1?5:3)==0&&(me.soil>=0||me.wade)){const sn=-Math.sin(me.yaw),cs=-Math.cos(me.yaw),L=me.c.wb/2+.3,e=beat%2?1:-1,w=me.c.W/2-.2;puff(me.x-sn*L+cs*w*e,me.y,me.z-cs*L-sn*w*e,me.wade?.8:Math.min(.62,.18+v*.011),me.wade?'#dff4ff':MUD[me.soil]||'#b98f63',me.wade?1:.8)}}
    for(const p of W().pals.values())if(p.car&&!p.fresh&&p.flags&8&&p.far<220)from(p,p.car.c)
  }
  /* a board breaks into pieces */
  function splinter(x,y,z,me){const c=['#ffc21f','#f4b012','#2b2e35','#d9b27a'];bits=Array.from({length:ECO>1?12:22},(_,i)=>({x:x+(Math.random()-.5)*3.6,y:y+(Math.random()-.5)*2.6,z:z+(Math.random()-.5)*1.6,vx:me.vx*(.35+Math.random()*.55)+(Math.random()-.5)*7,vz:me.vz*(.35+Math.random()*.55)+(Math.random()-.5)*7,vy:2+Math.random()*7,a:Math.random()*7,w:(Math.random()-.5)*16,l:.4+Math.random()*1.1,t:0,c:hex(c[i%4])}));const k=Math.min(1,.45+W().bright*.6);bits.forEach((b,i)=>wood.setColorAt(i,(chips.c||=new T.Color).setRGB(b.c[0]/255*k,b.c[1]/255*k,b.c[2]/255*k)));wood.instanceColor.needsUpdate=true}
  function chips(dt){if(!bits.length)return;const M=chips.m||=new T.Matrix4(),Q=chips.q||=new T.Quaternion(),E=chips.e||=new T.Euler(),P=chips.p||=new T.Vector3(),S=chips.s||=new T.Vector3();dt*=slow;let n=0;
    for(const b of bits){b.t+=dt;b.vy-=17*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=W().me.y-.3;if(b.y<g){b.y=g;b.vy*=-.3;b.vx*=.6;b.vz*=.6;b.w*=.5}b.a+=b.w*dt;const k=clamp((2.4-b.t)*2,0,1);E.set(b.a,b.a*.7,b.a*1.3);M.compose(P.set(b.x,b.y,b.z),Q.setFromEuler(E),S.set(b.l*k,.16*k,.05*k));wood.setMatrixAt(n++,M)}
    wood.count=bits[0].t>2.4?0:n;wood.instanceMatrix.needsUpdate=true;if(bits[0].t>2.4)bits=[]}

  /* ---- treasures ---- */
  function treasure(dt,me){
    if(!chest)return;if(beat%15==0||!near){near=null;let d=1e9;for(const c of chests){if(Save.tr.includes(c.id))continue;const q=Math.hypot(c.x-me.x,c.z-me.z);if(q<d){d=q;near=c}}if(near){near.d=d;near.y??=W().floorAt(near.x,near.z).y}}
    chest.n=0;beam.visible=!!near&&near.d<420&&!Island.busy;if(!beam.visible){chest.done();return}if(near.d<140)near.y=W().floorAt(near.x,near.z).y;const t=W().clock,y=near.y+.25+Math.abs(Math.sin(t*2.6))*.35;chest.put(near.x,y,near.z,1.5,0,Math.sin(t*.65),0,Math.cos(t*.65),0xffffff,0xffffff);chest.done();beam.position.set(near.x,near.y+30,near.z);
    if(Math.hypot(near.x-me.x,near.z-me.z)<5&&Math.abs(near.y-me.y)<4)open(near)
  }
  function open(c){Save.tr.push(c.id);near=null;const n=got(),extra=PRIZES[n]||0,x=pay(40+extra);tally('chest');show(`${n} of ${MOST}`,extra?`Treasure ${n}! +${x}`:`Treasure! +${x}`,1);flash('best');Sound.cash();buzz(60);secret();Fun.did('chest',{n});keep(1)}
  /* all fifty found: the secret car */
  function secret(){if(got()<MOST||Save.own[SECRET]||!CAR[SECRET])return;Save.own[SECRET]=newCfg(CAR[SECRET]);cheer(`You found them all! The ${CAR[SECRET].name} is yours`)}

  /* ================= ON AND OFF ================= */
  function begin(b){fly=null;slow=1;slowT=gone=0;clearPot();near=null;box=b;look();for(const [i,id] of boards)Land.hide(i,!!hasBoard(id));b.append(h('div',{id:'iflash'}),h('div',{id:'itrick','aria-live':'polite'},h('div',{},h('b',{id:'itb'}),h('i',{id:'itm'})),h('span',{id:'its'}),h('u',{id:'itt'})));wake();secret()}
  function end(){for(const p of puffs){p.s.removeFromParent();p.s.material.dispose()}tex?.dispose();for(const o of[marks,beam,wood,chest?.mesh])if(o){o.removeFromParent();o.geometry?.dispose();if(o!==chest?.mesh)o.material?.dispose()}puffs=[];bits=[];marks=beam=wood=chest=tex=null;if(pot>150)bank();clearPot();box=null}
  /* the maps: treasures and boards only show when they are near. Found treasures are on the big map */
  function draw(q,at,k,big){if(Island.busy||!F)return;const me=W().me;q.save();q.textAlign='center';q.textBaseline='middle';q.font='900 14px Overpass,sans-serif';
    if(!big)F.boards.forEach(([x,z],i)=>{if(hasBoard(i)||Math.hypot(x-me.x,z-me.z)>300)return;const [a,b]=at(x,z);q.fillStyle='#14171c';q.fillRect(a-8,b-6,16,12);q.fillStyle='#ffcb05';q.fillRect(a-6,b-4,12,8)});
    for(const c of chests){const f=Save.tr.includes(c.id);if(big?!f:f||Math.hypot(c.x-me.x,c.z-me.z)>430)continue;const [x,y]=at(c.x,c.z),s=big?5:9;q.fillStyle='#14171c';q.beginPath();q.arc(x,y,s+2,0,7);q.fill();q.fillStyle=f?'#b98d45':'#ffcb05';q.beginPath();q.arc(x,y,s,0,7);q.fill();if(!f){q.fillStyle='#14171c';q.fillText('?',x,y+1)}}q.restore()}
  /* the nearest one that is still there, for the arrow */
  const next=(what,me)=>{let b=null,d=1e9;const l=what=='chest'?chests.filter(c=>!Save.tr.includes(c.id)).map(c=>[c.x,c.z]):(F?.boards||[]).filter((_,i)=>!hasBoard(i));for(const [x,z] of l){const q=Math.hypot(x-me.x,z-me.z);if(q<d){d=q;b={x,z}}}return b};
  return {plan,frame,takeOff,land,hit,close,smash,splash,add,meet:()=>null,begin,end,draw,next,secret,pay,show,flash,puff,get ramps(){return ramps},get boards(){return boardsGot()},get chests(){return got()},get slow(){return slow},get swing(){return slowT>0?swing:0},get pot(){return pot},test:{get chests(){return chests},get boards(){return boards},get fly(){return fly}}};
})();
