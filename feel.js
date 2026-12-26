/* THE FEEL: crashes with flying parts, a slow-motion replay of the last one, and the photo mode. */
'use strict';
/* ================= CRASHES ================= */
const Smash=(()=>{
  let bits=[],puffs=[],tape=[],reel=null,held=null,smokeT=0,tapeT=0;
  /* a phone that needs too long for the real car goes back to photographs */
  let cost=0,taken=0,heavy=false;
  const LIVE={w:3.4,lo:-1.4,hi:4.6},most=(...l)=>l[ECO]??l[l.length-1];
  const able=()=>Studio.ok&&(Photo.on||ECO<3&&!calm&&!heavy);     /* may the real car be drawn from any side, right now? Not on the lightest setting, except for photos */
  function puff(x,y,z,r,c,o={}){if(calm||puffs.length>=most(44,34,22,12,8))return;puffs.push({x,y,z,r,c,t:0,life:1.2,vx:(random()-.5)*1.6,vy:1+random(),vz:0,al:.5,...o})}
  /* parts of both cars, thrown out from the place where they met. d: the side you are pushed to; v: your speed at that moment */
  function hit(c,d,v){
    if(calm)return;const x=(G.x+c.x)/2,z=min(G.z+D.l,max(G.z+1,c.z+.4)),other=/^#/.test(c.c||'')?c.c:'#20252e',n=most(24,18,12,8,6);
    for(let i=0;i<n;i++){
      const k=i%6,r=random,o=k==0?{s:[.35+r()*.5,.04,.3+r()*.45],c:FIT.paint}:k==1?{s:[.35+r()*.55,.04,.3+r()*.45],c:other}:k==2?{s:[.4+r()*.6,.09,.11],c:'#1b1d22'}:k==3?{s:[.2+r()*.25,.03,.06],c:'#c9ced5'}:{s:[.09+r()*.08,.015,.09+r()*.06],c:'#d4eef8',glass:1};
      bits.push({...o,x:x+(r()-.5)*1.4,y:.35+r()*.8,z:z+(r()-.5),vx:(r()-.5)*9+d*1.6,vy:2.2+r()*5.4,vz:v*(.42+r()*.5),a:r()*6.3,b:r()*6.3,wa:(r()-.5)*24,wb:(r()-.5)*15,t:2.2+r()*1.4});
    }
    if(ECO<4)bits.push({wheel:1,c:'#141519',s:[.33,.33,.2],x:x-d*.6,y:.5,z,vx:-d*3.5,vy:4.6,vz:v*.8,a:0,b:.6,wa:0,wb:5,t:3.6});
    if(bits.length>70)bits.splice(0,bits.length-70);
    for(let i=0;i<most(7,6,4,2,1);i++)puff(x+(random()-.5)*1.6,.5+random()*.6,z,.7+random()*.5,'#8f949c',{vz:v*.45,life:1.3});
    /* the other car is knocked round and slides away */
    c.skew=0;c.turnV=-d*(1.1+random()*.7);c.slide=-d*(3+random()*2);c.hop=.01;c.hopV=1.6+random();
  }
  /* your car after its last crash: it lifts, turns round and comes down again */
  const whirl=(d,v)=>calm?null:({yaw:0,w:d*(2.6+min(3.4,v*.05)),hop:.02,v:2.2+min(2.2,v*.03),roll:0,rv:-d*1.7,pitch:0});
  function tick(dt){
    for(const b of bits){b.t-=dt;b.vy-=15*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.wa*dt;b.b+=b.wb*dt;const low=b.wheel?.33:.05;if(b.y<low){b.y=low;b.vy=abs(b.vy)>1.2?-b.vy*.42:0;const f=b.wheel?.9:.66;b.vx*=f;b.vz*=f;b.wa*=.6;b.wb*=.7}if(abs(b.x)>8&&b.x*b.vx>0){b.vx*=-.5}}
    bits=bits.filter(b=>b.t>0&&b.z>cz-2);
    for(const p of puffs){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz*=1-dt}puffs=puffs.filter(p=>p.t<p.life);
    for(const c of cars)if(c.hopV!=null){c.skew=clamp(c.skew+c.turnV*dt,-.62,.62);c.turnV*=Math.exp(-1.5*dt);c.x=clamp(c.x+c.slide*dt,-8.4,8.4);c.slide*=Math.exp(-2*dt);c.hopV-=11*dt;c.hop+=c.hopV*dt;if(c.hop<=0){c.hop=0;c.hopV=0}}
    const s=G.spin;if(s){s.yaw+=s.w*dt;s.w*=Math.exp(-1.15*dt);s.v-=11*dt;s.hop+=s.v*dt;s.roll+=s.rv*dt;if(s.hop<=0){s.hop=0;if(s.v<-1.4){s.v*=-.32;Sound.thud()}else s.v=0;s.rv=-s.roll*7;s.roll*=Math.exp(-6*dt)}if(random()<dt*26)puff(G.x+(random()-.5)*1.7,.2,G.z+D.l*random(),.6,'#c9cdd2',{al:.35,vz:G.v*.6})}
    /* on your last car the engine smokes, so you know */
    if((mode=='play'||reel)&&rules().lives&&G.lives<=1&&(smokeT-=dt)<0){smokeT=most(.09,.12,.18,.3,.5);puff(G.x+(random()-.5)*.6,MINE.H*.62,G.z+D.l*.86,.35,'#6d727a',{al:.34,life:.8,vz:G.v*.72,vy:1.5})}
  }
  /* a flat plate or a bar, turning in the air: only the sides that face you */
  function plate(b){
    const [w,h2,l]=b.s,ca=cos(b.a),sa=sin(b.a),cb=cos(b.b),sb=sin(b.b),q=[];
    for(let i=0;i<8;i++){const x=(i&1?w:-w)/2,y=(i&2?h2:-h2)/2,z=(i&4?l:-l)/2,y1=y*ca-z*sa,z1=y*sa+z*ca;q.push(P(b.x+x*cb+z1*sb,b.y+y1,b.z-x*sb+z1*cb))}
    const up=ca,face=(i,j,k,m,s)=>{const a=q[i],e=q[j],d=q[k];if((e[0]-a[0])*(d[1]-a[1])-(e[1]-a[1])*(d[0]-a[0])<=0)return;poly(b.glass?'rgba(225,245,255,.85)':tint(b.c,s),q[i],q[j],q[k],q[m])};
    const t=.75+.4*abs(up);if(h2<.05){poly(b.glass?'rgba(225,245,255,.85)':tint(b.c,t),q[2],q[3],q[7],q[6]);return}
    face(2,3,7,6,t);face(0,4,5,1,t*.8);face(0,1,3,2,.85);face(4,6,7,5,.85);face(0,2,6,4,.7);face(1,5,7,3,.7);
  }
  /* first: what lies beyond the middle of your car, before the car itself is drawn; then the rest */
  function draw(first){
    const mid=G.z+D.l*.55,skip=z=>z<cz+1.3||z>mid!==!!first;
    for(const p of sparks){if(skip(p.z))continue;const q=P(p.x,p.y,p.z);g.fillStyle=p.gold?'#ffe07a':p.c||(p.t>.4?'#fff3c4':'#ff9d3c');const r=(p.r||.12)*q[2];g.fillRect(q[0],q[1],r,r)}
    for(const b of bits){if(skip(b.z))continue;if(b.wheel){const p=P(b.x,b.y,b.z),r=.33*p[2],k=max(.28,abs(cos(b.b)));g.fillStyle='#121317';g.beginPath();g.ellipse(p[0],p[1],r*k,r,0,0,7);g.fill();g.fillStyle=tint('#aab0b7',.9);g.beginPath();g.ellipse(p[0],p[1],r*k*.6,r*.6,0,0,7);g.fill()}else plate(b)}
    for(const p of puffs){if(p.z<cz+1.6||skip(p.z))continue;const u=p.t/p.life,q=P(p.x,p.y,p.z);glowAt(q,(p.r+u*1.5)*q[2],p.c,p.al*(1-u))}
  }
  /* your car as it lies right now, straight from the 3D studio. Answers false when this phone shows its photographs instead */
  function paint(p,a,lit){
    const s=G.spin||CAM.pose||{};if(!able())return false;const k=p[2],B=LIVE,mood=(lit.find(l=>l[1]>.5)||lit[0])[0],t0=performance.now();
    const im=Studio.live({c:MINE,cfg:{...FIT,glow:''},yaw:a+(s.yaw||0),roll:s.roll||0,back:F/k,y:(p[1]-HOR)/k,scale:k*sharp,most:Photo.on?900:most(700,520,400),mood,box:B});if(!im)return false;
    let t=im;if(GPU.on){if(held)GPU.free(held);t=held=GPU.grab(im)}cost+=(performance.now()-t0-cost)*.15;if(++taken>14&&cost>26&&!Photo.on)heavy=true;g.globalAlpha=1;g.drawImage(t,p[0]-B.w*k,p[1]-(B.hi+(s.hop||0))*k,B.w*2*k,(B.hi-B.lo)*k);return true;
  }

  /* ================= THE REPLAY ================= */
  const wanted=()=>Save.set.replay!==0&&!calm&&Studio.ok&&rules().lives;
  /* the last second and a half are always remembered while you are on your last car */
  function record(){
    if(G.lives>1||!wanted()||G.time-tapeT<.024&&G.time>tapeT)return;tapeT=G.time;
    tape.push([G.time,[G.z,G.x,G.v,G.steer,G.burn,G.braking],cars.map(c=>[c,c.x,c.z,c.now||0]),G.cops.map(c=>[c,c.x,c.z,c.now||0])]);while(tape.length&&tape[0][0]<G.time-1.75)tape.shift();
  }
  const start=()=>{bits=[];puffs=[];tape=[];tapeT=0;reel=null;$('replay')?.remove()};
  /* called when a run is over: plays the replay first if it ended in a crash */
  function end(why,done){
    if(why!='wrecked'||!wanted()||tape.length<12||!G.wreck)return setTimeout(done,why=='quit'?0:why=='won'||why=='lost'?1300:900);
    const run=G;setTimeout(()=>{if(G===run&&mode=='over')play(done)},950);
  }
  function play(done){
    const T=tape[tape.length-1][0],t0=tape[0][0];reel={t:t0,T,t0,done,hit:false,side:G.wreck.d,k:0,at:performance.now()};mode='replay';bits=[];puffs=[];sparks=[];G.spin=null;$('hud').hidden=$('pad').hidden=$('mid2').hidden=true;
    for(const c of cars){c.skew=c.hop=0;c.hopV=null}
    if(able()){CAM={name:'',back:6.6,lag:1,side:0,live:1,hor:CAM.hor,f:CAM.f,at:.7,lo:1.5,hi:1.5}}
    document.body.append(h('div',{id:'replay'},h('b',{},picto('again'),'Replay'),h('span',{},'Tap to skip')));Sound.whoosh();
  }
  function stop(){if(!reel)return;const d=reel.done;reel=null;$('replay')?.remove();mode='over';d()}
  function put(f){const [z,x,v,s,b,k]=f[1];Object.assign(G,{z,x,v,steer:s,burn:b,braking:k})}
  function roll(raw){
    const r=reel;if(!r)return;const left=r.T-r.t,rate=r.hit?(r.t<r.T+.3?.2:.62):left>.42?1:left>.22?.5:.2,dt=raw*rate;r.t+=dt;CLOCK+=dt;
    if(!r.hit){
      let i=tape.findIndex(f=>f[0]>=r.t);if(i<0)i=tape.length-1;const A=tape[max(0,i-1)],B=tape[i],u=A===B?0:clamp((r.t-A[0])/(B[0]-A[0]),0,1),L=(a,b)=>a+(b-a)*u,to=(a,b)=>{const m=new Map(b.map(q=>[q[0],q]));return a.map(q=>{const w=m.get(q[0]),c=q[0];c.x=w?L(q[1],w[1]):q[1];c.z=w?L(q[2],w[2]):q[2];c.now=q[3];return c})};
      put(A);G.z=L(A[1][0],B[1][0]);G.x=L(A[1][1],B[1][1]);cars=to(A[2],B[2]);G.cops=to(A[3],B[3]);move(dt);
      if(r.t>=r.T){r.hit=true;const w=G.wreck;Object.assign(G,{v:w.after,burn:false,braking:false});burst((G.x+w.c.x)/2,.7,G.z+3,30);hit(w.c,w.d,w.v);if(!cars.includes(w.c)&&w.c.model)cars.push(w.c);if(w.c.v)w.c.now=w.now;G.spin=whirl(w.d,w.v);Sound.crash();buzz(90);jolt(.6)}
    }else{G.v*=Math.exp(-1.5*dt);G.z+=G.v*dt;G.x=clamp(G.x+r.side*1.4*dt*(1-min(1,r.t-r.T)),-7,7);for(const c of cars)c.z+=(c.now||0)*dt;move(dt);if(r.t>r.T+1.15)return stop()}
    /* the camera starts behind you and swings to the side where the other car is, lower and closer */
    if(CAM.live){const k=clamp((r.t-r.t0)/(r.T+1.15-r.t0),0,1),e=k*k*(3-2*k);const k2=clamp(W/H,.45,1.4);CAM.side=-r.side*(.5+(2.5*k2+.2)*e)*(1-.75*clamp((r.t-r.T)/.9,0,1));CAM.back=6.8-1.4*e;CAMH=max(2.3-.5*e,1.32*(H*.91-HOR)/F0)}
  }
  for(const t of['pointerdown','keydown'])addEventListener(t,e=>{if(reel&&performance.now()-reel.at>250){e.preventDefault();stop()}},true);
  return {hit,whirl,tick,draw,paint,record,start,end,roll,puff,get on(){return !!reel},get test(){return {bits,puffs,tape,reel}}};
})();

