/* THE RACE: driving, traffic, stunts, police, power-ups, rivals, every way to play, and the controls. */
'use strict';
const TRAFFIC=[17,20,24];                                /* metres per second, by lane */
/* what every stunt is worth, before the multiplier. SHARE is how much of that is paid in coins; the rest only counts for the score and the nitro */
const SHARE=.25;
const PAY={
  close:['Close pass',2],razor:['Razor pass',4],truck:['Truck squeeze',3],needle:['Split two cars',12],gap:['Through the gap',5],head:['Head-on pass',8],
  dodge:['Last second dodge',6],sling:['Slingshot',5],shoulder:['Shoulder pass',3],weave:['Weaver',6],triple:['Triple overtake',3],shred:['Traffic shredder',8],
  fast:['Flat out',4],line:['Perfect coin line',4],clean:['Clean kilometre',8],zone:['New world',10],cam:['Speed camera',0],wild:['Wild weather survived',18],draft:['Slipstream',1],wrong:['Wrong side of the road',1],
  coin:['Coins picked up',1],cop:['Police car wrecked',10],block:['Roadblock beaten',14],spikes:['Spikes dodged',8],escape:['Escaped the police',0],check:['Checkpoint',8],goal:['Daily challenge',0],mission:['Missions',0],lesson:['First lesson',0],round:['Lap prizes',0]
};
const PAINT=['#f2f0ea','#2e7fb8','#f0b429','#3b4048','#6fae9e','#d8794a','#a9b4bd','#8e2f3c','#4a6b8a','#e9e4d6'];
const STREET=['pip','pip','dart','nami','nami','yoru','meister','meister','konsul','bison','arc','mesa','fjell'];
const KIND={car:[1.8,4.3],taxi:[1.8,4.4],van:[2.04,5.5],truck:[2.45,9.4],bus:[2.5,11.2]};
const CHECK=600, FINISH=2400, line=()=>RUN.dist||FINISH;                            /* metres between time-trial checkpoints, and the length of a race */

let mode='idle',RUN={mode:'endless'},G=null,MINE=myCar(),FIT=myCfg(),D=driveOf(MINE,FIT);
let idle=0,spare=0,nextPic=0,cars=[],coins=[],things=[],sparks=[],keys={},shake=0,last=0,fade=0,flash=0,dirty=false,beats=0,printed='';
const fresh=()=>({bite:0,z:0,z0:0,x:0,vx:0,push:0,v:0,steer:0,braking:false,score:0,lives:3,nos:.4,safe:0,time:0,burn:false,passes:0,skid:false,
  coins:0,hot:0,banked:0,chain:0,chainT:0,topMulti:1,log:{},stunts:0,draft:0,draftCar:null,draftPay:0,fast:0,wrong:0,weave:0,side:0,recent:[],hitKm:false,odo:0,
  nextCoins:0,nextPow:0,nextWx:0,nextOn:0,line:0,streak:0,streakT:0,world:null,worlds:new Set(),seen:{},pow:{magnet:0,shield:0,slow:0,double:0},flat:0,
  heat:0,star:0,flee:0,bust:0,chill:12,hunt:0,cops:[],copT:0,nextBlock:0,heli:null,escapes:0,count:0,clock:0,nextCheck:0,checks:0,riv:null,goalDone:false,levels:[],rounds:0});
const far=()=>G.z-G.z0, rules=()=>RUN.mode=='story'?Story.rules:MODES[RUN.mode], raceLike=()=>['rival','trial','friends','ghost'].includes(RUN.mode)||G.tale?.k=='race';
const worldAt=z=>{const u=lapPos(z);let k=0;while(u>=START[k+1])k++;return ROUTE[k]};

/* ================= STARTING A RUN ================= */
function begin(run={}){
  RUN={mode:Save.mode,world:Save.from,...run};
  const M=rules(),daily=RUN.mode=='daily'?challenge():null,rv=RUN.mode=='rival'?RIVALS.find(r=>r.id==RUN.rival):null,crew=RUN.mode=='friends';if(!crew)RUN.dist=rv?rv.dist:0;RUN.daily=daily;RUN.foe=rv;
  /* a race against the last rival counts as lost until it is won, so leaving halfway does not save the row of wins */
  if(rv?.wins){RUN.row=Save.riv[rv.id]?0:Save.st.row||0;Save.st.row=0}
  if(Save.miss.some(m=>m.done))freshMissions();
  MINE=daily?CAR[daily.car]:myCar();FIT=daily?newCfg(MINE):myCfg();D=driveOf(MINE,FIT);
  forget();const here=crew||RUN.mode=='ghost'||RUN.ch!=null;buildRoute(daily||here||rv?.wins?ORDER:openWorlds());const w=daily?daily.world:here?RUN.world:rv?rv.world:RUN.world>=0&&worldOpen(RUN.world)?RUN.world:startWorld();
  G=fresh();G.z=G.z0=worldStart(w);G.lives=M.lives;cars=[];coins=[];things=[];sparks=[];shake=flash=0;CAMX=LEAN=SURGE=WASV=0;Smash.start();ROAD.two=RUN.mode=='twoway';ROAD.marks.clear();
  wx.kind=daily?daily.sky:'clear';wx.flash=wx.boom=0;weather(0,w);Wild.start();G.nextWx=daily||here?1e9:G.z+650+random()*600;
  G.nextCoins=G.z+110;G.nextPow=G.z+(rv?700:380)+random()*150;G.nextBlock=1e9;
  if(M.ready)G.count=3.3;else G.v=D.top*.62;
  if(RUN.mode=='trial'){G.clock=34;checkpoint(G.z+CHECK)}
  if(rv){const c=CAR[rv.car];G.riv={model:rv.car,c:rv.paint,tag:rv.name,x:4.3,tx:4.3,z:G.z,w:c.W,l:c.L,now:0,top:rv.speed,think:0,lane:0,style:rv.style,gas:0,rest:5};G.x=0;overhead(G.z0+line(),'Finish',1)}
  if(perk('start'))G.nos=1;if(perk('shield')&&M.lives)G.pow.shield=POWER.shield[2];Ribbon.clear();
  $('chat').hidden=RUN.mode!='friends';Talk.close();if(RUN.mode=='boss')Chiefs.begin();Chiefs.draw();if(RUN.mode=='truck')Rigs.begin();if(RUN.mode=='story')Story.begin();Rigs.panel();
  Lesson.stop();if(RUN.mode=='lesson')Lesson.begin();
  if(crew)grid();else if(RUN.mode=='ghost')Ghosts.begin();else if(!Lesson.on)for(let z=G.z+90;z<G.z+320;z+=G.rig?90:rv||G.boss?64:42)spawn(z);
  keys={};swipe.to=G.x;
}
/* a race with friends: places on the grid, and traffic that is the same on every phone because it is worked out from the same seed */
function grid(){
  const g=Net.game.grid,i=max(0,g.indexOf(Net.me)),r=dice(RUN.seed);G.x=LANES[i%3];G.z=G.z0-floor(i/3)*7;G.nextPow=1e9;overhead(G.z0+line(),'Finish',1);G.green=0;
  G.pals=[];G.plan=planRoad(r);
}
function planRoad(r){const p=[];for(let l=0;l<3;l++)for(let z=130+r()*90;z<line()+1500;z+=95+r()*150){const t=r(),kind=t<.66?'car':t<.8?'van':t<.9?'truck':'bus';p.push({z,l,t:kind,m:STREET[floor(r()*STREET.length)],c:PAINT[floor(r()*PAINT.length)]})}return p}
function planned(){
  for(const p of G.plan){if(p.on)continue;const z=G.z0+p.z+TRAFFIC[p.l]*G.time;if(z<G.z+320&&z>G.z-20){p.on=true;const k=p.t=='car'?CAR[p.m]:null;cars.push({t:p.t,model:k?p.m:null,z,lane:p.l,to:p.l,x:LANES[p.l],v:TRAFFIC[p.l],c:p.c,w:k?k.W:KIND[p.t][0],l:k?k.L:KIND[p.t][1],ttc:9,wait:1e9})}}
}
function crewCars(dt){
  const now=Net.others;G.pals=G.pals.filter(p=>now.some(o=>o.id==p.id));
  for(const o of now){
    const n=Net.news(o.id);if(!n)continue;const [z,x,v,f]=n.d;let p=G.pals.find(p=>p.id==o.id);const tz=G.z0+z+v*n.age;
    if(!p){const c=CAR[o.car];G.pals.push(p={id:o.id,model:o.car,c:o.cfg.paint,tag:o.name,x,z:tz,w:c.W,l:c.L,lane:0,now:v})}
    p.now=v;p.z+=v*dt;const d=tz-p.z;p.z=abs(d)>40?tz:p.z+d*min(1,dt*5);p.x+=(clamp(x,-8,8)-p.x)*min(1,dt*10);p.burn=!!f;
    if(G.count<=0&&mode=='play'&&abs(p.z-G.z)<4&&abs(p.x-G.x)<(p.w+D.w)/2-.1){const e=sign(G.x-p.x)||1;G.push=e*3.2;if((G.rub=(G.rub||0)-dt)<=0){G.rub=.4;Sound.thud();burst((p.x+G.x)/2,.7,G.z+2,6)}}
  }
}
function overhead(z,text,flag){ROAD.marks.set(floor(z/SEG),{text,flag,ic:flag?'check_':'time',bg:flag?'#14171c':'#00703c',ink:'#ffffff'})}
function checkpoint(z){G.nextCheck=z;overhead(z,'Checkpoint')}

/* ================= TRAFFIC ================= */
function vehicle(z,lane,small,on){
  const r=random(),town=[CITY,HARBOUR].includes(where(z,EASE).id),t=on||small||r<.62?(town&&!on&&random()<.4?'taxi':'car'):r<.8?'van':town||r<.86?'bus':'truck';
  const model=t=='car'?pick(STREET):t=='taxi'?'meister':null,k=model&&CAR[model];
  return {t,model,z,lane,on,x:LANES[lane],to:lane,v:on?19+random()*7:TRAFFIC[lane]+random()*2-(KIND[t][1]>9?1.5:0),c:t=='taxi'?'#f4b821':t=='bus'?pick(['#c8372d','#2b7a6b','#2e6fb0']):pick(PAINT),
    w:k?k.W:KIND[t][0],l:k?k.L:KIND[t][1],ttc:9,wait:2+random()*6};
}
const barrier=z=>Wild.blocks(z)||things.some(b=>(b.kind=='block'||b.kind=='spikes')&&z>b.z-60&&z<b.z+45);
function spawn(z){
  if(barrier(z))return;
  const lanes=ROAD.two?[1,2]:[0,1,2],near=cars.filter(c=>!c.on&&abs(c.z-z)<26).map(c=>c.lane),open=lanes.filter(l=>!near.includes(l));
  if(!near.length&&random()<(RUN.mode=='rival'?.12:ROAD.two?.2:.36)){            /* a pair, side by side: a chance to split them */
    const [a,b]=ROAD.two?[1,2]:pick([[0,1],[1,2],[1,2],[0,2]]),A=vehicle(z,a,true),B=vehicle(z+random()*3-1.5,b,true);
    A.v=B.v=TRAFFIC[1];A.wait=B.wait=99;cars.push(A,B);
  }else if(new Set(near).size<lanes.length-1&&open.length)cars.push(vehicle(z,pick(open)));
}
function layCoins(){
  const z=G.nextCoins,id=++G.line,kind=pick(['lane','lane','split','snake','edge']),n=kind=='snake'?12:8,l=pick(ROAD.two&&random()<.7?LANES.slice(1):LANES),e=pick([-1,1]);
  for(let j=0;j<n;j++)coins.push({coin:true,z:z+j*6,id,n,x:kind=='lane'?l:kind=='split'?e*2.15:kind=='edge'?e*6.7:sin(j*.55)*4.3*e});
  G.nextCoins+=n*6+70+random()*90;
}

