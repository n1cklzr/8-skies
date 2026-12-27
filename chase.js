/* COPS AND ROBBERS: a game for friends in the streets of Midnight city. Some are the police, the others rob the city.
   A robber who is touched is caught and helps the police from then on; one who robs alone has three lives instead. The host's phone decides everything: the others tell it
   what happened to them (claim) and it sends the state of the round to all (Net.share). One round follows another until everybody was police.
   In two teams one team is the police and the other one robs, and then they swap.
   GADGETS: the police shoot spikes in front of a robber and close the street; robbers leave smoke behind and send out a decoy car. The phone that uses one
   tells the others where (Net.ev), and every phone builds it for itself. Whose car it hurts is worked out on the phone of that car. */
'use strict';
const Chase=(()=>{
  const AREA=[570,300],HEAD=5,EDGE=5,STUN=3,SEEN=320,PAY={bag:15,free:70,caught:50,all:35,win:90},SICK={free:110,caught:25,all:15,win:90},LENGTHS=[[120,'2 minutes'],[240,'4 minutes']];
  /* all cars are the same here, so that it is about driving; the police are a little quicker */
  const SPEC={robber:{top:46,acc:17,brk:36,lat:13,boost:15,drain:.34},police:{top:49,acc:19,brk:36,lat:13,boost:15,drain:.34}},TINT={robber:'#ffcb05',police:'#4aa3ff'},GREEN='#6fe04a';
  /* INFECTION is the same game with other rules: no money, no police cars, one life each, and whoever is touched turns green */
  const sick=()=>Net.game.mode=='zombie',pay=()=>sick()?SICK:PAY;
  const now=()=>performance.now(),zeros=()=>Array(8).fill(0),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
  const here=()=>Net.list.filter(p=>p.can),playing=()=>Net.game.kind=='cops',times=id=>Net.game.caught.filter(c=>c[0]==id).length,free=id=>{const g=Net.game;return playing()&&g.run.includes(id)&&times(id)<g.lives},role=id=>free(id)?'robber':'police',police=id=>playing()&&!free(id);
  const left=()=>Math.max(0,(Net.game.ends-now())/1000),radius=()=>{const g=Net.game;if(g.phase!='run')return g.phase=='over'?AREA[1]:AREA[0];const t=clamp((g.len*.5-left())/(g.len*.5-15),0,1);return AREA[0]+(AREA[1]-AREA[0])*t};
  const mix=(a,b,c)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return(n^n>>>16)>>>0};
  /* places in the middle of a block, nearest to the centre first */
  let spots=null;const places=()=>spots||=Island.inside.roads.filter(r=>r.street).flatMap(r=>r.x.map((x,i)=>i%12==6?[x,r.z[i],r.tx[i],r.tz[i]]:0).filter(Boolean)).sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1])||a[0]-b[0]||a[1]-b[1]);
  /* every phone works out by itself where the money lies: three bags at a time, never two in one place */
  const bagAt=s=>{const g=Net.game,l=places().filter(p=>Math.hypot(p[0],p[1])<AREA[1]-15).filter((p,i)=>i%3==s);return l[mix(g.seed,s,g.bags[s])%l.length]};
  function startAt(){
    const g=Net.game,l=places();if(!g.run.includes(Net.me)){const k=here().filter(p=>!g.run.includes(p.id)).findIndex(p=>p.id==Net.me);return l[Math.max(0,k)*5%l.length]}
    const far=l.filter(p=>{const d=Math.hypot(p[0],p[1]);return d>200&&d<470}).map((p,i)=>[mix(g.seed,i,7),p]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),mine=[];
    for(const p of far)if(mine.length<8&&mine.every(q=>dist(p[0],p[1],q[0],q[1])>90))mine.push(p);return mine[g.run.indexOf(Net.me)%mine.length];
  }

  /* ================= THE HOST ================= */
  const been=new Map(),stunned=new Map();
  function start(len,mode,team){been.clear();deal(len,zeros(),0,mode=='zombie'?mode:'cops',mode=='zombie'?null:team||null)}
  function deal(len,score,round,mode,team){
    const l=here();if(l.length<2)return Net.set({kind:'lobby'});for(let i=0;i<8;i++)if(!l.some(p=>p.id==i)){been.delete(i);score[i]=0}
    if(team&&![0,1].every(s=>l.some(p=>team[p.id]==s)))team=null;
    const zom=mode=='zombie',c=l.length>4&&!zom?2:1,order=l.map(p=>p.id).sort(()=>Math.random()-.5).sort((a,b)=>(been.get(a)||0)-(been.get(b)||0));for(const id of order.slice(0,c))been.set(id,(been.get(id)||0)+1);
    const rest=l.filter(p=>!been.get(p.id)).length,run=team?l.map(p=>p.id).filter(i=>team[i]==round%2):order.slice(c);stunned.clear();
    Net.set({kind:'cops',mode,phase:'wait',len,seed:Math.floor(Math.random()*1e9),run:run.sort(),team,lives:run.length<2&&!zom?3:1,caught:[],bags:[0,0,0],gain:zeros(),score:score.slice(),round:round+1,rounds:team?2:zom?Math.min(4,l.length):round+1+Math.ceil(rest/c),won:'',last:false,ends:now()+30000});
  }
  const award=(id,n)=>{const g=Net.game;g.gain[id]+=n;g.score[id]+=n};
  /* three times a second */
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=here();
    /* nobody starts before every phone has built the city */
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends){g.phase='run';g.ends=t+(g.len+HEAD)*1000;Net.share()}return}
    if(g.phase=='over'){if(t>g.ends&&!g.last)deal(g.len,g.score,g.round,g.mode,g.team);return}
    const out=l.filter(p=>free(p.id));if(out.length&&out.length<l.length&&t<g.ends)return;
    if(out.length){g.won='robber';for(const p of out)award(p.id,pay().free)}else{g.won='police';for(const p of l)if(!g.run.includes(p.id))award(p.id,pay().all);if(sick()&&g.caught.length)award(g.caught[g.caught.length-1][0],SICK.free/2)}
    g.last=g.round>=g.rounds||!g.team&&!l.some(p=>!been.get(p.id));if(g.last){const w=winners();if(w.length<l.length)for(const id of w)award(id,PAY.win)}
    g.phase='over';g.ends=t+(g.last?36e5:10000);Net.share();
  }
  /* the best of all rounds, or everybody in the better team */
  const sums=()=>[0,1].map(s=>here().filter(p=>Net.game.team[p.id]==s).reduce((n,p)=>n+Net.game.score[p.id],0));
  function winners(){const g=Net.game,l=here();if(g.team){const [a,b]=sums();return l.filter(p=>a==b||g.team[p.id]==(a>b?0:1)).map(p=>p.id)}const best=Math.max(...l.map(p=>g.score[p.id]));return l.filter(p=>g.score[p.id]==best).map(p=>p.id)}
  /* somebody says: I caught this one, I have that bag, I left the area. Believed when it fits what is known here */
  function claim(id,m){
    const g=Net.game;if(!Net.host||!playing()||g.phase!='run'||!Net.who(id))return;const a=Island.spot(id);
    if(m.k=='catch'){
      const fresh=i=>now()-(stunned.get(i)||-1e9)<STUN*900;if(free(id)||!free(m.id)||!Net.who(m.id)||left()>g.len||fresh(id)||fresh(m.id))return;const b=Island.spot(m.id);if(a&&b&&dist(a[0],a[1],b[0],b[1])>32)return;
      g.caught.push([m.id,id]);stunned.set(m.id,now());award(id,pay().caught);
    }else if(m.k=='bag'){if(sick()||!free(id)||!(m.s in g.bags)||g.bags[m.s]!==m.c)return;const b=bagAt(m.s);if(a&&dist(a[0],a[1],b[0],b[1])>45)return;g.bags[m.s]++;award(id,PAY.bag)}
    else if(m.k=='out'){if(!free(id)||now()-(stunned.get(id)||-1e9)<STUN*900||a&&Math.hypot(a[0],a[1])<radius()-40)return;g.caught.push([id,-1]);stunned.set(id,now())}
    else return;Net.share();
  }
  /* the state as it arrives from the host: only what makes sense is kept */
  function clean(g){
    const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,list=(v,m)=>Array.isArray(v)?v.slice(0,m):[],eight=(v,m)=>Array.from({length:8},(_,i)=>int(list(v,8)[i],0,m));
    return {mode:g.mode=='zombie'?'zombie':'cops',team:Plan.side(g.team),phase:['run','over'].includes(g.phase)?g.phase:'wait',len:g.len===240?240:120,seed:int(g.seed,0,1e9),run:list(g.run,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8),lives:g.lives===3?3:1,caught:list(g.caught,8).filter(Array.isArray).map(c=>[int(c[0],0,7),int(c[1],-1,7)]),bags:[0,1,2].map(i=>int(list(g.bags,3)[i],0,1e4)),gain:eight(g.gain,4000),score:eight(g.score,99999),round:int(g.round,1,99),rounds:int(g.rounds,1,99),won:['robber','police'].includes(g.won)?g.won:'',last:!!g.last};
  }

  /* ================= THIS PHONE ================= */
  let on=false,n=-1,mine='',known=0,paid=0,phase='',stun=0,outT=0,sent={},gone=[],hud=null,red=null,wall=null,sacks=[],nearest=1e9,flash=0,beat=0,shown='';
  const W=()=>Island.inside,name=id=>Net.who(id)?.name||'Somebody';
  function begin(){
    const g=Net.game;if(!playing()||!Island.ready||on&&n==g.n)return;const w=W();on=true;n=g.n;known=g.caught.length;paid=g.phase=='wait'?0:g.gain[Net.me];phase='';stun=0;outT=0;sent={};gone=[-1,-1,-1];nearest=1e9;tidyUp();
    if(!hud)build(w);const [x,z,tx,tz]=startAt(),o=3.6;w.land(x-tz*o,z+tx*o,Math.atan2(-tx,-tz));wear(true);w.me.nos=1;Island.people();news();
  }
  /* the looks and the engine that go with the side you are on */
  function wear(first){const r=role(Net.me);if(r==mine&&!first)return;mine=r;D={...driveOf(MINE,FIT),...SPEC[r],...(sick()&&r=='police'?{top:52,acc:21}:{})};full=D.top;turn=0;ready=0;face();Island.redress()}
  function end(){if(!on)return;on=false;n=-1;mine='';tidyUp();face(true);hud?.remove();red?.remove();$('ismoke')?.remove();hud=red=null;for(const o of[wall,...sacks])if(o){o.removeFromParent();o.traverse(e=>e.geometry?.dispose())}wall=null;sacks=[];D=driveOf(MINE,FIT);const w=W();if(w.box){const e=$('imenu');if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}w.box.classList.remove('chasing');if(w.me?.car)Island.redress();Island.people()}}

  /* ---- what happened, told by the host ---- */
  function news(){
    const g=Net.game;if(!on||!playing()||g.n!=n)return;let got='';
    while(known<g.caught.length){const [id,by]=g.caught[known++];
      if(id==Net.me){const l=g.lives-g.caught.slice(0,known).filter(c=>c[0]==id).length,again=l>0&&g.phase=='run';stun=W().clock+STUN;outT=0;if(again)hide();
        card(sick()?'You are infected!':'Busted!',sick()?`${by<0?'You left the area.':`${name(by)} touched you.`} Now infect the others!`:`${by<0?'You left the area.':`${name(by)} caught you.`} ${again?`${l==1?'Last life':l+' lives left'}. Get away from here!`:g.lives>1?'That was your last life.':'Now you help the police.'}`,'r');Sound.bad();buzz(120)}
      else if(by==Net.me){got=sick()?`You infected ${name(id)}! `:`You caught ${name(id)}! `;Sound.good();buzz(60)}else Island.note(by<0?`${name(id)} left the area`:sick()?`${name(id)} is infected`:`${name(by)} caught ${name(id)}`)}
    wear();Island.people();
    const more=g.gain[Net.me]-paid;if(more>0){paid+=more;addCoins(more);const e=$('icoins');if(e)e.textContent=num(Save.coins);if(g.phase=='run')pop(got+'+'+more)}
    if(g.phase!=phase){const was=phase;phase=g.phase;
      if(phase=='run'){const rob=mine=='robber';if(was=='wait')Sound.count(1);sick()?card(rob?'Do not get infected!':'You are infected',rob?'Stay away from the green cars. The last one left wins.':'Touch the others with your car. They turn green and help you.',rob?'y':'g'):card(rob?'You are a robber':'You are the police',rob?`Grab the money. Do not let the police touch you!${g.lives>1?' You have 3 lives.':''}`:g.run.length==1?`Touch ${name(g.run[0])} with your car, ${g.lives} times.`:'Touch the robbers with your car to catch them.',rob?'y':'');}
      if(phase=='over'){tally('friend');keep(1);Sound[g.won==(g.run.includes(Net.me)&&free(Net.me)?'robber':'police')?'good':'bad']();if(g.gain[Net.me])Sound.cash()}
    }
    paint();sheet();
  }

  /* a robber with lives left goes on somewhere far from the police */
  function hide(){
    const w=W(),cops=[...w.pals.values()].filter(p=>p.car&&!p.fresh&&police(p.id)),away=p=>Math.min(...cops.map(c=>dist(p[0],p[1],c.x,c.z)),2000),R=radius()-60,l=places().filter(p=>Math.hypot(p[0],p[1])<R).map(p=>[away(p),p]).sort((a,b)=>b[0]-a[0]),far=l.filter(q=>q[0]>300),[,[x,z,tx,tz]]=far.length?oneOf(far):l[0];
    w.land(x-tz*3.6,z+tx*3.6,Math.atan2(-tx,-tz));w.me.nos=Math.max(.5,w.me.nos);
  }

  /* ---- many times a second. Answers whether the car has to stand still ---- */
  function frame(dt){
    if(!on||!playing())return false;const g=Net.game,w=W(),me=w.me,t=w.clock,run=g.phase=='run',cop=mine=='police',early=run&&left()>g.len;beat++;
    gadgets(dt,run,cop,me,w,t);
    const R=radius(),d0=Math.hypot(me.x,me.z);wall.scale.set(R,1,R);wall.visible=d0>R-420;wall.children[0].material.map.offset.x=t*.01;
    flash=t%.8<.4;for(const c of[me.car,...[...w.pals.values()].map(p=>p.car)])if(c?.bar)for(let i=0;i<2;i++){const own=c==me.car,b=c.bar[i];b.visible=calm||flash==!i;b.children[1].scale.setScalar(own?2.2:6)}
    for(let s=0;s<3;s++){const b=bagAt(s),o=sacks[s];o.visible=run&&!sick()&&gone[s]!=g.bags[s];o.position.set(b[0],w.floorAt(b[0],b[1]).y,b[1]);o.children[0].rotation.y=t*1.7;o.children[0].position.y=1.1+Math.sin(t*2.4+s)*.18}
    nearest=1e9;
    for(const p of w.pals.values()){if(!p.car||p.fresh)continue;const d=dist(p.x,p.z,me.x,me.z),rob=free(p.id);
      /* the police see a robber who is far away only every few seconds */
      if(cop&&rob){const f=fakes.get(p.id);if(f)p.ping={x:f.x,z:f.z,t:t-4};else if((hazy.get(p.id)||0)>t&&d>28)p.ping||={x:p.x,z:p.z,t};else if(d<SEEN||!p.ping||t-p.ping.t>5)p.ping={x:p.x,z:p.z,t}}
      if(rob==cop)nearest=Math.min(nearest,d);
      if(run&&cop&&rob&&!early&&t>stun&&d<5&&Math.abs(p.y-me.y)<4)tell('c'+p.id,{k:'catch',id:p.id})}
    if(run&&!cop&&!sick())for(let s=0;s<3;s++){const b=bagAt(s);if(gone[s]!=g.bags[s]&&dist(b[0],b[1],me.x,me.z)<7){gone[s]=g.bags[s];sent['b'+s]={t:-1,o:{k:'bag',s,c:g.bags[s]}};Sound.coin(8)}
      const q=sent['b'+s];if(q&&q.o){if(g.bags[s]!=q.o.c)delete sent['b'+s];else if(t-q.t>.4){q.t=t;Net.claim(q.o)}}}
    /* the edge of the area */
    if(run&&d0>R){outT+=dt;if(outT>EDGE){if(cop){outT=0;const k=(R-60)/d0;w.toRoad(me.x*k,me.z*k);Island.note('Back into the city')}else tell('out',{k:'out'})}}else outT=0;
    if(beat%5==0)paint();
    return g.phase!='run'||cop&&early||t<stun;
  }

  /* ================= GADGETS ================= */
  /* the police: spikes, a roadblock. The robbers: smoke, a decoy */
  const KIT=[['spikes','Spikes'],['block','Block'],['smoke','Smoke'],['ghost','Decoy']],COOL=[11,14],LIVE=[13,14,9,9],BIG=9;
  const things=new Map(),fakes=new Map(),hazy=new Map();let full=0,turn=0,ready=0,flat=0,made=0,puff=null,haze=0,seenFace='',from=null;
  const next=()=>(mine=='police'?0:2)+turn%2,ahead=yaw=>[-Math.sin(yaw),-Math.cos(yaw)];
  function drop(k,o){if(o.mesh){o.mesh.removeFromParent();o.mesh.traverse(e=>e.isMesh&&e.geometry.dispose())}o.fog?.dispose();if(o.car)W().dropCar(o.car);if(fakes.get(o.by)==o)fakes.delete(o.by);things.delete(k)}
  function tidyUp(){for(const [k,o] of things)drop(k,o);fakes.clear();hazy.clear();ready=flat=haze=0;from=null;const e=$('ismoke');if(e)e.style.opacity=0}
  /* the horn is this button while you play */
  function face(off){
    const b=W().box?.querySelector('[data-i=horn]');if(!b)return;const k=off||sick()?-1:next();if(seenFace==k&&b.dataset.kit==k)return;seenFace=k;b.dataset.kit=k;b.classList.toggle('kit',k>=0);b.replaceChildren(picto(k<0?'horn':KIT[k][0]),h('span',{},k<0?'Horn':KIT[k][1]));b.setAttribute('aria-label',k<0?'Horn':KIT[k][1]);
  }
  /* the button: answers whether it was for a gadget */
  function tool(){
    if(!on||!playing()||sick())return false;const g=Net.game,w=W(),me=w.me,t=w.clock,cop=mine=='police',k=next();if(g.phase!='run'||cop&&left()>g.len||t<stun||t<ready)return true;
    let x=me.x,z=me.z,yaw=me.yaw;
    if(cop){
      /* spikes fly to where the nearest robber in front of you is about to be; the roadblock closes the street further on */
      let best=null,d=k?420:230;const [fx,fz]=ahead(me.yaw);for(const p of w.pals.values())if(p.car&&!p.fresh&&free(p.id)){const dx=p.x-me.x,dz=p.z-me.z,q=Math.hypot(dx,dz);if(q<d&&(k||(dx*fx+dz*fz)>q*.55)&&!((hazy.get(p.id)||0)>t&&q>28)&&!fakes.has(p.id)){d=q;best=p}}
      if(k&&!best){Island.note('No robber near enough for a roadblock');return true}
      if(best){const v=Math.hypot(best.vx||0,best.vz||0);yaw=v>6?Math.atan2(-best.vx,-best.vz):best.yaw;const [ax,az]=ahead(yaw),far=k?120:v*1.15+10;x=best.x+ax*far;z=best.z+az*far}else{x+=fx*62;z+=fz*62}
      if(k)[x,z,yaw]=street(x,z,yaw)}
    else if(k==2){x+=Math.sin(yaw)*3;z+=Math.cos(yaw)*3}
    turn++;ready=t+COOL[cop?0:1];const m={k:'gad',g:k,i:++made,x,z,w:yaw};put1(Net.me,m);Net.ev(m);face();Sound.whoosh?.();buzz(25);return true;
  }
  /* the middle of the nearest street, and which way it runs */
  function street(x,z,yaw){const a=Math.round(x/120)*120,b=Math.round(z/120)*120,[fx,fz]=ahead(yaw),ns=Math.abs(fz)>=Math.abs(fx);if(ns&&Math.abs(x-a)<11&&Math.abs(a)<=360)return [a,clamp(z,-358,358),fz>0?Math.PI:0];if(!ns&&Math.abs(z-b)<11&&Math.abs(b)<=360)return [clamp(x,-358,358),b,fx>0?-Math.PI/2:Math.PI/2];return [x,z,yaw]}
  function heard(id,m){
    if(!on||!playing()||sick()||Net.game.phase!='run')return;const t=W().clock;
    if(m.k=='pop'){const o=things.get(m.o+':'+m.i);if(o)pop1(o,m.o+':'+m.i,id);return}
    if((m.g<2)!=police(id)||t-(sent['g'+id]?.t??-99)<COOL[m.g<2?0:1]*.7)return;sent['g'+id]={t};put1(id,m);
  }
  function put1(id,m){
    const w=W(),T=w.T,t=w.clock,key=id+':'+m.i,y=w.floorAt(m.x,m.z).y,o={g:m.g,by:id,x:m.x,z:m.z,y,w:m.w,t,till:t+LIVE[m.g],on:t+(m.g==0?.7:m.g==1?.9:0),car:null,mesh:null};things.set(key,o);
    if(m.g==0){const S=w.Shape(1024);S.box(0,.02,0,BIG,.09,.9,'#20242b');for(let i=0;i<22;i++)for(const e of[-.25,.25])S.cone(-BIG/2+.25+i*BIG/22,.1,e,.1,.01,.28,4,'#d9dee3');S.k=1;for(const e of[-1,1])S.box(e*(BIG/2+.2),.02,0,.35,.3,1,'#ff5a3c');S.k=0;o.mesh=new T.Mesh(S.done(),w.surface());o.mesh.material.side=2}
    else if(m.g==1){const S=w.Shape(2048);for(const e of[-1,0,1]){const x=e*3.7;for(let i=0;i<6;i++)S.box(x-1.35+i*.54,.75,0,.54,.5,.12,i%2?'#fbfaf6':'#d7263d');for(const q of[-1.1,1.1])S.box(x+q,0,0,.12,.8,.8,'#3a3f49');S.k=1;S.box(x-1,1.25,0,.36,.28,.3,'#ff2b2b');S.box(x+1,1.25,0,.36,.28,.3,'#2f7dff');S.k=0}o.mesh=new T.Mesh(S.done(),w.surface());o.mesh.material.side=2}
    else if(m.g==2){puff||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),a=q.createRadialGradient(32,32,2,32,32,32);a.addColorStop(0,'#fff');a.addColorStop(.55,'#ffffffcc');a.addColorStop(1,'#ffffff00');q.fillStyle=a;q.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();o.mesh=new T.Group();const m2=new T.SpriteMaterial({map:puff,color:'#c3c8cf',transparent:true,opacity:.85,depthWrite:false});for(let i=0;i<(ECO>2?7:13);i++){const s=new T.Sprite(m2),a=i*2.4,q=i?2.5+(i*37%10)*.75:0;s.position.set(Math.cos(a)*q,1.8+(i*13%7)*.55,Math.sin(a)*q);s.k=6+(i*29%5);o.mesh.add(s)}o.fog=m2;hazy.set(id,t+6)}
    else{const p=id==Net.me?w.me:w.pals.get(id),who=Net.who(id);if(who){o.car=w.carMesh(who.car,who.cfg,0);const [x,z,yaw]=street(m.x,m.z,m.w);o.w=yaw;o.sx=x;o.sz=z;Object.assign(o,{yaw:m.w,v:0,steer:0,vx:0,vz:0,far:0,mates:p});fakes.set(id,o)}}
    if(o.mesh){o.mesh.position.set(o.x,y,o.z);o.mesh.rotation.y=o.w;w.scene.add(o.mesh)}
    if(m.g<2&&mine=='robber'){const d=dist(w.me.x,w.me.z,o.x,o.z);if(d<240)Island.note(m.g?'Roadblock ahead!':'Spikes!')}
    if(m.g==3&&mine=='police'&&!sick())delete w.pals.get(id)?.ping;
  }
  /* it was driven over, or found out */
  function pop1(o,key,id){
    if(o.g==3&&id!=null&&mine=='police')Island.note(id==Net.me?'That was a decoy!':`${name(id)} ran into a decoy`);if(o.g==3&&o.by==Net.me&&id!=Net.me)Island.note(`${name(id)} fell for your decoy!`);if(o.g<2&&o.by==Net.me&&id!=Net.me){pop(o.g?`${name(id)} hit the roadblock!`:`${name(id)} has flat tyres!`);Sound.good()}drop(key,o);
  }
  function gadgets(dt,run,cop,me,w,t){
    if(sick())return;if(!run){if(things.size&&Net.game.phase=='over')tidyUp()}
    let fog=0;const was=from||[me.x,me.z];
    for(const [k,o] of things){
      if(t>o.till){drop(k,o);continue}
      if(o.g==0){/* they fly in from the police car that shot them */const p=o.by==Net.me?me:w.pals.get(o.by),f=clamp((t-o.t)/.7,0,1),x0=p?p.x:o.x,z0=p?p.z:o.z;o.mesh.position.set(x0+(o.x-x0)*f,o.y+Math.sin(f*Math.PI)*7,z0+(o.z-z0)*f);o.mesh.rotation.x=f<1?t*9:0;o.mesh.scale.x=.3+.7*f}
      else if(o.g==1){const f=clamp((t-o.t)/.35,0,1);o.mesh.position.y=o.y+(1-f)*12;if(t>o.till-1.5)o.mesh.visible=t%.24<.14}
      else if(o.g==2){const a=t-o.t,f=Math.min(1,.3+a*1.1);for(const s of o.mesh.children)s.scale.setScalar(s.k*f*(1+a*.05));o.mesh.position.y=o.y+a*.25;o.fog.opacity=.88*clamp((o.till-t)/2.5,0,1);const d=dist(w.eye.x,w.eye.z,o.x,o.z);fog=Math.max(fog,clamp((14-d)/8,0,1)*o.fog.opacity)}
      else if(o.car){const [fx,fz]=ahead(o.w),a=1-Math.exp(-dt*3);o.v+=(39-o.v)*(1-Math.exp(-dt*1.4));o.sx+=fx*o.v*dt;o.sz+=fz*o.v*dt;o.x+=fx*o.v*dt;o.z+=fz*o.v*dt;o.x+=(o.sx-o.x)*a;o.z+=(o.sz-o.z)*a;let q=o.w-o.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));o.yaw+=q*a;o.y=w.floorAt(o.x,o.z).y;o.far=dist(o.x,o.z,me.x,me.z);o.vx=fx*o.v;o.vz=fz*o.v;w.pose(o.car,o,dt);if(Math.hypot(o.x,o.z)>radius()+30)o.till=t}
      if(!run||t<o.on)continue;
      /* my own car. A slow phone moves it far from one picture to the next, so the whole way counts */
      if(o.g<2&&!cop&&!me.air&&t>flat-1){const [fx,fz]=ahead(o.w),al=(x,z)=>(x-o.x)*fx+(z-o.z)*fz,a=al(me.x,me.z),b=al(...was),side=Math.abs((me.x-o.x)*-fz+(me.z-o.z)*fx);
        if(side<(o.g?5.8:BIG/2+.9)&&(Math.abs(a)<1.8||a*b<0&&Math.abs(a-b)<30)){const m={k:'pop',o:o.by,i:+k.split(':')[1]};Net.ev(m);if(o.g==0){flat=t+2.8;me.vx*=.7;me.vz*=.7;pop('Flat tyres!')}else{me.vx*=.12;me.vz*=.12;me.v*=.12;me.drift=null;pop('Roadblock!');w.shake(.5)}Sound.thud();Sound.bad();buzz(120);drop(k,o)}}
      else if(o.g==3&&cop&&o.far<5){Net.ev({k:'pop',o:o.by,i:+k.split(':')[1]});pop1(o,k,Net.me);Sound.bad()}
    }
    from=[me.x,me.z];D.top=full*(t<flat?.58:1);if(t<flat){me.nos=Math.min(me.nos,.2);me.skid=true}haze+=(fog*(cop?1:.55)-haze)*Math.min(1,dt*6);const e=$('ismoke');if(e)e.style.opacity=haze.toFixed(2);
    if(beat%3==0){const b=w.box.querySelector('.kit');if(b){const k=clamp(1-(ready-t)/COOL[cop?0:1],0,1);b.style.setProperty('--n',k.toFixed(2));b.classList.toggle('ready',k>=1&&run)}}
  }
  const tell=(k,o)=>{const t=W().clock;if(t-(sent[k]?.t??-9)<.4)return;sent[k]={t};Net.claim(o)};

  /* ================= WHAT YOU SEE ================= */
  /* the curtain around the area, one metre wide until it is scaled */
  function fence(w){
    const T=w.T,c=document.createElement('canvas');c.width=128;c.height=64;const q=c.getContext('2d');q.fillStyle='#ff5a3c';q.fillRect(0,0,128,64);q.fillStyle='#ffd0c0';q.beginPath();q.moveTo(0,64);q.lineTo(64,0);q.lineTo(128,0);q.lineTo(64,64);q.fill();const fade=q.createLinearGradient(0,0,0,64);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');q.globalCompositeOperation='destination-out';q.fillStyle=fade;q.fillRect(0,0,128,64);
    const m=new T.CanvasTexture(c);m.wrapS=T.RepeatWrapping;m.repeat.x=120;const g=new T.Group(),curtain=new T.Mesh(new T.CylinderGeometry(1,1,46,64,1,true),new T.MeshBasicMaterial({map:m,transparent:true,opacity:.5,side:2,depthWrite:false}));curtain.position.y=25;curtain.renderOrder=5;curtain.frustumCulled=false;g.add(curtain);w.scene.add(g);return g;
  }
  function build(w){
    const T=w.T;wall=fence(w);
    sacks=[0,1,2].map(()=>{const S=w.Shape(512),g=new T.Group();S.ball(0,0,0,1,1.05,'#d9b26a','#b98d45',8);S.cone(0,.78,0,.42,.2,.32,8,'#8a5a2b');S.cone(0,1.05,0,.2,.5,.45,8,'#d9b26a');S.k=1;for(const e of[-1,1]){const z=e*.93;for(const [a,b,l,h2] of[[0,.34,.62,.13],[0,0,.62,.13],[0,-.34,.62,.13],[-.25,.17,.13,.4],[.25,-.17,.13,.4],[0,0,.1,.98]])S.box(a*e,b-h2/2,z,l,h2,.16,'#1f7a3a')}
      const bag=new T.Mesh(S.done(),w.surface());bag.material.side=2;const beam=new T.Mesh(new T.CylinderGeometry(.45,.8,70,10,1,true),new T.MeshBasicMaterial({color:0x7dff9a,transparent:true,opacity:.24,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}));beam.position.y=35;g.add(bag,beam);g.visible=false;w.scene.add(g);return g});
    red=h('div',{id:'ired'});w.box.querySelector('canvas').after(red,h('div',{id:'ismoke'}));hud=h('div',{id:'ichase'},h('b',{id:'iclock'}),h('div',{id:'iside'},h('span',{id:'irole',class:'sign'}),h('div',{id:'icrew'})),h('div',{id:'iway'},h('i',{},picto('up')),h('span',{})),h('div',{id:'ipop','aria-live':'polite'}),h('div',{id:'icard',role:'status'}));w.box.insertBefore(hud,$('imenu'));w.box.classList.add('chasing');
  }
  let cardT=0;function card(a,b,c=''){const e=$('icard');if(!e)return;e.replaceChildren(h('div',{class:'sign '+c},h('b',{},a),h('span',{},b)));e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
  function pop(t){const e=$('ipop');if(!e)return;e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
  const put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function paint(){
    if(!on||!hud)return;const g=Net.game,w=W(),me=w.me,cop=mine=='police',run=g.phase=='run',l=left(),early=run&&l>g.len,s=Math.ceil(early?l-g.len:l);
    put('iclock',g.phase=='wait'?'':early?String(s):run?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:'');$('iclock').classList.toggle('late',run&&!early&&s<=15);
    put('irole',sick()?cop?'Infected':`${g.run.filter(id=>Net.who(id)&&free(id)).length} left`:cop?'Police':'Robber');$('irole').className='sign '+(cop?sick()?'g':'':'y');
    const crew=g.lives>1?[0,1,2].map(i=>[g.run[0],i>=times(g.run[0])]):g.run.filter(id=>Net.who(id)).map(id=>[id,free(id)]),key=JSON.stringify(crew);if(key!=shown){shown=key;$('icrew').replaceChildren(...crew.map(([id,f])=>h('i',{class:f?'':'no',style:`--p:${PCOL[id]}`,title:name(id)})))}
    /* the way to the nearest robber, or for a robber to the nearest money */
    let to=null,txt='';
    if(run&&outT>0){to=[0,0];txt=`Go back! ${Math.max(1,Math.ceil(EDGE-outT))}`}
    else if(run&&cop&&(early||w.clock<stun))txt=early?sick()?`The others get away: ${s}`:`The robbers get away: ${s}`:'Wait…';
    else if(run){let d=1e9;if(cop){for(const p of w.pals.values())if(p.ping&&free(p.id)){const e=dist(p.ping.x,p.ping.z,me.x,me.z);if(e<d){d=e;to=[p.ping.x,p.ping.z];txt=p.name}}}else if(!sick())for(let k=0;k<3;k++)if(gone[k]!=g.bags[k]){const b=bagAt(k),e=dist(b[0],b[1],me.x,me.z);if(e<d){d=e;to=b;txt='Money'}}if(to)txt+=` ${Math.round(d/10)*10} m`}
    else if(g.phase=='wait')txt='Waiting for everybody…';
    const e=$('iway');e.classList.toggle('off',!txt);e.classList.toggle('bad',outT>0);e.lastChild.textContent=txt;e.firstChild.hidden=!to;if(to){const x=to[0]-me.x,z=to[1]-me.z,y=me.yaw;e.firstChild.style.transform=`rotate(${Math.atan2(x*Math.cos(y)-z*Math.sin(y),-x*Math.sin(y)-z*Math.cos(y)).toFixed(2)}rad)`}
    red.style.opacity=run&&!cop?clamp((130-nearest)/110,0,.8).toFixed(2):'0';
    if(g.phase=='over'&&!g.last)put('inext',`Next round in ${Math.ceil(l)}`);
  }
  /* the results, over the picture */
  function sheet(){
    const g=Net.game,e=$('imenu');if(!e)return;if(g.phase!='over'){if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}return}
    const l=here().sort((a,b)=>g.score[b.id]-g.score[a.id]||a.id-b.id),top=l.filter(p=>g.score[p.id]==g.score[l[0]?.id]);e.classList.add('round');e.hidden=false;
    const won=sick()?g.won=='robber'?`${l.filter(p=>free(p.id)).length==1?name(l.find(p=>free(p.id)).id)+' is':'Some are'} not infected!`:'Everybody is infected!':g.won=='robber'?(l.filter(p=>free(p.id)).length==1?`${name(l.find(p=>free(p.id)).id)} got away!`:'The robbers got away!'):g.run.length==1?`${name(g.run[0])} is caught!`:'All robbers caught!';
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign '+(g.won=='robber'||g.last?'y':sick()?'g':'')+' result'},picto(g.last?'star':g.won=='robber'?'escape':sick()?'zombie':'cop'),h('h2',{},g.last?g.team?(([a,b])=>a==b?'A draw!':`${SIDES[a>b?0:1][0]} wins!`)(sums()):(top.length>1?'A draw!':top[0]?.id==Net.me?'You win!':`${top[0]?.name} wins!`):won),h('span',{},g.last?won:`Round ${g.round} of ${g.rounds}`)),
      h('ol',{class:'people tally'},l.map((p,i)=>h('li',{style:`--p:${Plan.col(p.id)}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},g.run.includes(p.id)?(free(p.id)?sick()?'Healthy':'Got away':sick()?'Infected':'Caught'):sick()?'Infected first':'Police'),h('em',{},g.gain[p.id]?`+${num(g.gain[p.id])}`:'',h('strong',{},coin(),num(g.score[p.id])))))),
      g.last?Bet.line():null,g.last?(Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start(g.len,g.mode,g.team&&Plan.sides()))},picto(sick()?'zombie':'cop'),'Play again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):Room.waiting()):h('p',{id:'inext',class:'say'},`Next round in ${Math.ceil(left())}`)));
  }
  /* the maps: k is pixels for a metre */
  function draw(q,at,k,big){
    if(!on||!playing())return;const g=Net.game,[x,y]=at(0,0);q.save();q.strokeStyle='#ff5a3c';q.lineWidth=big?4:5;q.beginPath();q.arc(x,y,radius()*k,0,7);q.stroke();
    for(const o of things.values()){const [a,b]=at(o.x,o.z);if(o.g<2){q.save();q.translate(a,b);q.rotate(-o.w);q.fillStyle='#14171c';q.fillRect(-11,-5,22,10);q.fillStyle=o.g?'#ff5a4d':'#fbfaf6';q.fillRect(-9,-3,18,6);q.restore()}else if(o.g==2){q.fillStyle='#dfe3e8b0';q.beginPath();q.arc(a,b,13,0,7);q.fill()}}
    if(g.phase=='run'&&!sick())for(let s=0;s<3;s++)if(gone[s]!=g.bags[s]){const [a,b]=at(...bagAt(s));q.fillStyle='#14171c';q.beginPath();q.arc(a,b,big?8:9,0,7);q.fill();q.fillStyle='#6fe08a';q.beginPath();q.arc(a,b,big?5.5:6.5,0,7);q.fill()}q.restore();
  }
  /* where somebody is shown on this phone's map */
  const seen=p=>!on||mine!='police'||!free(p.id)?p:p.ping||null,hides=p=>on&&mine=='police'&&free(p.id)&&(p.far>SEEN||p.far>45&&(fakes.has(p.id)||(hazy.get(p.id)||0)>W().clock));
  const siren=()=>!on||sick()||Net.game.phase!='run'||nearest>1e8?0:mine=='police'?(nearest<300?.45:.12):clamp(1-nearest/380,0,.9);
  return {LENGTHS,test:{bagAt,radius,things,fakes,get flat(){return flat},get ready(){return ready},set ready(v){ready=v},set turn(v){turn=v;face()}},winners,tool,heard,fence,start,judge,claim,clean,begin,end,news,frame,draw,seen,hides,siren,police,startAt,tint:id=>sick()&&police(id)?GREEN:TINT[role(id)],coat:id=>police(id)?sick()?[104,214,70]:true:null,tense:()=>on&&Net.game.phase=='run'?clamp(1-nearest/300,0,1):0,get on(){return on&&playing()},get mine(){return mine}};
})();
