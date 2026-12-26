/* THE POLICE CHIEFS: a chase the other way round. The chief drives ahead of you and uses a trick of their own; every Shock you pick up from the road hits their car.
   Enough hits before the time is up and they hand over their own car. */
'use strict';
const CHIEFS=[
  {id:'spike',name:'Sergeant Spike',car:'meister',c:'#20252e',lvl:4,hits:5,world:COAST,prize:'patrol',coins:1500,ic:'spikes',trick:'Throws spikes on two lanes. Take the free one.',line:'Nobody drives through my coast that fast.'},
  {id:'vinnie',name:'Undercover Vinnie',car:'van',c:'#ff9ec4',lvl:8,hits:5,world:JUNGLE,prize:'van',coins:4000,ic:'cream',trick:'Drops ice cream on the road. It is very slippery.',line:'Ice cream, anyone? You are under arrest.'},
  {id:'volt',name:'Captain Volt',car:'halo',c:'#20252e',lvl:13,hits:6,world:HARBOUR,prize:'volt',coins:9000,ic:'bolt',trick:'Aims at your lane, then kills your engine. Move over in time.',line:'My car needs no petrol. Yours will need a tow truck.'},
  {id:'iron',name:'Chief Iron',car:'fjell',c:'#20252e',lvl:18,hits:6,world:CANYON,prize:'swat',coins:20000,ic:'shield',trick:'Falls back and rams you off the road, and throws spikes too.',line:'I do not chase people. I go through them.'}
];
const Chiefs=(()=>{
  let box=null,shownT=-1;const by=id=>CHIEFS.find(c=>c.id==id),beat=c=>!!Save.st['chief_'+c.id],lock=c=>{const i=CHIEFS.indexOf(c);return i&&!beat(CHIEFS[i-1])?`Beat ${CHIEFS[i-1].name}`:level()<c.lvl?`Level ${c.lvl}`:''};
  const next=()=>CHIEFS.find(c=>!beat(c)&&!lock(c));
  function begin(){
    const q=RUN.chief=by(RUN.boss)||CHIEFS[0],m=CAR[q.car]||CAR.meister;G.boss={q,hits:0,clock:100,bolt:3,help:16,trick:6,spike:9,aim:null,ram:0,rest:8,c:{cop:q.car!='van',model:m.id,c:q.c,tag:q.name,x:0,tx:0,z:G.z+16,w:m.W,l:m.L,now:0,push:0,think:0,lane:1}};
    G.cops=[G.boss.c];G.nextPow=1e9;G.nextBlock=1e9;G.x=-4.3;draw();
  }
  function draw(){
    const b=G?.boss;if(!b){box?.remove();box=null;return}if(!box){box=h('div',{id:'chief'});$('mid2').append(box)}
    box.replaceChildren(h('b',{},b.q.name),h('span',{},Array.from({length:b.q.hits},(_,i)=>h('i',{class:i<b.hits?'hit':''}))));
  }
  function tick(dt){
    const b=G.boss;if(!b||mode!='play'||G.count>0)return;const c=b.c,q=b.q;b.clock-=dt;const s=Math.ceil(b.clock);if(s!=shownT){shownT=s;if(s<=5&&s>0)Sound.count(false)}if(b.clock<=0){finish('time');return}
    /* where the chief wants to be: ahead of you, or right next to you to ram */
    b.rest-=dt;const ram=b.ram>0;if(q.id=='iron'&&!ram&&b.rest<0){b.ram=2.6;b.rest=11.5;feed('Ram! Get out of the way',0,1,1,'shield')}b.ram-=dt;
    const gap=ram?1.5:32+13*sin(CLOCK*.55),d=G.z+gap-c.z;c.now=clamp(c.now+clamp(G.v+d*(ram?2.2:1)-c.now,-40*dt,34*dt),9,D.top+D.boost+30);if(b.limp>0){b.limp-=dt;c.now=Math.max(9,c.now-46*dt);if(random()<.6)sparks.push({x:c.x+random()-.5,y:1.1,z:c.z+c.l*.4,c:'#8a919b',r:.3,vx:random()*2-1,vy:3,vz:c.now*.7,t:.5})}
    c.z+=c.now*dt;c.think-=dt;if(c.think<=0){c.think=ram?.1:.5+random()*1.1;const free=[-4.3,0,4.3].filter(x=>pathClear(c,x,30));c.tx=ram?(c.z>G.z-3&&c.z<G.z+5?G.x:clamp(G.x+(G.x>0?-2.7:2.7),-7,7)):free.length?free[floor(random()*free.length)]:c.tx}
    c.x=clamp(c.x+clamp(c.tx-c.x,-1,1)*(ram?6:5)*dt+c.push*dt,-7.2,7.2);c.push*=Math.exp(-3*dt);
    /* traffic in the way is pushed aside */
    for(const o of cars)if(!o.hit&&o.z<c.z+c.l&&o.z+o.l>c.z&&abs(o.x-c.x)<(o.w+c.w)/2-.1){o.hit=true;o.v*=.55;o.x+=sign(o.x-c.x||1)*.9;burst((o.x+c.x)/2,.7,o.z,8)}
    if(c.z<G.z+D.l&&c.z+c.l>G.z&&abs(c.x-G.x)<(c.w+D.w)/2){const e=sign(G.x-c.x)||1;Sound.thud();jolt(.45);burst((c.x+G.x)/2,.7,G.z+1,8);G.push=e*(ram?8.5:4);c.x-=e*.35;c.push=-e*5;if(ram){G.v*=.8;b.ram=0;c.think=1}}
    /* something to hit back with */
    if((b.bolt-=dt)<0){b.bolt=5.2+random()*1.6;const l=LANES.filter(x=>abs(x-G.x)>2);things.push({kind:'power',k:'bolt',z:G.z+190,x:l[floor(random()*l.length)],draw:drawPower})}
    if((b.help-=dt)<0){b.help=20;things.push({kind:'power',k:'shield',z:G.z+205,x:LANES[floor(random()*3)],draw:drawPower})}
    if((b.trick-=dt)<0&&!ram){
      if(q.id=='spike'||q.id=='iron'){b.trick=q.id=='spike'?6.2:14;const g2=floor(random()*3),z=G.z+215;if(!barrier(z)){cars=cars.filter(o=>o.z<z-60||o.z>z+40);things.push({kind:'spikes',z,gap:g2,draw:drawSpikes});feed(`Spikes: go ${['left','middle','right'][g2]}`,0,1,1,'spikes')}}
      else if(q.id=='vinnie'){b.trick=2.3+random()*1.2;things.push({kind:'slick',x:c.x,z:c.z-1,r:1.7,draw:drawCream})}
      else{b.trick=6.6;b.aim={x:G.x,t:1.25};feed('Volt aims at you: move!',0,1,1,'bolt');Sound.siren?.()}
    }
    if(b.aim){const a=b.aim;for(let i=0;i<5;i++){const z=lerp2(c.z,G.z+4,random());sparks.push({x:a.x+(random()-.5)*(a.t>0?.5:1.2),y:.3+random()*.4,z,c:'#6fd8ff',r:.2,vx:0,vy:.6,vz:G.v,t:.16})}
      if((a.t-=dt)<=0){b.aim=null;Sound.crash();for(let i=0;i<30;i++)sparks.push({x:a.x+(random()-.5)*1.6,y:random()*2,z:G.z+random()*40,c:random()<.5?'#e8fbff':'#53c8ff',r:.2,vx:random()*6-3,vy:random()*5,vz:G.v,t:.4});
        if(abs(G.x-a.x)<2.1&&!G.safe){if(G.pow.shield>0)G.pow.shield=0;else{G.nos=0;G.v*=.5;G.push=(random()<.5?-1:1)*4;jolt(.8);buzz(120);feed('Shocked! Engine off',0,1,1,'bolt')}}else stunt('dodge')}}
  }
  const lerp2=(a,b,t)=>a+(b-a)*t;
  /* you picked up a Shock */
  function zap(){
    const b=G.boss,c=b?.c;if(!b)return;b.hits++;b.limp=.7;b.aim=null;b.ram=0;for(let i=0;i<26;i++){const t=i/26;sparks.push({x:G.x+(c.x-G.x)*t+(random()-.5)*.7,y:1+random()*.5,z:G.z+4+(c.z-G.z-4)*t,c:i%2?'#e8fbff':'#53c8ff',r:.22,vx:0,vy:1,vz:G.v,t:.35})}
    burst(c.x,1,c.z+2,22,'#53c8ff');jolt(.4);Sound.crash();draw();const left=b.q.hits-b.hits;if(left>0)feed(left==1?'Hit! One more':`Hit! ${left} more`,0,1,0,'bolt');else{c.dead=true;burst(c.x,.8,c.z+2,40);tally('cop');finish('won')}
  }
  function slip(t){t.done=true;if(abs(t.x-G.x)>t.r+D.w/2-.35||G.safe)return;G.push=(random()<.5?-1:1)*7.5;G.v*=.86;G.flat=Math.max(G.flat,.8);Sound.tyre();feed('Ice cream!',0,1,1,'cream')}
  let look='';
  /* what the end screen says, and the prize */
  function result(why){
    const b=G.boss,q=b.q,first=!beat(q);if(why!='won')return {title:why=='time'?`${q.name} got away`:'Wrecked',line:`${b.hits} of ${q.hits} hits. ${why=='time'?'Pick up every Shock you see.':'Stay calm and keep an eye on the road.'}`,prize:0,xp:0};
    Save.st['chief_'+q.id]=1;const car=CAR[q.prize];if(first&&car&&!Save.own[car.id]){Save.own[car.id]=newCfg(car);G.levels.push([0,[`${q.name} hands you the keys. The ${car.name} is yours!`],0])}
    return {title:'Chief beaten!',line:`${q.name} gives up with ${Math.ceil(b.clock)} seconds left.`,prize:first?q.coins:round(q.coins*.05),xp:first?q.coins*.5:60,then:first&&next()?(look='','Next chief'):''};
  }
  const shown=()=>by(look)||next()||CHIEFS[3],car=()=>CAR[shown().prize]||CAR.meister,world=()=>shown().world;
  function page(){
    const q=shown(),k=lock(q),done=beat(q),car=CAR[q.prize],row=h('div',{class:'bays',role:'listbox','aria-label':'Police chiefs'},CHIEFS.map(c=>h('button',{class:'bay face'+(c==q?' on':''),role:'option','aria-selected':String(c==q),onclick:press(()=>{look=c.id;paint()})},h('span',{class:'chiefpic'},picto(c.ic)),h('b',{},c.name.split(' ').pop()),h('small',{},beat(c)?[picto('check'),'Beaten']:lock(c)?[picto('lock'),level()<c.lvl?`Level ${c.lvl}`:'Locked']:[coin(),num(c.coins)]))));
    return [row,h('div',{class:'body'},h('p',{class:'sign w say'},q.line),h('ul',{class:'facts'},[[q.ic,q.trick],['bolt',`Hit them with ${q.hits} Shocks from the road in 100 seconds`],['w'+q.world,WORLDS[q.world].name]].map(([i,t])=>h('li',{},picto(i),t))),
      car?h('button',{class:'trophy',onclick:press(()=>{U.look=car.id;go('market')})},picture(car,newCfg(car)),h('div',{},h('b',{},Save.own[car.id]?`You own the ${car.name}`:`Win their car: ${car.name}`),h('span',{},done?`You have beaten ${q.name}.`:`And ${num(q.coins)} coins. No money can buy this car.`))):null),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:!!k,onclick:press(()=>start({mode:'boss',boss:q.id,world:q.world}))},k?[picto('lock'),k.startsWith('Level')?`Opens at level ${q.lvl}`:`${k} first`]:`Chase ${q.name}`))];
  }
  return {begin,tick,zap,slip,draw,result,page,car,world,beat,lock,next};
})();
function drawCream(t){const q=P(t.x,.03,t.z),s=q[2];g.globalAlpha=clear(t.z);for(const [x,y,r,c] of[[0,0,1.75,'#fff4e6'],[-.5,-.05,1,'#ff9ec4'],[.7,.1,.7,'#ff9ec4'],[.1,.12,.5,'#8a5236']]){g.fillStyle=c;g.beginPath();g.ellipse(q[0]+x*s,q[1]-y*s*.4,r*s,r*s*.3,0,0,7);g.fill()}g.globalAlpha=1}
