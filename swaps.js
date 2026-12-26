/* TRADE: a car goes to a friend, for another car, for coins, or as a present. The server keeps the car until there is an answer, so
   that it is never in two garages and never lost: supabase/crews.sql. Every step changes the save there and on this phone alike. */
'use strict';
const Swap=(()=>{
  let mine=null,forme=[],last=0,wait=false,bad=false,say='',busy=0,sure=0,step=null;   /* step: the offer you are putting together */
  const words=e=>({nobody:'You two are not friends any more.',gone:'That offer is not there any more.',have:'You already have that car.',poor:'You do not have enough coins.',without:'You do not have that car any more.',many:'Three offers at a time. Wait for an answer, or take one back.',stale:'Something changed in the meantime. Try again.',offline:'No internet right now. Try again.'}[e?.code]||'That did not work. Try again.');
  const here=()=>U.view=='room'&&!Net.on&&Room.tab=='swap',redraw=()=>{if(here())paint()};
  const may=c=>!!c&&c.id!='pip'&&(!c.prize||c.prize=='week');
  /* what a car is worth with its parts. Limited cars cannot be bought, so this only says what is a fair swap for one */
  const worth=(id,cfg)=>{const c=CAR[id];if(!c)return 0;let v=c.prize?100000:c.price;const at={...c,prize:0,price:c.prize?100000:c.price};for(const u of UPGRADES)for(let l=0;l<Math.min(4,cfg?.up?.[u.id]|0);l++)v+=upPrice(at,l)*.5;return Math.round(v/100)*100};
  /* somebody else's car, rebuilt from known parts before it goes into your garage */
  function proper(id,k){
    const o=k&&typeof k=='object'?k:{},up={},has={};for(const u of UPGRADES){const n=o.up?.[u.id];if(Number.isInteger(n)&&n>0)up[u.id]=Math.min(4,n)}
    if(o.has&&typeof o.has=='object')for(const key of Object.keys(o.has).slice(0,120))if(/^[A-Za-z]{2,8}:[#\w.-]{1,16}$/.test(key))has[key]=1;return {...Net.cleanCar(id,o).cfg,up,has};
  }
  const deal=d=>({id:Math.floor(+d.id)||0,n:String(d.n??'').slice(0,14),car:CAR[d.car]?d.car:'',cfg:CAR[d.car]?proper(d.car,d.cfg):null,want:CAR[d.want]?d.want:'',back:CAR[d.want]&&d.back?proper(d.want,d.back):null,coins:Math.max(0,Math.floor(+d.coins)||0),state:d.state|0});
  async function load(){
    if(wait||!Social.ready)return;wait=true;
    try{const r=await Account.call('deals',{});mine=r.mine.map(deal);forme=r.forme.map(deal).filter(d=>d.car);bad=false;Social.deals=forme.length+mine.filter(d=>d.state).length}catch{bad=true}
    last=performance.now();wait=false;redraw();
  }
  setInterval(()=>{if(here()&&!document.hidden&&!busy&&!sure&&performance.now()-last>12000)load()},2000);
  /* the server moved cars and coins; do the same here */
  function apply(r){
    if(r.gave){delete Save.own[r.gave];if(Save.cur==r.gave)Save.cur='pip'}
    if(r.car&&CAR[r.car]){if(r.had)addCoins(Math.round(worth(r.car,r.cfg)/2));else Save.own[r.car]=proper(r.car,r.cfg)}
    if(r.coins)addCoins(Math.round(r.coins));if(!Save.own[Save.cur])Save.cur='pip';keep(1);
  }
  async function answer(d,what){
    if(busy)return;busy=d.id;sure=0;say='';paint();
    try{
      if(what=='no'){await Account.call('deal',{p_rev:0,p_id:d.id,p_do:'no'})}
      else{const present=what=='yes'&&gift(d);const r=await Account.move('deal',{p_id:d.id,p_do:what},apply);if(present){Save.gf=today();keep(1)}Sound.cash();cheer(r.had?`You have one already: ${num(worth(r.car,r.cfg)/2)} coins instead`:r.car?`${CAR[r.car].brand} ${CAR[r.car].name} is in your garage`:`${num(r.coins)} coins for you`)}
    }catch(e){say=words(e)}
    busy=0;last=0;if(here())paint();load();
  }
  async function send(){
    if(busy||!step)return;const {n,car,want,coins}=step;busy=-1;say='';paint();
    try{await Account.move('offer',{p_name:n,p_car:car,p_want:want||'',p_coins:coins||0},()=>{delete Save.own[car];if(Save.cur==car)Save.cur='pip';keep(1)});step=null;say=`Sent to ${n}. You get an answer here.`;Sound.good()}catch(e){say=words(e)}
    busy=0;last=0;if(here())paint();load();
  }
  /* more than twice what is given for it: that is a present, and there is one a day */
  const gift=d=>worth(d.car,d.cfg)>2*(d.want?worth(d.want,Save.own[d.want]):d.coins);
  const fits=(id,lvl,own)=>{const c=CAR[id];return own[id]?'have':!c.prize&&lvl<c.lvl?'level':''};
  const shot=(id,cfg,big)=>{const i=picture(CAR[id],cfg||newCfg(CAR[id]));i.className='swapcar'+(big?' big':'');return i};
  const label=(id,cfg)=>h('div',{class:'swapname'},h('b',{},`${CAR[id].brand} ${CAR[id].name}`),h('small',{},CAR[id].prize?'Limited edition':`Rating ${rating(statsOf(CAR[id],cfg))}`));
  const half=(title,id,cfg,coins)=>h('div',{class:'swaphalf'},h('small',{},title),id?[shot(id,cfg),label(id,cfg)]:coins?h('div',{class:'swapcoins'},coin(),h('b',{},num(coins))):h('div',{class:'swapcoins'},picto('daily'),h('b',{},'Nothing')));
  function offerCard(d){
    const w=fits(d.car,level(),Save.own),no=w=='have'?'You already have this car.':w=='level'?`You can have it from level ${CAR[d.car].lvl}.`:d.want&&!Save.own[d.want]?`You do not have the ${CAR[d.want].name} any more.`:Save.coins<d.coins?`${num(d.coins-Save.coins)} coins are missing.`:gift(d)&&Save.gf==today()?'You get one present a day. Come back tomorrow for this one.':'';
    const free=!d.want&&!d.coins;
    return h('li',{class:'swapcard'},h('h4',{},free?`A present from ${d.n}!`:`${d.n} has an offer`),h('div',{class:'swappair'},half('You get',d.car,d.cfg),half('You give',d.want,Save.own[d.want],d.coins)),no?h('p',{class:'dim note'},no):!free&&gift(d)?h('p',{class:'dim note'},'Worth far more than what you give. It counts as your present for today.'):null,
      h('div',{class:'pair'},h('button',{class:sure==d.id?'cta red':'cta',disabled:!!no||!!busy,onclick:press(()=>{if(free||sure==d.id)return answer(d,'yes');sure=d.id;paint();setTimeout(()=>{if(sure==d.id){sure=0;redraw()}},4500)})},busy==d.id?'…':free?'Take it':sure==d.id?'Really?':'Yes, swap'),h('button',{class:'cta quiet',disabled:!!busy,onclick:press(()=>answer(d,'no'))},'No thanks')));
  }
  function myCard(d){
    const yes=d.state==1,no=d.state==2,who=d.n||'Your friend';
    return h('li',{class:'swapcard'+(yes?' yes':'')},h('h4',{},yes?`${who} said yes!`:no?`${who} said no`:`Waiting for ${who}`),h('div',{class:'swappair'},d.car?half(yes?'You gave':'You give',d.car,d.cfg):h('div'),half('You get',d.want,d.back||null,d.coins)),
      h('button',{class:'cta'+(yes?'':' quiet'),disabled:!!busy,onclick:press(()=>answer(d,yes?'take':'back'))},busy==d.id?'…':yes?d.want?'Get your new car':d.coins?['Collect ',coin(),num(d.coins)]:'Good!':no?'Put it back in your garage':'Take it back'));
  }
  /* ---- a new offer: who, which car, what for ---- */
  async function choose(f){step={n:f.n,l:f.l,own:null,car:'',kind:'car',want:'',coins:0};say='';paint();try{const r=await Account.call('garage',{p_name:f.n});if(step?.n!=f.n)return;step.own=r.own&&typeof r.own=='object'?r.own:{};step.l=levelOf(+r.x||0).l}catch(e){if(step?.n==f.n){step=null;say=words(e)}}redraw()}
  function maker(){
    if(!step)return h('section',{},h('h3',{},'Offer a car'),Social.list.length?h('ul',{class:'people'},Social.list.map(f=>h('li',{class:f.on?'':'off',style:`--p:${f.on?'#45d06a':'#6c7680'}`},h('i'),h('b',{},f.n),h('span',{},`Level ${f.l}`),h('button',{class:'cta',disabled:!!busy||mine?.length>=3,onclick:press(()=>choose(f))},'Offer')))):h('p',{class:'dim note'},'You can only trade with friends. Add them under Friends.'),mine?.length>=3?h('p',{class:'dim note'},words({code:'many'})):null);
    const s=step,back=h('button',{class:'cta quiet',onclick:press(()=>{step=null;paint()})},'Never mind');
    if(!s.own)return h('section',{},h('h3',{},`An offer for ${s.n}`),h('p',{class:'dim'},`Looking into ${s.n}'s garage…`),back);
    const cars=CARS.filter(c=>may(c)&&Save.own[c.id]),pick=(k,v)=>()=>{s[k]=v;if(k=='car'){s.want='';s.coins=0;if(CAR[v].prize)s.kind='car'}paint()};
    const why=c=>({have:`${s.n} has it`,level:`${s.n} needs level ${c.lvl}`}[fits(c.id,s.l,s.own)]||'');
    const mineRow=cars.length?h('div',{class:'bays inline',role:'listbox','aria-label':'Your cars'},cars.map(c=>{const no=why(c),b=bay(c,Save.own[c.id],c.id==s.car,c.name,no||`Worth ${num(worth(c.id,Save.own[c.id]))}`,pick('car',c.id));b.disabled=!!no;return b})):h('p',{class:'dim note'},'You have no car to trade yet. Your Pip and the cars you win from bosses always stay with you.');
    const c=CAR[s.car],W=c?worth(s.car,Save.own[s.car]):0;let what=null;
    if(c){
      const kinds=[['car','A car'],...(c.prize?[]:[['coins','Coins'],['gift','A present']])],prices=[.5,.75,1].map(k=>Math.round(W*k/100)*100);
      if(s.kind=='coins'&&!prices.includes(s.coins))s.coins=prices[1];if(s.kind!='coins')s.coins=0;if(s.kind!='car')s.want='';
      const theirs=CARS.filter(k=>may(k)&&s.own[k.id]&&!Save.own[k.id]).map(k=>[k,!k.prize&&level()<k.lvl?`You need level ${k.lvl}`:worth(k.id,s.own[k.id])>2*W?'Worth far more':'']);
      what=h('section',{},h('h3',{},'What do you want for it?'),h('div',{class:'seg'},kinds.map(([v,t])=>h('button',{class:v==s.kind?'on':'','aria-pressed':String(v==s.kind),onclick:press(pick('kind',v))},t))),
        s.kind=='coins'?h('div',{class:'seg'},prices.map(p=>h('button',{class:p==s.coins?'on':'','aria-pressed':String(p==s.coins),onclick:press(pick('coins',p))},num(p)))):
        s.kind=='car'?theirs.length?h('div',{class:'bays inline',role:'listbox','aria-label':`Cars of ${s.n}`},theirs.map(([k,no])=>{const g=proper(k.id,s.own[k.id]),b=bay(k,g,k.id==s.want,k.name,no||`Worth ${num(worth(k.id,g))}`,pick('want',k.id));b.disabled=!!no;return b})):h('p',{class:'dim note'},`${s.n} has no car that you do not have.`):h('p',{class:'dim note'},`${s.n} gets it for nothing. That is very kind.`));
    }
    const ok=c&&(s.kind!='car'||s.want);
    return h('section',{class:'swapnew'},h('h3',{},`An offer for ${s.n}`),mineRow,what,ok?h('p',{class:'dim note'},`Your ${c.name} leaves your garage now, with all its parts. If ${s.n} says no, or you change your mind, you get it back.`):null,h('div',{class:'pair'},h('button',{class:'cta',disabled:!ok||!!busy,onclick:press(send)},busy==-1?'Sending…':'Send the offer'),back));
  }
  function page(){
    if(!Account.live)return h('p',{class:'dim'},'Trading needs the internet. Try again in a moment.');
    if(!mine||performance.now()-last>60000)load();
    if(!mine)return h('p',{class:'dim'},bad?'No internet right now. Try again in a moment.':'Looking for offers…');
    const note=say?h('p',{class:'note roomsay',role:'status'},say):null;if(step)return h('div',{class:'swappage one'},note,maker());
    return h('div',{class:'swappage'},!forme.length&&!mine.length?h('p',{class:'dim'},'Give a car to a friend: for one of theirs, for coins, or as a present. Both of you have to say yes.'):null,note,
      forme.length?h('section',{},h('h3',{},'For you'),h('ul',{class:'swaps'},forme.map(offerCard))):null,mine.length?h('section',{},h('h3',{},'Your offers'),h('ul',{class:'swaps'},mine.map(myCard))):null,maker());
  }
  const P=()=>page();P.title='Trade';P.open=()=>{say='';step=null;last=0;load()};P.fresh=()=>Social.deals>0;Room.PAGES.swap=P;
  return {worth,proper,get mine(){return mine},get forme(){return forme},test:{choose,send,answer,get step(){return step}}};
})();