/* ================= COINS AND STUNTS ================= */
const multi=()=>min(5,1+floor(G.chain/4));
const extra=()=>Star.pay()*(1+(G.burn?1:0)+(G.pow.double>0?1:0)+(Wild.double?1:0)+(inTunnel(G.z)?0:wx.pay))*rules().pay;
/* the part of a stunt that is paid out. What is lost by rounding down is kept for the next one */
function share(w){const v=w*SHARE+(G.bits||0),c=floor(v);G.bits=v-c;return c}
/* one small sign at a time, always in the same spot: a new one slides over the last. A red warning gets most of a second to itself first */
let warned=-1e9,feedLater=0;
function feed(t,c,big,bad,ic,place){
  const wait=warned+850-performance.now();clearTimeout(feedLater);if(!bad&&wait>0){feedLater=setTimeout(()=>mode=='play'&&feed(t,c,big,bad,ic,place),wait+10);return}if(bad)warned=performance.now();
  const f=$('feed'),d=h('div',{class:'sign'+(big?' big':'')+(bad?' bad':'')+(place?' spot':'')},ic&&picto(ic),h('span',{},t),c?h('em',{},'+'+num(c),coin()):null);
  while(f.children.length>1)f.firstChild.remove();f.firstChild?.classList.add('old');f.append(d);setTimeout(()=>d.remove(),1350);
}
const jolt=v=>{shake=calm||!Save.set.shake?0:max(shake,v)},buzz=ms=>{if(Save.set.buzz&&navigator.vibrate)try{navigator.vibrate(ms)}catch{}};
/* while the police are after you, coins go into a pot that you only keep if you get away */
function earn(k,c,points){const l=G.log[k]??={n:0,c:0};l.n++;l.c+=c;if(G.star)G.hot+=c;else G.coins+=c;G.score+=points??c*10}
/* once round all eight skies in one run: a prize that grows with every circle, and one of your cars back */
const lapsCount=()=>['endless','twoway','relax'].includes(RUN.mode);
const roundPay=n=>round((500+250*(n-1))*min(1,rules().pay)/10)*10;
function fullCircle(){
  const n=++G.rounds,c=roundPay(n),back=rules().lives>1&&G.lives<rules().lives,top=n>(Save.st.rounds||0),l=G.log.round??={n:0,c:0};l.n++;l.c+=c;G.coins+=c;G.score+=c*10;G.nos=1;if(back)G.lives++;if(top)Save.st.rounds=n;bank();window.CG?.happy();
  const e=$('round'),d=h('div',{},h('b',{},n>1?`${n} full circles!`:'Full circle!'),h('p',{},'You drove through all 8 skies'),h('strong',{},'+'+num(c),coin()),h('small',{},(back?'One car back. ':'')+`Next circle: ${num(roundPay(n+1))}`));e.replaceChildren(d);setTimeout(()=>d.remove(),4200);Sound.cash();buzz(90);
}
function stunt(k,label,base){
  G.chain++;G.chainT=4.5*(perk('chain')||1);G.stunts++;Lesson.did(k);Story.did(k);
  const b=(base??PAY[k][1])*(k=='razor'&&perk('razor')||1),w=max(1,b*multi()*extra()*D.bonus),c=share(w);
  earn(k,c,round(w)*32);G.nos=min(1,G.nos+(.07+min(w,300)*.001)*(['close','razor','truck'].includes(k)&&perk('fill')||1));feed(label||PAY[k][0],c,c>=10,0,k=='zone'?'w'+G.world:k,k=='zone');Sound.stunt(480+min(G.chain,14)*45,b>=8);
  if(['close','razor','truck'].includes(k))tally('close');if(MISSIONS[k]&&k!='close')tally(k);
  if(multi()>G.topMulti){G.topMulti=multi();reach('mult',G.topMulti)}
  if(!['cop','block','spikes','check','clean','zone','wild'].includes(k))heatUp(b/38);
}
function passed(c,gap,dx){
  G.passes++;
  const rel=G.v-c.now;if(rel>6&&gap<3.2)Sound.pass(dx/5,(1-gap/3.4)*min(1,rel/36),c.l>9);if(c.hit||G.safe||rel<4)return;
  if(c.on){if(gap<1.25){stunt('head');if(random()<.6)Sound.horn(330)}else if(c.ttc<.7)stunt('dodge');return}
  const mid=G.z+D.l/2,o=cars.find(o=>o!==c&&!o.on&&!o.hit&&!o.pair&&sign(o.x-G.x)!=sign(dx)&&abs(o.z+o.l/2-mid)<9);
  if(o&&!c.pair){
    const g2=abs(o.x-G.x)-(o.w+D.w)/2;
    if(gap<1&&g2<1){stunt('needle');c.pair=o.pair=true}
    else if(gap<2.9&&g2<2.9){stunt('gap');c.pair=o.pair=true}
  }
  const close=gap<1.05;
  if(close&&!c.pair)stunt(gap<.4?'razor':c.l>9?'truck':'close');
  if(close&&random()<.22)Sound.horn(c.l>9?190:360);
  if(c.ttc<.55)stunt('dodge');
  if(abs(G.x)>6&&gap<1.9&&G.time-(G.edge??-9)>6){G.edge=G.time;stunt('shoulder')}          /* sitting on the edge of the road is not a way to get rich */
  if(G.draftCar===c&&G.draft>.6){stunt('sling');G.nos=min(1,G.nos+.12*(perk('sling')||1));G.v+=5*(perk('sling')||1)}
  if(close){const s=sign(dx);G.weave=s!=G.side?G.weave+1:1;G.side=s;if(G.weave==4){stunt('weave');G.weave=1}}
  G.recent=G.recent.filter(t=>G.time-t<2.4);G.recent.push(G.time);
  if(G.recent.length==3)stunt('triple');if(G.recent.length==5){stunt('shred');G.recent=[]}
}

/* ================= POWER-UPS ================= */
function layPower(){
  const kinds={trial:['clock','clock','clock','shield'],rival:['shield'],relax:['magnet','double','slow']}[RUN.mode]||['magnet','shield','slow','double'];
  things.push({kind:'power',k:pick(kinds),z:G.nextPow,x:pick(LANES),draw:drawPower});G.nextPow+=(540+random()*380)*(perk('luck')||1);
}
function take(p){
  p.gone=true;tally('power');Sound.power();if(p.k=='bolt'){Chiefs.zap();return}if(p.k=='pack'){Story.got();return}feed(POWER[p.k][0],0,1,0,p.k);if(p.k=='clock')G.clock+=5;else G.pow[p.k]=POWER[p.k][2]*(perk('long')||1);
  burst(G.x,1.2,G.z+3,10,POWER[p.k][1]);
}
function burst(x,y,z,n,c){for(let i=0;i<n;i++)sparks.push({x,y,z,c,r:.16,vx:random()*8-4,vy:2+random()*5,vz:G.v+random()*4,t:.4+random()*.3})}

