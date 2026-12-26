/* ISLAND RACES through gates of light: along the roads, round the city blocks, or simply from here to there any way you like.
   Alone against three pace cars, or with friends. With friends the host starts everybody at the same moment and keeps the list.
   In two teams the places are worth points, and the team with more points wins. */
'use strict';
const Dash=(()=>{
  const now=()=>performance.now(),W=()=>Island.inside,MEDAL=[['Bronze',1.75,120,'#d79a5b'],['Silver',1.28,350,'#c9d1d6'],['Gold',1,1500,'#ffcb05']],HOLD=3,MISS=4,PRIZE=[120,85,60,45,35,30,25,25],NAMES=['Benny','Lola','Turbo Tim'];
  /* ways: a piece of a road from one of its points to another; on: any way you like */
  const COURSE=[
    {gold:86,name:'Round the block',w:CITY,loop:[[-160,-320],[320,-320],[320,160],[-160,160]],laps:2},
    {gold:47,name:'City to harbour',w:HARBOUR,road:15},{gold:52,name:'Down to the beach',w:COAST,road:20},{gold:76,name:'Over the red bridge',w:BRIDGE,ring:[.02,.24]},
    {gold:52,name:'Desert run',w:DESERT,road:16},{gold:49,name:'Into the jungle',w:JUNGLE,road:19},{gold:47,name:'Up the mountain',w:SNOW,road:18},{gold:43,name:'Canyon run',w:CANYON,road:17},
    {gold:54,name:'Pass and canyon',w:SNOW,ring:[.70,.50]},{gold:50,name:'Beach to jungle, your way',w:JUNGLE,free:[COAST,JUNGLE]},{gold:92,name:'Harbour to canyon, your way',w:CANYON,free:[HARBOUR,CANYON]},{gold:330,name:'Round the whole island',w:BRIDGE,ring:[0,.995]}];
  let on=false,c=0,way=null,gates=[],at=0,go=0,friends=false,n=-1,phase='',cars=[],box=null,big=null,fin=0,sentAt=0,paid=0,shownN=-1,was=[0,0],late=0,T=null;

  /* ================= THE COURSES ================= */
  const made=[];
  function course(i){
    if(made[i])return made[i];const k=COURSE[i],roads=W().roads,p=[];
    if(k.loop){for(let l=0;l<k.laps;l++)for(let e=0;e<k.loop.length;e++){const a=k.loop[e],b=k.loop[(e+1)%k.loop.length],m=Math.hypot(b[0]-a[0],b[1]-a[1])/10;for(let q=0;q<m;q++)p.push([a[0]+(b[0]-a[0])*q/m,a[1]+(b[1]-a[1])*q/m])}p.push([...k.loop[0]]);p.push(...p.splice(0,0))}
    else if(k.free){const r=roads[0],f=w=>{const [x,z]=W().hub(w);let b=0,d=1e9;for(let j=0;j<r.x.length;j++){const q=Math.hypot(r.x[j]-x,r.z[j]-z);if(q<d&&!r.bridge[j]){d=q;b=j}}return b},a=f(k.free[0]),b=f(k.free[1]);p.push([r.x[a],r.z[a]],[r.x[a]+r.tx[a],r.z[a]+r.tz[a]],[r.x[b],r.z[b]])}
    else if(k.road){const r=roads[k.road];for(let j=6;j<r.x.length-3;j++)p.push([r.x[j],r.z[j]])}
    else{const r=roads[0],m=r.x.length,a=Math.round(k.ring[0]*m),b=Math.round(k.ring[1]*m),s=b>a?1:-1;for(let j=a;j!=b;j+=s)p.push([r.x[(j+m)%m],r.z[(j+m)%m]])}
    const s=[0];for(let j=1;j<p.length;j++)s.push(s[j-1]+Math.hypot(p[j][0]-p[j-1][0],p[j][1]-p[j-1][1]));const L=s[s.length-1],g=[];
    if(k.free)g.push([p[2][0],p[2][1],L]);else{const every=k.loop?160:L>9000?640:330,first=k.loop?80:every;for(let d=first;d<L-60;d+=every){const q=point({p,s},d);g.push([q.x,q.z,d,q.tx,q.tz])}const e=p[p.length-1],q=point({p,s},L);g.push([e[0],e[1],L,q.tx,q.tz])}
    return made[i]={p,s,L,g,free:!!k.free};
  }
  function point(v,d){const {p,s}=v;let a=0,b=s.length-1;d=clamp(d,0,s[b]);while(b-a>1){const m=(a+b)>>1;if(s[m]<=d)a=m;else b=m}const t=(d-s[a])/(s[b]-s[a]||1),x=p[b][0]-p[a][0],z=p[b][1]-p[a][1],l=Math.hypot(x,z)||1;return {x:p[a][0]+x*t,z:p[a][1]+z*t,tx:x/l,tz:z/l}}
  /* gold takes a good car and a clean run; the first car in the shop can win silver */
  const goal=(i,m)=>Math.round(COURSE[i].gold*MEDAL[m][1]),best=i=>Save.rec['d'+i]||0,medal=i=>Save.rec['dm'+i]||0,size=i=>clamp(course(i).L/2600,.8,3.2),clock=ms=>{const t=ms/1000,m=Math.floor(t/60);return (m?m+':'+(t%60<10?'0':''):'')+(t%60).toFixed(2)};

  /* ================= DRIVING ================= */
  function set(i,mates){
    Jobs.stop(false);clear();Island.shut();c=i;way=course(i);gates=way.g;at=0;fin=0;late=0;friends=mates;on=true;shownN=-1;const me=W().me,k=mates?Math.max(0,Net.list.findIndex(p=>p.id==Net.me)):0,q=point(way,1),o=mates?(k%2?3.4:-3.4):3.2,b=mates?Math.floor(k/2)*8:0;
    W().land(q.x-q.tz*o-q.tx*b,q.z+q.tx*o-q.tz*b,Math.atan2(-q.tx,-q.tz));me.nos=Math.max(.8,me.nos);was=[me.x,me.z];big.hidden=false;big.textContent='';light();
    if(!mates){go=now()+HOLD*1000;if(!way.free)MEDAL.forEach(([nm,,,col],m)=>{const id=['nami','brezza','lm1'][m],o2=W().carMesh(id,{...newCfg(CAR[id]),paint:col},0);cars.push({o:o2,d:-m*9,side:[0,-1.1,1.1][m],T:goal(i,m),x:0,z:0,y:0,yaw:0,v:0,steer:0,vy:0,fresh:true,m})})}
  }
  function clear(){for(const q of cars)W().dropCar(q.o);cars=[]}
  function light(){const l=[];for(let k=0;k<3&&at+k<gates.length;k++){const g=gates[at+k],last=at+k==gates.length-1;if(k&&way.free)break;l.push({x:g[0],z:g[1],r:k?8:last?12:10,c:last?'#38d37a':k?'#5b8dff':'#ffcb05',main:!k})}Guide.set(l,at==gates.length-1?'Finish':'')}
  const frozen=()=>on&&now()<go;
  /* near enough, or over the line beside it */
  function through(g,me,last){const x=me.x-g[0],z=me.z-g[1],d=Math.hypot(x,z);if(d<(last?14:12.5))return true;return g[3]!=null&&d<26&&x*g[3]+z*g[4]>=0&&(was[0]-g[0])*g[3]+(was[1]-g[1])*g[4]<0}
  function frame(dt,me){
    if(!on)return;const t=now(),run=t>=go,s=(t-go)/1000;
    if(Island.busy)return stop(false);
    if(!run){const k=Math.ceil(-s);if(k!=shownN&&k<=HOLD){shownN=k;big.textContent=String(k);Sound.count(false)}if(go>1e14)big.textContent=''}
    else if(shownN!=0){shownN=0;big.textContent='Go!';Sound.count(true);setTimeout(()=>{if(big)big.hidden=true},700)}
    for(const q of cars){const L=way.L,v=L/(q.T-1.5),d=run?s<3?v*s*s/6:v*(s-1.5):0,p=point(way,Math.min(L,d+1+(run?0:0))),k=q.fresh?1:Math.min(1,dt*9),x=p.x-p.tz*q.side-p.tx*(run?0:q.m*7+7)*1,z=p.z+p.tx*q.side-p.tz*(run?0:q.m*7+7);
      /* before the start they stand in a row behind you, and pull out one after the other */
      const X=q.fresh?x:q.x+(x-q.x)*Math.min(1,dt*6),Z=q.fresh?z:q.z+(z-q.z)*Math.min(1,dt*6);const yaw=Math.atan2(-p.tx,-p.tz);let a=yaw-q.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));q.steer=clamp(-a*2,-1,1);q.yaw+=q.fresh?a:a*k;q.x=X;q.z=Z;q.v=run&&d<L?v:0;const y=W().floorAt(X,Z).y;q.y+=(y-q.y)*(q.fresh?1:Math.min(1,dt*12));q.fresh=false;q.far=Math.hypot(X-me.x,Z-me.z);q.o.group.visible=q.far<900&&!(run&&d>=L+1);W().pose(q.o,q,dt)}
    if(run&&!fin)for(let j=at;j<gates.length&&j<at+(way.free?1:3);j++){if(!through(gates[j],me,j==gates.length-1))continue;
      /* a light you missed costs time, but you do not have to turn round for it */
      if(j>at){late+=(j-at)*MISS;Island.note(`Missed a light: +${(j-at)*MISS} seconds`);Sound.bad()}else if(j<gates.length-1)Sound.coin(6);
      at=j+1;me.nos=Math.min(1,me.nos+.16);if(at>=gates.length){fin=Math.max(1,Math.round((s+late)*1000));finish()}else light();break}
    was=[me.x,me.z];
    if(!on)return;Guide.say(run?clock(fin||(s+late)*1000):'',place());Guide.frame(me,false);
    /* news for the host, said again until it has been heard */
    if(friends&&run&&t-sentAt>400){const g=Net.game;if(fin&&!g.ms[Net.me]){sentAt=t;Net.claim({k:'fin',ms:fin})}else if(at>g.at[Net.me]){sentAt=t;Net.claim({k:'gate',g:at})}}
  }
  /* which place you are in */
  function place(){const l=`${at} of ${gates.length}`;if(!friends){const me=W().me;if(way.free)return '';const d=(at?gates[at-1][2]:0),ahead=cars.filter(q=>{const s=(now()-go)/1000,v=way.L/(q.T-1.5);return s>0&&(s<3?v*s*s/6:v*(s-1.5))>d+Math.max(0,gates[Math.min(at,gates.length-1)][2]-d-Math.hypot(gates[Math.min(at,gates.length-1)][0]-me.x,gates[Math.min(at,gates.length-1)][1]-me.z))}).length;return `${l}, ${['1st','2nd','3rd','4th'][ahead]}`}
    const r=rank();return `${l}, ${['1st','2nd','3rd','4th','5th','6th','7th','8th'][Math.max(0,r.findIndex(p=>p.id==Net.me))]}`}
  function rank(){const g=Net.game;return Net.list.filter(p=>p.can>2).sort((a,b)=>{const x=g.ms[a.id],y=g.ms[b.id];if(x&&y)return x-y;if(x||y)return x?-1:1;const i=p=>p.id==Net.me?at:g.at[p.id],d=p=>{const s=Island.spot(p.id),k=gates[Math.min(i(p),gates.length-1)];return s&&k?Math.hypot(s[0]-k[0],s[1]-k[1]):1e9};return i(b)-i(a)||d(a)-d(b)})}
  function finish(){
    if(friends){Guide.set(null);Sound.good();Island.note(`Finished in ${clock(fin)}`);tally('friend');return}
    const i=c,ms=fin,was=best(i),had=medal(i);let got=had,prize=0;for(let m=had;m<3&&ms<=goal(i,m)*1000;m++){got=m+1;prize+=round(MEDAL[m][2]*size(i)/50)*50}
    const rec=!was||ms<was;if(rec)Save.rec['d'+i]=ms;if(got>had)Save.rec['dm'+i]=got;prize+=round(way.L*.1*(1+Math.min(30,level())/22));addCoins(prize);addXp(prize*.5);tally('islerace');keep(1);const e=$('icoins');if(e)e.textContent=num(Save.coins);Sound[got>had||rec?'good':'cash']();
    const next=got<3?`${MEDAL[got][0]}: ${clock(goal(i,got)*1000)}`:'';quit();Island.sheet('dashdone',{i,ms,rec,was,got,had,prize,next});
  }
  function quit(){on=false;friends=false;clear();Guide.set(null);if(big)big.hidden=true}
  function stop(){if(on)quit()}
  function meet(nx,nz){if(!on)return null;for(const q of cars){const dx=nx-q.x,dz=nz-q.z,d=dx*dx+dz*dz;if(d<4.8&&now()>go){const l=Math.sqrt(d)||1;return [q.x+dx/l*2.2,q.z+dz/l*2.2]}}return null}

  /* ================= WITH FRIENDS ================= */
  const playing=()=>Net.game.kind=='dash';
  function start(i,team){const l=Net.list;if(l.length<2)return Net.set({kind:'lobby'});Net.set({kind:'dash',team:team||null,course:i,phase:'wait',at:Array(8).fill(0),ms:Array(8).fill(0),gain:Array(8).fill(0),ends:now()+30000})}
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=Net.list.filter(p=>p.can>2),to=(p,s)=>{g.phase=p;g.ends=t+s*1000;Net.share()};
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends)to('count',4);return}
    if(g.phase=='count'){if(t>g.ends)to('run',900);return}
    if(g.phase!='run')return;const home=l.filter(p=>g.ms[p.id]);if(home.length&&g.ends-t>60000)to('run',60);
    if(home.length==l.length||t>g.ends){const s=clamp((made[g.course]?.L||2600)/2600,.8,3);[...home].sort((a,b)=>g.ms[a.id]-g.ms[b.id]).forEach((p,i)=>g.gain[p.id]=Math.round(PRIZE[i]*s*(l.length>1?1:.2)));const w=g.team&&score();if(w&&w.won>=0)for(const p of l)if(g.team[p.id]==w.won)g.gain[p.id]+=40;to('over',36e5)}
  }
  const list=()=>Net.list.sort((a,b)=>(Net.game.ms[a.id]||1e9)-(Net.game.ms[b.id]||1e9)),score=()=>Plan.score(list().map(p=>p.id),Net.game.team,i=>Net.game.ms[i]);
  function winners(){const g=Net.game,l=list();if(g.team){const {won}=score();return l.filter(p=>won<0||g.team[p.id]==won).map(p=>p.id)}return l[0]&&g.ms[l[0].id]?[l[0].id]:[]}
  function claim(id,m){
    const g=Net.game;if(!Net.host||!playing()||g.phase!='run'||g.ms[id])return;const v=course(g.course);
    if(m.k=='gate'&&Number.isInteger(m.g)&&m.g>g.at[id]&&m.g<v.g.length){g.at[id]=m.g;Net.share()}
    else if(m.k=='fin'&&Number.isInteger(m.ms)&&m.ms>v.L/170*1000&&m.ms<9e5){g.at[id]=v.g.length;g.ms[id]=m.ms;Net.share()}
  }
  function clean(g){const int=(v,a,b)=>Number.isInteger(v)?Math.max(a,Math.min(b,v)):a,eight=(v,m)=>Array.from({length:8},(_,i)=>int(Array.isArray(v)?v[i]:0,0,m));return {team:Plan.side(g.team),course:int(g.course,0,COURSE.length-1),phase:['count','run','over'].includes(g.phase)?g.phase:'wait',at:eight(g.at,99),ms:eight(g.ms,9e5),gain:eight(g.gain,999)}}
  function begin(){const g=Net.game;if(!playing()||!Island.ready||n==g.n)return;n=g.n;phase='';paid=g.phase=='over'?g.gain[Net.me]:0;set(g.course,true);go=1e15;news()}
  function news(){
    const g=Net.game;if(!playing()||g.n!=n)return;
    if(g.phase!=phase){phase=g.phase;if(phase=='count'){go=g.ends;Island.note(COURSE[g.course].name)}if(phase=='run'&&go>1e14)go=now();if(phase=='over'){keep(1);Sound[g.ms[Net.me]?'good':'bad']()}}
    if(phase=='over'){const more=g.gain[Net.me]-paid;if(more>0){paid+=more;addCoins(more);const e=$('icoins');if(e)e.textContent=num(Save.coins)}if(on)quit()}
    sheet();
  }
  function sheet(){
    const g=Net.game,e=$('imenu');if(!e)return;if(!playing()||g.phase!='over'){if(e.classList.contains('dashed')){e.classList.remove('dashed','round');e.hidden=true}return}
    const l=list(),w=g.team&&score();e.classList.add('round','dashed');e.hidden=false;
    e.replaceChildren(h('div',{class:'isheet one'},h('div',{class:'sign result '+(w&&w.won>=0?'t'+w.won:'y')},picto('goal'),h('h2',{},w?w.won<0?'A draw!':`${SIDES[w.won][0]} wins!`:l[0]&&g.ms[l[0].id]?l[0].id==Net.me?'You win!':`${l[0].name} wins!`:'Nobody got there'),h('span',{},w?`${w.sum[0]} : ${w.sum[1]} points`:COURSE[g.course].name)),
      h('ol',{class:'people tally'},l.map(p=>h('li',{style:`--p:${Plan.col(p.id)}`},h('i'),h('b',{},p.name+(p.id==Net.me?' (you)':'')),h('span',{},g.ms[p.id]?clock(g.ms[p.id]):'Not finished'),h('em',{},h('strong',{},coin(),num(g.gain[p.id])))))),
      Bet.line(),Net.host?h('div',{class:'stack2'},h('button',{class:'cta',onclick:press(()=>start(g.course,g.team&&Plan.sides()))},picto('goal'),'Again'),h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room')):Room.waiting()));
  }
  /* the round is over because the host chose something else */
  function end(){n=-1;phase='';stop();const e=$('imenu');if(e?.classList.contains('dashed')){e.classList.remove('dashed','round');e.hidden=true}}

  /* ================= THE PAGES ================= */
  function page(){
    if(on&&!friends)return [h('h2',{class:'sheethead'},COURSE[c].name),h('button',{class:'cta',onclick:press(()=>{Island.shut();set(c,false)})},picto('again'),'Start again'),h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();stop()})},'Give up')];
    return [h('h2',{class:'sheethead'},'Island races'),h('ol',{class:'ghosts dashes'},COURSE.map((k,i)=>h('li',{},h('button',{onclick:press(()=>set(i,false))},h('i',{},picto('w'+k.w)),h('span',{},h('b',{},k.name),h('small',{},`${(course(i).L/1000).toFixed(1)} km${best(i)?', best '+clock(best(i)):''}`)),h('span',{class:'stars3'},[0,1,2].map(m=>h('i',{class:medal(i)>m?'on':'',style:medal(i)>m?`--m:${MEDAL[m][3]}`:''},picto('star')))))))),h('p',{class:'dim note'},'Drive through every light. Three pace cars set the times for bronze, silver and gold.')]}
  function donePage({i,ms,rec,was,got,had,prize,next}){return [h('div',{class:'sign result y'},picto('goal'),h('h2',{},got>had?`${MEDAL[got-1][0]}!`:rec?'New best time!':'Finished'),h('span',{},COURSE[i].name)),h('ul',{class:'deeds'},[['clock','Your time',clock(ms)],...(was&&!rec?[['star','Your best',clock(was)]]:[]),...(next?[['goal','Next medal',next]]:[])].map(([ic,t,v])=>h('li',{},picto(ic),h('span',{},t),h('b',{},v)))),h('p',{class:'say bigpay'},coin(),h('b',{},num(prize))),h('button',{class:'cta',onclick:press(()=>set(i,false))},picto('again'),'Again'),h('button',{class:'cta quiet',onclick:press(()=>Island.sheet('dash'))},'Other races')]}
  function wake(b){T=W().T;box=b;on=false;n=-1;phase='';cars=[];big=h('b',{class:'bigcount',hidden:true});b.insertBefore(big,$('imenu'))}
  function sleep(){if(!box)return;stop();n=-1;box=null;big=null}
  return {COURSE,winners,wake,sleep,begin,end,start,judge,claim,clean,news,frame,meet,stop,page,donePage,set:i=>set(i,false),get medals(){return COURSE.reduce((q,_,i)=>q+medal(i),0)},get on(){return on},get frozen(){return frozen()},test:{course,point,goal,get at(){return at},get gates(){return gates},get cars(){return cars}}};
})();
