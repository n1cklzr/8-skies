/* WHAT THE ROOM HAS PLANNED: which game comes next, who is on which team, the bet, and whether strangers may come in.
   The host's phone decides (Net.plan) and tells the others; they ask for changes with a claim. */
'use strict';
const SIDES=[['Blue','#3d8bff',[42,116,235]],['Orange','#ff8a1f',[246,122,22]]];
const Plan=(()=>{
  const KINDS=['cops','zombie','derby','ball','flag','dash','race','world'],ALWAYS=['ball','flag'],MAY=['cops','dash','race'],SUMS=[0,500,2000,10000],POINTS=[10,8,6,5,4,3,2,1];
  const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,ids=v=>[...new Set((Array.isArray(v)?v:[]).slice(0,8).filter(i=>Number.isInteger(i)&&i>=0&&i<8))];
  const fresh=()=>({game:'cops',teams:false,team:[0,1,0,1,0,1,0,1],bet:0,ins:[],open:false,at:0});
  /* the plan as it arrives from the host: only what makes sense is kept */
  const clean=p=>{p=p&&typeof p=='object'?p:{};return {game:KINDS.includes(p.game)?p.game:'cops',teams:!!p.teams,team:side(p.team)||fresh().team,bet:SUMS.includes(p.bet)?p.bet:0,ins:ids(p.ins),open:!!p.open,at:Number.isFinite(p.left)&&p.left>0?performance.now()+Math.min(p.left,60000):0}};
  const side=v=>Array.isArray(v)?Array.from({length:8},(_,i)=>int(v[i],0,1)):null;
  const inTeams=k=>ALWAYS.includes(k)||MAY.includes(k)&&Net.plan.teams;
  /* the two teams for the next game. When one of them is empty, somebody has to change */
  function sides(){const t=Net.plan.team.slice(),l=Net.list.map(p=>p.id);for(const s of[0,1])if(l.length>1&&!l.some(i=>t[i]==s))t[l[l.length-1]]=s;return t}
  /* host: somebody new goes where fewer people are */
  function join(id){const t=Net.plan.team,l=Net.list.filter(p=>p.id!=id),n=s=>l.filter(p=>t[p.id]==s).length;t[id]=n(1)<n(0)?1:0;out(id)}
  const out=id=>{Net.plan.ins=Net.plan.ins.filter(i=>i!=id)};
  /* host: a wish from one of the phones */
  function claim(id,m){const p=Net.plan;if(!Net.who(id))return;if(m.k=='team'){const who=id==0&&Number.isInteger(m.id)&&Net.who(m.id)?m.id:id;p.team[who]=p.team[who]?0:1}else if(m.k=='bet'){out(id);if(m.on&&p.bet&&m.sum===p.bet)p.ins.push(id)}else return;Net.share()}
  /* points for the places, best first. With uneven teams only as many count as the smaller team has */
  function tally2(order,team,done=()=>true){
    const n=Math.min(...[0,1].map(s=>order.filter(i=>team[i]==s).length))||1,sum=[0,0],got=[0,0];order.forEach((id,i)=>{const s=team[id];if(done(id)&&got[s]<n){got[s]++;sum[s]+=POINTS[i]||0}});
    return {sum,won:sum[0]==sum[1]?-1:sum[0]>sum[1]?0:1};
  }
  const col=id=>{const t=Net.game.team;return t&&inGame()?SIDES[t[id]][1]:PCOL[id]},inGame=()=>['race','dash','cops'].includes(Net.game.kind);
  return {KINDS,SUMS,ALWAYS,MAY,fresh,clean,side,ids,inTeams,sides,join,out,claim,score:tally2,col};
})();