/* ================= POLICE ================= */
function heatUp(x){if(!rules().cops||G.chill>0)return;G.heat=min(5.9,G.heat+x*(G.star?.45:perk('quiet')||1));if(!G.star&&G.heat>=1&&!inTunnel(G.z))wanted()}
function wanted(){
  G.star=1;G.heat=1.05;G.flee=G.bust=G.hot=G.hunt=0;G.copT=.2;G.nextBlock=G.z+800;feed('Police!',0,1,1,'cop');if(!G.seen.cops){G.seen.cops=1;setTimeout(()=>mode=='play'&&feed('Get away to keep your coins',0,0,0,'escape'),700)}
}
function escaped(){
  const bonus=round(G.hot*.35+6*G.star),pot=G.hot;G.star=0;G.heat=0;G.chill=25;G.heli=null;G.coins+=pot+bonus;const l=G.log.escape??={n:0,c:0};l.n++;l.c+=bonus;G.score+=bonus*10;G.escapes++;G.hot=0;
  feed('You got away!',pot+bonus,1,0,'escape');Sound.good();tally('escape');for(const c of G.cops)c.quit=true;things=things.filter(b=>b.kind=='power'||b.z<G.z+150);
}
function wreck(c,mine){
  if(c.dead)return;c.dead=true;c.push=0;burst(c.x,.8,c.z+2,18);if(abs(c.z-G.z)<75){Sound.crash();jolt(.35);if(mine!==false)stunt('cop')}
}
/* can a police car or rival drive at x without meeting anything soon? */
const pathClear=(me,x,ahead)=>!cars.some(o=>o.z+o.l>me.z-1&&o.z<me.z+ahead*(o.on?2.2:1)&&abs(o.x-x)<(o.w+me.w)/2+.2);
function police(dt){
  G.chill=max(0,G.chill-dt);if(!rules().cops)return;
  if(!G.star)G.heat=max(0,G.heat-dt*.01);
  else{
    G.heat=min(5.9,G.heat+dt*(G.tale?0:.016));const s=min(5,floor(G.heat));if(s>G.star){G.star=s;feed(s==5?'Wanted level 5: helicopter':`Wanted level ${s}`,0,1,1,'cop')}
    const alive=G.cops.filter(c=>!c.dead&&!c.quit),need=[0,1,2,2,3,3][G.star]+(Wild.double?1:0);
    if(alive.length<need&&(G.copT-=dt)<=0){const id=G.star>3&&random()<.5?'fjell':'meister',c=CAR[id];G.cops.push({cop:1,model:id,x:pick(LANES),tx:0,z:G.z-(G.hunt>9?64:36),w:c.W,l:c.L,now:G.v+9,push:0,cool:1.2+random(),ram:0,think:0,side:pick([-1,1]),lane:0,gas:G.hunt>9?5+G.star:15+G.star*2});G.copT=10-G.star}
    if(G.star>1&&G.z>G.nextBlock&&!inTunnel(G.z+330)&&!inTunnel(G.z+250)&&far()>400)layBlock();
    if(G.star==5&&!G.heli)G.heli={x:G.x+12,lx:G.x+8,lz:G.z+14};
  }
  if(G.star)G.hunt+=dt;let near=999;
  for(const c of G.cops){
    if(c.dead||c.quit){c.now=max(c.dead?0:12,c.now-(c.dead?24:9)*dt);c.z+=c.now*dt;c.x+=c.push*dt;continue}
    const dz=c.z-G.z,cap=53+G.star*3.4+.38*max(0,D.top-53);near=min(near,abs(dz));
    c.gas-=dt;const reach2=c.gas>0?max(cap+9,G.v+7):cap+3;   /* fresh police keep up with anything; later on, speed wins */
    let want=dz<-42?reach2:dz<-9?max(cap,G.v+5):dz<-2?G.v+3:dz<5?G.v-1.5:G.v-9;want=min(want,reach2);
    c.cool-=dt;c.ram-=dt;if(dz>-7&&dz<4&&c.cool<0){c.ram=.95;c.cool=3.6-G.star*.35;c.side=-c.side}
    c.think-=dt;
    if(c.think<=0){
      c.think=.18;const aimAt=c.ram>0?G.x:dz>-14&&dz<6?clamp(G.x+c.side*2.9,-7,7):G.x;
      if(pathClear(c,aimAt,26))c.tx=aimAt;else if(c.blind!==true){
        const o=[-4.3,0,4.3,-6.7,6.7,2.15,-2.15].filter(x=>pathClear(c,x,24)).sort((a,b)=>abs(a-c.x)-abs(b-c.x))[0];
        if(o!=null)c.tx=o;if(random()<.05+.012*(5-G.star))c.blind=true;            /* now and then one looks the wrong way */
      }
    }
    if(!c.blind)for(const o of cars)if(o.z>c.z&&o.z-c.z-c.l<13&&abs(o.x-c.x)<(o.w+c.w)/2)want=min(want,max(0,o.now)-1);
    c.now+=clamp(want-c.now,-30*dt,17*dt);c.z+=c.now*dt;
    c.x=clamp(c.x+clamp(c.tx-c.x,-1,1)*(c.ram>0?8.5:5.5)*dt+c.push*dt,-7.4,7.4);c.push*=Math.exp(-3*dt);
    if(abs(c.x)>7.3&&abs(c.push)>4)wreck(c);
    for(const o of cars)if(!o.hit&&o.z<c.z+c.l&&o.z+o.l>c.z&&abs(o.x-c.x)<(o.w+c.w)/2-.15){o.hit=true;o.v*=.8;wreck(c);break}
    for(const b of things)if(b.kind=='block'&&!c.through&&c.z+c.l>b.z){c.through=1;c.x=c.tx=LANES[b.gap]}
    /* contact with you: a shove, never a lost life */
    if(!c.dead&&c.z<G.z+D.l&&c.z+c.l>G.z&&abs(c.x-G.x)<(c.w+D.w)/2){
      const d=sign(G.x-c.x)||1,into=G.vx*-d>3;Sound.thud();jolt(.4);burst((c.x+G.x)/2,.7,G.z+1,7);
      if(dz<-2.4){G.v+=2;G.push+=d*1.6;c.now=G.v-6;c.cool=1.6}
      else{G.push=d*(into?2:5.2);c.push=-d*(perk('ram')?17:into?9.5:5);G.v*=.95;c.cool=2.4}
      c.x-=d*.25;c.ram=0;
    }
  }
  for(const c of G.cops)if(!c.dead&&!c.quit)for(const o of G.cops)if(o!==c&&!o.dead&&abs(o.z-c.z)<4.6&&abs(o.x-c.x)<2)c.x+=sign(c.x-o.x||1)*dt*4;
  G.cops=G.cops.filter(c=>c.z>G.z-(c.dead||c.quit?40:170)&&c.z<G.z+300);G.near=near;
  if(!G.star)return;
  let lit=false;if(G.heli){const q=G.heli;q.lz=G.z+3+sin(CLOCK*.8)*3;q.lx+=clamp(G.x-q.lx,-3.4*dt,3.4*dt);q.x+=(q.lx*.5-q.x)*min(1,dt);lit=abs(q.lx-G.x)<2.6;}
  G.flee=near>48&&G.hunt>6?G.flee+dt/(5.5+G.star)*(lit?.5:1)*(perk('lose')||1)*(G.tale?1.7:1):max(0,G.flee-dt*(G.tale?.07:.12));if(G.flee>=1){escaped();return}
  if(near<9&&G.v<21){G.bust+=dt/2.3;if(!G.seen.bust){G.seen.bust=1;feed('Boxed in! Get moving',0,1,1,'bust')}if(G.bust>=1)finish('busted')}else G.bust=max(0,G.bust-dt*.7);
}
function layBlock(){
  const spikes=G.star>3&&random()<.45,z=G.z+330,gap=floor(random()*3);cars=cars.filter(c=>c.z<z-75);
  things.push({kind:spikes?'spikes':'block',z,gap,draw:spikes?drawSpikes:drawBlock});G.nextBlock=G.z+950+random()*650;
  feed(`${spikes?'Spikes':'Roadblock'}: go ${['left','middle','right'][gap]}`,0,1,1,spikes?'spikes':'block');
}
function meetBlock(b){
  b.done=true;const spikes=b.kind=='spikes',hit=[0,1,2].find(l=>l!=b.gap&&abs(G.x-LANES[l])<(spikes?2.05:2.35)+D.w/2-.3);
  if(hit==null){stunt(spikes?'spikes':'block');if(spikes)tally('block');return}
  if(spikes&&perk('spikes')){feed('Your tyres laugh at spikes',0,0,0,'spikes');return}if(spikes){if(G.safe)return;G.flat=7;G.v*=.7;Sound.tyre();feed('Tyres gone!',0,1,1,'tyr')}else crash({x:LANES[hit],z:b.z,now:0,w:4.7,l:2});
}

/* ================= THE RIVAL ================= */
/* how much a rival eases off when far ahead or close ahead, and how much harder they push when behind. The better the league, the less they wait for you */
const EASE_OFF=[[.9,.96,1.09,1.2],[.92,.97,1.08,1.18],[.95,.98,1.07,1.15],[.98,.99,1.06,1.12],[.96,.98,1.04,1.07]];
function rival(dt){
  const r=G.riv,lead=r.z-G.z,at=(r.z-G.z0)/line(),[far2,near2,back,lost]=EASE_OFF[RUN.foe.lg],bully=r.style=='push';r.think-=dt;r.rest-=dt;r.cool=(r.cool||0)-dt;
  if(r.think<=0){r.think=.22;let best=r.x,top=-1e9;const lean=bully&&r.cool<0&&abs(lead)<7;
    for(const x of[-6.2,-4.3,-2.15,0,2.15,4.3,6.2]){let room=80;for(const c of cars)if(abs(c.x-x)<(c.w+r.w)/2+.2){const d=c.z-r.z-r.l;if(d>-c.l-r.l&&d<80)room=min(room,max(-20,d))}const s=room-abs(x-r.x)*4-(abs(x)>5?6:0)-(lean?abs(x-G.x)*7:0);if(s>top){top=s;best=x}}r.tx=best}
  let cap=r.top*1.006*(lead>90?far2:lead>35?near2:lead<-90?lost:lead<-30?back:1);
  /* everybody drives in their own way */
  if(r.style=='start')cap*=at<.35?1.09:.965;else if(r.style=='end')cap*=at<.6?.97:1.07;
  else if(r.style=='nos'||r.style=='boss'){
    const boss=r.style=='boss';if(r.rest<0&&r.gas<=0){r.gas=boss?3.2:2.6;r.rest=boss?9.5:9;if(abs(lead)<60)Sound.whoosh()}
    cap*=(r.gas>0?1.16:.97)*(boss&&at>.85?1.03:1);if((r.gas-=dt)>0)for(const e of[-.45,.45])sparks.push({x:r.x+e,y:.45,z:r.z-.2,c:random()<.5?'#53c8ff':'#ffd46b',r:.17,vx:random()-.5,vy:random(),vz:r.now*.86,t:.22});
  }
  for(const c of cars)if(c.z>r.z&&c.z-r.z-r.l<9&&abs(c.x-r.x)<(c.w+r.w)/2)cap=min(cap,c.now??c.v);
  const pull=r.gas>0?1:1.5*(1-min(1,r.now/cap)**2)+.12,side=min(7.5,r.now*.5)*dt;r.now+=clamp(cap-r.now,-28*dt,(9+r.top*.09)*pull*dt);r.z+=r.now*dt;r.x+=clamp(r.tx-r.x,-side,side);   /* they pull away the way you do */
  if(abs(lead)<4.2&&abs(r.x-G.x)<(r.w+D.w)/2){const d=sign(G.x-r.x)||1;G.push=d*(bully?5:3.2);r.x-=d*.3;r.tx=clamp(r.x-d*2,-6.5,6.5);r.think=.5;r.cool=3;Sound.thud();burst((r.x+G.x)/2,.7,G.z+2,6)}
  const end=G.z0+line();if(G.z+D.l>=end||r.z+r.l>=end)finish(G.z+D.l>=r.z+r.l?'won':'lost');
}

