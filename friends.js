/* SOCIAL: your list of friends, who of them is online, invites with one tap, and the leaderboard. All of it goes through the player_
   functions in supabase/friends.sql. The phone asks for news every few seconds while the menus are open and rarely during a race. */
'use strict';
const Social=(()=>{
  let list=[],asks=[],sent=[],invites=[],known=false,shown='',crew=null,crewNews=0,deals=0,busy=false,last=0,want='',say='',card=null,pending='';
  let sentCrew='null';const gone=new Set(),asked=new Map();                    /* invites you turned down, and friends you invited a moment ago */
  const ready=()=>Account.active&&!!Account.name,online=()=>list.filter(f=>f.on).length;
  const words=e=>({nobody:'There is no player with that name.',self:'That is you!',many:'That list is full.',wait:'Too many tries. Wait a while.',offline:'No internet right now. Try again.'}[e?.code]||'That did not work. Try again.');
  const typing=()=>!!document.activeElement?.closest?.('#sheet')?.querySelector('input:focus');
  const redraw=()=>{if((U.view=='room'||U.view=='home')&&!typing())paint()};
  /* ---- news ---- */
  async function pulse(){
    if(!ready()||busy||document.hidden)return;busy=true;last=performance.now();
    try{
      const r=await Account.call('friends',{p_room:Net.on?Net.code:''}),txt=t=>String(t??'').slice(0,14);
      list=(r.friends||[]).slice(0,60).map(f=>({n:txt(f.n),on:!!f.on,room:/^[A-Z]{4}$/.test(f.room)?f.room:'',c:CAR[f.c]?f.c:'pip',l:levelOf(+f.x||0).l,cams:f.k&&typeof f.k=='object'?f.k:null})).sort((a,b)=>b.on-a.on||a.n.localeCompare(b.n));
      asks=(r.asks||[]).slice(0,60).map(txt);sent=(r.sent||[]).slice(0,60).map(txt);
      if(say.startsWith('Asked')&&!sent.length)say='';
      invites=(r.invites||[]).filter(i=>/^[A-Z]{4}$/.test(i.code)&&!gone.has(i.n+i.code)&&!(Net.on&&Net.code==i.code)).map(i=>({n:txt(i.n),code:i.code}));
      crew=Crew.tag(r.crew);crewNews=r.crewnews|0;deals=r.deals|0;const c=JSON.stringify(crew);if(c!=sentCrew){sentCrew=c;Net.refresh()}
      known=true;const now=JSON.stringify([list,asks,sent,crew,crewNews,deals]);if(now!=shown){shown=now;redraw()}offer();
    }catch{}busy=false;
  }
  setInterval(()=>{const race=U.view=='race'||U.view=='open';if(performance.now()-last>(race?40000:U.view=='room'?7000:14000))pulse()},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(pulse,600)});
  /* ---- an invite: a sign over the menus, or a short note while you drive ---- */
  function offer(){
    const i=invites[0];if(!i||Net.on||Net.busy){card?.remove();card=null;return}
    if(U.view=='race'){if(asked.get('note')!=i.n+i.code){asked.set('note',i.n+i.code);if(U.view=='race'&&mode=='play')feed(`${i.n} invites you to play`,0,1,0,'friends')}return}
    if(card?.dataset.id==i.n+i.code)return;card?.remove();
    const no=()=>{gone.add(i.n+i.code);invites.shift();card?.remove();card=null;offer()};
    card=h('div',{id:'invite',class:'sign g tapok',role:'alertdialog','aria-label':'Invite','data-id':i.n+i.code},picto('friends'),h('b',{},`${i.n} invites you to play`),h('div',{class:'pair'},h('button',{class:'cta',onclick:press(()=>{no();enter(i.code)})},'Join'),h('button',{class:'cta quiet',onclick:press(no)},'Not now')));
    document.body.append(card);Sound.good();if(Save.set.buzz&&navigator.vibrate)try{navigator.vibrate([60,60,60])}catch{}
  }
  const enter=async code=>{Island.leave();if(U.view!='room')go('room');if(Net.on){Net.leave();await new Promise(r=>setTimeout(r,500))}Net.join(code)};
  /* makes a room first when you are not in one */
  async function invite(n){
    if(pending)return;pending=n;say='';paint();
    try{
      if(!Net.on){if(!Net.busy)Net.make();const t=performance.now();while(!Net.on&&performance.now()-t<16000)await new Promise(r=>setTimeout(r,150));if(!Net.on)throw 0}
      await Account.call('invite',{p_name:n,p_code:Net.code});asked.set(n,performance.now());setTimeout(redraw,20500);
    }catch(e){say=e?.code=='nobody'?'You two are not friends any more.':Net.on?words(e):'';}
    pending='';if(U.view=='room')paint();
  }
  async function tell(n,what){
    try{await Account.call('friend',{p_name:n,p_do:what});say=what=='ask'?`Asked ${n}. You are friends as soon as they say yes.`:what=='yes'?`${n} is your friend now.`:'';if(what=='ask')want='';if(what=='no'){list=list.filter(f=>f.n!=n);sent=sent.filter(x=>x!=n)}asks=asks.filter(x=>x!=n)}
    catch(e){say=words(e)}
    last=0;busy=false;await pulse();if(U.view=='room')paint();
  }
  const mate=n=>list.some(f=>f.n.toLowerCase()==n.toLowerCase())||sent.some(s=>s.toLowerCase()==n.toLowerCase())||n.toLowerCase()==Account.name.toLowerCase();
  let sure='';
  /* ---- the list on the Friends page. In a room it only offers who is not in it yet ---- */
  function page(){
    if(!ready())return [];
    const inside=Net.on?Net.list.map(p=>p.name):[],show=Net.on?list.filter(f=>f.on&&!inside.includes(f.n)):list;
    const act=f=>{
      if(sure==f.n)return h('button',{class:'cta red',onclick:press(()=>{sure='';tell(f.n,'no')})},'Remove?');
      if(!f.on)return h('button',{class:'more','aria-label':`Remove ${f.n}`,onclick:press(()=>{sure=f.n;paint();setTimeout(()=>{if(sure==f.n){sure='';redraw()}},4000)})},picto('cross'));
      if(f.room&&!Net.on)return h('button',{class:'cta',disabled:Net.busy,onclick:press(()=>enter(f.room))},'Join');
      const done=performance.now()-(asked.get(f.n)||-1e9)<20000;return h('button',{class:'cta'+(done?' quiet':''),disabled:!!pending||done||Net.busy&&pending!=f.n,onclick:press(()=>invite(f.n))},pending==f.n?'…':done?'Invited':'Invite');
    };
    const input=h('input',{maxlength:14,autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:'Player name','aria-label':'Player name of your friend',oninput:e=>{want=e.target.value}});input.value=want;
    return [h('section',{class:'mates'},h('h3',{},Net.on?'Invite a friend':list.length?`Your friends: ${online()} online`:'Your friends'),
      asks.length?h('ul',{class:'people'},asks.map(n=>h('li',{class:'ask'},picto('friends'),h('b',{},n),h('span',{},'wants to be friends'),h('div',{},h('button',{class:'cta',onclick:press(()=>tell(n,'yes'))},'Yes'),h('button',{class:'cta quiet',onclick:press(()=>tell(n,'no'))},'No'))))):null,
      Net.on&&!show.length&&online()?h('p',{class:'dim note'},'All your online friends are here.'):show.length?h('ul',{class:'people'},show.map(f=>h('li',{class:f.on?'':'off',style:`--p:${f.on?'#45d06a':'#6c7680'}`},h('i'),h('b',{},f.n),h('span',{},f.on?f.room?'In a room':`Online, level ${f.l}`:`Offline, level ${f.l}`),act(f)))):h('p',{class:'dim note'},!known?'Looking for your friends…':Net.on?'No friends online right now. Send them the code instead.':'Add a friend with the name they play under. You see when they are online and can play with one tap.'),
      sent.length&&!Net.on?h('p',{class:'dim note'},`Waiting for a yes from ${sent.join(', ')}.`):null,
      Net.on&&say?h('p',{class:'note roomsay',role:'status'},say):null),
      Net.on?null:h('section',{class:'addmate'},h('h3',{},'Add a friend'),h('form',{class:'pairin',onsubmit:e=>{e.preventDefault();Sound.tap();const n=input.value.trim();input.blur();if(!/^[A-Za-z0-9_]{3,14}$/.test(n)){say='A name has 3 to 14 letters or numbers.';return paint()}tell(n,'ask')}},h('div',{class:'plate-no'},h('i',{},'8'),input),h('button',{class:'cta'},'Add')),
      say?h('p',{class:'note roomsay',role:'status'},say):null)].filter(Boolean);
  }

  /* ================= LEADERBOARD ================= */
  const KINDS=[['best','Endless',num],['twoway','Two-way',num],['trial','Time trial',v=>(v/1000).toFixed(2)+' km'],['today','Today',num],['week','This week',v=>num(Math.floor(v))],['drift','Drift',num],['jump','Jump',v=>(v/10).toFixed(1)+' m'],['level','Level',(v,r)=>`Level ${levelOf(r.x).l}${Star.text(r.s)}`],['crews','Crews',num]];
  const boards=new Map();let kind='best',mine=false;
  async function load(){
    const k=kind+mine,b=boards.get(k);if(b&&(b.wait||performance.now()-b.at<15000))return;
    boards.set(k,{at:performance.now(),wait:true,rows:b?.rows});
    try{if(!ready())throw 0;await Account.push();if(k.startsWith('crews')){boards.set(k,{at:performance.now(),rows:(await Account.call('crews',{p_find:''})).rows});if(U.view=='board'&&kind+mine==k)paint();return}const r=await Account.call('board',{p_kind:kind,p_day:kind=='week'?Goals.now().id:today(),p_mine:mine});boards.set(k,{at:performance.now(),rows:r.rows.map(x=>({n:String(x.n).slice(0,14),v:+x.v||0,c:CAR[x.c]?.name||'',x:+x.x||0,s:Math.max(0,Math.min(10,x.s|0)),p:x.p|0,me:!!x.me}))})}
    catch{boards.set(k,{at:performance.now()-9000,rows:b?.rows,bad:true})}
    if(U.view=='board'&&kind+mine==k)paint();
  }
  function board(){
    load();const [,,fmt]=KINDS.find(q=>q[0]==kind),b=boards.get(kind+mine)||{},pick=f=>press(()=>{f();paint();el('sheet').querySelector('.body').scrollTop=0});
    const row=r=>h('li',{class:(r.me?'me':'')+(r.p<4?' top p'+r.p:'')},h('div',{class:'plate-no'},h('i',{},String(r.p)),h('strong',{},r.n)),h('em',{},fmt(r.v,r),h('small',{},kind=='level'?r.c:`${r.c}, level ${levelOf(r.x).l}${Star.text(r.s)}`)));
    const own={drift:Save.rec.drift||0,jump:Save.rec.jump||0,best:Save.best,twoway:Save.rec.twoway||0,trial:Save.rec.trial||0,today:Save.dl.day==today()?Save.dl.best:0,level:Save.xp,week:Save.wk.best}[kind];
    const tabs=h('div',{class:'tabs2',role:'tablist'},KINDS.map(([k,t])=>h('button',{role:'tab','aria-selected':String(k==kind),class:k==kind?'on':'',onclick:pick(()=>kind=k)},t)));centre(tabs);
    return [tabs,
      kind=='crews'?h('div',{class:'body'},h('p',{class:'dim',style:'margin-bottom:12px'},'The points that all people of a crew won this week by driving.'),b.rows?.length?h('ol',{class:'ranks'},Crew.board(b.rows)):h('p',{class:'dim'},b.rows?'There are no crews yet. Make the first one under Friends!':b.bad||!ready()?'The leaderboard needs the internet.':'Loading…')):
      h('div',{class:'body'},h('div',{class:'seg',style:'margin-bottom:16px'},[[false,'Everyone'],[true,'Friends']].map(([v,t])=>h('button',{class:v==mine?'on':'','aria-pressed':String(v==mine),onclick:pick(()=>mine=v)},t))),
        kind=='week'&&b.rows?.length?h('p',{class:'dim',style:'margin-bottom:12px'},`This week’s event: ${Goals.now().q.t(Goals.now().q.n).toLowerCase()}. Who does the most?`):null,
        b.rows?.length?h('ol',{class:'ranks'},b.rows.map(row)):h('p',{class:'dim'},b.rows?mine?'None of your friends has a score here yet.':kind=='today'?'Nobody has driven the daily challenge yet. Be the first!':kind=='week'?`${Goals.now().q.t(Goals.now().q.n)}: nobody has started yet.`:'No scores here yet. Be the first!':b.bad||!ready()?'The leaderboard needs the internet. Your own best is saved.':'Loading…'),
        !b.rows?.some(r=>r.me)?h('p',{class:'dim',style:'margin-top:16px'},own>0?`Your best: ${fmt(own,{x:Save.xp,s:Save.star})}.`:'Drive to put your name here.'):null)];
  }
  return {page,board,pulse,offer,get list(){return list},mate,ask:n=>tell(n,'ask'),get online(){return online()},get asks(){return asks.length},get crew(){return crew},set crew(v){crew=v;sentCrew=JSON.stringify(v)},get crewNews(){return crewNews},set crewNews(v){crewNews=v},get deals(){return deals},set deals(v){deals=v},get ready(){return ready()}};
})();