/* ================= THE POT: everybody who is in pays the same, and the winner takes it all ================= */
const Bet=(()=>{
  let mine=null,told='';                                   /* mine: the pot my coins are in: {c room, id, sum} */
  const clean=p=>p&&typeof p=='object'&&Plan.SUMS.includes(p.sum)&&p.sum&&Number.isInteger(p.id)?{id:p.id,sum:p.sum,in:Plan.ids(p.in),won:Array.isArray(p.won)?Plan.ids(p.won):null}:null;
  /* host: a new game begins. Everybody has to say yes again for the one after it */
  function make(){const p=Net.plan,l=p.ins.filter(i=>Net.who(i));p.ins=[];return p.bet&&l.length>1&&!p.open?{id:Math.floor(Math.random()*1e9),sum:p.bet,in:l,won:null}:null}
  const forget=()=>{mine=null;Save.pot=null;keep(1)};
  /* every phone looks after its own coins */
  function news(){
    const p=Net.game.pot,s=Save.pot;if(!mine&&s&&s.c==Net.code&&s.id==p?.id)mine=s;
    /* the game ended without a winner: your coins come back */
    if(mine&&mine.id!=p?.id){const n=mine.sum;Save.coins+=n;forget();say(`No winner. Your ${num(n)} coins are back`)}
    if(!p)return;
    if(!mine&&!p.won&&p.in.includes(Net.me)&&told!='in'+p.id){told='in'+p.id;Save.coins=Math.max(0,Save.coins-p.sum);mine=Save.pot={c:Net.code,id:p.id,sum:p.sum};keep(1);say(`${num(p.sum*p.in.length)} coins in the pot!`);purse()}
    if(p.won&&told!='won'+p.id&&p.in.includes(Net.me)){told='won'+p.id;if(mine&&p.won.includes(Net.me)){Save.coins+=share(p);Sound.cash()}forget();purse()}
  }
  const share=p=>Math.floor(p.sum*p.in.length/Math.max(1,p.won.length)),purse=()=>{const e=$('icoins');if(e)e.textContent=num(Save.coins)},say=t=>Room.note(t);
  /* host, once a second: who takes it? Nobody who paid has won: everybody gets their own coins back */
  function judge(){const p=Net.game.pot;if(!p||p.won)return;const w=Room.winners();if(!w)return;const l=w.filter(i=>p.in.includes(i));p.won=l.length?l:p.in.slice();Net.share()}
  /* the room closed because the host left. Whoever leaves alone has lost the coins */
  function closed(back){if(!mine&&!Save.pot)return;if(back&&mine)Save.coins+=mine.sum;told='';forget()}
  const names=l=>l.map(i=>i==Net.me?'you':Net.who(i)?.name||'somebody').join(' and ');
  const button=()=>{const p=Net.plan,inn=p.ins.includes(Net.me),poor=Save.coins<p.bet;return h('button',{class:'cta '+(inn?'world':'quiet'),disabled:!inn&&poor,'aria-pressed':String(inn),onclick:press(()=>Net.claim({k:'bet',on:!inn,sum:p.bet}))},inn?picto('check'):coin(),inn?`You are in: ${num(p.bet)}`:poor?`You need ${num(p.bet)} coins`:`Bet ${num(p.bet)} coins`)};
  /* for the results: who got the pot, and whether you want to go again */
  function line(){
    const p=Net.game.pot,q=Net.plan;if(!p&&!q.bet)return null;const all=p&&p.won&&p.won.length==p.in.length;
    return h('div',{class:'potline'},p?h('p',{},coin(),h('b',{},p.won?all?'Nobody takes the pot. Everybody gets their coins back.':`${num(p.sum*p.in.length)} coins for ${names(p.won)}`:`${num(p.sum*p.in.length)} coins in the pot`)):null,q.bet&&!q.open?button():null,q.bet&&q.ins.length?h('small',{},`In for the next game: ${names(q.ins)}`):null);
  }
  return {clean,make,news,judge,closed,button,line,names,get in(){return mine}};
})();

/* ================= PLAYING WITH ANYBODY: rooms that are open to everybody who is online ================= */
const Open=(()=>{
  let busy=false,last=0,on=0;const wait=ms=>new Promise(r=>setTimeout(r,ms)),FIRST=['cops','derby','ball','flag','dash'];
  /* joins the fullest open room; if there is none, opens one */
  async function find(){
    if(busy||Net.on||Net.busy)return;busy=true;Net.tell('Looking for somebody to play with…');
    try{
      const r=await Account.call('rooms',{});on=Math.max(0,(r.online|0)-1);const l=(r.rooms||[]).filter(q=>/^[A-Z]{4}$/.test(q.code)).slice(0,3);
      for(const q of l){Net.join(q.code);const t=performance.now();while(Net.busy&&performance.now()-t<24000)await wait(150);if(Net.on)break}
      if(!Net.on){Net.make();const t=performance.now();while(!Net.on&&Net.busy&&performance.now()-t<17000)await wait(150);if(Net.on){Object.assign(Net.plan,{open:true,game:FIRST[Math.floor(Math.random()*FIRST.length)]});last=0;Net.tell(on?`Nobody is waiting, but ${on} ${on==1?'player is':'players are'} online. Whoever looks for a game now comes to you.`:'Nobody is waiting right now. Whoever looks for a game now comes to you.');Net.share()}}
    }catch(e){Net.tell(e?.code=='wait'?'Too many tries. Wait a minute.':'No internet right now. Try again.')}
    busy=false;if(U.view=='room')paint();
  }
  /* host, once a second: keeps the room on the list, and starts by itself so that nobody has to wait for one person */
  function judge(){
    const p=Net.plan,l=Net.list,t=performance.now(),g=Net.game;
    if(p.open||last>0){if(t-last>12000||last==0||!p.open&&last>0){last=p.open?t:-1;if(Social.ready)Account.call('room_open',{p_code:Net.code,p_game:p.game,p_n:p.open?l.length:0}).catch(()=>{})}}
    const idle=g.kind=='lobby'||Room.winners()&&!(g.pot&&!g.pot.won);if(!p.open||l.length<2||l.some(q=>q.can<4)||!idle){if(p.at){p.at=0;Net.share()}return}
    if(!p.at){p.at=t+(g.kind=='lobby'?15000:12000);Net.share()}else if(t>p.at){p.at=0;Room.again()}
  }
  const left=()=>Net.plan.at?Math.max(0,Math.ceil((Net.plan.at-performance.now())/1000)):-1;
  setInterval(()=>{if(!Net.on||!Net.plan.open)return;const s=left();for(const e of document.querySelectorAll('.opencount'))e.textContent=s<0?e.dataset.t||'':`${e.dataset.t||'Starts in'} ${s}`},250);
  const gone=()=>{if(last>0&&Social.ready)Account.call('room_open',{p_code:Net.code,p_game:'cops',p_n:0}).catch(()=>{});last=0};
  return {find,judge,left,gone,get busy(){return busy}};
})();
