/* COPS AND ROBBERS: a game for friends in the streets of Midnight city. Some are the police, the others rob the city.
   A robber who is touched is caught and helps the police from then on; one who robs alone has three lives instead. The host's phone decides everything: the others tell it
   what happened to them (claim) and it sends the state of the round to all (Net.share). One round follows another until everybody was police. */
'use strict';
const Chase=(()=>{
  const AREA=[760,400],HEAD=5,EDGE=5,STUN=3,SEEN=320,PAY={bag:15,free:70,caught:50,all:35,win:90},SICK={free:110,caught:25,all:15,win:90},LENGTHS=[[120,'2 minutes'],[240,'4 minutes']];
  /* all cars are the same here, so that it is about driving; the police are a little quicker */
  const SPEC={robber:{top:46,acc:17,brk:36,lat:13,boost:15,drain:.34},police:{top:49,acc:19,brk:36,lat:13,boost:15,drain:.34}},TINT={robber:'#ffcb05',police:'#4aa3ff'},GREEN='#6fe04a';
  /* INFECTION is the same game with other rules: no money, no police cars, one life each, and whoever is touched turns green */
  const sick=()=>Net.game.mode=='zombie',pay=()=>sick()?SICK:PAY;
  const now=()=>performance.now(),zeros=()=>Array(8).fill(0),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
  const here=()=>Net.list.filter(p=>p.can),playing=()=>Net.game.kind=='cops',times=id=>Net.game.caught.filter(c=>c[0]==id).length,free=id=>{const g=Net.game;return playing()&&g.run.includes(id)&&times(id)<g.lives},role=id=>free(id)?'robber':'police',police=id=>playing()&&!free(id);
  const left=()=>Math.max(0,(Net.game.ends-now())/1000),radius=()=>{const g=Net.game;if(g.phase!='run')return g.phase=='over'?AREA[1]:AREA[0];const t=clamp((g.len*.5-left())/(g.len*.5-15),0,1);return AREA[0]+(AREA[1]-AREA[0])*t};
  const mix=(a,b,c)=>{let n=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return(n^n>>>16)>>>0};
  /* places in the middle of a block, nearest to the centre first */
  let spots=null;const places=()=>spots||=Island.inside.roads.filter(r=>r.street).flatMap(r=>r.x.map((x,i)=>i%16==8?[x,r.z[i],r.tx[i],r.tz[i]]:0).filter(Boolean)).sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1])||a[0]-b[0]||a[1]-b[1]);
  /* every phone works out by itself where the money lies: three bags at a time, never two in one place */
  const bagAt=s=>{const g=Net.game,l=places().filter(p=>Math.hypot(p[0],p[1])<AREA[1]-15).filter((p,i)=>i%3==s);return l[mix(g.seed,s,g.bags[s])%l.length]};
  function startAt(){
    const g=Net.game,l=places();if(!g.run.includes(Net.me)){const k=here().filter(p=>!g.run.includes(p.id)).findIndex(p=>p.id==Net.me);return l[Math.max(0,k)*5%l.length]}
    const far=l.filter(p=>{const d=Math.hypot(p[0],p[1]);return d>330&&d<620}).map((p,i)=>[mix(g.seed,i,7),p]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),mine=[];
    for(const p of far)if(mine.length<8&&mine.every(q=>dist(p[0],p[1],q[0],q[1])>110))mine.push(p);return mine[g.run.indexOf(Net.me)%mine.length];
  }

  /* ================= THE HOST ================= */
  const been=new Map(),stunned=new Map();
  function start(len,mode){been.clear();deal(len,zeros(),0,mode=='zombie'?mode:'cops')}
  function deal(len,score,round,mode){
    const l=here();if(l.length<2)return Net.set({kind:'lobby'});for(let i=0;i<8;i++)if(!l.some(p=>p.id==i)){been.delete(i);score[i]=0}
    const zom=mode=='zombie',c=l.length>4&&!zom?2:1,order=l.map(p=>p.id).sort(()=>Math.random()-.5).sort((a,b)=>(been.get(a)||0)-(been.get(b)||0));for(const id of order.slice(0,c))been.set(id,(been.get(id)||0)+1);
    const rest=l.filter(p=>!been.get(p.id)).length;stunned.clear();
    Net.set({kind:'cops',mode,phase:'wait',len,seed:Math.floor(Math.random()*1e9),run:order.slice(c).sort(),lives:order.length-c<2&&!zom?3:1,caught:[],bags:[0,0,0],gain:zeros(),score:score.slice(),round:round+1,rounds:zom?Math.min(4,l.length):round+1+Math.ceil(rest/c),won:'',last:false,ends:now()+30000});
  }
  const award=(id,n)=>{const g=Net.game;g.gain[id]+=n;g.score[id]+=n};
  /* three times a second */
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=here();
    /* nobody starts before every phone has built the city */
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends){g.phase='run';g.ends=t+(g.len+HEAD)*1000;Net.share()}return}
    if(g.phase=='over'){if(t>g.ends&&!g.last)deal(g.len,g.score,g.round,g.mode);return}
    const out=l.filter(p=>free(p.id));if(out.length&&out.length<l.length&&t<g.ends)return;
    if(out.length){g.won='robber';for(const p of out)award(p.id,pay().free)}else{g.won='police';for(const p of l)if(!g.run.includes(p.id))award(p.id,pay().all);if(sick()&&g.caught.length)award(g.caught[g.caught.length-1][0],SICK.free/2)}
    g.last=g.round>=g.rounds||!l.some(p=>!been.get(p.id));if(g.last){const best=Math.max(...l.map(p=>g.score[p.id]));for(const p of l)if(g.score[p.id]==best)award(p.id,PAY.win)}
    g.phase='over';g.ends=t+(g.last?36e5:10000);Net.share();
  }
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
    return {mode:g.mode=='zombie'?'zombie':'cops',phase:['run','over'].includes(g.phase)?g.phase:'wait',len:g.len===240?240:120,seed:int(g.seed,0,1e9),run:list(g.run,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8),lives:g.lives===3?3:1,caught:list(g.caught,8).filter(Array.isArray).map(c=>[int(c[0],0,7),int(c[1],-1,7)]),bags:[0,1,2].map(i=>int(list(g.bags,3)[i],0,1e4)),gain:eight(g.gain,4000),score:eight(g.score,99999),round:int(g.round,1,99),rounds:int(g.rounds,1,99),won:['robber','police'].includes(g.won)?g.won:'',last:!!g.last};
  }

  /* ================= THIS PHONE ================= */
  let on=false,n=-1,mine='',known=0,paid=0,phase='',stun=0,outT=0,sent={},gone=[],hud=null,red=null,wall=null,sacks=[],nearest=1e9,flash=0,beat=0,shown='';
  const W=()=>Island.inside,name=id=>Net.who(id)?.name||'Somebody';
  function begin(){
    const g=Net.game;if(!playing()||!Island.ready||on&&n==g.n)return;const w=W();on=true;n=g.n;known=g.caught.length;paid=g.phase=='wait'?0:g.gain[Net.me];phase='';stun=0;outT=0;sent={};gone=[-1,-1,-1];nearest=1e9;
    if(!hud)build(w);const [x,z,tx,tz]=startAt(),o=3.6;w.land(x-tz*o,z+tx*o,Math.atan2(-tx,-tz));wear(true);w.me.nos=1;Island.people();news();
  }
  /* the looks and the engine that go with the side you are on */
  function wear(first){const r=role(Net.me);if(r==mine&&!first)return;mine=r;D={...driveOf(MINE,FIT),...SPEC[r],...(sick()&&r=='police'?{top:52,acc:21}:{})};Island.redress()}
  function end(){if(!on)return;on=false;n=-1;mine='';hud?.remove();red?.remove();hud=red=null;for(const o of[wall,...sacks])if(o){o.removeFromParent();o.traverse(e=>e.geometry?.dispose())}wall=null;sacks=[];D=driveOf(MINE,FIT);const w=W();if(w.box){const e=$('imenu');if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}w.box.classList.remove('chasing');if(w.me?.car)Island.redress();Island.people()}}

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
    const R=radius(),d0=Math.hypot(me.x,me.z);wall.scale.set(R,1,R);wall.visible=d0>R-420;wall.children[0].material.map.offset.x=t*.01;
    flash=t%.8<.4;for(const c of[me.car,...[...w.pals.values()].map(p=>p.car)])if(c?.bar)for(let i=0;i<2;i++){const own=c==me.car,b=c.bar[i];b.visible=calm||flash==!i;b.children[1].scale.setScalar(own?2.2:6)}
    for(let s=0;s<3;s++){const b=bagAt(s),o=sacks[s];o.visible=run&&!sick()&&gone[s]!=g.bags[s];o.position.set(b[0],w.floorAt(b[0],b[1]).y,b[1]);o.children[0].rotation.y=t*1.7;o.children[0].position.y=1.1+Math.sin(t*2.4+s)*.18}
    nearest=1e9;
    for(const p of w.pals.values()){if(!p.car||p.fresh)continue;const d=dist(p.x,p.z,me.x,me.z),rob=free(p.id);
      /* the police see a robber who is far away only every few seconds */
      if(cop&&rob){if(d<SEEN||!p.ping||t-p.ping.t>5)p.ping={x:p.x,z:p.z,t}}
      if(rob==cop)nearest=Math.min(nearest,d);
      if(run&&cop&&rob&&!early&&t>stun&&d<5&&Math.abs(p.y-me.y)<4)tell('c'+p.id,{k:'catch',id:p.id})}
    if(run&&!cop&&!sick())for(let s=0;s<3;s++){const b=bagAt(s);if(gone[s]!=g.bags[s]&&dist(b[0],b[1],me.x,me.z)<7){gone[s]=g.bags[s];sent['b'+s]={t:-1,o:{k:'bag',s,c:g.bags[s]}};Sound.coin(8)}
      const q=sent['b'+s];if(q&&q.o){if(g.bags[s]!=q.o.c)delete sent['b'+s];else if(t-q.t>.4){q.t=t;Net.claim(q.o)}}}
    /* the edge of the area */
    if(run&&d0>R){outT+=dt;if(outT>EDGE){if(cop){outT=0;const k=(R-60)/d0;w.toRoad(me.x*k,me.z*k);Island.note('Back into the city')}else tell('out',{k:'out'})}}else outT=0;
    if(beat%5==0)paint();
    return g.phase!='run'||cop&&early||t<stun;
  }
  const tell=(k,o)=>{const t=W().clock;if(t-(sent[k]?.t??-9)<.4)return;sent[k]={t};Net.claim(o)};

  /* ================= WHAT YOU SEE ================= */
  function build(w){
    const T=w.T,c=document.createElement('canvas');c.width=128;c.height=64;const q=c.getContext('2d');q.fillStyle='#ff5a3c';q.fillRect(0,0,128,64);q.fillStyle='#ffd0c0';q.beginPath();q.moveTo(0,64);q.lineTo(64,0);q.lineTo(128,0);q.lineTo(64,64);q.fill();const fade=q.createLinearGradient(0,0,0,64);fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');q.globalCompositeOperation='destination-out';q.fillStyle=fade;q.fillRect(0,0,128,64);
    const m=new T.CanvasTexture(c);m.wrapS=T.RepeatWrapping;m.repeat.x=120;wall=new T.Group();const curtain=new T.Mesh(new T.CylinderGeometry(1,1,46,64,1,true),new T.MeshBasicMaterial({map:m,transparent:true,opacity:.5,side:2,depthWrite:false}));curtain.position.y=25;curtain.renderOrder=5;curtain.frustumCulled=false;wall.add(curtain);w.scene.add(wall);
    sacks=[0,1,2].map(()=>{const S=w.Shape(512),g=new T.Group();S.ball(0,0,0,1,1.05,'#d9b26a','#b98d45',8);S.cone(0,.78,0,.42,.2,.32,8,'#8a5a2b');S.cone(0,1.05,0,.2,.5,.45,8,'#d9b26a');S.k=1;for(const e of[-1,1]){const z=e*.93;for(const [a,b,l,h2] of[[0,.34,.62,.13],[0,0,.62,.13],[0,-.34,.62,.13],[-.25,.17,.13,.4],[.25,-.17,.13,.4],[0,0,.1,.98]])S.box(a*e,b-h2/2,z,l,h2,.16,'#1f7a3a')}
      const bag=new T.Mesh(S.done(),w.surface());bag.material.side=2;const beam=new T.Mesh(new T.CylinderGeometry(.45,.8,70,10,1,true),new T.MeshBasicMaterial({color:0x7dff9a,transparent:true,opacity:.24,side:2,depthWrite:false,blending:T.AdditiveBlending}));beam.position.y=35;g.add(bag,beam);g.visible=false;w.scene.add(g);return g});
    red=h('div',{id:'ired'});w.box.querySelector('canvas').after(red);hud=h('div',{id:'ichase'},h('b',{id:'iclock'}),h('div',{id:'iside'},h('span',{id:'irole',class:'sign'}),h('div',{id:'icrew'})),h('div',{id:'iway'},h('i',{},picto('up')),h('span',{})),h('div',{id:'ipop','aria-live':'polite'}),h('div',{id:'icard',role:'status'}));w.box.insertBefore(hud,$('imenu'));w.box.classList.add('chasing');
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
    const l=here().sort((a,b)=>g.score[b.id]-g.score[a.id]||a.id-b.id),top=l.filter(p=>g.score[p.id]==g.score[l[0]?.id]),host=name(0);e.classList.add('round');e.hidden=false;
    const won=sick()?g.won=='robber'?`${l.filter(p=>free(p.id)).length==1?name(l.find(p=>free(p.id)).id)+' is':'Some are'} not infected!`:'Everybody is infected!':g.won=='robber'?(l.filter(p=>free(p.id)).length==1?`${name(l.find(p=>free(p.id)).id)} got away!`:'The robbers got away!'):g.run.length==1?`${name(g.run[0])} is caught!`:'All robbers caught!';
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign '+(g.won=='robber'||g.last?'y':sick()?'g':'')+' result'},picto(g.last?'star':g.won=='robber'?'escape':sick()?'zombie':'cop'),h('h2',{},g.last?(top.length>1?'A draw!':top[0]?.id==Net.me?'You win!':`${top[0]?.name} wins!`):won),h('span',{},g.last?won:`Round ${g.round} of ${g.rounds}`)),
      h('ol',{class:'people tally'},l.map((p,i)=>h('li',{style:`--p:${PCOL[p.id]}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},g.run.includes(p.id)?(free(p.id)?sick()?'Healthy':'Got away':sick()?'Infected':'Caught'):sick()?'Infected first':'Police'),h('em',{},g.gain[p.id]?`+${num(g.gain[p.id])}`:'',h('strong',{},coin(),num(g.score[p.id])))))),
      g.last?(Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start(g.len,g.mode))},picto(sick()?'zombie':'cop'),'Play again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):h('p',{class:'sign w say'},`Waiting for ${host}.`)):h('p',{id:'inext',class:'say'},`Next round in ${Math.ceil(left())}`)));
  }
  /* the maps: k is pixels for a metre */
  function draw(q,at,k,big){
    if(!on||!playing())return;const g=Net.game,[x,y]=at(0,0);q.save();q.strokeStyle='#ff5a3c';q.lineWidth=big?4:5;q.beginPath();q.arc(x,y,radius()*k,0,7);q.stroke();
    if(g.phase=='run'&&!sick())for(let s=0;s<3;s++)if(gone[s]!=g.bags[s]){const [a,b]=at(...bagAt(s));q.fillStyle='#14171c';q.beginPath();q.arc(a,b,big?8:9,0,7);q.fill();q.fillStyle='#6fe08a';q.beginPath();q.arc(a,b,big?5.5:6.5,0,7);q.fill()}q.restore();
  }
  /* where somebody is shown on this phone's map */
  const seen=p=>!on||mine!='police'||!free(p.id)?p:p.ping||null,hides=p=>on&&mine=='police'&&free(p.id)&&p.far>SEEN;
  const siren=()=>!on||sick()||Net.game.phase!='run'||nearest>1e8?0:mine=='police'?(nearest<300?.45:.12):clamp(1-nearest/380,0,.9);
  return {LENGTHS,test:{bagAt,radius},start,judge,claim,clean,begin,end,news,frame,draw,seen,hides,siren,police,startAt,tint:id=>sick()&&police(id)?GREEN:TINT[role(id)],coat:id=>police(id)?sick()?[104,214,70]:true:null,tense:()=>on&&Net.game.phase=='run'?clamp(1-nearest/300,0,1):0,get on(){return on&&playing()},get mine(){return mine}};
})();