/* ================= MOVING EVERYTHING ================= */
/* how fast the car can move sideways: hardly at all while it barely rolls. And which way it points while it does */
const sideways=()=>min(D.lat+G.v*.05,G.v*.65),heading=()=>G.steer*.72*Math.atan(sideways()/max(G.v,1))*min(1,G.v/6);
function update(raw){
  Smash.record();
  if(G.count>0){const n=Math.ceil(G.count);G.count-=raw;CLOCK+=raw;if(Math.ceil(G.count)!=n)Sound.count(G.count<=0);if(G.count<=0)move(raw);return}
  for(const k in G.pow)if(G.pow[k]>0)G.pow[k]=max(0,G.pow[k]-raw);
  const slow=G.pow.slow>0,dt=raw*(slow?.5:1),side=raw*(slow?.8:1),z0=G.z,M=rules(),tun=inTunnel(G.z),w=worldAt(G.z);
  CLOCK+=dt;G.time+=dt;weather(dt,w);
  const grip=(tun||perk('wet')?1:wx.grip)*(G.flat>0?.7:1);G.flat=max(0,G.flat-dt);
  const easy=raceLike()?1:.72+.28*min(1,far()/2600),cruise=D.top*easy*(G.flat>0?.72:1);
  G.braking=!!keys.brake;{const was=G.burn;G.burn=!!(keys.nos&&G.nos>0&&!G.flat);if(G.burn&&!was&&G.nos>.08){Sound.whoosh();jolt(.16);buzz(25)}}if(G.burn)G.nos=max(0,G.nos-dt*D.drain*(perk('burn')||1));else if(perk('regen'))G.nos=min(1,G.nos+dt*perk('regen'));
  let want=cruise+(G.burn?D.boost:0);if(keys.brake)want=12;G.bite+=((keys.brake?1:0)-G.bite)*min(1,dt*13);
  const scrape=abs(G.x)>7.25;if(scrape&&!perk('edge'))want=min(want,24);
  /* a car pulls hardest when it is slow, and the last bit of its top speed comes softly. Nitro hits at once and then fades the same way */
  const over=G.v-want;if(over>0)G.v=max(want,G.v-(keys.brake?D.brk*grip*(.4+.6*G.bite):min(18,4+over*1.2))*dt);
  else G.v=min(want,G.v+D.acc*(.5+.5*grip)*(G.burn?2*min(1.2,.32-1.1*over/D.boost):1.42*(1-(G.v/want)**2)+.12)*dt);
  if(D.ev&&keys.brake&&G.v>16)G.nos=min(1,G.nos+dt*.16*(perk('brake')||1));
  G.z+=G.v*dt;
  /* steering: the tyres need a moment to answer when the road is wet */
  const s=clamp(steerInput(),-1.5,1.5);G.steer+=(s-G.steer)*min(1,side*D.quick*(abs(s)<abs(G.steer)||s*G.steer<0?1.4:1));   /* straightening up goes quicker than turning in */
  const aimX=G.steer*sideways()-curve(G.z)*G.v*G.v*.13*(1+(1-grip)*1.7);
  G.vx+=(aimX-G.vx)*min(1,side*(grip>.97?45:3+grip*11));G.skid=grip<.97&&abs(G.vx-aimX)>3.2&&G.v>25;
  G.x=clamp(G.x+(G.vx+G.push+(wx.kind=='storm'&&!tun?sin(CLOCK*.7)*sin(CLOCK*1.9)*1.6*wx.dark:0))*side,-7.3,7.3);G.push*=Math.exp(-4.2*side);
  if(scrape&&random()<.5)sparks.push({x:G.x+sign(G.x)*.9,y:.5,z:G.z+random()*3,vx:-sign(G.x)*random()*4,vy:random()*4,vz:G.v*.7,t:.3});
  G.safe=max(0,G.safe-dt);if((G.chainT-=dt)<0)G.chain=0;if((G.streakT-=dt)<0)G.streak=0;

  let ahead=null;const road=things.find(b=>b.kind=='block'&&b.z>G.z-5);
  for(const c of cars){
    if(c.on){c.now=-c.v;c.z-=c.v*dt}
    else{
      let v=c.v;
      for(const o of cars)if(o!==c&&!o.on&&o.z>c.z&&o.z-c.z-c.l<9&&abs(o.x-c.x)<2.4)v=min(v,max(0,(o.now??o.v)-1));
      if(road&&road.z>c.z&&road.z-c.z<80&&abs(c.x-LANES[road.gap])>2)v=min(v,max(0,(road.z-c.z-c.l-5)*.6));
      c.now=(c.now??v)+((v-(c.now??v))*min(1,dt*3));c.z+=c.now*dt;
      if(c.l<9&&far()>900&&!road&&c.to==c.lane&&(c.wait-=dt)<0){
        c.wait=5+random()*8;const n=c.lane+pick([-1,1]);
        if(n>=(ROAD.two?1:0)&&n<3&&c.z-G.z>45&&!cars.some(o=>o!==c&&(o.lane==n||o.to==n)&&abs(o.z-c.z)<18)){c.to=n;c.blink=1.1}
      }
      if(c.to!=c.lane){
        if(c.blink>0)c.blink-=dt;
        else{const d=LANES[c.to]-c.x;c.x+=clamp(d,-2.8*dt,2.8*dt);if(abs(d)<.05)c.lane=c.to}
      }
    }
    const dx=c.x-G.x,gap=abs(dx)-(c.w+D.w)/2,lead=c.z-G.z-D.l+.1,rel=G.v-c.now;
    if(lead>0&&gap<-.1&&rel>6)c.ttc=min(c.ttc,lead/rel);
    if(!c.on&&lead>1&&lead<28&&abs(dx)<1.2&&G.v>18&&!G.safe)ahead=c;
    if(lead<0&&c.z+c.l>G.z&&gap<-.12&&!G.safe){crash(c);if(mode!='play')return}
    if(!c.seen&&c.z+c.l*.5<G.z+D.l/2){c.seen=true;passed(c,gap,dx)}
  }
  cars=cars.filter(c=>c.z>G.z-30&&c.z<G.z+440);
  const front=cars.reduce((m,c)=>c.on?m:max(m,c.z),G.z+80),spread=RUN.mode=='rival'||G.tale?.k=='race'?62:G.tale?54:G.boss?78:G.rig?112:max(24,47-far()/300);
  if(Lesson.on)Lesson.tick(raw);else if(RUN.mode!='friends'&&RUN.mode!='ghost')if(front<G.z+320-spread||random()<dt*(RUN.mode=='rival'||G.tale?.15:.5))spawn(G.z+320);
  if(ROAD.two&&(G.nextOn-=dt)<0){G.nextOn=.75+random()*max(.7,2-far()/5000);if(!inTunnel(G.z+335)&&!barrier(G.z+335))cars.push(vehicle(G.z+335,0,true,true))}

  G.score+=G.v*dt*(G.burn?2:1);
  /* slipstream */
  if(ahead){if(G.draftCar!==ahead){G.draftCar=ahead;G.draft=0;G.draftPay=0}
    G.draft+=dt;G.nos=min(1,G.nos+dt*.12*(perk('draft')||1));if((G.draftPay+=dt)>.8){G.draftPay=0;earn('draft',1,multi()*25);if(!G.seen.draft){G.seen.draft=1;feed('Slipstream: now swing out and pass',0,0,0,'draft')}}}
  /* flat out, or on the wrong side */
  G.fast=G.v>66.7?G.fast+dt:0;if(G.fast>6){G.fast=0;stunt('fast')}
  if(ROAD.two&&G.x<-2.6){if((G.wrong+=dt)>.4){G.wrong=0;{const w=PAY.wrong[1]*multi()*extra();earn('wrong',share(w),round(w)*10)}if(!G.seen.wrong){G.seen.wrong=1;feed('Wrong side pays every second',0,0,0,'wrong')}}}
  /* road-side checks */
  if(floor((G.z-560)/800)>floor((z0-560)/800)&&!tun&&!Lesson.on){
    const k=round(G.v*KMH);printed=`${pace(G.v)} ${paceUnit()}`;if(!calm)flash=.8;Sound.shutter();
    if(k>=190){stunt('cam','Speed camera',round((k-130)/14));heatUp(.3)}else feed('Speed camera: too slow to count',0,0,0,'cam');
  }
  if(far()>30){const id=worldAt(G.z-140);if(G.world!==id){const first=G.world==null;G.world=id;G.worlds.add(id);reach('worlds',G.worlds.size);tally('w'+id);if(first)feed(WORLDS[id].name,0,1,0,'w'+id,1);else stunt('zone',WORLDS[id].name)}}
  if(lapsCount()&&ROUTE.length==8&&far()>=LAP*(G.rounds+1))fullCircle();
  if(floor(far()/1000)>floor((z0-G.z0)/1000)){if(!G.hitKm)stunt('clean');G.hitKm=false}
  if((G.odo+=G.z-z0)>=100){G.odo-=100;tally('km',.1);if(wx.pay>.1&&!tun)tally('wet',.1);reach('runkm',floor(far()/100)/10);reach('runcoins',G.coins)}
  /* changing weather */
  if(G.z>G.nextWx){const old=wx.kind;wx.kind=old!='clear'&&random()<.6?'clear':pick(['clear','rain','rain','fog','storm']);G.nextWx=G.z+600+random()*700;const now=worldAt(G.z+60);if(wx.kind!=old)feed(wx.kind=='clear'?(now==HARBOUR?'Still raining':'Clearing up'):`${skyName(now)}: +${round(SKIES[wx.kind].pay*100)}% coins`,0,0,0,skyIcon(now))}
  /* coins and power-ups on the road */
  if(G.nextCoins<G.z+310)layCoins();if(G.nextPow<G.z+310)layPower();
  for(const c of coins)if(!c.got){
    if(G.pow.magnet>0&&c.z<G.z+32)c.x+=(G.x-c.x)*min(1,dt*7);else if(perk('reach')&&c.z<G.z+13&&abs(c.x-G.x)<3.6)c.x+=(G.x-c.x)*min(1,dt*9);
    if(c.z>z0-1&&c.z<G.z+4.4&&abs(c.x-G.x)<1.5){
      c.got=true;G.streak++;G.streakT=.9;earn('coin',G.pow.double>0?2:1);Sound.coin(G.streak);if(coins.filter(o=>o.id==c.id&&o.got).length==c.n)stunt('line');
      for(let i=0;i<3;i++)sparks.push({gold:1,x:c.x,y:1,z:c.z+1,vx:random()*4-2,vy:2+random()*4,vz:G.v,t:.35});
    }}
  coins=coins.filter(c=>c.z>G.z-20);
  for(const t of things){
    if(t.kind=='power'){if(!t.gone&&t.z>z0-1&&t.z<G.z+D.l&&abs(t.x-G.x)<1.9)take(t)}
    else if(!t.done&&G.z+D.l>t.z){if(t.kind=='wild'||t.load){(t.load?Rigs:Wild).meet(t);if(mode!='play')return;continue}if(t.kind=='slick'){Chiefs.slip(t);continue}meetBlock(t);if(mode!='play')return}
  }
  things=things.filter(t=>!t.gone&&t.z>G.z-30);
  police(dt);if(mode!='play')return;if(G.boss){Chiefs.tick(dt);if(mode!='play')return}if(G.rig){Rigs.tick(dt);if(mode!='play')return}
  Wild.tick(dt);if(mode!='play')return;
  if(G.riv){rival(dt);if(mode!='play')return}
  if(G.pals&&G.z+D.l>=G.z0+line()){finish('line');return}
  if(G.ghost){Ghosts.tick(dt);if(mode!='play')return}
  if(G.tale){Story.tick(dt);if(mode!='play')return}
  if(RUN.mode=='trial'){
    if(G.z>=G.nextCheck){G.checks++;const t=round((max(3.2,13.2-.32*G.checks))*10)/10;G.clock+=t;stunt('check',`Checkpoint: +${t.toFixed(1)} s`,7+G.checks);Sound.good();reach('trial',G.checks);checkpoint(G.nextCheck+CHECK)}
    const was=Math.ceil(G.clock);G.clock-=raw;if(G.clock<5&&Math.ceil(G.clock)!=was)Sound.count(false);if(G.clock<=0){G.clock=0;finish('time');return}
  }
  if(RUN.daily&&!G.goalDone&&!RUN.daily.done&&goalNow()>=RUN.daily.goal.n){G.goalDone=true;Save.dl.done=today();addCoins(RUN.daily.coins);addXp(RUN.daily.xp);feed('Daily challenge done!',RUN.daily.coins,1,0,'daily');Sound.good();keep(1)}
  move(dt);
}
const made=k=>G.log[k]?.n||0;
function goalNow(){return {coins:G.coins,km:floor(far()/100)/10,needle:made('needle'),close:made('close')+made('razor')+made('truck'),dodge:made('dodge'),escape:G.escapes,mult:G.topMulti}[RUN.daily.goal.ev]}
function move(dt){
  sparks=sparks.filter(p=>(p.t-=dt)>0);for(const p of sparks){p.x+=p.vx*dt;p.y=max(0,p.y+p.vy*dt);p.vy-=14*dt;p.z+=p.vz*dt}
  Smash.tick(dt);shake=max(0,shake-dt*2.2);
}
function crash(c){
  if(G.safe)return;const d=G.x<c.x?-1:1,M=rules(),v0=G.v;c.hit=true;if(c.v){c.v*=c.on?.2:1;c.now=max(0,c.now)+9}
  if(RUN.mode=='relax'||Lesson.on){G.safe=.7;G.v=max(14,G.v*.62);G.push=d*5;Sound.thud();burst((G.x+c.x)/2,.7,G.z+3,6);feed('Bump',0,0,0,'crash');return}
  if(G.pow.shield>0){G.pow.shield=0;G.safe=1.3;G.push=d*4;G.v*=.85;Sound.thud();burst(G.x,1,G.z+3,18,'#78cdff');jolt(.5);feed('Shield saved you',0,1,0,'shield');return}
  G.safe=1.8;G.chain=0;G.hitKm=true;G.smash=(G.smash||0)+1;jolt(1);G.v=c.on?5:max(8,max(0,c.now-9)*.6);G.x=clamp(G.x+d*.7,-7,7);swipe.to=G.x;
  burst((G.x+c.x)/2,.7,G.z+3,24);Smash.hit(c,d,v0);Sound.crash();buzz(120);
  if(M.lives){G.lives--;if(G.lives<=0){G.wreck={c,d,v:v0,after:G.v,now:c.now||0};const end=()=>{G.spin=Smash.whirl(d,v0);finish('wrecked')};if(!window.CG?.second(end))end()}else feed(G.lives==1?'Crash! Last car':'Crash!',0,1,1,'crash')}else feed('Crash!',0,1,1,'crash');
}

