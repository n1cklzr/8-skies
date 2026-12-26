/* THE FIRST DRIVE: half a minute that shows a new player steering, nitro and close passes, on an empty road where nothing can go wrong.
   When it is over the same drive simply goes on as an Endless run. */
'use strict';
const Lesson=(()=>{
  let step=-1,left=0,right=0,goneL=0,goneR=0,burnt=0,passes=0,tries=0,target=null,rest=0,box=null,from=0;
  const touch=()=>matchMedia('(pointer:coarse)').matches,wanted=()=>!Save.st.lesson&&!Save.st.runs;
  const STEPS=[
    ()=>({ic:'buttons',t:!touch()?'Press ← and → to steer':{buttons:'Hold the arrows to steer',swipe:'Slide a finger to steer',tilt:'Tilt the phone to steer'}[Save.set.steer],s:'Go left, then right.',n:2,at:(left?1:0)+(right?1:0)}),
    ()=>({ic:'nos',t:touch()?`Hold ${MINE.ev?'Boost':'Nitro'}`:'Hold the space bar for nitro',s:'Stunts fill the bottle again.',n:1,at:Math.min(1,burnt/1.1)}),
    ()=>({ic:'close',t:'Now pass very close',s:tries>1?'Closer! Less than a metre between you.':'Go past it without touching it.',n:2,at:passes})
  ];
  function sign(){
    if(step<0||!STEPS[step]){box?.remove();box=null;document.body.classList.remove('teach');return}
    const q=STEPS[step](),key=step+q.t+q.s;
    if(!box){box=h('div',{id:'teach',class:'sign b',role:'status'});document.body.append(box);document.body.classList.add('teach')}
    if(box.dataset.key!=key){box.dataset.key=key;box.replaceChildren(h('div',{class:'diamond'},picto(q.ic)),h('div',{},h('b',{},q.t),h('span',{},q.s),h('div',{class:'dots'},Array.from({length:q.n},()=>h('i',{},h('u'))))),h('button',{class:'tapok',onclick:e=>{e.stopPropagation();Sound.tap();done(true)}},'Skip'));box.classList.remove('in');void box.offsetWidth;box.classList.add('in')}
    [...box.querySelectorAll('.dots u')].forEach((u,i)=>u.style.transform=`scaleX(${Math.min(1,Math.max(0,q.at-i))})`);box.hidden=mode!='play';
  }
  function next(){step++;rest=.9;Sound.good();if(step==1)G.nos=1;if(step==2)target=null;if(step>2)done()}
  /* one slow car in the way, always in the lane you are not in */
  function send(){const lane=G.x<-1.5?0:G.x>1.5?2:1,z=G.z+120,c=vehicle(z,lane,true);Object.assign(c,{x:LANES[lane],to:lane,v:17,wait:1e9,c:'#2e7fb8'});cars=[c];target=c}
  function tick(dt){
    if(step<0)return;if((rest-=dt)>0)return sign();
    if(step==0){const d=G.x-(from??G.x),k=steerInput();from=G.x;if(k<-.05&&d<0)goneL-=d;if(k>.05&&d>0)goneR+=d;left=goneL>1.3;right=goneR>1.3;if(left&&right)next()}
    else if(step==1){if(G.burn)burnt+=dt;else G.nos=Math.min(1,G.nos+dt*.3);if(burnt>=1.1)next()}
    else if(step==2){
      if(!target)send();else if(target.z+target.l<G.z-4||target.hit){if(target.good){passes++;tries=0}else tries++;target=null;if(passes>=2||tries>4)return next();rest=.5}
    }
    sign();
  }
  /* race.js tells about every stunt */
  const did=k=>{if(step==2&&target&&['close','razor','truck'].includes(k))target.good=true};
  function begin(){step=0;left=right=goneL=goneR=burnt=passes=tries=0;target=null;rest=1.2;from=null;cars=[];coins=[];things=[];G.nextPow=G.nextWx=G.nextCoins=1e9}
  function stop(){step=-1;sign()}
  function done(skip){
    const first=!Save.st.lesson;Save.st.lesson=1;stop();if(RUN.mode!='lesson')return;
    RUN.mode='endless';G.lives=3;G.chill=20;G.nextCoins=G.z+140;G.nextPow=G.z+420+Math.random()*150;G.nextWx=G.z+900;G.z0=G.z;G.world=null;for(let z=G.z+130;z<G.z+320;z+=48)spawn(z);layStrip();
    if(!skip&&first){earn('lesson',100,0);feed('Lesson done!',100,1,0,'check')}else feed('Off you go!',0,1,0,'endless');Sound.good();keep(1);
  }
  return {begin,tick,did,stop,wanted,get on(){return step>=0}};
})();
