/* MENUS: every screen outside the race. Your car is parked on the real road; the panels are signs, bays, plates and tarmac. */
'use strict';
const U={view:'home',tab:'tune',look:'pip',foe:'marina',board:'s',try:null,item:null,was:''};
const STAGED=['title','home','market','garage','rivals','daily'];
const TITLES={market:'Car market',garage:'Garage',modes:'Where to?',ghosts:'Ghost races',story:'Story',missions:'Missions',licence:'Licence',badges:'Badges',code:'Highway code',daily:'Daily stop',room:'Friends',rivals:'Rivals',board:'Leaderboard',settings:'Settings'};
const WIDE=matchMedia('(min-width:760px) and (orientation:landscape),(max-height:480px)');
const foe=()=>RIVALS.find(r=>r.id==U.foe);
const shownCar=()=>U.view=='market'?CAR[U.look]:U.view=='rivals'?U.law==2?Rigs.car():U.law?Chiefs.car():CAR[foe().car]:U.view=='daily'?CAR[challenge().car]:myCar();
const rivalCfg=r=>({...newCfg(CAR[r.car]),paint:r.paint,stripe:r.stripe});
const shownCfg=()=>{const c=shownCar();return U.view=='market'?(Save.own[c.id]||newCfg(c)):U.view=='rivals'?U.law?newCfg(c):rivalCfg(foe()):U.view=='daily'?newCfg(c):{...myCfg(),...(U.try||{})}};
const press=(f,quiet)=>e=>{if(!quiet)Sound.tap();f(e)};

function go(view){
  if(view=='code')U.prev=U.view;U.view=view;U.try=U.item=null;if(view=='market'&&!CAR[U.look])U.look=Save.cur;if(view=='board')openBoard();if(view=='room'){Net.refresh();Social.pulse()}setTimeout(Social.offer,300);if(view=='rivals'&&nextRival())U.foe=nextRival().id;
  paint();const s=el('sheet');s.classList.remove('in');void s.offsetWidth;s.classList.add('in');Studio.spin.idle=0;
}
function goBack(){Sound.tap();stopPreview();if(U.view=='code')go(U.prev||'home');else if(U.view=='ghosts')go('modes');else if(mode=='pause'){U.view='race';$('shell').hidden=true;$('panel').hidden=false;$('hud').hidden=false;setView(Save.set.cam);store();pausePage()}else go('home')}

/* ---------- where the car stands ---------- */
function carBox(){
  /* on the title and the main screen the car has the whole road to itself */
  const w=glassW(),h2=glassH(),hero=U.view=='home'||U.view=='title',low=U.view=='title'?1.5:0,fit=U.view=='rivals'&&U.law==2?.87:1;      /* a truck is bigger than the stage */
  if(WIDE.matches){const c=w*.56,s=Math.min(c/5.6,h2*(hero?.27:.25))*fit,cx=hero?Math.max(s*2.7,w*.29):c/2;return {cx,gy:h2*(h2<=480?hero?.77:.8:hero?.665:.74),s,w:hero?cx*2:c,low}}
  const s=Math.min(w/5.25,h2*.155)*fit;return {cx:w/2,gy:hero?Math.max(h2*.3,Math.min(h2*.47,h2-308-Math.round(s*1.5)-(parseFloat(getComputedStyle(el('glass')).paddingBottom)||0))):Math.max(64+s*2.05,h2*.4),s,w,low};
}
function stageSet(){
  const c=shownCar(),v=U.view,q=v=='daily'?challenge():null;SET.w=v=='title'?Title.world:v=='story'?Story.world:v=='rivals'?U.law==2?Rigs.world():U.law?Chiefs.world():foe().world:q?q.world:startWorld();SET.sky=q?(q.world==HARBOUR&&(q.sky=='clear'||q.sky=='fog')?'rain':q.sky):SET.w==HARBOUR?'rain':'clear';
  buildRoute(ORDER);const b=carBox();frameSet(b);
  if(SET.label!=c.name){SET.label=c.name;SET.name=roadName(c.name)}
  const s=el('shell').style;s.setProperty('--gy',b.gy+'px');s.setProperty('--ay',Math.round(b.gy-b.s*1.75)+'px');s.setProperty('--cut',Math.round(b.gy+b.s*.42)+'px');
  Studio.park(setPark());U.dirty=2;
}
function paint(){
  if(U.view=='race'||U.view=='open')return;
  const c=shownCar(),sh=el('shell'),staged=STAGED.includes(U.view);sh.dataset.view=U.view;sh.toggleAttribute('data-staged',staged);sh.toggleAttribute('data-page',!staged);sh.hidden=false;
  const home=U.view=='home';el('back').hidden=home;el('lv').hidden=!home;el('toSettings').hidden=!home;el('screen').textContent=TITLES[U.view]||'';el('stage').hidden=!staged;
  if(home){const l=levelOf(Save.xp),owned=CARS.filter(k=>Save.own[k.id]).length;el('lv').replaceChildren(picto('licence'),h('div',{},h('b',{},`Level ${l.l}`),h('i',{},h('u',{style:`width:${l.xp/l.need*100}%`}))));el('prev').hidden=el('next').hidden=owned<2}
  if(staged){stageSet();if(Studio.ok){Studio.setCar(c,shownCfg());const id=U.view+c.id;if(U.was&&U.was!=c.id)Studio.enter(1);U.was=c.id}}
  const s=el('sheet'),y=s.querySelector('.body')?.scrollTop||0,key=U.view+U.tab+(U.day||''),x=s.querySelector('.bays')?.scrollLeft,page={title:()=>[],home:homePage,market:()=>market(c),garage:()=>garage(c),modes:modesPage,missions:missionsPage,licence:licencePage,code:codePage,daily:()=>dailyPage(c),rivals:rivalsPage,badges:()=>Goals.page(),ghosts:()=>Ghosts.page(),story:()=>Story.page(),board:boardPage,room:()=>Room.page(),settings:settingsPage}[U.view];
  s.replaceChildren(...page().filter(Boolean));
  const b=s.querySelector('.body'),same=s.dataset.key==key;if(b&&same)b.scrollTop=y;const st=s.querySelector('.bays');if(st&&x!=null&&same)st.scrollLeft=x;if(st)centre(st);s.dataset.key=key;
  SET.floor=home?s.querySelector(WIDE.matches?'.dock':'.launch').getBoundingClientRect().top:WIDE.matches?glassH():s.getBoundingClientRect().top;
  if(!staged&&b){const car=mini(18),e=h('div',{id:'edge','aria-hidden':'true'},car);s.append(e);const move=()=>{car.style.transform=`translateY(${b.scrollTop/Math.max(1,b.scrollHeight-b.clientHeight)*Math.max(0,e.clientHeight-46)+5}px) rotate(180deg)`};b.onscroll=move;move()}
  for(const e of document.querySelectorAll('.wallet'))e.textContent=num(Math.max(0,Save.coins));
}
function cheer(t){const e=el('cheer');e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}

/* ---------- pictures ---------- */
let queue=[];
const picture=(c,cfg,kind='side')=>{const i=h('img',{alt:''}),k={...cfg};delete k.has;delete k.up;if(cfg.up?.aer)k.up={aer:cfg.up.aer};if(Studio.hasThumb(c,k,kind))i.src=Studio.thumb(c,k,kind);else queue[kind=='top'?'unshift':'push']([c,k,i,kind]);return i};
/* takes one picture; the ones you can see come first */
function thumbNext(){
  if(!Studio.ok)return false;queue=queue.filter(q=>q[2].isConnected);if(!queue.length)return false;
  let i=queue.findIndex(q=>{const r=q[2].parentNode.getBoundingClientRect();return r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight});if(i<0)i=0;
  const [c,cfg,img,kind]=queue.splice(i,1)[0];img.src=Studio.thumb(c,cfg,kind);return true;
}
/* your own car from above: it is the handle on every slider and scroll bar */
const mini=()=>Studio.ok?picture(myCar(),myCfg(),'top'):picto('cars');
const centre=row=>requestAnimationFrame(()=>{const o=row.querySelector('.on');if(!o)return;const a=o.getBoundingClientRect(),b=row.getBoundingClientRect();if(a.left<b.left+8||a.right>b.right-8)row.scrollLeft+=a.left-b.left-(b.width-a.width)/2});

