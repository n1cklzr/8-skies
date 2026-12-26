/* PARTY GAMES for friends, each in an arena of its own out at sea.
   CRASH DERBY: a round platform high above the water. The harder you have been hit, the further the next hit throws you. Three lives; who falls in the sea loses one.
   CAR FOOTBALL: two teams and one big ball.
   The host's phone keeps the score and the ball. Every phone works out its own car, and says so when it has hit somebody or kicked the ball (Net.ev). */
'use strict';
const Party=(()=>{
  const SITE={derby:[0,12000],ball:[-12000,2500]},Y=26,R=[60,37],WALK=[88,97],HX=40,HZ=62,GW=10,GH=7.5,GD=7,BR=2.5,LIVES=3,HEAD=3.2,GOALS=5,PAY={ko:20,win:90,goal:25,draw:40,play:15};
  const TEAM=[['Blue','#3d8bff',[42,116,235]],['Orange','#ff8a1f',[246,122,22]]],SPEC={derby:{top:31,acc:21,brk:36,lat:15,boost:17,drain:.42,turn:1.7},ball:{top:32,acc:22,brk:38,lat:17,boost:16,drain:.34,turn:1.8}},POSTS=[0,1,2].map(i=>[Math.sin(i*2.094+.52)*21,Math.cos(i*2.094+.52)*21]);
  const now=()=>performance.now(),zeros=()=>Array(8).fill(0),W=()=>Island.inside,name=id=>Net.who(id)?.name||'Somebody',here=()=>Net.list.filter(p=>p.can>1),kind=()=>Net.game.kind,playing=()=>kind()=='derby'||kind()=='ball',left=()=>Math.max(0,(Net.game.ends-now())/1000);
  const site=()=>SITE[kind()]||SITE.derby,size=()=>kind()=='derby'&&Net.game.phase=='run'&&left()<45?R[1]:R[0];

  /* ================= THE HOST ================= */
  const fell=new Map();let last=-1,before=-1,born=0;   /* born: when it began. A very short game pays less for the win */
  function start(k){
    const l=here();if(l.length<2)return Net.set({kind:'lobby'});fell.clear();last=before=-1;born=now();const team=zeros(),lives=zeros();l.map(p=>p.id).sort(()=>Math.random()-.5).forEach((id,i)=>{team[id]=i%2;lives[id]=LIVES});
    Net.set({kind:k,phase:'wait',len:k=='derby'?150:180,rest:180,team,lives,pts:zeros(),gain:zeros(),goals:[0,0],by:-1,gold:false,won:[],ends:now()+30000});
  }
  const award=(id,n)=>{const g=Net.game;if(id>=0&&Net.who(id))g.gain[id]+=n};
  function over(won){const g=Net.game;g.phase='over';g.ends=now()+36e5;g.won=won;const all=here().map(p=>p.id);for(const id of all)award(id,PAY.play+(won.length==all.length?PAY.draw:won.includes(id)?Math.round(PAY.win*Math.min(1,.2+(now()-born)/75000)):0));Net.share()}
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=here(),to=(phase,s)=>{g.phase=phase;g.ends=t+s*1000;Net.share()};
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends)to(g.kind=='derby'?'run':'kick',g.kind=='derby'?g.len+HEAD:HEAD);return}
    if(g.phase=='over')return;if(l.length<2)return over(l.map(p=>p.id));
    if(g.kind=='derby'){
      const alive=l.filter(p=>g.lives[p.id]>0);if(alive.length>1&&t<g.ends)return;const rank=p=>g.lives[p.id]*100+g.pts[p.id],best=Math.max(...l.map(rank));return over(l.filter(p=>rank(p)==best).map(p=>p.id));
    }
    const team=i=>l.filter(p=>g.team[p.id]==i).map(p=>p.id),lead=g.goals[0]-g.goals[1],end=()=>over(lead?team(lead>0?0:1):l.map(p=>p.id));
    if(!team(0).length||!team(1).length)return over(team(team(0).length?0:1));
    if(g.phase=='kick'&&t>g.ends){ballReset();return to('run',g.rest)}
    if(g.phase=='goal'&&t>g.ends)return Math.max(...g.goals)>=GOALS||g.gold?end():to('kick',HEAD);
    if(g.phase=='run'&&t>g.ends){if(lead||g.gold)return end();g.gold=true;return to('run',60)}
  }
  /* the ball is in: worked out by the host alone */
  function goal(i){
    const g=Net.game;if(g.phase!='run')return;const own=last>=0&&g.team[last]!=i,by=own?(before>=0&&g.team[before]==i?before:-1):last;g.goals[i]++;g.rest=Math.max(1,(g.ends-now())/1000);g.by=own&&by<0?last:by;if(by>=0){g.pts[by]++;award(by,PAY.goal)}g.phase='goal';g.ends=now()+3400;Net.share();
  }
  function claim(id,m){
    const g=Net.game;if(!Net.host||g.kind!='derby'||g.phase!='run'||m.k!='fell'||!(g.lives[id]>0)||now()-(fell.get(id)||-1e9)<1800)return;fell.set(id,now());
    g.lives[id]--;if(Number.isInteger(m.by)&&m.by!=id&&Net.who(m.by)){g.pts[m.by]++;award(m.by,PAY.ko);g.by=m.by}else g.by=-1;g.out=id;Net.share();
  }
  /* the state as it arrives from the host: only what makes sense is kept */
  function clean(g){
    const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,list=v=>Array.isArray(v)?v:[],eight=(v,m)=>Array.from({length:8},(_,i)=>int(list(v)[i],0,m));
    return {phase:['kick','run','goal','over'].includes(g.phase)?g.phase:'wait',len:int(g.len,60,600),rest:180,team:eight(g.team,1),lives:eight(g.lives,LIVES),pts:eight(g.pts,999),gain:eight(g.gain,9999),goals:[int(list(g.goals)[0],0,99),int(list(g.goals)[1],0,99)],by:int(g.by,-1,7),out:int(g.out,-1,7),gold:!!g.gold,won:list(g.won).slice(0,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8)};
  }

  /* ================= THIS PHONE ================= */
  let on=false,n=-1,phase='',dmg=0,paid=0,lives=0,hurtBy=-1,hurtAt=-9,gone=0,safe=0,want=null,beat=0,shown='',hud=null,stuff=[],outer=null,orb=null,shadow=null,mark=null,lit=null,kicked=-9,sentKick=-9,touched=new Map(),goalsWere=[0,0],tick=0;
  const ball={x:0,y:BR,z:0,vx:0,vy:0,vz:0};
  function ballReset(){Object.assign(ball,{x:0,y:BR+5,z:0,vx:0,vy:0,vz:0});last=before=-1}
  const crewOf=()=>here().map(p=>p.id),out=()=>kind()=='derby'&&Net.game.lives[Net.me]<=0&&['run','over'].includes(Net.game.phase);
  /* where you begin: derby in a circle facing the middle, football in your own half. Whoever is out watches from the walk around the platform */
  function startAt(){
    const g=Net.game,[cx,cz]=site(),ids=crewOf(),i=Math.max(0,ids.indexOf(Net.me));
    if(kind()=='derby'){const a=i/Math.max(2,ids.length)*6.283,r=out()?92:42;return [cx+Math.sin(a)*r,cz+Math.cos(a)*r,a]}
    const t=g.team[Net.me],mates=ids.filter(q=>g.team[q]==t),k=mates.indexOf(Net.me),s=t?-1:1;return [cx+(mates.length<2?0:(k-(mates.length-1)/2)*13),cz+s*(34+(k%2)*8),t?Math.PI:0];
  }
  function place(){const [x,z,yaw]=startAt(),w=W();w.land(x,z,yaw);w.me.nos=Math.max(.6,w.me.nos);w.me.loose=0;w.me.car.group.visible=true;touched.clear()}
  function begin(){
    const g=Net.game;if(!playing()||!Island.ready||on&&n==g.n)return;if(on)tear();on=true;n=g.n;phase='';dmg=0;gone=0;want=null;hurtBy=-1;paid=g.phase=='wait'?0:g.gain[Net.me];lives=g.lives[Net.me];goalsWere=g.goals.slice();safe=0;ballReset();ball.y=BR;
    news.key='';build();D={...driveOf(MINE,FIT),...SPEC[g.kind]};place();W().me.nos=1;Island.redress();Island.people();news();
  }
  function tear(){hud?.remove();hud=null;for(const o of stuff){o.removeFromParent();o.traverse(e=>e.geometry?.dispose())}stuff=[];outer=orb=shadow=lit=null}
  /* leaves the arena: back to the island if the friends go on driving there */
  function end(away){
    if(!on)return;on=false;n=-1;tear();D=driveOf(MINE,FIT);const w=W();if(away)return;if(!w.box)return;const e=$('imenu');if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}w.box.classList.remove('chasing');if(w.me?.car){w.me.car.group.visible=true;w.me.loose=0;Island.redress();w.toRoad();w.land(w.me.x,w.me.z,w.me.yaw)}Island.people();
  }

  /* ---- what happened, told by the host ---- */
  function news(){
    const g=Net.game;if(!on||!playing()||g.n!=n)return;const more=g.gain[Net.me]-paid,run=g.phase=='run';
    if(more>0){paid+=more;addCoins(more);const e=$('icoins');if(e)e.textContent=num(Save.coins)}
    if(g.kind=='derby'){
      if(g.lives[Net.me]<lives){lives=g.lives[Net.me];want=null}
      const key=g.lives.join()+g.pts.join();if(run&&key!=news.key&&g.out>=0&&news.key){const o=g.out,b=g.by;if(b==Net.me&&o!=Net.me){pop(`You threw ${name(o)} off! +${PAY.ko}`);Sound.good();buzz(60)}else if(o!=Net.me)Island.note(b>=0?`${name(b)} threw ${name(o)} off`:`${name(o)} fell off`);if(o!=Net.me&&!g.lives[o])Island.note(`${name(o)} is out!`)}news.key=key;
    }else if(g.goals[0]+g.goals[1]>goalsWere[0]+goalsWere[1]){
      const i=g.goals[0]>goalsWere[0]?0:1,mine=g.team[Net.me]==i;goalsWere=g.goals.slice();card(`Goal for ${TEAM[i][0]}!`,g.by<0?`${g.goals[0]} : ${g.goals[1]}`:g.team[g.by]==i?`${name(g.by)} scored. ${g.goals[0]} : ${g.goals[1]}`:`An own goal by ${name(g.by)}! ${g.goals[0]} : ${g.goals[1]}`,'t'+i);Sound[mine?'good':'bad']();buzz(90);party(i);
    }
    if(g.phase!=phase){const was=phase;phase=g.phase;
      if(phase=='kick'){place();if(!Net.host)ballReset();ball.y=BR+5;if(was=='wait'||!was)card(`You play for ${TEAM[g.team[Net.me]][0]}`,`Push the ball into the ${TEAM[1-g.team[Net.me]][0].toLowerCase()} goal. First to ${GOALS}, or the best after 3 minutes.`,'t'+g.team[Net.me])}
      if(phase=='run'){if(g.kind=='derby')card('Crash derby','Push the others off the platform! The more damage you have, the further you fly.','y');else if(g.gold)card('Next goal wins!','One more minute.','y')}
      if(phase=='over'){tally('friend');keep(1);news.key='';Sound[g.won.includes(Net.me)?'good':'bad']();if(g.gain[Net.me])Sound.cash()}
    }
    paint();sheet();
  }
  /* words from another phone: they hit me, or they kicked the ball */
  function heard(id,m){
    if(!on||!playing())return;const w=W(),t=w.clock;
    if(m.k=='bump'&&m.to===Net.me){if(t-(touched.get(id)??-9)<.45)return;const l=Math.hypot(m.x,m.z)||1;touched.set(id,t);knock(id,m.x/l,m.z/l,clamp(m.s,0,60),clamp(m.s,0,60))}
    else if(m.k=='kick'&&Net.host&&kind()=='ball'&&Net.game.phase=='run'){if(Math.hypot(m.p[0]-ball.x,m.p[2]-ball.z)>16||Math.hypot(...m.v)>80)return;const a=Math.min(.2,(Net.who(id)?.rtt||0)/2000);kicker(id);ball.x=clamp(m.p[0]+m.v[0]*a,-HX+BR,HX-BR);ball.y=clamp(m.p[1],BR,25);ball.z=clamp(m.p[2]+m.v[2]*a,-HZ-GD,HZ+GD);[ball.vx,ball.vy,ball.vz]=m.v}
  }
  const kicker=id=>{if(id!=last){before=last;last=id}};
  const ballNow=()=>on&&kind()=='ball'&&Net.host?[ball.x,ball.y,ball.z,ball.vx,ball.vy,ball.vz].map(v=>Math.round(v*100)/100):null;
  function ballNews(b){
    if(!on||kind()!='ball'||Net.host||!Array.isArray(b)||b.length!=6||!b.every(Number.isFinite))return;const lag=Net.lag/1000;if(W().clock-kicked<.2+lag)return;
    const a=Math.min(.3,lag/2),x=b[0]+b[3]*a,z=b[2]+b[5]*a,d=Math.hypot(x-ball.x,z-ball.z),k=d>7?1:.3;ball.x+=(x-ball.x)*k;ball.y+=(b[1]-ball.y)*k;ball.z+=(z-ball.z)*k;ball.vx=b[3];ball.vy=b[4];ball.vz=b[5];
  }

  /* ---- a hit: nx,nz points from the other car to mine, their is how fast they came at me, both how fast we met ---- */
  function knock(id,nx,nz,their,both){
    const w=W(),me=w.me,t=w.clock,derby=kind()=='derby';if(t<safe||gone)return;const f=derby?their*dmg/62:0,v=both*.75+f;me.vx+=nx*v;me.vz+=nz*v;me.drift=null;me.loose=Math.min(1.5,.25+their*.02*(1+dmg/90));
    if(derby&&their>3){dmg=Math.min(250,dmg+their*.75);hurtBy=id;hurtAt=t;if(their>9){me.vy=Math.min(11,their*.12*(1+dmg/80));me.air=true;Tricks.land(me,false)}paint()}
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
    if(kind()=='derby'){for(const [a,b] of POSTS){const dx=x-cx-a,dz=z-cz-b,d=Math.hypot(dx,dz)||.01;if(d<4.2&&me.y<Y+4){const nx=dx/d,nz=dz/d,v=-(me.vx*nx+me.vz*nz);x=cx+a+nx*4.2;z=cz+b+nz*4.2;if(v>0){me.vx+=nx*(v+Math.max(9,v*.9));me.vz+=nz*(v+Math.max(9,v*.9));me.drift=null;me.loose=.5;Sound.thud();W().shake(.25)}}}
      const d=Math.hypot(x-cx,z-cz);
      /* whoever is still in cannot land on the walk: its wall throws them back */
      if(!out()&&Net.game.phase!='over'){if(d>WALK[0]-3){const nx=(x-cx)/d,nz=(z-cz)/d,v=me.vx*nx+me.vz*nz;x=cx+nx*(WALK[0]-3);z=cz+nz*(WALK[0]-3);if(v>0){me.vx-=nx*v*1.4;me.vz-=nz*v*1.4}}}
      else if(d>WALK[0]-2&&d<WALK[1]+2&&me.y>Y+6){const k=clamp(d,WALK[0]+1.5,WALK[1]-1.5)/d;x=cx+(x-cx)*k;z=cz+(z-cz)*k}return [x,z]}
    let a=x-cx,b=z-cz;const wall=(nx,nz)=>{const v=-(me.vx*nx+me.vz*nz);if(v>0){me.vx+=nx*v*1.35;me.vz+=nz*v*1.35;if(v>7){me.drift=null;Sound.thud();W().shake(Math.min(.35,v*.012))}}};
    if(Math.abs(b)>HZ-1.4){if(Math.abs(a)<GW+.4){if(Math.abs(a)>GW-1.3){wall(-Math.sign(a),0);a=Math.sign(a)*(GW-1.3)}if(Math.abs(b)>HZ+GD-1.6){wall(0,-Math.sign(b));b=Math.sign(b)*(HZ+GD-1.6)}}else if(Math.abs(b)>HZ+1){wall(-Math.sign(a),0);a=Math.sign(a)*(GW-1.3)}else{wall(0,-Math.sign(b));b=Math.sign(b)*(HZ-1.4)}}
    if(Math.abs(a)>HX-1.4){wall(-Math.sign(a),0);a=Math.sign(a)*(HX-1.4)}return [cx+a,cz+b];
  }
  const floor=(x,z)=>{const [cx,cz]=site(),a=x-cx,b=z-cz;if(kind()=='ball')return Math.abs(a)<HX+30&&Math.abs(b)<HZ+30?Y:null;const d=a*a+b*b;return d<size()**2?Y:d>WALK[0]**2&&d<WALK[1]**2?Y+9:null};
  /* the car went into the sea */
  function splash(){
    const w=W(),g=Net.game;if(gone)return;if(kind()!='derby'||g.phase!='run'){place();return}
    gone=w.clock+1.5;const by=w.clock-hurtAt<6?hurtBy:-1;want={k:'fell',by,t:-9,of:g.lives[Net.me]};w.me.car.group.visible=false;w.shake(.5);Sound.crash();buzz(120);const l=g.lives[Net.me]-1;card(by>=0?`${name(by)} threw you off!`:'You fell off!',l>0?`${l} ${l==1?'life':'lives'} left`:'You are out. Watch the others!','r');
  }

  /* ---- the ball ---- */
  function roll(dt){
    const b=ball,g=Net.game;b.vy-=22*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const k=Math.exp(-(b.y<BR+.1?.42:.08)*dt);b.vx*=k;b.vz*=k;
    if(b.y<BR){b.y=BR;if(b.vy<-2){if(b.vy<-7)bounce(-b.vy);b.vy*=-.62}else b.vy=0}if(b.y>21){b.y=21;b.vy=-Math.abs(b.vy)*.5}
    const mouth=Math.abs(b.x)<GW-BR*.5&&b.y<GH-BR*.35;
    if(Math.abs(b.z)>HZ-BR){const s=Math.sign(b.z);if(mouth||Math.abs(b.z)>HZ+.5){if(Math.abs(b.x)>GW-BR){b.x=Math.sign(b.x)*(GW-BR);b.vx*=-.5}if(Math.abs(b.z)>HZ+GD-BR){b.z=s*(HZ+GD-BR);b.vz*=-.15}if(b.y>GH-BR){b.y=GH-BR;b.vy=-Math.abs(b.vy)*.4}}else{b.z=s*(HZ-BR);if(b.vz*s>0){bounce(Math.abs(b.vz));b.vz*=-.78}}}
    if(Math.abs(b.x)>HX-BR){const s=Math.sign(b.x);b.x=s*(HX-BR);if(b.vx*s>0){bounce(Math.abs(b.vx));b.vx*=-.78}}
    const v=Math.hypot(b.vx,b.vy,b.vz);if(v>52){b.vx*=52/v;b.vy*=52/v;b.vz*=52/v}
    if(Net.host&&g.phase=='run'&&Math.abs(b.z)>HZ+BR*.55)goal(b.z>0?1:0);
  }
  const bounce=v=>{if(v>9&&W().clock-tick>.12){tick=W().clock;Sound.thud()}};
  function kick(){
    const w=W(),me=w.me,[cx,cz]=site(),b=ball,sn=-Math.sin(me.yaw),cs=-Math.cos(me.yaw),dx=b.x-me.x+cx,dz=b.z-me.z+cz,dy=b.y-(me.y-Y),lf=dx*sn+dz*cs,lr=dx*-cs+dz*sn,c=me.c,qf=clamp(lf,-c.L/2,c.L/2),qr=clamp(lr,-c.W/2,c.W/2),qy=clamp(dy,.3,Math.min(1.5,c.H));
    let nf=lf-qf,nr=lr-qr,ny=dy-qy;const d=Math.hypot(nf,nr,ny);if(d>BR||d<.01)return;nf/=d;nr/=d;ny/=d;const nx=nf*sn-nr*cs,nz=nf*cs+nr*sn,vn=(me.vx-b.vx)*nx+(me.vz-b.vz)*nz+(0-b.vy)*ny;
    b.x+=nx*(BR-d);b.z+=nz*(BR-d);b.y=Math.max(BR,b.y+ny*(BR-d));if(vn>0){b.vx+=nx*vn*1.35;b.vz+=nz*vn*1.35;b.vy+=ny*vn*1.1+Math.min(7,vn*.24);me.vx-=nx*vn*.1;me.vz-=nz*vn*.1;if(vn>6){Sound.thud();buzz(20)}}
    kicked=w.clock;if(Net.host)kicker(Net.me);else if(w.clock-sentKick>.07){sentKick=w.clock;Net.ev({k:'kick',p:[b.x,b.y,b.z],v:[b.vx,b.vy,b.vz]})}
  }

  /* ---- many times a second. Answers whether the car has to stand still ---- */
  function frame(dt){
    if(!on||!playing())return false;const g=Net.game,w=W(),me=w.me,t=w.clock,run=g.phase=='run',derby=g.kind=='derby',early=derby&&run&&left()>g.len;beat++;me.nos=Math.min(1,me.nos+dt*.07);
    for(const p of w.pals.values()){p.ghost=derby&&(!(g.lives[p.id]>0)||p.y<Y-3);if(p.car&&p.ghost&&p.y<1)p.car.group.visible=false}
    if(derby){
      if(want){if(g.lives[Net.me]<want.of||!run)want=null;else if(t-want.t>.45){want.t=t;Net.claim({k:'fell',by:want.by})}}
      if(gone&&t>gone&&!want){gone=0;dmg=0;hurtBy=-1;safe=t+2;if(g.lives[Net.me]>0&&run){const [cx,cz]=site(),a=Math.random()*6.283;w.land(cx+Math.sin(a)*9,cz+Math.cos(a)*9,a);me.y=Y+16;me.air=true;me.vy=0;me.car.group.visible=true;me.nos=1;me.loose=0}else place()}
      const l=left(),late=run&&l<50;if(outer){const k=run&&l<45?(45-l)**2*7:0;outer.position.y=-k;outer.visible=k<60;lit.visible=late&&l>45&&t%.4<.2}
      if(late&&!news.warned){news.warned=1;Island.note('The edge is about to fall!');Sound.count(1)}if(!late)news.warned=0;if(safe>t)me.car.group.visible=t%.2<.13;else if(!gone&&safe){safe=0;me.car.group.visible=true}
    }else{
      const go=run||g.phase=='goal';if(go){let s=Math.min(dt,.1);while(s>.0001){const d=Math.min(s,1/90);if(run&&!early)kick();roll(d);s-=d}}else{ball.y=Math.max(BR,ball.y-dt*9)}
      const [cx,cz]=site(),v=Math.hypot(ball.vx,ball.vz);orb.position.set(cx+ball.x,Y+ball.y,cz+ball.z);if(v>.3)orb.rotateOnWorldAxis(orb.axis.set(ball.vz/v,0,-ball.vx/v),v/BR*dt);shadow.position.set(cx+ball.x,Y+.12,cz+ball.z);shadow.scale.setScalar(1+ball.y*.03);shadow.material.opacity=clamp(.55-ball.y*.02,.12,.55);mark.position.set(cx+ball.x,Y+ball.y+BR+1.6+Math.sin(t*5)*.25,cz+ball.z);
      for(let i=bits.length;i--;){const b=bits[i];b.v-=14*dt;b.m.position.x+=b.x*dt;b.m.position.z+=b.z*dt;b.m.position.y+=b.v*dt;b.m.rotation.x+=dt*6;b.m.rotation.y+=dt*4;if(b.m.position.y<Y){b.m.removeFromParent();bits.splice(i,1)}}
    }
    if(beat%4==0)paint();return g.phase!='run'&&g.phase!='goal'||early||!!gone||out();
  }
  /* confetti at the goal */
  let bits=[],paper=null;function party(i){const w=W(),T=w.T,[cx,cz]=site();if(calm)return;paper||={g:new T.PlaneGeometry(.55,.35)};for(let k=0;k<70;k++){const m=new T.Mesh(paper.g,new T.MeshBasicMaterial({color:k%3?TEAM[i][1]:'#ffffff',side:2}));m.position.set(cx+(Math.random()-.5)*GW*2,Y+3,cz+(i?1:-1)*(HZ+2));w.scene.add(m);bits.push({m,x:(Math.random()-.5)*16,z:(i?-1:1)*Math.random()*26,v:8+Math.random()*13})}}

  /* ================= WHAT YOU SEE ================= */
  function build(){
    const w=W(),T=w.T,S=w.Shape(30000),[cx,cz]=site(),TAU=Math.PI*2,mk=(S,k=w.surface())=>{const m=new T.Mesh(S.done(),k);m.material.side=2;m.position.set(cx,Y,cz);w.scene.add(m);stuff.push(m);return m},seats=['#e4572e','#ffcb05','#45d0ff','#7bd94a','#f5f4ef','#b08cff','#ff5a8a'];
    /* rows of people: a coloured body and a head, both only seen from the front */
    const fan=(x,y,z,nx,nz)=>{const r=Math.random();if(r<.12)return;const c=seats[Math.floor(Math.random()*7)],s=.42,tx=-nz,tz=nx,h2=.95+Math.random()*.25,q=(a,b,e)=>[x+tx*a+nx*e,y+b,z+tz*a+nz*e];S.quad(q(-s,0,0),q(s,0,0),q(s*.8,h2,0),q(-s*.8,h2,0),c);S.quad(q(-.22,h2,.02),q(.22,h2,.02),q(.22,h2+.46,.02),q(-.22,h2+.46,.02),r>.6?'#e8b48c':'#9a6a48')};
    const lamp=(x,z)=>{S.box(x,9,z,1.2,30,1.2,'#2a2e36');S.box(x,39,z,9,4.500,1.400,'#1a1d22',{yaw:Math.atan2(-x,-z)});S.k=1;for(let i=-1;i<2;i++)for(const e of[1.1,3.2]){const l=Math.hypot(x,z),nx=-x/l,nz=-z/l;S.box(x+nx*.8-nz*i*2.7,39+e-.6,z+nz*.8+nx*i*2.7,1.9,1.3,.3,'#fffbe6',{yaw:Math.atan2(-x,-z)})}S.k=0};
    if(kind()=='derby'){
      const N=48,ring=(S,r0,r1,y,f)=>{for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,p=(t,r)=>[Math.sin(t)*r,y,Math.cos(t)*r];S.quad(p(a,r1),p(b,r1),p(b,r0),p(a,r0),f(i))}},rim=(S,r,y0,y1,f,r2=r)=>{for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU;S.quad([Math.sin(a)*r2,y0,Math.cos(a)*r2],[Math.sin(b)*r2,y0,Math.cos(b)*r2],[Math.sin(b)*r,y1,Math.cos(b)*r],[Math.sin(a)*r,y1,Math.cos(a)*r],f(i))}};
      ring(S,0,8,.03,i=>'#ffcb05');ring(S,8,9,.03,()=>'#14171c');ring(S,9,R[1]-1.2,0,i=>i%8<4?'#aab4c6':'#98a2b6');ring(S,R[1]-1.2,R[1],0,()=>'#fbfaf6');rim(S,R[1],-4,0,i=>i%2?'#fbfaf6':'#d7263d');rim(S,R[1],-Y-4,-4,()=>'#4a5262',7);
      for(const [a,b] of POSTS){S.cone(a,0,b,3.1,2.7,3.2,18,'#d7263d');S.cone(a,1,b,3.15,3.05,1,18,'#fbfaf6');S.k=1;S.cone(a,3.2,b,2.6,1.6,.6,18,'#ffd84a');S.k=0}
      /* the walk for those who are out, and the stands behind it */
      ring(S,WALK[0],WALK[1],9,i=>i%2?'#3b414e':'#434a58');rim(S,WALK[0],7.5,9,()=>'#ffcb05');rim(S,WALK[0]+.2,9,10,i=>i%4<2?'#fbfaf6':'#d7263d');for(let r=0;r<7;r++){ring(S,WALK[1]+r*2.6,WALK[1]+2.6+r*2.6,10+r*1.7,()=>'#5b6474');rim(S,WALK[1]+r*2.6,9+(r?r*1.7-.7:0),10+r*1.7,()=>'#343a46')}
      for(let r=0;r<7;r++)for(let i=0,m=130+r*8;i<m;i++){const a=i/m*TAU,q=WALK[1]+1.4+r*2.6;fan(Math.sin(a)*q,10+r*1.7,Math.cos(a)*q,-Math.sin(a),-Math.cos(a))}
      rim(S,WALK[1]+18.2,-Y,21,()=>'#2b303a');for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;S.cone(Math.sin(a)*92,-Y-4,Math.cos(a)*92,2.4,2.4,Y+12,10,'#2b303a');lamp(Math.sin(a)*118,Math.cos(a)*118)}mk(S);
      const O=w.Shape(4096);ring(O,R[1],R[0]-1.6,0,i=>i%8<4?'#e08a63':'#cf7a55');ring(O,R[0]-1.6,R[0],.01,i=>i%2?'#ffcb05':'#14171c');rim(O,R[0],-2.5,0,i=>i%2?'#ffcb05':'#14171c');ring(O,R[1],R[0],-2.5,()=>'#2b303a');outer=mk(O);
      const L=w.Shape(2048);L.k=1;ring(L,R[1],R[0],.06,i=>i%4<2?'#ff3b30':'#ff8a5c');lit=mk(L);lit.visible=false;
    }else{
      const line=(x,z,a,b)=>S.quad([x-a/2,.04,z+b/2],[x+a/2,.04,z+b/2],[x+a/2,.04,z-b/2],[x-a/2,.04,z-b/2],'#f4f7ee'),arc=(r,z,from,to)=>{const m=30;for(let i=0;i<m;i++){const a=from+(to-from)*i/m,b=from+(to-from)*(i+1)/m,p=(t,q)=>[Math.sin(t)*q,.05,z+Math.cos(t)*q];S.quad(p(a,r+.25),p(b,r+.25),p(b,r-.25),p(a,r-.25),'#f4f7ee')}};
      const out2=17;S.quad([-HX-out2,-.05,HZ+out2],[HX+out2,-.05,HZ+out2],[HX+out2,-.05,-HZ-out2],[-HX-out2,-.05,-HZ-out2],'#3b4350');for(let i=0;i<12;i++){const a=-HZ+i*HZ/6,b=a+HZ/6;S.quad([-HX,0,b],[HX,0,b],[HX,0,a],[-HX,0,a],i%2?'#3fa34d':'#48b257')}
      for(const e of[-1,1]){line(e*(HX-1),0,.5,HZ*2-2);line(0,e*(HZ-1),HX*2-2,.5);line(0,e*(HZ-13),36,.5);for(const q of[-18,18])line(q,e*(HZ-7),.5,12)}line(0,0,HX*2-2,.5);arc(10,0,0,TAU);
      for(const e of[-1,1]){
        const c=TEAM[e<0?1:0][1],dark=e<0?'#b85a0c':'#1f55b0';
        /* boards around the field, in the colour of the team whose half it is */
        for(let i=0;i<8;i++)S.box(e*(HX+.3),0,-HZ+HZ/8+i*HZ/4,.6,1.3,HZ/4,TEAM[i<4?1:0][1],{roof:'#fbfaf6'});for(const q of[-1,1])S.box(q*(GW+HX)/2,0,e*(HZ+.3),HX-GW,1.3,.6,c,{roof:'#fbfaf6'});
        /* the goal: frame, floor and net */
        S.quad([-GW,.03,e*HZ],[GW,.03,e*HZ],[GW,.03,e*(HZ+GD)],[-GW,.03,e*(HZ+GD)],dark);for(const q of[-1,1])S.box(q*(GW+.35),0,e*HZ,.8,GH+.8,.8,'#fbfaf6');S.box(0,GH,e*HZ,GW*2+1.5,.8,.8,'#fbfaf6');
        for(let i=0;i<=10;i++){const x=-GW+i*GW/5;S.box(x,0,e*(HZ+GD),.1,GH,.1,'#dfe6ea');S.box(x,GH,e*(HZ+GD/2),.1,.1,GD,'#dfe6ea')}for(let i=0;i<=4;i++){S.box(0,i*GH/4,e*(HZ+GD),GW*2,.1,.1,'#dfe6ea');for(const q of[-1,1])S.box(q*GW,i*GH/4,e*(HZ+GD/2),.1,.1,GD,'#dfe6ea')}for(const q of[-1,1])for(let i=1;i<4;i++)S.box(q*GW,0,e*(HZ+i*GD/4),.1,GH,.1,'#dfe6ea');
      }
      /* stands on four sides */
      for(let s=0;s<4;s++){const side=s%2,L=side?HZ:HX,off=(side?HX:HZ)+out2,yaw=s*Math.PI/2,c=Math.cos(yaw),n=Math.sin(yaw),q=(a,y,b)=>[a*c+b*n,y,-a*n+b*c];
        for(let r=0;r<9;r++){const y=2.5+r*1.7,b=off+r*2.5;S.quad(q(-L-out2,y,b),q(L+out2,y,b),q(L+out2,y,b+2.5),q(-L-out2,y,b+2.5),'#5b6474');S.quad(q(-L-out2,r?y-1.7:-1,b),q(L+out2,r?y-1.7:-1,b),q(L+out2,y,b),q(-L-out2,y,b),r?'#343a46':s==0?TEAM[0][1]:s==2?TEAM[1][1]:'#2b303a');for(let i=0,m=Math.floor((L+out2)*2/1.75);i<m;i++){const p=q(-L-out2+(i+.5)*1.75,y,b+1.3);fan(p[0],p[1],p[2],-n,-c)}}
        S.quad(q(-L-out2,-Y,off+22.5),q(L+out2,-Y,off+22.5),q(L+out2,18,off+22.5),q(-L-out2,18,off+22.5),'#2b303a')}
      for(const a of[-1,1])for(const b of[-1,1]){lamp(a*(HX+out2+12),b*(HZ+out2+12));S.cone(a*(HX+10),-Y-4,b*(HZ+10),5,5,Y+3,10,'#2b303a')}mk(S);
      /* the ball: white with dark patches */
      const m=document.createElement('canvas');m.width=512;m.height=256;const q=m.getContext('2d');q.fillStyle='#f8f8f4';q.fillRect(0,0,512,256);q.fillStyle='#20242c';for(const [lat,k,o] of[[90,1,0],[27,5,0],[-27,5,.5],[-90,1,0]])for(let i=0;i<k;i++){const u=(i+o)/k*512,v=(90-lat)/180*256,sx=Math.min(8,1/Math.max(.12,Math.cos(lat*Math.PI/180)));for(const s of[-512,0,512]){q.beginPath();for(let e=0;e<5;e++){const a=e/5*TAU-Math.PI/2;q.lineTo(u+s+Math.cos(a)*27*sx,v+Math.sin(a)*27)}q.fill()}}
      const tx=new T.CanvasTexture(m);orb=new T.Mesh(new T.SphereGeometry(BR,28,18),new T.MeshBasicMaterial({map:tx}));orb.axis=new T.Vector3;
      /* a little shade on the underside, so that it looks round */
      {const c=orb.geometry.attributes.position,a=new Float32Array(c.count*3);for(let i=0;i<c.count;i++)a.fill(1,i*3,i*3+3);orb.geometry.setAttribute('color',new T.BufferAttribute(a,3))}
      const halo=new T.Mesh(new T.SphereGeometry(BR*1.01,24,16),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;void main(){float l=dot(normalize(n),normalize(vec3(-.35,.85,-.4)));gl_FragColor=vec4(.08,.1,.2,clamp(.42-.5*l,0.,.55));}'}));
      const grp=new T.Group();grp.add(orb,halo);orb.position.set(0,0,0);w.scene.add(grp);stuff.push(grp);halo.onBeforeRender=()=>{halo.position.copy(orb.position);halo.updateMatrixWorld()};
      const sc=document.createElement('canvas');sc.width=sc.height=64;const g2=sc.getContext('2d'),gr=g2.createRadialGradient(32,32,6,32,32,32);gr.addColorStop(0,'#000');gr.addColorStop(1,'#0000');g2.fillStyle=gr;g2.fillRect(0,0,64,64);shadow=new T.Mesh(new T.PlaneGeometry(BR*2.6,BR*2.6),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;w.scene.add(shadow);stuff.push(shadow);
      const M=w.Shape(64);M.k=1;M.cone(0,0,0,.02,.8,1.1,4,'#ffcb05');mark=new T.Mesh(M.done(),w.surface());mark.material.side=2;w.scene.add(mark);stuff.push(mark);
      /* clear walls above the boards */
      for(const [x,z,l,r] of[[HX+.3,0,HZ*2,1],[-HX-.3,0,HZ*2,1],[0,HZ+.3,HX*2,0],[0,-HZ-.3,HX*2,0]]){const p=new T.Mesh(new T.PlaneGeometry(l,14),new T.MeshBasicMaterial({color:'#dff2ff',transparent:true,opacity:.07,side:2,depthWrite:false}));p.position.set(cx+x,Y+(r?8.3:GH+7.8),cz+z);if(r)p.rotation.y=Math.PI/2;p.renderOrder=6;w.scene.add(p);stuff.push(p)}
    }
    hud=h('div',{id:'ichase',class:'party'},h('b',{id:'iclock'}),h('div',{id:'iscore'}),h('div',{id:'iside'},h('div',{id:'ihurt'}),h('div',{id:'iteam'})),h('div',{id:'iway'},h('i',{},picto('up')),h('span',{})),h('div',{id:'ipop','aria-live':'polite'}),h('div',{id:'icard',role:'status'}));w.box.insertBefore(hud,$('imenu'));w.box.classList.add('chasing');shown='';
  }
  const flash=(id,html)=>{const e=$(id);if(!e)return;if(html)e.replaceChildren(...html);e.classList.remove('on');void e.offsetWidth;e.classList.add('on')},card=(a,b,c='')=>flash('icard',[h('div',{class:'sign '+c},h('b',{},a),h('span',{},b))]),pop=t=>flash('ipop',[t]),put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function paint(){
    if(!on||!hud)return;const g=Net.game,w=W(),me=w.me,l=left(),run=g.phase=='run',derby=g.kind=='derby',early=derby&&run&&l>g.len,s=Math.ceil(early?l-g.len:g.phase=='kick'?l:g.phase=='goal'?g.rest:l),big=early||g.phase=='kick';
    put('iclock',['wait','over','goal'].includes(g.phase)?'':big?String(Math.min(3,s)):`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`);$('iclock').classList.toggle('late',run&&!early&&s<=15);$('iclock').classList.toggle('big',big);
    if(big&&s!=paint.s){paint.s=s;Sound.count(false)}if(run&&!early&&paint.s){paint.s=0;Sound.count(true)}
    if(derby){
      const e=$('ihurt');e.hidden=out();e.textContent=`${Math.round(dmg)}%`;e.style.setProperty('--h',`hsl(${clamp(48-dmg*.42,0,48)} 100% ${clamp(72-dmg*.08,58,72)}%)`);
      const ids=crewOf().sort((a,b)=>g.lives[b]-g.lives[a]||g.pts[b]-g.pts[a]),key=ids.map(i=>[i,g.lives[i],g.pts[i]]).join();if(key!=shown){shown=key;$('iteam').replaceChildren(...ids.map(i=>h('p',{class:g.lives[i]?'':'no',style:`--p:${PCOL[i]}`},h('i'),h('b',{},i==Net.me?'You':name(i)),h('span',{},...Array.from({length:LIVES},(_,k)=>h('u',{class:k<g.lives[i]?'':'off'}))))))}
      const d=Math.hypot(me.x-site()[0],me.z-site()[1]),late=run&&l<50&&l>45&&d>R[1]-2;$('iway').classList.toggle('off',!late&&g.phase!='wait');$('iway').classList.toggle('bad',late);$('iway').firstChild.hidden=true;if(late)$('iway').lastChild.textContent='The edge falls! To the middle';else $('iway').lastChild.textContent='Waiting for everybody…';
    }else{
      const key=g.goals.join()+g.phase;if(key!=shown){shown=key;$('iscore').replaceChildren(h('b',{class:'t0'},String(g.goals[0])),h('b',{class:'t1'},String(g.goals[1])))}
      const [cx,cz]=site(),x=cx+ball.x-me.x,z=cz+ball.z-me.z,y=me.yaw,a=Math.atan2(x*Math.cos(y)-z*Math.sin(y),-x*Math.sin(y)-z*Math.cos(y)),e=$('iway'),off=g.phase=='wait'?false:!run||Math.abs(a)<.5;e.classList.toggle('off',off);e.firstChild.hidden=g.phase=='wait';e.lastChild.textContent=g.phase=='wait'?'Waiting for everybody…':'Ball';e.firstChild.style.transform=`rotate(${a.toFixed(2)}rad)`;
    }
  }
  /* the results, over the picture */
  function sheet(){
    const g=Net.game,e=$('imenu');if(!e)return;if(g.phase!='over'){if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}return}
    const derby=g.kind=='derby',l=here().sort((a,b)=>(g.won.includes(b.id)-g.won.includes(a.id))||g.lives[b.id]-g.lives[a.id]||g.pts[b.id]-g.pts[a.id]),draw=g.won.length==l.length&&l.length>1,t=g.goals[0]>g.goals[1]?0:1;e.classList.add('round');e.hidden=false;
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign result '+(derby?'y':draw?'y':'t'+t)},picto(derby?'derby':'ball'),h('h2',{},draw?'A draw!':derby?g.won.length>1?'Shared win!':g.won[0]==Net.me?'You win!':`${name(g.won[0])} wins!`:`${TEAM[t][0]} wins!`),h('span',{},derby?'Last car on the platform':`${g.goals[0]} : ${g.goals[1]}`)),
      h('ol',{class:'people tally'},l.map(p=>h('li',{style:`--p:${derby?PCOL[p.id]:TEAM[g.team[p.id]][1]}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},derby?`${g.pts[p.id]} thrown off`:`${g.pts[p.id]} ${g.pts[p.id]==1?'goal':'goals'}`),h('em',{},h('strong',{},coin(),num(g.gain[p.id])))))),
      Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start(g.kind))},picto(derby?'derby':'ball'),'Play again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):h('p',{class:'sign w say'},`Waiting for ${name(0)}.`)));
  }
  /* the small map: the arena from above. k is pixels for a metre */
  function draw(q,at,k){
    if(!on||!playing())return;const [cx,cz]=site(),[x,y]=at(cx,cz);q.save();
    if(kind()=='derby'){q.fillStyle='#565e6e';q.beginPath();q.arc(x,y,size()*k,0,7);q.fill();q.lineWidth=5;q.strokeStyle='#ffcb05';q.stroke();q.fillStyle='#d7263d';for(const [a,b] of POSTS){q.beginPath();q.arc(x+a*k,y+b*k,3.4*k,0,7);q.fill()}}
    else{q.fillStyle='#48b257';q.fillRect(x-HX*k,y-HZ*k,HX*2*k,HZ*2*k);q.strokeStyle='#fff';q.lineWidth=3;q.strokeRect(x-HX*k,y-HZ*k,HX*2*k,HZ*2*k);q.beginPath();q.moveTo(x-HX*k,y);q.lineTo(x+HX*k,y);q.stroke();for(const i of[0,1]){q.fillStyle=TEAM[i][1];q.fillRect(x-GW*k,y+(i?-HZ-GD:HZ)*k,GW*2*k,GD*k)}q.fillStyle='#fff';q.strokeStyle='#14171c';q.lineWidth=4;q.beginPath();q.arc(x+ball.x*k,y+ball.z*k,8,0,7);q.fill();q.stroke()}q.restore();
  }
  /* the camera leans towards the ball */
  const gaze=()=>{if(!on||kind()!='ball'||!orb)return 0;const me=W().me,[cx,cz]=site(),x=cx+ball.x-me.x,z=cz+ball.z-me.z,a=Math.atan2(x*Math.cos(me.yaw)-z*Math.sin(me.yaw),-x*Math.sin(me.yaw)-z*Math.cos(me.yaw));return -clamp(a,-.75,.75)*.55*clamp(2.6-Math.abs(a),0,1)};
  const tint=id=>kind()=='ball'?TEAM[Net.game.team[id]][1]:PCOL[id];
  return {start,judge,claim,clean,begin,end,news,heard,frame,draw,floor,collide,splash,ballNow,ballNews,startAt,gaze,tint,sheet,coat:id=>kind()=='ball'?TEAM[Net.game.team[id]][2]:null,seen:p=>p.ghost?null:p,hides:p=>!!p.ghost&&p.y<Y-3,siren:()=>0,tense:()=>on&&Net.game.phase=='run'?.7:0,get here(){return playing()},get on(){return on&&playing()},test:{ball,site,get dmg(){return dmg},set dmg(v){dmg=v},TEAM}};
})();

/* ================= QUICK MESSAGES: tap one, everybody in the room sees it ================= */
const Talk=(()=>{
  const SAYS=['Behind you!','Haha!','Follow me!','Nice one!','Oops, sorry!','Wait for me','Good game','Again?'];let box=null,lastAt=-1e9,shut=0;
  const host=()=>U.view=='open'?document.getElementById('isle'):document.body;
  function close(){box?.remove();box=null;clearTimeout(shut)}
  function open(){if(box)return close();if(!Net.on)return;box=h('div',{id:'talk',class:'tapok',role:'menu','aria-label':'Quick messages'},SAYS.map((t,i)=>h('button',{role:'menuitem',onclick:press(()=>{send(i);close()})},t)));host().append(box);shut=setTimeout(close,6000)}
  function show(id,i){const t=SAYS[i],who=id==Net.me?'You':Net.who(id)?.name;if(!t||!who)return;const s=`${who}: ${t}`;if(U.view=='open'){Island.note(s);Island.speech(id,t)}else if(U.view=='race'&&RUN.mode=='friends')feed(s,0,0,0,'chat');else return;if(id!=Net.me)Sound.tap()}
  function send(i){const t=performance.now();if(!Net.on||t-lastAt<700)return;lastAt=t;Net.ev({k:'say',i});show(Net.me,i)}
  addEventListener('keydown',e=>{if(e.repeat||!Net.on||!/^Digit[1-8]$/.test(e.code)||/INPUT|SELECT/.test(e.target.tagName||''))return;if(U.view=='open'||U.view=='race'&&RUN.mode=='friends')send(+e.code[5]-1)});
  return {open,close,show,send,SAYS};
})();
