/* CAPTURE THE FLAG in the streets of Midnight city, two teams against each other. Drive into the other team's base to take their flag and bring it
   home to your own. Whoever carries one is a little slower, everybody sees where they are, and a touch from the other team sends the flag back.
   First to three, or the better team after four minutes. The host's phone decides; the others tell it what happened to them (claim). */
'use strict';
const Flag=(()=>{
  const AREA=540,NEAR=10,GOALS=3,LEN=240,HEAD=4,EDGE=5,SAFE=2.5,STUN=1.6,LOAD=.93,PAY={flag:45,tag:15,win:90,draw:40,play:15};
  /* all cars are the same here */
  const SPEC={top:47,acc:18,brk:36,lat:13,boost:15,drain:.34},LAYS=[[[-300,0],[300,0]],[[0,-300],[0,300]],[[-300,-240],[300,240]],[[-240,300],[240,-300]]];
  const now=()=>performance.now(),zeros=()=>Array(8).fill(0),W=()=>Island.inside,name=id=>Net.who(id)?.name||'Somebody',here=()=>Net.list.filter(p=>p.can>3),playing=()=>Net.game.kind=='flag',dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
  const left=()=>Math.max(0,(Net.game.ends-now())/1000),side=id=>Net.game.team[id],base=s=>LAYS[Net.game.lay][s],load=id=>Net.game.hold.indexOf(id);   /* load: whose flag somebody has, or -1 */

  /* ================= THE HOST ================= */
  const since=new Map(),stunned=new Map();let born=0,lay=-1;
  function start(){
    const l=here();if(l.length<2)return Net.set({kind:'lobby'});since.clear();stunned.clear();born=now();lay=(lay<0?Math.floor(Math.random()*4):lay+1)%4;
    Net.set({kind:'flag',phase:'wait',lay,team:Plan.sides(),hold:[-1,-1],goals:[0,0],pts:zeros(),gain:zeros(),gold:false,seq:0,what:'',who:-1,by:-1,won:[],ends:now()+30000});
  }
  const award=(id,n)=>{const g=Net.game;if(Net.who(id))g.gain[id]+=n},news1=(what,who,by=-1)=>Object.assign(Net.game,{seq:Net.game.seq+1,what,who,by});
  function over(s){const g=Net.game,all=here().map(p=>p.id);g.phase='over';g.ends=now()+36e5;g.hold=[-1,-1];g.won=s<0?all:all.filter(i=>g.team[i]==s);for(const i of all)award(i,PAY.play+(s<0?PAY.draw:g.won.includes(i)?Math.round(PAY.win*Math.min(1,.2+(now()-born)/75000)):0));Net.share()}
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=here();
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends){g.phase='run';g.ends=t+(LEN+HEAD)*1000;Net.share()}return}
    if(g.phase!='run')return;const has=s=>l.some(p=>g.team[p.id]==s);if(!has(0)||!has(1))return over(has(0)==has(1)?-1:has(0)?0:1);
    /* somebody left with a flag */
    for(const s of[0,1])if(g.hold[s]>=0&&!Net.who(g.hold[s])){g.hold[s]=-1;news1('back',-1);Net.share()}
    if(t>g.ends){const d=g.goals[0]-g.goals[1];if(d||g.gold)return over(d>0?0:d<0?1:-1);g.gold=true;g.ends=t+60000;Net.share()}
  }
  function claim(id,m){
    const g=Net.game;if(!Net.host||!playing()||g.phase!='run'||left()>LEN&&!g.gold||!Net.who(id))return;const a=Island.spot(id),s=g.team[id],o=1-s,at=(q,r)=>!a||dist(a[0],a[1],...base(q))<r,fresh=i=>now()-(stunned.get(i)||-1e9)<STUN*900;
    if(m.k=='take'){if(g.hold[o]!=-1||load(id)>=0||fresh(id)||!at(o,45))return;g.hold[o]=id;since.set(id,now());news1('take',id)}
    else if(m.k=='home'){if(g.hold[o]!=id||!at(s,45))return;g.hold[o]=-1;g.goals[s]++;g.pts[id]++;award(id,PAY.flag);news1('home',id);if(g.goals[s]>=GOALS||g.gold)return over(s)}
    else if(m.k=='tag'){const q=m.id;if(!Net.who(q)||g.team[q]==s||g.hold[s]!=q||now()-(since.get(q)||0)<SAFE*900||fresh(id))return;const b=Island.spot(q);if(a&&b&&dist(a[0],a[1],b[0],b[1])>32)return;g.hold[s]=-1;stunned.set(q,now());award(id,PAY.tag);news1('tag',q,id)}
    else if(m.k=='drop'){if(g.hold[o]!=id)return;g.hold[o]=-1;news1('back',id)}
    else return;Net.share();
  }
  /* the state as it arrives from the host: only what makes sense is kept */
  function clean(g){
    const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,list=v=>Array.isArray(v)?v:[],eight=(v,m)=>Array.from({length:8},(_,i)=>int(list(v)[i],0,m)),two=(v,a,b)=>[0,1].map(i=>int(list(v)[i],a,b));
    return {phase:['run','over'].includes(g.phase)?g.phase:'wait',lay:int(g.lay,0,3),team:eight(g.team,1),hold:two(g.hold,-1,7),goals:two(g.goals,0,99),pts:eight(g.pts,99),gain:eight(g.gain,9999),gold:!!g.gold,seq:int(g.seq,0,1e6),what:['take','home','tag','back'].includes(g.what)?g.what:'',who:int(g.who,-1,7),by:int(g.by,-1,7),won:Plan.ids(g.won)};
  }

  /* ================= THIS PHONE ================= */
  let on=false,n=-1,phase='',seq=0,paid=0,stun=0,outT=0,sent={},had=-1,hud=null,wall=null,flags=[],pads=[],beat=0,shown='',near=1e9,shotS=0;
  /* in your own base, next to each other, looking down the street */
  function startAt(){
    const g=Net.game,s=g.team[Net.me],[x,z]=base(s),[ex,ez]=base(1-s),mates=here().filter(p=>g.team[p.id]==s).map(p=>p.id),k=Math.max(0,mates.indexOf(Net.me)),ew=Math.abs(ex-x)>=Math.abs(ez-z),d=ew?[Math.sign(ex-x),0]:[0,Math.sign(ez-z)],o=k%2?3.5:-3.5,b=14+Math.floor(k/2)*8;
    return [x-d[0]*b-d[1]*o,z-d[1]*b+d[0]*o,Math.atan2(-d[0],-d[1])];
  }
  function begin(){
    const g=Net.game;if(!playing()||!Island.ready||on&&n==g.n)return;const w=W();if(on)strip();on=true;n=g.n;phase='';seq=g.seq;paid=g.phase=='wait'?0:g.gain[Net.me];stun=outT=0;sent={};had=-1;shown='';build(w);w.land(...startAt());D={...driveOf(MINE,FIT),...SPEC};w.me.nos=1;w.me.loose=0;Island.redress();Island.people();news();
  }
  function strip(){hud?.remove();hud=null;for(const o of[wall,...flags,...pads])if(o){o.removeFromParent();o.traverse(e=>e.geometry?.dispose())}wall=null;flags=[];pads=[]}
  function end(){if(!on)return;on=false;n=-1;strip();D=driveOf(MINE,FIT);const w=W();if(w.box){const e=$('imenu');if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}w.box.classList.remove('chasing');if(w.me?.car)Island.redress();Island.people()}}

  /* ---- what happened, told by the host ---- */
  function news(){
    const g=Net.game;if(!on||!playing()||g.n!=n)return;const me=Net.me,mine=side(me),more=g.gain[me]-paid;let got='';
    if(g.seq!=seq){seq=g.seq;const who=g.who,ours=side(who)==mine,them=name(who);
      if(g.what=='take'){if(who==me){card('You have the flag!',`Bring it home to the ${SIDES[mine][0].toLowerCase()} base.`,'t'+(1-mine));W().me.nos=Math.min(1,W().me.nos+.5);Sound.good();buzz(60)}else if(ours){Island.note(`${them} has their flag! Cover them`)}else{card('Your flag is gone!',`${them} has it. Touch them to get it back.`,'r');Sound.bad();buzz(90)}}
      else if(g.what=='home'){card(ours?`A point for ${SIDES[mine][0]}!`:`A point for ${SIDES[1-mine][0]}`,`${who==me?'You':them} brought the flag home. ${g.goals[0]} : ${g.goals[1]}`,'t'+side(who));Sound[ours?'good':'bad']();if(who==me)got='Flag home! '}
      else if(g.what=='tag'){if(who==me){stun=W().clock+STUN;card('Caught!',`${name(g.by)} touched you. The flag is back at their base.`,'r');Sound.bad();buzz(120)}else if(g.by==me){got=`You stopped ${them}! `;Sound.good();buzz(60)}else Island.note(ours?`${name(g.by)} stopped ${them}`:`${name(g.by)} saved your flag`)}
      else if(g.what=='back')Island.note('The flag is back at its base');
    }
    if(more>0){paid+=more;addCoins(more);const e=$('icoins');if(e)e.textContent=num(Save.coins);if(g.phase=='run'&&got)pop(got+'+'+more)}
    if(g.phase!=phase){phase=g.phase;if(phase=='run')card(`You play for ${SIDES[mine][0]}`,`Take the ${SIDES[1-mine][0].toLowerCase()} flag and bring it home. First to ${GOALS}.`,'t'+mine);if(phase=='over'){tally('friend');keep(1);Sound[g.won.includes(me)?'good':'bad']();if(g.gain[me])Sound.cash()}}
    if(g.gold&&!news.gold)card('Next flag wins!','One more minute.','y');news.gold=g.gold;
    D.top=SPEC.top*(load(me)>=0?LOAD:1);paint();sheet();
  }

  /* ---- many times a second. Answers whether the car has to stand still ---- */
  function frame(dt){
    if(!on||!playing())return false;const g=Net.game,w=W(),me=w.me,t=w.clock,run=g.phase=='run',early=run&&!g.gold&&left()>LEN,mine=side(Net.me),o=1-mine,got=load(Net.me)>=0;beat++;
    const d0=Math.hypot(me.x,me.z);wall.scale.set(AREA,1,AREA);wall.visible=d0>AREA-380;wall.children[0].material.map.offset.x=t*.01;
    for(const s of[0,1]){const f=flags[s],id=g.hold[s],p=id==Net.me?me:id>=0?w.pals.get(id):null,[bx,bz]=base(s);
      if(p&&(p==me||p.car&&!p.fresh)){f.position.set(p.x+Math.sin(p.yaw)*1.2,(p==me?p.cy??p.y:p.y)+.6,p.z+Math.cos(p.yaw)*1.2);f.rotation.y=p.yaw+Math.PI/2;f.scale.setScalar(.62)}else{f.position.set(bx,w.floorAt(bx,bz).y,bz);f.rotation.y=t*.5;f.scale.setScalar(1)}
      f.cloth.rotation.y=Math.sin(t*5+s)*.16;pads[s].glow.material.opacity=.16+.07*Math.sin(t*3+s)}
    near=1e9;
    if(run&&!early&&t>stun){
      if(!got&&g.hold[o]==-1&&dist(me.x,me.z,...base(o))<NEAR)tell('take',{k:'take'});
      if(got&&dist(me.x,me.z,...base(mine))<NEAR)tell('home',{k:'home'});
      for(const p of w.pals.values()){if(!p.car||p.fresh||side(p.id)==mine)continue;const d=dist(p.x,p.z,me.x,me.z);if(got||g.hold[mine]==p.id)near=Math.min(near,d);if(g.hold[mine]==p.id&&d<5.2&&Math.abs(p.y-me.y)<4)tell('t'+p.id,{k:'tag',id:p.id})}
    }
    if(run&&d0>AREA){outT+=dt;if(outT>EDGE){outT=0;if(got)tell('drop',{k:'drop'});const k=(AREA-60)/d0;w.toRoad(me.x*k,me.z*k);Island.note('Back into the city')}}else outT=0;
    if(beat%5==0)paint();return !run||early||t<stun;
  }
  const tell=(k,o)=>{const t=W().clock;if(t-(sent[k]??-9)<.4)return;sent[k]=t;Net.claim(o)};

  /* ================= WHAT YOU SEE ================= */
  function build(w){
    const T=w.T,TAU=Math.PI*2;wall=Chase.fence(w);
    flags=[0,1].map(s=>{const [,c,q]=SIDES[s],g=new T.Group(),S=w.Shape(256),mk=(S,o=g)=>{const m=new T.Mesh(S.done(),w.surface());m.material.side=2;o.add(m);return m};S.cone(0,0,0,.09,.07,5.4,8,'#e8ebee');S.ball(0,5.45,0,.17,1,'#ffcb05');mk(S);
      const cloth=new T.Group(),C=w.Shape(256),N=7,at=(i,y)=>[.08+i*.4,y-i*.05,Math.sin(i*1.1)*.17*(i/N+.3)],dark='#'+q.map(v=>Math.round(v*.72).toString(16).padStart(2,'0')).join('');C.k=1;for(let i=0;i<N;i++)C.quad(at(i,3.5),at(i+1,3.5),at(i+1,5.2),at(i,5.2),i%2?c:dark);mk(C,cloth);g.add(cloth);g.cloth=cloth;
      const beam=new T.Mesh(new T.CylinderGeometry(.5,1,90,10,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.3,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}));beam.position.y=48;g.add(beam);w.scene.add(g);return g});
    pads=[0,1].map(s=>{const [x,z]=base(s),[,c]=SIDES[s],g=new T.Group(),S=w.Shape(1024),m=36;for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,p=(q,r)=>[Math.sin(q)*r,.09,Math.cos(q)*r];S.quad(p(a,NEAR),p(b,NEAR),p(b,NEAR-1),p(a,NEAR-1),i%4<2?c:'#fbfaf6');if(i%2)S.quad(p(a,1.9),p(b,1.9),p(b,0),p(a,0),c)}
      const r=new T.Mesh(S.done(),w.surface());r.material.side=2;const glow=new T.Mesh(new T.CylinderGeometry(NEAR,NEAR,5,40,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.2,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending}));glow.position.y=2.5;g.add(r,glow);g.glow=glow;g.position.set(x,w.floorAt(x,z).y,z);w.scene.add(g);return g});
    hud=h('div',{id:'ichase',class:'party'},h('b',{id:'iclock'}),h('div',{id:'iscore'}),h('div',{id:'iside'},h('span',{id:'irole',class:'sign'})),h('div',{id:'iway'},h('i',{},picto('up')),h('span',{})),h('div',{id:'ipop','aria-live':'polite'}),h('div',{id:'icard',role:'status'}));w.box.insertBefore(hud,$('imenu'));w.box.classList.add('chasing');
  }
  const flash=(id,...kids)=>{const e=$(id);if(!e)return;e.replaceChildren(...kids);e.classList.remove('on');void e.offsetWidth;e.classList.add('on')},card=(a,b,c='')=>flash('icard',h('div',{class:'sign '+c},h('b',{},a),h('span',{},b))),pop=t=>flash('ipop',t),put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  function paint(){
    if(!on||!hud)return;const g=Net.game,w=W(),me=w.me,l=left(),run=g.phase=='run',early=run&&!g.gold&&l>LEN,s=Math.ceil(early?l-LEN:l),mine=side(Net.me),o=1-mine,c=$('iclock');
    put('iclock',!run?'':early?String(Math.min(3,s)):`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`);c.classList.toggle('late',run&&!early&&s<=15);c.classList.toggle('big',early);if(early&&s!=shotS){shotS=s;Sound.count(false)}if(run&&!early&&shotS){shotS=0;Sound.count(true)}
    const key=g.goals.join()+g.hold.join()+mine;if(key!=shown){shown=key;$('iscore').replaceChildren(...[0,1].map(i=>h('b',{class:'t'+i},String(g.goals[i]))));const r=$('irole');r.className='sign t'+mine;r.textContent=SIDES[mine][0]}
    /* where to go: home with the flag, after the thief, or to their base */
    let to=null,txt='',bad=false;const thief=g.hold[mine],pal=thief>=0?w.pals.get(thief):null;
    if(g.phase=='wait')txt='Waiting for everybody…';
    else if(run&&outT>0){to=[0,0];txt=`Go back! ${Math.max(1,Math.ceil(EDGE-outT))}`;bad=true}
    else if(run&&!early){if(load(Net.me)>=0){to=base(mine);txt='Home'}else{const help=g.hold[o]>=0;if(pal?.car&&(help||dist(pal.x,pal.z,me.x,me.z)<dist(...base(o),me.x,me.z))){to=[pal.x,pal.z];txt=`${pal.name} has your flag`;bad=true}else if(help){const p=w.pals.get(g.hold[o]);if(p?.car){to=[p.x,p.z];txt=`Help ${p.name}`}}else{to=base(o);txt='Their flag'}}if(to)txt+=` ${Math.round(dist(...to,me.x,me.z)/10)*10} m`}
    const e=$('iway');e.classList.toggle('off',!txt);e.classList.toggle('bad',bad);e.lastChild.textContent=txt;e.firstChild.hidden=!to;if(to){const x=to[0]-me.x,z=to[1]-me.z,y=me.yaw;e.firstChild.style.transform=`rotate(${Math.atan2(x*Math.cos(y)-z*Math.sin(y),-x*Math.sin(y)-z*Math.cos(y)).toFixed(2)}rad)`}
  }
  /* the results, over the picture */
  function sheet(){
    const g=Net.game,e=$('imenu');if(!e)return;if(g.phase!='over'){if(e.classList.contains('round')){e.classList.remove('round');e.hidden=true}return}
    const l=here().sort((a,b)=>(g.won.includes(b.id)-g.won.includes(a.id))||g.pts[b.id]-g.pts[a.id]),draw=g.won.length==l.length&&l.length>1,s=g.won.length?g.team[g.won[0]]:0;e.classList.add('round');e.hidden=false;
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign result '+(draw?'y':'t'+s)},picto('flag'),h('h2',{},draw?'A draw!':`${SIDES[s][0]} wins!`),h('span',{},`${g.goals[0]} : ${g.goals[1]}`)),
      h('ol',{class:'people tally'},l.map(p=>h('li',{style:`--p:${SIDES[g.team[p.id]][1]}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},`${g.pts[p.id]} ${g.pts[p.id]==1?'flag':'flags'}`),h('em',{},h('strong',{},coin(),num(g.gain[p.id])))))),
      Bet.line(),Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start())},picto('flag'),'Play again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):Room.waiting()));
  }
  /* the maps: k is pixels for a metre */
  function draw(q,at,k,big){
    if(!on||!playing())return;const g=Net.game,w=W(),[x,y]=at(0,0);q.save();q.strokeStyle='#ff5a3c';q.lineWidth=big?4:5;q.beginPath();q.arc(x,y,AREA*k,0,7);q.stroke();
    for(const s of[0,1]){const [a,b]=at(...base(s)),r=big?8:10;q.fillStyle='#14171c';q.beginPath();q.arc(a,b,r+3,0,7);q.fill();q.fillStyle=SIDES[s][1];q.beginPath();q.arc(a,b,r,0,7);q.fill();
      const id=g.hold[s],p=id==Net.me?w.me:id>=0?w.pals.get(id):null;if(id<0||p){const [c,d]=p?at(p.x,p.z):[a,b];q.strokeStyle='#14171c';q.lineWidth=3;q.fillStyle=p?SIDES[s][1]:'#fff';q.beginPath();q.moveTo(c-1,d-22);q.lineTo(c+15,d-16);q.lineTo(c-1,d-10);q.closePath();q.stroke();q.fill();q.beginPath();q.moveTo(c-1,d-22);q.lineTo(c-1,d);q.stroke()}}
    q.restore();
  }
  return {start,judge,claim,clean,begin,end,news,frame,draw,startAt,seen:p=>p,hides:()=>false,siren:()=>0,tense:()=>on&&Net.game.phase=='run'?load(Net.me)>=0||Net.game.hold[side(Net.me)]>=0?.8:.35:0,tint:id=>SIDES[side(id)][1],coat:id=>SIDES[side(id)][2],get on(){return on&&playing()},test:{base,load,LEN,HEAD}};
})();