/* ---------- home: one big button to drive, four other ways to play, and the places to visit along the bottom ---------- */
function homePage(){
  const m=MODES[Save.mode],w=startWorld(),best=Save.mode=='trial'?(Save.rec.trial?`${(Save.rec.trial/1000).toFixed(2)} km`:''):Save.mode=='twoway'?(Save.rec.twoway?num(Save.rec.twoway):''):Save.mode=='relax'?'':Save.best?num(Save.best):'';
  const beaten=RIVALS.filter(r=>Save.riv[r.id]).length,gift=giftReady()||Holiday.ready,news=gift?'Gift':Wheel.ready?'Spin':Season.ready>0?'Reward':'';
  const tile=(ic,c,t,sub,f,hot)=>h('button',{class:'tile',onclick:press(f)},h('i',{class:c},picto(ic)),h('b',{},t),h('span',{class:hot?'hot':''},sub));
  const stop=(v,ic,t,tag)=>h('button',{'aria-label':tag?`${t}: ${tag}`:t,onclick:press(()=>{if(v=='market')U.look=Save.cur;go(v)})},h('i',{'data-tag':tag||null},picto(ic)),h('span',{},t));
  return [h('div',{class:'launch'},
      h('button',{class:'route','aria-label':`${m.name}, ${WORLDS[w].name}. Change mode or place`,onclick:press(()=>go('modes'))},picto(m.icon),h('span',{},h('b',{},m.name),h('small',{},`${WORLDS[w].name}, ${clockText(HOUR[w])}`)),h('em',{},'Change')),
      h('button',{id:'play',onclick:press(()=>start(Lesson.wanted()?{mode:'lesson'}:undefined))},h('span',{},h('b',{},'Drive'),best?h('small',{class:'num'},`Best ${best}`):null),h('i',{class:'chevs','aria-hidden':'true'},h('u'),h('u'),h('u')))),
    h('div',{class:'tiles'},
      tile('globe','n','Island',Save.tr.length?`${Save.tr.length} of 50`:'Drive free',()=>Room.solo()),
      tile('book','b','Story',Story.done()>=TALES.length?`${Story.stars} stars`:`Chapter ${Story.done()+1}`,()=>go('story')),
      tile('rivals','r','Rivals',beaten?`${beaten} of ${RIVALS.length}`:'Race them',()=>go('rivals')),
      tile('friends','g','Friends',Net.on?`Room ${Net.code}`:Social.asks?`${Social.asks} request${Social.asks==1?'':'s'}`:Social.deals?'Car offer':Social.crewNews?'Crew news':Social.online?`${Social.online} online`:'Together',()=>go('room'),Net.on||Social.asks||Social.deals||Social.crewNews||Social.online)),
    h('nav',{class:'dock'},stop('garage','garage','Garage'),stop('market','market','Market'),stop('missions','missions','Missions'),stop('daily','daily','Daily',news),stop('board','board','Leaders'))];
}
function swapCar(d){queueMicrotask(()=>Net.refresh());const own=CARS.filter(k=>Save.own[k.id]),i=own.findIndex(k=>k.id==Save.cur);Save.cur=own[(i+d+own.length)%own.length].id;Sound.tap();keep(1);paint()}

/* ---------- what a car can do, drawn as five lanes ---------- */
function lanes(c,cfg,now,was,wc,wcfg){
  const M=132,at=v=>`left:${8+Math.min(1,v/M)*84}%`;
  return h('div',{class:'lanes'},STATS.map(([k,t])=>{const v=now[k],w=was?was[k]:v;return h('div',{},picto(k),h('span',{},t),h('div',{class:'run'},was&&(()=>{const i=Studio.ok?picture(wc,wcfg,'top'):picto('cars');i.classList.add('was');i.style.cssText=at(w);return i})(),(()=>{const i=Studio.ok?picture(c,cfg,'top'):picto('cars');i.style.cssText=at(v);return i})()),h('b',{class:was&&Math.round(w)!=Math.round(v)?(v>w?'up':'down'):''},k=='top'?String(pace((42+v*.3)*SWIFT)):String(Math.round(v))))}));
}
const rate=(n,t='rating')=>h('div',{class:'sign w rate'},h('b',{},String(n)),t);

/* ---------- market ---------- */
function bay(c,cfg,on,label,sub,click){return h('button',{class:'bay'+(on?' on':''),role:'option','aria-selected':String(on),onclick:press(click)},picture(c,cfg),h('b',{},label),h('small',{},sub))}
/* cars that cannot be bought: what to call them in the market, and where to win them */
const PRIZES_OF=c=>{const q=CHIEFS.find(k=>k.id==c.prize);if(q)return ['Chief\'s car',`Win it from ${q.name}`,()=>{U.law=1;go('rivals')}];const t=RIGS.find(k=>k.prize==c.id);if(t)return ['Boss truck',`Win it from ${t.name}`,()=>{U.law=2;go('rivals')}];if(c.prize=='story')return ['Story prize','Finish the story',()=>go('story')];if(c.prize=='week')return ['Weekly event',Goals.now().car==c?'Win it this week':'Comes back in the weekly event',()=>go('daily')];if(c.prize=='chest')return ['Secret','Find all 50 treasures',()=>go('home')];return ['Rival prize',`Win it from ${BOSS.name}`,()=>{U.law=0;go('rivals')}]};
function market(c){
  const own=Save.own[c.id],mine=c.id==Save.cur,lock=carLocked(c),can=Save.coins>=c.price,s=statsOf(c,own),m=statsOf(myCar(),myCfg());
  const row=h('div',{class:'bays',role:'listbox','aria-label':'Cars'},CARS.map(k=>bay(k,Save.own[k.id]||newCfg(k),k.id==c.id,k.name,Save.own[k.id]?'Yours':k.prize?PRIZES_OF(k)[0]:carLocked(k)?[picto('lock'),`Level ${k.lvl}`]:[coin(),num(k.price)],()=>{U.look=k.id;paint()})));
  let act;
  if(mine)act=h('button',{class:'cta',onclick:press(()=>go('garage'))},picto('garage'),'Open it in the garage');
  else if(own)act=h('button',{class:'cta',onclick:press(()=>{Save.cur=c.id;keep(1);paint();cheer(`Driving the ${c.name}`)})},'Drive this car');
  else if(c.prize)act=h('button',{class:'cta',onclick:press(PRIZES_OF(c)[2])},PRIZES_OF(c)[1]);
  else if(lock)act=h('button',{class:'cta',disabled:true},picto('lock'),`Opens at level ${c.lvl}`);
  else if(can)act=h('button',{class:'cta',onclick:()=>{if(!spend(c.price))return;Save.own[c.id]=newCfg(c);Save.cur=c.id;keep(1);paint();cheer(`${c.brand} ${c.name} is yours`);Sound.cash()}},'Buy for ',coin(),num(c.price));
  else act=h('button',{class:'cta',disabled:true},coin(),`${num(c.price-Save.coins)} more to buy`);
  return [row,h('div',{class:'body'},h('div',{class:'name'},h('div',{},h('h2',{},`${c.brand} ${c.name}`),h('p',{},`${c.kind}. ${c.spec}.`)),rate(rating(s))),perkRow(c),lanes(c,own||newCfg(c),s,mine?null:m,myCar(),myCfg()),
    h('p',{class:'dim note'},[c.bonus?`Stunts pay ${Math.round(c.bonus*100)}% more in this car.`:'Your first car.',c.ev?'Braking recharges the boost.':'',mine?'':`The pale car on each lane is your ${myCar().name}.`].filter(Boolean).join(' '))),h('div',{class:'foot'},act)];
}

