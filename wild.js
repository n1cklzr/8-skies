/* WILD: what each world can throw at you. Now and then, between the police and the traffic, the land itself wakes up: waves over the sea wall,
   falling trees, lightning, falling rocks, an avalanche behind you, sand, wind, a city without light, and a long tunnel when the police are close. */
'use strict';
const Wild=(()=>{
  /* gap: a stretch of road without traffic, with something every so many metres. time: it lasts so many seconds, wherever you are */
  const LIST={
    waves:{w:COAST,ic:'wave',name:'Big waves',say:'Big waves! Keep right',zone:560,gap:96},
    trees:{w:JUNGLE,ic:'tree',name:'Falling trees',say:'Falling trees!',zone:600,gap:128},
    bolts:{w:HARBOUR,ic:'storm',name:'Lightning',say:'Lightning! Leave the rings',zone:560,gap:78},
    rocks:{w:CANYON,ic:'rock',name:'Rockfall',say:'Rockfall! Watch the shadows',zone:560,gap:50},
    slide:{w:SNOW,ic:'slide',name:'Avalanche',say:'Avalanche! Go go go',time:16},
    sand:{w:DESERT,ic:'wind',name:'Sandstorm',say:'Sandstorm! Hold on',time:15},
    gale:{w:BRIDGE,ic:'wind',name:'Storm wind',say:'Storm wind on the bridge',time:13},
    dark:{w:CITY,ic:'dark',name:'Blackout',say:'Blackout! Headlights only',time:13},
    tube:{w:-1,ic:'cop',name:'Tunnel chase',say:'Tunnel! Coins count double inside'}
  };
  const KINDS=Object.keys(LIST),smooth=t=>t*t*(3-2*t);
  let id=0,w=null;                                       /* w: what is going on now */
  const few=(...l)=>l[ECO]??l[l.length-1];
  const lies=(z,world)=>{const q=where(z,EASE);return q.id==world&&(q.f<.35||q.f>.65)};
  /* is there room for it from here? */
  function fits(k){
    const q=LIST[k];if(k=='tube')return !TUBES.some(b=>{const d=((b-lapPos(G.z))%LAP+LAP)%LAP;return d<1750});
    if(q.zone){for(let z=G.z+350;z<=G.z+350+q.zone;z+=60)if(!lies(z,q.w)||inTunnel(z)||barrier(z))return false;return true}
    const far2=G.z+max(45,G.v)*q.time;return lies(G.z+20,q.w)&&!inTunnel(G.z)&&where(far2,EASE).id==q.w&&!inTunnel(far2);
  }
  function begin(k,o={}){
    const q=LIST[k];w={k,q,t:0,u:0,items:[],next:0,done:o.done,hit:false,seed:random()*99};
    if(k=='tube'){LONG=[ceil16(G.z+470),ceil16(G.z+470+(o.len||900))];w.from=LONG[0];w.to=LONG[1];w.say=false;return}
    if(q.zone){w.from=o.from||G.z+350;w.to=w.from+(o.len||q.zone);cars=cars.filter(c=>c.z<w.from-12);things=things.filter(t=>t.kind!='power'||t.z<w.from);
      for(let z=w.from+45;z<w.to;z+=q.gap*(.85+random()*.3))w.items.push(z);w.say=false;return}
    w.time=o.time||q.time;w.say=true;shout(q);
    if(k=='slide'){w.gap=100;G.nos=max(G.nos,.75);Sound.thunder();jolt(.6)}
    if(k=='sand')wx.kind='storm';if(k=='dark')Sound.thud();
    G.nextWx=max(G.nextWx,G.z+1400);
  }
  const ceil16=z=>Math.ceil(z/16)*16,shout=q=>{feed(q.say,0,1,1,q.ic);Sound.tension?.()};
  function start(){w=null;LONG=null;G.nextWild=G.z+1050+random()*700;G.tubeAt=G.z+1500}
  function over(){
    const {k,q,hit}=w,cb=w.done;if(k=='tube')LONG=null;if(k=='sand')wx.kind='clear';w=null;G.nextWild=G.z+1300+random()*1100;
    if(!hit||k=='tube'){tally('wild');stunt('wild',`${q.name} survived`)}cb?.(!hit);
  }
  const pays=()=>['endless','twoway','relax'].includes(RUN.mode);
  function tick(dt){
    if(!w){
      if(!pays()||G.time<8)return;
      if(G.star>1&&G.hunt>7&&G.z>G.tubeAt&&fits('tube')){G.tubeAt=G.z+4200;begin('tube');return}
      if(G.z>G.nextWild&&!G.star&&!G.cops.length){const k=KINDS.find(k=>LIST[k].w==worldAt(G.z+(LIST[k].zone?360:20)));if(k&&fits(k))begin(k)}
      return;
    }
    const {k,q}=w;if(k!='tube')G.chill=max(G.chill,1.5);
    if(q.zone||k=='tube'){
      if(!w.say&&G.z>w.from-(k=='tube'?150:130)){w.say=true;shout(q)}
      if(k=='tube'){w.in=G.z>w.from&&G.z<w.to;if(G.z>w.to+100){if(G.star||w.was)over();else{LONG=null;w=null}}else if(w.in&&G.star)w.was=true;return}
      while(w.items.length&&trigger(w.items[0]))w.items.shift();
      for(const t of things)if(t.wild)move1(t,dt);
      if(G.z>w.to+20)over();return;
    }
    w.t+=dt;w.u=min(1,w.t/w.time);
    if(k=='slide'){
      const base=D.top*(.72+.28*min(1,far()/2600)),front=base*(.92+.2*w.u)+(w.gap>85?8:0);w.gap=min(110,w.gap+(G.v-front)*dt);w.near=clamp(1.08-w.gap/105,0,1);if(!calm)shake=max(shake,.05+.16*w.near);
      if((w.next-=dt)<0){w.next=.8+random()*.5;rock(G.z+G.v*2.1+14,1)}
      if(w.gap<=0){w.hit=true;w.gap=70;whiteout();if(mode!='play')return}
      if(random()<few(.5,.4,.3,.15)*w.near)Smash.puff(pick([-1,1])*(6+random()*4),.4,G.z+random()*8,1.2,'#ffffff',{al:.5,vz:G.v*.7,vy:2,life:.9});
    }
    if(k=='sand'||k=='gale'){
      if((w.next-=dt)<0){w.next=k=='sand'?3.6:2.9;w.side=random()<.5?-1:1;w.blow=1.25;feed(`Gust from the ${w.side>0?'left':'right'}`,0,1,1,'wind');Sound.whoosh()}
      if(w.blow>0){w.blow-=dt;G.push=clamp(G.push+w.side*(k=='sand'?26:32)*dt,-6.4,6.4)}
      if(k=='sand'){wx.fog=max(wx.fog,.62*min(1,w.t*.7,(w.time-w.t)*.7));if(random()<dt*1.3)things.push({kind:'wild',wild:'ball',id:++id,z:G.z+90+random()*70,x:-13,vx:6+random()*5,r:.75+random()*.35,a:0,y:0,draw:tumble})}
    }
    if(k=='dark')w.dim=clamp(min(w.t*3,(w.time-w.t)*1.2),0,1)*(w.t<.8&&floor(w.t*14)%2?.45:1);
    for(const t of things)if(t.wild)move1(t,dt);
    if(w.t>=w.time)over();
  }
  /* caught by the snow: one life, or the shield */
  function whiteout(){flash=1.6;for(const s of[-1,1])burst(G.x+s,.8,G.z+3,8,'#ffffff');crash({x:G.x+.1,z:G.z+D.l,now:G.v*.5,w:2,l:2})}

  /* ================= THINGS THAT FALL ================= */
  function trigger(z){
    const k=w.k,ahead=z-G.z;
    if(k=='rocks'){if(ahead>G.v*2.1+16)return false;rock(z);if(random()<.4)rock(z+4,0,1);return true}
    if(k=='trees'){if(ahead>G.v*2.05+18)return false;const side=w.last?-w.last:pick([-1,1]);w.last=random()<.7?side:-side;things.push({kind:'wild',wild:'tree',id:++id,z,side,t:0,T:1.15,draw:timber});feed(`Tree: go ${side>0?'left':'right'}`,0,1,1,'tree');return true}
    if(k=='waves'){if(ahead>G.v*1.2)return false;things.push({kind:'wild',wild:'wave',id:++id,z,len:30,t:0,T:2.7,reach:random()<.45?-2:1.7,out:-9.4,draw:surf,done:true});Sound.whoosh();return true}
    if(k=='bolts'){if(ahead>G.v*1.75+8)return false;const mine=LANES.slice().sort((a,b)=>abs(a-G.x)-abs(b-G.x)),x=mine[random()<.72?0:1];things.push({kind:'wild',wild:'bolt',id:++id,z,x,t:0,T:1.05,draw:strike});if(random()<.3)things.push({kind:'wild',wild:'bolt',id:++id,z:z+3,x:mine[2],t:-.12,T:1.05,draw:strike});return true}
    return true;
  }
  function rock(z,snow,second){
    const side=snow?1:random()<.5?-1:1,used=second?w.lane:-1;let l=floor(random()*3);if(l==used)l=(l+1)%3;w.lane=l;
    things.push({kind:'wild',wild:'rock',id:++id,snow:!!snow,z,x0:side*(15+random()*3),x:side*15,to:LANES[l]+(random()-.5)*1.2,y:13,r:snow?1.05+random()*.45:1.15+random()*.5,t:second?-.25:0,T:1.35,a:0,side,draw:stone});
  }
  function knock(t){for(const c of cars)if(!c.hit&&abs(c.z+c.l/2-t.z)<c.l/2+1.6&&abs(c.x-t.x)<c.w/2+1.3){c.hit=true;c.now=max(0,c.now*.3);c.v*=.4;c.skew=0;c.turnV=(random()-.5)*2;c.slide=(random()-.5)*4;c.hop=.01;c.hopV=2.4;burst(c.x,.8,c.z,10)}}
  function move1(t,dt){
    t.t=(t.t||0)+dt;
    if(t.wild=='rock'){
      if(t.rest)return;const u=clamp(t.t/t.T,0,1);t.x=t.x0+(t.to-t.x0)*u;t.a+=t.side*-7*dt*(1-u*.6);
      const b=u<.55?0:u<.86?1:2;t.y=b==0?13*(1-(u/.55)**2):b==1?4*(((u-.55)/.31)*(1-(u-.55)/.31)):2.6*(((u-.86)/.14)*(1-(u-.86)/.14));
      if(b!=t.b){if(t.b!=null&&abs(t.z-G.z)<90){Sound.thud();for(let i=0;i<few(3,2,1,1);i++)Smash.puff(t.x,.3,t.z,.8,t.snow?'#ffffff':'#c99a72',{al:.45,life:.8})}t.b=b}
      if(u>=1){t.rest=true;t.y=0;knock(t)}
    }else if(t.wild=='tree'){if(!t.rest&&t.t>=t.T){t.rest=true;Sound.thud();jolt(.3);for(const x of[2,0,-2])Smash.puff(t.side*x,.3,t.z,.9,'#7d9a5c',{al:.45,life:.9});for(const x of[4.3,0])knock({x:t.side*x,z:t.z})}}
    else if(t.wild=='ball'){t.x+=t.vx*dt;t.a+=t.vx/t.r*dt;t.y=abs(sin(t.t*4+t.id))*.9;if(t.x>16)t.gone=true}
    else if(t.wild=='bolt'){if(!t.rest&&t.t>=t.T){t.rest=true;wx.flash=calm?.25:1;Sound.thunder();jolt(.3);for(let i=0;i<few(18,14,10,6);i++)sparks.push({x:t.x+(random()-.5)*2,y:random()*2,z:t.z+random()*3,c:random()<.5?'#e8fbff':'#53c8ff',r:.2,vx:random()*8-4,vy:random()*6,vz:4,t:.45});knock(t)}}
    else if(t.wild=='wave'){
      const u=t.t/t.T;t.out=-9.4+(t.reach+9.4)*(u<.3?smooth(u/.3):u>.62?smooth(max(0,(1-u)/.38)):1);t.up=u<.55?sin(min(1,u/.55)*PI):0;if(u>=1){t.gone=true;return}
      if(!t.wet&&G.z+D.l>t.z&&G.z<t.z+t.len&&G.x-D.w/2<t.out-.35){t.wet=true;if(!G.safe){w.hit=true;G.push=7;G.v*=.78;G.skid=true;Sound.whoosh();jolt(.4);feed('Soaked!',0,1,1,'wave');for(let i=0;i<few(20,14,9,5);i++)sparks.push({x:G.x-1+random(),y:.4+random(),z:G.z+D.l*random(),c:'#e6fbff',r:.2,vx:random()*5,vy:3+random()*4,vz:G.v*.8,t:.5})}}
    }
  }
  /* the front of your car reaches something */
  function meet(t){
    t.done=true;if(G.safe)return;
    if(t.wild=='rock'){if(t.y>1.9||abs(t.x-G.x)>t.r*.92+D.w/2-.2)return;if(!t.snow){if(w)w.hit=true;crash({x:t.x,z:t.z,now:0,w:t.r*2,l:2});return}
      t.gone=true;G.v*=.74;G.push=(sign(G.x-t.x)||1)*4;Sound.thud();jolt(.5);if(w?.gap)w.gap-=6;burst(t.x,.9,t.z,few(22,16,10,6),'#ffffff');feed('Snow!',0,1,1,'slide');return}
    if(t.wild=='tree'){if(t.t<t.T*.72||G.x*t.side<-2.35-D.w/2+.4)return;if(w)w.hit=true;crash({x:t.side*3,z:t.z,now:0,w:8,l:2});return}
    if(t.wild=='ball'){if(abs(t.x-G.x)>t.r+D.w/2)return;t.gone=true;G.v*=.93;Sound.thud();burst(t.x,.8,t.z,8,'#b08a56');return}
    if(t.wild=='bolt'){if(!t.rest||abs(t.x-G.x)>1.7+D.w/2-.3)return;if(w)w.hit=true;if(G.pow.shield>0){G.pow.shield=0;feed('Shield saved you',0,1,0,'shield');return}G.nos=0;G.v*=.6;G.push=(random()<.5?-1:1)*4;jolt(.7);buzz(100);feed('Struck! Nitro gone',0,1,1,'storm')}
  }

  /* ================= PICTURES ================= */
  const shadow=(x,z,r,al=.32)=>{const q=P(x,.02,z);g.fillStyle=`rgba(15,10,25,${al})`;g.beginPath();g.ellipse(q[0],q[1],r*q[2],r*.32*q[2],0,0,7);g.fill()};
  const ring=(x,z,r,c)=>{const q=P(x,.03,z),s=q[2],on=calm||CLOCK*7%2<1.2;g.strokeStyle=c;g.lineWidth=max(1.2,(on?.2:.11)*s);g.beginPath();g.ellipse(q[0],q[1],r*s,r*.34*s,0,0,7);g.stroke();g.fillStyle=c+'33';g.beginPath();g.ellipse(q[0],q[1],r*s,r*.34*s,0,0,7);g.fill()};
  function lump(x,y,R,a,seed,c,k){const n=9,pt=(i,f,ox=0,oy=0)=>{const t=a+i/n*PI*2,r=R*f*(.84+.3*hash(seed*13+i));return [x+cos(t)*r+ox*R,y+sin(t)*r+oy*R]};
    poly(tint(c,k*.66),...Array.from({length:n},(_,i)=>pt(i,1)));poly(tint(c,k),...Array.from({length:n},(_,i)=>pt(i,.8,-.1,-.13)));poly(tint(c,k*1.24),...[0,1,2,3,4].map(i=>{const t=PI*(1.02+i*.2),r=R*.62*(.85+.25*hash(seed*7+i));return [x-R*.08+cos(t)*r,y-R*.1+sin(t)*r]}),[x+R*.12,y-R*.06]);
    g.strokeStyle=tint(c,k*.5);g.lineWidth=max(.5,R*.05);g.beginPath();const q=[pt(2,.75),[x+R*.05,y],pt(6,.6)];g.moveTo(...q[0]);g.lineTo(...q[1]);g.lineTo(...q[2]);g.stroke()}
  function stone(t){
    const al=clear(t.z);if(al<.03)return;g.globalAlpha=al;if(!t.rest)ring(t.to,t.z,t.r*1.25,t.snow?'#4f8fd8':'#ff4a2e');shadow(t.x,t.z,t.r*(1.15-min(.6,t.y*.05)));
    const p=P(t.x,t.y+t.r*.78,t.z);lump(p[0],p[1],t.r*p[2],t.a,t.id,t.snow?'#eef4fb':where(t.z,EASE).id==CANYON?'#bd6238':'#8d8a86',1);g.globalAlpha=1;
  }
  function timber(t){
    const al=clear(t.z);if(al<.03)return;const u=min(1,t.t/t.T),a=(u<1?u*u*u*.94+u*.06:1-.035*Math.exp(-(t.t-t.T)*5)*abs(sin((t.t-t.T)*14)))*PI/2,L=10.4,S=t.side,at=(l,o=0)=>P(S*(9.8-l*sin(a))+o*cos(a)*S,.42+l*cos(a)+o*sin(a),t.z);
    g.globalAlpha=al;if(!t.rest){const c=S>0?1.9:-1.9;ring(c,t.z,3.9,'#ff4a2e')}
    {const e=S*(9.8-L*sin(a));poly('rgba(15,10,25,.3)',P(S*9.8,.02,t.z-.7),P(e,.02,t.z-.7),P(e,.02,t.z+1),P(S*9.8,.02,t.z+1))}
    const w0=.52,w1=.3;poly(tint('#4b3222',.95),at(0,-w0),at(L,-w1),at(L,w1),at(0,w0));poly(tint('#7a5538',1.05),at(0,.08),at(L,.04),at(L,w1*.9),at(0,w0*.9));
    for(const [l,d] of[[3.4,1],[5.6,-1],[7.4,1]]){const q=at(l,0),e=at(l+1.3,d*1.25);g.strokeStyle=tint('#5b3e2a',1);g.lineWidth=.2*q[2];g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(e[0],e[1]);g.stroke()}
    for(const [l,o,r,c] of[[7.6,.9,1.05,'#2c6a45'],[8.2,-.7,1.1,'#2c6a45'],[9.4,.2,1.35,'#35794a'],[10.3,.8,1.05,'#438c55'],[10.7,-.5,1.1,'#3f8650'],[9.9,.4,.8,'#57a165']]){const q=at(l,o),s=q[2];g.fillStyle=tint(c,1);g.beginPath();g.ellipse(q[0],q[1],r*s,r*.82*s,0,0,7);g.fill()}
    {const q=at(.05,0),s=q[2];g.fillStyle=tint('#d9b483',1);g.beginPath();g.ellipse(q[0],q[1],.2*s,.5*s,PI/2-a*S,0,7);g.fill()}
    g.globalAlpha=1;
  }
  function surf(t){
    const al=clear(t.z);if(al<.03)return;const n=few(10,10,8,6),X=i=>-9.4+(t.out+9.4+.55*sin(i*1.9+t.id+CLOCK*5)+.3*sin(i*4.1))*sin(PI*clamp(.06+.88*i/n,0,1))**.42,Z=i=>t.z+t.len*i/n,edge=[],back=[],rim=[];
    for(let i=0;i<=n;i++){edge.push(P(max(-9.4,X(i)),.05,Z(i)));back.unshift(P(-9.4,.05,Z(i)));rim.unshift(P(max(-9.4,X(i)-1.1-.4*sin(i*3)),.06,Z(i)))}
    g.globalAlpha=al*.72;poly(tint('#6cc6da',1.05),...edge,...back);g.globalAlpha=al*.9;poly(tint('#f4fdff',1.05),...edge,...rim);
    g.globalAlpha=al*.55;for(let i=0;i<n;i++){const a=P(-9+((i*3.7)%Math.max(1,t.out+9)),.07,Z(i+.3)),s=a[2];g.fillStyle=tint('#ffffff',1);g.beginPath();g.ellipse(a[0],a[1],.8*s,.2*s,0,0,7);g.fill()}
    /* the splash over the sea wall */
    const up=t.up||0;if(up>.02)for(let i=few(15,13,9,6)-1;i>=0;i--){const u=hash(i*3+t.id),y=(1.2+5.4*hash(i+t.id*5))*up,p=P(-8.9+2.6*u*up,y,t.z+t.len*hash(i*7+t.id)),s=p[2],r=(1.35-.12*y)*s;g.globalAlpha=al*(.9-.09*y);g.fillStyle=tint(i%3?'#ffffff':'#bfe9f2',1.05);g.beginPath();g.ellipse(p[0],p[1],r,r,0,0,7);g.fill()}
    g.globalAlpha=1;
  }
  function strike(t){
    const al=clear(t.z);if(al<.03||t.t>t.T+1.6)return;g.globalAlpha=al;const u=t.t-t.T;
    if(u<0){ring(t.x,t.z,1.9*(1+.5*max(0,-u/t.T)),'#8fe6ff');glowAt(P(t.x,.3,t.z),2.6*P(t.x,0,t.z)[2],'#53c8ff',.35+.4*(1+u/t.T));g.globalAlpha=1;return}
    const q=P(t.x,.02,t.z),s=q[2];g.fillStyle='rgba(8,8,16,.6)';g.beginPath();g.ellipse(q[0],q[1],1.8*s,.55*s,0,0,7);g.fill();glowAt(q,3*s,'#53c8ff',.8*max(0,1-u/1.6),1.2*s);
    if(u<.3||u<1.4&&random()<.3){const top=u<.3?46:2.4,pts=[];for(let i=0;i<=9;i++){const f=i/9;pts.push(P(t.x+(random()-.5)*(u<.3?3.4:1.6)*(1-f)+(u<.3?0:(random()-.5)*2),top*(1-f),t.z))}
      for(const [wd,c] of[[.5,'rgba(90,200,255,.5)'],[.2,'#ffffff']]){g.strokeStyle=c;g.lineWidth=max(1,wd*s*(u<.3?1:.35));g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}}
    g.globalAlpha=1;
  }
  function tumble(t){const al=clear(t.z);if(al<.03)return;g.globalAlpha=al;shadow(t.x,t.z,t.r*.9,.25);const p=P(t.x,t.y+t.r,t.z),R=t.r*p[2];g.lineWidth=max(.7,R*.09);for(let i=0;i<few(7,6,5,4);i++){g.strokeStyle=tint(i%2?'#a27c4c':'#c9a26b',1.15);g.beginPath();g.ellipse(p[0],p[1],R*(1-.07*i),R*(.35+.1*i),t.a*.6+i*.9,0,7);g.stroke()}g.globalAlpha=1}

  /* what fills the air, over everything on the road */
  function paint(dt,inside){
    if(!w||inside&&w.k!='tube')return;const {k}=w;
    if(k=='slide'){
      const n=w.near||0;if(n<.02)return;for(let i=0,m=few(22,18,14,8);i<m;i++){const s=i%2?1:-1,u=hash(i*5+1),r=(.16+.2*hash(i+40))*min(W,H*.8)*(.5+n),x=s>0?W+r*(.5-n*.95)-u*W*.1*n:-r*(.5-n*.95)+u*W*.1*n,y=H*(.36+.7*hash(i+7))+sin(CLOCK*5+i*2)*9;glowAt([x,y],r*1.5,'#ffffff',.25+.65*n)}
      for(let i=0;i<few(9,7,5,3);i++){const x=(i+.5)/few(9,7,5,3)*W+sin(CLOCK*3+i)*18,r=W*.2;glowAt([x,H+r*(.75-n*.7)],r*1.3,'#ffffff',.2+.7*n)}return}
    if(k=='sand'){
      const a=min(1,w.t*.8,(w.time-w.t)*.8);if(a<=0)return;const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,`rgba(120,84,52,${.62*a})`);q.addColorStop(.42,`rgba(176,128,78,${.5*a})`);q.addColorStop(1,`rgba(110,78,50,${.22*a})`);g.fillStyle=q;g.fillRect(-20,-20,W+40,H+40);
      for(let i=0;i<few(10,8,6,4);i++){const v=.25+hash(i)*.5,x=((hash(i+3)+CLOCK*v*(w.side||1))%1+1)%1*W*1.8-W*.4,y=H*(.12+.62*hash(i+9)),r=W*(.3+.3*hash(i+5));glowAt([x,y],r,i%2?'#d9a86a':'#8a6238',.42*a,r*.34)}
      gusts(a,'rgba(236,204,150,');return}
    if(k=='gale'){gusts(min(1,w.t),'rgba(255,244,230,');return}
    if(k=='dark'&&w.dim>.02){
      const cx1=W/2,cy=HOR+(H-HOR)*.24,q=g.createRadialGradient(cx1,cy,min(W,H)*.05,cx1,cy,max(W*.75,H*.52)),a=w.dim;q.addColorStop(0,`rgba(2,4,10,${.12*a})`);q.addColorStop(.32,`rgba(2,4,10,${.5*a})`);q.addColorStop(.75,`rgba(2,4,10,${.9*a})`);q.addColorStop(1,`rgba(2,4,10,${.94*a})`);g.fillStyle=q;g.fillRect(-20,-20,W+40,H+40);
      for(const c of cars){const r=c.z-cz;if(r<4||r>190||c.z<G.z)continue;const col=c.on?'#fff6d8':'#ff3a2a';for(const s of[-1,1]){const p=P(c.x+s*(c.w/2-.28),.72,c.z);glowAt(p,(c.on?1.3:.8)*p[2],col,.95*a);lightAt(p,.13*p[2],c.on?'#ffffff':'#ff5a48')}}
      for(const s of[-1,1]){const p=P(G.x+s*D.w*.38,.7,G.z-.02);if(!CAM.hood)glowAt(p,.5*p[2],'#ff3a2a',.8*a)}}
  }
  function gusts(a,col){
    const b=max(0,w.blow||0)/1.25,d=w.side||1;if(calm)return;const n=few(26,20,14,9);
    for(let i=0;i<n;i++){const v=.7+hash(i)*1.1+b*1.2,x=((hash(i+21)+CLOCK*v*d)%1+1)%1*W*1.5-W*.25,y=H*(.1+.8*hash(i+61)),l=(30+70*hash(i+8))*(.6+b);g.strokeStyle=col+(.1+.42*b*hash(i+5)+.08)*a+')';g.lineWidth=1+1.6*hash(i+2);g.beginPath();g.moveTo(x,y);g.lineTo(x-l*d,y+3);g.stroke()}
    if(b>.03){const u=(1-b),X=W/2+d*(u-.5)*W*.5,Y=HOR+(H-HOR)*.16,s=min(W,H)*.075;g.globalAlpha=min(1,b*3)*.9;for(let i=0;i<3;i++){const x=X+d*i*s*.8;poly('#ffffff',[x-d*s*.35,Y-s*.5],[x+d*s*.25,Y],[x-d*s*.35,Y+s*.5],[x-d*s*.02,Y])}g.globalAlpha=1}
  }
  return {start,tick,meet,paint,begin,fits,LIST,get now(){return w?.k||''},get text(){return w?.k=='slide'?`Snow ${max(0,round(w.gap))} m`:''},get near(){return w?.near||0},get double(){return !!(w?.k=='tube'&&w.in)},blocks:z=>!!(w&&w.q.zone&&z>w.from-25&&z<w.to+10),get test(){return w}};
})();
