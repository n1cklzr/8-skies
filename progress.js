/* PROGRESS: everything that is saved, plus the rules for prices, unlocks, missions, daily rewards and rivals. */
'use strict';
const el=id=>document.getElementById(id),$=el;
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props)k=='class'?e.className=props[k]:k=='style'?e.style.cssText=props[k]:k.startsWith('on')?e[k]=props[k]:props[k]!=null&&props[k]!==false&&e.setAttribute(k,props[k]===true?'':props[k]);e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e};
const num=n=>Math.floor(n).toLocaleString('en');
const coin=()=>h('i',{class:'coin','aria-hidden':'true'});
const oneOf=a=>a[Math.floor(Math.random()*a.length)];

/* worlds by number, in the order the road visits them */
const ORDER=[COAST,BRIDGE,HARBOUR,CITY,DESERT,SNOW,JUNGLE,CANYON];
const WORLD_LEVEL={[JUNGLE]:3,[DESERT]:5,[HARBOUR]:7};
/* one lap is one day: the time on the clock in the middle of each world */
const HOUR={[COAST]:15,[BRIDGE]:19.5,[HARBOUR]:22,[CITY]:24,[DESERT]:27,[SNOW]:30.5,[JUNGLE]:33,[CANYON]:36};
const clockText=t=>{t=((t%24)+24)%24;const h=Math.floor(t),m=Math.floor((t-h)*60);return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`};
/* what is on the radio: one station broadcasts from each world */
const STATIONS={[COAST]:[88.1,'Salt and Sun'],[BRIDGE]:[91.4,'Golden Hour'],[HARBOUR]:[94.7,'Neon Rain'],[CITY]:[97.2,'After Midnight'],[DESERT]:[99.9,'Long Signal'],[SNOW]:[102.3,'First Light'],[JUNGLE]:[105,'Green Noise'],[CANYON]:[107.7,'High Noon']};

/* ================= PRICES AND PARTS: change these to tune the economy ================= */
const UPGRADES=[
  {id:'eng',name:'Engine',ev:'Motor',give:{top:3,acc:4},parts:['Sport tune','Hot cams','Forged internals','Race engine'],evParts:['Software unlock','High-flow inverter','Rewound motor','Race motor']},
  {id:'tur',name:'Turbo',ev:'Battery',give:{acc:5,top:1},parts:['Bigger intercooler','Sport turbo','Twin turbo','Race turbo'],evParts:['Cooling loop','High-output cells','Race pack','Solid-state pack']},
  {id:'aer',name:'Aerodynamics',give:{top:2,han:3},parts:['Splitter and skirts','Deep diffuser','Canards','Full race kit']},
  {id:'tyr',name:'Tyres',give:{han:5},parts:['Sport','Track day','Semi-slick','Slick']},
  {id:'brk',name:'Brakes',give:{brk:7},parts:['Sport pads','Big discs','Six-piston','Carbon ceramic']},
  {id:'wgt',name:'Weight',give:{acc:2,han:2,brk:2},parts:['Bucket seats','Light glass','Carbon panels','Bare shell']},
  {id:'nos',name:'Nitro',ev:'Boost cells',give:{nos:8},parts:['Bigger bottle','Twin bottles','Cold shot','Race system'],evParts:['Extra capacitor','Twin capacitors','Super cooler','Race system']}
];
const PART_LEVEL=[1,3,7,12];                               /* driver level needed for each of the four stages */
const STEP=[1,1.7,2.8,4.5],upPrice=(c,l)=>Math.round(Math.max(150,(c.prize?230000:c.price)*.055)*STEP[l]/10)*10;
const FINISHES=[['gloss','Gloss',0],['metal','Metallic',300],['matte','Matte',700],['pearl','Pearl',900],['chrome','Mirror chrome',4000]];
const STRIPES=[['none','None',0],['twin','Twin stripes',200],['center','Centre stripe',200],['side','Side stripe',250],['number','Race number',350]];
const DROPS=[[0,'Factory',0],[1,'Lowered',300],[2,'Slammed',600]];
const TINTS=[[0,'Smoked',0],[1,'Blackout',200],[2,'Amber',350],[3,'Ice blue',350]];
const GLOWS=[['','None',0],['#28d7ff','Ice',500],['#ff3d7f','Pink',500],['#8dff4a','Lime',500],['#ffb52e','Amber',500],['#9a5bff','Violet',500]];
const FLAMES=[['#ffd46b','Gold',0],['#53c8ff','Blue',400],['#ff6fc4','Pink',400],['#8dff6a','Green',400]];
const COLORS=['#ffffff','#c9d1d6','#6c7680','#2a2d33','#0f1115','#d7263d','#8e1b2b','#f2643d','#f0a020','#f2c230','#b9d532','#1f7a4d','#0f4a3c','#8fd3c8','#1fb7d6','#2c5fa8','#16264f','#6336d6','#d46bb0','#c7a777','#6b4630'];
const RIMCOLS=['#c9ced5','#6f757d','#17191d','#ffffff','#c79a4b','#a8632f','#d7263d','#2c5fa8'],CALS=['#d8232a','#f2c230','#17191d','#2c7fd8','#4fb648','#f2643d','#ffffff'];
const STATS=[['top','Top speed'],['acc','Acceleration'],['han','Handling'],['brk','Brakes'],['nos','Nitro']];

/* ================= RIVALS: one waits in every world ================= */
const RIVALS=[
  {id:'marina',name:'Marina',world:COAST,car:'dart',paint:'#1fb7d6',stripe:'twin',speed:41,prize:450,line:'Grew up beside this road and knows every bend by its beach bar.'},
  {id:'dusk',name:'Captain Dusk',world:BRIDGE,car:'yoru',paint:'#f2643d',stripe:'side',speed:45,prize:700,line:'Only races when the sun touches the water.'},
  {id:'moss',name:'Moss',world:JUNGLE,car:'mesa',paint:'#1f7a4d',stripe:'none',speed:48,prize:1000,line:'Says roads are just rivers that dried out.'},
  {id:'frost',name:'Ada Frost',world:SNOW,car:'meister',paint:'#ffffff',stripe:'center',speed:52,prize:1500,line:'Has never once touched the brakes on ice.'},
  {id:'coyote',name:'Coyote Jo',world:DESERT,car:'bison',paint:'#c7a777',stripe:'twin',speed:56,prize:2100,line:'Fills up at the last pump before nowhere.'},
  {id:'velvet',name:'Duke Velvet',world:CITY,car:'blitz',paint:'#6336d6',stripe:'none',speed:60,prize:2900,line:'Owns the night, or at least the parking garage.'},
  {id:'kai',name:'Neon Kai',world:HARBOUR,car:'arc',paint:'#ff4fa3',stripe:'side',speed:64,prize:3900,line:'Silent motor, loud everything else.'},
  {id:'baroness',name:'The Baroness',world:CANYON,car:'stiletto',paint:'#8e1b2b',stripe:'center',speed:69,prize:5600,line:'Unbeaten. Would like a word with you.'}
];
for(const r of RIVALS)r.speed*=1.15;
const PRIZE='aphelion';

/* ================= WAYS TO PLAY ================= */
const MODES={
  endless:{name:'Endless',icon:'endless',text:'Three lives. Earn coins and outrun the police.',lives:3,cops:1,pay:1},
  trial:{name:'Time trial',icon:'trial',text:'Beat the clock. Every checkpoint buys more time.',lives:0,cops:0,pay:.6,ready:1},
  twoway:{name:'Two-way',icon:'twoway',text:'Traffic comes at you on the left. Double coins.',lives:3,cops:1,pay:2},
  relax:{name:'Relaxed',icon:'relax',text:'No crashes and no police. Half coins.',lives:0,cops:0,pay:.5},
  daily:{name:'Daily challenge',icon:'daily',text:'Same car, road and weather for everyone today.',lives:3,cops:1,pay:1},
  friends:{name:'Friends race',icon:'friends',text:'Your friends, live. First to the line wins.',lives:0,cops:0,pay:.6,ready:1},
  rival:{name:'Rival race',icon:'rival',text:'First to the line wins.',lives:0,cops:0,pay:.6,ready:1}
};

/* ================= SAVED PROGRESS ================= */
const newCfg=c=>({paint:c.paint,fin:'gloss',rim:c.rims,rimC:c.cfg?.rimC||'#c9ced5',cal:c.cfg?.cal||'#d8232a',wing:'stock',drop:0,tint:0,glow:'',stripe:c.cfg?.stripe||'none',stripeC:c.cfg?.stripeC||'#ffffff',fire:'#ffd46b',up:{},has:{}});
const Save={coins:0,best:0,pending:0,cur:'pip',own:{},gt:0,xp:null,eco:0,miss:[],dl:{last:'',n:0,done:'',day:'',best:0},riv:{},st:{},rec:{},nick:'',mode:'endless',from:0,
  set:{steer:'buttons',sens:1,sfx:.9,music:.7,gfx:'medium',cam:'far',radio:'road',unit:'km',shake:1,buzz:1}};
const early=(best,cars,coins)=>Math.min(6000,Math.round(best/40+120*Math.max(0,cars-1)+Math.max(0,coins)/60));   /* driver level for people who played before levels existed */
{let old={};try{old=JSON.parse(localStorage.getItem('skiesSave3')||'{}');for(const k of['coastSave','coastBest','coastMute','skiesSave2'])localStorage.removeItem(k)}catch{}   /* everybody started again from nothing with this version; saves from before it are thrown away */
 for(const k in Save)if(old[k]!=null)Save[k]=k=='best'?Math.max(old[k],Save[k]):k=='set'||k=='dl'?{...Save[k],...old[k]}:old[k];}
function tidy(){
  if(!Save.own.pip)Save.own.pip=newCfg(CAR.pip);
  for(const id in Save.own){if(!CAR[id]){delete Save.own[id];continue}Save.own[id]={...newCfg(CAR[id]),...Save.own[id]}}
  if(!Save.own[Save.cur])Save.cur='pip';if(!MODES[Save.mode]||['daily','rival','friends'].includes(Save.mode))Save.mode='endless';
}
tidy();if(Save.xp==null)Save.xp=early(Save.best,Object.keys(Save.own).length,Save.coins);

/* ---- driver level ---- */
const needFor=l=>320+190*(l-1);                            /* XP from level l to the next */
function levelOf(xp){let l=1;while(l<60&&xp>=needFor(l)){xp-=needFor(l);l++}return {l,xp,need:needFor(l)}}
/* levels used to come quicker. Older progress is carried over so that nobody's level goes down */
/* saves made with an older, quicker scale keep their level: eco says which scale a save's XP is in */
function carryXp(xp,eco){if(eco>=3)return xp;const old=n=>eco==2?220+115*(n-1):150+75*(n-1);let l=1;while(l<60&&xp>=old(l)){xp-=old(l);l++}let t=0;for(let i=1;i<l;i++)t+=needFor(i);return Math.round(t+Math.min(1,xp/old(l))*(needFor(l)-1))}
if(!(Save.eco>=3)){Save.xp=carryXp(Save.xp,Save.eco);Save.eco=3}
const level=()=>levelOf(Save.xp).l;
const carLocked=c=>!Save.own[c.id]&&level()<c.lvl;
const worldOpen=w=>level()>=(WORLD_LEVEL[w]||1);
const openWorlds=()=>ORDER.filter(worldOpen);
/* the open world whose time of day is closest to the clock on your wall */
function worldNow(){const d=new Date(),t=d.getHours()+d.getMinutes()/60,away=w=>{const x=Math.abs(HOUR[w]%24-t);return Math.min(x,24-x)};return openWorlds().sort((a,b)=>away(a)-away(b))[0]}
const startWorld=()=>Save.from==-1?worldNow():worldOpen(Save.from)?Save.from:COAST;
function unlocksAt(l){
  const a=[];for(const w in WORLD_LEVEL)if(WORLD_LEVEL[w]==l)a.push(`New world: ${WORLDS[w].name}`);
  const c=CARS.filter(c=>c.lvl==l&&!c.prize&&l>1&&!Save.own[c.id]);if(c.length)a.push(`In the market: ${c.map(c=>c.name).join(' and ')}`);
  if(l==PART_LEVEL[2])a.push('Stage 3 parts');if(l==PART_LEVEL[3])a.push('Race parts');return a;
}
/* adds XP; onLevel is told about every level gained */
let onLevel=()=>{};
function addXp(n){
  const a=levelOf(Save.xp);Save.xp+=Math.round(n);const b=levelOf(Save.xp),news=[];let gift=0;
  for(let l=a.l+1;l<=b.l;l++){gift+=60+20*l;news.push(...unlocksAt(l))}
  if(gift)addCoins(gift);if(b.l>a.l)onLevel(b.l,news,gift);return Math.round(n);
}

/* ---- missions: three at a time ---- */
const times=(n,a)=>n==1?a+' once':`${a} ${n} times`;
const MISSIONS={
  close:{t:n=>`Make ${n} close passes`,n:[15,30,60]},needle:{t:n=>`Split two cars ${n} times`,n:[3,6,12]},dodge:{t:n=>`Pull off ${n} last second dodges`,n:[3,6,12]},
  sling:{t:n=>`Slingshot out of ${n} slipstreams`,n:[2,5,10]},truck:{t:n=>`Squeeze past ${n} trucks or buses`,n:[3,6,12]},cam:{t:n=>`Set off ${n} speed cameras`,n:[3,6,10]},
  line:{t:n=>`Collect ${n} perfect coin lines`,n:[2,5,9]},km:{t:n=>`Drive ${n} km in total`,n:[6,15,30]},wet:{t:n=>`Drive ${n} km in bad weather`,n:[2,4,8]},
  clean:{t:n=>`Drive ${n} km without a scratch`,n:[4,8,16]},escape:{t:n=>times(n,'Escape the police'),n:[1,3,5]},cop:{t:n=>`Wreck ${n} police cars`,n:[2,4,8]},
  block:{t:n=>`Get through ${n} roadblock${n>1?'s':''}`,n:[1,3,6]},power:{t:n=>`Pick up ${n} power-ups`,n:[4,8,15]},rival:{t:n=>n==1?'Beat a rival':`Beat ${n} rivals`,n:[1,1,2]},
  head:{t:n=>`Make ${n} head-on passes in Two-way`,n:[3,8,15]},upg:{t:n=>n==1?'Fit an upgrade':`Fit ${n} upgrades`,n:[1,2,3]},
  runkm:{run:1,t:n=>`Drive ${n} km in one run`,n:[3,5,8]},runcoins:{run:1,t:n=>`Earn ${num(n)} coins in one run`,n:[100,300,700]},mult:{run:1,t:n=>`Reach a ×${n} multiplier`,n:[3,4,5]},
  worlds:{run:1,t:n=>`Visit ${n} worlds in one run`,n:[3,4,5]},trial:{run:1,t:n=>`Reach ${n} checkpoints in one time trial`,n:[4,8,12]}
};
const MISSION_PAY=[[150,60],[300,120],[650,220]];
function newMission(skip=[]){
  const l=level(),tier=l<4?0:l<9?(Math.random()<.5?0:1):(Math.random()<.5?1:2),used=[...Save.miss.map(m=>m.ev),...skip];
  const ev=oneOf(Object.keys(MISSIONS).filter(k=>!used.includes(k)&&!(l<2&&['escape','cop','block','head','trial'].includes(k))));
  return {ev,tier,n:MISSIONS[ev].n[tier],p:0};
}
function freshMissions(){const gone=Save.miss.filter(m=>m.done||!MISSIONS[m.ev]).map(m=>m.ev);Save.miss=Save.miss.filter(m=>!m.done&&MISSIONS[m.ev]);while(Save.miss.length<3)Save.miss.push(newMission(gone))}
let onMission=()=>{};
function settle(m){m.done=1;const [c,x]=MISSION_PAY[m.tier];addCoins(c);addXp(x);m.c=c;m.x=x;Save.st.missions=(Save.st.missions||0)+1;onMission(m)}
/* tally counts things up over many runs; reach records the best value within a single run */
function tally(ev,n=1){Save.st[ev]=(Save.st[ev]||0)+n;for(const m of Save.miss)if(!m.done&&m.ev==ev&&!MISSIONS[ev]?.run){m.p+=n;if(m.p>=m.n)settle(m)}}
function reach(ev,v){for(const m of Save.miss)if(!m.done&&m.ev==ev&&v>m.p){m.p=v;if(v>=m.n)settle(m)}}

/* ---- daily reward and daily challenge ---- */
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const daysSince=a=>a?Math.round((new Date(today()+'T12:00')-new Date(a+'T12:00'))/864e5):99;
const GIFTS=[150,200,300,400,550,750,1500];
const giftReady=()=>daysSince(Save.dl.last)>=1;
const giftDay=()=>{const g=daysSince(Save.dl.last);return g<1?Save.dl.n:g==1?Save.dl.n+1:1};
function claimGift(){if(!giftReady())return 0;const n=giftDay(),c=GIFTS[(n-1)%7];Save.dl.n=n;Save.dl.last=today();addCoins(c);addXp(40);keep(1);return c}
function dice(text){let a=2166136261;for(const c of text){a^=c.charCodeAt(0);a=Math.imul(a,16777619)}return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function challenge(){
  const r=dice('coast road '+today()),any=a=>a[Math.floor(r()*a.length)],c=any(CARS.filter(c=>!c.prize)),world=any(ORDER),sky=any(['clear','rain','fog','storm']);
  const goal=any([{ev:'coins',n:Math.round(150*(1+c.bonus)/10)*10,u:'coins',t:n=>`Earn ${num(n)} coins`},{ev:'km',n:5,u:'km',t:n=>`Drive ${n} km`},{ev:'needle',n:3,u:'cars split',t:n=>`Split two cars ${n} times`},{ev:'close',n:15,u:'close passes',t:n=>`Make ${n} close passes`},{ev:'dodge',n:5,u:'dodges',t:n=>`Pull off ${n} last second dodges`},{ev:'escape',n:1,u:'police escape',t:()=>'Escape the police'},{ev:'mult',n:5,u:'multiplier',t:n=>`Reach a ×${n} multiplier`}]);
  return {car:c.id,world,sky,goal,text:goal.t(goal.n),coins:800,xp:250,done:Save.dl.done==today()};
}

/* ---- coins, saving, and the copy kept in your Claude account ---- */
function addCoins(n){Save.coins+=n;Save.pending+=n}
function spend(n){if(Save.coins<n)return false;addCoins(-n);return true}
let cloud=null,cloudBusy=false,Me={id:null,db:null};
const SHARED=['cur','own','xp','miss','dl','riv','st','rec','nick','mode','eco'];
const store=()=>{try{localStorage.setItem('skiesSave3',JSON.stringify(Save))}catch{}};
function keep(touch){if(touch)Save.gt=Date.now();store();for(const e of document.querySelectorAll('.wallet'))e.textContent=num(Math.max(0,Save.coins));push()}
async function push(){
  if(!cloud||cloudBusy)return;cloudBusy=true;
  try{for(let i=0;i<4&&(Save.pending||Save.best>cloud.best||Save.gt>cloud.gt);i++){
    const p=Save.pending,b=Math.max(Save.best,cloud.best),c=cloud.coins+p,gt=Math.max(Save.gt,cloud.gt),g=JSON.stringify(Object.fromEntries(SHARED.map(k=>[k,Save[k]])));
    await cloud.ref.set({coins:c,best:b,g,gt});cloud.coins=c;cloud.best=b;cloud.gt=gt;Save.pending-=p;store()}}catch{}
  cloudBusy=false;
}
/* ---- a save as a line of text, to carry it from one copy of the game to another ---- */
const saveSum=t=>{let a=7;for(let i=0;i<t.length;i++)a=(a*31+t.charCodeAt(i))>>>0;return a.toString(36)};
function saveCode(){const o={coins:Save.coins,best:Save.best,from:Save.from,set:Save.set};for(const k of SHARED)o[k]=Save[k];const t=btoa(unescape(encodeURIComponent(JSON.stringify(o))));return `8SKIES3.${saveSum(t)}.${t}`}
function readCode(text){
  try{const [,sum,t]=String(text).replace(/\s+/g,'').match(/8SKIES3\.([a-z0-9]+)\.([A-Za-z0-9+/=]+)/);if(saveSum(t)!=sum)return null;
    const o=JSON.parse(decodeURIComponent(escape(atob(t)))),out={};for(const k of [...SHARED,'coins','best','from','set'])if(o[k]!=null)out[k]=o[k];
    return out.own&&typeof out.own=='object'&&Number.isFinite(out.coins)&&Number.isFinite(out.xp)?out:null}catch{return null}
}
const use=async n=>{try{return await window.claude?.use?.(n)??null}catch{return null}};
(async()=>{try{
  const [db,user]=await Promise.all([use('db'),use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;Me={id,db};
  const ref=db.doc('data/users/'+id+'/save'),s=await ref.get();if(s.metadata?.fromCache)return;
  const d=s.exists?s.data():null;if(!d)Save.pending=Save.coins;
  let g=null;try{g=d?.g&&JSON.parse(d.g)}catch{}
  if(g){
    const newer=(+d.gt||0)>Save.gt,mine={...Save.own},had=Save.xp;
    if(newer)for(const k of SHARED)if(g[k]!=null&&k!='own')Save[k]=k=='dl'?{...Save.dl,...g.dl}:g[k];
    Save.own=newer?{...mine,...g.own}:{...g.own,...mine};
    {const x=g.xp??early(+d.best||0,Object.keys(g.own||{}).length,+d.coins||0);Save.xp=Math.max(had,carryXp(x,g.eco));Save.eco=3}Save.riv={...g.riv,...Save.riv};tidy();
    if(Object.keys(Save.own).length>Object.keys(g.own||{}).length||g.xp==null)Save.gt=Math.max(Save.gt,(+d.gt||0)+1);
  }
  cloud={ref,coins:+d?.coins||0,best:+d?.best||0,gt:+d?.gt||0};Save.coins=cloud.coins+Save.pending;Save.best=Math.max(Save.best,cloud.best);
  freshMissions();keep();if(U.view!='race')paint();
}catch{}})();

/* ================= LEADERBOARD: only people who choose a nickname appear ================= */
const Board={rows:[],state:'idle',stop:null,sent:''};
const clean=d=>({n:String(d?.n??'').slice(0,14)||'Driver',s:+d?.s||0,l:+d?.l||1,c:CAR[d?.c]?.name||'',t:+d?.t||0,d:String(d?.d??''),ds:+d?.ds||0});
async function openBoard(){
  if(Board.stop||Board.state=='wait')return;Board.state='wait';
  const db=Me.db||await use('db');if(!db){Board.state='off';refresh();return}
  const late=setTimeout(()=>{if(Board.state=='wait'){Board.state='slow';refresh()}},10000);
  Board.stop=db.collection('scores').orderBy('s','desc').limit(100).onSnapshot(s=>{clearTimeout(late);Board.rows=s.docs.map(x=>({id:x.id,...clean(x.data())}));Board.state='ok';refresh()},()=>{clearTimeout(late);Board.state='off';Board.stop=null;refresh()});
}
const refresh=()=>{if(U.view=='board')paint()};
async function postScore(){
  if(!Save.nick||!Me.db||!Me.id)return;
  const d={n:Save.nick,s:Math.floor(Save.best),l:level(),c:Save.cur,t:Math.round(Save.rec.trial||0),d:Save.dl.day,ds:Math.floor(Save.dl.day==today()?Save.dl.best:0)},k=JSON.stringify(d);
  if(k==Board.sent)return;Board.sent=k;
  try{await Me.db.doc('scores/'+Me.id).set(d);Board.no=false}catch(e){Board.sent='';if(e?.code=='invalid_argument'){Board.no=true;refresh()}}
}
async function leaveBoard(){Save.nick='';Board.sent='';keep(1);if(Me.db&&Me.id)try{await Me.db.doc('scores/'+Me.id).delete()}catch{}paint()}

/* ================= WHAT THE STATS MEAN ON THE ROAD ================= */
const SWIFT=1.15;                                         /* how much faster everything that races goes than in the first versions */
const KMH=4;                                            /* game speed to what the speedometer shows */
const pace=v=>Math.round(v*KMH*(Save.set.unit=='mi'?.6214:1)),paceUnit=()=>Save.set.unit=='mi'?'mph':'km/h';
function statsOf(c,cfg){const s={...c.stats};for(const u of UPGRADES)for(const k in u.give)s[k]+=u.give[k]*(cfg?.up?.[u.id]||0);return s}
const rating=s=>Math.round((s.top*1.3+s.acc*1.1+s.han+s.brk*.8+s.nos*.8)/5*10);
function driveOf(c,cfg){const s=statsOf(c,cfg);return {top:(42+s.top*.3)*SWIFT,acc:(7+s.acc*.15)*SWIFT,lat:7.1+s.han*.048,quick:7+s.han*.08,brk:22+s.brk*.22,boost:(18+s.nos*.11)*SWIFT,drain:.42-s.nos*.0018,w:c.W*.94,l:c.L,bonus:1+c.bonus,ev:c.ev}}
const myCar=()=>CAR[Save.cur],myCfg=()=>Save.own[Save.cur];