/* what this car is especially good at */
const perkRow=c=>{const p=PERKS[c.id];return p?h('div',{class:'perk'},picto(p[2]),h('div',{},h('b',{},p[0]),h('span',{},p[1]))):null};
/* ---------- garage ---------- */
const TABS=[['tune','Tune'],['paint','Paint'],['wheels','Wheels'],['body','Body'],['extras','Extras'],['cars','Cars']];
function choose(k,v,name,price){
  const cfg=myCfg(),key=k+':'+v;Sound.tap();
  if(price<0&&!owned(key)){cheer('Win it: reach step 30 of this season');return}
  if(!price||cfg.has[key]||owned(key)){cfg[k]=v;U.try=U.item=null;keep(1)}else{U.try={[k]:v};U.item={k,v,name,price,key}}
  paint();
}
/* every option is shown on your own car */
const SHOW_AS={pat:'stripe',rim:'rim',wing:'wing',fin:'fin',stripe:'stripe',tint:'tint',drop:'drop'};
function options(k,list,title){
  const c=myCar(),cfg=myCfg(),cur=U.try&&k in U.try?U.try[k]:cfg[k];
  return h('section',{},h('h3',{},title),h('div',{class:'opts'},list.map(([v,name,price])=>{const own=!price||cfg.has[k+':'+v]||owned(k+':'+v),on=String(cur)==String(v);
    return h('button',{class:'opt'+(on?' on':''),'aria-pressed':String(on),onclick:()=>choose(k,v,name,price)},SHOW_AS[k]&&Studio.ok?picture(c,{...cfg,[k]:v},SHOW_AS[k]):k=='glow'||k=='fire'?h('i',{class:'dot',style:`--d:${v||'#1b1d21'}`}):null,h('b',{},name),h('small',{},cfg[k]==v?'Fitted':own?(price?'Yours':'Free'):price<0?'Win it':[coin(),' ',num(price)]))})));
}
function numberPick(cfg){const set=n=>{cfg.no=(n+98)%99+1;keep(1);paint()},b=(d,t,a)=>h('button',{class:'cta quiet','aria-label':a,onclick:press(()=>set(cfg.no+d))},t);return h('section',{},h('h3',{},'Your number'),h('div',{class:'numpick'},b(-10,'−10','Ten less'),b(-1,'−1','One less'),h('b',{class:'num'},String(cfg.no)),b(1,'+1','One more'),b(10,'+10','Ten more')))}
function swatches(k,list,title,custom){
  const cfg=myCfg(),set=v=>{cfg[k]=v;keep(1);paint()};
  return h('section',{},h('h3',{},title),h('div',{class:'sw'},list.map(v=>h('button',{class:cfg[k]==v?'on':'',style:`background:${v}`,'aria-label':`Colour ${v}`,'aria-pressed':String(cfg[k]==v),onclick:press(()=>set(v))})),
    custom&&h('label',{class:'mix'+(list.includes(cfg[k])?'':' on')},picto('paint'),h('input',{type:'color',id:'mix-'+k,value:cfg[k],'aria-label':'Mix your own colour',onchange:e=>set(e.target.value)}))));
}
function garage(c){
  const cfg=myCfg(),tabs=h('div',{class:'tabs',role:'tablist'},TABS.map(([id,t])=>h('button',{role:'tab','aria-selected':String(U.tab==id),onclick:press(()=>{U.tab=id;U.try=U.item=null;paint()})},picto(id),t)));
  const body=h('div',{class:'body'});let foot=null;
  if(U.tab=='cars')body.append(h('div',{class:'opts'},CARS.filter(k=>Save.own[k.id]).map(k=>h('button',{class:'opt'+(k.id==c.id?' on':''),'aria-pressed':String(k.id==c.id),onclick:press(()=>{Save.cur=k.id;keep(1);paint()})},(()=>{const i=picture(k,Save.own[k.id]);i.style.cssText='aspect-ratio:300/132;object-fit:contain';return i})(),h('b',{},k.name),h('small',{},`Rating ${rating(statsOf(k,Save.own[k.id]))}`)))),
    h('button',{class:'cta quiet',style:'margin-top:14px',onclick:press(()=>{U.look=CARS.find(k=>!Save.own[k.id]&&!k.prize)?.id||c.id;go('market')})},picto('market'),'Buy another car'));
  if(U.tab=='tune'){
    const s=statsOf(c,cfg);
    body.append(h('div',{class:'name'},h('div',{},h('h2',{},`${c.brand} ${c.name}`),h('p',{},`${c.spec}.`)),rate(rating(s))),perkRow(c),lanes(c,cfg,s,c.stats,c,newCfg(c)),h('p',{class:'dim note',style:'margin-bottom:12px'},'The pale car is the same model fresh from the factory.'),h('div',{},UPGRADES.map(u=>{
      const l=cfg.up[u.id]||0,names=c.ev&&u.evParts||u.parts,p=l<4?upPrice(c,l):0,need=l<4&&level()<PART_LEVEL[l]?PART_LEVEL[l]:0,ok=Save.coins>=p,name=c.ev&&u.ev||u.name;
      return h('div',{class:'upg'},h('span',{class:'ico'},picto(c.ev&&u.id=='eng'?'mot':c.ev&&u.id=='tur'?'bat':c.ev&&u.id=='nos'?'bat':u.id)),h('div',{},h('b',{},name),h('span',{class:'dim'},l<4?`Next: ${names[l]}`:names[3]),h('div',{class:'steps',role:'img','aria-label':`Stage ${l} of 4`},[0,1,2,3].map(i=>h('i',{class:i<l?'on':''})))),
        l>3?h('span',{class:'got'},picto('check'),'Full'):need?h('span',{class:'got'},picto('lock'),`Level ${need}`):h('button',{class:'price',disabled:!ok,'aria-label':`Upgrade ${name} for ${p} coins`,onclick:()=>{if(!spend(p))return;cfg.up={...cfg.up,[u.id]:l+1};tally('upg');keep(1);paint();cheer(`${names[l]} fitted`);Sound.cash()}},coin(),' '+num(p)))})));
  }
  if(U.tab=='paint')body.append(swatches('paint',COLORS.includes(c.paint)?COLORS:[c.paint,...COLORS],'Colour, free to change',1),options('fin',FINISHES,'Finish'),options('stripe',STRIPES,'Stripes'),swatches('stripeC',['#ffffff','#0f1115','#d7263d','#f2c230','#1fb7d6','#f2643d'],'Stripe colour',1),cfg.stripe=='number'?numberPick(cfg):'',options('pat',patList(),'Pattern'),swatches('patC',['#17191d','#ffffff','#d7263d','#ffcb05','#1fb7d6','#f2643d','#7bd94a','#ff6fb8','#6336d6'],'Pattern colour',1));
  if(U.tab=='wheels')body.append(options('rim',RIMS.map(([n,p],i)=>[i,n,i==c.rims?0:p]),'Rims'),swatches('rimC',RIMCOLS,'Rim colour',1),swatches('cal',CALS,'Brake callipers',1),options('drop',DROPS,'Ride height'));
  if(U.tab=='extras')body.append(h('p',{class:'dim',style:'margin-bottom:14px'},'Horn, smoke and light trail work with every car you own, and your friends see and hear them.'),wearOptions('horn',hornList(),'Horn'),wearOptions('smoke',SMOKES,'Tyre smoke'),wearOptions('trail',TRAILS,'Light trail'));
  if(U.tab=='body')body.append(options('wing',WINGS,'Rear wing'),options('tint',TINTS,'Window tint'),options('glow',GLOWS,'Underglow'),options('fire',FLAMES,c.ev?'Boost colour':'Nitro flame'),h('p',{class:'dim'},'Splitters, skirts and canards come with the Aerodynamics upgrade under Tune.'));
  if(U.item){const {k,v,name,price,key,gear}=U.item,ok=Save.coins>=price;
    foot=h('div',{class:'foot'},h('button',{class:'cta quiet',style:'flex:0 0 104px',onclick:press(()=>{U.try=U.item=null;paint()})},'Undo'),h('button',{class:'cta',disabled:!ok,onclick:()=>{if(!spend(price))return;if(gear)give(k,v);else{cfg.has={...cfg.has,[key]:1};cfg[k]=v}U.try=U.item=null;keep(1);paint();cheer(`${name} fitted`);Sound.cash()}},ok?['Buy for ',coin(),num(price)]:[coin(),`${num(price-Save.coins)} more to buy`]))}
  return [tabs,body,foot];
}