/* ================= THE END OF A RUN ================= */
function bank(){const d=G.coins-G.banked;if(d>0){G.banked=G.coins;addCoins(d)}keep(1)}
const metres=n=>(n=max(1,round(n)))+(n>1?' metres':' metre');
function finish(why){$('round').replaceChildren();
  if(mode!='play')return;mode='over';letGo();if(G.pals)return finishFriends(why);
  if(RUN.ch!=null&&why=='won'){G.coins+=G.hot;G.hot=G.star=0}
  const s=floor(G.score),dist=far(),lost=G.star?G.hot:0,out=RUN.mode;G.hot=0;let title={wrecked:'Wrecked',busted:'Busted',time:'Time is up',won:'You win!',lost:`${RUN.foe?.name} wins`,quit:'Good drive'}[why],line=`${num(s)} points over ${(dist/1000).toFixed(1)} km, ${G.passes} ${G.passes==1?'vehicle':'vehicles'} overtaken.`,record=false,prize=0,then='',xp=dist/32+G.stunts*1.3;
  if(out=='endless'&&s>Save.best){record=!!Save.best;Save.best=s;if(record)title='New best run'}
  if(out=='twoway'&&s>(Save.rec.twoway||0)){record=!!Save.rec.twoway;Save.rec.twoway=s;if(record)title='New Two-way best'}
  if(out=='trial'){line=`${(dist/1000).toFixed(2)} km and ${G.checks} checkpoint${G.checks==1?'':'s'}.`;xp+=G.checks*8;if(dist>(Save.rec.trial||0)){record=!!Save.rec.trial;Save.rec.trial=round(dist);if(record)title='New trial best'}}
  if(out=='daily'){if(Save.dl.day!=today()){Save.dl.day=today();Save.dl.best=0}if(s>Save.dl.best)Save.dl.best=s;line=`${num(s)} points. ${G.goalDone||RUN.daily.done?'Goal reached.':`Goal: ${RUN.daily.text.toLowerCase()}.`}`}
  if(out=='relax')xp*=.25;
  if(RUN.ch!=null){const r=Story.result(why);title=r.title;line=r.line;prize=r.prize;xp+=r.xp;G.coins+=prize;record=r.good}
  else if(out=='boss'){const r=Chiefs.result(why);title=r.title;line=r.line;prize=r.prize;then=r.then;xp+=r.xp;G.coins+=prize}
  else if(out=='truck'){const r=Rigs.result(why);title=r.title;line=r.line;prize=r.prize;then=r.then;xp+=r.xp;G.coins+=prize}
  else if(out=='ghost'){const r=Ghosts.result();title=r.title;line=r.line;prize=r.prize;record=r.good;G.coins+=prize}
  else if(why=='won'){
    const f=RUN.foe,L=LEAGUES[f.lg],first=!Save.riv[f.id],row=first&&f.wins?RUN.row+1:0;tally('rival');line=`You beat ${f.name} by ${metres(G.z+D.l-G.riv.z-G.riv.l)}.`;
    if(row&&row<f.wins){Save.st.row=row;prize=2500;xp+=500;line+=` That is ${row} of ${f.wins} in a row.`}
    else{
      prize=first?f.prize:round(min(f.prize*.06,600));Save.riv[f.id]=1;if(first&&nextRival())then='Next rival';xp+=first?L.xp:50;
      if(first&&f.wins){if(!Save.own[PRIZE]){Save.own[PRIZE]=newCfg(CAR[PRIZE]);G.levels.push([0,[`${f.name} hands you the keys. The Aphelion is yours!`],0])}}
      else if(first&&beatenIn(f.lg)==inLeague(f.lg).length){const n=LEAGUES[f.lg+1],what=n==LEAGUES[4]?BOSS.name:`The ${n.name} league`;G.levels.push([0,[`${L.name} league won! ${what} ${level()<n.lvl?`waits for you at level ${n.lvl}`:'is next'}.`],0])}
    }G.coins+=prize}
  if(why=='lost'&&RUN.ch==null)line=`Beaten by ${metres(G.riv.z+G.riv.l-G.z-D.l)}. ${RUN.row?`Back to 0 of ${RUN.foe.wins} in a row.`:'Tune your car and try again.'}`;
  if(why=='won'||why=='ghost'&&record||(why=='time'||why=='quit'||RUN.ch!=null)&&record){Sound.good();if(record&&out=='endless'||then)window.CG?.happy()}else if(why!='quit')Sound.bad();Goals.check();
  Save.st.runs=(Save.st.runs||0)+1;Save.st.top=max(Save.st.top||0,round(G.v*KMH));const got=addXp(xp);bank();
  Smash.end(why,()=>results({title,line,lost,prize,got,why,then}));
}
/* the button on the pause page: a drive that counts points gets its receipt like any other, a race you give up takes you back to where you chose it */
function endRun(){
  if(far()>60&&['endless','twoway','trial','daily','relax'].includes(RUN.mode)){mode='play';finish('quit')}
  else toMenu({rival:'rivals',boss:'rivals',truck:'rivals',story:'story',ghost:'ghosts'}[RUN.mode])}
/* everybody's time is counted from their own green light, so a slow connection costs nobody a place */
function finishFriends(why){
  if(why=='line')Net.done(round(performance.now()-G.green));bank();Sound.good();setTimeout(()=>{if(mode=='over'){show('done');friendsResult()}},1500);
}
const nth=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
function friendsResult(){
  const l=Room.order(),at=l.findIndex(p=>p.id==Net.me),over=Net.game.over,me=l[at],t=Net.game.team,duel=t&&Plan.score(l.map(p=>p.id),t,i=>Net.who(i)?.fin);
  if(over&&!G.paid){G.paid=true;tally('friend');const beaten=me?.fin?l.length-1-at:0;G.prize=beaten*45+(me?.fin&&l.length>1?25:0)+(duel&&duel.won==t[Net.me]?40:0);addCoins(G.prize);addXp(G.prize*1.2);if(!at&&beaten)Save.st.friendWins=(Save.st.friendWins||0)+1;Save.st.runs=(Save.st.runs||0)+1;keep(1)}
  const best=l[0]?.fin,first=duel&&over?duel.won<0?'A draw!':`${SIDES[duel.won][0]} wins!`:'';
  $('card').replaceChildren(h('div',{class:'slip'},h('div',{class:'head'},eightLogo({key:'#1c1f24'}),h('div',{},h('h2',{id:'ttl'},first||(!over?me?.fin?`${nth(at+1)} so far`:'Finished':at==0&&me?.fin?'You win!':me?.fin?`${nth(at+1)} place`:'Out of time')),h('small',{},duel?`Blue ${duel.sum[0]} : ${duel.sum[1]} Orange`:`Friends race, ${(line()/1000).toFixed(1)} km`))),
      h('ul',{},l.map((p,i)=>h('li',{},h('span',{},h('i',{class:'pdot',style:`background:${Plan.col(p.id)}`}),`${i+1}. ${p.name}`),h('u'),h('b',{},p.fin?i?`+${((p.fin-best)/1000).toFixed(2)} s`:(p.fin/1000).toFixed(2)+' s':over?'No time':'Driving…')))),
      G.prize?h('div',{class:'sum'},h('span',{},'Prize money'),h('b',{class:'num'},coin(),num(G.prize))):h('p',{class:'txt'},over?'':'Waiting for the others to finish.')),...[Bet.line(),Net.plan.at?Room.waiting():null].filter(Boolean),
    h('div',{class:'stack'},h('button',{class:'cta',id:'again',onclick:press(()=>Room.back())},picto('friends'),'Back to the room')));
}
/* from one race to the next. On CrazyGames an advert may come in between */
const nextRun=go=>window.CG?CG.between(go):go();
const NOT_SHOWN={round:'star',lesson:'check',coin:'coin',draft:'draft',check:'check_',mission:'mission',goal:'daily'};
/* the laps of this run on the report: how many, how far the next one got, and the most ever */
function lapReport(){
  if(!lapsCount())return '';if(ROUTE.length<8)return h('div',{class:'laps'},h('b',{},picto('endless'),'Laps finished'),h('span',{},`Count from level ${max(...Object.values(WORLD_LEVEL))}, with all 8 skies`));
  const n=G.rounds,p=clamp(floor((far()/LAP-n)*100),0,99),best=Save.st.rounds||0;
  return h('div',{class:'laps num'},h('b',{},picto('endless'),'Laps finished',h('strong',{},String(n))),h('i',{},h('u',{style:`width:${p}%`})),h('span',{},`${p}% of lap ${n+1}`),h('em',{},n&&n==best?'Your best!':`Best: ${best}`));
}
function results({title,line,lost,prize,got,why,then}){
  show('done');const fine=title=='Busted',item=(ic,t,n,v,cls)=>h('li',{class:cls||''},h('span',{},picto(ic),t),n?h('span',{},'×'+n):null,h('u'),h('b',{},v));
  const rows=Object.entries(G.log).filter(([,v])=>v.c).sort((a,b)=>b[1].c-a[1].c),top=rows.slice(0,prize?4:5).map(([k,v])=>item(NOT_SHOWN[k]||k,PAY[k][0],v.n,num(v.c))),rest=rows.slice(prize?4:5).reduce((n,[,v])=>n+v.c,0);
  if(rest)top.push(item('plus','Everything else',0,num(rest)));if(prize)top.unshift(item('rival','Prize money',0,num(prize)));if(lost)top.push(item('cop','Taken by the police',0,'−'+num(lost),'gone'));
  const l=levelOf(Save.xp),extra=[h('div',{class:'xp num'},h('span',{},`Level ${l.l}`),h('i',{},h('u',{style:`width:${l.xp/l.need*100}%`})),h('span',{},`+${num(got)} XP`))];
  for(const m of Save.miss.filter(m=>m.done))extra.push(h('p',{class:'win'},`Mission done: ${MISSIONS[m.ev].t(m.n)}`,h('b',{},coin(),' '+num(m.c))));
  for(const [n,news,gift] of G.levels){if(n)extra.push(h('p',{class:'win up'},`Level ${n}!`,gift?h('b',{},coin(),' '+num(gift)):''));for(const t of news)extra.push(h('p',{class:'win up'},t))}
  const next=CARS.find(c=>!Save.own[c.id]&&!c.prize&&!carLocked(c)&&c.price>Save.coins),can=CARS.filter(c=>!Save.own[c.id]&&!c.prize&&!carLocked(c)&&c.price<=Save.coins).pop(),shop=can&&why!='lost',d=new Date();
  $('card').replaceChildren(h('div',{class:'slip'+(fine?' fine':'')},h('div',{class:'head'},fine?picto('bust'):eightLogo({key:'#1c1f24'}),h('div',{},h('h2',{id:'ttl'},title),h('small',{},`${rules().name}, ${d.toLocaleDateString('en',{day:'numeric',month:'short'})} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`))),
      h('p',{class:'txt'},line),lapReport(),h('ul',{},top),h('div',{class:'sum'},h('span',{},'Coins earned'),h('b',{class:'num'},coin(),num(G.coins))),extra,h('div',{class:'code','aria-hidden':'true'})),
    h('div',{class:'stack'},can||next?h('p',{id:'hint',class:'dim'},can?`You can afford the ${can.brand} ${can.name}.`:`${num(next.price-Save.coins)} more coins for the ${next.brand} ${next.name}.`):'',window.CG?.twice()||'',
      then?h('button',{class:'cta',id:'again',onclick:press(()=>toMenu('rivals'))},picto(RUN.mode=='boss'?'cop':RUN.mode=='truck'?'tyr':'rival'),then):h('button',{class:'cta',id:'again',onclick:press(()=>nextRun(()=>RUN.ch!=null?Story.again():RUN.mode=='ghost'?Ghosts.again():start(RUN.mode=='boss'||RUN.mode=='truck'?{mode:RUN.mode,boss:RUN.boss,world:RUN.world}:RUN.mode=='daily'||RUN.mode=='rival'?{mode:RUN.mode,rival:RUN.rival}:{mode:RUN.mode})))},picto(G.taleWon?'book':'again'),RUN.ch!=null?G.taleWon?'Go on':'Try again':RUN.mode=='rival'||RUN.mode=='ghost'?'Race again':RUN.mode=='boss'?'Chase again':'Drive again'),
      h('div',{class:'pair'},RUN.ch!=null?h('button',{class:'cta quiet',onclick:press(()=>toMenu('story'))},picto('book'),'Chapters'):RUN.mode=='ghost'?h('button',{class:'cta quiet',onclick:press(()=>toMenu('ghosts'))},picto('ghost'),'Ghosts'):shop?h('button',{class:'cta quiet',onclick:press(()=>{U.look=can.id;toMenu('market')})},picto('market'),'Car market'):h('button',{class:'cta quiet',id:'tune',onclick:press(()=>toMenu('garage'))},picto('garage'),'Garage'),h('button',{class:'cta quiet',id:'quit',onclick:press(()=>toMenu())},picto('exit'),'Main menu'))));
  $('panel').scrollTop=0;
}
onLevel=(l,news,gift)=>{if(G&&(mode=='play'||mode=='over'))G.levels.push([l,news,gift]);else if(typeof cheer=='function')cheer(`Level ${l}!${news[0]?' '+news[0]:''}`)};
onMission=m=>{if(mode=='play'){feed('Mission done!',m.c,1,0,'mission');Sound.good()}else if(typeof cheer=='function')cheer(`Mission done: ${num(m.c)} coins`)};

