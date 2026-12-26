/* JOBS on the island: drive a taxi, throw parcels, or be the getaway driver. Everybody works alone, also when friends are around. */
'use strict';
/* ================= THE GUIDE: a ring of light at the place you have to go to, and an arrow that points there ================= */
const Guide=(()=>{
  let T=null,rings=[],spots=[],hud=null,on=false,text='';
  const W=()=>Island.inside;
  function begin(b){T=W().T;on=true;rings=[];for(let i=0;i<6;i++){const g=new T.Group(),m=o=>new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:o,side:2,depthWrite:false,blending:T.AdditiveBlending}),a=new T.Mesh(new T.CylinderGeometry(1,1,2,30,1,true),m(.38)),c=new T.Mesh(new T.CylinderGeometry(.5,1.1,90,10,1,true),m(.2));a.position.y=.9;c.position.y=45;g.add(a,c);g.visible=false;W().scene.add(g);rings.push(g)}
    hud=h('div',{id:'ijob',hidden:true},h('div',{class:'ij1'},h('i',{},picto('up')),h('span',{})),h('div',{class:'ij2'},h('b',{id:'ijt'}),h('span',{id:'ijs'})));b.insertBefore(hud,$('imenu'))}
  function end(){if(!on)return;on=false;for(const g of rings){g.removeFromParent();for(const m of g.children){m.geometry.dispose();m.material.dispose()}}rings=[];spots=[];hud=null}
  /* l: [{x,z,r,c,main}] , t: what stands beside the arrow */
  function set(l,t=''){spots=l||[];text=t;for(const s of spots)s.y=null;if(hud){hud.hidden=!spots.length&&!t;W().box.classList.toggle('working',!hud.hidden)}}
  const say=(t,s)=>{const a=$('ijt'),b=$('ijs');if(!a)return;if(a&&a.textContent!==t)a.textContent=t;if(b&&b.textContent!==s)b.textContent=s;a.hidden=!t;b.hidden=!s};
  function frame(me,late){
    if(!on)return;const t=W().clock;rings.forEach((g,i)=>{const s=spots[i];g.visible=!!s;if(!s)return;const d=Math.hypot(s.x-me.x,s.z-me.z);if(s.y==null||d<260&&!s.near){s.y=W().floorAt(s.x,s.z).y;s.near=d<260}g.position.set(s.x,s.y,s.z);const k=1+.05*Math.sin(t*4);g.children[0].scale.set(s.r*k,1,s.r*k);{const w=.3+d*.0024;g.children[1].scale.set(w,1,w)};for(const m of g.children)m.material.color.set(s.c||'#ffcb05')});
    if(hud.hidden)return;hud.classList.toggle('late',!!late);const s=spots.find(s=>s.main)||spots[0],a=hud.firstChild.firstChild,b=hud.firstChild.lastChild;a.hidden=!s;let w=text;
    if(s){const x=s.x-me.x,z=s.z-me.z,y=me.yaw,d=Math.hypot(x,z);a.style.transform=`rotate(${Math.atan2(x*Math.cos(y)-z*Math.sin(y),-x*Math.sin(y)-z*Math.cos(y)).toFixed(2)}rad)`;w+=(w?' ':'')+(d>995?(d/1000).toFixed(1)+' km':Math.round(d/10)*10+' m')}if(b.textContent!==w)b.textContent=w;
  }
  function draw(q,at,k,big){for(const s of spots){const [x,y]=at(s.x,s.z);q.save();q.fillStyle='#14171c';q.beginPath();q.arc(x,y,big?10:11,0,7);q.fill();q.fillStyle=s.c||'#ffcb05';q.beginPath();q.arc(x,y,big?7:8,0,7);q.fill();q.restore()}
    const s=spots.find(s=>s.main)||spots[0];if(!big&&s){const m=110,[x,y]=at(s.x,s.z),d=Math.hypot(x-m,y-m);if(d>m-16){const e=(m-16)/d;q.fillStyle='#14171c';q.beginPath();q.arc(m+(x-m)*e,m+(y-m)*e,11,0,7);q.fill();q.fillStyle=s.c||'#ffcb05';q.beginPath();q.arc(m+(x-m)*e,m+(y-m)*e,8,0,7);q.fill()}}}
  return {begin,end,set,say,frame,draw,get spots(){return spots}};
})();