/* ---------- where to: four ways to drive, eight places to start ---------- */
function modesPage(){
  const rec={endless:Save.best?num(Save.best):'',trial:Save.rec.trial?(Save.rec.trial/1000).toFixed(2)+' km':'',twoway:Save.rec.twoway?num(Save.rec.twoway):''},shut=ORDER.filter(w=>!worldOpen(w)),pickW=w=>{Save.from=w;keep(1);paint()};
  const place=(w,name,sub,ic,open=true)=>h('button',{class:`sign place ${Save.from==w?'y':'n'}`,disabled:!open,'aria-pressed':String(Save.from==w),onclick:press(()=>pickW(w))},picto(open?ic:'lock'),h('span',{},name,h('small',{class:'num'},sub)));
  const map=eightLogo({locked:shut,key:'#f5f4ef'});{const p=eightSpot(startWorld());map.insertAdjacentHTML('beforeend',`<circle cx="${p[0]}" cy="${p[1]}" r="6.4" fill="#14171c" stroke="#fff" stroke-width="2.6"/>`)}
  const kind=k=>{const m=MODES[k],on=Save.mode==k;return h('button',{class:'kind'+(on?' on':''),'aria-pressed':String(on),onclick:press(()=>{Save.mode=k;keep(1);paint()})},picto(m.icon),h('b',{},m.name),h('small',{class:'num'},rec[k]?`Best ${rec[k]}`:k=='relax'?'Just drive':'No record yet'))};
  return [h('div',{class:'body'},h('section',{},h('div',{class:'kinds'},['endless','trial','twoway','relax'].map(kind)),h('p',{class:'kindtext'},MODES[Save.mode].text),
      h('button',{class:'linkrow',onclick:press(()=>go('ghosts'))},picto('ghost'),h('span',{},h('b',{},'Ghost races'),h('small',{},'Beat the pace cars and your times')),h('em',{class:'num'},`${Ghosts.count} of 24`),picto('go'))),
    h('section',{},h('h3',{},'Start in'),h('div',{class:'map'},map,h('div',{class:'places one'},h('p',{class:'dim'},'One lap of the road is one day. The dot is your start.'),place(-1,'Match my clock',clockText(new Date().getHours()+new Date().getMinutes()/60),'time'))),
      h('div',{class:'places'},EIGHT.map(([w])=>place(w,WORLDS[w].name,worldOpen(w)?clockText(HOUR[w]):`Level ${WORLD_LEVEL[w]}`,'w'+w,worldOpen(w)))))),
    h('div',{class:'foot'},h('button',{class:'cta',onclick:press(()=>start())},`Drive: ${MODES[Save.mode].name}`))];
}
/* ---------- missions ---------- */
function missionsPage(){
  const l=levelOf(Save.xp),show=(ev,v)=>['km','wet','runkm'].includes(ev)?(Math.floor(v*10+.01)/10).toString():num(v),next=[],ic={km:'top',wet:'rain',power:'magnet',upg:'garage',runkm:'top',runcoins:'coin',mult:'star',worlds:'zone',rival:'rival',trial:'trial'};
  for(let k=l.l+1;k<=60&&next.length<4;k++){const a=unlocksAt(k);if(a.length)next.push([k,a])}
  return [h('div',{class:'body'},h('section',{},h('div',{class:'quests'},Save.miss.map(m=>{const [c,x]=MISSION_PAY[m.tier];return h('div',{class:'quest'+(m.done?' done':'')},h('div',{class:'diamond'},picto(m.done?'check':ic[m.ev]||m.ev)),h('div',{},h('b',{},MISSIONS[m.ev].t(m.n)),h('span',{class:'pay'},coin(),` ${num(c)} and ${x} XP`),h('div',{class:'way-bar'},h('i',{style:`width:${Math.min(1,m.p/m.n)*100}%`})),h('small',{class:'num'},m.done?'Done':`${show(m.ev,m.p)} of ${show(m.ev,m.n)}`)))})),h('p',{class:'dim',style:'margin-bottom:14px'},'A new mission arrives each time you finish one.'),h('div',{class:'stack2'},h('button',{class:'cta quiet',onclick:press(()=>go('badges'))},picto('star'),`Badges: ${Goals.count()} of ${BADGES.length*3}`),codeLink())),
    next.length?h('section',{},h('h3',{},'Further down the road'),h('ul',{class:'soon'},next.map(([k,a])=>h('li',{},h('b',{class:'sign g'},`Level ${k}`),h('span',{},a.join('. ')))))):null)];
}

/* ---------- the highway code ---------- */
const CODE=[['close','Pass a vehicle with less than a metre to spare.'],['razor','Pass so close that the mirrors almost touch.'],['truck','A close pass on a truck or a bus.'],['needle','Drive between two vehicles, close to both.'],['gap','Drive between two vehicles with a little more room.'],['dodge','Head straight for a vehicle and swerve at the last moment.'],['sling','Sit in a slipstream, then swing out and pass.'],['draft','Follow close behind. It pays all the time, and fills the nitro.'],
  ['weave','Four close passes, left and right in turn.'],['triple','Pass three vehicles in quick succession.'],['shred','Pass five in quick succession.'],['shoulder','Overtake closely on the edge of the road.'],['fast',()=>`Hold more than ${pace(66.7)} ${paceUnit()} for six seconds.`],['cam',()=>`Set one off at ${pace(47.6)} ${paceUnit()} or more. Faster pays more.`],['line','Pick up every coin in a line.'],['clean','A whole kilometre without a crash.'],
  ['head','Pass oncoming traffic closely in Two-way.'],['wrong','Stay in the oncoming lane in Two-way. Pays all the time.'],['cop','Make a police car hit the traffic.'],['block','Take the one lane that is open.'],['spikes','Steer round the strip.']];
function codePage(){
  return [h('div',{class:'body'},h('div',{class:'cols'},h('p',{style:'margin-bottom:14px'},'Every fourth stunt in a row raises the multiplier, up to ×5. Leave more than four and a half seconds between stunts and it drops back to ×1. The number beside a stunt is what it is worth: every four are one coin.'),
    CODE.map(([k,t])=>h('div',{class:'rule'},h('div',{class:'diamond'},picto(k)),h('div',{},h('b',{},PAY[k][0]),h('span',{},typeof t=='function'?t():t)),h('em',{},PAY[k][1]?String(PAY[k][1]):'4+'))),
    h('section',{style:'margin-top:22px'},h('h3',{},'If the police come'),h('p',{},'Wild driving brings them out. While they chase you, your coins go into a pot. Get far enough away and you keep the pot plus a bonus. Stop, or run out of cars, and they take it.'))))];
}
const codeLink=()=>h('button',{class:'cta quiet',onclick:press(()=>go('code'))},picto('close'),'How every stunt works');
const lessonLink=()=>h('button',{class:'cta quiet',style:'margin-top:10px',onclick:press(()=>start({mode:'lesson'}))},picto('buttons'),'Show me how to drive');

/* ---------- licence ---------- */
function licencePage(){
  const l=levelOf(Save.xp),st=Save.st,c=myCar(),facts=[['Runs',num(st.runs||0)],['Driven',`${num(st.km||0)} km`],['Close passes',num(st.close||0)],['Cars split',num(st.needle||0)],['Police escaped',num(st.escape||0)],['Missions done',num(st.missions||0)]];
  return [h('div',{class:'body'},h('div',{class:'cols'},h('section',{class:'card'},h('h3',{},picto('licence'),'Driving licence'),h('div',{class:'who'},h('div',{class:'photo'},picture(c,myCfg())),h('dl',{},h('div',{},h('dt',{},'Name'),h('dd',{},Save.nick||'Driver')),h('div',{},h('dt',{},'Level'),h('dd',{},String(l.l))),h('div',{},h('dt',{},'Vehicle'),h('dd',{},c.name)))),
      h('div',{class:'bar'},h('i',{style:`width:${l.xp/l.need*100}%`})),h('small',{class:'num'},l.l<60?`${num(l.need-l.xp)} XP to level ${l.l+1}`:'Highest level reached')),Star.card(),
    h('section',{},h('h3',{},'Stamps'),h('div',{class:'stamps'},EIGHT.map(([w,col],i)=>{const got=st['w'+w];return h('div',{class:got?'':'no',style:`--c:${w==SNOW?'#8fa6cc':col};--a:${[-9,6,-4,11,-12,5,-7,9][i]}deg`},h('i',{},picto('w'+w)),WORLDS[w].name)})),h('p',{class:'dim note'},'Drive through a world to have its stamp.')),
    h('section',{},h('h3',{},'So far'),h('dl',{class:'career'},facts.map(([a,b])=>h('div',{},h('dt',{},a),h('dd',{},b)))))))];
}