/* ================= SCREENS ================= */
function letGo(){keys={};document.querySelectorAll('#pad .on').forEach(b=>b.classList.remove('on'))}
function show(m){mode=m;$('hud').hidden=$('feed').hidden=m=='idle'||m=='done'||m=='pause';$('mid2').hidden=m!='play';$('pad').hidden=m!='play';$('panel').hidden=m!='pause'&&m!='done';if(m!='play'){letGo();$('round').replaceChildren();$('ready').hidden=true;delete shown.readyhidden;$('snap')?.remove();for(const e of $('rear').children)e.hidden=true}}
function start(run){wholeScreen();
  stopPreview();U.view='race';$('shell').hidden=true;$('feed').textContent='';$('round').replaceChildren();warned=-1e9;clearTimeout(feedLater);begin(run);show('play');setView(Save.set.cam);if(!calm)fade=1;last=performance.now();
  $('nlabel').textContent=D.ev?'Boost':'Nitro';$('nos').replaceChild(picto(D.ev?'bat':'nos'),$('nos').children[1]);$('unit').textContent=paceUnit();$('pad').dataset.steer=Save.set.steer;layStrip();
  if(Save.set.steer=='tilt'&&!tilt.on)askTilt().then(ok=>{if(!ok&&Save.set.steer=='tilt'){Save.set.steer='swipe';$('pad').dataset.steer='swipe';store();feed('No tilt here: slide a finger to steer',0,0,0,'swipe')}});
  const hint=RUN.mode=='story'?[TALES[RUN.ch].goal,TALES[RUN.ch].ic]:RUN.mode=='ghost'?[`Beat ${Ghosts.called(G.ghost)}`,'ghost']:RUN.mode=='boss'?['Drive into the Shocks to hit back','bolt']:RUN.mode=='truck'?['Ram the tyres while they glow','tyr']:RUN.mode=='friends'?['First to the finish wins','friends']:RUN.mode=='rival'?[RUN.foe.wins&&!Save.riv[RUN.foe.id]?`Win ${RUN.row+1} of ${RUN.foe.wins} in a row`:`Beat ${RUN.foe.name} to the finish`,'rival']:RUN.mode=='daily'?[RUN.daily.text,'daily']:RUN.mode=='trial'?['Reach the checkpoint in time','trial']:RUN.mode=='twoway'?['Left lane is oncoming','twoway']:!Save.best&&!Lesson.on?[KeyHelp.on?'Steer with ← and →':Save.set.steer=='swipe'?'Slide your finger to steer':Save.set.steer=='tilt'?'Tilt to steer':'Hold the arrows to steer',Save.set.steer]:null;
  if(hint)setTimeout(()=>mode=='play'&&feed(hint[0],0,1,0,hint[1]),500);
}
function toMenu(view){Lesson.stop();if(G&&mode=='pause'){if(RUN.mode=='lesson')Save.st.lesson=1;G.hot=0;bank()}show('idle');$('feed').textContent='';Sound.drive(null);freshMissions();go(view||'home')}
function pausePage(){
  $('card').replaceChildren(h('div',{class:'parked'},h('div',{class:'sq'},picto('parked')),h('div',{},h('h2',{id:'ttl'},'Paused'),h('p',{},`${WORLDS[worldAt(G.z)].name}, ${clockText(hourAt(G.z))}`),h('p',{class:'num'},...(G.pals?['The race goes on without you!']:G.star?[coin(),` ${num(G.hot)} at risk from the police`]:[coin(),` ${num(G.coins)} so far`])))),
    h('div',{class:'stack'},h('button',{class:'cta',id:'again',onclick:press(resume)},picto('up'),'Drive on'),
      h('div',{class:'pair'},h('button',{class:'cta quiet',id:'cams',onclick:press(()=>{nextView();pausePage()})},picto('camera'),`Camera: ${CAM.name}`),h('button',{class:'cta quiet',id:'opts',onclick:press(()=>{$('panel').hidden=true;$('hud').hidden=true;go('settings')})},picto('gear'),'Settings')),
      h('div',{class:G.pals||lite?'':'pair'},G.pals||lite?null:h('button',{class:'cta quiet',onclick:press(()=>Photo.open('race',()=>{show('pause');pausePage()}))},picto('photo'),'Photo mode'),
        h('button',{class:'cta quiet',id:'quit',onclick:press(()=>G.pals?Room.back():endRun())},picto('exit'),G.pals?'Leave this race':'End this run'))),KeyHelp.on?KeyHelp.list():'');
}
function pause(){if(mode!='play')return;bank();show('pause');pausePage()}
function resume(){wholeScreen();U.view='race';$('shell').hidden=true;$('pad').dataset.steer=Save.set.steer;$('unit').textContent=paceUnit();setView(Save.set.cam);show('play');last=performance.now()}
function setView(id){Save.set.cam=CAMS[id]?id:'far';CAM=CAMS[Save.set.cam];size();if(U.view=='race'){filmCar(MINE,FIT);dirty=true}}
function nextView(){const k=Object.keys(CAMS);setView(k[(k.indexOf(Save.set.cam)+1)%k.length]);store()}
/* four levels: how sharp the picture is, and how much is left out. The names are the ones on the settings page */
const GRADE={low:3,medium:1,high:0,ultra:0};
function setGraphics(){if(!(Save.set.gfx in GRADE))Save.set.gfx='medium';setEco(Save.set.gfx);if(U.view=='race'){size();filmCar(MINE,FIT);dirty=true}}
if(typeof ResizeObserver!='undefined'){const o=new ResizeObserver(()=>{const p=$('panel');p.classList.toggle('tall',p.scrollHeight>p.clientHeight+2)});o.observe($('card'));o.observe($('panel'))}
$('pause').onclick=pause;$('chat').onclick=()=>Talk.open();$('camera').onclick=()=>{nextView();feed(`${CAM.name} camera`,0,0,0,'camera')};
/* one still from each camera, for the settings page. The race, if there is one, is put back exactly as it was */
function filmPreview(k,w,h2){
  const was=[G,MINE,FIT,D,cars,coins,things,sparks,CAM,sharp,CLOCK,{...wx},TUN,flash,fade,shake];G=fresh();MINE=myCar();FIT=myCfg();D=driveOf(MINE,FIT);coins=[];things=[];sparks=[];wx.kind='clear';wx.flash=0;
  const st=startWorld();buildRoute(mode=='pause'&&was[0]?ROUTE.slice():ORDER);G.z=G.z0=worldStart(ROUTE.includes(st)?st:ROUTE[0])+SPOT[ROUTE.includes(st)?st:ROUTE[0]]-60;G.v=30;weather(0,st);TUN=0;flash=fade=shake=0;
  cars=[[-4.3,34,'nami','#f2f0ea'],[4.3,52,'bison','#c8372d'],[0,78,'dart','#2e7fb8']].map(([x,z,m,c])=>({model:m,x,z:G.z+z,w:CAR[m].W,l:CAR[m].L,c,lane:0,to:0}));
  CAM=CAMS[k];sharp=1;size(w,h2);filmCar(MINE,FIT);draw(0);const c=document.createElement('canvas');c.width=w;c.height=h2;c.getContext('2d').drawImage(cv,0,0);
  [G,MINE,FIT,D,cars,coins,things,sparks,CAM,sharp,CLOCK]=was;Object.assign(wx,was[11]);[TUN,flash,fade,shake]=was.slice(12);return c;
}
/* the speed camera prints its photograph */
function snapshot(t){
  document.getElementById('snap')?.remove();if(!Studio.ok)return;const c=h('canvas',{width:224,height:168}),p=P(G.x,.75,G.z+1),s=p[2]*sharp,w=5.6*s,k=w*.75;try{c.getContext('2d').drawImage(cv,p[0]*sharp-w/2,p[1]*sharp-k/2,w,k,0,0,224,168)}catch{return}
  const d=h('div',{id:'snap','aria-hidden':'true'},c,t),n=[...$('pows').children].filter(e=>!e.hidden).length;if(n)d.style.marginLeft=(innerHeight<=480?n*50:52)+'px';document.body.append(d);setTimeout(()=>d.remove(),2500);
}

