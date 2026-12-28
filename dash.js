/* ISLAND RACES. Thirteen courses through all eight worlds, along the roads, from light to light. Alone against five drivers whose cars are about as good as yours,
   or with friends: then the host starts everybody at the same moment and keeps the list. In two teams the places are worth points, and the team with more points wins. */
'use strict';
/* ================= A CAR THAT DRIVES BY ITSELF along a line: racers, gold cars, robbers ================= */
const Racer=(()=>{
  const W=()=>Island.inside;
  /* o: s where on the line, side metres right of its middle, top, hold (how well it corners), acc */
  function make(id,cfg,line,o){const q={o:(o.keep?W().hire:W().carMesh)(id,cfg,0),c:typeof id=='object'?id:CAR[id],line,s:0,side:0,want:0,v:0,vy:0,steer:0,yaw:0,top:60,hold:19,acc:16,fresh:true,cool:0,...o};q.want=q.side;q.lim=Ways.speeds(line,q.top,q.hold,20);place(q,0);return q}
  const at={};
  /* fac: how fast compared with what it can do. all: the others it has to share the road with */
  function drive(q,dt,fac,me,all){
    const l=q.line,i=clamp(Math.floor(q.s/l.d)+1,0,l.n-1);let want=q.lim[i]*fac;const half=Math.max(1.2,l.w[i]/2-1.5);
    /* somebody slower ahead, or somebody next to you: move over */
    for(const o of all||[]){if(o===q)continue;const a=o.s-q.s,b=o.side-q.side;if(a>-5&&a<11&&Math.abs(b)<2.3){if(a>0&&o.v<q.v+1||Math.abs(a)<4)q.want=clamp(o.side+(b>0||b==0&&q.side>0?-2.7:2.7),-half,half);if(a>1&&a<6&&Math.abs(b)<1.6)want=Math.min(want,o.v-1)}}
    if(me){const dx=me.x-q.x,dz=me.z-q.z,a=dx*at_(q,'tx')+dz*at_(q,'tz'),b=dx*-at_(q,'tz')+dz*at_(q,'tx');if(a>0&&a<10+q.v*.25&&Math.abs(b)<2.4&&Math.abs(me.v)<q.v+2){q.want=clamp(q.side+(b>0?-3:3),-half,half);if(a<7&&Math.abs(b)<1.8)want=Math.min(want,Math.max(4,Math.abs(me.v)))}}
    /* traffic is overtaken */
    if(!Traffic.quiet)for(const o of Traffic.cars){const dx=o.x-q.x,dz=o.z-q.z;if(dx*dx+dz*dz>3600)continue;const a=dx*at_(q,'tx')+dz*at_(q,'tz'),b=dx*-at_(q,'tz')+dz*at_(q,'tx');if(a>-2&&a<14+q.v*.8&&Math.abs(b)<2.7){q.want=clamp(q.side+(b>0?-1:1)*(b>0==q.side>-half+1.2||b<=0?3.2:3.2),-half,half);if(Math.abs(q.want-q.side)<.3)q.want=clamp(q.side+(b>0?3.2:-3.2),-half,half)}}
    q.want=clamp(q.want,-half,half);if(q.v<want)q.v=Math.min(want,q.v+q.acc*(1-(q.v/(q.top*1.12))**2)*dt);else q.v=Math.max(want,q.v-24*dt);q.cool-=dt;
    q.side+=clamp((q.want-q.side)*2.2,-4.2,4.2)*Math.min(1,q.v/12)*dt;q.s+=q.v*dt;place(q,dt);
  }
  const at_=(q,k)=>q[k]||0;
  function place(q,dt){
    const p=Ways.on(q.line,q.s,q.side,at),k=q.fresh?1:Math.min(1,dt*10);q.tx=p.tx;q.tz=p.tz;q.x=q.fresh?p.x:q.x+(p.x-q.x)*Math.min(1,dt*14);q.z=q.fresh?p.z:q.z+(p.z-q.z)*Math.min(1,dt*14);let a=p.yaw-(q.want-q.side)*.05*Math.min(1,q.v/15)-q.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));q.steer=clamp(-a*3-p.b*18,-1,1);q.yaw+=a*k;
    const y=W().floorAt(q.x,q.z,(q.fresh?p.y:q.y)+2.5).y;q.y=q.fresh?y:q.y+(y-q.y)*Math.min(1,dt*13);q.fresh=false;const me=W().me;q.far=me?Math.hypot(q.x-me.x,q.z-me.z):0;q.o.group.visible=q.far<900;if(q.o.group.visible)W().pose(q.o,q,dt);
  }
  /* your car against it: both feel it */
  function touch(q,nx,nz,me){const dx=nx-q.x,dz=nz-q.z,d=dx*dx+dz*dz;if(d>5.3||Math.abs(q.y-me.y)>2.4)return null;const l=Math.sqrt(d)||1,b=dx*-q.tz+dz*q.tx;q.side-=Math.sign(b)*.12;q.want=q.side-Math.sign(b)*1.2;if(q.cool<0){q.cool=.5;q.v*=.965}q.hits=(q.hits||0)+(q.knock>W().clock?0:1);q.knock=W().clock+.8;return [q.x+dx/l*2.32,q.z+dz/l*2.32]}
  const drop=q=>W().dropCar(q.o);
  /* cars about as good as yours, best first */
  function mates(n){const v=c=>c.stats.top+c.stats.acc*.6,mine=v(MINE),l=CARS.filter(c=>!c.prize&&!c.bike&&!c.cop&&c.id!=MINE.id).sort((a,b)=>Math.abs(v(a)-mine)-Math.abs(v(b)-mine)).slice(0,n+2);return Array.from({length:n},(_,i)=>l[i%l.length].id)}
  return {make,drive,place,touch,drop,mates};
})();