/* ---------- daily: a punch card, and today's diversion ---------- */
const DAYTABS=[['today','Today'],['wheel','Wheel'],['season','Season']];
function dailyPage(c){
  const t=U.day||'today';return [h('div',{class:'tabs2 three',role:'tablist'},DAYTABS.map(([k,n])=>h('button',{role:'tab',class:k==t?'on':'','aria-selected':String(k==t),onclick:press(()=>{U.day=k;paint()})},n,(k=='today'?giftReady()||Holiday.ready:k=='wheel'?Wheel.ready:Season.ready>0)?h('i',{class:'new','aria-label':'Something to collect'}):null))),...(t=='wheel'?Wheel.page():t=='season'?Season.page():todayPage(c))];
}
function todayPage(c){
  const ready=giftReady(),n=Math.max(1,giftDay()),at=(n-1)%7,q=challenge(),sky=q.world==HARBOUR&&(q.sky=='clear'||q.sky=='fog')?'rain':q.sky,wic=q.world==DESERT&&sky=='storm'?'sand':q.world==SNOW&&(sky=='rain'||sky=='storm')?'snow':sky;
  /* the coins of the day come first while they are waiting for you, and last once you have them */
  const ticket=h('section',{class:'ticket'},h('h3',{},ready?`Day ${n}: your coins are ready`:`Day ${n} is punched. Come back tomorrow`),h('div',{class:'punch'},GIFTS.map((g2,i)=>h('div',{class:i<at||!ready&&i==at?'got':i==at?'now':''},String(i+1),coin(),h('b',{},num(g2))))));
  return [h('div',{class:'body'},Holiday.card(),ready?ticket:null,Goals.card(),h('section',{class:'sign o divert'},h('h2',{},q.text),h('ul',{class:'facts'},[['cars',`${c.brand} ${c.name}`],['w'+q.world,WORLDS[q.world].name],[wic,skyName(q.world,sky)]].map(([i,t])=>h('li',{},picto(i),t))),
      h('p',{},q.done?'You reached today’s goal. You can still improve your score.':['Pays ',coin(),` ${num(q.coins)} and ${q.xp} XP. The car is on loan. Try as often as you like.`]),Save.dl.day==today()&&Save.dl.best?h('p',{class:'num'},`Your best today: ${num(Save.dl.best)} points`):null),
    ready?null:ticket),
    /* the big button collects first and starts the challenge after that. A second quick tap must not start it by accident */
    h('div',{class:'foot'},ready?h('button',{class:'cta',onclick:()=>{const got=claimGift();todayPage.took=performance.now();paint();cheer(`${num(got)} coins added`);Sound.cash()}},'Collect ',coin(),num(GIFTS[at])):h('button',{class:'cta',onclick:press(()=>{if(performance.now()-(todayPage.took||-1e4)>800)start({mode:'daily'})})},q.done?'Drive it again':'Take the challenge'))];
}

