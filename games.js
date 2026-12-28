/* CRASH DERBY for friends, in an arena of its own out at sea: a round platform high above the water. The harder you have been hit, the further the next hit throws you. Three lives; who falls in the sea loses one.
   The host's phone keeps the score. Every phone works out its own car, and says so when it has hit somebody (Net.ev). */
'use strict';
const Party=(()=>{
  const SITE=[0,12000],Y=26,R=[60,37],WALK=[88,97],LIVES=3,HEAD=3.2,PAY={ko:20,win:90,draw:40,play:15},LEN=150;
  const SPEC={top:31,acc:21,brk:36,lat:15,boost:17,drain:.42,turn:1.7},POSTS=[0,1,2].map(i=>[Math.sin(i*2.094+.52)*21,Math.cos(i*2.094+.52)*21]);
  const now=()=>performance.now(),zeros=()=>Array(8).fill(0),W=()=>Island.inside,name=id=>Net.who(id)?.name||'Somebody',here=()=>Net.list.filter(p=>p.can>1),playing=()=>Net.game.kind=='derby',left=()=>Math.max(0,(Net.game.ends-now())/1000);
  const site=()=>SITE,size=()=>Net.game.phase=='run'&&left()<45?R[1]:R[0];

  /* ================= THE HOST ================= */
  const fell=new Map();let born=0;   /* born: when it began. A very short game pays less for the win */
  function start(){
    const l=here();if(l.length<2)return Net.set({kind:'lobby'});fell.clear();born=now();const lives=zeros();for(const p of l)lives[p.id]=LIVES;
    Net.set({kind:'derby',phase:'wait',len:LEN,lives,pts:zeros(),gain:zeros(),by:-1,won:[],ends:now()+30000});
  }
  const award=(id,n)=>{const g=Net.game;if(id>=0&&Net.who(id))g.gain[id]+=n};
  function over(won){const g=Net.game;g.phase='over';g.ends=now()+36e5;g.won=won;const all=here().map(p=>p.id);for(const id of all)award(id,PAY.play+(won.length==all.length?PAY.draw:won.includes(id)?Math.round(PAY.win*Math.min(1,.2+(now()-born)/75000)):0));Net.share()}
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=here(),to=(phase,s)=>{g.phase=phase;g.ends=t+s*1000;Net.share()};
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends)to('run',g.len+HEAD);return}
    if(g.phase=='over')return;if(l.length<2)return over(l.map(p=>p.id));
    const alive=l.filter(p=>g.lives[p.id]>0);if(alive.length>1&&t<g.ends)return;const rank=p=>g.lives[p.id]*100+g.pts[p.id],best=Math.max(...l.map(rank));over(l.filter(p=>rank(p)==best).map(p=>p.id));
  }
  function claim(id,m){
    const g=Net.game;if(!Net.host||!playing()||g.phase!='run'||m.k!='fell'||!(g.lives[id]>0)||now()-(fell.get(id)||-1e9)<1800)return;fell.set(id,now());
    g.lives[id]--;if(Number.isInteger(m.by)&&m.by!=id&&Net.who(m.by)){g.pts[m.by]++;award(m.by,PAY.ko);g.by=m.by}else g.by=-1;g.out=id;Net.share();
  }
  /* the state as it arrives from the host: only what makes sense is kept */
  function clean(g){
    const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,list=v=>Array.isArray(v)?v:[],eight=(v,m)=>Array.from({length:8},(_,i)=>int(list(v)[i],0,m));
    return {phase:['run','over'].includes(g.phase)?g.phase:'wait',len:int(g.len,60,600),lives:eight(g.lives,LIVES),pts:eight(g.pts,999),gain:eight(g.gain,9999),by:int(g.by,-1,7),out:int(g.out,-1,7),won:list(g.won).slice(0,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8)};
  }

  /* ================= THIS PHONE ================= */
  let on=false,n=-1,phase='',dmg=0,paid=0,lives=0,hurtBy=-1,hurtAt=-9,gone=0,safe=0,want=null,beat=0,shown='',hud=null,stuff=[],outer=null,lit=null,touched=new Map();
  const crewOf=()=>here().map(p=>p.id),out=()=>playing()&&Net.game.lives[Net.me]<=0&&['run','over'].includes(Net.game.phase);
  /* where you begin: in a circle facing the middle. Whoever is out watches from the walk around the platform */
  function startAt(){
    const [cx,cz]=site(),ids=crewOf(),i=Math.max(0,ids.indexOf(Net.me)),a=i/Math.max(2,ids.length)*6.283,r=out()?92:42;return [cx+Math.sin(a)*r,cz+Math.cos(a)*r,a];
  }
  function place(){const [x,z,yaw]=startAt(),w=W();w.land(x,z,yaw);w.me.nos=Math.max(.6,w.me.nos);w.me.loose=0;w.me.car.group.visible=true;touched.clear()}
  function begin(){
    const g=Net.game;if(!playing()||!Island.ready||on&&n==g.n)return;if(on)tear();on=true;n=g.n;phase='';dmg=0;gone=0;want=null;hurtBy=-1;paid=g.phase=='wait'?0:g.gain[Net.me];lives=g.lives[Net.me];safe=0;
    news.key='';build();D={...driveOf(MINE,FIT),...SPEC};place();W().me.nos=1;Island.redress();Island.people();news();
  }
  function tear(){hud?.remove();hud=null;for(const o of stuff){o.removeFromParent();o.traverse(e=>e.geometry?.dispose())}stuff=[];outer=lit=null}
  /* leaves the arena: back to the island if the friends go on driving there */
  function end(away){
    if(!on)return;on=false;n=-1;tear();D=driveOf(MINE,FIT);const w=W();if(away)return;if(!w.box)return;const e=$('imenu');if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}w.box.classList.remove('chasing');if(w.me?.car){w.me.car.group.visible=true;w.me.loose=0;Island.redress();w.toRoad();w.land(w.me.x,w.me.z,w.me.yaw)}Island.people();
  }

  /* ---- what happened, told by the host ---- */
  function news(){
    const g=Net.game;if(!on||!playing()||g.n!=n)return;const more=g.gain[Net.me]-paid,run=g.phase=='run';
    if(more>0){paid+=more;addCoins(more);const e=$('icoins');if(e)e.textContent=num(Save.coins)}
    {
      if(g.lives[Net.me]<lives){lives=g.lives[Net.me];want=null}
      const key=g.lives.join()+g.pts.join();if(run&&key!=news.key&&g.out>=0&&news.key){const o=g.out,b=g.by;if(b==Net.me&&o!=Net.me){pop(`You threw ${name(o)} off! +${PAY.ko}`);Sound.good();buzz(60)}else if(o!=Net.me)Island.note(b>=0?`${name(b)} threw ${name(o)} off`:`${name(o)} fell off`);if(o!=Net.me&&!g.lives[o])Island.note(`${name(o)} is out!`)}news.key=key;
    }
    if(g.phase!=phase){phase=g.phase;
      if(phase=='run')card('Crash derby','Push the others off the platform! The more damage you have, the further you fly.','y');
      if(phase=='over'){tally('friend');keep(1);news.key='';Sound[g.won.includes(Net.me)?'good':'bad']();if(g.gain[Net.me])Sound.cash()}
    }
    paint();sheet();
  }
  /* words from another phone: they hit me */
  function heard(id,m){
    if(!on||!playing())return;const w=W(),t=w.clock;
    if(m.k=='bump'&&m.to===Net.me){if(t-(touched.get(id)??-9)<.45)return;const l=Math.hypot(m.x,m.z)||1;touched.set(id,t);knock(id,m.x/l,m.z/l,clamp(m.s,0,60),clamp(m.s,0,60))}
  }
  /* ---- a hit: nx,nz points from the other car to mine, their is how fast they came at me, both how fast we met ---- */
  function knock(id,nx,nz,their,both){
    const w=W(),me=w.me,t=w.clock;if(t<safe||gone)return;const f=their*dmg/62,v=both*.75+f;me.vx+=nx*v;me.vz+=nz*v;me.drift=null;me.loose=Math.min(1.5,.25+their*.02*(1+dmg/90));
    if(their>3){dmg=Math.min(250,dmg+their*.75);hurtBy=id;hurtAt=t;if(their>9){me.vy=Math.min(11,their*.12*(1+dmg/80));me.air=true;Tricks.land(me,false)}paint()}
    if(both>4){Sound.thud();W().shake(Math.min(.6,both*.02));buzz(both>14?70:25)}
  }
  /* two cars are two pairs of circles. Called for every step of the engine with the place my car wants to go to */
  function collide(x,z,dt){
    const w=W(),me=w.me,t=w.clock,[cx,cz]=site(),fx=-Math.sin(me.yaw)*1.15,fz=-Math.cos(me.yaw)*1.15;
    for(const p of w.pals.values()){
      if(!p.car||p.fresh||Math.abs(p.y-me.y)>2.2||(x-p.x)**2+(z-p.z)**2>30||p.ghost)continue;const gx=-Math.sin(p.yaw)*1.15,gz=-Math.cos(p.yaw)*1.15;let deep=0,nx=0,nz=0;
      for(const a of[1,-1])for(const b of[1,-1]){const dx=x+fx*a-p.x-gx*b,dz=z+fz*a-p.z-gz*b,d=Math.hypot(dx,dz)||.01,o=2.2-d;if(o>deep){deep=o;nx=dx/d;nz=dz/d}}
      if(!deep)continue;x+=nx*deep*.8;z+=nz*deep*.8;const mine=-(me.vx*nx+me.vz*nz),their=(p.vx||0)*nx+(p.vz||0)*nz,both=mine+their;if(both<1.5||t-(touched.get(p.id)??-9)<.3)continue;touched.set(p.id,t);
      if(t>safe)Net.ev({k:'bump',to:p.id,x:-nx,z:-nz,s:Math.max(0,mine)});knock(p.id,nx,nz,Math.max(0,their),both);
    }
    for(const [a,b] of POSTS){const dx=x-cx-a,dz=z-cz-b,d=Math.hypot(dx,dz)||.01;if(d<4.2&&me.y<Y+4){const nx=dx/d,nz=dz/d,v=-(me.vx*nx+me.vz*nz);x=cx+a+nx*4.2;z=cz+b+nz*4.2;if(v>0){me.vx+=nx*(v+Math.max(9,v*.9));me.vz+=nz*(v+Math.max(9,v*.9));me.drift=null;me.loose=.5;Sound.thud();W().shake(.25)}}}
    const d=Math.hypot(x-cx,z-cz)||.01,edge=size()+1.4;
    /* whoever is already below the edge hits the side of the platform and cannot come back onto it */
    if(me.air&&me.y<Y-DEEP&&d<edge){const nx=(x-cx)/d,nz=(z-cz)/d,v=me.vx*nx+me.vz*nz;const to=Math.max(size(),Math.min(edge,d+9*dt));x=cx+nx*to;z=cz+nz*to;if(v<0){me.vx-=nx*v*1.3;me.vz-=nz*v*1.3}return [x,z]}
      /* whoever is still in cannot land on the walk: its wall throws them back */
      if(!out()&&Net.game.phase!='over'){if(d>WALK[0]-3){const nx=(x-cx)/d,nz=(z-cz)/d,v=me.vx*nx+me.vz*nz;x=cx+nx*(WALK[0]-3);z=cz+nz*(WALK[0]-3);if(v>0){me.vx-=nx*v*1.4;me.vz-=nz*v*1.4}}}
      else if(d>WALK[0]-2&&d<WALK[1]+2&&me.y>Y+6){const k=clamp(d,WALK[0]+1.5,WALK[1]-1.5)/d;x=cx+(x-cx)*k;z=cz+(z-cz)*k}return [x,z];
  }
  const DEEP=.6,floor=(x,z,y=1e9)=>{const [cx,cz]=site(),d=(x-cx)**2+(z-cz)**2;return d<size()**2&&y>Y-DEEP?Y:d>WALK[0]**2&&d<WALK[1]**2&&y>Y+8?Y+9:null};
  /* over the edge there is nothing to hold a car up: it tips over outwards at once and drops like a stone. p: my car or a friend's. Answers which way it tips, forwards and to the right */
  const tip=p=>{const [cx,cz]=site(),x=p.x-cx,z=p.z-cz,d=Math.hypot(x,z);return playing()&&p.air&&d>size()&&d<WALK[0]&&p.y<Y+.3?[(-Math.sin(p.yaw)*x-Math.cos(p.yaw)*z)/d,(Math.cos(p.yaw)*x-Math.sin(p.yaw)*z)/d]:null};
  function drop(me,dt){
    const [cx,cz]=site(),d=Math.hypot(me.x-cx,me.z-cz);if(!me.air||d<size()||d>WALK[0]||me.y>Y+9)return;
    if(me.y<=Y+.05&&me.vy>-5&&me.vy<=0)me.vy=-5;me.vy-=30*dt;const k=Math.exp(-(me.y<Y?2.2:.5)*dt);me.vx*=k;me.vz*=k;
  }
  /* the car went into the sea */
  function splash(){
    const w=W(),g=Net.game;if(gone)return;if(g.phase!='run'){place();return}
    gone=w.clock+1.5;const by=w.clock-hurtAt<6?hurtBy:-1;want={k:'fell',by,t:-9,of:g.lives[Net.me]};w.me.car.group.visible=false;w.shake(.5);Sound.crash();buzz(120);const l=g.lives[Net.me]-1;card(by>=0?`${name(by)} threw you off!`:'You fell off!',l>0?`${l} ${l==1?'life':'lives'} left`:'You are out. Watch the others!','r');
  }

  /* ---- many times a second. Answers whether the car has to stand still ---- */
  function frame(dt){
    if(!on||!playing())return false;const g=Net.game,w=W(),me=w.me,t=w.clock,run=g.phase=='run',early=run&&left()>g.len;beat++;me.nos=Math.min(1,me.nos+dt*.07);
    for(const p of w.pals.values()){p.ghost=!(g.lives[p.id]>0)||p.y<Y-3;if(p.car&&p.ghost&&p.y<1)p.car.group.visible=false}
    {
      if(want){if(g.lives[Net.me]<want.of||!run)want=null;else if(t-want.t>.45){want.t=t;Net.claim({k:'fell',by:want.by})}}
      if(gone&&t>gone&&!want){gone=0;dmg=0;hurtBy=-1;safe=t+2;if(g.lives[Net.me]>0&&run){const [cx,cz]=site(),a=Math.random()*6.283;w.land(cx+Math.sin(a)*9,cz+Math.cos(a)*9,a);me.y=Y+16;me.air=true;me.vy=0;me.car.group.visible=true;me.nos=1;me.loose=0}else place()}
      const l=left(),late=run&&l<50;if(outer){const k=run&&l<45?(45-l)**2*7:0;outer.position.y=Y-k;outer.visible=k<60;lit.visible=late&&l>45&&t%.4<.2}
      if(late&&!news.warned){news.warned=1;Island.note('The edge is about to fall!');Sound.count(1)}if(!late)news.warned=0;if(safe>t)me.car.group.visible=t%.2<.13;else if(!gone&&safe){safe=0;me.car.group.visible=true}
    }
    if(beat%4==0)paint();return !run||early||!!gone||out();
  }
  /* ================= WHAT YOU SEE ================= */
  function build(){
    const w=W(),T=w.T,S=w.Shape(30000),[cx,cz]=site(),TAU=Math.PI*2,mk=(S,k=w.surface())=>{const m=new T.Mesh(S.done(),k);m.material.side=2;m.position.set(cx,Y,cz);w.scene.add(m);stuff.push(m);return m},seats=['#e4572e','#ffcb05','#45d0ff','#7bd94a','#f5f4ef','#b08cff','#ff5a8a'];
    /* rows of people: a coloured body and a head, both only seen from the front */
    const fan=(x,y,z,nx,nz)=>{const r=Math.random();if(r<.12)return;const c=seats[Math.floor(Math.random()*7)],s=.42,tx=-nz,tz=nx,h2=.95+Math.random()*.25,q=(a,b,e)=>[x+tx*a+nx*e,y+b,z+tz*a+nz*e];S.quad(q(-s,0,0),q(s,0,0),q(s*.8,h2,0),q(-s*.8,h2,0),c);S.quad(q(-.22,h2,.02),q(.22,h2,.02),q(.22,h2+.46,.02),q(-.22,h2+.46,.02),r>.6?'#e8b48c':'#9a6a48')};
    const lamp=(x,z)=>{S.box(x,9,z,1.2,30,1.2,'#2a2e36');S.box(x,39,z,9,4.500,1.400,'#1a1d22',{yaw:Math.atan2(-x,-z)});S.k=1;for(let i=-1;i<2;i++)for(const e of[1.1,3.2]){const l=Math.hypot(x,z),nx=-x/l,nz=-z/l;S.box(x+nx*.8-nz*i*2.7,39+e-.6,z+nz*.8+nx*i*2.7,1.9,1.3,.3,'#fffbe6',{yaw:Math.atan2(-x,-z)})}S.k=0};
    {
      const N=48,ring=(S,r0,r1,y,f)=>{for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,p=(t,r)=>[Math.sin(t)*r,y,Math.cos(t)*r];S.quad(p(a,r1),p(b,r1),p(b,r0),p(a,r0),f(i))}},rim=(S,r,y0,y1,f,r2=r)=>{for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;S.quad([Math.sin(a)*r2,y0,Math.cos(a)*r2],[Math.sin(b)*r2,y0,Math.cos(b)*r2],[Math.sin(b)*r,y1,Math.cos(b)*r],[Math.sin(a)*r,y1,Math.cos(a)*r],f(i))}};
      ring(S,0,8,.03,i=>'#ffcb05');ring(S,8,9,.03,()=>'#14171c');ring(S,9,R[1]-1.2,0,i=>i%8<4?'#aab4c6':'#98a2b6');ring(S,R[1]-1.2,R[1],0,()=>'#fbfaf6');rim(S,R[1],-4,0,i=>i%2?'#fbfaf6':'#d7263d');rim(S,R[1],-Y-4,-4,()=>'#4a5262',7);
      for(const [a,b] of POSTS){S.cone(a,0,b,3.1,2.7,3.2,18,'#d7263d');S.cone(a,1,b,3.15,3.05,1,18,'#fbfaf6');S.k=1;S.cone(a,3.2,b,2.6,1.6,.6,18,'#ffd84a');S.k=0}
      /* the walk for those who are out, and the stands behind it */
      ring(S,WALK[0],WALK[1],9,i=>i%2?'#3b414e':'#434a58');rim(S,WALK[0],7.5,9,()=>'#ffcb05');rim(S,WALK[0]+.2,9,10,i=>i%4<2?'#fbfaf6':'#d7263d');for(let r=0;r<7;r++){ring(S,WALK[1]+r*2.6,WALK[1]+2.6+r*2.6,10+r*1.7,()=>'#5b6474');rim(S,WALK[1]+r*2.6,9+(r?r*1.7-.7:0),10+r*1.7,()=>'#343a46')}
      for(let r=0;r<7;r++)for(let i=0,m=130+r*8;i<m;i++){const a=i/m*TAU,q=WALK[1]+1.4+r*2.6;fan(Math.sin(a)*q,10+r*1.7,Math.cos(a)*q,-Math.sin(a),-Math.cos(a))}
      rim(S,WALK[1]+18.2,-Y,21,()=>'#2b303a');for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;S.cone(Math.sin(a)*92,-Y-4,Math.cos(a)*92,2.4,2.4,Y+12,10,'#2b303a');lamp(Math.sin(a)*118,Math.cos(a)*118)}mk(S);
      const O=w.Shape(4096);ring(O,R[1],R[0]-1.6,0,i=>i%8<4?'#e08a63':'#cf7a55');ring(O,R[0]-1.6,R[0],.01,i=>i%2?'#ffcb05':'#fbfaf6');rim(O,R[0],-2.5,0,i=>i%2?'#ffcb05':'#fbfaf6');ring(O,R[1],R[0],-2.5,()=>'#2b303a');outer=mk(O);
      const L=w.Shape(2048);L.k=1;ring(L,R[1],R[0],.06,i=>i%4<2?'#ff3b30':'#ff8a5c');lit=mk(L);lit.visible=false;
    }
    hud=h('div',{id:'ichase',class:'party'},h('b',{id:'iclock'}),h('div',{id:'iside'},h('div',{id:'ihurt'}),h('div',{id:'iteam'})),h('div',{id:'iway'},h('i',{},picto('up')),h('span',{})),h('div',{id:'ipop','aria-live':'polite'}),h('div',{id:'icard',role:'status'}));w.box.insertBefore(hud,$('imenu'));w.box.classList.add('chasing');shown='';
  }
  const flash=(id,html)=>{const e=$(id);if(!e)return;if(html)e.replaceChildren(...html);e.classList.remove('on');void e.offsetWidth;e.classList.add('on')},card=(a,b,c='')=>flash('icard',[h('div',{class:'sign '+c},h('b',{},a),h('span',{},b))]),pop=t=>flash('ipop',[t]),put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function paint(){
    if(!on||!hud)return;const g=Net.game,w=W(),me=w.me,l=left(),run=g.phase=='run',early=run&&l>g.len,s=Math.ceil(early?l-g.len:l),big=early;
    put('iclock',['wait','over'].includes(g.phase)?'':big?String(Math.min(3,s)):`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`);$('iclock').classList.toggle('late',run&&!early&&s<=15);$('iclock').classList.toggle('big',big);
    if(big&&s!=paint.s){paint.s=s;Sound.count(false)}if(run&&!early&&paint.s){paint.s=0;Sound.count(true)}
    {
      const e=$('ihurt');e.hidden=out();e.textContent=`${Math.round(dmg)}%`;e.style.setProperty('--h',`hsl(${clamp(48-dmg*.42,0,48)} 100% ${clamp(72-dmg*.08,58,72)}%)`);
      const ids=crewOf().sort((a,b)=>g.lives[b]-g.lives[a]||g.pts[b]-g.pts[a]),key=ids.map(i=>[i,g.lives[i],g.pts[i]]).join();if(key!=shown){shown=key;$('iteam').replaceChildren(...ids.map(i=>h('p',{class:g.lives[i]?'':'no',style:`--p:${PCOL[i]}`},h('i'),h('b',{},i==Net.me?'You':name(i)),h('span',{},...Array.from({length:LIVES},(_,k)=>h('u',{class:k<g.lives[i]?'':'off'}))))))}
      const d=Math.hypot(me.x-site()[0],me.z-site()[1]),late=run&&l<50&&l>45&&d>R[1]-2;$('iway').classList.toggle('off',!late&&g.phase!='wait');$('iway').classList.toggle('bad',late);$('iway').firstChild.hidden=true;if(late)$('iway').lastChild.textContent='The edge falls! To the middle';else $('iway').lastChild.textContent='Waiting for everybody…';
    }
  }
  /* the results, over the picture */
  function sheet(){
    const g=Net.game,e=$('imenu');if(!e)return;if(g.phase!='over'){if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}return}
    const l=here().sort((a,b)=>(g.won.includes(b.id)-g.won.includes(a.id))||g.lives[b.id]-g.lives[a.id]||g.pts[b.id]-g.pts[a.id]),draw=g.won.length==l.length&&l.length>1;e.classList.add('round');e.hidden=false;
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign result y'},picto('derby'),h('h2',{},draw?'A draw!':g.won.length>1?'Shared win!':g.won[0]==Net.me?'You win!':`${name(g.won[0])} wins!`),h('span',{},'Last car on the platform')),
      h('ol',{class:'people tally'},l.map(p=>h('li',{style:`--p:${PCOL[p.id]}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},`${g.pts[p.id]} thrown off`),h('em',{},h('strong',{},coin(),num(g.gain[p.id])))))),
      Bet.line(),Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start())},picto('derby'),'Play again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):Room.waiting()));
  }
  /* the small map: the arena from above. k is pixels for a metre */
  function draw(q,at,k){
    if(!on||!playing())return;const [cx,cz]=site(),[x,y]=at(cx,cz);q.save();
    q.fillStyle='#565e6e';q.beginPath();q.arc(x,y,size()*k,0,7);q.fill();q.lineWidth=5;q.strokeStyle='#ffcb05';q.stroke();q.fillStyle='#d7263d';for(const [a,b] of POSTS){q.beginPath();q.arc(x+a*k,y+b*k,3.4*k,0,7);q.fill()}q.restore();
  }
  return {start,judge,claim,clean,begin,end,news,heard,frame,draw,floor,collide,splash,drop,tip,startAt,tint:id=>PCOL[id],sheet,coat:()=>null,seen:p=>p.ghost?null:p,hides:p=>!!p.ghost&&p.y<Y-3,siren:()=>0,tense:()=>on&&Net.game.phase=='run'?.7:0,get here(){return playing()},get on(){return on&&playing()},test:{site,get dmg(){return dmg},set dmg(v){dmg=v}}};
})();

/* ================= QUICK MESSAGES: tap one, everybody in the room sees it ================= */
const Talk=(()=>{
  const SAYS=['Behind you!','Haha!','Follow me!','Nice one!','Oops, sorry!','Wait for me','Good game','Again?'];let box=null,lastAt=-1e9,shut=0;
  const host=()=>U.view=='open'?document.getElementById('isle'):document.body;
  function close(){box?.remove();box=null;clearTimeout(shut)}
  function open(){if(window.CG?.noChat)return;if(box)return close();if(!Net.on)return;box=h('div',{id:'talk',class:'tapok',role:'menu','aria-label':'Quick messages'},SAYS.map((t,i)=>h('button',{role:'menuitem',onclick:press(()=>{send(i);close()})},t)));host().append(box);shut=setTimeout(close,6000)}
  function show(id,i){if(window.CG?.noChat)return;const t=SAYS[i],who=id==Net.me?'You':Net.who(id)?.name;if(!t||!who)return;const s=`${who}: ${t}`;if(U.view=='open'){Island.note(s);Island.speech(id,t)}else if(U.view=='race'&&RUN.mode=='friends')feed(s,0,0,0,'chat');else return;if(id!=Net.me)Sound.tap()}
  function send(i){const t=performance.now();if(window.CG?.noChat||!Net.on||t-lastAt<700)return;lastAt=t;Net.ev({k:'say',i});show(Net.me,i)}
  addEventListener('keydown',e=>{if(e.repeat||!Net.on||!/^Digit[1-8]$/.test(e.code)||/INPUT|SELECT/.test(e.target.tagName||''))return;if(U.view=='open'||U.view=='race'&&RUN.mode=='friends')send(+e.code[5]-1)});
  return {open,close,show,send,SAYS};
})();