const Dash=(()=>{
  const now=()=>performance.now(),W=()=>Island.inside,PAY=[90,200,450],HOLD=3,MISS=4,PRIZE=[120,85,60,45,35,30,25,25],TH=['1st','2nd','3rd','4th','5th','6th','7th','8th'],NAMES=['Nova','Rico','Lola','Turbo Tim','Benny','Maya','Ace','Kit'],HUES=['#ff5a3c','#38d3c4','#ff9d3c','#a06bff','#7bd94a','#ff6fa8'];
  /* pieces of roads: name, from metre, to metre. laps: a circuit */
  const COURSE=[
    {name:'Round the blocks',w:CITY,way:[['h1',240,600],['v5',120,480],['h4',600,240],['v2',480,120]],laps:2},
    {name:'Down to the beach',w:COAST,way:[['h5',360,0],['vines',0,1238],['ring',8238,8900]]},
    {name:'City to harbour',w:HARBOUR,way:[['h5',360,720],['port',0,1023],['ring',1795,2079],['dock1',0,500]]},
    {name:'White village',w:COAST,way:[['village',0,709],['vines',789,1238],['ring',8238,7968]],laps:2},
    {name:'Over the red bridge',w:BRIDGE,way:[['ring',8500,10378]]},
    {name:'Dust bowl',w:DESERT,way:[['dust',0,1604]],laps:2,ring:1},
    {name:'Round the docks',w:HARBOUR,way:[['dock2',130,575],['dock4',0,783]],laps:2},
    {name:'Into the jungle',w:JUNGLE,way:[['temple',0,279],['falls',0,467],['ring',6658,7208],['jungle',1086,565]],laps:2},
    {name:'Canyon run',w:CANYON,way:[['h0',360,720],['canyon',0,942],['ring',4334,4594],['west',0,300]]},
    {name:'Snow climb',w:SNOW,way:[['h0',360,0],['lake',0,1052],['summit',0,930]]},
    {name:'Take-off',w:DESERT,way:[['h3',360,720],['route8',0,1129],['ring',2964,2904],['air',0,173],['runway',680,70]]},
    {name:'Through the tunnel',w:SNOW,way:[['ring',6100,3500]]},
    {name:'Round the whole island',w:BRIDGE,way:[['ring',9000,18150]]}];
  let on=false,c=0,way=null,gates=[],at=0,go=0,friends=false,n=-1,phase='',cars=[],box=null,big=null,fin=0,sentAt=0,paid=0,shownN=-1,was=[0,0],late=0,T=null,mine={i:-1,s:0},gone=[],tries=[],astray=0;

  /* ================= THE COURSES ================= */
  const made=[];
  /* the line everybody drives, all laps one after the other, and the lights along it */
  function course(i){
    if(made[i])return made[i];Ways.build();const k=COURSE[i],segs=[];for(let l=0;l<(k.laps||1);l++)segs.push(...k.way);const line=Ways.line(Ways.along(segs)),L=line.L,g=[],every=L>8000?520:k.w==CITY?120:clamp(L/10,170,300),m=Math.max(1,Math.round((L-60)/every));
    for(let q=1;q<=m;q++){const d=q<m?60+(L-60)*q/m:L-1,p=Ways.on(line,d);g.push([p.x,p.z,d,p.tx,p.tz])}return made[i]={line,L,g};
  }
  const best=i=>Save.rec['d'+i]||0,stars=i=>Save.rec['dm'+i]||0,size=i=>clamp(course(i).L/2600,.8,2.4),clock=ms=>{const t=ms/1000,m=Math.floor(t/60);return (m?m+':'+(t%60<10?'0':''):'')+(t%60).toFixed(2)};
  /* where it begins: that is where the sign stands */
  const spot=i=>{const p=Ways.on(course(i).line,30);return {x:p.x,z:p.z,y:p.y,yaw:p.yaw}};

  /* ================= DRIVING ================= */
  function set(i,mates){
    Jobs.stop(false);Fun.quit();quit();Island.shut();c=i;way=course(i);gates=way.g;at=0;fin=0;late=0;astray=0;friends=mates;on=true;shownN=-1;const me=W().me,k=mates?Math.max(0,Net.list.findIndex(p=>p.id==Net.me)):0,E=mates?0:[5,5,4,3][ECO],row=mates?k>>1:E>>1,wide=Math.min(2.4,way.line.w[2]/2-2.2),p=Ways.on(way.line,34-row*8,(mates?k:E)%2?wide:-wide);
    clearWay();Traffic.quiet=!mates||true;W().land(p.x,p.z,p.yaw,p.y+1.5);me.nos=Math.max(.7,me.nos);was=[me.x,me.z];mine={i:-1,s:34-row*8};big.hidden=false;big.textContent='';light();
    if(!mates){go=now()+HOLD*1000;/* they are easier to beat until you have won, and easier still each time they beat you. After that they really try */
      const won=stars(i)>2,base=won?.975:.885-.022*Math.min(3,tries[i]||0),grip=won?18.5:15.2-.6*Math.min(3,tries[i]||0),ids=Racer.mates(E),off=Math.floor(Math.random()*8);for(let q=0;q<E;q++){const id=ids[q],top=D.top*(base-[0,.022,.05,.08,.115][q]),o=Racer.make(id,{...newCfg(CAR[id]),paint:HUES[q],no:q+2},way.line,{s:34-(q>>1)*8,side:q%2?wide:-wide,top,hold:grip-q*.8,acc:D.acc*((won?1:.92)-q*.03),name:NAMES[(off+q)%8],nr:q});cars.push(o)}}
  }
  /* ramps stand beside the course during a race, not on it */
  function clearWay(){const TH2=Land.things;for(const j of Tricks.ramps){if(j<0||TH2.gone[j])continue;const f=Ways.find(way.line,TH2.x[j],TH2.z[j]);if(f.d<10){Land.hide(j);gone.push(j)}}}
  const back=()=>{for(const j of gone)Land.hide(j,false);gone=[]};
  function clear(){for(const q of cars)Racer.drop(q);cars=[]}
  function light(){const l=[];for(let k=0;k<3&&at+k<gates.length;k++){const g=gates[at+k],last=at+k==gates.length-1;l.push({x:g[0],z:g[1],y1:way.line.y[Math.min(way.line.n-1,Math.round(g[2]/way.line.d))],r:k?6:last?9:7.5,c:last?'#38d37a':k?'#5b8dff':'#ffcb05',main:!k})}Guide.set(l,at==gates.length-1?'Finish':'')}
  const frozen=()=>on&&now()<go;
  /* near enough, or over the line beside it */
  function through(g,me,last){const x=me.x-g[0],z=me.z-g[1],d=Math.hypot(x,z);if(d<(last?11:10.5))return true;return d<(last?40:27)&&x*g[3]+z*g[4]>=0&&(was[0]-g[0])*g[3]+(was[1]-g[1])*g[4]<0}
  function frame(dt,me){
    if(!on)return;const t=now(),run=t>=go,s=(t-go)/1000;if(Island.busy)return stop();
    if(!run){const k=Math.ceil(-s);if(k!=shownN&&k<=HOLD){shownN=k;big.textContent=String(k);Sound.count(false)}if(go>1e14)big.textContent=''}
    else if(shownN!=0){shownN=0;big.textContent='Go!';Sound.count(true);setTimeout(()=>{if(big&&shownN==0)big.hidden=true},700)}
    /* where you are along the line. Whoever has lost it for a second is looked for further on as well */
    {const l=way.line,i=mine.i<0?Math.round(mine.s/l.d):mine.i,w=astray>1?Math.round(300/l.d):16,f=Ways.find(l,me.x,me.z,i+w-16,w);if(f.d<(astray>1?26:60)){mine.i=f.i;mine.s=f.s}astray=f.d>26&&run?astray+dt:0}
    /* they wait for you a little when they are far ahead, and try harder when they are behind */
    for(const q of cars){if(q.s>=way.L-1){if(!q.t){q.t=s}q.o.group.visible=q.far<900&&s-q.t<1.5;q.v*=.97;continue}if(run)Racer.drive(q,dt,1+clamp((mine.s-q.s)/320,-.13,q.nr<2?.06:.04),me,cars);else Racer.place(q,dt)}
    if(run&&!fin)for(let j=at;j<gates.length&&j<at+3;j++){if(!through(gates[j],me,j==gates.length-1))continue;
      /* a light you missed costs time, but you do not have to turn round for it */
      if(j>at){late+=(j-at)*MISS;Island.note(`Missed a light: +${(j-at)*MISS} seconds`);Sound.bad()}else if(j<gates.length-1)Sound.coin(6);
      at=j+1;mine.i=Math.round(gates[j][2]/way.line.d);me.nos=Math.min(1,me.nos+.14);if(at>=gates.length){fin=Math.max(1,Math.round((s+late)*1000));finish()}else light();break}
    /* and one you drove past far away from it counts as missed too, so that nobody has to look for it */
    if(run&&!fin&&on){let k=0;while(at<gates.length-1&&mine.s>gates[at][2]+40){at++;k++}if(k){late+=k*MISS;Island.note(`Missed ${k>1?k+' lights':'a light'}: +${k*MISS} seconds`);Sound.bad();light()}}
    was=[me.x,me.z];if(!on)return;Guide.say(run?clock(fin||(s+late)*1000):'',place());Guide.frame(me,false);
    /* news for the host, said again until it has been heard */
    if(friends&&run&&t-sentAt>400){const g=Net.game;if(fin&&!g.ms[Net.me]){sentAt=t;Net.claim({k:'fin',ms:fin})}else if(at>g.at[Net.me]){sentAt=t;Net.claim({k:'gate',g:at})}}
  }
  const ahead=()=>cars.filter(q=>q.t||q.s>mine.s).length;
  /* which place you are in */
  function place(){const l=`${at} of ${gates.length}`;if(!friends)return `${TH[ahead()]} of ${cars.length+1}`;const r=rank();return `${l}, ${TH[Math.max(0,r.findIndex(p=>p.id==Net.me))]}`}
  function rank(){const g=Net.game;return Net.list.filter(p=>p.can>2).sort((a,b)=>{const x=g.ms[a.id],y=g.ms[b.id];if(x&&y)return x-y;if(x||y)return x?-1:1;const i=p=>p.id==Net.me?at:g.at[p.id],d=p=>{const s=Island.spot(p.id),k=gates[Math.min(i(p),gates.length-1)];return s&&k?Math.hypot(s[0]-k[0],s[1]-k[1]):1e9};return i(b)-i(a)||d(a)-d(b)})}
  function finish(){
    if(friends){Guide.set(null);Sound.good();Island.note(`Finished in ${clock(fin)}`);tally('friend');return}
    /* lost seconds count: whoever comes home before they are over is ahead of you */
    const i=c,ms=fin,old=best(i),had=stars(i),list=[...cars.map(q=>[q.name,q.t||ms/1000-late+(way.L-q.s)/Math.max(14,q.v),0]),['You',ms/1000,1]].sort((a,b)=>a[1]-b[1]),pl=list.findIndex(q=>q[2]),got=Math.max(had,pl==0?3:pl<3?2:1);let prize=0;for(let m=had;m<got;m++)prize+=round(PAY[m]*size(i)/10)*10;
    const rec=!old||ms<old;tries[i]=pl?(tries[i]||0)+1:0;if(rec)Save.rec['d'+i]=ms;if(got>had)Save.rec['dm'+i]=got;const pay=round(way.L*.1*(1+Math.min(30,level())/22)*[1,.75,.6,.45,.35,.3][pl]);addCoins(prize+pay);addXp((prize+pay)*.5);tally('islerace');if(!pl)tally('islewin');keep(1);const e=$('icoins');if(e)e.textContent=num(Save.coins);Sound[pl<3?'good':'cash']();
    quit();Fun.did('race',{i,pl,got,had});Island.sheet('dashdone',{i,ms,rec,was:old,got,had,prize:prize+pay,pl,list});
  }
  function quit(){if(on)Traffic.quiet=false;on=false;friends=false;clear();back();Guide.set(null);if(big)big.hidden=true}
  function stop(){if(on)quit()}
  /* puts you back on the course, a little way behind where you left it */
  function reset(){if(!on||now()<go)return false;const p=Ways.on(way.line,Math.max(1,mine.s-6),0);W().land(p.x,p.z,p.yaw,p.y+1.5);was=[p.x,p.z];astray=0;return true}
  function meet(nx,nz){if(!on||now()<go)return null;for(const q of cars){if(q.t)continue;const r=Racer.touch(q,nx,nz,W().me);if(r)return r}return null}

  /* ================= WITH FRIENDS ================= */
  const playing=()=>Net.game.kind=='dash';
  function start(i,team){const l=Net.list;if(l.length<2)return Net.set({kind:'lobby'});Net.set({kind:'dash',team:team||null,course:i,phase:'wait',at:Array(8).fill(0),ms:Array(8).fill(0),gain:Array(8).fill(0),ends:now()+30000})}
  function judge(){
    const g=Net.game,t=now();if(!playing()||!Net.host)return;const l=Net.list.filter(p=>p.can>2),to=(p,s)=>{g.phase=p;g.ends=t+s*1000;Net.share()};
    if(g.phase=='wait'){if(l.every(p=>p.id==Net.me?on&&n==g.n:Net.news(p.id))||t>g.ends)to('count',4);return}
    if(g.phase=='count'){if(t>g.ends)to('run',900);return}
    if(g.phase!='run')return;const home=l.filter(p=>g.ms[p.id]);if(home.length&&g.ends-t>60000)to('run',60);
    if(home.length==l.length||t>g.ends){const s=size(g.course);[...home].sort((a,b)=>g.ms[a.id]-g.ms[b.id]).forEach((p,i)=>g.gain[p.id]=Math.round(PRIZE[i]*s*(l.length>1?1:.2)));const w=g.team&&score();if(w&&w.won>=0)for(const p of l)if(g.team[p.id]==w.won)g.gain[p.id]+=40;to('over',36e5)}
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
  const row=(k,n)=>h('span',{class:'stars3'},[0,1,2].map(m=>h('i',{class:n>m?'on':'',style:n>m?'--m:#ffcb05':''},picto('star'))));
  function page(){
    if(on&&!friends)return [h('h2',{class:'sheethead'},COURSE[c].name),h('button',{class:'cta',onclick:press(()=>{Island.shut();set(c,false)})},picto('again'),'Start again'),h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();stop()})},'Give up')];
    return [h('h2',{class:'sheethead'},'Races'),h('ol',{class:'ghosts dashes'},COURSE.map((k,i)=>h('li',{},h('button',{onclick:press(()=>set(i,false))},h('i',{},picto('w'+k.w)),h('span',{},h('b',{},k.name),h('small',{},`${(course(i).L/1000).toFixed(1)} km${k.laps?`, ${k.laps} laps`:''}${best(i)?', best '+clock(best(i)):''}`)),row(k,stars(i)))))),h('p',{class:'dim note'},'Win a race for three stars. Second or third place gives two, coming home gives one.')]}
  function donePage({i,ms,rec,was,got,had,prize,pl,list}){return [h('div',{class:'sign result '+(pl<3?'y':'')},picto('goal'),h('h2',{},pl?`${TH[pl]} place`:'You win!'),h('span',{},COURSE[i].name)),h('div',{class:'dashstars'},row(0,pl==0?3:pl<3?2:1)),
    h('ol',{class:'dashlist'},list.map(([nm,t,me],q)=>h('li',{class:me?'me':''},h('em',{},String(q+1)),h('b',{},nm),h('span',{},clock(t*1000))))),h('p',{class:'say bigpay'},coin(),h('b',{},num(prize)),rec&&was?h('small',{},'New best time!'):null),h('button',{class:'cta',onclick:press(()=>nextRun(()=>set(i,false)))},picto('again'),'Again'),h('button',{class:'cta quiet',onclick:press(()=>Island.sheet('dash'))},'Other races')]}
  function wake(b){T=W().T;box=b;on=false;n=-1;phase='';cars=[];gone=[];big=h('b',{class:'bigcount',hidden:true});b.insertBefore(big,$('imenu'))}
  function sleep(){if(!box)return;stop();n=-1;box=null;big=null}
  return {COURSE,winners,wake,sleep,begin,end,start,judge,claim,clean,news,frame,meet,stop,page,donePage,spot,stars,best,clock,row,set:i=>set(i,false),get medals(){return COURSE.reduce((q,_,i)=>q+stars(i),0)},reset,get on(){return on},get astray(){return on?astray:0},get frozen(){return frozen()},test:{course,get at(){return at},get gates(){return gates},get cars(){return cars},get mine(){return mine},get way(){return way}}};
})();