/* ---------- rivals: you know them by their helmets ---------- */
const HELMETS={
  marina:['#1fb7d6','<path d="M0 41q8-8 16 0t16 0 16 0 16 0v24H0z" fill="#fff"/><path d="M0 49q8-8 16 0t16 0 16 0 16 0v24H0z" fill="#0f7f9c"/>'],
  dusk:['#f2643d','<circle cx="17" cy="33" r="13" fill="#ffd35c"/><path d="M0 34h64v3.500H0zM0 40h64v4H0zM0 47h64v8H0z" fill="#7a2f5d"/>'],
  moss:['#1f7a4d','<path d="M6 46C6 28 16 14 34 10C35 28 26 42 6 46z" fill="#8cc152"/><path d="M8 45Q20 32 32 13" stroke="#1f7a4d" stroke-width="2.500" fill="none"/>'],
  frost:['#f4f8fc','<path d="M0 30L18 6L26 24L12 40zM26 24L18 6L40 0L48 14zM0 60L12 40L24 48L20 60z" fill="#8fc3e6"/><path d="M12 40L26 24L24 48z" fill="#cfe6f4"/>'],
  coyote:['#c7a777','<path d="M22 0h7v24h-7zM33 0h7v18h-7z" transform="rotate(-24 32 28)" fill="#5b3a24"/><path d="M0 46h64v5H0z" fill="#5b3a24"/><path d="M15 27l4 5 5-1-3 5 3 5-5-1-4 5-1-6-5-2 5-2z" fill="#f4e4c4"/>'],
  velvet:['#5a2fc4','<path d="M0 56L36 0H64V60H0z" fill="#17131f"/><path d="M0 60L38 0h5L5 60z" fill="#e8c15a"/>'],
  kai:['#ff4fa3','<path d="M-2 34L16 34L26 16L48 8" stroke="#3ce0ff" stroke-width="4" fill="none"/><path d="M-2 42L20 42L25 47L62 47" stroke="#ffe45c" stroke-width="3.500" fill="none"/>'],
  baroness:['#8e1b2b','<path d="M6 22L13 30L19 15L27 27L35 11L40 26L48 14L50 36H4z" fill="#f2c230"/><circle cx="19" cy="14" r="2.600" fill="#fff"/><circle cx="35" cy="10" r="2.600" fill="#fff"/><path d="M4 36h46v3H4z" fill="#b98a1c"/>'],
  benny:['#d7263d','<path d="M9 24L28 11L25 46z" fill="#f7c948"/><path d="M7.500 24L28 9.500L29.500 13L10 28z" fill="#a85a1c"/><circle cx="19" cy="25" r="2.800" fill="#8e1b2b"/><circle cx="24" cy="34" r="2.500" fill="#8e1b2b"/><circle cx="25" cy="19" r="2" fill="#4e8a3a"/>'],
  granny:['#d46bb0','<path d="M0 14l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6M0 47l5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6 5-6 5 6" stroke="#fff" stroke-width="3" fill="none"/><g fill="#fff"><circle cx="17" cy="24" r="3"/><circle cx="12.500" cy="28" r="3"/><circle cx="21" cy="28" r="3"/><circle cx="14" cy="33" r="3"/><circle cx="20" cy="33" r="3"/></g><circle cx="17" cy="29" r="2.800" fill="#f2c230"/>'],
  otto:['#c9d1d6','<path d="M20 0h5.500L16 60h-5.500z" fill="#17191d"/><path d="M25.500 0H31L21.500 60H16z" fill="#d7263d"/><path d="M31 0h5.500L27 60h-5.500z" fill="#f2c230"/>'],
  poppy:['#f2c230','<g fill="#d7263d"><circle cx="17" cy="20" r="6.500"/><circle cx="10.500" cy="28" r="6.500"/><circle cx="23" cy="28" r="6.500"/><circle cx="17" cy="35" r="6.500"/></g><circle cx="17" cy="28" r="4.500" fill="#17191d"/><path d="M0 47h64v3.500H0z" fill="#1f7a4d"/>'],
  tank:['#33373d','<path d="M-4 60L14 36h9L5 60zM14 60L32 36h9L23 60zM32 60L50 36h9L41 60z" fill="#f2c230"/><path d="M0 33h28v3.500H0z" fill="#17191d"/><circle cx="13" cy="26" r="1.800" fill="#c9d1d6"/><circle cx="21" cy="15" r="1.800" fill="#c9d1d6"/><circle cx="36" cy="10" r="1.800" fill="#c9d1d6"/>'],
  fern:['#8dc63f','<path d="M11 50Q14 26 38 6" stroke="#1f5a33" stroke-width="2.600" fill="none"/><path d="M12 44q-6-3-7-9 7 1 9 5zM14 36q-6-3-6-10 7 2 9 6zM19 27q-5-4-4-11 7 3 7 8zM27 17q-3-5 0-11 5 4 4 9zM13 46q7 0 11-5-7-3-10 1zM16 38q7 1 12-4-7-4-11 0z" fill="#1f5a33"/>'],
  monday:['#7c8792','<path d="M10 0v60M16 0v60M22 0v60M28 0v60M34 0v60M40 0v60M46 0v60M52 0v60" stroke="#fff6" stroke-width="1.200"/><path d="M13 12h9l-2 6 4 21-6.500 8-6.500-8 4-21z" fill="#c8242f"/><path d="M13 12h9l-2 6h-5z" fill="#8e1420"/>'],
  sirocco:['#f0a020','<path d="M-2 20Q14 8 28 20T62 14M-2 31Q10 20 22 30T62 26M-2 43Q14 32 30 43T64 40M-2 53Q14 44 30 53T64 50" stroke="#fbe3b0" stroke-width="3.600" fill="none"/>'],
  volt:['#b9d532','<path d="M25 3L8 33h10L12 57L30 26H20L33 3z" fill="#17191d"/><path d="M40 0h5L33 18h-5z" fill="#17191d"/>'],
  cinder:['#1c1e22','<path d="M0 60V40l6 5 4-11 6 9 5-14 5 14 6-6 5 9 6-6 6 7 6-5 9 5v13z" fill="#f2643d"/><path d="M0 60V50l7 3 5-8 6 7 5-9 6 9 6-4 7 6 8-4 14 4v6z" fill="#ffd35c"/><circle cx="15" cy="21" r="1.500" fill="#f2643d"/><circle cx="24" cy="13" r="1.300" fill="#ffd35c"/><circle cx="37" cy="10" r="1.500" fill="#f2643d"/>'],
  olga:['#8a99a3','<path d="M0 41h64v5H0z" fill="#4d5a63"/><path d="M16 14l3.700 7.500 8.300 1.200-6 5.800 1.400 8.300-7.400-3.900-7.400 3.900 1.400-8.300-6-5.800 8.300-1.200z" fill="#c8242f"/><g fill="#dfe6ea"><circle cx="12" cy="43.500" r="1.400"/><circle cx="20" cy="43.500" r="1.400"/><circle cx="28" cy="43.500" r="1.400"/><circle cx="36" cy="43.500" r="1.400"/><circle cx="44" cy="43.500" r="1.400"/><circle cx="52" cy="43.500" r="1.400"/></g>'],
  surgeon:['#8fd3c8','<circle cx="17" cy="28" r="11" fill="#fff"/><path d="M14 20h6v5h5v6h-5v5h-6v-5H9v-6h5z" fill="#c8242f"/><path d="M0 44h64v3H0zM0 49.500h64V52H0z" fill="#fff"/>'],
  mamba:['#15181a','<path d="M10 10l5 7-5 7-5-7zM21 10l5 7-5 7-5-7zM32 3l5 7-5 7-5-7zM43 3l5 7-5 7-5-7zM15.500 24l5 7-5 7-5-7zM10 38l5 7-5 7-5-7zM21 38l5 7-5 7-5-7zM32 38l5 7-5 7-5-7z" fill="#3fae4f"/><path d="M15.500 28l1.800 3-1.800 3-1.800-3z" fill="#f2c230"/>'],
  luna:['#16264f','<path d="M23 15A12 12 0 1 0 25 38A14 14 0 0 1 23 15z" fill="#f4efe0"/><g fill="#fff"><circle cx="26" cy="22" r="1.200"/><circle cx="31" cy="12" r="1.500"/><circle cx="42" cy="10" r="1.100"/><circle cx="23" cy="45" r="1.300"/><circle cx="36" cy="45" r="1.100"/><circle cx="50" cy="13" r="1.300"/></g>'],
  ember:['#e4572e','<path d="M16 48C7 44 7 34 12 28c1 4 3 5 4 5-1-8 3-15 10-19-1 7 1 11 1 18 0 9-4 15-11 16z" fill="#ffd35c"/><path d="M17 47c-4-2-4-8-1-12 1 3 3 3 3 3 0-4 1-7 4-10 0 5 1 7 1 10 0 5-3 8-7 9z" fill="#fff4d0"/><ellipse cx="36" cy="11" rx="12" ry="3.200" fill="none" stroke="#ffd35c" stroke-width="2.600"/>'],
  rook:['#2a2d33','<path d="M8 14h4v4h3v-4h5v4h3v-4h4v9l-3 3 2 14h3v5H6v-5h3l2-14-3-3z" fill="#e9edf0"/><path d="M36 0h7v18h-7zM50 0h7v18h-7zM43 38h7v8h-7zM36 46h7v8h-7zM50 46h7v8h-7z" fill="#e9edf055"/>'],
  zenith:['#f4efe0','<g stroke="#d9a21b" stroke-width="2.800"><path d="M17 28V2M17 28L35 9M17 28L-2 9M17 28H-4M17 28L-2 47M17 28V58M17 28L36 47M17 28L27 3M17 28L7 3M17 28L27 53M17 28L7 53M17 28L-2 19M17 28L-2 37"/></g><circle cx="17" cy="28" r="9" fill="#f4efe0"/><circle cx="17" cy="28" r="7" fill="#e8b321"/><circle cx="17" cy="28" r="3.600" fill="#17191d"/>']
};
function helmet(id){
  const [c,art]=HELMETS[id],k='hm-'+id;
  return svg(`<defs><clipPath id="${k}"><path d="M7 33C7 16 18 5 33 5C47.500 5 57.500 15.500 57.500 29V43C57.500 48.500 53.500 52 48 52H20C12 52 7 46 7 38z"/></clipPath></defs><g clip-path="url(#${k})"><path d="M0 0H64V60H0z" fill="${c}"/>${art}<path d="M7 33C7 46 13 54 24 56L18 60L0 60V30z" fill="#0003"/><path d="M16 12Q26 5 38 7Q26 9 20 17z" fill="#fff8"/></g><path d="M32 18.500H57C58 22 58.500 26 58.500 29.500V35H34C28.500 35 25 31.500 25 27C25 22 28 18.500 32 18.500z" fill="#14171c"/><path d="M34 21.500H53L45 31.500H34C30.500 31.500 28.500 29.500 28.500 27C28.500 24 31 21.500 34 21.500z" fill="#3e5366"/><path d="M40 21.500H46L38 31.500H33z" fill="#8fb0c8"/><path d="M41 42h13M41 46h11" stroke="#0007" stroke-width="2.200"/>`,'2 2 60 54','helmet');
}
function rivalsPage(){
  const seg=h('div',{class:'seg lawseg'},[[0,'Rivals'],[1,'Chiefs'],[2,'Trucks']].map(([v,t])=>h('button',{class:(U.law||0)==v?'on':'','aria-pressed':String((U.law||0)==v),onclick:press(()=>{U.law=v;paint()})},t)));if(U.law)return [seg,...(U.law==2?Rigs:Chiefs).page()];
  const r=foe(),c=CAR[r.car],lock=rivalLock(r),beaten=Save.riv[r.id],mine=driveOf(myCar(),myCfg()),edge=racePace(mine)-rivalPace(r),lg=LEAGUES[r.lg],[how,ic]=STYLES[r.style]||['No weakness','star'],row0=Save.st.row||0;
  const row=h('div',{class:'bays',role:'listbox','aria-label':'Rivals'},LEAGUES.flatMap((g,i)=>{const l=inLeague(i),n=beatenIn(i);return [h('div',{class:'league'+(n==l.length?' won':'')},h('b',{},g.name),h('small',{},n==l.length?picto('check'):level()<g.lvl&&!n?`Level ${g.lvl}`:`${n} of ${l.length}`)),
    ...l.map(x=>{const k=rivalLock(x);return h('button',{class:'bay face'+(x.id==r.id?' on':''),role:'option','aria-selected':String(x.id==r.id),onclick:press(()=>{U.foe=x.id;paint()})},helmet(x.id),h('b',{},x.name),h('small',{},Save.riv[x.id]?[picto('check'),'Beaten']:k?[picto('lock'),k.startsWith('Level')?k:'Locked']:[coin(),num(x.prize)]))})]}));
  const km=(r.dist/1000).toFixed(1),need=RIVALS.length-1,done=RIVALS.filter(x=>!x.wins&&Save.riv[x.id]).length;
  return [seg,row,h('div',{class:'body'},h('p',{class:'sign w say'},r.line),
    r.wins?h('div',{class:'wins','aria-label':`${beaten?r.wins:row0} of ${r.wins} wins`},Array.from({length:r.wins},(_,i)=>h('i',{class:beaten||i<row0?'on':''},picto('check'))),h('span',{},beaten?`You did it. ${r.name} has nothing left to lose.`:`Win ${r.wins} times in a row. Lose or leave once and you start again.`)):null,
    h('div',{class:'duel'},h('div',{},h('div',{class:'limit num'},String(pace(racePace(mine)))),h('b',{},myCar().name),h('span',{},'You')),h('div',{class:'vs'},paceUnit(),h('small',{},'with nitro')),h('div',{},h('div',{class:'limit num'},String(pace(rivalPace(r)))),h('b',{},c.name),h('span',{},r.name))),
    h('ul',{class:'facts'},[[ic,how],['w'+r.world,r.wins?'All 8 skies':WORLDS[r.world].name],['goal',`${km} km`]].map(([i,t])=>h('li',{},picto(i),t))),
    h('p',{},edge>5?`Your ${myCar().name} is quick enough. Stay clear of traffic.`:edge>-4?`An even match. Save your ${myCar().ev?'boost':'nitro'} for the end.`:`Your ${myCar().name} is slower. Tune the engine or bring a faster car.`),h('p',{class:'dim'},beaten?`You have beaten ${r.name}.`:`${lg.name}${r.wins?'':' league'}. Prize: ${num(r.prize)} coins${r.wins?' and the Aphelion':''}.`),
    h('button',{class:'trophy',onclick:press(()=>{U.look=PRIZE;go('market')})},picture(CAR[PRIZE],newCfg(CAR[PRIZE])),h('div',{},h('b',{},Save.own[PRIZE]?'You own the Aphelion':`Only ${BOSS.name} has an Aphelion`),h('span',{},`${done} of ${need} rivals beaten. Beat them all, then take it from ${BOSS.name}. No money can buy it.`)))),
    h('div',{class:'foot'},h('button',{class:'cta',disabled:!!lock,onclick:press(()=>start({mode:'rival',rival:r.id}))},lock?[picto('lock'),lock.startsWith('Level')?'Opens at l'+lock.slice(1):lock+' first']:`Race ${r.name}`))];
}

