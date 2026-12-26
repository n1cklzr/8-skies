/* GHOST RACES: the same road with the same traffic for everybody, in each of the eight worlds. Your best drive is kept and drives along
   the next time as a car you can see through; so do your friends' best drives, and three pace cars that are always there. */
'use strict';
const Ghosts=(()=>{
  const STEP=.2,MEDALS=[['Bronze',46,300,'#d79a5b'],['Silver',32,900,'#c9d1d6'],['Gold',24.5,3000,'#ffcb05']];
  let own={},world=null,pick='',tape=null,foe=null,lists=new Map(),wait=false,msg='';
  try{own=JSON.parse(localStorage.getItem('skiesGhosts')||'{}');if(!own||own.who&&Save.nick&&own.who!=Save.nick||typeof own!='object')own={}}catch{own={}}
  const keepOwn=()=>{own.who=Save.nick||'';try{localStorage.setItem('skiesGhosts',JSON.stringify(own))}catch{}};
  const best=w=>Save.rec['g'+w]||0,medal=w=>Save.rec['gm'+w]||0,sec=ms=>(ms/1000).toFixed(2)+' s',at=()=>world=world!=null&&worldOpen(world)?world:startWorld();
  const signed=()=>Account.active&&Account.live;

  /* ---- a drive in few letters: for every fifth of a second how far you came, whether the nitro burned, and where on the road ---- */
  function pack(l){let s='',z=0;for(const [zz,x,f] of l){const d=max(0,min(127,round((zz-z)*4)));z+=d/4;s+=String.fromCharCode(d|(f?128:0),max(0,min(255,round((x+7.5)*17))))}return btoa(s)}
  function unpack(t){try{const b=atob(t),l=[];let z=0;for(let i=0;i+1<b.length;i+=2){const d=b.charCodeAt(i);z+=(d&127)/4;l.push([z,b.charCodeAt(i+1)/17-7.5,d>127])}return l.length>20?l:null}catch{return null}}
  /* the pace cars: a steady drive in the time of a medal */
  function steady(i){const T=MEDALS[i][1],l=[],v=line()/(T-1.4);let z=0;for(let t=0;t<=T+1;t+=STEP){z+=v*min(1,(t+.1)/2.6)*STEP;l.push([z,sin(t*.5+i)*4.2,false])}const k=line()/l[min(l.length-1,round(T/STEP))][0];return l.map(([z2,x,f])=>[z2*k,x,f])}

  /* ---- driving ---- */
  function begin(){
    G.x=0;G.nextPow=G.nextCoins=1e9;overhead(G.z0+line(),'Finish',1);G.plan=planRoad(dice('ghost road '+RUN.world));tape=[];const f=foe||PACE(0),c=CAR[f.car]||CAR.meister;
    G.ghost={...f,c:f.cfg?.paint||'#dfe9f2',model:c.id,x:0,z:G.z,w:c.W,l:c.L,at:0,now:0,draw:show};
  }
  const PACE=i=>({name:`${MEDALS[i][0]} pace car`,car:['nami','brezza','lm1'][i],cfg:{paint:MEDALS[i][3]},run:steady(i),ms:MEDALS[i][1]*1000,pace:i});
  function tick(dt){
    planned();while(tape.length<=G.time/STEP)tape.push([G.z-G.z0,G.x,G.burn]);
    const q=G.ghost,r=q.run,t=G.time/STEP,i=min(r.length-2,floor(t)),u=min(1.5,t-i),z=G.z0+r[i][0]+(r[i+1][0]-r[i][0])*u;q.now=(z-q.z)/max(dt,.001);q.z=z;q.x=r[i][1]+(r[i+1][1]-r[i][1])*min(1,u);q.burn=r[i][2];
    /* seconds ahead or behind: when was the ghost where you are now? */
    const d=G.z-G.z0;while(q.at<r.length-2&&r[q.at+1][0]<=d)q.at++;while(q.at>0&&r[q.at][0]>d)q.at--;const a=r[q.at],b=r[q.at+1];q.gap=(q.at+clamp((d-a[0])/max(.01,b[0]-a[0]),0,1))*STEP-G.time;
    if(q.burn)for(const e of[-.4,.4])sparks.push({x:q.x+e,y:.45,z:q.z-.2,c:'#9fe8ff',r:.15,vx:random()-.5,vy:random(),vz:q.now*.86,t:.2});
    if(G.z+D.l>=G.z0+line()){G.ms=round((G.time-(G.z+D.l-G.z0-line())/max(5,G.v))*1000);finish('ghost')}
  }
  function show(c){
    const near=abs(c.z-G.z)<7&&abs(c.x-G.x)<2.4,q=P(c.x,.05,c.z+c.l/2);glowAt(q,c.w*1.5*q[2],'#8fe6ff',clear(c.z)*.55,c.w*.5*q[2]);
    drawLow(Object.assign(Object.create(c),{fade:near?.3:.55,tag:near?'':c.name}),c.model,'#'+mix(hex(c.c),[190,235,255],.35).map(v=>round(v).toString(16).padStart(2,'0')).join(''));
  }
  /* what the end of the race says; the time, the medal and the prize are put away here */
  const called=f=>f.pace!=null?'the '+f.name.toLowerCase():f.name=='Your best'?'your best':f.name;
  function result(){
    const w=RUN.world,ms=G.ms,was=best(w),f=G.ghost,first=!was||ms<was,won=ms<f.ms,had=medal(w);let prize=0,got=had;
    for(let i=had;i<3&&ms<=MEDALS[i][1]*1000;i++){prize+=MEDALS[i][2];got=i+1}
    if(got>had){Save.rec['gm'+w]=got;G.levels.push([0,[`${MEDALS[got-1][0]} time in ${WORLDS[w].name}!`],0])}
    if(first){Save.rec['g'+w]=ms;const {has,up:u,...cfg}=FIT;own[w]={ms,car:MINE.id,cfg,tape:pack(tape)};keepOwn();lists.delete(w);send(w)}
    if(won&&!prize)prize=40;
    const next=got<3?` ${MEDALS[got][0]}: ${MEDALS[got][1].toFixed(1)} s.`:'';
    return {title:first&&was?'New best time':won?'You beat the ghost':first&&!was?'First time set':'The ghost wins',line:`${sec(ms)}. ${won?`${((f.ms-ms)/1000).toFixed(2)} s quicker than ${called(f)}.`:`${((ms-f.ms)/1000).toFixed(2)} s behind ${called(f)}.`}${was&&!first?` Your best: ${sec(was)}.`:''}${next}`,prize,good:first||won};
  }

  /* ---- everybody's drives ---- */
  async function send(w){const o=own[w];if(!o||!signed())return;try{await Account.call('ghost_save',{p_world:w,p_ms:o.ms,p_car:o.car,p_cfg:JSON.stringify(o.cfg),p_tape:o.tape});lists.delete(w)}catch{}if(U.view=='ghosts')load(w)}
  async function load(w){
    const l=lists.get(w);if(l&&(l.wait||performance.now()-l.at<20000)||!signed())return;lists.set(w,{at:0,wait:true,rows:l?.rows||[]});let rows=l?.rows||[];
    try{const r=await Account.call('ghosts',{p_world:w});rows=r.rows.filter(x=>+x.ms>0).map(x=>({n:String(x.n).slice(0,14),ms:+x.ms,car:CAR[x.c]?x.c:'pip',me:!!x.me,top:!!x.top}));
      const mine=rows.find(x=>x.me);if(own[w]&&(!mine||mine.ms>own[w].ms+1))setTimeout(()=>send(w),100);
      /* a best time from another device */
      if(mine&&(!best(w)||mine.ms<best(w))){Save.rec['g'+w]=mine.ms;keep(1)}}catch{}
    lists.set(w,{at:performance.now(),rows});if(U.view=='ghosts'&&at()==w)paint();
  }
  function rows(w){
    const l=(lists.get(w)?.rows||[]).filter(r=>!r.me).map(r=>({key:'p:'+r.n,name:r.n,ms:r.ms,sub:(r.top?'Best of all. ':'')+CAR[r.car].name})),b=best(w);
    if(b)l.push({key:'me',name:'You',ms:b,sub:own[w]?`Your best. ${CAR[own[w].car]?.name||''}`:'Your best',me:true});
    MEDALS.forEach(([n,t],i)=>l.push({key:'m:'+i,name:`${n} pace car`,ms:t*1000,sub:'Always ready',i}));return l.sort((a,b2)=>a.ms-b2.ms);
  }
  const chosen=(w,l=rows(w))=>l.find(r=>r.key==pick)||[...l].reverse().find(r=>!best(w)||r.ms<best(w))||l[0];
  async function race(w,r){
    if(wait)return;msg='';let f=null;
    if(r.i!=null)f=PACE(r.i);
    else{
      let o=r.me&&own[w]?own[w]:null;
      if(!o){wait=true;paint();try{o=await Account.call('ghost',{p_world:w,p_name:r.me?Save.nick:r.name})}catch{}wait=false}
      const run=o&&unpack(o.tape);if(!run){msg='That ghost could not be loaded. Check the internet, or pick another one.';if(U.view=='ghosts')paint();return}
      const c=Net.cleanCar(o.car,o.cfg);f={name:r.me?'Your best':r.name,car:c.car,cfg:c.cfg,run,ms:+o.ms||r.ms};
    }
    if(U.view!='ghosts')return;foe=f;start({mode:'ghost',world:w});
  }
  const again=()=>{const b=foe;if(b?.name=='Your best'&&own[RUN.world])foe={name:'Your best',car:own[RUN.world].car,cfg:own[RUN.world].cfg,run:unpack(own[RUN.world].tape),ms:own[RUN.world].ms};start({mode:'ghost',world:RUN.world})};
  function page(){
    const w=at();load(w);const l=rows(w),on=chosen(w,l);
    return [h('div',{class:'bays',role:'listbox','aria-label':'Worlds'},ORDER.map(k=>{const open=worldOpen(k),m=medal(k);return h('button',{class:'bay face'+(k==w?' on':''),role:'option','aria-selected':String(k==w),disabled:!open,onclick:press(()=>{world=k;pick='';msg='';paint()})},h('span',{class:'chiefpic ghostpic',style:m?`--g:${MEDALS[m-1][3]}`:''},picto(open?'w'+k:'lock')),h('b',{},WORLDS[k].name.split(' ').pop().replace(/^./,c=>c.toUpperCase())),h('small',{},open?best(k)?sec(best(k)):'No time':`Level ${WORLD_LEVEL[k]}`))})),
      h('div',{class:'body'},h('p',{style:'margin-bottom:12px'},`2.4 km from ${WORLDS[w].name}. Same traffic every time, no lives to lose: only the clock counts.`),
        h('div',{class:'trio medals'},MEDALS.map(([n,t,c,col],i)=>h('div',{class:medal(w)>i?'have':'',style:`--g:${col}`},picto(medal(w)>i?'check':'star'),h('b',{},n),h('span',{class:'num'},t.toFixed(1)+' s'),h('small',{},medal(w)>i?'Yours':[coin(),num(c)])))),
        h('h3',{style:'margin-top:18px'},'Who do you race?'),
        h('ol',{class:'ghosts',role:'listbox'},l.map((r,i)=>h('li',{},h('button',{class:r==on?'on':'',role:'option','aria-selected':String(r==on),onclick:press(()=>{pick=r.key;msg='';paint()})},h('i',{},String(i+1)),h('span',{},h('b',{},r.name),h('small',{},r.sub)),h('em',{class:'num'},sec(r.ms)))))),
        msg?h('p',{class:'dim',style:'margin-top:12px'},msg):h('p',{class:'dim',style:'margin-top:12px'},signed()?'Friends who have driven here show up in this list.':'Log in to see your friends here.')),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:wait,onclick:press(()=>race(w,on))},picto('ghost'),wait?'Loading…':`Race ${on.me?'your best':called({name:on.name,pace:on.i})}`))];
  }
  return {called,begin,tick,result,page,again,best,medal,MEDALS,get gold(){return ORDER.filter(w=>medal(w)>2).length},get count(){return ORDER.reduce((n,w)=>n+medal(w),0)},test:{pack,unpack,rows,get own(){return own},set foe(f){foe=f},PACE}};
})();