/* ================= PHOTO MODE: in a parked race or on the island ================= */
const Photo=(()=>{
  /* every look is a list of the browser's own picture filters; the saved picture gets the same ones, worked out point by point */
  const LOOKS=[['None',[]],['Vivid',[['saturate',1.45],['contrast',1.08]]],['Warm',[['sepia',.28],['saturate',1.4],['brightness',1.04]]],['Cold',[['hue-rotate',-12],['saturate',.85],['contrast',1.08],['brightness',1.03]]],
    ['Film',[['contrast',.9],['sepia',.18],['saturate',1.2],['brightness',1.06]]],['Noir',[['grayscale',1],['contrast',1.3]]],['Old',[['sepia',.85],['contrast',.95]]],['Neon',[['hue-rotate',38],['saturate',1.9],['contrast',1.1]]]];
  const css=l=>l.map(([k,v])=>`${k}(${v}${k=='hue-rotate'?'deg':''})`).join(' ')||'none';
  function matrix(k,v){
    if(k=='grayscale')return matrix('saturate',1-v);const R=[.213,.715,.072],row=(f)=>[0,1,2].flatMap(i=>[...[0,1,2].map(j=>f(i,j)),0]);
    if(k=='saturate')return row((i,j)=>R[j]*(1-v)+(i==j?v:0));if(k=='brightness')return row((i,j)=>i==j?v:0);if(k=='contrast'){const m=row((i,j)=>i==j?v:0);for(const i of[3,7,11])m[i]=127.5*(1-v);return m}
    if(k=='sepia'){const S=[[.393,.769,.189],[.349,.686,.168],[.272,.534,.131]];return row((i,j)=>S[i][j]*v+(i==j?1-v:0))}
    const a=v*PI/180,c=cos(a),s=sin(a),H=[[-.213,-.715,.928],[.143,.14,-.283],[-.787,.715,.072]];return row((i,j)=>R[j]+c*((i==j?1:0)-R[j])+s*H[i][j]);
  }
  function develop(q,w,h2,look){
    if(!look.length)return;const im=q.getImageData(0,0,w,h2),d=im.data;for(const [k,v] of look){const m=matrix(k,v);for(let i=0;i<d.length;i+=4){const r=d[i],a=d[i+1],b=d[i+2];d[i]=r*m[0]+a*m[1]+b*m[2]+m[3];d[i+1]=r*m[4]+a*m[5]+b*m[6]+m[7];d[i+2]=r*m[8]+a*m[9]+b*m[10]+m[11]}}q.putImageData(im,0,0);
  }
  /* what can be moved: [key, name, least, most, value at the start] */
  const tall=()=>innerHeight>innerWidth;
  const KNOBS={race:()=>[['turn','Turn car',-180,180,150],['h','Height',max(.5,1.3*(H-HOR)/F0),7,max(1.5,1.3*(H-HOR)/F0)],['back','Distance',4,16,tall()?8:6.5],['side','Side',-6,6,tall()?0:.8],['zoom','Zoom',1,3,tall()?1.5:1],['up','Up and down',-1,1,tall()?.55:0],['tilt','Tilt',-25,25,0]],
    isle:()=>[['turn','Around',-180,180,150],['h','Height',.4,16,1.7],['back','Distance',4,40,tall()?10.6:8.5],['zoom','Zoom',1,3,tall()?1.2:1],['up','Up and down',-1,1,0],['tilt','Tilt',-25,25,0]]};
  let at='',v={},knobs=[],sel='',look=0,frame=1,was=null,page=null,shut=null,url='';
  const canvas=()=>at=='race'?cv:Island.photo.canvas(),fill=(w,h2)=>{const a=abs(v.tilt)*PI/180;return v.zoom*(cos(a)+sin(a)*max(w/h2,h2/w))};
  function apply(){
    if(at=='race'){CAM.back=v.back;CAM.side=v.side;CAM.pose={yaw:v.turn*PI/180};CAMH=v.h;dirty=true}else Island.photo.set({turn:v.turn*PI/180,h:v.h,back:v.back});
    const c=canvas();c.style.transform=v.tilt||v.zoom!=1?`translateY(${(v.up*(v.zoom-1)*50).toFixed(2)}%) rotate(${v.tilt}deg) scale(${fill(innerWidth,innerHeight).toFixed(3)})`:'';c.style.filter=css(LOOKS[look][1]);
  }
  function open(place,back){
    if(at)return;at=place;shut=back;look=0;knobs=KNOBS[place]();v=Object.fromEntries(knobs.map(k=>[k[0],k[4]]));sel=knobs[0][0];
    if(place=='race'){was=CAM;FAST=BURN=LENS=fade=flash=0;CAM={name:'',lag:1,live:1,hor:CAM.hor,f:CAM.f,at:.7,lo:1,hi:9,back:v.back,side:0};BACK=v.back;$('panel').hidden=$('hud').hidden=$('mid2').hidden=true}
    page=h('div',{id:'photo',class:'tapok'});document.body.append(page);drag(page);apply();show();
  }
  function show(){
    const k=knobs.find(k=>k[0]==sel),chip=(id,t)=>h('button',{class:'chip'+(sel==id?' on':''),'aria-pressed':String(sel==id),onclick:press(()=>{sel=id;show()})},t),row=page.querySelector('.chips')?.scrollLeft||0;
    page.replaceChildren(h('button',{class:'sq t px','aria-label':'Close photo mode',onclick:press(()=>close())},picto('cross')),
      h('div',{class:'pbox'},h('div',{class:'chips'},[...knobs.map(k=>chip(k[0],k[1])),chip('look','Colours'),chip('frame','Frame')]),
        sel=='look'?h('div',{class:'chips'},LOOKS.map(([t],i)=>h('button',{class:'chip'+(look==i?' on':''),'aria-pressed':String(look==i),onclick:press(()=>{look=i;apply();show()})},t))):
        sel=='frame'?h('div',{class:'chips'},[[1,'White frame'],[0,'No frame']].map(([f,t])=>h('button',{class:'chip'+(frame==f?' on':''),'aria-pressed':String(frame==f),onclick:press(()=>{frame=f;show()})},t))):
        h('input',{type:'range','aria-label':k[1],min:k[2],max:k[3],step:(k[3]-k[2])/240,value:v[sel],oninput:e=>{v[sel]=+e.target.value;apply()}}),
        h('button',{class:'cta',onclick:press(take)},picto('camera'),'Take the photo')));
    const c=page.querySelector('.chips');c.scrollLeft=row;const o=c.querySelector('.on');if(o&&(o.offsetLeft+o.offsetWidth>c.scrollLeft+c.clientWidth||o.offsetLeft<c.scrollLeft))c.scrollLeft=o.offsetLeft-20;
  }
  /* one finger turns and lifts, two fingers come closer */
  function drag(e){
    const p=new Map();let gap=0;const lim=(k,x)=>{const n=knobs.find(q=>q[0]==k);v[k]=clamp(x,n[2],n[3])};
    e.addEventListener('pointerdown',q=>{if(q.target!==e)return;p.set(q.pointerId,[q.clientX,q.clientY]);gap=0;try{e.setPointerCapture(q.pointerId)}catch{}});
    e.addEventListener('pointermove',q=>{const o=p.get(q.pointerId);if(!o)return;const dx=q.clientX-o[0],dy=q.clientY-o[1];p.set(q.pointerId,[q.clientX,q.clientY]);
      if(p.size>1){const [a,b]=[...p.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)lim('back',v.back*gap/d);gap=d}
      else{let t=v.turn+(at=='race'?dx:-dx)*.45;if(t>180)t-=360;if(t<-180)t+=360;v.turn=t;lim('h',v.h+dy*.012*(at=='race'?1:1+v.h*.25))}apply();const r=page.querySelector('input');if(r)r.value=v[sel]});
    for(const t of['pointerup','pointercancel'])e.addEventListener(t,q=>{p.delete(q.pointerId);gap=0});
    e.addEventListener('wheel',q=>{lim('back',v.back*(1+q.deltaY*.001));apply();const r=page.querySelector('input');if(r)r.value=v[sel]},{passive:true});
  }
  async function take(){
    let src;if(at=='race'){draw(0);src=cv}else src=Island.photo.render();
    const w=src.width,h2=src.height,c=h('canvas',{width:w,height:h2}),q=c.getContext('2d',{willReadFrequently:true});q.fillStyle='#14171c';q.fillRect(0,0,w,h2);q.save();q.translate(w/2,h2/2+v.up*(v.zoom-1)*h2/2);q.rotate(v.tilt*PI/180);const k=fill(w,h2);q.scale(k,k);q.imageSmoothingQuality='high';q.drawImage(src,-w/2,-h2/2);q.restore();develop(q,w,h2,LOOKS[look][1]);
    Sound.shutter();const place=WORLDS[at=='race'?worldAt(G.z):Island.photo.world()].name;let out=c;
    if(frame){const b=round(min(w,h2)*.035),s=round(min(w,h2)*.12);out=h('canvas',{width:w+b*2,height:h2+b+s});const o=out.getContext('2d');o.fillStyle='#fbfaf6';o.fillRect(0,0,out.width,out.height);o.drawImage(c,b,b);o.textBaseline='middle';const y=h2+b+s*.52;o.fillStyle='#00703c';o.font=`900 ${s*.5}px Overpass,sans-serif`;o.fillText('8 SKIES',b*1.2,y);const lw=o.measureText('8 SKIES').width;o.textAlign='right';o.fillStyle='#14171c';o.font=`900 ${s*.33}px Overpass,sans-serif`;o.fillText(MINE.name,out.width-b*1.2,y-s*.17,out.width-lw-b*4);o.fillStyle='#6a7078';o.font=`800 ${s*.27}px Overpass,sans-serif`;o.fillText(place,out.width-b*1.2,y+s*.18,out.width-lw-b*4)}
    const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.93));if(!blob||!at)return;Save.st.photos=(Save.st.photos||0)+1;keep(1);
    const file=new File([blob],`8-skies-${Save.st.photos}.jpg`,{type:'image/jpeg'});let can=false;try{can=!!navigator.canShare?.({files:[file]})}catch{}if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);
    const save=()=>{if(can&&matchMedia('(pointer:coarse)').matches)navigator.share({files:[file]}).catch(()=>{});else{const a=h('a',{href:url,download:file.name});document.body.append(a);a.click();a.remove()}};
    page.replaceChildren(h('div',{class:'print keep'},h('img',{src:url,alt:`Your photo: ${MINE.name}, ${place}`}),h('div',{class:'pair'},h('button',{class:'cta',onclick:press(save)},'Save or send'),h('button',{class:'cta quiet',onclick:press(show)},'Back'))));
  }
  function close(quiet){
    if(!at)return;const c=canvas();if(c){c.style.transform=c.style.filter=''}page?.remove();page=null;const a=at;at='';
    if(a=='race'){if(CAM.live)CAM=was;setView(Save.set.cam);$('hud').hidden=false}else Island.photo.set(null);if(!quiet)shut?.();
  }
  addEventListener('keydown',e=>{if(!at)return;if(e.code=='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)close()}else if(!/^(Tab|Enter|Space|Arrow|Home|End)/.test(e.code))e.stopImmediatePropagation()},true);
  return {open,close,get on(){return !!at},test:{matrix,get v(){return v},apply,take}};
})();