const Jobs=(()=>{
  const KIND={
    taxi:['taxi','Taxi','Pick people up and bring them where they want to go. Some like it calm, some like it wild.'],
    post:['pack','Parcels','Five parcels, five addresses, one clock. Which way you go is up to you. Do not break anything!'],
    away:['escape','Getaway driver','Three people in a hurry, with bags full of money. The police is right behind them.']};
  const CALM=['Slowly please, I have eggs.','My doctor says no excitement.','I am carrying a cake.','Mind the bumps, my cat is asleep.','I get car sick. Just so you know.'],WILD=['Faster! I love it!','Drift! Drift! Drift!','I paid for a show.','My last driver was boring.','Is that all it can do?'],
    LATE=['Forget it, I will walk.','I could have swum there.'],HAPPY=['Best taxi on the island!','Five stars!','Same time tomorrow?','My cat likes you.'],OK=['Thanks. I think.','We are alive. Good.','Here you go.'];
  let job=null,people=null,gone=0,cops=[],trail=[],T=null,box=null,spots=null,last=null,siren=0,bumps=0;
  const W=()=>Island.inside,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),one=l=>l[Math.floor(Math.random()*l.length)];
  /* pay goes up with your level, as it does everywhere else */
  const worth=()=>.24*(1+Math.min(30,level())/22);

  /* everywhere somebody can stand: shelters, and the pavements of the city */
  function places(){return spots||=[...Traffic.stops.map(s=>({x:s.x-Math.sin(s.yaw)*4.6,z:s.z-Math.cos(s.yaw)*4.6,px:s.x-Math.sin(s.yaw)*1.2,pz:s.z-Math.cos(s.yaw)*1.2,py:s.y+.42,yaw:s.yaw,world:s.world})),...W().roads.filter(r=>r.street).flatMap(r=>r.x.map((x,i)=>{if(i%16!=8)return null;const z=r.z[i];let s=(i>>4)%2?1:-1;if(Math.max(Math.abs(x-r.tz[i]*s*80),Math.abs(z+r.tx[i]*s*80))>480)s=-s;const nx=-r.tz[i]*s,nz=r.tx[i]*s;return {x:x+nx*3.6,z:z+nz*3.6,px:x+nx*10.2,pz:z+nz*10.2,py:7.79,yaw:Math.atan2(nx,nz),world:CITY}}).filter(Boolean))]}
  const between=(p,lo,hi,no=[])=>{const l=places().filter(q=>!no.includes(q)&&dist(q,p)>lo&&dist(q,p)<hi);return l.length?one(l):[...places()].filter(q=>!no.includes(q)).sort((a,b)=>Math.abs(dist(a,p)-(lo+hi)/2)-Math.abs(dist(b,p)-(lo+hi)/2))[0]};
  /* a fair time for a distance as the crow flies */
  const fair=d=>12+d*1.05/clamp(D.top*.42,22,40);

  /* ---- somebody on foot: k is how far from the pavement to the car ---- */
  function stand(n,p,k=0,wave=true){const me=W().me;for(let i=0;i<people.max;i++){if(i>=n)break;const o=(i-(n-1)/2)*1.2,sx=p.px+Math.cos(p.yaw)*o,sz=p.pz-Math.sin(p.yaw)*o,x=sx+(me.x-sx)*k,z=sz+(me.z-sz)*k,y=p.py+(me.y-p.py)*Math.min(1,k*1.5);Traffic.put(people,i,x,y+(wave&&!k?Math.abs(Math.sin(W().clock*5+i))*.16:0),z,k?Math.atan2(sx-me.x,sz-me.z):p.yaw,0,1,p.c||(job.kind=='away'?'#22262e':'#e2574c'));people.gait.setXY(i,(p.look||0)+i*2.1,k?16:wave?9:0)}
    people.mesh.count=n;people.mesh.instanceMatrix.needsUpdate=people.gait.needsUpdate=true;people.mesh.instanceColor.needsUpdate=true}
  const nobody=()=>{people.mesh.count=0};

  function start(kind){
    if(Island.busy||!Island.ready)return;stop(false);Dash.stop(false);const me=W().me;job={kind,step:'go',done:0,total:0,streak:0,t:0};bumps=0;Island.shut();
    if(kind=='taxi')guest(me);
    if(kind=='post'){const first=between(me,350,950),l=[first];while(l.length<5)l.push(between(l[l.length-1],300,900,l));job.list=l.map(p=>({p,done:false}));let d=dist(me,l[0]);for(let i=1;i<5;i++)d+=dist(l[i-1],l[i]);job.way=d;job.clock=fair(d)*1.02+10;job.safe=5;Island.note('Drive through the lights to throw a parcel');marks()}
    if(kind=='away'){job.p=[...places().filter(p=>p.py==7.79)].sort((a,b)=>dist(a,me)-dist(b,me))[dist(me,{x:0,z:0})<700?3:0];job.p.look=2;job.p.c='#22262e';Guide.set([{x:job.p.x,z:job.p.z,r:6,c:'#ff5a3c',main:1}],'The bank')}
    Sound.good();
  }
  function guest(from){const p=between(from,180,650,[last]),wild=Math.random()<.42;job.step='go';job.p={...p,look:Math.random()*40,c:one(['#e2574c','#2f7d8f','#f0a51e','#5a3d86','#4a8fd0','#3a8a52','#d86fa0'])};job.wild=wild;last=p;job.k=0;Guide.set([{x:p.x,z:p.z,r:6,main:1}],'Pick up')}
  function marks(){const me=W().me,l=job.list.filter(q=>!q.done).map(q=>({x:q.p.x,z:q.p.z,r:7,c:'#ff9d3c',q})).sort((a,b)=>dist(a,me)-dist(b,me));if(l[0])l[0].main=1;Guide.set(l,'')}
  function pay(n){n=Math.max(1,Math.round(n));addCoins(n);addXp(n*.5);const e=$('icoins');if(e)e.textContent=num(Save.coins);job.total+=n;return n}
  /* what happened to the car on the way. Every heavy bump costs something */
  function bump(v){if(!job||v>-10)return;bumps=W().clock;if(job.step=='drive'&&job.kind=='taxi'){job.mood=Math.max(0,job.mood-(job.wild?.12:.3));if(!job.wild||job.mood<.3)say2(one(['Ouch!','My head!','Hey!']))}
    if(job.kind=='post'&&job.safe>0&&!(job.hurt>W().clock)){job.hurt=W().clock+2;job.safe--;Island.note(job.safe?`Something broke! ${job.safe} left in one piece`:'Everything is broken!')}
    if(job.kind=='away'&&job.step=='drive'&&!(job.hurt>W().clock)){job.hurt=W().clock+1;const n=Math.round(job.loot*.07);job.loot-=n;Island.note(`Money lost: ${num(n)}`)}}
  /* wild guests want to see something */
  function thrill(n){if(job?.kind=='taxi'&&job.step=='drive'){if(job.wild)job.mood=Math.min(1.6,job.mood+n);else job.mood=Math.max(0,job.mood-n*.5)}}
  const say2=t=>Island.note(`"${t}"`);

  /* ================= EVERY FRAME ================= */
  function frame(dt,me){
    if(!job)return;if(Island.busy)return stop(false);const q=job;q.t+=dt;const v=Math.abs(me.v),t=W().clock;
    if(q.kind=='taxi'){
      if(q.step=='go'||q.step=='in'){const d=dist(q.p,me);Guide.say(q.done?`${num(q.total)} coins`:'',q.done?`Guest ${q.done+1}`:'Your first guest');if(d<300||q.step=='in')stand(1,q.p,q.k);else nobody();
        if(q.step=='go'&&d<8&&v<4)q.step='in';if(q.step=='in'){if(d>10&&q.k<.7){q.step='go';q.k=0}else if((q.k+=dt*1.2)>=1){nobody();const to=between(q.p,650,2100,[last]),way=dist(q.p,to);q.to=to;q.way=way;q.step='drive';q.clock=q.full=fair(way);q.mood=q.wild?.35:1;Guide.set([{x:to.x,z:to.z,r:7,c:'#38d37a',main:1}],WORLDS[to.world].name);say2(one(q.wild?WILD:CALM));Sound.tap()}}}
      else if(q.step=='drive'){q.clock-=dt;if(me.drift)thrill(dt*.16);if(!q.wild&&v>D.top*.92)q.mood=Math.max(.2,q.mood-dt*.02);Guide.say(clockText(q.clock),q.wild?q.mood>1?'Loves it':q.mood>.6?'Having fun':'Bored':q.mood>.7?'Happy':q.mood>.35?'Fine':'Unhappy');
        if(q.clock<=0){say2(one(LATE));done(`${q.done} ${q.done==1?'guest':'guests'}`,false);return}
        if(dist(q.to,me)<9&&v<4){const early=clamp(q.clock/q.full*1.6,0,1),n=pay(q.way*worth()*(1+Math.min(.5,q.streak*.05))*(1+early*.35)*(.75+q.mood*.45));q.done++;q.streak++;tally('job');Sound.cash();buzz(50);Island.note(`+${num(n)}  "${one(q.mood>.75?HAPPY:OK)}"`);q.out={p:q.to,k:1};me.nos=Math.min(1,me.nos+.3);Save.st.guests=(Save.st.guests||0)+1;keep(1);const best=Save.rec.taxi||0;if(q.done>best)Save.rec.taxi=q.done;last=q.to;const p=q.to;guest(p);job.wait=1}}
    }
    if(q.kind=='post'){q.clock-=dt;const l=Guide.spots;for(const s of l)if(s.q&&!s.q.done&&dist(s,me)<9.5){s.q.done=true;q.done++;me.nos=Math.min(1,me.nos+.25);Sound.coin(8);buzz(40);throwIt(s);if(q.done==5){const all=q.safe/5,left=clamp(q.clock/fair(q.way),0,1),n=pay(q.way*worth()*(.35+.65*all)*(1+left*.6));tally('job');Save.st.parcels=(Save.st.parcels||0)+q.safe;done(q.safe==5?'Everything in one piece!':`${q.safe} of 5 in one piece`,true);return}marks();break}
      if(!(q.sort>t)){q.sort=t+1;const m=Guide.spots;if(m.length>1){const d=m.map(s=>dist(s,me)),i=d.indexOf(Math.min(...d));m.forEach((s,k)=>s.main=k==i?1:0)}}
      Guide.say(clockText(q.clock),`${q.done} of 5, ${q.safe} whole`);if(q.clock<=0)return done('Too slow. The parcels go back.',false)}
    if(q.kind=='away')away(dt,me,q,v,t);
    if(job)Guide.frame(me,job.clock<10);
  }
  const clockText=s=>{s=Math.max(0,Math.ceil(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
  /* a parcel flies out of the window */
  let flying=null;
  function throwIt(s){const S=W().Shape(64);S.box(0,-.3,0,.8,.6,.6,'#b07a45');S.box(0,-.31,0,.16,.63,.62,'#f4d9a0');const m=new T.Mesh(S.done(),W().surface()),me=W().me;m.material.side=2;m.position.set(me.x,me.y+1.4,me.z);W().scene.add(m);drop();flying={m,t:0,x:me.x,z:me.z,y:me.y+1.4,to:s.q.p}}
  const drop=()=>{if(flying){flying.m.removeFromParent();flying.m.geometry.dispose();flying.m.material.dispose();flying=null}};
  function fly(dt){const f=flying;if(!f)return;f.t+=dt;const k=Math.min(1,f.t/.8);f.m.position.set(f.x+(f.to.px-f.x)*k,f.y+(f.to.py+.4-f.y)*k+Math.sin(k*Math.PI)*2.4,f.z+(f.to.pz-f.z)*k);f.m.rotation.set(f.t*6*(k<1),f.t*5*(k<1),0);if(f.t>5)drop()}

  /* ---- the getaway: police cars follow the very way you drove ---- */
  function away(dt,me,q,v,t){
    if(q.step=='go'||q.step=='in'){const d=dist(q.p,me);if(d<300||q.step=='in')stand(3,q.p,q.k||0);else nobody();Guide.say('','Wait at the bank');if(q.step=='go'&&d<9&&v<4){q.step='in';q.k=0}
      if(q.step=='in'&&(q.k+=dt*.9)>=1){nobody();const to=between(q.p,1700,3300,places().filter(p=>p.world==CITY)),way=dist(q.p,to);q.to=to;q.way=way;q.step='drive';q.loot=Math.round((way*worth()*2.1+200)/10)*10;q.shake=0;q.bust=0;q.stars=Math.min(3,1+Math.floor(level()/9));Guide.set([{x:to.x,z:to.z,r:9,c:'#38d37a',main:1}],'The hideout');say2('Go go go!');Sound.bad();trail=[{x:me.x+Math.sin(me.yaw)*90,z:me.z+Math.cos(me.yaw)*90}];q.next=t+2.5;for(let i=1;i<20;i++)trail.push({x:trail[0].x+(me.x-trail[0].x)*i/20,z:trail[0].z+(me.z-trail[0].z)*i/20})}return}
    const e=trail[trail.length-1];if(e&&Math.hypot(e.x-me.x,e.z-me.z)>4){trail.push({x:me.x,z:me.z});if(trail.length>600){trail.shift();for(const c of cops)c.at=Math.max(0,c.at-1)}}
    if(!q.free&&cops.length<q.stars&&t>q.next&&trail.length>14){q.next=t+4;const o=W().carMesh(cops.length%2?'brezza':'meister',newCfg(CAR[cops.length%2?'brezza':'meister']),0);W().dress(o,true);const a=Math.max(0,trail.length-20-cops.length*4),p=trail[a];cops.push({o,at:a,x:p.x,z:p.z,y:W().floorAt(p.x,p.z).y,yaw:me.yaw,v:me.v*.8,steer:0,vy:0,side:cops.length%2?1:-1,cool:0})}
    let near=1e9;for(const c of cops){
      const gap=dist(c,me);near=Math.min(near,gap);c.cool-=dt;const cap=gap>170?D.top*.98:gap>45?D.top*.84:Math.min(D.top*.9,gap>14?v+5:v+1.5);c.v+=clamp(cap-c.v,-30*dt,(c.cool>0?6:22)*dt);
      /* along the trail, and the last bit straight at you */
      let tx,tz;const lead=Math.max(5,c.v*.28);let k=c.at;while(k<trail.length-1&&Math.hypot(trail[k].x-c.x,trail[k].z-c.z)<lead)k++;c.at=k;if(gap<16||k>=trail.length-1){tx=me.x+Math.cos(me.yaw)*c.side*1.6;tz=me.z-Math.sin(me.yaw)*c.side*1.6}else{const p=trail[k],o=trail[Math.min(trail.length-1,k+1)],l=Math.hypot(o.x-p.x,o.z-p.z)||1,s=c.side*1.5;tx=p.x-(o.z-p.z)/l*s;tz=p.z+(o.x-p.x)/l*s}
      const want=Math.atan2(-(tx-c.x),-(tz-c.z));let a=want-c.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));c.steer=clamp(-a*2,-1,1);c.yaw+=clamp(a,-4*dt,4*dt);c.x+=-Math.sin(c.yaw)*c.v*dt;c.z+=-Math.cos(c.yaw)*c.v*dt;
      for(const b of cops)if(b!==c&&dist(b,c)<3.4){const l=dist(b,c)||1;c.x+=(c.x-b.x)/l*dt*5;c.z+=(c.z-b.z)/l*dt*5}
      /* a push, no more */
      const dx=c.x-me.x,dz=c.z-me.z,l=Math.hypot(dx,dz);if(l<2.7){const n=[dx/l,dz/l];c.x=me.x+n[0]*2.7;c.z=me.z+n[1]*2.7;if(c.cool<0){c.cool=1.4;me.vx-=n[0]*4.5;me.vz-=n[1]*4.5;c.v*=.75;W().shake(.3);Sound.thud();buzz(30)}}
      c.y+=(W().floorAt(c.x,c.z).y-c.y)*Math.min(1,dt*14);W().pose(c.o,c,dt);const f=(t+c.side)%.7<.35;if(c.o.bar)for(let i=0;i<2;i++){c.o.bar[i].visible=calm||f==!i;c.o.bar[i].children[1].scale.setScalar(5)}
    }
    siren=clamp(1-near/300,.12,.9);if(cops.length&&!q.free){q.shake=near>100?q.shake+dt/5:Math.max(0,q.shake-dt/4);if(q.shake>=1){q.free=true;clearCops();me.nos=1;Sound.good();Island.note('You lost them! Now to the hideout')}}
    if(near<8&&v<5){q.bust+=dt/2.4;if(q.bust>=1)return done('Busted! The money is gone.',false)}else q.bust=Math.max(0,q.bust-dt*.8);
    Guide.say(`${num(q.loot)}`,q.bust>.05?'Get moving!':q.free?'Nobody behind you':near>1e8?'They are coming':q.shake>.05?'Nearly gone':`Police ${Math.round(near/10)*10} m`);
    if(dist(q.to,me)<11){if(!q.free&&near<70){if(!(q.told>t)){q.told=t+5;Island.note('Shake off the police first!')}}else{pay(q.loot);tally('job');Save.st.loot=(Save.st.loot||0)+1;done('Nobody saw anything.',true)}}
  }
  const clearCops=()=>{for(const c of cops)W().dropCar(c.o);cops=[];trail=[];siren=0};
  function done(line,good){const q=job;clearCops();nobody();job=null;Guide.set(null);keep(1);Sound[good||q.total?'cash':'bad']();gone=W().clock+6;Island.sheet('jobdone',{q,line,good})}
  function stop(pay2=true){if(!job)return;const q=job;clearCops();if(people)nobody();job=null;Guide.set(null);if(pay2&&q.total)Island.sheet('jobdone',{q,line:`${q.done} ${q.done==1?'guest':'guests'}`,good:true})}

  /* ================= ON AND OFF ================= */
  function begin(b){T=W().T;box=b;job=null;const S=W().Shape(2048);Traffic.person(S);people=Traffic.many(S.done(),3,true)}
  function end(){if(!box)return;clearCops();drop();job=null;box=null;if(people){people.mesh.removeFromParent();people.mesh.geometry.dispose();people.mesh.material.dispose();people.mesh.dispose();people=null}}
  function page(){
    if(job)return [h('h2',{class:'sheethead'},KIND[job.kind][1]),h('p',{class:'say'},job.total?`${num(job.total)} coins so far`:'The job is running.'),h('button',{class:'cta quiet',onclick:press(()=>{const q=job;Island.shut();stop();if(q.kind!='taxi'||!q.total)Island.note('Job given up')})},'Stop working')];
    return [h('h2',{class:'sheethead'},'Jobs'),h('div',{class:'joblist'},Object.entries(KIND).map(([k,[ic,n,t]])=>h('button',{onclick:press(()=>start(k))},picto(ic),h('b',{},n),h('span',{},t)))),h('p',{class:'dim note'},'You earn more as your driver level goes up.')]}
  function donePage({q,line,good}){return [h('div',{class:'sign result '+(good||q.total?'y':'')},picto(KIND[q.kind][0]),h('h2',{},good||q.total?'Well done!':'No luck this time'),h('span',{},line)),h('p',{class:'say bigpay'},coin(),h('b',{},num(q.total))),h('button',{class:'cta',onclick:press(()=>start(q.kind))},picto(KIND[q.kind][0]),'Again')]}
  return {begin,end,start,stop,frame(dt,me){fly(dt);frame(dt,me)},bump,thrill,page,donePage,get on(){return !!job},siren:()=>job?.kind=='away'?siren:0,tense:()=>job?.kind=='away'&&job.step=='drive'?clamp(siren,.3,1):0,test:{get job(){return job},get cops(){return cops},places}};
})();
