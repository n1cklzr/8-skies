/* FRIENDS: a room is a four letter code. The phone that makes the room is the host; the others connect straight to it
   and it passes on where everybody is. PeerJS only helps the phones find each other. Where that cannot work, Relay takes over. */
'use strict';
const PCOL=['#ffcb05','#ff5a8a','#45d0ff','#7bd94a','#ff8a3c','#b08cff','#f5f4ef','#38d3c4'];
const Net=(()=>{
  const VER=1,MOST=8,LETTERS='BCDFGHJKLMNPQRSTVWXZ',SILENT=20000;
  let peer=null,on=false,host=false,code='',me=0,ver=0,say='',busy=false,links=new Map(),up=null,timer=0,tries=0,beat=0,mine=null,rtt=0,leaving=false,seq=0,relay=null,far=false,fin=null;
  let players=new Map(),game={kind:'lobby',n:0},plan=Plan.fresh();const banned=new Set;
  /* who keeps the rules of the game that is being played */
  const rules=k=>k=='cops'?Chase:k=='dash'?Dash:k=='flag'?Flag:k=='derby'||k=='ball'?Party:null;
  const now=()=>performance.now(),fine=n=>typeof n=='number'&&Number.isFinite(n),text=(t,n)=>String(t??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
  const tell=(t='')=>{say=t;if(U.view=='room')paint()};
  /* nothing another phone sends is trusted: every car is rebuilt from known parts */
  function cleanCar(id,k){
    const c=CAR[id]||CAR.pip,b=newCfg(c),o=k&&typeof k=='object'?k:{},col=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d,int=(v,d,m)=>Number.isInteger(v)&&v>=0&&v<=m?v:d,one=(v,l,d)=>l.includes(v)?v:d;
    return {car:c.id,cfg:{...b,paint:col(o.paint,b.paint),fin:one(o.fin,['gloss','metal','pearl','matte','chrome'],'gloss'),rim:int(o.rim,b.rim,RIMS.length-1),rimC:col(o.rimC,b.rimC),cal:col(o.cal,b.cal),wing:one(o.wing,WINGS.map(w=>w[0]),'stock'),drop:int(o.drop,0,2),tint:int(o.tint,0,3),glow:o.glow?col(o.glow,''):'',stripe:text(o.stripe,12)||b.stripe,stripeC:col(o.stripeC,b.stripeC),pat:Pattern.has(o.pat)?o.pat:'none',patC:col(o.patC,b.patC),no:int(o.no,27,99),fire:col(o.fire,b.fire)}};
  }
  const self=()=>{const {has,up:u,...k}=myCfg();return {name:Save.nick||'Driver',car:Save.cur,cfg:k,lvl:level(),star:Save.star,gear:Save.gear,crew:Social.crew,can:4}};
  const person=(id,o)=>{const c=cleanCar(o?.car,o?.cfg);return {id,name:text(o?.name,14)||'Driver',...c,lvl:fine(o?.lvl)?Math.max(1,Math.min(60,o.lvl|0)):1,star:fine(o?.star)?Math.max(0,Math.min(10,o.star|0)):0,gear:gearOf(o?.gear),crew:Crew.tag(o?.crew),fin:fine(o?.fin)?o.fin:0,rtt:fine(o?.rtt)?o.rtt:0,can:fine(o?.can)?Math.max(0,Math.min(9,o.can|0)):0,look:c.car+JSON.stringify(c.cfg)}};
  /* keeps what is known about somebody's movements when their details change */
  const put=p=>{const was=players.get(p.id);if(was){p.last=was.last;p.off=was.off;p.seen=was.seen}players.set(p.id,p)};
  /* small things that happen between two phones: a message, a hit, a kick. Numbers only, and only sensible ones */
  const event=m=>{const tri=v=>Array.isArray(v)&&v.length==3&&v.every(x=>fine(x)&&Math.abs(x)<200);if(m.k=='say')return Number.isInteger(m.i)&&m.i>=0&&m.i<8?{k:'say',i:m.i}:null;if(m.k=='bump')return Number.isInteger(m.to)&&fine(m.x)&&fine(m.z)&&fine(m.s)?{k:'bump',to:m.to,x:m.x,z:m.z,s:m.s}:null;if(m.k=='gad')return Number.isInteger(m.g)&&m.g>=0&&m.g<4&&Number.isInteger(m.i)&&fine(m.x)&&fine(m.z)&&fine(m.w)?{k:'gad',g:m.g,i:m.i,x:m.x,z:m.z,w:m.w}:null;if(m.k=='pop')return Number.isInteger(m.o)&&Number.isInteger(m.i)?{k:'pop',o:m.o,i:m.i}:null;if(m.k=='kick')return tri(m.p)&&tri(m.v)?{k:'kick',p:m.p,v:m.v}:null;return null};
  const send=(c,m)=>{try{if(c&&c.open)c.send(m)}catch{}};
  const all=m=>{for(const l of links.values())send(l.c,m)};
  const roster=()=>[...players.values()].map(({id,name,car,cfg,lvl,star,gear,crew,fin,rtt,can})=>({id,name,car,cfg,lvl,star,gear,crew,fin,rtt,can}));
  /* clocks differ from phone to phone, so the end of a round travels as the time that is left */
  const pack=()=>{if(game.ends==null)return game;const {ends,...g}=game;return {...g,left:Math.round(ends-now())}},packPlan=()=>{const {at,...p}=plan;return {...p,left:at?Math.round(at-now()):0}};
  function spread(){if(!host)return;ver++;for(const [id,l] of links)send(l.c,{t:'room',v:ver,you:id,players:roster(),game:pack(),plan:packPlan()});changed()}
  let shownGame=0;
  function changed(){
    Bet.news();if(U.view=='room')paint();Room.update();
    if(game.n!=shownGame){shownGame=game.n;Room.play(game)}
  }

  function library(){return window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/peerjs.min.js';s.onload=ok;s.onerror=()=>no(new Error('lib'));document.head.append(s)})}
  const options=()=>{const q=location.hostname=='localhost'&&new URLSearchParams(location.search).get('peer');return q?{host:'localhost',port:+q,path:'/',secure:false,config:{iceServers:[]}}:{}};
  const address=c=>'8skies-room-'+VER+'-'+c.toLowerCase();
  const trouble=e=>({'peer-unavailable':'No room with that code. Check it with your friend.',network:'Cannot reach the internet. Check your connection.','server-error':'The meeting point is not answering. Try again in a minute.','socket-error':'The meeting point is not answering. Try again in a minute.','browser-incompatible':'This browser cannot play with friends. Use Chrome or Safari.'}[e?.type]||'That did not work. Try again.');

  async function make(){
    if(busy||on)return;busy=true;tell('Making a room…');
    try{await library()}catch{busy=false;return tell('Cannot load the friends part. Check your connection.')}
    let left=5;const open=()=>{
      const c=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>LETTERS[n%LETTERS.length]).join(''),p=new Peer(address(c),options());peer=p;let ready=false;
      const late=setTimeout(()=>{if(!ready&&peer==p){close();tell('The meeting point is not answering. Try again in a minute.')}},15000);
      p.on('open',()=>{clearTimeout(late);if(ready||peer!=p)return;ready=true;busy=false;on=host=true;code=c;me=0;ver=0;game={kind:'lobby',n:0};plan=Plan.fresh();banned.clear();shownGame=0;players=new Map();put(person(0,self()));run();relay?.stop();relay=Relay.listen(code,welcome);tell()});
      p.on('connection',welcome);
      p.on('disconnected',()=>{if(on&&peer==p)setTimeout(()=>{if(on&&peer==p&&!p.destroyed)try{p.reconnect()}catch{}},1500)});
      p.on('error',e=>{if(e.type=='unavailable-id'&&left-->0){clearTimeout(late);p.destroy();open();return}if(!ready){clearTimeout(late);close();tell(trouble(e))}});
    };open();
  }
  function welcome(c){
    let id=0;const gone=()=>{if(id&&links.get(id)?.c==c){const n=players.get(id)?.name;links.delete(id);players.delete(id);Plan.out(id);Room.note(`${n} left`);spread()}};
    c.on('data',m=>{
      if(!m||typeof m!='object')return;const l=links.get(id);if(l)l.seen=now();
      if(m.t=='hi'){
        if(id)return;if(banned.has(text(m.key,24)))return send(c,{t:'no',why:'The host took you out of that room.'});if(m.v!==VER)return send(c,{t:'no',why:'Your games are different versions. Close and reopen both, twice.'});
        /* somebody whose connection dropped gets their old place back */
        const back=[...links].find(([,l])=>l.key&&l.key===m.key);if(back){id=back[0];try{back[1].c.close()}catch{}}
        else{for(let i=1;i<MOST&&!id;i++)if(!links.has(i))id=i}
        if(!id)return send(c,{t:'no',why:'That room is full.'});
        links.set(id,{c,key:text(m.key,24),seen:now(),fresh:true});const p=person(id,m.who);p.fin=players.get(id)?.fin||0;put(p);if(!back){Plan.join(id);if(plan.open)say='';Room.note(`${p.name} joined`)}spread();return;
      }
      if(!l||l.c!=c)return;
      if(m.t=='p')heard(id,m);
      else if(m.t=='ping'){send(c,{t:'pong',a:m.a,v:ver});if(fine(m.r)&&players.has(id))players.get(id).rtt=Math.max(0,Math.min(2000,m.r))}
      else if(m.t=='who'){const p=person(id,m.who);p.fin=players.get(id)?.fin||0;put(p);spread()}
      else if(m.t=='fin'&&m.n===game.n&&game.kind=='race'&&fine(m.ms)&&m.ms>0){const p=players.get(id);if(p&&!p.fin){p.fin=m.ms;spread()}}
      else if(m.t=='honk'){Room.honk(id);for(const [k,o] of links)if(k!=id)send(o.c,{t:'honk',id})}
      else if(m.t=='claim'&&m.n===game.n)m.k=='team'||m.k=='bet'?Plan.claim(id,m):rules(game.kind)?.claim(id,m);
      else if(m.t=='ev'&&l){const e=event(m),s=Math.floor(now()/1000);if(l.sec!=s){l.sec=s;l.said=0}if(e&&l.said++<30){Room.event(id,e);if(e.k!='kick')for(const [k,o] of links)if(k!=id&&(e.k!='bump'||e.to==k))send(o.c,{t:'ev',id,...e})}}
      else if(m.t=='again')send(c,{t:'room',v:ver,you:id,players:roster(),game:pack(),plan:packPlan()});
      else if(m.t=='bye'){gone();try{c.close()}catch{}}
    });
    c.on('close',gone);c.on('error',gone);
  }
  const KEY=Math.random().toString(36).slice(2,14);
  async function join(text,again){
    const want=String(text||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);if(want.length<4)return tell('A room code has four letters.');
    if(!again&&(busy||on))return;busy=true;leaving=false;tell(again?'Connection lost. Getting back in…':'Looking for the room…');
    const hi=()=>({t:'hi',v:VER,key:KEY,who:self()});let ok=false,late=0,p=null,nobody=false;
    /* first straight to the other device; if that is not up in a few seconds, through the message servers */
    const direct=async()=>{
      try{await library()}catch{return around()}
      try{peer?.destroy()}catch{}p=new Peer(options());peer=p;const mine=p,miss=()=>{if(!ok&&peer==mine)around()};
      late=setTimeout(miss,5000);p.on('error',e=>{if(e.type=='peer-unavailable')nobody=true;miss()});
      p.on('open',()=>{if(peer!=mine)return;const c=mine.connect(address(want),{reliable:false,serialization:'json'});c.on('open',()=>{if(peer!=mine)return;up={c,seen:now()};send(c,hi())});listen(c,mine,miss)});
    };
    const around=()=>{
      clearTimeout(late);far=true;up=null;const old=peer;const c=Relay.call(want,hi()),mine=p={destroy(){c.close()}};peer=mine;try{old?.destroy()}catch{}
      const miss=()=>{if(ok||peer!=mine)return;ok=true;clearTimeout(late);const net=c.reached();far=false;retry(want,!net?'This internet blocks the friends part (B). Try another wifi or mobile data.':nobody?'No room with that code. Check it, and that the game is open on the other device.':'The other device does not answer (A). Close and reopen the game on both.')};
      late=setTimeout(miss,nobody?7000:12000);if(!again)tell('Trying another way…');listen(c,mine,miss);
    };
    const listen=(c,p,miss)=>{
      c.on('data',m=>{
        if(!m||typeof m!='object'||peer!=p)return;if(up)up.seen=now();else if(c.slow)up={c,seen:now()};
        if(m.t=='no'){leaving=true;ok=true;clearTimeout(late);const t=text2(m.why),was=on;if(was)Bet.closed(false);close();return was?Room.lost(t):tell(t)}
        if(m.t=='room'&&Array.isArray(m.players)&&(!ok||m.v>ver)){
          const first=!ok;ok=true;clearTimeout(late);tries=0;busy=false;ver=m.v;me=m.you|0;code=want;host=false;
          const ids=new Set();for(const o of m.players.slice(0,MOST)){if(!Number.isInteger(o?.id)||o.id<0||o.id>=MOST)continue;ids.add(o.id);if(o.id==me&&o.fin)fin=null;const had=players.get(o.id);put(person(o.id,o));if(on&&!had)Room.note(`${players.get(o.id).name} joined`)}
          for(const [id,q] of players)if(!ids.has(id)){players.delete(id);Room.note(`${q.name} left`)}
          const g=m.game||{},R=rules(g.kind);plan=Plan.clean(m.plan);game=R?{...R.clean(g),kind:g.kind,n:g.n|0,ends:now()+(fine(g.left)?g.left:0)-rtt/2}:{kind:['race','world'].includes(g.kind)?g.kind:'lobby',n:g.n|0,world:ORDER.includes(g.world)?g.world:COAST,dist:[2400,4800].includes(g.dist)?g.dist:2400,seed:text2(g.seed),grid:Array.isArray(g.grid)?g.grid.filter(Number.isInteger).slice(0,MOST):[],over:!!g.over};
          game.team??=Plan.side(g.team);game.pot=Bet.clean(g.pot);
          if(first&&!on){on=true;say='';/* a race that is already under way is not joined halfway */if(game.kind=='race')shownGame=game.n;else shownGame=-1;run()}else say='';changed();
        }
        else if(m.t=='w'&&Array.isArray(m.p)){for(const q of m.p)if(q&&q.i!==me&&players.has(q.i))heard(q.i,q);if(m.b)Party.ballNews(m.b)}
        /* a message can get lost: whoever is behind asks for the state of the room again */
        else if(m.t=='pong'){if(fine(m.a))rtt=rtt?rtt*.8+(now()-m.a)*.2:now()-m.a;if(on&&fine(m.v)&&m.v>ver)send(up?.c,{t:'again'})}
        else if(m.t=='honk')Room.honk(m.id);
        else if(m.t=='ev'){const e=event(m);if(e&&players.has(m.id)&&m.id!==me)Room.event(m.id,e)}
        else if(m.t=='end'){leaving=true;Bet.closed(true);close();Room.lost('The room was closed.')}
      });
      const cut=()=>{if(peer!=p||leaving)return;if(!ok)return miss();if(on)retry(want,'')};c.on('close',cut);c.on('error',cut);
    };
    if(again&&far)around();else{far=false;direct()}
  }
  const text2=t=>text(t,90);
  function retry(want,why){
    up=null;if(on&&tries++<4){setTimeout(()=>on&&!up&&join(want,true),tries*900);return}
    const was=on;if(was)Bet.closed(false);close();if(was)Room.lost('Lost the connection to the room.');else tell(why||'Could not connect.');
  }
  /* m: i who, q number, a when it was sent on their clock, d the numbers */
  function heard(id,m){
    const p=players.get(id);if(!p||!Array.isArray(m.d)||m.d.length>8||!m.d.every(fine)||!fine(m.a)||!fine(m.q))return;if(p.last&&m.q<=p.last.q&&p.last.q-m.q<500)return;
    const t=now(),gap=t-m.a;p.off=p.off==null||Math.abs(gap-p.off)>3000?gap:Math.min(gap,p.off+.4);p.last={q:m.q,a:m.a,d:m.d,n:m.n|0};p.seen=t;p.moved=p.stir=true;
  }
  /* the latest news of a friend and how old it is in seconds */
  function news(id){const p=players.get(id);if(!p?.last||p.last.n!=(game.n&0xffff))return null;const far=(p.rtt+(host?0:rtt))/2;return {d:p.last.d,age:Math.min(.6,Math.max(0,(now()-p.off-p.last.a+far)/1000)),old:now()-p.seen}}
  function run(){clearInterval(timer);timer=setInterval(tick,66)}
  function tick(){
    if(!on)return;beat++;const t=now(),pos=Room.where();
    if(pos){mine={i:me,q:++seq,a:Math.round(t),n:game.n&0xffff,d:pos.map(v=>Math.round(v*100)/100)};if(!host&&up&&!(up.c.slow&&beat%2))send(up.c,{t:'p',...mine})}else mine=null;
    if(host){
      const fresh=k=>{const l=[...players.values()].filter(p=>p.id&&p[k]&&p.last).map(p=>({i:p.id,q:p.last.q,a:p.last.a,n:p.last.n,d:p.last.d}));if(mine)l.push(mine);for(const p of players.values())p[k]=false;return l};
      /* the long way round gets half as many messages */
      const l=fresh('moved'),s=beat%2?[]:fresh('stir'),b=Party.ballNow();for(const [id,k] of links){const o=(k.c.slow?s:l).filter(q=>q.i!=id);if(o.length||b&&!(k.c.slow&&beat%2))send(k.c,b?{t:'w',p:o,b}:{t:'w',p:o})}
      if(beat%15==0){for(const [id,k] of links)if(t-k.seen>SILENT){const n=players.get(id)?.name;links.delete(id);players.delete(id);Plan.out(id);try{k.c.close()}catch{}Room.note(`${n} left`);spread()}Room.judge()}
      if(beat%5==0)rules(game.kind)?.judge()
      if(beat%30==0)all({t:'pong',a:null,v:ver});
    }else if(up&&beat%15==0){send(up.c,{t:'ping',a:t,r:Math.round(rtt)});if(fin?.n==game.n)send(up.c,fin);if(t-up.seen>SILENT){try{up.c.close()}catch{}up=null;retry(code,'')}}
  }
  function close(){on=host=busy=false;clearInterval(timer);code='';players=new Map();links=new Map();up=null;tries=0;rtt=0;game={kind:'lobby',n:0};plan=Plan.fresh();shownGame=0;far=false;relay?.stop();relay=null;const p=peer;peer=null;try{p?.destroy()}catch{}}
  function leave(){leaving=true;Bet.closed(false);if(host)Open.gone();if(host)all({t:'end'});else if(up)send(up.c,{t:'bye'});const p=peer;peer=null;setTimeout(()=>{try{p?.destroy()}catch{}},400);close();say=''}
  /* host only: what everybody does next */
  function set(g){if(!host)return;const same=g.round>1&&game.kind==g.kind;plan.at=0;game={...g,n:game.n+1,pot:['lobby','world'].includes(g.kind)?null:same?game.pot:Bet.make()};for(const p of players.values()){p.fin=0;p.last=null}spread()}
  addEventListener('pagehide',()=>{if(on)leave()});
  /* host only: somebody has to go, and cannot come back into this room */
  function kick(id){const l=links.get(id);if(!host||!l)return;if(l.key)banned.add(l.key);send(l.c,{t:'no',why:'The host took you out of that room.'});const n=players.get(id)?.name;links.delete(id);players.delete(id);Plan.out(id);setTimeout(()=>{try{l.c.close()}catch{}},400);Room.note(`${n} is out`);spread()}
  return {make,join,leave,set,news,tell,kick,get plan(){return plan},
    refresh(){if(!on)return;if(host){const f=players.get(0)?.fin;const p=person(0,self());p.fin=f||0;put(p);spread()}else if(up)send(up.c,{t:'who',who:self()})},
    done(ms){const p=players.get(me);if(!p||p.fin)return;p.fin=ms;if(host)spread();else{fin={t:'fin',n:game.n,ms};if(up)send(up.c,fin)}},
    share:spread,ev(m){if(host){if(m.k=='bump'){const l=links.get(m.to);if(l)send(l.c,{t:'ev',id:0,...m})}else all({t:'ev',id:0,...m})}else if(up)send(up.c,{t:'ev',...m})},
    claim(m){if(host)m.k=='team'||m.k=='bet'?Plan.claim(me,m):rules(game.kind)?.claim(me,m);else if(up)send(up.c,{t:'claim',n:game.n,...m})},
    over(){if(host&&!game.over){game.over=true;spread()}},
    honk(){if(host)all({t:'honk',id:0});else if(up)send(up.c,{t:'honk'})},
    cleanCar,get lag(){return host?0:rtt},get far(){return !!up?.c.slow},get on(){return on},get host(){return host},get code(){return code},get me(){return me},get say(){return say},get busy(){return busy},get game(){return game},get list(){return [...players.values()].sort((a,b)=>a.id-b.id)},get others(){return [...players.values()].filter(p=>p.id!=me)},who:id=>players.get(id)};
})();

/* ================= THE ROOM: its page in the menus, and what the game does when the host decides something ================= */
const Room=(()=>{
  const LONG=[[2400,'Short, 2.4 km'],[4800,'Long, 4.8 km']];
  const ISLE=['world','cops','derby','ball','flag','dash'];
  let world=COAST,dist=2400,round=120,firstAt=0,typed='',alone=0,course=0,tab='play';
  /* everything friends can play together: icon, name, what it is about */
  const GAMES={cops:['cop','Cops and robbers','One of you is the police, the others rob the city. Everybody gets a turn, and all cars are equally fast.'],zombie:['zombie','Infection','One of you is infected. Everybody they touch is infected too. The last one left wins.'],flag:['flag','Capture the flag','Two teams in the city. Fetch the other team\u2019s flag and bring it home, and stop whoever has yours. First to 3.'],derby:['derby','Crash derby','A platform high above the sea. Push the others off! The more damage a car has, the further it flies.'],ball:['ball','Car football','Two teams, one giant ball. First to 5 goals, or the best after 3 minutes.'],dash:['goal','Island race','From light to light across the island, with traffic on the roads. First one home wins.'],race:['rival','Road race','Everybody in their own car, against each other.'],world:['globe','Drive the island','One huge island with all eight skies. Taxi jobs, races, houses, treasures, and no finish line.']};
  const begin=k=>{const team=Plan.inTeams(k)?Plan.sides():null;if(k=='cops'||k=='zombie')Chase.start(round,k,team);else if(k=='flag')Flag.start();else if(k=='derby'||k=='ball')Party.start(k);else if(k=='dash')Dash.start(course,team);else if(k=='race'){firstAt=0;Net.set({kind:'race',team,world,dist,seed:Math.random().toString(36).slice(2,10),grid:Net.list.map(p=>p.id).sort(()=>Math.random()-.5)})}else Net.set({kind:'world'})};
  const link=()=>location.origin+location.pathname+'?room='+Net.code;
  function named(){const v=(el('nick')?.value||Save.nick||'').trim().slice(0,14);if(!v){Net.tell('Choose a name first, so your friends know who you are.');el('nick')?.focus();return false}if(v!=Save.nick){Save.nick=v;keep(1)}return true}
  const plate=(tag,...kids)=>h('div',{class:'plate-no'},h('i',{},tag),...kids);
  const share=async()=>{const t=`Race me in 8 Skies! Room code: ${Net.code}`;try{if(navigator.share)return await navigator.share({text:t,url:link()})}catch(e){if(e?.name=='AbortError')return}try{await navigator.clipboard.writeText(`${t}\n${link()}`);Net.tell('Copied. Paste it to your friends.')}catch{Net.tell(`Tell your friends the code: ${Net.code}`)}};
  function page(){
    const say=Net.say?h('p',{class:'note roomsay',role:'status'},Net.say):null;
    if(!Net.on&&tab!='play'&&Account.name&&PAGES[tab])return [tabs(),h('div',{class:'body room'},PAGES[tab]())];
    if(!Net.on){
      const name=h('input',{id:'nick',maxlength:14,autocomplete:'off',placeholder:'Your name',value:Save.nick,'aria-label':'Your name'}),codeIn=h('input',{id:'code',maxlength:4,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'ABCD','aria-label':'Room code',value:typed,oninput:e=>{typed=e.target.value}});
      name.value=Save.nick;codeIn.value=typed;const left=Social.page();
      return [tabs(),h('div',{class:'body room'},h('div',{class:'halves'},h('div',{},Social.ready?h('button',{class:'cta world anyone',disabled:Net.busy||Open.busy,onclick:press(()=>Open.find())},picto('globe'),h('span',{},h('b',{},Open.busy?'Looking…':'Play with anyone'),h('small',{},'Takes you to somebody who wants to play right now'))):null,Social.ready?null:h('p',{class:'dim'},'Cops and robbers, capture the flag, crash derby, car football, races, or just one huge island together. One of you makes a room and the others join with its code.'),left[0]||null),h('div',{},left[1]||null,
        Account.name?null:h('section',{},h('h3',{},'Your name'),plate('8',name)),
        h('section',{},h('h3',{},'Join with a code'),h('form',{class:'pairin',onsubmit:e=>{e.preventDefault();Sound.tap();name.blur();codeIn.blur();if(named())Net.join(typed)}},plate('#',codeIn),h('button',{class:'cta',disabled:Net.busy},'Join'))),say))),
        h('div',{class:'foot'},h('button',{class:'cta',disabled:Net.busy||Open.busy,onclick:press(()=>{if(named())Net.make()})},picto('friends'),'Make a room'))];
    }
    const l=Net.list,g=Net.game,p=Net.plan,game=p.game,more=l.length>1,old=l.find(q=>q.can<4),teams=Plan.inTeams(game),change=o=>{Object.assign(p,o);Net.share()};
    const seg=(list,cur,f)=>h('div',{class:'seg'},list.map(([v,t])=>h('button',{class:v===cur?'on':'','aria-pressed':String(v===cur),onclick:press(()=>f(v))},t))),own=f=>v=>{f(v);paint()};
    /* who is here. In a team game everybody has a colour: tap yours to change sides; the host can move anybody */
    const people=h('ul',{class:'people'},l.map(q=>{const t=SIDES[p.team[q.id]],may=Net.host||q.id==Net.me;return h('li',{class:teams?'sided':'',style:`--p:${PCOL[q.id]}`},h('i'),h('b',{},q.crew?Crest.draw(q.crew.l):null,q.name+(q.id==Net.me?' (you)':'')),h('span',{},teams?`Level ${q.lvl}`:`${CAR[q.car].name}, level ${q.lvl}${Star.text(q.star)}`),
      p.bet&&p.ins.includes(q.id)?h('em',{class:'inpot'},coin(),'In'):!teams&&q.id==0?h('em',{},'Host'):null,
      teams?h('button',{class:'sidepick t'+p.team[q.id],disabled:!may,'aria-label':`${q.name} plays for ${t[0]}${may?'. Tap to change':''}`,onclick:press(()=>Net.claim({k:'team',id:q.id}))},t[0]):null,
      !teams&&q.id!=Net.me&&Social.ready&&/^[A-Za-z0-9_]{3,14}$/.test(q.name)&&!Social.mate(q.name)?h('button',{class:'cta quiet',onclick:press(()=>Social.ask(q.name))},'Add friend'):null,
      Net.host&&q.id?h('button',{class:'more','aria-label':sure==q.id?`Really take ${q.name} out?`:`Take ${q.name} out of the room`,onclick:press(()=>{if(sure==q.id){sure=-1;Net.kick(q.id)}else{sure=q.id;paint();setTimeout(()=>{if(sure==q.id){sure=-1;if(U.view=='room')paint()}},3500)}})},sure==q.id?'Out?':picto('cross')):null)}));
    const bet=!p.bet||p.open?null:h('div',{class:'betbox'},Bet.button(),h('small',{},p.ins.length?`${num(p.bet*p.ins.length)} coins in the pot so far. The winner takes everything.`:'The winner takes everything. Whoever leaves early loses the bet.'));
    return [h('div',{class:'body room'},h('div',{class:'halves'},h('div',{},h('div',{class:'codebox'},h('small',{},p.open?'Open room: anyone can join':'Room code'),h('strong',{},Net.code),h('button',{class:'cta quiet',onclick:press(share)},'Send it to friends')),say,
      h('section',{},h('h3',{},`In the room: ${l.length} of 8`),people),Net.host&&l.length<8?Social.page():null),h('div',{},
      Net.host?[h('section',{},h('h3',{},'What do you want to play?'),h('div',{class:'games',role:'listbox','aria-label':'Games'},Object.entries(GAMES).map(([k,[ic,t]])=>h('button',{class:k==game?'on':'',role:'option','aria-selected':String(k==game),onclick:press(()=>change({game:k}))},picto(ic),h('b',{},t)))),h('p',{class:'dim note',style:'margin:12px 0 10px'},GAMES[game][2]),
          game=='cops'||game=='zombie'?seg(Chase.LENGTHS,round,own(v=>round=v)):null,game=='dash'?h('div',{class:'raceset'},h('label',{},'Course',h('select',{onchange:e=>{course=+e.target.value},'aria-label':'Which course'},Dash.COURSE.map((k,i)=>{const o=h('option',{value:String(i)},k.name);o.selected=i==course;return o})))):null,game!='race'?null:[h('div',{class:'raceset'},h('label',{},'Start in',h('select',{onchange:e=>{world=+e.target.value},'aria-label':'Where to race'},ORDER.map(w=>{const o=h('option',{value:String(w)},WORLDS[w].name);o.selected=w==world;return o})))),seg(LONG,dist,own(v=>dist=v))],
          Plan.MAY.includes(game)?seg([[false,'One by one'],[true,'Two teams']],p.teams,v=>change({teams:v})):null,
          game=='cops'&&p.teams?h('p',{class:'dim note'},'One team is the police, the other one robs. Then you swap.'):null,
          !more?h('p',{class:'dim note'},'You need at least one friend in the room. Keep the game open while you wait.'):old?h('p',{class:'dim note'},`${old.name} has an older version of the game. Close it and open it twice.`):null),
        p.open||game=='world'?null:h('section',{},h('h3',{},'Play for coins'),seg(Plan.SUMS.map(v=>[v,v?num(v):'No bet']),p.bet,v=>change({bet:v,ins:[]})),bet),
        Social.ready?h('section',{},h('h3',{},'Who can join'),seg([[false,'Only with the code'],[true,'Anyone']],p.open,v=>change({open:v,bet:0,ins:[],at:0}))):null]:
        [h('section',{},h('h3',{},'Next game'),h('div',{class:'nextgame'},picto(GAMES[game][0]),h('b',{},GAMES[game][1]),h('span',{},teams&&!Plan.ALWAYS.includes(game)?'In two teams. '+GAMES[game][2]:GAMES[game][2])),bet),
        h('p',{class:'sign w say'},g.kind=='race'&&!g.over?'A race is running. You are in the next one.':p.at?h('span',{class:'opencount'},`Starts in ${Open.left()}`):`Waiting for ${Net.who(0)?.name||'the host'} to start.`),...(l.length<8?Social.page():[])]))),
      h('div',{class:'foot'+(Net.host?' two':'')},Net.host?h('button',{class:'cta',disabled:!more||!!old,onclick:press(()=>begin(game))},picto(GAMES[game][0]),p.at?h('span',{class:'opencount','data-t':'Start'},`Start ${Open.left()}`):'Start'):null,h('button',{class:'cta quiet',onclick:press(()=>{Net.leave();paint()})},picto('exit'),Net.host?'Leave':'Leave the room'))];
  }
  let sure=-1;
  /* the friends page has more to it when you have an account */
  const PAGES={},tabs=()=>Account.name&&Object.keys(PAGES).length?h('div',{class:'tabs2 three',role:'tablist'},[['play','Friends'],...Object.keys(PAGES).map(k=>[k,PAGES[k].title])].map(([k,t])=>h('button',{role:'tab','aria-selected':String(k==tab),class:k==tab?'on':'',onclick:press(()=>{tab=k;paint();PAGES[k]?.open?.()})},t,PAGES[k]?.fresh?.()?h('i',{class:'new'}):null))):null;
  /* the host started something */
  function play(g){
    stopPreview();
    if(g.kind=='race'){if(!g.grid.includes(Net.me)){backToRoom();return}Island.leave();start({mode:'friends',world:g.world,dist:g.dist,seed:g.seed})}
    else if(ISLE.includes(g.kind)){if(g.kind!='cops')Chase.end();if(!['derby','ball'].includes(g.kind))Party.end();if(g.kind!='dash')Dash.end();if(g.kind!='flag')Flag.end();if(U.view=='race')quitRace();if(!Island.on)Island.enter();else if(Island.ready){if(g.kind=='cops')Chase.begin();else if(g.kind=='dash')Dash.begin();else if(g.kind=='flag')Flag.begin();else if(g.kind!='world')Party.begin()}}
    else if(U.view=='race'||U.view=='open')backToRoom();
  }
  const quitRace=()=>{if(G)bank();show('idle');$('feed').textContent='';Sound.drive(null)};
  function backToRoom(){Island.leave();if(U.view=='race')quitRace();go(Net.on?'room':'home')}
  function lost(t){const busy=U.view=='race'&&RUN.mode=='friends'||U.view=='open';if(busy){Island.leave();if(U.view=='race')quitRace();go('room')}Net.tell(t);if(U.view!='room'&&typeof cheer=='function')cheer(t)}
  function note(t){if(U.view=='race'&&RUN.mode=='friends'&&mode=='play')feed(t,0,0,0,'friends');else if(U.view=='open')Island.note(t);else if(U.view!='race')cheer(t)}
  /* what this phone tells the others about itself, many times a second */
  const where=()=>U.view=='open'?Island.where():U.view=='race'&&RUN.mode=='friends'&&G&&mode!='idle'?[G.z-G.z0,G.x,mode=='play'||mode=='over'?G.count>0?0:G.v:0,G.burn?1:0]:null;
  const honk=id=>{if(U.view=='open')Island.honked(id)};
  /* the host ends a race once everybody is in, or 45 seconds after the winner. Nobody drives the island alone */
  function judge(){
    const g=Net.game,l=Net.list;Bet.judge();Open.judge();
    if(g.kind=='race'&&!g.over){const r=l.filter(p=>g.grid.includes(p.id));if(r.some(p=>p.fin))firstAt||=performance.now();if(r.length&&r.every(p=>p.fin)||firstAt&&performance.now()-firstAt>45000)Net.over()}
    if(ISLE.includes(g.kind)){if(l.length>1)alone=0;else if(!alone)alone=performance.now();else if(performance.now()-alone>25000){alone=0;Net.set({kind:'lobby'});Net.tell('Everybody left the island.')}}
  }
  /* finishing order: those who are home by time, the rest by how far they got */
  function order(){
    const g=Net.game,d=p=>p.id==Net.me?(G?G.z-G.z0:0):p.last&&p.last.d?.[0]||0;
    return Net.list.filter(p=>g.grid?.includes(p.id)).sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:d(b)-d(a));
  }
  function update(){if(U.view=='race'&&RUN.mode=='friends'){if(mode=='done')friendsResult();else if(mode=='play'&&Net.game.over)finish('late')}if(U.view=='open'){Island.people();Chase.news();Party.news();Dash.news();Flag.news()}}
  /* who has won what was just played: nothing while it is still going on, an empty list if nobody did */
  function winners(){
    const g=Net.game,l=Net.list,side=s=>l.filter(p=>s<0||g.team[p.id]==s).map(p=>p.id);
    if(g.kind=='race'){if(!g.over)return null;const o=order();return g.team?side(Plan.score(o.map(p=>p.id),g.team,i=>Net.who(i)?.fin).won):o.filter(p=>p.fin).slice(0,1).map(p=>p.id)}
    if(g.phase!='over'||g.kind=='cops'&&!g.last)return null;return g.kind=='cops'?Chase.winners():g.kind=='dash'?Dash.winners():g.won||[];
  }
  const again=()=>begin(Net.plan.game);
  /* below the results, for everybody who is not the host */
  const waiting=()=>h('p',{class:'sign w say'},Net.plan.at?h('span',{class:'opencount'},`Starts in ${Open.left()}`):`Waiting for ${Net.who(0)?.name||'the host'}.`);
  function event(id,m){if(m.k=='say')Talk.show(id,m.i);else if(m.k=='gad'||m.k=='pop')Chase.heard(id,m);else Party.heard(id,m)}
  /* a link with a code in it opens the room page with the code filled in */
  const at=new URL(location.href);let q=at.searchParams.get('room');at.searchParams.delete('room');
  /* a friend's code is still there after logging in */
  try{q=q||sessionStorage.getItem('skiesRoom');sessionStorage.removeItem('skiesRoom')}catch{}if(q){typed=q.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);U.view='room';history.replaceState(null,'',at)}
  /* the island without a room */
  const solo=()=>{if(Net.on)return go('room');stopPreview();Island.enter(true)};
  return {page,PAGES,winners,waiting,again,solo,event,play,lost,note,where,honk,judge,order,update,back:backToRoom,get typed(){return typed},get tab(){return tab}};
})();