/* ---------- leaderboard ---------- */
/* guest build has no sign-in, so the Leaderboard shows your own best drives, kept on this device */
function myRecords(){
  const r=Save.rec||{},t=Save.dl.day==today()?Save.dl.best:0,none='None yet';
  const rows=[['endless','Best run',Save.best?num(Save.best):none],['twoway','Two-way',r.twoway?num(r.twoway):none],['trial','Time trial',r.trial?(r.trial/1000).toFixed(2)+' km':none],['drift','Best drift',r.drift?num(r.drift):none],['jump','Longest jump',r.jump?(r.jump/10).toFixed(1)+' m':none],['daily','Today',t?num(t):none],['licence','Level',String(level())]];
  return [h('div',{class:'body'},h('p',{class:'dim',style:'margin-bottom:16px'},'Your best drives, saved on this device.'),h('ul',{class:'deeds'},rows.map(([ic,label,v])=>h('li',{},picto(ic),h('span',{},label),h('b',{},v)))))];
}
function boardPage(){
  if(!Account.active)return myRecords();
  if(window.APP)return APP.board();
  const tab=U.board,rows=Board.rows.map(r=>({...r,v:tab=='s'?r.s:tab=='t'?r.t:r.d==today()?r.ds:0})).filter(r=>r.v>0).sort((a,b)=>b.v-a.v).slice(0,50),fmt=v=>tab=='t'?(v/1000).toFixed(2)+' km':num(v);
  const plate=(n,t)=>h('div',{class:'plate-no'},h('i',{},n),t);
  const list=Board.state=='wait'?h('p',{class:'dim'},'Loading the board…'):Board.state=='slow'?h('p',{class:'dim'},'The board is taking a while to answer. It will appear here when it does.'):Board.state=='off'?h('p',{class:'dim'},'The leaderboard needs you to be signed in to Claude. Your own scores are still saved here.'):
    rows.length?h('ol',{class:'ranks'},rows.map((r,i)=>h('li',{class:r.id==Me.id?'me':''},plate(String(i+1),h('strong',{},r.n)),h('em',{},fmt(r.v),h('small',{},`${r.c}, level ${r.l}`))))):h('p',{class:'dim'},'No scores here yet. Be the first.');
  const signed=Board.state=='ok',join=!signed?null:Save.nick?h('div',{class:'join'},h('p',{class:'dim'},Board.no?'You can read this board but not post to it. The owner can invite you as a contributor or editor.':`Your plate reads ${Save.nick}. New best scores are posted after each run.`),h('button',{class:'plain',onclick:press(leaveBoard)},'Hand in my plate')):
    h('form',{class:'join',onsubmit:e=>{e.preventDefault();const v=el('nick').value.trim().slice(0,14);if(!v)return;Save.nick=v;keep(1);postScore();paint()}},h('h3',{},h('label',{for:'nick'},'Choose your number plate to join')),h('div',{},plate('8',h('input',{id:'nick',maxlength:14,autocomplete:'off',placeholder:'Nickname'})),h('button',{class:'cta'},'Join')),h('p',{class:'dim'},'Your nickname, car, level and best scores will be visible to everyone who can open this game.'));
  return [h('div',{class:'body'},h('div',{class:'seg',role:'tablist',style:'margin-bottom:18px'},[['s','Best run'],['t','Time trial'],['d','Today']].map(([k,t])=>h('button',{role:'tab','aria-selected':String(tab==k),class:tab==k?'on':'',onclick:press(()=>{U.board=k;paint()})},t))),list,join)];
}

