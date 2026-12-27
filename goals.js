/* GOALS: badges for everything you do, and one big event every week with a car that cannot be bought. */
'use strict';
const BADGES=[
  ['close','close','Close passes',[100,1000,5000]],['needle','needle','Cars split in two',[25,250,1000]],['dodge','dodge','Last second dodges',[25,250,1000]],['km','top','Kilometres driven',[50,500,2500]],
  ['escape','escape','Police escapes',[5,50,200]],['cop','cop','Police cars wrecked',[10,100,400]],['block','block','Roadblocks beaten',[10,75,300]],['wild','slide','Storms and slides survived',[5,40,150]],['rivals','rival','Rivals beaten',[3,12,25],()=>RIVALS.filter(r=>Save.riv[r.id]).length],
  ['chiefs','lawstar','Police chiefs beaten',[1,2,4],()=>CHIEFS.filter(c=>Save.st['chief_'+c.id]).length],['level','star','Driver level',[5,20,40],()=>level()],['cars','cars','Cars in your garage',[3,8,16],()=>Object.keys(Save.own).length],
  ['drift','drift','Best drift',[2000,10000,50000],()=>Save.rec.drift||0],['jump','jump','Longest jump in metres',[80,150,250],()=>Math.floor((Save.rec.jump||0)/10)],['chest','chest','Treasures found',[5,25,50],()=>Save.tr.length],['cams','cam','Speed cameras passed',[5,10,14],()=>Object.keys(Save.cams).length],
  ['story','book','Chapters of the story',[3,12,24],()=>Story.done()],['trucks','truck','Boss trucks stopped',[1,2,4],()=>RIGS.filter(Rigs.beat).length],['medals','ghost','Ghost race medals',[3,12,24],()=>Ghosts.count],['guests','taxi','Taxi guests',[10,100,500]],['parcels','pack','Parcels delivered whole',[10,100,500]],['loot','escape','Getaways',[3,25,100]],['gates','goal','Stars in island races',[3,15,39],()=>Dash.medals],['stars','star','Stars on the island',[15,75,155],()=>Save.st.stars||0],['boards','smash','Yellow boards smashed',[8,24,48],()=>Tricks.boards],['homes','house','Houses',[1,4,8],()=>Homes.count],['friendWins','friends','Races won against friends',[1,10,50]],['days','daily','Days in a row',[3,7,30],()=>Save.dl.n||0],['missions','missions','Missions done',[5,40,150]]
].map(([id,ic,t,n,get])=>({id,ic,t,n,v:get||(()=>Math.floor(Save.st[id]||0))}));
const BADGE_PAY=[100,500,2000],BADGE_NAME=['Bronze','Silver','Gold'];
const WEEKS=[{ev:'close',n:300,ic:'close',t:n=>`Make ${n} close passes`},{ev:'drift',n:60000,ic:'drift',t:n=>`Drift for ${num(n)} points on the island`},{ev:'km',n:90,ic:'top',t:n=>`Drive ${n} km`},{ev:'escape',n:16,ic:'escape',t:n=>`Escape the police ${n} times`},
  {ev:'jump',n:6000,ic:'jump',t:n=>`Jump ${num(n)} metres on the island`},{ev:'needle',n:60,ic:'needle',t:n=>`Split two cars ${n} times`},{ev:'cop',n:30,ic:'cop',t:n=>`Wreck ${n} police cars`},{ev:'dodge',n:70,ic:'dodge',t:n=>`Pull off ${n} last second dodges`}];