/* ================= HEADS-UP DISPLAY ================= */
const shown={};const put=(id,v)=>{if(shown[id]!==v){shown[id]=v;$(id).textContent=v}},set=(id,p,v)=>{const k=id+p;if(shown[k]!==v){shown[k]=v;if(p=='hidden'||p=='className')$(id)[p]=v;else $(id).style[p]=v}},bar=(id,p,v)=>{const k=id+p;if(shown[k]!==v){shown[k]=v;$(id).style.setProperty(p,v)}};
const skyIcon=w=>{const k=w==HARBOUR&&(wx.kind=='clear'||wx.kind=='fog')?'rain':wx.kind;return k=='clear'?'clear':w==SNOW&&k!='fog'?'snow':w==DESERT&&k=='storm'?'sand':k};
/* the time of day here: it runs from the middle of one world to the middle of the next */
function hourAt(z){
  const u=lapPos(z);let k=0;while(u>=START[k+1])k++;const mid=i=>(START[i]+START[i+1])/2,n=ROUTE.length;let a=k,b=(k+1)%n,d=u-mid(k);if(d<0){b=k;a=(k+n-1)%n;d=u-mid(a);if(d<0)d+=LAP}
  let gap=mid(b)-mid(a);if(gap<=0)gap+=LAP;let h0=HOUR[ROUTE[a]],h1=HOUR[ROUTE[b]];while(h1<=h0)h1+=24;return h0+(h1-h0)*min(1,d/gap);
}
function layStrip(){
  for(const k in shown)delete shown[k];const crew=RUN.mode=='friends',foe=RUN.mode=='rival'||RUN.mode=='ghost'||RUN.mode=='story'&&!!RUN.dist||crew;$('lap').hidden=!foe;$('mid2').className=$('hud').className=foe?'foe':'';if(foe)$('lap').replaceChildren(...(crew?Net.others.map(p=>h('i',{id:'pal'+p.id,style:`background:${Plan.col(p.id)}`})):[h('i',{id:'foe'})]),h('i',{id:'here',style:crew?`background:${PCOL[Net.me]}`:''}),picto('check_'));
  $('mini').replaceChildren(eightLogo({locked:ORDER.filter(w=>!ROUTE.includes(w)),key:'#fff',day:'#8fdcf0'}),h('i',{id:'dot'}));$('mini').hidden=$('hour').hidden=foe;
  $('lives').replaceChildren(...[0,1,2].map(()=>picto('life')));$('stars').replaceChildren(...[0,1,2,3,4].map(()=>picto('star')));$('rear').replaceChildren(...[0,1,2].map(()=>h('div',{hidden:true},picto('cop'),h('span'))));
  $('pows').replaceChildren(...['magnet','shield','slow','double'].map(k=>h('span',{id:'pow-'+k,hidden:true,style:`--c:${POWER[k][1]}`},picto(k))));
}
function hud(){
  put('coins',num(G.coins));put('score',num(G.score));put('speed',String(pace(G.v)));
  if(G.riv){set('here','left',clamp(far()/line()*100,0,100).toFixed(1)+'%');set('foe','left',clamp((G.riv.z-G.z0)/line()*100,0,100).toFixed(1)+'%')}
  else if(G.tale&&RUN.dist){set('here','left',clamp(far()/line()*100,0,100).toFixed(1)+'%');set('foe','hidden',!G.tale.car);if(G.tale.car)set('foe','left',clamp((G.tale.car.z-G.z0)/line()*100,0,100).toFixed(1)+'%')}
  else if(G.ghost){set('here','left',clamp(far()/line()*100,0,100).toFixed(1)+'%');set('foe','left',clamp((G.ghost.z-G.z0)/line()*100,0,100).toFixed(1)+'%')}
  else if(G.pals){set('here','left',clamp(far()/line()*100,0,100).toFixed(1)+'%');for(const p of G.pals)if($('pal'+p.id))set('pal'+p.id,'left',clamp((p.z-G.z0)/line()*100,0,100).toFixed(1)+'%')}
  else{const u=lapPos(G.z);let k=0;while(u>=START[k+1])k++;const p=eightSpot(ROUTE[k],(u-START[k])/(START[k+1]-START[k]));set('dot','left',((p[0]-8)/84*100).toFixed(1)+'%');set('dot','top',((p[1]-4)/114*100).toFixed(1)+'%');const at=floor(hourAt(G.z)*12);if(shown.at!==at){shown.at=at;put('hour',clockText(at/12))}}
  bar('fill','--f',G.nos.toFixed(3));set('mult','className',multi()>1?'on':'');put('mx',String(multi()));set('mt','transform',`scaleX(${clamp(G.chainT/4.5,0,1).toFixed(2)})`);
  const M=rules();set('lives','hidden',!M.lives);if(M.lives&&shown.left!==G.lives){shown.left=G.lives;[...$('lives').children].forEach((e,i)=>e.classList.toggle('off',i>=G.lives))}
  /* what matters most right now, in the middle */
  const cop=G.star>0,trial=RUN.mode=='trial',foe=!!G.riv,crew=!!G.pals,gh=G.ghost,tale=G.tale?Story.text:'',day=RUN.mode=='daily';set('cops','hidden',!cop);set('timer','hidden',G.count>0&&(foe||crew||!!gh)||!trial&&!foe&&!crew&&!gh&&!G.boss&&!G.rig&&!tale&&!Wild.text&&!(day&&!cop));if(Wild.text)put('timer',Wild.text);const bt=G.boss||G.rig;if(bt)put('timer',String(max(0,Math.ceil(bt.clock))));
  if(cop){if(shown.lit!==G.star){shown.lit=G.star;[...$('stars').children].forEach((e,i)=>e.classList.toggle('on',i<G.star))}put('hot',num(G.hot));const bust=G.bust>.05,c='chase';bar(c,'--f',(bust?G.bust:G.flee).toFixed(2));bar(c,'--fc',bust?'#d3222b':'#00a65a');bar(c,'--g',clamp((G.near??999)/70,0,1).toFixed(2));put('fleet',bust?'Boxed in':G.flee>.02?'Losing them':G.near<200?`${round(G.near)} m behind`:'On the way')}
  if(tale&&!Wild.text)put('timer',tale);else if(tale);else if(gh)put('timer',`${G.time.toFixed(1)}  ${gh.gap>=0?'−':'+'}${abs(gh.gap||0).toFixed(1)} s`);else if(trial)put('timer',G.clock.toFixed(1));else if(crew)put('timer',`${nth(1+G.pals.filter(p=>p.z>G.z).length)} of ${G.pals.length+1}`);else if(foe){const d=round(G.z-G.riv.z);put('timer',d>=0?`+${d} m`:`−${-d} m`)}else if(day&&!cop){const q=RUN.daily.goal;put('timer',G.goalDone||RUN.daily.done?'Goal reached':`${q.ev=='km'?goalNow():num(goalNow())} / ${num(q.n)}\n${q.u}`)}
  set('timer','className',(trial&&G.clock<6||bt?.clock<10||tale&&Story.hot||Wild.near>.55?'hot':'')+(day?' small':shown.timer?.length>8?' long':''));
  for(const k in G.pow){const on=G.pow[k]>0;set('pow-'+k,'hidden',!on);if(on)bar('pow-'+k,'--p',min(1,G.pow[k]/POWER[k][2]).toFixed(2))}
  const now=worldAt(G.z),bad=!inTunnel(G.z)&&wx.pay>.08;set('sky','hidden',!bad);if(bad){const ic=skyIcon(now)=='clear'?'rain':skyIcon(now),t=`+${round(wx.pay*100)}%`;if(shown.skyT!=ic+t){shown.skyT=ic+t;$('sky').replaceChildren(picto(ic),t,coin())}}
  const n=G.count>0?Math.ceil(G.count):M.ready&&G.time<.7?0:-1;set('ready','hidden',n<0);if(shown.lamp!=n){shown.lamp=n;$('ready').dataset.n=n}
  /* police behind you, which the camera cannot see */
  let i=0;const back=$('rear').children;for(const c of G.cops){if(c.dead||c.quit||c.z>cz-1||i>2)continue;const e=back[i++];e.style.left=(W>H?clamp(45+(c.x-cx)*4,24,60):clamp(50+(c.x-cx)*7,10,90))+'%';e.lastChild.textContent=`${round(G.z-c.z)} m`}
  if(shown.back!==i){shown.back=i;for(let j=0;j<3;j++)back[j].hidden=j>=i}
}