/* ---------- settings: the car's own controls ---------- */
function slider(id,ic,title,k,lo,hi,step,fmt,after){
  const out=h('output',{for:id},fmt(Save.set[k])),road=h('div',{class:'road'},mini()),pos=()=>road.style.setProperty('--p',(Save.set[k]-lo)/(hi-lo));pos();
  road.append(h('input',{type:'range',id,min:lo,max:hi,step,value:Save.set[k],oninput:e=>{Save.set[k]=+e.target.value;out.textContent=fmt(Save.set[k]);pos();after?.()},onchange:()=>{store();if(k=='sfx')Sound.coin(3)}}));
  return h('div',{class:'lane'},picto(ic),h('label',{for:id},title),out,road);
}
const flip=(ic,title,text,k,after)=>h('button',{class:'flip',role:'switch','aria-checked':String(!!Save.set[k]),onclick:press(()=>{Save.set[k]=Save.set[k]?0:1;store();after?.();paint()})},picto(ic),h('span',{},title,text&&h('small',{},text)),h('u',{},Save.set[k]?'On':'Off'));
/* small drawings of a phone being held each way */
function steerPic(k){
  const road='<path d="M0 0H90V100H0z" fill="#2f7f9e"/><path d="M0 34H90V100H0z" fill="#59626d"/><path d="M36 34H54L104 100H-14z" fill="#3a3e46"/><path d="M42.500 34H43.500L30 100H25zM47.500 34H46.500L60 100H65z" fill="#f5f4ef" opacity=".8"/><circle cx="62" cy="17" r="6" fill="#ffe08a"/>',car='<g transform="translate(45 63)"><rect x="-9" y="-11" width="18" height="17" rx="4" fill="#ffcb05"/><path d="M-6 -8h12l1.500 6h-15z" fill="#1c2733"/><path d="M-8 1h4v2.500h-4zM4 1h4v2.500h-4z" fill="#d6261c"/><rect x="-9" y="5" width="5" height="4" fill="#111"/><rect x="4" y="5" width="5" height="4" fill="#111"/></g>';
  const art={buttons:road+car+'<g fill="#ffcb05"><rect x="5" y="72" width="22" height="22" rx="5"/><rect x="63" y="72" width="22" height="22" rx="5"/></g><path d="M20 77v12l-9-6zM70 77v12l9-6z" fill="#14171c"/>',
    swipe:road+car+'<path d="M16 88h58" stroke="#ffcb05" stroke-width="4"/><path d="M18 80L6 88l12 8zM72 80l12 8-12 8z" fill="#ffcb05"/><circle cx="45" cy="88" r="9" fill="#fff"/><circle cx="45" cy="88" r="5" fill="#ffcb05"/>',
    tilt:`<path d="M0 0H90V100H0z" fill="#1b1d21"/><g transform="rotate(-15 45 50) translate(17 8) scale(.62 .84)"><rect x="-4" y="-4" width="98" height="108" rx="9" fill="#f5f4ef"/><g>${road+car}</g></g><path d="M11 30Q4 46 9 62M79 38Q86 54 81 70" stroke="#ffcb05" stroke-width="4" fill="none"/><path d="M3 60L11 71L16 58zM87 40L79 29L74 42z" fill="#ffcb05"/>`}[k];
  return svg(art,'0 0 90 100');
}
const trio=(list,cur,pick2,pic)=>h('div',{class:'trio'},list.map(([v,t])=>h('button',{class:'pickt'+(v===cur?' on':''),'aria-pressed':String(v===cur),onclick:press(()=>pick2(v))},pic(v),t)));
let tiltNote='';
async function setSteer(v){
  tiltNote='';
  if(v=='tilt'){tiltNote='Checking the motion sensor…';paint();if(!await askTilt()){tiltNote='Tilt is not available here. It works when you open the game in your phone’s web browser, not inside the Claude app. If you were just asked for permission, allow it and choose Tilt again.';paint();return}tiltNote='Hold the phone sideways. Level is straight ahead.'}
  Save.set.steer=v;store();paint();
}
/* the radio plays while you choose, and goes quiet again when you leave */
let preview=null,quiet=0;const stopPreview=()=>{preview=null;clearTimeout(quiet)};
function radio(){
  const s=Save.set,mix=s.radio==='mix',road=mix||STATIONS[s.radio]==null,here=mode=='pause'&&G?worldAt(G.z):startWorld(),w=road?here:s.radio,X=v=>(v-86.5)/23,w0=mix?tuned('mix'):here,f=STATIONS[road?w0:w],list=['road',...Object.keys(STATIONS).sort((a,b)=>STATIONS[a][0]-STATIONS[b][0]).map(k=>+k==k?+k:k),'mix'],cur=list.indexOf(mix?'mix':road?'road':w);
  const set=v=>{s.radio=v;store();const n=tuned(v,here);preview=n;clearTimeout(quiet);quiet=setTimeout(()=>preview=null,14000);paint()};
  let marks='';for(let v=87;v<=109;v+=.5)marks+=`<path d="M${(4+92*X(v))*3} ${v%1?56:v%4==0?46:51}V66" stroke="#e8c98a" stroke-width="${v%4==0?1.6:1}" opacity="${v%4==0?.95:.5}"/>`;
  const dial=h('div',{class:'dial',style:`--p:${X(f[0])}`});dial.innerHTML=`<svg viewBox="0 0 300 66" preserveAspectRatio="none" aria-hidden="true">${marks}</svg>`;
  for(const v of[88,92,96,100,104,108])dial.append(h('span',{style:`position:absolute;top:24px;left:${4+92*X(v)}%;transform:translateX(-50%);font-size:14px;font-weight:700;color:#e8c98a`},String(v)));
  for(const q of ORDER){const e=EIGHT.find(e=>e[0]==q);dial.append(h('span',{style:`position:absolute;top:6px;left:${4+92*X(STATIONS[q][0])}%;width:9px;height:13px;margin-left:-4.500px;border-radius:2px;background:${e[1]}`}))}
  for(const q of EXTRA)dial.append(h('span',{style:`position:absolute;top:8px;left:${4+92*X(STATIONS[q][0])}%;width:9px;height:9px;margin-left:-4.500px;border-radius:50%;background:#f5e6c8`}));
  dial.append(h('i'));
  return h('div',{class:'radio'},dial,h('div',{class:'tune'},h('button',{class:'sq','aria-label':'Previous station',onclick:()=>set(list[(cur-1+list.length)%list.length])},picto('go')),h('div',{'aria-live':'polite'},h('b',{},mix?'Mix':road?'Follow the road':`${f[1]} ${f[0].toFixed(1)}`),h('span',{},road?`Now: ${f[1]} ${f[0].toFixed(1)}`:f[2]||`From the ${WORLDS[w].name.toLowerCase()}`)),h('button',{class:'sq','aria-label':'Next station',onclick:()=>set(list[(cur+1)%list.length])},picto('go'))));
}
/* real pictures of your car on the road, one from each camera */
const camPics={key:'',done:{}};
function camPic(k){const c=h('canvas',{width:180,height:200});const im=camPics.done[k];if(im)c.getContext('2d').drawImage(im,0,0,180,200);c.dataset.cam=k;return c}
function shootCams(){
  if(U.view!='settings')return false;const key=Save.cur+JSON.stringify(myCfg().paint)+startWorld();if(camPics.key!=key){camPics.key=key;camPics.done={}}
  const k=Object.keys(CAMS).find(k=>!camPics.done[k]);if(!k)return false;
  const im=filmPreview(k,270,300);camPics.done[k]=im;for(const c of document.querySelectorAll(`canvas[data-cam="${k}"]`))c.getContext('2d').drawImage(im,0,0,180,200);return true;
}
/* guest build: let a player set the name shown on their licence and to people they race with */
function nameBox(){
  return h('section',{},h('h3',{},'Your name'),h('div',{class:'plate-no',style:'max-width:280px'},h('i',{},'8'),h('input',{id:'myname',maxlength:14,value:Save.nick||'',placeholder:'Your name',autocomplete:'off','aria-label':'Your name',oninput:e=>{Save.nick=e.target.value.slice(0,14)},onchange:e=>{Save.nick=e.target.value.trim().slice(0,14);keep(1);paint()}})),h('p',{class:'dim note'},'Shown on your licence and to people you race with.'));
}
function settingsPage(){
  const s=Save.set,pct=v=>v?Math.round(v*100)+'%':'Off';
  return [h('div',{class:'body'},h('div',{class:'cols'},
    !Account.active?nameBox():null,
    KeyHelp.on?h('section',{},h('h3',{},'Keys'),KeyHelp.list(true)):h('section',{},h('h3',{},'Steering'),trio([['buttons','Buttons'],['swipe','Swipe'],['tilt','Tilt']],s.steer,setSteer,steerPic),h('p',{class:'dim note',role:'status'},tiltNote||{buttons:'Hold the arrows on either side.',swipe:'Slide a finger left or right anywhere on the road.',tilt:'Tilt the phone like a steering wheel.'}[s.steer])),
    slider('sens','settings','Steering sensitivity','sens',.6,1.5,.05,v=>v.toFixed(2)+'×'),
    h('section',{},h('h3',{},'Camera'),trio(Object.entries(CAMS).map(([k,c])=>[k,c.name]),s.cam,v=>{s.cam=v;store();paint()},camPic)),
    h('section',{},h('h3',{},'Radio'),radio(),slider('music','music','Music volume','music',0,1,.05,pct,()=>Sound.levels()),slider('sfx','sound','Engine and effects','sfx',0,1,.05,pct,()=>Sound.levels())),
    h('section',{},h('h3',{},'Speedometer'),h('div',{class:'limits'},[['km','km/h'],['mi','mph']].map(([v,t])=>h('button',{class:s.unit==v?'on':'','aria-pressed':String(s.unit==v),onclick:press(()=>{s.unit=v;store();paint()})},h('i',{},t))))),
    h('section',{},h('h3',{},'Feel'),flip('shake','Camera shake','When you crash or trade paint','shake'),flip('buzz','Vibration','On phones that support it','buzz',()=>buzz(60)),flip('again','Crash replay','Your last crash again, in slow motion','replay'),flip('star','Holiday looks','Snow at Christmas, pumpkins at Halloween','holi',()=>{Holiday.dress();U.dirty=3})),
    h('section',{},h('h3',{},'Graphics'),h('div',{class:'seg'},[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']].map(([v,t])=>h('button',{class:s.gfx==v?'on':'','aria-pressed':String(s.gfx==v),onclick:press(()=>{s.gfx=v;store();setGraphics();paint()})},t))),h('p',{class:'dim note'},{low:'Smoothest. Nearly as sharp, with fewer effects.',medium:'Balanced. Right for most phones.',high:'Sharper, with every effect.',ultra:'As sharp as your screen can show. For fast phones.'}[s.gfx])),h('section',{},codeLink(),mode=='pause'?null:lessonLink()),Account.settings()))];
}

/* ================= START UP ================= */
function on3D(){if(Studio.ok)return;if(!Models.done){Models.load().then(()=>{Models.done=1;on3D()});return}if(Studio.init(el('stage'))){el('wait').hidden=true;Studio.drag(el('hall'));if(U.view!='race')paint();Title.done('car')}else no3D()}
function no3D(){if(!Studio.ok){el('wait').hidden=true;U.flat=true;U.dirty=2;Title.done('car')}}
el('back').append(picto('back'));el('toSettings').append(picto('gear'));el('prev').append(picto('go'));el('next').append(picto('go'));
el('prev').onclick=()=>swapCar(-1);el('next').onclick=()=>swapCar(1);el('toSettings').onclick=press(()=>go('settings'));el('lv').onclick=press(()=>go('licence'));el('back').onclick=goBack;
el('shell').addEventListener('keydown',e=>{if(e.key=='Escape'&&U.view!='home'&&U.view!='race'){e.stopPropagation();goBack()}});
/* a little tarmac grain, painted once */
{const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');for(let i=0;i<1500;i++){q.fillStyle=Math.random()>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.13)';q.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*1.4,1+Math.random()*1.2)}document.documentElement.style.setProperty('--grain',`url(${c.toDataURL()})`)}
freshMissions();
