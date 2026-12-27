/* WHAT THERE IS TO DO on the island: jumps, speed cameras, fast stretches and stretches to drift, with three stars each; a goal that is always next;
   surprises on the road; and the police. Where everything is comes from the workshop (isle/fun.py). */
'use strict';
const Fun=(()=>{
  const TAU=Math.PI*2,{min,max,abs,hypot,round,floor}=Math,W=()=>Island.inside,dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
  const KIND={
    jump:{ic:'jump',c:'#ff8a1f',t:'Jump',all:'Jumps',how:'Take the ramp as fast as you can and fly far.'},
    cam:{ic:'cam',c:'#2f8fff',t:'Speed camera',all:'Cameras',how:'Pass the camera as fast as you can.'},
    v:{ic:'fast',c:'#ff3f63',t:'Speed zone',all:'Speed zones',how:'Your average speed from one end to the other counts.'},
    d:{ic:'drift',c:'#9a55ff',t:'Drift zone',all:'Drift zones',how:'Drift from one end to the other. Tap Brake in a bend.'},
    race:{ic:'goal',c:'#17a553',t:'Race',all:'Races',how:'Win for three stars, second or third place gives two.'}};
  const PAY=[80,160,320],MILES=[[10,400,1],[25,1000,1],[45,2000,2],[70,3500,2],[100,6000,3],[130,9000,3],[155,0,0,'sole'],[192,25000,5]];
  let L=[],F=null,on=false,box=null,T=null,zone=null,ev=null,evIn=45,lastEv='',heat=null,calmT=0,riot=0,cold=0,signs=[],strips=[],ring=null,picked=null,was=[0,0],side=[],beat=0,freeze=0,inRing=null,mapPick=null,tex={},prize=null;

  /* ================= THE PLACES ================= */
  function plan({spots,regionAt}){
    if(F)return;F=spots.fun;Ways.build();const add=(k,i,name,x,y,z,yaw,o)=>L.push({k,i,id:k+i,name,x,y,z,yaw,w:regionAt(x,z),goals:null,...o});
    F.jumps.forEach((j,i)=>add('jump',i,j[0],j[1],j[2],j[3],j[4],{goals:j.slice(5,8),from0:j[8]!=null?[j[8],j[9]]:null}));
    F.cams.forEach((c,i)=>add('cam',i,CAMNAME[i]||'Speed camera',c[1],c[2],c[3],Math.atan2(c[4],c[5]),{goals:c.slice(7,10),tx:c[4],tz:c[5],wide:c[6]}));
    F.zones.forEach((z,i)=>{const r=Land.by[z[2]],a=at(r,z[3]),b=at(r,z[4]);add(z[0],i,z[1],a.x,a.y,a.z,Math.atan2(a.tx,a.tz),{goals:z.slice(5,8),r,a,b,from:z[3],to:z[4],len:z[4]-z[3]})});
    MILES[MILES.length-1][0]=(L.length+Dash.COURSE.length)*3;Dash.COURSE.forEach((c,i)=>{const p=Dash.spot(i);add('race',i,c.name,p.x,p.y,p.z,p.yaw+Math.PI,{w:c.w})});
  }
  const CAMNAME=['Red bridge','Harbour road','Desert mile','Runway','Canyon road','Lake road','Jungle bend','Sea wall','City avenue','Promenade','Vineyards','Red walls','Port road','Mountain road'];
  /* a spot on a road by its metres */
  function at(r,m){const p=Traffic.along(r,r.L,m,0);return {x:p.x,y:p.y,z:p.z,tx:p.tx,tz:p.tz,up:p.up,w:r.w}}
  /* the place to start from: a run-up before a ramp, a camera or a zone */
  function runUp(e){
    if(e.k=='race')return [e.x,e.z,e.yaw+Math.PI,e.y+1.5];if(e.from0)return [...e.from0,Math.atan2(-Math.sin(e.yaw),-Math.cos(e.yaw)),e.i==18?1e9:e.y+4];const m=e.k=='jump'?130:e.k=='cam'?190:70,q=e.r?{r:e.r,i:0}:Ways.roadAt(e.x,e.z),r=q.r;let d=1,s;
    if(e.r)s=e.from-m;else{d=r.tx[q.i]*Math.sin(e.yaw)+r.tz[q.i]*Math.cos(e.yaw)>=0?1:-1;s=r.s[q.i]-d*m}if(!r.closed)s=clamp(s,8,r.L-8);const p=at(r,s);return [p.x,p.z,Math.atan2(-p.tx*d,-p.tz*d),p.y+1.5];
  }

  /* ================= STARS ================= */
  /* what somebody has reached, in the unit of the goals: metres, km/h, points */
  const value=e=>e.k=='jump'?(Save.rec['j'+e.i]||0)/10:e.k=='cam'?(Save.cams[e.i]||0)*KMH/10:e.k=='v'?(Save.rec['v'+e.i]||0)*KMH/10:e.k=='d'?Save.rec['z'+e.i]||0:0,starsAt=(e,v)=>e.goals?e.goals.filter(g=>v>=g-.01).length:0,stars=e=>e.k=='race'?Dash.stars(e.i):starsAt(e,value(e));
  const say=(e,v)=>e.k=='jump'?`${v<100?v.toFixed(1):round(v)} m`:e.k=='d'?num(round(v)):`${pace(v/KMH)} ${paceUnit()}`,goal=(e,n)=>e.k=='jump'?`${e.goals[n]} m`:say(e,e.goals[n]);
  let sum=null;const total=()=>{if(sum==null){sum=0;for(const e of L)sum+=stars(e);Save.st.stars=sum}return sum},most=()=>L.length*3;
  /* something new was reached at a place */
  function earn(e,v){
    const had=stars(e),old=value(e),got=starsAt(e,v),better=v>old;if(better){if(e.k=='jump')Save.rec['j'+e.i]=round(v*10);else if(e.k=='cam')Save.cams[e.i]=round(v/KMH*10);else if(e.k=='v')Save.rec['v'+e.i]=round(v/KMH*10);else Save.rec['z'+e.i]=round(v)}sum=null;
    let c=0;for(let n=had;n<got;n++)c+=PAY[n];if(c)Tricks.pay(c);const next=max(got,had)<3?`Next star: ${goal(e,max(got,had))}`:better?'New record!':`Best: ${say(e,max(old,v))}`;
    banner(e.name,say(e,v),got,c?`+${num(c)}`:'',c?'':next,had);Sound[got>had?'good':'tap']();if(got>had){buzz(60);miles()}did(e.k,{e,v,got,had});keep(1);
  }
  /* more stars, bigger presents */
  function miles(){while(MILES[Save.st.mile|0]&&total()>=MILES[Save.st.mile|0][0]){const [n,c,s,car]=MILES[Save.st.mile|0];Save.st.mile=(Save.st.mile|0)+1;if(c)Tricks.pay(c,.3);if(s)Save.spin.n+=s;let t=`${n} stars! +${num(c)} coins`;if(s)t+=s>1?`, ${s} free spins`:', a free spin';if(car&&CAR[car]){if(!Save.own[car]){Save.own[car]=newCfg(CAR[car]);t=`${n} stars! The ${CAR[car].name} is yours`}else{Tricks.pay(9000,.3);t=`${n} stars! +9,000 coins`}}setTimeout(()=>cheer(t),1600);Sound.cash()}}
  /* the big answer after a jump, a camera or a zone */
  function banner(name,big,n,pay,line,had=0){const e=$('fgot');if(!e)return;e.replaceChildren(h('small',{},name),h('b',{},big),h('div',{class:'fstars'},[0,1,2].map(i=>h('i',{class:i<n?i>=had?'on new':'on':i<had?'had':''},picto('star')))),h('span',{class:pay?'pay':''},pay?coin():null,pay||line));e.className='';void e.offsetWidth;e.classList.add('on')}
  /* news: something begins or ends */
  function news(ic,t,s,cls=''){const e=$('fnews');if(!e)return;e.replaceChildren(h('i',{},picto(ic)),h('div',{},h('b',{},t),s?h('span',{},s):null));e.className=cls;void e.offsetWidth;e.classList.add('on')}

  /* ---- jumps ---- */
  function jumped(j,d){const e=L.find(e=>e.k=='jump'&&e.i==j);if(e)earn(e,d)}
  /* ---- cameras: over the line in front of them ---- */
  function cameras(me){
    for(const e of L){if(e.k!='cam')continue;const dx=me.x-e.x,dz=me.z-e.z;if(dx*dx+dz*dz>3600){side[e.i]=0;continue}const s=dx*e.tx+dz*e.tz>0?1:-1,old=side[e.i];side[e.i]=s;if(!old||old==s||abs(dx*-e.tz+dz*e.tx)>e.wide+2||me.air||abs(me.y-e.y)>5)continue;
      const v=hypot(me.vx,me.vz);if(v<14)continue;const f=$('iflash');if(f){f.classList.remove('on');void f.offsetWidth;if(!calm)f.classList.add('on')}tally('cam');earn(e,v*KMH)}
  }
  /* ---- zones: in at one end, out at the other ---- */
  const over=(p,me)=>{const x0=was[0]-p.x,z0=was[1]-p.z,x1=me.x-p.x,z1=me.z-p.z;if(abs(x1)>40||abs(z1)>40)return 0;const a=x0*p.tx+z0*p.tz,b=x1*p.tx+z1*p.tz;if(abs(x1*-p.tz+z1*p.tx)>p.w/2+3||abs(me.y-p.y)>5)return 0;return a<0&&b>=0?1:a>0&&b<=0?-1:0};
  function zones(dt,me){
    if(!zone){if(Jobs.on||Dash.on||heat||ev?.live||abs(me.v)<5)return;for(const e of L){if(e.k!='v'&&e.k!='d')continue;const d=over(e.a,me)==1?1:over(e.b,me)==-1?-1:0;if(!d)continue;zone={e,d,t:0,pts:0,out:0,line:e.line||=Ways.line(Ways.along([[e.r.name,e.from,e.to]])),at:-1};Sound.count(true);bar(true);return}return}
    const z=zone,e=z.e;z.t+=dt*Tricks.slow;const f=Ways.find(z.line,me.x,me.z,z.at);z.at=f.i;z.s=z.d>0?f.s:z.line.L-f.s;z.out=f.d>e.r.w/2+14?z.out+dt:0;z.best=max(z.best||0,z.s);
    if(over(z.d>0?e.b:e.a,me)==z.d&&z.s>e.len*.8){zone=null;bar(false);earn(e,e.k=='v'?z.line.L/z.t*KMH:z.pts);return}
    if(z.out>2.5||z.s<z.best-45||z.t>110||Jobs.on||Dash.on){zone=null;bar(false);news(KIND[e.k].ic,e.name,'You left the road');return}
    if(beat%5==0)bar(true);
  }
  /* the bar at the top while you are in a zone */
  function bar(show){const e=$('fzone');if(!e)return;e.hidden=!show;W().box.classList.toggle('inzone',!!show);if(!show||!zone)return;const z=zone,q=z.e,v=q.k=='v'?z.t>.4?max(0,z.s||0)/z.t*KMH:0:z.pts,n=starsAt(q,v);if(e.dataset.z!=q.id){e.dataset.z=q.id;e.style.setProperty('--c',KIND[q.k].c);e.replaceChildren(h('small',{},q.name),h('b',{}),h('div',{class:'zgoals'},q.goals.map((g,i)=>h('i',{},picto('star'),goal(q,i)))),h('u',{},h('s',{})))}
    const b=e.children[1],t=say(q,v);if(b.textContent!=t)b.textContent=t;[...e.children[2].children].forEach((c,i)=>c.classList.toggle('on',i<n));e.lastChild.firstChild.style.width=clamp((z.s||0)/q.len*100,0,100).toFixed(0)+'%'}
  const drifted=p=>{if(zone?.e.k=='d')zone.pts+=p};

  /* ================= SIGNS IN THE WORLD ================= */
  function face(k,n){
    const key=k+n;if(tex[key])return tex[key];const c=document.createElement('canvas');c.width=128;c.height=160;const q=c.getContext('2d');q.fillStyle='#14171c';q.beginPath();q.arc(64,64,62,0,7);q.fill();q.beginPath();q.moveTo(44,116);q.lineTo(84,116);q.lineTo(64,146);q.fill();q.fillStyle=n>2?'#ffcb05':KIND[k].c;q.beginPath();q.arc(64,64,54,0,7);q.fill();q.fillStyle=q.strokeStyle=n>2?'#14171c':'#fff';stamp(q,KIND[k].ic,64,52,50);
    for(let i=0;i<3;i++){q.fillStyle=i<n?n>2?'#14171c':'#ffe14d':'rgba(0,0,0,.34)';stamp(q,'star',36+i*28,95-(i==1?-3:0),21)}const t=new T.CanvasTexture(c);t.anisotropy=2;return tex[key]=t;
  }
  /* a pictogram on a canvas, in the colour that is set */
  const paths=new Map();
  function stamp(q,name,x,y,s){let l=paths.get(name);if(!l)paths.set(name,l=(PICTO[name]||PICTO.up).map(p=>typeof p=='string'?[new Path2D(p)]:[new Path2D(p[0]),p[1],p[2]]));q.save();q.translate(x-s/2,y-s/2);q.scale(s/32,s/32);for(const [p,w,cut] of l){if(!w)q.fill(p,'evenodd');else{q.lineWidth=w;q.lineJoin='round';const c=q.strokeStyle;q.strokeStyle=cut?'rgba(0,0,0,.4)':q.fillStyle;q.stroke(p);q.strokeStyle=c}}q.restore()}
  /* a round mark on a map */
  function mark(q,x,y,ic,c,r=13,ink='#fff'){q.save();q.fillStyle='#14171c';q.beginPath();q.arc(x,y,r+2.5,0,7);q.fill();q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,7);q.fill();q.fillStyle=ink;stamp(q,ic,x,y,r*1.45);q.restore()}
  function wake(){
    T=W().T;tex={};const N=[11,9,7,5][ECO];signs=Array.from({length:N},()=>{const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));s.visible=false;s.renderOrder=7;W().scene.add(s);return s});
    const band=k=>{const c=document.createElement('canvas');c.width=256;c.height=32;const q=c.getContext('2d');if(k){for(let i=0;i<32;i++)for(let j=0;j<4;j++){q.fillStyle=(i+j)%2?'#fbfaf6':'#17191d';q.fillRect(i*8,j*8,8,8)}}else{q.fillStyle='#ffcb05';q.fillRect(0,0,256,32);q.fillStyle='#17191d';for(let i=-1;i<17;i++){q.beginPath();q.moveTo(i*16,32);q.lineTo(i*16+8,32);q.lineTo(i*16+24,0);q.lineTo(i*16+16,0);q.fill()}}const t=new T.CanvasTexture(c);t.anisotropy=ECO<2?4:1;return t};
    const maps=[band(0),band(1)];strips=Array.from({length:4},()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:maps[0],transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}));m.visible=false;m.renderOrder=1;m.maps=maps;W().scene.add(m);return m});
    const mm=new T.MeshBasicMaterial({color:0x38d37a,transparent:true,opacity:.5,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending});ring=new T.Mesh(new T.CylinderGeometry(6,6,1.8,30,1,true),mm);ring.visible=false;W().scene.add(ring);
  }
  /* once in a while: which signs and strips are close enough to be put up */
  function around(me){
    const off=Jobs.on||Dash.on||heat||Island.busy,l=[],b=[];if(!off)for(const e of L){const ends=e.a?[e.a,e.b]:[e];for(const p of ends){const d=hypot(p.x-me.x,p.z-me.z);if(d<(ECO>1?260:380))l.push([d,e,p]);if(d<170&&(e.a||e.k=='race'))b.push([d,e,p])}}
    l.sort((a,b)=>a[0]-b[0]);signs.forEach((s,i)=>{const q=l[i];s.q=q||null;if(!q){s.visible=false;return}const [,e,p]=q,t=face(e.k,stars(e));if(s.material.map!==t){s.material.map=t;s.material.needsUpdate=true}s.at=[p.x,p.y+(e.k=='jump'?6.4:e.k=='cam'?8:8.4),p.z];if(e.k=='cam'){s.at[0]-=e.tz*(e.wide+1.7);s.at[2]+=e.tx*(e.wide+1.7)}});
    b.sort((a,b)=>a[0]-b[0]);strips.forEach((m,i)=>{const q=b[i];m.visible=!!q;if(!q)return;const [,e,p]=q,race=e.k=='race'?1:0,tx=race?-Math.sin(e.yaw):p.tx,tz=race?-Math.cos(e.yaw):p.tz,w=race?Dash.test.course(e.i).line.w[6]:p.w,g=(k)=>W().floorAt(p.x+tx*k,p.z+tz*k,p.y+1.5).y;m.material.map=m.maps[race];m.position.set(p.x,(g(-1.2)+g(1.2))/2+.05,p.z);m.scale.set(w-.3,race?2.6:1.5,1);m.rotation.set(-Math.PI/2+Math.atan2(g(1.2)-g(-1.2),2.4),0,0,'YXZ');m.rotation.y=Math.atan2(-tx,-tz)});
    const r=off?null:b.find(q=>q[1].k=='race'&&q[0]<130);ring.q=r?r[1]:null;ring.visible=!!r;if(r)ring.position.set(r[1].x,W().floorAt(r[1].x,r[1].z,r[1].y+1.5).y+.9,r[1].z);
  }
  function float(me){const t=W().clock,far=ECO>1?260:380;for(const s of signs){if(!s.q)continue;const d=hypot(s.at[0]-me.x,s.at[2]-me.z);s.visible=d<far;if(!s.visible)continue;const k=clamp(d*.026,3.1,7.4);s.scale.set(k*.8,k,1);s.position.set(s.at[0],s.at[1]+Math.sin(t*2+s.at[0])*.18+max(0,k-3.1)*.45,s.at[2]);s.material.opacity=min(1,(far-d)/70,d<9?d/9:1)}
    /* stop where a race begins, and it asks you */
    if(ring.visible){ring.material.opacity=.42+.14*Math.sin(t*3.2);const e=ring.q,here=e&&dist(e,me)<6.5;if(!here)inRing=null;else if(inRing!==e&&abs(me.v)<2.5&&!Island.menuOpen){inRing=e;Island.sheet('fun',e)}}else inRing=null}

  /* ================= THE NEXT GOAL ================= */
  const near=(k,f)=>me=>{let b=null,d=1e9;for(const e of L){if(e.k!=k||f&&!f(e))continue;const q=dist(e,me)+(stars(e)>2?1e5:0);if(q<d){d=q;b=e}}return b},only=(k,i)=>()=>L.find(e=>e.k==k&&e.i==i);
  /* what: the news that ends it. val: how far one is, and how much it takes */
  const STEPS=[
    {ic:'smash',t:'Smash a yellow board',find:me=>Tricks.next('board',me),on:q=>q.k=='board',pay:60},
    {ic:'jump',t:'Fly off a ramp',find:near('jump',e=>e.i<18||e.i>19),on:q=>q.k=='jump'&&q.e,pay:60},
    {ic:'cam',t:'Pass a speed camera, fast',find:near('cam'),on:q=>q.k=='cam',pay:60},
    {ic:'chest',t:'Find a treasure',find:me=>Tricks.next('chest',me),on:q=>q.k=='chest',pay:80},
    {ic:'drift',t:'Drift for 1,000 points',s:'Tap Brake in a bend',on:q=>q.k=='combo'&&q.d>=1000,pay:80},
    {ic:'fast',t:'Drive through a speed zone',find:near('v'),on:q=>q.k=='v',pay:100},
    {ic:'goal',t:'Finish a race',find:near('race'),on:q=>q.k=='race',pay:150},
    {ic:'taxi',t:'Take a taxi guest home',s:'Map, then Jobs',val:()=>[Save.st.guests||0,(Save.st.taxi0??=Save.st.guests||0)+1],hide:1,pay:150},
    {ic:'star',t:'Collect 10 stars',find:near2,val:()=>[total(),10],pay:200},
    {ic:'drift',t:'Drift through a drift zone',find:near('d'),on:q=>q.k=='d'&&q.got>0,pay:150},
    {ic:'lawstar',t:'Bump a police car and get away',s:'They drive on every road',on:q=>q.k=='away',pay:250},
    {ic:'bolt',t:'Win a surprise event',s:'Just drive around',on:q=>q.k=='event',pay:200},
    {ic:'globe',t:'See all eight worlds',find:unseen,val:()=>[bits(Save.st.seen|0),8],pay:300},
    {ic:'jump',t:'Fly off the ski jump',find:only('jump',18),on:q=>q.k=='jump'&&q.e?.i==18,pay:250},
    {ic:'star',t:'Collect 30 stars',find:near2,val:()=>[total(),30],pay:500},
    {ic:'goal',t:'Win a race',find:near('race'),on:q=>q.k=='race'&&q.pl==0,pay:400},
    {ic:'house',t:'Buy a house',find:me=>{const p=HOMES.find(q=>!Save.st['home'+q.i])?.pad;return p&&{x:p.door[0],z:p.door[1],k:'home'}},val:()=>[Homes.count,1],pay:600},
    {ic:'smash',t:'Smash 24 yellow boards',find:me=>Tricks.next('board',me),val:()=>[Tricks.boards,24],pay:600},
    {ic:'jump',t:'Jump off the broken bridge',find:only('jump',19),on:q=>q.k=='jump'&&q.e?.i==19,pay:500},
    {ic:'chest',t:'Find 25 treasures',find:me=>Tricks.next('chest',me),val:()=>[Tricks.chests,25],pay:900},
    {ic:'star',t:'Collect 75 stars',find:near2,val:()=>[total(),75],pay:1500},
    {ic:'star',t:'Collect 120 stars',find:near2,val:()=>[total(),120],pay:3000},
    {ic:'star',t:'Collect every star',find:near2,val:()=>[total(),most()],pay:10000}];
  const bits=n=>{let c=0;for(;n;n&=n-1)c++;return c};
  function near2(me){let b=null,d=1e18;for(const e of L){const n=stars(e);if(n>2)continue;const q=dist(e,me)*(1+n*.6);if(q<d){d=q;b=e}}return b}
  function unseen(me){let b=null,d=1e9;for(let w=0;w<8;w++){if((Save.st.seen|0)>>w&1)continue;const [x,z]=W().hub(w),r=Ways.roadAt(x,z),p={x:r.r.x[r.i],z:r.r.z[r.i]},q=dist(p,me);if(q<d){d=q;b=p}}return b}
  const step=()=>STEPS[Save.st.step|0];
  /* the arrow can point at four things; a tap on it goes to the next one */
  const AIMS=[()=>{const s=step();return s?{ic:s.ic,t:s.t,s:s.s,val:s.val&&!s.hide?s.val():null,to:s.find}:null},()=>({ic:'star',t:'Nearest star',to:near2}),()=>Tricks.chests<50?{ic:'chest',t:'Nearest treasure',to:me=>Tricks.next('chest',me)}:null,()=>Tricks.boards<48?{ic:'smash',t:'Nearest board',to:me=>Tricks.next('board',me)}:null];
  let aim=0,target=null,chipT=0;
  function did(k,q={}){if(k=='race'){sum=null;total();setTimeout(miles,900)}if(!on)return;const s=step();if(s?.on&&s.on({k,...q}))reached(s)}
  function reached(s){Save.st.step=(Save.st.step|0)+1;const c=Tricks.pay(s.pay);keep(1);aim=0;target=null;chipT=0;const n=step();setTimeout(()=>{if(on)news('check',`${s.t}: done! +${num(c)}`,n?`Next: ${n.t}`:'You did everything!','good')},k9(900));Sound.good()}
  const k9=t=>calm?t/2:t;
  function chip(dt,me){
    const e=$('fnext');if(!e)return;const off=Jobs.on||Dash.on||ev?.live||heat||zone||Island.busy;e.hidden=!!off;if(off){Ways.drop('fun');return}
    if((chipT-=dt)>0)return;chipT=.2;const s=step();if(s?.val){const [a,b]=s.val();if(a>=b)return reached(s)}
    let a=picked?{ic:KIND[picked.k]?.ic||'house',t:picked.name,to:()=>picked}:AIMS[aim]();for(let i=0;i<4&&!a;i++){aim=(aim+1)%4;a=AIMS[aim]()}if(!a){e.hidden=true;return}
    if(!(chip.n>0)||!target||picked){target=a.to?.(me)||null;chip.n=8}chip.n--;const d=target?hypot(target.x-me.x,target.z-me.z):0;if(picked&&d<30){picked=null;Ways.drop('fun')}
    if(picked)Ways.to('fun',picked.x,picked.z);else if(aim==0&&(Save.st.step|0)<8&&target)Ways.to('fun',target.x,target.z);else Ways.drop('fun');
    const x=target?target.x-me.x:0,z=target?target.z-me.z:0,y=me.yaw,turn=target?Math.atan2(x*Math.cos(y)-z*Math.sin(y),-x*Math.sin(y)-z*Math.cos(y)):0,sub=target?d>995?(d/1000).toFixed(1)+' km':round(d/10)*10+' m':a.s||'',v=a.val?`${num(a.val[0])} of ${num(a.val[1])}`:'';
    if(e.dataset.t!=a.t){e.dataset.t=a.t;e.replaceChildren(h('i',{},picto(a.ic)),h('div',{},h('b',{},a.t),h('span',{})),h('em',{},picto('up')))}
    e.children[1].lastChild.textContent=[v,sub].filter(Boolean).join(', ');e.lastChild.hidden=!target;e.lastChild.firstChild.style.transform=`rotate(${turn.toFixed(2)}rad)`;
  }

  /* ================= SURPRISES ON THE ROAD ================= */
  const worth=()=>1+min(30,level())/15;
  /* every one you lose makes the next one of its kind a little easier */
  const lost={gold:0,race:0,truck:0,drop:0},ease=k=>min(3,lost[k]);
  /* a line over good roads that begins where you are and leads the way you are going, so that the surprise is in front of you */
  function wayOut(me,lo,hi){const f=Land.roadsNear(me.x,me.z)[0];if(!f||f.d>30||f.r.kind=='dirt'||f.r.kind=='lane'||f.r.kind=='runway')return null;
    const v=hypot(me.vx,me.vz),fx=v>5?me.vx/v:-Math.sin(me.yaw),fz=v>5?me.vz/v:-Math.cos(me.yaw),yaw=Math.atan2(-fx,-fz);
    for(let t=0,n=0;t<140&&n<12;t++){const r=Land.roads[floor(Math.random()*Land.roads.length)];if(r.kind!='ring'&&r.kind!='road'&&r.kind!='street')continue;const i=floor(Math.random()*r.x.length),a=r.x[i]-me.x,b=r.z[i]-me.z,d=hypot(a,b);if(d<lo*.45||d>hi||a*fx+b*fz<d*.1)continue;n++;
      const l=Ways.line(Ways.route(me.x,me.z,r.x[i],r.z[i],yaw,1));if(!l||l.L<lo||l.L>hi*1.6)continue;const p=Ways.on(l,110),x=p.x-me.x,z=p.z-me.z;if(l.tx[2]*fx+l.tz[2]*fz>.5&&x*fx+z*fz>hypot(x,z)*.55)return l}return null}
  const GOLD=()=>({...newCfg(CAR.tempesta),paint:'#ffb81f',fin:'chrome',rimC:'#fff0b0',stripe:'none'}),CASH=()=>({...newCfg(MONEY),paint:'#1f7a4d'}),suit=r=>({...newCfg(CAR[r.car]),paint:r.paint,stripe:r.stripe||'none'});
  /* hidden too well for something that has to be found in time: a back yard, a mountain meadow, the beach under the bridge */
  const SECRET=[[-306,-156],[-1051,-977],[419,1416]];
  /* two who may challenge you today. New ones come when you look at the map */
  let foes=[],met=0;
  function meetNew(){const lv=level(),l=RIVALS.filter(r=>r.lg<=(lv<8?0:lv<16?1:2)&&CAR[r.car]&&!foes.includes(r)).sort(()=>Math.random()-.5);foes=l.slice(0,2);met=0;return foes}
  const cast=()=>[['tempesta',GOLD()],[MONEY,CASH()],...meetNew().map(r=>[r.car,suit(r)])];
  const EVENTS={
    /* a gold car: touch it */
    gold(me){const l=wayOut(me,1500,2800);if(!l)return null;const q=Racer.make('tempesta',GOLD(),l,{keep:1,s:130,side:2,top:D.top*(.95-.03*ease('gold')),hold:16.5-ease('gold'),acc:D.acc*.95});q.v=min(D.top*.55,28);news('star','A gold car!','Catch it and touch it');const g={x:q.x,z:q.z,r:2.6,c:'#ffd35c',main:1,way:l,car:q};Guide.set([g],'Gold car');
      return {live:1,k:'gold',t:62,frame(dt){const gap=dist(q,me);Racer.drive(q,dt,gap<22?.93:gap<70?.84:gap<190?.68:.5,null,null);g.x=q.x;g.z=q.z;g.y=q.y;g.near=1;if(gap<3.7&&abs(q.y-me.y)<3){for(let i=0;i<9;i++)Tricks.puff(q.x,q.y+1,q.z,1,'#ffd35c',1.2);return win('gold',170*worth(),'You caught the gold car!')}if(q.s>l.L-6||this.t<=0)return lose('The gold car got away');Guide.say(secs(this.t),'Catch it!');Guide.frame(me,this.t<10)},end(){Racer.drop(q)},car:q}},
    /* somebody wants to race you */
    race(me){const l=wayOut(me,1000,1700);if(!l)return null;if(!foes.length)meetNew();const r=foes[met++%foes.length],q=Racer.make(r.car,suit(r),l,{keep:1,s:70,side:1.8,top:D.top*(.89-.035*clamp((D.top-55)/45,0,1)-.022*ease('race')),hold:15.4-.7*ease('race'),acc:D.acc*(.93-.03*ease('race')),name:r.name});q.v=min(abs(me.v)*.9,30);news('rival',`${r.name} wants to race!`,'Drive up to start');const g={x:q.x,z:q.z,r:2.6,c:'#ff5a3c',main:1,way:l,car:q};Guide.set([g],r.name);let run=false,at=0,mine=0,astray=0;
      return {live:1,k:'race',t:45,frame(dt){const gap=dist(q,me),w=astray>1?Math.round(300/l.d):16,f=Ways.find(l,me.x,me.z,at+w-16,w);if(f.d<(astray>1?26:50)){at=f.i;mine=f.s}astray=f.d>26?astray+dt:0;
        if(!run){Racer.drive(q,dt,clamp(1-gap/95,.2,.66),null,null);g.x=q.x;g.z=q.z;g.y=q.y;g.near=1;Guide.say('',`${r.name} is waiting`);Guide.frame(me);if(gap<17){run=true;this.t=100;Sound.count(true);const e=l.n-1;Guide.set([{x:l.x[e],z:l.z[e],r:9,c:'#38d37a',main:1,way:l}],'Finish');news('goal','Go!',`First to the green light`)}else if(this.t<=0||gap>420)return lose(`${r.name} drove off`);return}
        Racer.drive(q,dt,1+clamp((mine-q.s)/220,-.24,.03),me,null);Guide.say(mine>q.s?'1st':'2nd',r.name);Guide.frame(me);if(l.L-mine<13&&dist({x:l.x[l.n-1],z:l.z[l.n-1]},me)<20)return win('race',190*worth(),`You beat ${r.name}!`);if(q.s>=l.L-4)return lose(`${r.name} was faster`);if(this.t<=0||f.d>220)return lose('The race is over')},end(){Racer.drop(q)},car:q}},
    /* a money truck: every bump shakes coins loose */
    truck(me){const l=wayOut(me,1700,3000);if(!l)return null;const q=Racer.make(MONEY,CASH(),l,{keep:1,s:140,side:2.2,top:D.top*.66,hold:12,acc:9});q.v=16;news('truck','A money truck!','Ram it three times');const g={x:q.x,z:q.z,r:4,c:'#7bd94a',main:1,way:l,car:q};Guide.set([g],'Money truck');let n=0;
      return {live:1,k:'truck',t:75,frame(dt){Racer.drive(q,dt,(n?.94:.7)-.05*ease('truck'),null,null);g.x=q.x;g.z=q.z;g.y=q.y;g.near=1;if(this.bump){const v=this.bump;this.bump=0;if(v>4.5){n++;const c=Tricks.pay(26*worth());Sound.coin(7);buzz(40);for(let i=0;i<7;i++)Tricks.puff(q.x,q.y+2,q.z,1,'#ffd35c',1);q.v*=.8;if(n>2)return win('truck',150*worth(),'The money truck is empty!',1);news('coin',`+${num(c)}`,`${3-n} more`)}}if(q.s>l.L-6||this.t<=0)return lose('The money truck got away');Guide.say(secs(this.t),`${n} of 3`);Guide.frame(me,this.t<10)},end(){Racer.drop(q)},car:q,long:3.4}},
    /* something falls from the sky */
    drop(me){const l=[...F.boards,...F.chests].filter(([x,z])=>{const d=hypot(x-me.x,z-me.z);return d>260&&d<760&&!SECRET.some(([a,b])=>hypot(x-a,z-b)<9)});if(!l.length)return null;const [x,z]=l[floor(Math.random()*l.length)],y=W().floorAt(x,z).y,p=Props.pile('chest',0,1);W().scene.add(p.mesh);const w=Ways.line(Ways.route(me.x,me.z,x,z,me.yaw)),e=w&&w.n-1,far=w?w.L+hypot(w.x[e]-x,w.z[e]-z)*1.6:hypot(x-me.x,z-me.z)*1.7;news('pack','Air drop!','Be there before the time is up');Guide.set([{x,z,r:5,c:'#5bd0ff',main:1}],'Air drop');let h0=70;
      return {live:1,k:'drop',at:[x,z],t:16+5*ease('drop')+far/clamp(D.top*.42,20,27),frame(dt){h0=max(0,h0-dt*9);const a=W().clock*.7;p.n=0;p.put(x,y+h0+.2,z,2.3,0,Math.sin(a),0,Math.cos(a),0x5bd0ff,0xffffff);p.done();if(hypot(x-me.x,z-me.z)<6&&abs(y-me.y)<5&&h0<4){me.nos=1;return win('drop',150*worth(),'Got the air drop!')}if(this.t<=0)return lose('Too late');Guide.say(secs(this.t),'');Guide.frame(me,this.t<8)},end(){p.mesh.removeFromParent();p.mesh.geometry.dispose()}}}
  };
  const MONEY={...LORRY.truck,wb:6.7,tw:.3,own:1,rims:0,fo:1.35,R:.48,paint:'#1f7a4d'},secs=s=>{s=max(0,Math.ceil(s));return `${floor(s/60)}:${String(s%60).padStart(2,'0')}`};
  function stopEvent(){if(!ev)return;const e=ev;ev=null;e.end?.();Guide.set(null);evIn=50+Math.random()*45}
  function win(k,c,t,law){lost[k]=0;stopEvent();c=Tricks.pay(c);Save.st.events=(Save.st.events||0)+1;news('star',t,`+${num(c)} coins`,'good');Sound.cash();buzz(70);W().me.nos=min(1,W().me.nos+.4);did('event',{kind:k});keep(1);if(law)setTimeout(()=>on&&!heat&&!Dash.on&&!Jobs.on&&alarm('Somebody called the police!'),2600)}
  function lose(t){if(ev?.k)lost[ev.k]++;stopEvent();news('cross',t,'','bad');Sound.bad()}
  function events(dt,me){
    if(ev){ev.t-=dt;ev.frame(dt);return}if(Jobs.on||Dash.on||heat||zone||Island.menuOpen||abs(me.v)<8||(Save.st.step|0)<3)return;if((evIn-=dt)>0)return;evIn=9;
    const l=Object.keys(EVENTS).filter(k=>k!=lastEv),k=l[floor(Math.random()*l.length)];ev=EVENTS[k](me);if(ev){lastEv=k;Sound.good();buzz(40)}
  }

  /* ================= THE POLICE ================= */
  /* you hit one of their cars, raced past them, or broke half the street */
  function cop(q){if(heat||cold>0||Jobs.on||Dash.on||Island.busy||!on||ev?.live||zone)return;alarm('Police! Lose them',q)}
  const wild=n=>{riot+=n;if(riot>9&&!heat&&cold<=0&&!Jobs.on&&!Dash.on&&!ev?.live){riot=0;if(!zone)alarm('Somebody called the police!')}};
  function alarm(t,q){if(zone){zone=null;bar(false)}stopEvent();const me=W().me;heat={n:1,t:0,off:0,bust:0,paid:0};riot=0;Cops.start(me,q?1.2:3);if(q){Traffic.take(q);Cops.add(me,q)}news('lawstar',t,'Get away for coins','bad');Sound.bad();buzz(80);stars2()}
  function stars2(){const e=$('fheat');if(!e)return;e.hidden=!heat;W().box.classList.toggle('hunted',!!heat);if(!heat)return;if(!e.children.length)e.append(h('div',{class:'lawrow'},[0,1,2].map(()=>h('i',{},picto('lawstar')))),h('u',{},h('s',{})),h('span',{}));[...e.firstChild.children].forEach((c,i)=>c.classList.toggle('on',i<heat.n))}
  function police(dt,me){
    cold-=dt;riot=max(0,riot-dt*.35);if(!heat){Cops.rest(dt);
      /* much too fast past a police car */
      if(cold<=0&&beat%6==0&&abs(me.v)*KMH>205&&!Jobs.on&&!Dash.on&&!ev?.live&&!zone&&(Save.st.step|0)>4)for(const q of Traffic.cars)if(q.t=='cop'&&!q.hit&&q.far<17){cop(q);break}return}
    const g=heat,t=W().clock;g.t+=dt;const n=g.t>55?3:g.t>24?2:1;if(n>g.n){g.n=n;news('lawstar','More police!','','bad');stars2()}
    const d=Cops.frame(dt,me,min(g.n+1,[4,4,3,2][ECO]),g.n>2?1.4:1);g.off=Cops.list.length&&d>115&&g.t>9?g.off+dt/5:max(0,g.off-dt/3);
    /* the road ahead is closed */
    if(g.n>1&&(g.wall=(g.wall??6)-dt)<0){g.wall=Cops.block(me)?g.n>2?17:26:3;if(g.wall>9)news('cop','Roadblock!','Find the gap','bad')}
    const e=$('fheat');if(e&&beat%6==0&&e.children[1]){e.children[1].firstChild.style.width=round(clamp(g.bust>.04?g.bust:g.off,0,1)*100)+'%';e.classList.toggle('bust',g.bust>.04);const s=g.bust>.04?'Get moving!':g.off>.05?'Nearly gone':'Lose the police';if(e.lastChild.textContent!=s)e.lastChild.textContent=s}
    if(g.off>=1){const c=Tricks.pay((60+70*g.n+min(120,g.t))*worth()*.7);Cops.clear(true);heat=null;cold=45;stars2();news('escape','You got away!',`+${num(c)} coins`,'good');Sound.good();buzz(60);me.nos=1;tally('escape');did('away');keep(1);return}
    if(d<8&&abs(me.v)<4.5){g.bust+=dt/2.2;if(g.bust>=1){const c=min(Save.coins,40+20*g.n);addCoins(-c);const w=$('icoins');if(w)w.textContent=num(Save.coins);Cops.clear(true);heat=null;cold=60;stars2();freeze=1.4;news('cop','Busted!',c?`-${num(c)} coins`:'','bad');Sound.bad();keep(1)}}else g.bust=max(0,g.bust-dt*.8);
  }

  /* ================= EVERY FRAME ================= */
  /* everything that runs at the moment stops, because something bigger begins */
  function quit(){if(zone){zone=null;bar(false)}stopEvent();if(heat){heat=null;Cops.clear();stars2()}picked=null;Ways.drop('fun')}
  /* whoever lets the map carry them somewhere else gives up what they were doing: a job, a race, or the police behind them */
  function free(){Jobs.stop(false);Dash.stop();quit()}
  function frame(dt,me){
    if(!on)return;beat++;freeze=max(0,freeze-dt);if(Island.busy){if(zone||ev||heat)quit();if(!calmT){calmT=1;for(const s of signs)s.visible=false;for(const s of strips)s.visible=false;ring.visible=false;$('fnext').hidden=true}return}calmT=0;
    const w=Land.region(me.x,me.z);if(beat%30==0&&!((Save.st.seen|0)>>w&1)){Save.st.seen=(Save.st.seen|0)|1<<w;keep(1)}
    if(beat%16==1)around(me);float(me);cameras(me);zones(dt,me);events(dt,me);police(dt,me);chip(dt,me);Ways.frame(dt,me);was[0]=me.x;was[1]=me.z;
  }
  /* your car against the cars of the surprises */
  function meet(nx,nz,me){const w=Cops.meet(nx,nz,me);if(w)return w;const q=ev?.car;if(!q)return null;const list=ev.long?[-ev.long,0,ev.long]:[0];for(const o of list){const s={x:q.x+q.tx*o,z:q.z+q.tz*o},dx=nx-s.x,dz=nz-s.z,d=hypot(dx,dz),r=ev.long?2.6:2.3;if(d>r||abs(q.y-me.y)>3)continue;if(ev.long&&!(q.cool>0)){q.cool=.7;ev.bump=hypot(me.vx-q.tx*q.v,me.vz-q.tz*q.v)}else if(!ev.long)Racer.touch(q,nx,nz,me);return [s.x+dx/(d||1)*(r+.02),s.z+dz/(d||1)*(r+.02)]}return null}
  function begin(b){
    on=true;box=b;zone=ev=heat=picked=null;evIn=35;riot=0;cold=8;side=[];beat=0;freeze=0;aim=0;target=null;chip.n=0;chipT=0;sum=null;calmT=0;inRing=null;const me=W().me;was=[me.x,me.z];wake();
    b.append(h('div',{id:'fside'},h('button',{id:'fnext',class:'tapok','aria-label':'Your next goal. Tap to choose another one',onclick:press(()=>{if(picked)picked=null;else{aim=(aim+1)%4;for(let i=0;i<4&&!AIMS[aim]();i++)aim=(aim+1)%4}target=null;chip.n=0;chipT=0;Ways.drop('fun')})}),h('div',{id:'fnews',role:'status'})),h('div',{id:'fzone',hidden:true}),h('div',{id:'fheat',hidden:true}),h('div',{id:'fgot',role:'status'}));miles();
  }
  function end(){if(!on)return;quit();on=false;Cops.clear();Ways.clear();for(const o of[...signs,...strips,ring]){o.removeFromParent();if(o!==ring&&o.maps){for(const m of o.maps)m.dispose()}o.geometry&&o.material&&!o.isSprite&&o.geometry.dispose();o.material.dispose()}for(const k in tex)tex[k].dispose();signs=[];strips=[];ring=null;tex={};box=null}
  function hello(solo){if(!on)return;const n=Save.st.step|0;setTimeout(()=>{if(on&&!Island.menuOpen&&!Dash.on&&!Jobs.on&&!Island.busy&&step())news(step().ic,n?'Welcome back!':'Welcome to the island!',`${n?'Next':'First'}: ${step().t}`)},1200)}

  /* ================= ON THE MAP ================= */
  function draw(q,at2,k,big){
    if(!F||Island.busy)return;const me=W().me;if(!Dash.on)Ways.draw(q,at2,k,big);if(!big&&(Dash.on||Jobs.on||ev?.live||heat)){if(heat)for(const c of Cops.list){const [x,y]=at2(c.x,c.z);q.fillStyle=(W().clock%.6<.3)?'#ff3b3b':'#2f7dff';q.beginPath();q.arc(x,y,9,0,7);q.fill()}return}
    for(const e of L){const n=stars(e);if(!big&&hypot(e.x-me.x,e.z-me.z)>560||e===mapPick)continue;const [x,y]=at2(e.x,e.z);mark(q,x,y,n>2?'star':KIND[e.k].ic,n>2?'#ffcb05':KIND[e.k].c,big?n>2?13:18:12,n>2?'#14171c':'#fff');if(big&&n&&n<3){q.fillStyle='#14171c';q.beginPath();q.arc(x+15,y-15,9.5,0,7);q.fill();q.fillStyle='#ffe14d';q.font='900 15px Overpass,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(n,x+15,y-14)}}
    if(big&&mapPick){const [x,y]=at2(mapPick.x,mapPick.z);q.fillStyle='#fff';q.beginPath();q.arc(x,y,34,0,7);q.fill();mark(q,x,y,mapPick.k=='home'?'house':KIND[mapPick.k].ic,mapPick.k=='home'?'#1fa65a':KIND[mapPick.k].c,27)}
  }
  /* what lies under a finger on the map: nothing forgets the old choice */
  function pick(x,z,r){if(x==null){mapPick=null;return null}let b=null,d=r;for(const e of L){const q=hypot(e.x-x,e.z-z);if(q<d){d=q;b=e}}for(const h2 of HOMES)if(h2.pad){const q=hypot(h2.pad.x-x,h2.pad.z-z);if(q<d){d=q;b={k:'home',q:h2,name:h2.name,x:h2.pad.x,z:h2.pad.z}}}return mapPick=b||mapPick}
  const row=(n)=>h('span',{class:'stars3'},[0,1,2].map(m=>h('i',{class:n>m?'on':'',style:n>m?'--m:#ffcb05':''},picto('star'))));
  function travel(e){Island.shut();free();const p=e.k=='home'?Homes.spot(e.q):runUp(e);W().land(...p);news(KIND[e.k]?.ic||'house',e.name,KIND[e.k]?.how||WORLDS[e.q.w].name)}
  function lead(e){picked=e.k=='home'?{k:'home',name:e.name,x:e.q.pad.door[0],z:e.q.pad.door[1]}:e;target=null;chipT=0;Island.shut();Island.note('Follow the blue line on the map')}
  /* one place: what it wants and how far you got */
  function card(e,back){
    if(e.k=='home')return [h('div',{class:'fcard',style:'--c:#1fa65a'},h('i',{},picto('house')),h('div',{},h('h2',{},e.name),h('p',{},Homes.own(e.q)?'Your house':`For sale: ${num(e.q.price)}`))),h('button',{class:'cta',onclick:press(()=>Island.sheet('homes',e.q))},'Look at it'),h('button',{class:'cta quiet',onclick:press(()=>lead(e))},picto('goal'),'Show me the way'),back?h('button',{class:'cta quiet',onclick:press(back)},'Back'):null].filter(Boolean);
    const n=stars(e),K=KIND[e.k],v=value(e),race=e.k=='race',b=race?Dash.best(e.i):0;
    return [h('div',{class:'fcard',style:`--c:${K.c}`},h('i',{},picto(K.ic)),h('div',{},h('h2',{},e.name),h('p',{},`${K.t}, ${WORLDS[e.w].name}`)),row(n)),h('p',{class:'dim fhow'},K.how),
      race?h('ul',{class:'deeds'},h('li',{},picto('clock'),h('span',{},'Your best time'),h('b',{},b?Dash.clock(b):'None yet'))):h('ul',{class:'deeds fgoals'},[...e.goals.map((g,i)=>h('li',{class:i<n?'got':''},picto('star'),h('span',{},['One star','Two stars','Three stars'][i]),h('b',{},goal(e,i)))),h('li',{},picto('goal'),h('span',{},'Your best'),h('b',{},v?say(e,v):'None yet'))]),
      race?h('button',{class:'cta',onclick:press(()=>Dash.set(e.i))},picto('goal'),'Start the race'):h('button',{class:'cta',onclick:press(()=>travel(e))},picto('up'),'Go there now'),
      back?h('div',{class:'pair'},h('button',{class:'cta quiet',onclick:press(()=>lead(e))},'Show the way'),h('button',{class:'cta quiet',onclick:press(back)},'Back')):null].filter(Boolean);
  }
  /* the list beside the map. A tap on a line shows the nearest place of that kind that still has stars to give. The small words disappear on narrow phones */
  const word=n=>{const [a,b]=n.split(' ');return h('span',{},a,b?h('u',{},' '+b):null)},count=v=>{const [a,b]=v.split(' of ');return h('b',{},a,h('u',{},' of '),b)};
  function list(){
    const me=W().me,t=total(),m=MILES[Save.st.mile|0],prev=(Save.st.mile|0)?MILES[(Save.st.mile|0)-1][0]:0,lines=Object.keys(KIND).map(k=>{const l=L.filter(e=>e.k==k);return [KIND[k].ic,KIND[k].all,`${l.reduce((n,e)=>n+stars(e),0)} of ${l.length*3}`,()=>near(k)(me),KIND[k].c]});
    const show=e=>{if(!e)return;mapPick=e;const s=document.querySelector('.mapside');s?.replaceChildren(...card(e,()=>Island.redraw()));Island.redraw(1)};
    return h('div',{class:'fsum'},h('div',{class:'fbar'},picto('star'),h('b',{},`${t} of ${most()}`),h('u',{},h('s',{style:`width:${m?clamp((t-prev)/(m[0]-prev)*100,2,100):100}%`})),h('small',{},m?m[3]?`${m[0]} stars: the ${CAR[m[3]].name}`:`${m[0]} stars: ${num(m[1])} coins`:'Every present is yours')),
      h('ul',{class:'deeds flines'},lines.map(([i,n,v,f,c])=>h('li',{},h('button',{style:`--c:${c}`,onclick:press(()=>show(f()))},h('i',{},picto(i)),word(n),count(v)))),...[['chest','#b98a2c','Treasures',Tricks.chests,50],['smash','#d9a400','Boards',Tricks.boards,48],['house','#1fa65a','Houses',Homes.count,8]].map(([i,c,n,v,m])=>h('li',{},h('div',{style:`--c:${c}`},h('i',{},picto(i)),word(n),count(`${v} of ${m}`))))));
  }
  const page=e=>card(e);
  return {cast,plan,begin,end,frame,meet,hello,quit,free,jumped,drifted,did,wild,cop,draw,pick,card,list,page,mark,stamp,tense:()=>heat?clamp(Cops.siren(),.35,1):0,siren:()=>heat?Cops.siren():0,get busy(){return !!(ev?.live||heat||zone)},get frozen(){return freeze>0},get total(){return total()},get most(){return most()},test:{get L(){return L},get ev(){return ev},get heat(){return heat},get zone(){return zone},event:(k)=>{stopEvent();ev=EVENTS[k](W().me);return !!ev},STEPS,runUp,travel,alarm,stars,value,earn,get target(){return target},lead}};
})();