const Goals=(()=>{
  const STEPS=[[.25,300],[.5,700],[1,3000]];
  /* weeks run from Monday to Sunday by the clock on your wall */
  const day0=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)},week=()=>Math.floor((day0()+3)/7),left=()=>7-(day0()+3)%7;
  const now=()=>{const w=week(),q=WEEKS[w%WEEKS.length],pool=CARS.filter(c=>c.prize=='week');return {id:'w'+w,q,car:pool[w%pool.length]}};
  const mine=()=>{const w=now();if(Save.wk?.id!=w.id)Save.wk={id:w.id,best:0,got:0};return Save.wk};
  const say=(t,c,ic)=>{if(mode=='play'&&U.view=='race')feed(t,c,1,0,ic);else if(U.view=='open')Island.note(t+(c?` +${num(c)}`:''));else cheer(t+(c?`: ${num(c)} coins`:''))};
  onTally=(ev,n)=>{const w=now();if(w.q.ev!=ev)return;const m=mine();m.best=Math.round((m.best+n)*100)/100;
    while(m.got<3&&m.best>=STEPS[m.got][0]*w.q.n){const s=STEPS[m.got++];if(m.got==3&&w.car&&!Save.own[w.car.id]){Save.own[w.car.id]=newCfg(w.car);say(`Weekly event won! The ${w.car.name} is yours`,0,'star')}else{addCoins(s[1]);say(m.got==3?'Weekly event won!':`Weekly event: step ${m.got}`,s[1],'star')}Sound.good();keep(1)}};
  /* one badge at a time is a small party; somebody who comes back with a lot of driving behind them gets them all in one go */
  function check(){
    const due=[];for(const b of BADGES)for(let at=Save.ach[b.id]||0;at<3&&b.v()>=b.n[at];at++)due.push([b,at]);if(!due.length)return;
    const all=due.length>2?due:due.slice(0,1);let c=0;for(const [b,at] of all){Save.ach[b.id]=at+1;c+=BADGE_PAY[at]}addCoins(c);
    const [b,at]=all[0];say(all.length>1?`${all.length} badges earned`:`${BADGE_NAME[at]} badge: ${b.t}`,c,all.length>1?'star':b.ic);Sound.good();keep(1);if(U.view=='badges')paint()}
  setInterval(()=>{if(!document.hidden&&mode!='over'&&!Title.on&&!(U.view=='race'&&(mode!='play'||Lesson.on||G.time<8)))check()},2600);
  const count=()=>BADGES.reduce((n,b)=>n+(Save.ach[b.id]||0),0);
  const card=()=>{const w=now(),m=mine(),p=Math.min(1,m.best/w.q.n),own=w.car&&Save.own[w.car.id],show=w.q.ev=='km'?Math.floor(m.best*10)/10:num(Math.floor(m.best));return h('section',{class:'sign b week'},h('div',{class:'weekhead'},h('h2',{},'This week'),h('small',{},left()==1?'Last day':`${left()} days left`)),h('p',{},w.q.t(w.q.n)),
    h('div',{class:'weeksteps'},h('u',{style:`width:${p*100}%`}),STEPS.map(([s,c],i)=>h('i',{class:m.got>i?'got':'',style:`left:${s*100}%`},m.got>i?picto('check'):i==2?picto(own?'coin':'star'):picto('coin')))),
    h('div',{class:'num weeknum'},h('span',{},`${show} of ${num(w.q.n)}`),h('span',{},m.got>2?'All done!':m.got==2&&!own?`Next: ${w.car.name}`:['Next: ',coin(),` ${num(STEPS[m.got][1])}`])),
    w.car?h('button',{class:'trophy',onclick:press(()=>{U.look=w.car.id;go('market')})},picture(w.car,newCfg(w.car)),h('div',{},h('b',{},own?`You own the ${w.car.name}`:w.car.name),h('span',{},own?'The last step pays 3,000 coins.':'Finish the event to win it. It cannot be bought.'))):null)};
  const page=()=>[h('div',{class:'body'},h('p',{class:'dim',style:'margin-bottom:14px'},`${count()} of ${BADGES.length*3} badges. Bronze pays 100 coins, silver 500 and gold 2,000.`),h('ul',{class:'badges'},BADGES.map(b=>{const at=Save.ach[b.id]||0,n=b.n[Math.min(2,at)],v=b.v();return h('li',{class:'t'+at},h('div',{class:'medal'},picto(b.ic)),h('div',{},h('b',{},b.t),h('div',{class:'way-bar'},h('i',{style:`width:${at>2?100:Math.min(1,v/n)*100}%`})),h('small',{class:'num'},at>2?`Gold! ${num(v)}`:`${num(Math.min(v,n))} of ${num(n)} for ${BADGE_NAME[at].toLowerCase()}`)))})))];
  return {card,page,count,now,mine,check};
})();
