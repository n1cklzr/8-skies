/* THE TITLE: what you see when the game opens. Your car drives along the road, from one sky to the next, until you tap.
   Then it slides to a stop in front of you and the main screen is there. The page itself holds the logo, so it shows before the game has loaded. */
'use strict';
const Title=(()=>{
  const box=document.getElementById('title'),part=c=>box.querySelector(c),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const AWAY=.52,HOME=2.55,FAST=31,LONG=8.6,SLIDE=1.1,PATH=FAST*SLIDE/2.4;      /* the car's angle while driving and when parked, metres a second, seconds per sky, seconds of sliding and how far that takes */
  part('.mark').append(wordmark('#fff','rgba(20,24,31,.4)'));
  const waits=new Set(['game','account','car']),puffs=[];
  let on=true,next='home',t=0,world=0,slide=null,turning=false,quiet=false;

  /* after a reload by the game itself (a new version, progress from another phone) you are not asked to tap again */
  const pass=()=>{if(!on)try{sessionStorage.setItem('skiesIn',Date.now())}catch{}};
  const passed=()=>{try{const v=sessionStorage.getItem('skiesIn');sessionStorage.removeItem('skiesIn');return v!=null&&Date.now()-v<15000}catch{return false}};

  /* the last line of race.js calls this once every part of the game is there */
  function begin(){
    next=U.view;if(passed()){on=false;box.remove();return}
    U.view='title';world=startWorld();Object.assign(Studio.spin,{a:AWAY,v:0,idle:0});if(!still)SET.v=FAST;buildRoute(ORDER);company();
    setTimeout(()=>done('car'),9000);done('game');
    addEventListener('keydown',e=>{if(on&&!e.repeat&&!waits.size&&!quiet&&!/^(Tab|Shift|Alt|Control|Meta)/.test(e.key)){e.preventDefault();enter()}});
  }
  /* the tap counts from the moment everything is ready */
  function done(what){
    if(!on)return;if(what=='car'&&waits.has('car'))Studio.enter(-.42);waits.delete(what);if(waits.has('game'))return;hello();
    if(waits.size)return;box.classList.add('ready');part('.tap').textContent=matchMedia('(pointer:fine)').matches?'Click to start':'Tap to start';
  }
  function hello(){
    const n=Save.nick,back=(Save.st.runs||0)>0;part('.hello').textContent=n?`Welcome${back?' back':''}, ${n}`:back?'Welcome back':'Welcome to 8 Skies';
    part('.news').textContent=!back?'One road through eight skies':Holiday.ready?'There is a present for you':giftReady()?'Your daily gift is ready':`Level ${level()}`;
  }
  /* somebody has to log in first: the logo stays, the rest makes room */
  function hush(v){quiet=v;box.classList.toggle('quiet',v)}

  function enter(){
    if(!on||waits.size||quiet)return;on=false;Sound.tap();wholeScreen();box.classList.add('gone');setTimeout(()=>box.remove(),700);
    SET.v=SET.run=0;SET.passers=[];puffs.length=0;Object.assign(Studio.spin,{v:0,idle:0});
    if(still||!Studio.ok||next!='home')Studio.spin.a=HOME;else{slide={t:0,a:Studio.spin.a};SET.run=-PATH;setTimeout(Sound.tyre,60)}
    go(next);
  }

  /* some traffic on the road ahead */
  function company(){SET.passers=[];if(still)return;for(let i=0;i<5;i++){const way=i%2,c=CAR[pick(STREET)];SET.passers.push({model:c.id,x:way?-4.3:4.3,z:worldStart(world)+SPOT[world]+SET.run+45+i*52,v:way?-26:17+i,on:way,w:c.W,l:c.L,c:pick(PAINT),lane:0})}}
  function turn(){
    turning=true;box.classList.remove('live');
    setTimeout(()=>{turning=false;if(!on)return;const all=EIGHT.map(e=>e[0]);world=all[(all.indexOf(world)+1)%8];t=SET.run=0;stageSet();company();setTimeout(()=>on&&box.classList.add('live'),90)},420);
  }
  /* every frame while the road is on screen. True means it is moving and has to be drawn again */
  function tick(dt){
    const spin=Studio.spin;
    if(slide){
      if(U.view!='home'||spin.drag){slide=null;SET.v=SET.run=0;U.dirty=2;return false}
      const k=Math.min(1,(slide.t+=dt)/SLIDE),left=1-k;spin.a=slide.a+(HOME-slide.a)*(1-left**2.6);spin.v=spin.idle=0;SET.v=FAST*left**1.4;SET.run=-PATH*left**2.4;
      if(k<.72&&puffs.length<(ECO>2?8:26))for(const s of[-1,1])puffs.push({x:s*.8+Math.random()*.5-.25,y:.35,z:SET.run+(Math.random()-.5)*1.6,r:.5,t:0});
      if(k==1){slide=null;SET.v=SET.run=0;U.dirty=2}
    }
    for(let i=puffs.length-1;i>=0;i--){const p=puffs[i];p.t+=dt;p.r+=dt*1.5;p.y+=dt*.5;if(p.t>1)puffs.splice(i,1)}
    if(slide||puffs.length)return true;
    if(!on||U.view!='title')return false;
    if(Studio.ok||U.flat)if(!turning&&!box.classList.contains('live'))box.classList.add('live');
    if(still)return false;
    t+=dt;spin.a=AWAY+Math.sin(CLOCK*.45)*.09;spin.v=spin.idle=0;SET.v=FAST;SET.run+=FAST*dt;
    if(t>2){const all=EIGHT.map(e=>e[0]);Sky.work([all[(all.indexOf(world)+1)%8]],ECO>1?2:3)}
    if(t>LONG&&!turning)turn();
    return true;
  }
  /* the smoke of the sliding tyres, painted on the road behind the car */
  function smoke(){const z=worldStart(SET.w)+SPOT[SET.w];for(const p of puffs){const q=P(p.x,p.y,z+p.z);glowAt(q,p.r*q[2],'#c9ccd4',.17*(1-p.t)*Math.min(1,p.t*9))}}

  document.getElementById('enter').onclick=enter;
  return {begin,done,hush,tick,smoke,pass,enter,get on(){return on},get world(){return world}};
})();
