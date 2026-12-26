/* THE BOSS TRUCKS: four giants on ten wheels. They flee and throw their load at you; when they slow down, get beside them and ram a tyre
   while it glows. Burst enough tyres before the time is up and the truck is yours to brag about; the last one is yours to drive. */
'use strict';
const RIGS=[
  {id:'berta',name:'Big Berta',c:'#d8452e',lvl:6,hits:4,world:COAST,coins:2500,ic:'barrel',load:'barrel',trick:'Rolls barrels off the back. Steer round them.',line:'Honey, your whole car fits in my cup holder.'},
  {id:'timber',name:'Timber Tom',c:'#2f7d4f',lvl:11,hits:5,world:JUNGLE,coins:6500,ic:'log',load:'log',trick:'Drops logs across two lanes. One lane stays free.',line:'I cut the trees. The road does the rest.'},
  {id:'frost',name:'Frostbite',c:'#4aa3df',lvl:16,hits:5,world:SNOW,coins:14000,ic:'snow',load:'ice',trick:'Spits ice blocks and leaves the road slippery.',line:'Chill. You will get to the bottom of the lake soon enough.'},
  {id:'diesel',name:'Doctor Diesel',c:'#23262d',lvl:21,hits:6,world:DESERT,prize:'titan',coins:30000,ic:'fire',load:'fire',trick:'Throws burning tyres that swerve. Never stop watching.',line:'The doctor will see you now. In his mirrors.'}
];
const Rigs=(()=>{
  const W0=3,L0=13.4,WHEELS=[1.05,2.35,3.65,8.7,11.7],R=.62;
  let box1=null,shownT=-1,look='',id=0;const by=i=>RIGS.find(r=>r.id==i),beat=r=>!!Save.st['rig_'+r.id],lock=r=>{const i=RIGS.indexOf(r);return i&&!beat(RIGS[i-1])?`Beat ${RIGS[i-1].name}`:level()<r.lvl?`Level ${r.lvl}`:''};
  const next=()=>RIGS.find(r=>!beat(r)&&!lock(r)),few=(...l)=>l[ECO]??l[l.length-1];

  function begin(){
    const q=RUN.rig=RUN.rigQ||by(RUN.boss)||RIGS[0];
    G.rig={q,hits:0,clock:q.time||110,state:'flee',t:4.2,drop:2.2,help:14,wob:0,c:{rig:q,t:'rig'+q.load,c:q.c,x:4.3,tx:4.3,z:G.z+34,w:W0,l:L0,now:0,lane:1,to:1,draw:show}};
    G.nextPow=G.nextBlock=1e9;G.x=-4.3;panel();
  }
  function panel(){
    const b=G?.rig;if(!b){box1?.remove();box1=null;return}if(!box1){box1=h('div',{id:'chief'});$('mid2').append(box1)}
    box1.replaceChildren(h('b',{},b.q.name),h('span',{},Array.from({length:b.q.hits},(_,i)=>h('i',{class:i<b.hits?'hit':''}))));
  }
  /* the tyres you can hurt: on the side that faces you, while they glow */
  const hot=b=>b.state=='slow'&&b.t<4.6&&(b.t*1000|0)%2300>650,side=b=>sign(G.x-b.c.x)||1;
  function tick(dt){
    const b=G.rig;if(!b||mode!='play'||G.count>0)return;const c=b.c,q=b.q;b.clock-=dt;const s=Math.ceil(b.clock);if(s!=shownT){shownT=s;if(s<=5&&s>0)Sound.count(false)}if(b.clock<=0){finish('time');return}
    b.t-=dt;b.wob=max(0,b.wob-dt);
    if(b.state=='flee'&&b.t<0){b.state='slow';b.t=6.4;b.held=0;c.tx=G.x>=0?-4.3:4.3;feed('It slows down: get beside it!',0,1,1,'truck');Sound.horn(150)}
    else if(b.state=='slow'&&b.t<0){b.state='flee';b.t=5.5+random()*1.5;b.drop=1}
    else if(b.state=='hurt'&&b.t<0){b.state='flee';b.t=5+random()*1.5;b.drop=.8}
    /* where it wants to be: ahead of you, or with its rear wheels next to you */
    const gap=b.state=='slow'?-1.2:b.state=='hurt'?16:37+6*sin(CLOCK*.6),d=G.z+gap-c.z;
    c.now=clamp(c.now+clamp(G.v+d*(b.state=='slow'?1.35:.9)-c.now,-26*dt,32*dt),b.state=='slow'&&d>-9?0:8,D.top+D.boost+34);c.z+=c.now*dt;
    if(b.state=='flee'&&(b.weave=(b.weave||0)-dt)<0){b.weave=2+random()*1.6;c.tx=pick([-4.3,0,4.3])}
    const was=c.x;c.x=clamp(c.x+clamp(c.tx-c.x,-1,1)*(b.state=='hurt'?2:3.6)*dt+(b.wob>0?sin(b.wob*14)*3*dt:0),-5.6,5.6);c.skew=clamp((c.x-was)/max(dt,.004)*.018,-.12,.12)+(b.wob>0?sin(b.wob*13)*.07:0);
    /* traffic in the way flies aside */
    for(const o of cars)if(!o.hit&&o.z<c.z+c.l&&o.z+o.l>c.z&&abs(o.x-c.x)<(o.w+c.w)/2-.1){o.hit=true;o.v*=.5;o.skew=0;o.turnV=sign(o.x-c.x||1)*1.4;o.slide=sign(o.x-c.x||1)*7;o.hop=.01;o.hopV=2.6;burst((o.x+c.x)/2,.7,o.z,few(12,9,6,3));if(abs(o.z-G.z)<70)Sound.thud()}
    touch(b,c);if(mode!='play')return;
    if(b.state=='flee'&&(b.drop-=dt)<0&&b.t>.7)drop(b,c);
    if((b.help-=dt)<0){b.help=21;things.push({kind:'power',k:random()<.6?'shield':'slow',z:G.z+205,x:LANES[floor(random()*3)],draw:drawPower})}
    if(random()<dt*few(16,12,8,3)&&c.z-G.z<60)Smash.puff(c.x+(random()<.5?-1:1)*1.25,4.9,c.z+9.7,.5,q.load=='fire'?'#ff8a2a':'#4b5058',{al:.35,vz:c.now*.5,vy:2.4,life:.8});
    load(dt);
  }
  function touch(b,c){
    const over=G.z<c.z+c.l&&G.z+D.l>c.z,near=abs(c.x-G.x)<(c.w+D.w)/2,front=G.z+D.l-c.z;
    if(!over||!near){b.in=false;return}
    const e=sign(G.x-c.x)||1;
    /* straight into its back */
    if(!b.in&&front<1.9&&abs(c.x-G.x)<(c.w+D.w)/2-.35&&G.v>c.now+3){b.in=true;if(G.safe){G.v=min(G.v,c.now-2);return}crash({x:c.x+(G.x<c.x?.6:-.6),z:c.z,now:c.now,w:c.w,l:c.l});G.push=e*7;return}
    b.in=true;G.x+=e*max(0,(c.w+D.w)/2-abs(c.x-G.x))*.4;Sound.thud();jolt(.45);
    if(hot(b)){hurt(b,c,e);return}
    G.push=e*8.5;G.v*=.9;burst((c.x+G.x)/2,.7,G.z+2,few(10,7,5,3));if(b.state=='slow'&&!G.seen.glow){G.seen.glow=1;feed('Wait until the tyres glow',0,0,0,'tyr')}
  }
  function hurt(b,c,e){
    b.hits++;b.state='hurt';b.t=1.7;b.wob=1.6;G.push=e*7;const x=c.x+e*1.45,z=c.z+WHEELS[floor(random()*3)];Sound.crash();Sound.tyre();jolt(.7);buzz(70);stunt('cop','Tyre burst!',12);
    burst(x,.7,z,few(26,20,14,8));for(let i=0;i<few(7,6,4,2);i++)Smash.puff(x+random()*e,.5,z+random()*2,.9,'#3c4047',{al:.55,vz:c.now*.7,life:1.1});c.tx=clamp(c.x-e*3,-4.6,4.6);
    for(let i=0;i<few(9,7,5,2);i++)sparks.push({x,y:.5+random(),z,c:'#17181b',r:.26,vx:e*random()*7,vy:3+random()*5,vz:G.v*(.6+random()*.4),t:.9});
    panel();const left=b.q.hits-b.hits;if(left>0)setTimeout(()=>mode=='play'&&feed(left==1?'One more tyre!':`${left} more tyres`,0,1,0,'tyr'),650);else{c.dead=true;burst(c.x,2,c.z+3,few(40,30,20,10));finish('won')}
  }

  /* ================= WHAT FALLS OFF ================= */
  function drop(b,c){
    const k=b.q.load,n=things.filter(t=>t.load).length;if(n>7){b.drop=.5;return}const put=o=>things.push({kind:'load',load:k,id:++id,z:c.z-1.2,x:c.x,y:2.2,vy:1,t:0,a:0,draw:draw1,meet,...o});Sound.whoosh();
    const hard=b.hits/b.q.hits;
    if(k=='barrel'){put({vx:(random()-.5)*5,vz:G.v*.6,r:.62,c:pick(['#d8452e','#2f6fb5','#e6a91e'])});if(random()<.3+hard*.4)put({vx:random()<.5?-6:6,vz:G.v*.62,r:.62,c:pick(['#d8452e','#2f6fb5','#e6a91e']),z:c.z-3});b.drop=1.25-hard*.35}
    else if(k=='log'){const gap2=floor(random()*3),mid=gap2==1?0:(LANES[0]+LANES[1]+LANES[2]-LANES[gap2])/2;if(gap2==1){put({x:-4.3,half:1.7,vx:0,vz:G.v*.56,r:.5});put({x:4.3,half:1.7,vx:0,vz:G.v*.56,r:.5})}else put({x:mid,half:3.9,vx:0,vz:G.v*.56,r:.5});b.drop=2-hard*.5}
    else if(k=='ice'){if(random()<.5)put({y:0,vy:0,vx:0,vz:0,slick:true,z:c.z-1,x:c.x,r:1.9});else put({vx:(random()-.5)*7,vz:G.v*.58,r:.85,s:random()*9});b.drop=1-hard*.3}
    else{put({vx:random()<.5?-5:5,vz:G.v*.6,r:.72,sway:3+random()*2});if(random()<hard*.6)put({vx:0,vz:G.v*.58,r:.72,sway:0,z:c.z-4});b.drop=1.3-hard*.4}
  }
  function load(dt){
    for(const t of things)if(t.load&&!t.slick){
      t.t+=dt;t.vy-=16*dt;t.y+=t.vy*dt;if(t.y<0){t.y=0;t.vy=abs(t.vy)>2.2?-t.vy*.38:0}t.z+=t.vz*dt;t.vz*=1-dt*.12;t.x+=(t.vx+(t.sway?sin(t.t*t.sway)*5:0))*dt;t.vx*=1-dt*.5;if(abs(t.x)>7.2-(t.half||0)&&!t.half){t.x=sign(t.x)*7.2;t.vx*=-.7}t.a-=(t.vz*.02+9)*dt;
      if(t.load=='fire'&&random()<few(.6,.5,.35,.12)&&t.z-G.z<75)sparks.push({x:t.x+(random()-.5),y:t.y+.8+random()*.6,z:t.z,c:random()<.5?'#ffb02e':'#ff5a1e',r:.22,vx:random()*2-1,vy:2,vz:t.vz,t:.35});
      for(const o of cars)if(!o.hit&&abs(o.z+o.l/2-t.z)<o.l/2+.6&&abs(o.x-t.x)<o.w/2+(t.half||t.r)){o.hit=true;o.v*=.5;o.skew=0;o.turnV=(random()-.5)*2;o.slide=(random()-.5)*4;burst(o.x,.7,o.z,6)}
    }
  }
  function meet(t){
    t.done=true;if(G.safe||t.y>1.7)return;
    if(abs(t.x-G.x)>(t.half||t.r)+D.w/2-.22)return;
    if(t.slick){G.push=(random()<.5?-1:1)*7;G.v*=.88;G.flat=max(G.flat,.7);Sound.tyre();feed('Ice!',0,1,1,'snow');return}
    if(t.load=='ice'){t.gone=true;G.v*=.7;G.push=(sign(G.x-t.x)||1)*5;Sound.crash();jolt(.6);burst(t.x,.8,t.z,few(24,18,12,6),'#d8f1ff');feed('Ice block!',0,1,1,'snow');return}
    if(!t.half)t.gone=true;if(t.load=='fire')burst(t.x,1,t.z,few(26,18,12,6),'#ff7a2a');crash({x:t.x+(G.x<t.x?.5:-.5),z:t.z,now:t.vz*.4,w:(t.half||t.r)*2,l:1.4});
  }

  /* ================= PICTURES ================= */
  const spin=(p,R2,a,n,f)=>Array.from({length:n},(_,i)=>[p[0]+cos(a+i/n*2*PI)*R2*f,p[1]+sin(a+i/n*2*PI)*R2]);
  function draw1(t){
    const al=clear(t.z);if(al<.03)return;g.globalAlpha=al;const q=P(t.x,.02,t.z),s=q[2],shadow=(r,k=.3)=>{g.fillStyle=`rgba(12,8,20,${k})`;g.beginPath();g.ellipse(q[0],q[1],r*s,r*.3*s,0,0,7);g.fill()};
    if(t.slick){for(const [x,y,r,c] of[[0,0,1.9,'#bfe6fa'],[-.4,.1,1.2,'#e6f7ff'],[.6,-.1,.7,'#ffffff']]){g.globalAlpha=al*.75;g.fillStyle=c;g.beginPath();g.ellipse(q[0]+x*s,q[1]-y*s*.3,r*s,r*s*.3,0,0,7);g.fill()}g.globalAlpha=1;return}
    if(t.half){
      const l=t.half,y=t.y+t.r,A=P(t.x-l,y,t.z),B=P(t.x+l,y,t.z),r=t.r*s;poly('rgba(12,8,20,.32)',P(t.x-l,.02,t.z-.6),P(t.x+l+.4,.02,t.z-.6),P(t.x+l+.4,.02,t.z+.7),P(t.x-l,.02,t.z+.7));
      for(const [k0,k1,c,k] of[[-1,1,'#6b4a30',.8],[-1,.1,'#8a6240',1],[-1,-.45,'#a87c54',1.12]])poly(tint(c,k),[A[0],A[1]+r*k0],[B[0],B[1]+r*k0],[B[0],B[1]+r*k1],[A[0],A[1]+r*k1]);
      g.strokeStyle=tint('#4d3421',.9);g.lineWidth=max(.6,.05*s);g.beginPath();for(let i=0;i<4;i++){const u=((i*.27+t.a*.06)%1+1)%1,x=A[0]+(B[0]-A[0])*(i+.4)/4.3,yy=A[1]-r+u*2*r;g.moveTo(x-.4*s,yy);g.lineTo(x+.5*s,yy)}g.stroke();
      for(const e of[A,B]){g.fillStyle=tint('#e0bd8c',1);g.beginPath();g.ellipse(e[0],e[1],.16*s,r,0,0,7);g.fill()}g.globalAlpha=1;return}
    shadow(t.r*1.15);const p=P(t.x,t.y+t.r,t.z),r=t.r*s;
    if(t.load=='barrel'){const w=.58*s,y=p[1];for(const [a,b2,k] of[[-1,1,.72],[-1,.35,1],[-1,-.35,1.25]])poly(tint(t.c,k),[p[0]-w,y+r*a],[p[0]+w,y+r*a],[p[0]+w,y+r*b2],[p[0]-w,y+r*b2]);for(const x of[-.62,0,.62])poly(tint('#f4efe0',.95),[p[0]+x*w-.05*s,y-r*1.04],[p[0]+x*w+.05*s,y-r*1.04],[p[0]+x*w+.05*s,y+r*1.04],[p[0]+x*w-.05*s,y+r*1.04]);const u=((t.a*.3)%2+2)%2-1;if(abs(u)<.8)poly(tint('#17181b',1),[p[0]-.12*s,y+u*r-.1*s],[p[0]+.12*s,y+u*r-.1*s],[p[0],y+u*r+.12*s])}
    else if(t.load=='ice'){const pts=spin(p,r,t.a*.4,6,1);poly(tint('#9fd3f2',1),...pts);poly(tint('#d9f2ff',1.05),pts[0],pts[1],pts[2],[p[0],p[1]]);poly(tint('#ffffff',1.05),pts[2],pts[3],[p[0],p[1]])}
    else{glowAt(p,r*2.4,'#ff6a1e',.85);g.fillStyle='#17181b';g.beginPath();g.ellipse(p[0],p[1],r*.62,r,0,0,7);g.fill();g.fillStyle='#ff8a2a';g.beginPath();g.ellipse(p[0],p[1],r*.3,r*.5,0,0,7);g.fill();for(let i=0;i<4;i++){const x=p[0]+(i-1.5)*r*.36,hh=r*(1.1+random()*.8);poly(i%2?'#ffc23a':'#ff6a1e',[x-r*.2,p[1]-r*.5],[x+r*.2,p[1]-r*.5],[x+(random()-.5)*r*.3,p[1]-r*.5-hh])}}
    g.globalAlpha=1;
  }
  /* the truck itself: painted once in metres and kept on the chip, or painted straight away on phones without one */
  function show(c){
    const {x,z}=c,tun=ambience(z),al=clear(z);g.globalAlpha=al;if(al<.03)return;
    if(GPU.on)Track.car(Track.lorry(c).mesh,x,z,c.l,al,[255,255,255],c.skew,0);else body(c);
    const b=G.rig,k=c.skew*c.l*.5;for(const e of[-1,1]){const q=P(x+e*1.22-k,1.0,z);if(NITE>.35)glowAt(q,1.5*q[2],'#ff4632',.6);if(!tun)reflect(P(x+e*1.2,0,z),q[2],'#ff4a34')}
    if(b&&b.c==c&&b.state=='slow'&&z-cz>3){const on=hot(b),e=side(b),beatk=calm?1:.75+.25*sin(CLOCK*12);
      for(const w of WHEELS.slice(0,3)){if(z+w<cz+2)continue;const q=P(x+e*(W0/2+.06),R,z+w),s=q[2],fx=min(1,max(.25,abs(q[0]-W/2)/(s*5)));g.globalAlpha=al;if(on){glowAt(q,R*3.2*s*beatk,'#ff5a1e',.95,R*2.6*s*beatk);g.strokeStyle='#fff1c4'}else g.strokeStyle='#ffffff88';g.lineWidth=max(1.4,.13*s);g.beginPath();g.ellipse(q[0],q[1],R*s*fx,R*1.05*s,0,0,7);g.stroke()}
      if(on){const q=P(x+e*(W0/2+1.6),2.1,z+2.4),s=q[2]*.55;g.globalAlpha=al*beatk;poly('#ffcb05',[q[0]-e*s*1.2,q[1]],[q[0]+e*s*.2,q[1]-s],[q[0]+e*s*.2,q[1]-s*.4],[q[0]+e*s*1.3,q[1]-s*.4],[q[0]+e*s*1.3,q[1]+s*.4],[q[0]+e*s*.2,q[1]+s*.4],[q[0]+e*s*.2,q[1]+s])}}
    g.globalAlpha=1;
  }
  function body(c){
    const {x,z,rig:q}=c,k=q.load,w=W0,H1=w/2,col=q.c,RR=GPU.rec,at=(X,Y,Zz)=>P(x+X,Y,z+Zz),rc=(l,r,y0,y1,cc,zz=-.03)=>poly(tone(cc,1),at(l,y0,zz),at(r,y0,zz),at(r,y1,zz),at(l,y1,zz));
    if(!GPU.rec)poly('rgba(15,10,30,.4)',at(-H1-.1,0,-.3),at(H1+.6,0,-.1),at(H1+.6,0,L0),at(-H1,0,L0));
    /* cab first: it is the furthest away */
    box(x,z+10.1,w*.94,3.1,.75,2.35,col);box(x,z+10.15,w*.9,2.5,2.35,3.75,col,{w2:w*.84,rake:.12,nose:.55,glass:'#22303f',side:tone(col,.62)});
    for(const m of[-1,1]){const X=m*(w*.455);poly('#22303f',at(X,2.5,11.1),at(X,2.5,12.3),at(X*.95,3.45,12),at(X*.95,3.45,11.1));box(x+m*1.36,z+9.72,.24,.24,1,4.9,'#c9ced5');box(x+m*1.36,z+9.69,.3,.3,4.75,4.95,'#8d949c')}
    box(x,z+10.4,w*.8,1.4,3.75,4.15,col,{rake:.7,nose:.1});for(const X of[-1,-.5,0,.5,1])rect(x+X,z+10.35,-.1,.1,3.78,3.92,'#ffb428');
    /* frame and wheels */
    box(x,z+.15,w*.62,12.6,.72,1.12,'#23262d');
    for(const zz of [...WHEELS].reverse())for(const m of[-1,1]){const X=m*(H1-.04),pts=f=>Array.from({length:12},(_,i)=>at(X,R+sin(i/12*2*PI)*R*f,zz+cos(i/12*2*PI)*R*f));box(x+m*(H1-.34),z+zz-R*.82,.6,R*1.64,.08,R*1.9,'#16171b');poly('#141519',...pts(1));poly(tone('#aab0b7',.95),...pts(.6).map(p=>p));poly(tone('#5b616a',.9),...pts(.28))}
    /* mudguards and the back */
    if(k=='barrel'||k=='log'){box(x,z,w,9.4,1.12,1.42,k=='log'?'#3a3f47':'#7b5434');rc(-H1,H1,1.14,1.4,k=='log'?'#2a2e35':'#5e3f27')}
    if(k=='barrel'){
      const C=['#d8452e','#2f6fb5','#e6a91e'],bar=(X,Y,Z,cc)=>{box(x+X,z+Z,.88,.88,Y,Y+1.2,cc);for(const yy of[.1,.55,1.02])rect(x+X,z+Z-.015,-.46,.46,Y+yy,Y+yy+.09,'#f4efe0');if(Z<1)poly('#17181b',at(X-.17,Y+.7,Z-.03),at(X+.17,Y+.7,Z-.03),at(X,Y+.98,Z-.03))};
      for(let r=7;r>=0;r--)for(let i=0;i<3;i++)bar(-.97+i*.97,1.42,.2+r*1.05,C[(r+i)%3]);for(let r=6;r>=0;r--)for(let i=0;i<2;i++)bar(-.49+i*.98,2.62,.75+r*1.05,C[(r+i+1)%3]);
      for(const m of[-1,1]){box(x+m*(H1-.05),z,.1,9.3,2.05,2.17,'#d8452e');for(let i=0;i<5;i++)box(x+m*(H1-.05),z+i*2.2,.12,.12,1.42,2.17,'#b9371f')}
    }else if(k=='log'){
      const L=[];[[5,1.42],[4,2.18],[3,2.94],[2,3.7]].forEach(([n,Y],j)=>{for(let i=0;i<n;i++)L.push([(i-(n-1)/2)*.6*(j?1.02:1),Y+.38,(i*7+j*3)%4*.12])});
      for(const [X,Y,o] of L){const r=.36,z0=.1+o,z1=9.2-o,pt=(i,Z)=>at(X+cos(i/8*2*PI)*r,Y+sin(i/8*2*PI)*r,Z);for(let i=-1;i<5;i++){const cc=['#5a3d28','#6b4a30','#7d5939','#8a6240','#7d5939','#5f4129'][i+1];poly(tone(cc,1),pt(i,z0),pt(i+1,z0),pt(i+1,z1),pt(i,z1))}
        poly(tone('#8a6240',1),...Array.from({length:10},(_,i)=>at(X+cos(i/10*2*PI)*r,Y+sin(i/10*2*PI)*r,z0-.02)));for(const [f,cc] of[[.84,'#e0bd8c'],[.6,'#c99f6c'],[.46,'#e0bd8c'],[.2,'#b98a57']])poly(tone(cc,1),...Array.from({length:10},(_,i)=>at(X+cos(i/10*2*PI)*r*f,Y+sin(i/10*2*PI)*r*f,z0-.03-f*.001)))}
      for(const m of[-1,1])for(const Z of[.8,4.6,8.6])box(x+m*(H1-.06),z+Z,.14,.2,1.42,3.6,'#ffb428');
    }else{
      const top=4.45,cc=k=='ice'?'#eef6fc':'#1c1e24';box(x,z,w,9.4,1.12,top,cc,{top:tone(k=='ice'?'#ffffff':'#2a2d35',1)});
      if(k=='ice'){
        for(const m of[-1,1]){const X=m*(H1+.015),S=(z0,z1,y0,y1,c2)=>poly(tone(c2,.9),at(X,y0,z0),at(X,y0,z1),at(X,y1,z1),at(X,y1,z0));S(.1,9.3,1.5,2.2,'#4aa3df');S(.1,9.3,2.35,2.5,'#8ccbf0')}
        rc(-H1+.14,H1-.14,1.3,top-.18,'#123a5c');rc(-H1+.34,H1-.34,1.4,top-.4,'#1f5f8f',-.04);
        for(let i=0;i<9;i++){const X=-H1+.3+i*.3,l=.45+((i*5)%4)*.28;poly(tone('#e6f7ff',1.05),at(X-.13,top-.2,-.06),at(X+.13,top-.2,-.06),at(X,top-.2-l,-.06))}
        for(let i=0;i<3;i++){const a=i*PI/3,X=cos(a),Y=sin(a);poly(tone('#ffffff',1.1),at(X*.95-Y*.07,2.55+Y*.95+X*.07,-.07),at(-X*.95-Y*.07,2.55-Y*.95+X*.07,-.07),at(-X*.95+Y*.07,2.55-Y*.95-X*.07,-.07),at(X*.95+Y*.07,2.55+Y*.95-X*.07,-.07));for(const s of[-1,1])for(const t2 of[-1,1]){const bx=X*.62*s,by=Y*.62*s,a2=a+(s<0?PI:0)+t2*.75;poly(tone('#ffffff',1.1),at(bx-.05,2.55+by,-.07),at(bx+cos(a2)*.34,2.55+by+sin(a2)*.34,-.07),at(bx+.05,2.55+by+.05,-.07))}}
        for(const m of[-1,1])rc(m>0?H1-.16:-H1,m>0?H1:-H1+.16,1.12,top,'#dbe9f4',-.05);
      }else{
        for(const m of[-1,1]){const X=m*(H1+.015);for(let i=0;i<7;i++){const z0=.1+i*1.32;for(const [c2,h2,d] of[['#e2362b',2.1,0],['#ff8a2a',1.45,.18],['#ffcb05',.8,.36]])poly(tone(c2,1),at(X+m*d*.02,1.2,z0+d),at(X+m*d*.02,1.2,z0+1.32-d),at(X+m*d*.02,1.2+h2*(.8+.2*(i%2)),z0+.95))}}
        /* the doctor's face */
        const el2=(X,Y,a,b2,cc2,zz)=>poly(tone(cc2,1),...Array.from({length:16},(_,i)=>at(X+cos(i/16*2*PI)*a,Y+sin(i/16*2*PI)*b2,zz)));
        rc(-H1+.1,H1-.1,1.25,top-.1,'#2a2d35',-.04);el2(0,3.05,1.05,1.0,'#efe9db',-.05);rc(-.62,.62,1.72,2.45,'#efe9db',-.05);el2(-.42,3.05,.3,.36,'#17181b',-.06);el2(.42,3.05,.3,.36,'#17181b',-.06);el2(-.42,3.02,.13,.15,'#ff3a22',-.07);el2(.42,3.02,.13,.15,'#ff3a22',-.07);poly('#17181b',at(-.13,2.5,-.06),at(.13,2.5,-.06),at(0,2.78,-.06));for(let i=0;i<5;i++)rc(-.5+i*.24-.02,-.5+i*.24+.02,1.76,2.22,'#17181b',-.06);
        for(const m of[-1,1])for(let i=0;i<4;i++){const Y=1.5+i*.75;poly(tone('#c9ced5',1.05),at(m*(H1-.02),Y-.16,-.02),at(m*(H1-.02),Y+.16,-.02),at(m*(H1+.42),Y,-.1))}for(let i=0;i<5;i++){const X=-1.2+i*.6;poly(tone('#c9ced5',1.05),at(X-.16,top,-.02),at(X+.16,top,-.02),at(X,top+.45,-.1))}
      }}
    /* lamps, plate and a bar to keep small cars out */
    rc(-H1+.04,H1-.04,.62,.86,'#f4efe6',-.05);for(let i=0;i<6;i++)rc(-H1+.1+i*.49,-H1+.34+i*.49,.62,.86,'#d8232a',-.06);
    for(const m of[-1,1]){rect(x+m*1.22,z-.06,-.24,.24,.92,1.1,NITE>.4?'#ff4a3c':'#c3241d');rect(x+m*.82,z-.06,-.12,.12,.92,1.1,'#ffa028')}rect(x,z-.06,-.3,.3,.91,1.1,'#f7f4e8');
  }

  /* what the end screen says, and the prize */
  function result(why){
    const b=G.rig,q=b.q,first=!beat(q);if(why!='won')return {title:why=='time'?`${q.name} got away`:'Wrecked',line:`${b.hits} of ${q.hits} tyres. ${why=='time'?'Get beside it as soon as it slows down.':'Stay out of its lane and watch the load.'}`,prize:0,xp:0};
    Save.st['rig_'+q.id]=1;const car=CAR[q.prize];if(first&&car&&!Save.own[car.id]){Save.own[car.id]=newCfg(car);G.levels.push([0,[`${q.name} gives up the keys. The ${car.name} is yours!`],0])}
    return {title:'Truck stopped!',line:`${q.name} is out of tyres with ${Math.ceil(b.clock)} seconds left.`,prize:first?q.coins:round(q.coins*.05),xp:first?q.coins*.5:80,then:first&&next()?(look='','Next truck'):''};
  }
  const shown2=()=>by(look)||next()||RIGS[3],world=()=>shown2().world;
  function page(){
    const q=shown2(),k=lock(q),done=beat(q),car=CAR[q.prize],row=h('div',{class:'bays',role:'listbox','aria-label':'Boss trucks'},RIGS.map(c=>h('button',{class:'bay face'+(c==q?' on':''),role:'option','aria-selected':String(c==q),onclick:press(()=>{look=c.id;paint()})},h('span',{class:'chiefpic',style:`background:${c.c}`},picto(c.ic)),h('b',{},c.name.split(' ').pop()),h('small',{},beat(c)?[picto('check'),'Beaten']:lock(c)?[picto('lock'),level()<c.lvl?`Level ${c.lvl}`:'Locked']:[coin(),num(c.coins)]))));
    return [row,h('div',{class:'body'},h('p',{class:'sign w say'},q.line),h('ul',{class:'facts'},[[q.ic,q.trick],['tyr',`Ram ${q.hits} tyres while they glow, in ${q.time||110} seconds`],['w'+q.world,WORLDS[q.world].name]].map(([i,t])=>h('li',{},picto(i),t))),
      car?h('button',{class:'trophy',onclick:press(()=>{U.look=car.id;go('market')})},picture(car,newCfg(car)),h('div',{},h('b',{},Save.own[car.id]?`You own the ${car.name}`:`Win the truck: ${car.name}`),h('span',{},done?`You have beaten ${q.name}.`:`And ${num(q.coins)} coins. No money can buy it.`))):h('p',{class:'dim'},done?`You have beaten ${q.name}.`:`Prize: ${num(q.coins)} coins.`)),
      h('div',{class:'foot'},h('button',{class:'cta',disabled:!!k,onclick:press(()=>start({mode:'truck',boss:q.id,world:q.world}))},k?[picto('lock'),k.startsWith('Level')?`Opens at level ${q.lvl}`:`${k} first`]:`Take on ${q.name}`))];
  }
  return {begin,tick,panel,meet,result,page,body,world,beat,lock,next,shown:shown2,car:()=>CAR[shown2().prize]||CAR[RIGS[3].prize]||CAR.monster,test:{hot,get id(){return id}}};
})();