/* ================= CONTROLS: buttons, swiping, tilting or a keyboard ================= */
const swipe={id:null,from:0,base:0,to:0},tilt={s:0,on:false,seen:0};
function steerInput(){
  const k=(keys.right?1:0)-(keys.left?1:0),q=Save.set.sens;
  if(k){swipe.to=G.x;return k*q}
  if(Save.set.steer=='swipe'){const e=swipe.to-G.x;return abs(e)<.05?0:clamp(e*1.15,-1.25,1.25)}
  if(Save.set.steer=='tilt'&&tilt.on)return clamp(tilt.s*q,-1.3,1.3);
  return 0;
}
for(const b of document.querySelectorAll('[data-k]')){
  const k=b.dataset.k,off=()=>{keys[k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}keys[k]=true;b.classList.add('on')});
  for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,off);
}
cv.addEventListener('pointerdown',e=>{if(mode!='play'||Save.set.steer!='swipe')return;swipe.id=e.pointerId;swipe.from=e.clientX;swipe.base=swipe.to=G.x;try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==swipe.id||mode!='play')return;swipe.to=clamp(swipe.base+(e.clientX-swipe.from)/min(W,520)*17*Save.set.sens,-7.3,7.3);if(abs(swipe.to)>7.2){swipe.base=swipe.to;swipe.from=e.clientX}});
for(const t of['pointerup','pointercancel'])cv.addEventListener(t,e=>{if(e.pointerId===swipe.id)swipe.id=null});
function onTilt(e){
  if(e.gamma==null)return;tilt.seen++;const a=(screen.orientation?.angle??window.orientation??0),q=PI/180,y=sin(e.beta*q),x=cos(e.beta*q)*sin(e.gamma*q);
  /* how far the right edge of the screen hangs lower than the left one, however upright, flat or upside down the phone is held */
  const r=Math.asin(clamp(a==90?y:a==270||a==-90?-y:a==180?-x:x,-1,1))/q;tilt.s=clamp(r/(abs(a)==90||a==270?24:17),-1.3,1.3);if(abs(tilt.s)<.05)tilt.s=0;
}
/* asks for the motion sensor; resolves true only if readings really arrive */
async function askTilt(){
  if(tilt.on)return true;
  /* iPhones ask for permission, and only during a tap, so both requests go out at once */
  const ask=E=>E&&E.requestPermission?E.requestPermission().catch(()=>'denied'):Promise.resolve('granted'),a=ask(window.DeviceMotionEvent),b=ask(window.DeviceOrientationEvent);
  if(await a!='granted'&&await b!='granted')return false;
  addEventListener('deviceorientation',onTilt);await new Promise(r=>setTimeout(r,1200));
  if(!tilt.seen){removeEventListener('deviceorientation',onTilt);return false}return tilt.on=true;
}
addEventListener('contextmenu',e=>{if(!e.target.closest?.('input'))e.preventDefault()});
/* A computer has a keyboard: no big buttons over the road, and a list of the keys instead. A touch on the screen brings the buttons back */
const KeyHelp=(()=>{
  let on=matchMedia('(hover:hover) and (pointer:fine)').matches;const mark=v=>{on=v;document.body.classList.toggle('keys',v)};mark(on);
  addEventListener('pointerdown',e=>{if(on&&e.pointerType=='touch')mark(false)},true);
  addEventListener('keydown',e=>{if(!on&&/^(Arrow|Key[WASD]$|Space)/.test(e.code)&&(U.view=='race'||U.view=='open'))mark(true)},true);
  const ROAD=[[['←','→'],'Steer'],[['↓'],'Brake'],[['Space'],'Nitro'],[['C'],'Camera'],[[window.CG?'P':'Esc'],'Pause']],ISLE=[[['↑'],'Drive, on the island'],[['H'],'Horn, on the island']],DRIVE=[[['↑'],'Drive'],[['↓'],'Brake'],[['←','→'],'Steer'],[['Space'],'Nitro'],[['H'],'Horn'],[['C'],'Camera'],[['R'],'Back to the road'],[[window.CG?'M':'Esc'],'Map']],rows=l=>h('ul',{class:'keylist'},l.map(([k,t])=>h('li',{},...k.map(c=>h('kbd',{},c)),h('span',{},t))));
  return {get on(){return on},list:all=>rows([...ROAD,...(all?ISLE:[])]),isle:()=>rows(DRIVE)};
})();
const KEY={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'nos',ArrowUp:'nos',KeyW:'nos'};
addEventListener('keydown',e=>{
  if((e.code=='KeyP'||e.code=='Escape')&&!e.repeat){if(mode=='pause'&&U.view=='race'&&!window.CG?.offering)resume();else if(mode=='play')pause();return}
  if(e.code=='KeyC'&&mode=='play'&&!e.repeat){nextView();return}
  if(KEY[e.code]&&mode=='play'){keys[KEY[e.code]]=true;e.preventDefault()}
});
addEventListener('keyup',e=>{if(KEY[e.code])keys[KEY[e.code]]=false});
/* Safari zooms in on two quick taps, which is how anyone plays with nitro and steering; so taps on the road and the pedals never reach it */
const noZoom=e=>{if(e.cancelable&&(U.view=='race'&&mode!='pause'||U.view=='open')&&!e.target.closest?.('#pause,#camera,#panel,#tale,#invite,.tapok'))e.preventDefault()};
for(const t of['touchstart','touchend'])document.addEventListener(t,noZoom,{passive:false});
for(const t of['gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
/* Android keeps its own bars round a web page unless the page asks for the whole screen, and it may only ask during a tap. iPhones do not offer this */
let wholeAt=-1e9;
const upright=matchMedia('(orientation:portrait) and (pointer:coarse)');
/* Android can hold the page sideways, once it has the whole screen. On an iPhone the player has to turn it */
function holdWide(){try{screen.orientation?.lock?.('landscape').catch(()=>{})}catch{}}
function wholeScreen(){
  if(window.CG||!matchMedia('(pointer:coarse)').matches)return;const e=document.documentElement;if(!e.requestFullscreen||document.fullscreenElement){holdWide();return}
  wholeAt=performance.now();try{e.requestFullscreen({navigationUI:'hide'})?.then(holdWide,holdWide)}catch{}
}
{const can=!!document.documentElement.requestFullscreen&&!!screen.orientation?.lock;$('turnhow').textContent=can?'Tap here and it turns by itself.':'Nothing happens? Swipe down from the top right corner and switch off the lock with the arrow around it.';if(can)$('turn').onclick=wholeScreen}
upright.addEventListener('change',()=>{if(upright.matches)dispatchEvent(new Event('blur'))});
addEventListener('blur',()=>{if(upright.matches||performance.now()-wholeAt>1500)pause()});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&performance.now()-wholeAt>1500)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
/* Android's keyboard makes the page shorter. Redrawing then would throw away the box being typed in and close the keyboard again */
const typing=wide=>{const f=document.activeElement;return !!f?.matches('input,textarea')&&(!wide||$('sheet').contains(f))||!wide&&!!document.querySelector('#sheet input:not([type=range]):not([type=checkbox]),#sheet textarea')};
/* A turned iPhone says "resize" too early: it still names the old size, and the right one and the notch come up to a second later without a word.
   So the screen is measured again a few times, and everything is laid out anew whenever something is different. */
let refilm=0,glass='',looks=[];
const measure=()=>{const s=getComputedStyle($('glass'));return [glassW(),glassH(),devicePixelRatio,s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft].join()};
function turned(){
  const now=measure();if(now==glass)return;const wide=parseFloat(now)!=parseFloat(glass);glass=now;if(scrollX||scrollY)scrollTo(0,0);
  if(U.view=='open')Island.size();else if(U.view=='race'){size();dirty=true;clearTimeout(refilm);refilm=setTimeout(()=>{if(U.view=='race'){filmCar(MINE,FIT);dirty=true}},180)}else if(!typing(wide))paint();
  const f=document.activeElement;if(f?.matches('input,textarea'))f.scrollIntoView({block:'nearest'});
}
function lookAgain(){looks.forEach(clearTimeout);turned();looks=[60,160,320,550,900,1400,2200].map(t=>setTimeout(turned,t))}
glass=measure();for(const e of['resize','orientationchange','pageshow'])addEventListener(e,lookAgain);window.visualViewport?.addEventListener('resize',lookAgain);if(typeof ResizeObserver!='undefined')new ResizeObserver(turned).observe(cv);

/* ================= THE LOOP ================= */
function sing(){
  if(U.view=='open'){Island.sing();return}
  const race=U.view=='race'&&(mode=='play'||mode=='over'||mode=='replay'||mode=='done'||mode=='pause');
  Sound.play(preview??(race?tuned(Save.set.radio,worldAt(G.z)):Holiday.tune));Sound.tense(race&&mode=='play'?(G.star?.5+.1*G.star:G.riv||G.pals||Wild.now?.6:0):0);
  Sound.drive(mode=='play'?{v:G.v,max:D.top+D.boost*.8,snd:MINE.snd,ev:MINE.ev,burn:G.burn,push:!G.braking,idle:G.count>0,rev:keys.nos?.9:.35+.35*sin(CLOCK*5),rain:inTunnel(G.z)||S?.snow>.5?0:max(wx.rain,Wild.near*1.6,Wild.now=='gale'?.5:0),skid:G.skid||abs(G.x)>7.25,siren:G.star&&G.near<150?clamp(1.05-G.near/110,.12,1):0,heli:!!G.heli}:null);
}
/* works out the shapes of the traffic while you are still in the menus, so none has to be made in the middle of a race */
const MODELS=[...new Set(STREET)].flatMap(m=>[[m,0],[m,180]]).concat(['fjell','meister'].flatMap(m=>[[m,0,true],[m,90,true]]));
function modelNext(){if(!Models.done&&!U.flat)return;if(GPU.on&&Models.ready){Track.ahead(performance.now()+4);return}const m=MODELS.shift();if(m)Models.low(...m)||lowCar(...m)}
function frame(t){
  if(lite&&mode=='play'&&U.view=='race'&&t-last<10){requestAnimationFrame(frame);return}
  const raw=max(0,(t-last)/1000||0),dt=min(raw,.05);last=t;
  if(U.view=='open'){Island.frame(min(raw,.1));sing();requestAnimationFrame(frame);return}
  /* against friends a slow phone must not run in slow motion, so long frames are worked through in several steps */
  if(mode=='play'&&G.pals){let left=min(raw,.5);do{const d=min(left,.05);update(d);if(G.count<=0&&!G.green&&G.time>=0)G.green=performance.now();left-=d}while(left>.001&&mode=='play');if(mode=='play')planned();crewCars(min(raw,.5))}
  else if(mode=='play')update(dt);
  else if((mode=='pause'||mode=='done')&&G?.pals&&U.view=='race'){crewCars(dt);dirty=mode=='done'?false:dirty}
  else if(mode=='over'){if(G.pals)crewCars(dt);G.v*=1-dt*2;G.z+=G.v*dt;CLOCK+=dt;move(dt);for(const c of cars)c.z+=(c.now||0)*dt}
  else if(mode=='replay')Smash.roll(dt);
  if(U.view!='race'){
    /* quiet moments on the main screen: the shapes of the traffic, and the sky of the next rival, so that page opens at once */
    if(spare%4==0)modelNext();else if(spare%4==2&&U.view=='home'&&Models.done)Sky.work([SET.w,(nextRival()||foe()).world],3);
    const staged=STAGED.includes(U.view);if(!Studio.spin.drag){spare++;if(t>=nextPic){const a=performance.now();if(thumbNext()||shootCams())nextPic=t+max(45,(performance.now()-a)*4)}}      /* pictures first, so the parked car is always drawn last. A slow phone gets a longer rest after each, so that the page keeps moving smoothly */
    if(staged){CLOCK+=dt;idle+=dt;const rolls=Title.tick(dt);if(U.dirty||rolls||idle>(calm?9:lite?.12:.05)){drawSet(U.dirty?0:idle);idle=0;if(U.dirty)U.dirty--}Studio.tick(dt)}
  }
  else if(mode=='play'||mode=='over'||mode=='replay'||dirty){draw(dt);if(printed){snapshot(printed);printed=''}beats++;Track.prepare(ECO>2?1.5:2.5);if(lite&&beats%3||!Studio.bakeNext(moodsAhead(G.z)))Sky.work(skiesAhead(G.z),lite?3:4);if(dirty||mode!='play'||beats%(ECO>1?4:2)==0)hud();dirty=false}
  sing();
  requestAnimationFrame(frame);
}
$('sl').append(picto('buttonL'));$('sr').append(picto('buttonR'));$('nos').insertBefore(picto('nos'),$('nlabel'));$('camera').append(picto('camera'));$('chat').append(picto('chat'));$('pause').append(picto('parked'));
document.fonts?.load?.('900 20px Overpass').then(()=>{SET.label='';if(U.view!='race')paint()}).catch(()=>{});
GPU.onReset.push(chip=>{if(chip){dirty=true;U.dirty=2}});      /* the phone gave the graphics memory back: the picture has to be drawn again, even while the game stands still */
setGraphics();Title.begin();paint();keep();if(window.THREE)on3D();requestAnimationFrame(frame);
