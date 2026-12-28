/* PROGRESS: everything that is saved, plus the rules for prices, unlocks, missions, daily rewards and rivals. */
'use strict';
const el=id=>document.getElementById(id),$=el;
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props)k=='class'?e.className=props[k]:k=='style'?e.style.cssText=props[k]:k.startsWith('on')?e[k]=props[k]:props[k]!=null&&props[k]!==false&&e.setAttribute(k,props[k]===true?'':props[k]);e.append(...kids.flat(3).filter(x=>x!=null&&x!==false));return e};
const num=n=>{n=Math.floor(n);return n>-1000&&n<1000?String(n):n.toLocaleString('en')};
const coin=()=>h('i',{class:'coin','aria-hidden':'true'});
const oneOf=a=>a[Math.floor(Math.random()*a.length)];

/* worlds by number, in the order the road visits them */
const ORDER=[COAST,BRIDGE,HARBOUR,CITY,DESERT,SNOW,JUNGLE,CANYON];
const WORLD_LEVEL={[JUNGLE]:3,[DESERT]:6,[HARBOUR]:9};
/* one lap is one day: the time on the clock in the middle of each world */
const HOUR={[COAST]:15,[BRIDGE]:19.5,[HARBOUR]:22,[CITY]:24,[DESERT]:27,[SNOW]:30.5,[JUNGLE]:33,[CANYON]:36};
const clockText=t=>{t=((t%24)+24)%24;const h=Math.floor(t),m=Math.floor((t-h)*60);return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`};
/* what is on the radio: one station broadcasts from each world */
const STATIONS={[COAST]:[88.1,'Salt and Sun'],[BRIDGE]:[91.4,'Golden Hour'],[HARBOUR]:[94.7,'Neon Rain'],[CITY]:[97.2,'After Midnight'],[DESERT]:[99.9,'Long Signal'],[SNOW]:[102.3,'First Light'],[JUNGLE]:[105,'Green Noise'],[CANYON]:[107.7,'High Noon'],
  synth:[89.7,'Chrome Horizon','Synthwave'],surf:[92.9,'Big Wave Radio','Surf rock'],lofi:[96,'Slow Lane','Lo-fi'],latin:[98.6,'Calle Ocho','Latin'],house:[101.1,'Club 101','House'],dnb:[103.7,'Overtake','Drum and bass'],drift:[106.4,'Sideways','Drift phonk']};
/* stations that belong to no world: you can only choose them yourself */
const EXTRA=['synth','surf','lofi','latin','house','dnb','drift'];
/* which station plays, given what was chosen and the world you are in. A mix changes station every minute and a half */
const tuned=(r,w)=>r==='mix'?(l=>l[(Math.floor(Date.now()/90000)*7)%l.length])([...EXTRA,...ORDER]):STATIONS[r]?r:w;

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
const PART_LEVEL=[1,5,10,16];                              /* driver level needed for each of the four stages */
const STEP=[1,1.7,2.8,4.5],upPrice=(c,l)=>Math.round(Math.max(150,(c.prize?2000000:c.price)*.045)*STEP[l]/10)*10;
const FINISHES=[['gloss','Gloss',0],['metal','Metallic',1500],['matte','Matte',3000],['pearl','Pearl',5000],['chrome','Mirror chrome',25000]];
const STRIPES=[['none','None',0],['twin','Twin stripes',800],['center','Centre stripe',800],['side','Side stripe',1000],['number','Race number',1500]];
const DROPS=[[0,'Factory',0],[1,'Lowered',1200],[2,'Slammed',2500]];
const TINTS=[[0,'Smoked',0],[1,'Blackout',800],[2,'Amber',1500],[3,'Ice blue',1500]];
const GLOWS=[['','None',0],['#28d7ff','Ice',3000],['#ff3d7f','Pink',3000],['#8dff4a','Lime',3000],['#ffb52e','Amber',3000],['#9a5bff','Violet',3000]];
const FLAMES=[['#ffd46b','Gold',0],['#53c8ff','Blue',2000],['#ff6fc4','Pink',2000],['#8dff6a','Green',2000]];
const COLORS=['#ffffff','#c9d1d6','#6c7680','#2a2d33','#0f1115','#d7263d','#8e1b2b','#f2643d','#f0a020','#f2c230','#b9d532','#1f7a4d','#0f4a3c','#8fd3c8','#1fb7d6','#2c5fa8','#16264f','#6336d6','#d46bb0','#c7a777','#6b4630'];
const RIMCOLS=['#c9ced5','#6f757d','#33363d','#17191d','#ffffff','#c79a4b','#a8632f','#d7263d','#2c5fa8'],CALS=['#d8232a','#f2c230','#17191d','#2c7fd8','#4fb648','#f2643d','#ffffff'];
const STATS=[['top','Top speed'],['acc','Acceleration'],['han','Handling'],['brk','Brakes'],['nos','Nitro']];

/* ================= RIVALS: four leagues, three in every world, and one who has never lost ================= */
/* a league opens at a driver level, once everybody in the league before it is beaten. xp is for the first win */
const LEAGUES=[{name:'Rookie',lvl:1,xp:300},{name:'Street',lvl:5,xp:900},{name:'Pro',lvl:10,xp:2500},{name:'Elite',lvl:16,xp:6000},{name:'Final',lvl:25,xp:25000}];
/* how they drive. start: quick away, then fades. end: saves it for the last stretch. push: leans on you. nos: bursts of nitro */
const STYLES={even:['Steady','top'],start:['Fast start','up'],end:['Strong finish','goal'],push:['Pushes','crash'],nos:['Nitro bursts','nos']};
const RIVALS=[
  {id:'benny',lg:0,name:'Benny Beep',world:CITY,car:'pip',paint:'#d7263d',stripe:'number',style:'start',speed:47,dist:2400,prize:300,line:'Delivers pizza all night. Not one has ever arrived cold.'},
  {id:'marina',lg:0,name:'Marina',world:COAST,car:'dart',paint:'#1fb7d6',stripe:'twin',style:'even',speed:49.5,dist:2400,prize:450,line:'Grew up beside this road and knows every bend by its beach bar.'},
  {id:'granny',lg:0,name:'Granny Gasket',world:CANYON,car:'nami',paint:'#d46bb0',stripe:'side',style:'end',speed:53,dist:2400,prize:700,line:'Eighty-one years old and late for bingo.'},
  {id:'dusk',lg:0,name:'Captain Dusk',world:BRIDGE,car:'yoru',paint:'#f2643d',stripe:'side',style:'even',speed:56,dist:2400,prize:1000,line:'Only races when the sun touches the water.'},
  {id:'frost',lg:0,name:'Ada Frost',world:SNOW,car:'meister',paint:'#ffffff',stripe:'center',style:'even',speed:59,dist:2400,prize:1500,line:'Has never once touched the brakes on ice.'},
  {id:'moss',lg:0,name:'Moss',world:JUNGLE,car:'mesa',paint:'#1f7a4d',stripe:'none',style:'push',speed:63,dist:2400,prize:2200,line:'Says roads are just rivers that dried out.'},
  {id:'otto',lg:1,name:'Otto Bahn',world:BRIDGE,car:'konsul',paint:'#c9d1d6',stripe:'none',style:'even',speed:70,dist:2400,prize:3000,line:'Thinks top speed is a warm-up.'},
  {id:'poppy',lg:1,name:'Poppy Pace',world:COAST,car:'dart',paint:'#f2c230',stripe:'number',style:'nos',speed:72,dist:2400,prize:4000,line:'Small car. Very large bottle of nitro.'},
  {id:'coyote',lg:1,name:'Coyote Jo',world:DESERT,car:'bison',paint:'#c7a777',stripe:'twin',style:'even',speed:74,dist:3000,prize:5000,line:'Fills up at the last pump before nowhere.'},
  {id:'tank',lg:1,name:'Tina Tank',world:SNOW,car:'fjell',paint:'#2a2d33',stripe:'side',style:'push',speed:75.5,dist:3000,prize:6500,line:'Drives a snow plough all week. Races as if she still is.'},
  {id:'velvet',lg:1,name:'Duke Velvet',world:CITY,car:'blitz',paint:'#6336d6',stripe:'none',style:'start',speed:77,dist:3000,prize:8000,line:'Owns the night, or at least the parking garage.'},
  {id:'kai',lg:1,name:'Neon Kai',world:HARBOUR,car:'arc',paint:'#ff4fa3',stripe:'side',style:'nos',speed:79,dist:3000,prize:10000,line:'Silent motor, loud everything else.'},
  {id:'fern',lg:2,name:'Fern Vapour',world:JUNGLE,car:'yoru',paint:'#8dc63f',stripe:'center',style:'end',speed:80.5,dist:3000,prize:13000,line:'You will not hear her coming. You will hear her leaving.'},
  {id:'monday',lg:2,name:'Mister Monday',world:CITY,car:'meister',paint:'#6c7680',stripe:'none',style:'push',speed:83,dist:3000,prize:16000,line:'Nine to five in an office. After that, nobody is safe.'},
  {id:'sirocco',lg:2,name:'Sirocco',world:DESERT,car:'regent',paint:'#f0a020',stripe:'none',style:'nos',speed:86,dist:3600,prize:20000,line:'Arrives with the sand and is gone before it lands.'},
  {id:'volt',lg:2,name:'Vera Volt',world:BRIDGE,car:'halo',paint:'#b9d532',stripe:'twin',style:'start',speed:89,dist:3600,prize:25000,line:'Zero to gone. Do not blink at the green light.'},
  {id:'cinder',lg:2,name:'Kit Cinder',world:COAST,car:'brezza',paint:'#17191d',stripe:'side',style:'end',speed:90.5,dist:3600,prize:31000,line:'Always looks beaten. That is the trick.'},
  {id:'baroness',lg:2,name:'The Baroness',world:CANYON,car:'stiletto',paint:'#8e1b2b',stripe:'center',style:'even',speed:93,dist:3600,prize:40000,line:'Unbeaten for years. Would like a word with you.'},
  {id:'olga',lg:3,name:'Iron Olga',world:SNOW,car:'jotunn',paint:'#5d7f8f',stripe:'number',style:'push',speed:97,dist:4200,prize:50000,line:'The guard rail moves out of her way.'},
  {id:'surgeon',lg:3,name:'The Surgeon',world:HARBOUR,car:'blitz',paint:'#8fd3c8',stripe:'none',style:'even',speed:98.5,dist:4200,prize:60000,line:'Finds the gap in any traffic. Cuts once.'},
  {id:'mamba',lg:3,name:'Mamba Reyes',world:JUNGLE,car:'tempesta',paint:'#0f1115',stripe:'side',style:'nos',speed:101,dist:4200,prize:75000,line:'Strikes once, right before the line.'},
  {id:'luna',lg:3,name:'Luna Vanta',world:DESERT,car:'halo',paint:'#16264f',stripe:'none',style:'end',speed:103,dist:4200,prize:90000,line:'Drives with the headlights off. The moon is enough.'},
  {id:'ember',lg:3,name:'Saint Ember',world:CANYON,car:'stiletto',paint:'#f2643d',stripe:'twin',style:'start',speed:104.5,dist:4200,prize:110000,line:'The canyon was grey before she drove through it.'},
  {id:'rook',lg:3,name:'Rook',world:HARBOUR,car:'lm1',paint:'#2a2d33',stripe:'center',style:'nos',speed:106,dist:4200,prize:140000,line:'Works for Zenith. Decides who gets to race.'},
  {id:'zenith',lg:4,name:'Zenith',world:COAST,car:'aphelion',paint:'#f4efe0',stripe:'none',style:'boss',speed:105.4,dist:8300,prize:250000,wins:3,line:'Has never lost a race. Nobody knows who it is.'}
];
for(const r of RIVALS)r.speed*=1.15;   /* speed is the pace over the whole race, nitro included. A robot driver was used to find them: see racePace */
const BOSS=RIVALS[RIVALS.length-1],inLeague=l=>RIVALS.filter(r=>r.lg==l),beatenIn=l=>inLeague(l).filter(r=>Save.riv[r.id]).length;
/* what is still missing before this rival will race you: nothing, or a short text for the sign */
function rivalLock(r){
  if(Save.riv[r.id])return '';
  const l=r.lg,n=Math.max(LEAGUES[l].lvl,WORLD_LEVEL[r.world]||1);
  for(let k=0;k<l;k++)if(beatenIn(k)<inLeague(k).length)return `Beat the ${LEAGUES[k].name} league`;
  return level()<n?`Level ${n}`:'';
}
const nextRival=()=>RIVALS.find(r=>!Save.riv[r.id]);
const PRIZE='aphelion';

/* ================= WAYS TO PLAY ================= */
const MODES={
  endless:{name:'Endless',icon:'endless',text:'Three lives. Earn coins and outrun the police.',lives:3,cops:1,pay:1},
  trial:{name:'Time trial',icon:'trial',text:'Beat the clock. Every checkpoint buys more time.',lives:0,cops:0,pay:.6,ready:1},
  twoway:{name:'Two-way',icon:'twoway',text:'Traffic comes at you on the left. More coins.',lives:3,cops:1,pay:1.4},
  relax:{name:'Relaxed',icon:'relax',text:'No crashes and no police. Very few coins.',lives:0,cops:0,pay:.12},
  ghost:{name:'Ghost race',icon:'ghost',text:'Race your best drive, or a pace car.',lives:0,cops:0,pay:.4,ready:1},
  boss:{name:'Police chief',icon:'cop',text:'Shock the chief before the time is up.',lives:3,cops:0,pay:.6,ready:1},
  truck:{name:'Boss truck',icon:'truck',text:'Burst its tyres before the time is up.',lives:3,cops:0,pay:.6,ready:1},
  story:{name:'Story',icon:'book',text:'Twenty-four chapters through all eight skies.',lives:3,cops:0,pay:.6,ready:1},
  lesson:{name:'First drive',icon:'close',text:'Half a minute that shows how to drive.',lives:0,cops:0,pay:.3},
  daily:{name:'Daily challenge',icon:'daily',text:'Same car, road and weather for everyone today.',lives:3,cops:1,pay:1},
  friends:{name:'Friends race',icon:'friends',text:'Your friends, live. First to the line wins.',lives:0,cops:0,pay:.6,ready:1},
  rival:{name:'Rival race',icon:'rival',text:'First to the line wins.',lives:0,cops:0,pay:.6,ready:1}
};

/* ================= SAVED PROGRESS ================= */
const newCfg=c=>({paint:c.paint,fin:'gloss',rim:c.rims,rimC:c.cfg?.rimC||'#c9ced5',cal:c.cfg?.cal||'#d8232a',wing:'stock',drop:0,tint:0,glow:'',stripe:c.cfg?.stripe||'none',stripeC:c.cfg?.stripeC||'#ffffff',pat:'none',patC:'#17191d',no:27,fire:'#ffd46b',up:{},has:{}});
const Save={coins:0,best:0,pending:0,cur:'pip',own:{},gt:0,xp:null,eco:0,miss:[],dl:{last:'',n:0,done:'',day:'',best:0},riv:{},st:{},rec:{},tr:[],cams:{},wk:{id:'',best:0},ach:{},gear:{horn:'beep',smoke:'',trail:''},got:{},sea:{id:'',p:0,got:0},spin:{last:'',n:0},star:0,hol:'',pot:null,gf:'',nick:'',mode:'endless',from:0,look:0,
  set:{steer:'buttons',sens:1,sfx:.9,music:.7,gfx:'medium',cam:'far',radio:'road',unit:'km',shake:1,buzz:1,replay:1,holi:1}};
const early=(best,cars,coins)=>Math.min(6000,Math.round(best/40+120*Math.max(0,cars-1)+Math.max(0,coins)/60));   /* driver level for people who played before levels existed */
/* a value of the wrong kind is as good as none. A radio station is a name or a number */
const kindOf=v=>Array.isArray(v)?'list':typeof v,sane=(d,v)=>{const o={...d};for(const k in v)if(d[k]==null||k=='radio'||kindOf(v[k])==kindOf(d[k]))o[k]=v[k];return o};
/* where progress is kept: on the device, or by CrazyGames in the version made for them (crazy.js) */
const disk=()=>window.CG?.store||localStorage;
{let old={};try{old=JSON.parse(disk().getItem('skiesSave3')||'{}');for(const k of['coastSave','coastBest','coastMute','skiesSave2'])disk().removeItem(k)}catch{}   /* everybody started again from nothing with this version; saves from before it are thrown away */
 if(!old||kindOf(old)!='object')old={};
 for(const k in Save)if(old[k]!=null&&(Save[k]==null||kindOf(old[k])==kindOf(Save[k])))Save[k]=k=='best'?Math.max(old[k],Save[k]):k=='set'||k=='dl'?sane(Save[k],old[k]):old[k];}
const WAS={pip:'#f2c230',dart:'#e4572e',nami:'#8fd3c8',yoru:'#5b4bb7',meister:'#2c5fa8',bison:'#1f7a4d',mesa:'#c7a777',konsul:'#2a2d33',arc:'#e9edf0',regent:'#0f4a3c',fjell:'#5d7f8f',brezza:'#d7263d',blitz:'#c9d1d6',tempesta:'#f0a020',stiletto:'#6336d6',halo:'#1fb7d6',jotunn:'#dfe4e6',lm1:'#e2362b',aphelion:'#15171c'};
/* everybody starts with a name the game made up; it can be changed in the settings and before playing with friends */
const madeUp=()=>/^Racer\d{4}$/.test(Save.nick);
function tidy(){
  if(!Save.st||typeof Save.st!='object'||Array.isArray(Save.st))Save.st={};if(!Save.rec||typeof Save.rec!='object'||Array.isArray(Save.rec))Save.rec={};
  /* the island was built anew: treasures, cameras and races lie in other places, so they begin again */
  if(Save.st.isle!=2){Save.st.isle=2;Save.tr=[];Save.cams={};for(const k of Object.keys(Save.rec))if(/^dm?\d+$/.test(k))delete Save.rec[k]}
  Save.miss=Save.miss.filter(m=>m&&typeof m=='object');if(!Array.isArray(Save.tr))Save.tr=[];Save.tr=[...new Set(Save.tr.filter(i=>Number.isInteger(i)&&i>=0&&i<50))];if(!Save.cams||typeof Save.cams!='object'||Array.isArray(Save.cams))Save.cams={};if(!Save.ach||typeof Save.ach!='object'||Array.isArray(Save.ach))Save.ach={};if(!Save.wk||typeof Save.wk!='object')Save.wk={id:'',best:0,got:0};
  const plain=(k,d)=>{if(!Save[k]||typeof Save[k]!='object'||Array.isArray(Save[k]))Save[k]={...d};else Save[k]={...d,...Save[k]}};plain('gear',{horn:'beep',smoke:'',trail:''});plain('got',{});plain('sea',{id:'',p:0,got:0});plain('spin',{last:'',n:0});Save.star=Math.max(0,Math.min(10,Save.star|0));
  if(typeof Save.hol!='string')Save.hol='';if(Save.from!=-1&&!ORDER.includes(Save.from))Save.from=0;if(!Save.own.pip)Save.own.pip=newCfg(CAR.pip);
  for(const id in Save.own){if(!CAR[id]){delete Save.own[id];continue}const b=newCfg(CAR[id]),o=Save.own[id]=sane(b,Save.own[id]);
    /* a choice that is not on offer is replaced by what the car came with */
    for(const [k,l] of[['tint',TINTS],['drop',DROPS],['rim',RIMS]])if(!l[o[k]])o[k]=b[k];for(const k of['paint','rimC','cal','stripeC','patC','fire'])if(!/^#[0-9a-f]{6}$/i.test(o[k]))o[k]=b[k];if(o.glow&&!/^#[0-9a-f]{6}$/i.test(o.glow))o.glow=''}
  /* cars nobody repainted take the colours they were redesigned in */
  if(!Save.look){Save.look=1;for(const id in Save.own){const o=Save.own[id],n=newCfg(CAR[id]);if(o.paint==WAS[id])o.paint=n.paint;if(o.rimC=='#c9ced5')o.rimC=n.rimC}}
  if(typeof Save.nick!='string'||!Save.nick.trim())Save.nick='Racer'+Math.floor(1000+Math.random()*9000);
  if(!Save.own[Save.cur])Save.cur='pip';if(!MODES[Save.mode]||['daily','rival','friends','lesson','boss','ghost','truck','story'].includes(Save.mode))Save.mode='endless';
}
if(window.CG?.name)Save.nick=CG.name;tidy();if(Save.xp==null)Save.xp=early(Save.best,Object.keys(Save.own).length,Save.coins);

/* ---- driver level ---- */
const needFor=l=>900+600*(l-1)+220*(l-1)**2;               /* XP from level l to the next: a few minutes at first, an evening or two near level 20 */
function levelOf(xp){let l=1;while(l<60&&xp>=needFor(l)){xp-=needFor(l);l++}return l<60?{l,xp,need:needFor(l)}:{l,xp:1,need:1}}   /* 60 is the highest level: its bar stays full */
const XP_SCALE=4;
/* levels used to come quicker. Older progress is carried over so that nobody's level goes down */
/* saves made with an older, quicker scale keep their level: eco says which scale a save's XP is in */
function carryXp(xp,eco){if(eco>=XP_SCALE)return xp;const old=n=>eco==3?320+190*(n-1):eco==2?220+115*(n-1):150+75*(n-1);let l=1;while(l<60&&xp>=old(l)){xp-=old(l);l++}let t=0;for(let i=1;i<l;i++)t+=needFor(i);return Math.round(t+Math.min(1,xp/old(l))*(needFor(l)-1))}
if(!(Save.eco>=XP_SCALE)){Save.xp=carryXp(Save.xp,Save.eco);Save.eco=XP_SCALE}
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
  for(let i=1;i<4;i++)if(l==PART_LEVEL[i])a.push(i<3?`Stage ${i+1} parts`:'Race parts');const g=LEAGUES.findIndex(g=>g.lvl==l&&l>1);if(g>0)a.push(g<4?`Rivals: ${LEAGUES[g].name} league`:`Rivals: ${BOSS.name}`);return a;
}
/* adds XP; onLevel is told about every level gained */
let onLevel=()=>{};
function addXp(n){
  const a=levelOf(Save.xp);Save.xp+=Math.round(n);const b=levelOf(Save.xp),news=[];let gift=0;
  for(let l=a.l+1;l<=b.l;l++){gift+=100+40*l;news.push(...unlocksAt(l))}
  if(gift)addCoins(gift);if(b.l>a.l)onLevel(b.l,news,gift);return Math.round(n);
}

/* ---- missions: three at a time ---- */
const times=(n,a)=>n==1?a+' once':`${a} ${n} times`;
const MISSIONS={
  close:{t:n=>`Make ${n} close passes`,n:[25,60,140]},needle:{t:n=>`Split two cars ${n} times`,n:[5,12,28]},dodge:{t:n=>`Pull off ${n} last second dodges`,n:[5,12,28]},
  sling:{t:n=>`Slingshot out of ${n} slipstreams`,n:[3,8,16]},truck:{t:n=>`Squeeze past ${n} trucks or buses`,n:[5,12,28]},cam:{t:n=>`Set off ${n} speed cameras`,n:[5,14,30]},
  line:{t:n=>`Collect ${n} perfect coin lines`,n:[3,8,18]},km:{t:n=>`Drive ${n} km in total`,n:[12,30,70]},wet:{t:n=>`Drive ${n} km in bad weather`,n:[3,8,18]},
  clean:{t:n=>`Drive ${n} km without a scratch`,n:[6,15,35]},escape:{t:n=>times(n,'Escape the police'),n:[2,5,10]},cop:{t:n=>`Wreck ${n} police cars`,n:[3,8,18]},
  block:{t:n=>`Get through ${n} roadblock${n>1?'s':''}`,n:[2,5,12]},power:{t:n=>`Pick up ${n} power-ups`,n:[6,15,35]},rival:{t:n=>n==1?'Beat a rival':`Beat ${n} rivals`,n:[1,2,4]},
  head:{t:n=>`Make ${n} head-on passes in Two-way`,n:[6,18,40]},upg:{t:n=>n==1?'Fit an upgrade':`Fit ${n} upgrades`,n:[1,2,3]},
  drift:{t:n=>`Drift for ${num(n)} points on the island`,n:[3000,12000,40000]},jump:{t:n=>`Jump ${n} metres on the island`,n:[300,900,2500]},job:{t:n=>n==1?'Finish a job on the island':`Finish ${n} jobs on the island`,n:[2,5,12]},islerace:{t:n=>n==1?'Finish an island race':`Finish ${n} island races`,n:[1,3,6]},chest:{t:n=>n==1?'Find a treasure on the island':`Find ${n} treasures on the island`,n:[1,3,5]},
  runkm:{run:1,t:n=>`Drive ${n} km in one run`,n:[3,5,8]},runcoins:{run:1,t:n=>`Earn ${num(n)} coins in one run`,n:[80,250,700]},mult:{run:1,t:n=>`Reach a ×${n} multiplier`,n:[3,4,5]},
  worlds:{run:1,t:n=>`Visit ${n} worlds in one run`,n:[3,4,5]},trial:{run:1,t:n=>`Reach ${n} checkpoints in one time trial`,n:[4,8,12]}
};
const MISSION_PAY=[[60,80],[180,260],[450,800]];
function newMission(skip=[]){
  const l=level(),tier=l<4?0:l<8?(Math.random()<.5?0:1):l<14?1:(Math.random()<.5?1:2),used=[...Save.miss.map(m=>m.ev),...skip];
  const ev=oneOf(Object.keys(MISSIONS).filter(k=>!used.includes(k)&&!(k=='chest'&&Save.tr.length>44)&&!(l<2&&['escape','cop','block','head','trial'].includes(k))));
  return {ev,tier,n:MISSIONS[ev].n[tier],p:0};
}
function freshMissions(){const ok=m=>!m.done&&MISSIONS[m.ev]&&MISSION_PAY[m.tier]&&m.n>0,gone=Save.miss.filter(m=>!ok(m)).map(m=>m.ev);Save.miss=Save.miss.filter(ok);while(Save.miss.length<3)Save.miss.push(newMission(gone))}
let onMission=()=>{};
function settle(m){m.done=1;const [c,x]=MISSION_PAY[m.tier];addCoins(c);addXp(x);m.c=c;m.x=x;Save.st.missions=(Save.st.missions||0)+1;onTally('missions',1);onMission(m)}
/* tally counts things up over many runs; reach records the best value within a single run */
let onTally=()=>{};
function tally(ev,n=1){Save.st[ev]=(Save.st[ev]||0)+n;onTally(ev,n);for(const m of Save.miss)if(!m.done&&m.ev==ev&&!MISSIONS[ev]?.run){m.p+=n;if(m.p>=m.n)settle(m)}}
function reach(ev,v){for(const m of Save.miss)if(!m.done&&m.ev==ev&&v>m.p){m.p=v;if(v>=m.n)settle(m)}}

/* ---- daily reward and daily challenge ---- */
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/* a day far ahead of today only means that the clock was wrong back then */
const daysSince=a=>{const d=a?Math.round((new Date(today()+'T12:00')-new Date(a+'T12:00'))/864e5):99;return d<-1||d!=d?99:d};
const GIFTS=[100,150,200,250,300,400,800];
const giftReady=()=>daysSince(Save.dl.last)>=1;
const giftDay=()=>{const g=daysSince(Save.dl.last);return g<1?Save.dl.n:g==1?Save.dl.n+1:1};
function claimGift(){if(!giftReady())return 0;const n=giftDay(),c=GIFTS[(n-1)%7];Save.dl.n=n;Save.dl.last=today();addCoins(c);addXp(40);keep(1);return c}
function dice(text){let a=2166136261;for(const c of text){a^=c.charCodeAt(0);a=Math.imul(a,16777619)}return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function challenge(){
  const r=dice('coast road '+today()),any=a=>a[Math.floor(r()*a.length)],c=any(CARS.filter(c=>!c.prize)),world=any(ORDER),sky=any(['clear','rain','fog','storm']);
  const goal=any([{ev:'coins',n:Math.round(100*(1+c.bonus)/10)*10,u:'coins',t:n=>`Earn ${num(n)} coins`},{ev:'km',n:5,u:'km',t:n=>`Drive ${n} km`},{ev:'needle',n:3,u:'cars split',t:n=>`Split two cars ${n} times`},{ev:'close',n:15,u:'close passes',t:n=>`Make ${n} close passes`},{ev:'dodge',n:5,u:'dodges',t:n=>`Pull off ${n} last second dodges`},{ev:'escape',n:1,u:'police escape',t:()=>'Escape the police'},{ev:'mult',n:5,u:'multiplier',t:n=>`Reach a ×${n} multiplier`}]);
  return {car:c.id,world,sky,goal,text:goal.t(goal.n),coins:400,xp:400,done:Save.dl.done==today()};
}

/* ---- coins, saving, and the copy kept in your Claude account ---- */
function addCoins(n){Save.coins+=n;Save.pending+=n}
function spend(n){if(Save.coins<n)return false;addCoins(-n);return true}
let cloud=null,cloudBusy=false,Me={id:null,db:null};
const SHARED=['cur','own','xp','miss','dl','riv','st','rec','tr','cams','wk','ach','gear','got','sea','spin','star','hol','nick','mode','eco'];
/* the game may be open in two windows at once. Whatever the other one has saved meanwhile is taken over before this one saves, so that neither throws away what was earned there */
const store=(()=>{
  const read=()=>{try{return disk().getItem('skiesSave3')}catch{return null}},plain=o=>!!o&&typeof o=='object'&&!Array.isArray(o);let text=read(),base=JSON.stringify(Save);
  /* what did not change here since the last time is theirs. Coins and counters that changed on both sides are added up */
  function blend(mine,was,now,name){
    for(const k of new Set([...Object.keys(mine),...Object.keys(now)])){const a=mine[k],b=was[k],c=now[k];
      if(plain(a)&&plain(c))blend(a,plain(b)?b:{},c,name||k);
      else if(JSON.stringify(a)===JSON.stringify(b)){if(c!==undefined)mine[k]=c;else if(name=='own')delete mine[k]}
      else if(typeof a=='number'&&typeof c=='number'){if(name=='st'||!name&&/^(coins|xp|pending)$/.test(k))mine[k]=c+a-(+b||0);else if(!name&&/^(best|gt)$/.test(k))mine[k]=Math.max(a,c)}}
  }
  function look(){const s=read();if(!s||s===text)return false;text=s;try{const now=JSON.parse(s);if(!plain(now))return false;blend(Save,JSON.parse(base),now,'');base=s;tidy();return true}catch{return false}}
  /* back on screen: news from the other window, or a new day since the menu was painted (phones keep the game asleep for days) */
  let day=today();const seen=()=>{if(document.hidden||typeof toMenu!='function'/* still loading */||!look()&&today()==day)return;day=today();for(const e of document.querySelectorAll('.wallet'))e.textContent=num(Math.max(0,Save.coins));if(U.view!='race'&&document.activeElement?.tagName!='INPUT')paint()};
  addEventListener('storage',e=>{if(e.key=='skiesSave3')seen()});document.addEventListener('visibilitychange',seen);addEventListener('pageshow',e=>{if(e.persisted)seen()});
  return ()=>{look();const s=JSON.stringify(Save);try{disk().setItem('skiesSave3',s);text=base=s}catch{}};
})();
function keep(touch){if(touch)Save.gt=Date.now();store();for(const e of document.querySelectorAll('.wallet'))e.textContent=num(Math.max(0,Save.coins));push()}
async function push(){
  if(!cloud||cloudBusy)return;cloudBusy=true;
  try{for(let i=0;i<4&&(Save.pending||Save.best>cloud.best||Save.gt>cloud.gt);i++){
    const p=Save.pending,b=Math.max(Save.best,cloud.best),c=cloud.coins+p,gt=Math.max(Save.gt,cloud.gt),g=JSON.stringify(Object.fromEntries(SHARED.map(k=>[k,Save[k]])));
    await cloud.ref.set({coins:c,best:b,g,gt});cloud.coins=c;cloud.best=b;cloud.gt=gt;Save.pending-=p;store()}}catch{}
  cloudBusy=false;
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
    {const x=g.xp??early(+d.best||0,Object.keys(g.own||{}).length,+d.coins||0);Save.xp=Math.max(had,carryXp(x,g.eco));Save.eco=XP_SCALE}Save.riv={...g.riv,...Save.riv};tidy();
    if(Object.keys(Save.own).length>Object.keys(g.own||{}).length||g.xp==null)Save.gt=Math.max(Save.gt,(+d.gt||0)+1);
  }
  cloud={ref,coins:+d?.coins||0,best:+d?.best||0,gt:+d?.gt||0};Save.coins=cloud.coins+Save.pending;Save.best=Math.max(Save.best,cloud.best);
  freshMissions();keep();if(U.view!='race')paint();
}catch{}})();

/* ================= WHAT THE STATS MEAN ON THE ROAD ================= */
const SWIFT=1.15;                                         /* how much faster everything that races goes than in the first versions */
const KMH=4;                                            /* game speed to what the speedometer shows */
const pace=v=>Math.round(v*KMH*(Save.set.unit=='mi'?.6214:1)),paceUnit=()=>Save.set.unit=='mi'?'mph':'km/h';
function statsOf(c,cfg){const s={...c.stats};for(const u of UPGRADES)for(const k in u.give)s[k]+=u.give[k]*(cfg?.up?.[u.id]||0);return s}
const rating=s=>Math.round((s.top*1.3+s.acc*1.1+s.han+s.brk*.8+s.nos*.8)/5*10);
function driveOf(c,cfg){const s=statsOf(c,cfg);return {top:(42+s.top*.3)*SWIFT,acc:(7+s.acc*.15)*SWIFT,lat:7.1+s.han*.048,quick:7+s.han*.08,brk:22+s.brk*.22,boost:(18+s.nos*.11)*SWIFT,drain:.42-s.nos*.0018,w:c.W*.94,l:c.L,bonus:1+c.bonus,ev:c.ev}}
/* what a car keeps up over a race with the nitro used well: the better the car, the more passes, and the faster the nitro comes back. At a rival's speed it is an even match */
const racePace=d=>d.top+d.boost*Math.min(.85,Math.max(.05,(d.top/SWIFT-46)/32)),rivalPace=r=>r.speed*(r.wins?1.06:1);
/* selling: a little less than the car cost, and less for the parts in it. Your first car and the cars you win stay with you, because nobody could ever buy them back */
const SELL=.85,sellable=c=>!!Save.own[c.id]&&c.price>0&&!c.prize;
function sellPrice(c){let v=c.price*SELL;for(const u of UPGRADES)for(let l=0;l<Math.min(4,Save.own[c.id]?.up?.[u.id]|0);l++)v+=upPrice(c,l)*.5;return Math.floor(v/50)*50}
function sellCar(c){
  if(!sellable(c))return 0;const v=sellPrice(c);delete Save.own[c.id];
  if(Save.cur==c.id)Save.cur=CARS.filter(k=>Save.own[k.id]).map(k=>[rating(statsOf(k,Save.own[k.id])),k.id]).sort((a,b)=>b[0]-a[0])[0][1];
  addCoins(v);keep(1);return v;
}
const myCar=()=>CAR[Save.cur],myCfg=()=>Save.own[Save.cur];
