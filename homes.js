/* HOUSES on the island: one in each of the eight worlds. A house pays rent every day, your other cars stand outside it, you can change cars there,
   and the island can begin at your door. */
'use strict';
const HOMES=[
  {w:COAST,name:'Blue dome villa',price:25000,lvl:4},{w:BRIDGE,name:'Bridge keeper\'s lighthouse',price:45000,lvl:8},{w:HARBOUR,name:'Container loft',price:80000,lvl:11},{w:CITY,name:'Night club',price:150000,lvl:15},
  {w:DESERT,name:'Star dome',price:260000,lvl:19},{w:SNOW,name:'Mountain chalet',price:420000,lvl:23},{w:JUNGLE,name:'Tree house',price:650000,lvl:28},{w:CANYON,name:'Cliff palace',price:1000000,lvl:33}];
HOMES.forEach((q,i)=>{q.i=i;q.rent=round(q.price*.012/10)*10});
const Homes=(()=>{
  const SLOTS=[-11,-7.4,7.4,11],R0=23,R1=52,MOST=3;
  let pads=null,signs=[],parked=[],ring=null,inside=false,box=null,beat=0,T=null,on=false,pick=null;
  const W=()=>Island.inside,own=q=>!!Save.st['home'+q.i],mine=()=>HOMES.filter(own),day=()=>Math.floor(Date.now()/864e5);
  /* rent that waits in the letterbox: three days at most */
  const due=q=>own(q)?clamp(day()-Save.st['home'+q.i],0,MOST)*q.rent:0,start=()=>{const q=HOMES[(Save.st.homeAt||0)-1];return q&&own(q)?q:null};

  /* ================= WHERE THEY STAND ================= */
  function plan({roads,regionAt,wild,roadsNear,HUB,CITY_R}){
    if(pads)return;pads=[];const free=(x,z,l,d)=>l.every(q=>Math.hypot(q.x-x,q.z-z)>d);
    for(const q of HOMES){let best=null,low=1e9;
      for(const r of roads){if(r.street)continue;const n=r.x.length;for(let i=9;i<n-9;i++)for(const s of[-1,1]){
        if(r.bridge[i]||r.bridge[(i+5)%n]||r.bridge[(i+n-5)%n])continue;const d=r.w/2+R0+5,x=r.x[i]-r.tz[i]*d*s,z=r.z[i]+r.tx[i]*d*s,far=Math.hypot(x-HUB[q.w][0],z-HUB[q.w][1]),w=regionAt(x,z);
        if(q.w!=BRIDGE&&w!=q.w||q.w==BRIDGE&&far>1500)continue;if(far>1700+(low>1e8?600:0)||Math.max(Math.abs(x),Math.abs(z))<CITY_R+60)continue;
        let score=far*.004,bad=false;for(const [a,b] of[[0,0],[20,0],[-20,0],[0,20],[0,-20]]){const y=wild(x+a,z+b);if(y<2.2)bad=true;score+=Math.abs(y-r.y[i])}
        score+=Math.abs(r.y[(i+4)%n]-r.y[(i+n-4)%n])*3+Math.abs(r.tx[(i+5)%n]*r.tz[i]-r.tz[(i+5)%n]*r.tx[i])*30;if(bad||score>=low)continue;
        if(!free(x,z,Tricks.test.ramps,95)||!free(x,z,Traffic.stops,75)||!free(x,z,Tricks.test.cams,60)||!free(x,z,Tricks.test.chests,45)||!free(x,z,pads,400))continue;
        if(roads.some(o=>o!==r&&o.x.some((a,k)=>Math.abs(a-x)<70&&Math.abs(o.z[k]-z)<70)))continue;low=score;best={q,x,z,y:r.y[i]-.28,yaw:Math.atan2(-r.tz[i]*s,r.tx[i]*s),r,i,s,tx:r.tx[i]*s,tz:r.tz[i]*s}}}
      if(best){best.door=at(best,0,-13);q.pad=best;pads.push(best)}}
  }
  /* a spot by the house: a to the right as you look at the road from the door, b away from the road */
  const at=(p,a,b)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.x+a*c+b*s,p.z-a*s+b*c]};
  /* the ground is made level around it, but never on the road */
  function flat(x,z,h2){if(pads)for(const p of pads){const dx=x-p.x,dz=z-p.z;if(Math.abs(dx)>R1||Math.abs(dz)>R1)continue;const d=Math.hypot(dx,dz);if(d>R1)continue;const e=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},k=(1-e(R0,R1,d))*e(-R0-5,-R0+.5,dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw));return h2+(p.y-h2)*k}return h2}
  const keepClear=(x,z,d)=>!!pads&&pads.some(p=>Math.hypot(p.x-x,p.z-z)<R0+4+Math.min(d,14));

  /* ================= WHAT THEY LOOK LIKE ================= */
  function build(S,ox,oz,size,fine){
    if(!pads)return;for(const p of pads){if(p.x<ox||p.x>=ox+size||p.z<oz||p.z>=oz+size)continue;const lift=fine?0:.35;
      const B=(a,y,b,w,h2,d,col,o={})=>{const [x,z]=at(p,a,b);S.box(x-ox,p.y+lift+y,z-oz,w,h2,d,col,{...o,yaw:p.yaw+(o.yaw||0)})},C=(a,y,b,r,r2,h2,m,col)=>{const [x,z]=at(p,a,b);S.cone(x-ox,p.y+lift+y,z-oz,r,r2,h2,m,col)},L=(a,y,b,r,sq,c1,c2,m)=>{const [x,z]=at(p,a,b);S.ball(x-ox,p.y+lift+y,z-oz,r,sq,c1,c2,m)},glow=f=>{const k=S.k;S.k=1;f();S.k=k},glass=(...a)=>{const k=S.k;S.k=4;B(...a);S.k=k};
      /* the yard, the way to the road, and lamps beside it */
      const yard={[COAST]:'#e9dfc6',[SNOW]:'#c9d3df',[JUNGLE]:'#9a7a55',[CANYON]:'#d9a072',[DESERT]:'#7a7f9c'}[p.q.w]||'#7d848e';B(0,-1.2,-7,29,1.26,19,yard);B(0,-1.2,-R0+2,8,1.24,12,yard);for(const e of[-1,1]){B(e*5,0,-R0+3,.24,1.1,.24,'#3a3f47');glow(()=>B(e*5,1.1,-R0+3,.4,.4,.4,'#ffe2a8'))}
      if(fine)for(const a of SLOTS)for(const e of[-1.7,1.7])B(a+e,.05,-6,.12,.03,5.4,'#fbfaf6');
      HOUSE[p.q.w]({B,C,L,glow,glass,S});
    }
  }
  const door=(B,a,b,c='#6d4129',h2=2.5)=>B(a,0,b-.06,1.3,h2,.14,c);
  const HOUSE={
    [COAST]({B,L,glow,glass}){B(0,0,9,17,4.2,9,'#f7f5ef');B(-4,4.2,10,8,3.6,7,'#fdfcf8');L(-4,8.1,10,3.7,.95,'#2f73c4','#2a66b0',10);B(5.2,4.2,9,6.4,.35,8.6,'#e9e5da');for(const a of[2.2,8.2])for(const b of[5,13])B(a,4.5,b,.22,2.4,.22,'#f7f5ef');B(5.2,6.9,9,6.6,.22,8.8,'#a4622c');door(B,-1,4.5,'#2f6fbd');for(const a of[-6.500,2.6,6.4])glass(a,1.1,4.45,2.2,1.9,.12,'#3b6f9c');for(const a of[-6,-2.4])glass(a,5.4,6.45,1.5,1.6,.12,'#3b6f9c');B(-11.5,0,6,3.4,.5,7,'#f7f5ef');glow(()=>B(-11.5,.45,6,2.8,.1,6.4,'#45c8e8'))},
    [BRIDGE]({B,C,glow,glass}){B(4.5,0,10,10,3.4,7,'#f3ead8',{roof:'#c8432e'});for(let i=0;i<4;i++)C(-4.5,i*4.4,10,3.2-i*.32,2.9-i*.32,4.4,12,i%2?'#f7f5ef':'#d8432e');C(-4.5,17.6,10,2.7,2.7,.4,12,'#2b2f36');glow(()=>C(-4.5,18,10,1.5,1.5,2.2,10,'#ffe9a8'));C(-4.5,20.2,10,2.2,.1,1.8,12,'#d8432e');door(B,-4.5,6.7,'#2b2f36');door(B,4.5,6.5,'#2f6fbd');for(const a of[1.6,7.4])glass(a,1.1,6.45,1.7,1.5,.12,'#3b6f9c')},
    [HARBOUR]({B,glow,glass}){B(-4.6,0,9,9,2.9,7.5,'#c8473a');B(4.8,0,9.5,9,2.9,7.5,'#2f7fb5');B(-2.8,2.9,9.500,9,2.9,7,'#e0a03c');B(4.4,2.9,11,4.6,2.9,5,'#4f9a86');B(-2.8,5.8,9.5,8.4,.2,6.4,'#33344c');door(B,-4.6,5.25,'#17191d');for(const [a,y,b,w] of[[-7.2,.9,5.2,1.8],[4.8,.6,5.7,5.6],[-2.8,3.5,5.95,6]])glass(a,y,b,w,1.7,.12,'#243447');glow(()=>{B(4.8,2.95,5.7,9,.14,.14,'#ff5fa8');B(-2.8,5.85,5.95,9,.14,.14,'#45d0ff');B(-4.6,2.95,5.2,9,.14,.14,'#ffd35c')});B(2.6,5.8,9,.2,3,.2,'#3a3f47');glow(()=>B(2.6,8.4,9,2.6,1.1,.16,'#ff5fa8'))},
    [CITY]({B,glow,glass}){B(0,0,10,20,7,11,'#22283a',{roof:'#12151d'});B(0,7,11,12,5,8,'#2d3350',{roof:'#12151d'});glow(()=>{for(const y of[.6,6.2])B(0,y,4.45,20.2,.22,.14,'#ff4fa0');B(0,12,11,12.3,.22,8.3,'#38d3c4');for(const a of[-9.9,9.9])B(a,.6,4.45,.22,5.7,.14,'#ff4fa0');B(0,4.4,4.4,8,1.3,.16,'#ffc93c')});B(0,2.9,3.4,6,.25,2.4,'#17191d');glass(0,.1,4.4,4.6,2.7,.12,'#6a4bd0');for(const a of[-6.5,6.5])glass(a,1.4,4.42,4,2.6,.1,'#38406a');for(const a of[-3.6,0,3.6])glass(a,8.2,6.95,2.6,2.4,.1,'#38d3c4')},
    [DESERT]({B,C,L,glow,glass}){C(0,0,10,8.4,8.2,1.4,14,'#cfd6e4');L(0,1.4,10,8,.86,'#e8ecf5','#cfd6e4',14);for(const e of[-1,1]){C(e*10,0,11,4,3.9,1,10,'#cfd6e4');L(e*10,1,11,3.7,.85,'#e8ecf5','#cfd6e4',10)}B(0,0,2.6,3,3,3,'#8791ab');glow(()=>{B(0,.2,1.05,1.7,2.4,.12,'#8fe6ff');for(let i=0;i<7;i++){const a=(i-3)*.42;B(Math.sin(a)*7.7,2.6,10-Math.cos(a)*7.7,.8,.8,.2,'#ffd9a0',{yaw:a})}});B(0,7.6,10,.3,5,.3,'#8791ab');glow(()=>B(0,12.5,10,.7,.7,.7,'#ff463c'))},
    [SNOW]({B,S,glow,glass}){B(0,0,10,16,3,10,'#8d949c');B(0,3,10,17,3.6,10.6,'#7a4b30');for(let i=0;i<7;i++){const k=1-i/7;B(0,6.6+i*.72,10,19.5,.74,14*k,'#f8fbff')}B(0,3,3.7,17,.25,2.6,'#6d4129');for(let i=0;i<9;i++)B(-8+i*2,3.2,2.5,.14,1,.14,'#6d4129');B(0,4.2,2.5,17,.16,.18,'#6d4129');door(B,-5,4.95,'#c8432e');glow(()=>{for(const a of[-5.6,-1.9,1.9,5.6])B(a,3.9,4.62,2.1,1.9,.12,'#ffdf94');for(const a of[1,5])B(a,.9,4.94,2.4,1.3,.12,'#ffdf94')});B(6,8,11,1.5,5,1.5,'#8d949c');B(6,13,11,1.8,.4,1.8,'#f8fbff')},
    [JUNGLE]({B,C,L,glow,glass}){C(0,0,11,3.4,2.4,17,9,'#6e4a34');L(0,18,11,10,.55,'#3c8a4d','#2c6a40',9);L(5,22,9,6.500,.6,'#4d9f56','#357a47',8);L(-6,21,13,6,.6,'#4d9f56','#357a47',8);B(0,6,9,13,.35,11,'#a4622c');B(-1,6.35,9.500,8,3.4,6.6,'#b9874f',{roof:'#5f7a3a'});B(-1,9.75,9.5,9.6,.5,8,'#5f7a3a');glow(()=>{for(const a of[-3.4,1.4])B(a,7.3,6.15,1.6,1.5,.12,'#ffdf94')});for(let i=0;i<7;i++)B(-6+i*2,6.35,3.7,.14,1,.14,'#6d4129');B(0,7.3,3.7,13,.14,.16,'#6d4129');for(let i=0;i<9;i++)B(5.2,.2+i*.7,3.4+i*.02,1.3,.14,.6,'#a4622c');for(const e of[4.6,5.8])B(e,0,3.4,.14,6.4,.14,'#6d4129')},
    [CANYON]({B,C,glow,glass}){for(let i=0;i<3;i++)B(0,i*5,10+i*1.6,22-i*5,5,12-i*2.4,['#d9a072','#cf8f5c','#c97f4c'][i],{roof:'#e8c19a'});for(const a of[-9,-5.4,5.4,9]){C(a,0,3.2,.6,.52,4.6,8,'#f2dcc0')}B(0,4.6,3.6,21,.7,2.2,'#e8c19a');for(const e of[-9.6,9.6]){C(e,0,8,1.9,1.7,13,8,'#d9a072');C(e,13,8,2.5,.1,3.4,8,'#2f8f9a')}C(0,15,13.2,3.4,3.2,1.2,12,'#e8c19a');C(0,16.2,13.2,3.4,.1,4.6,12,'#2f8f9a');door(B,0,3.95,'#6b2f20',3.4);glow(()=>{for(const a of[-7,-3.6,3.6,7])B(a,1.3,3.93,1.5,2.1,.14,'#ffd9a0');for(const a of[-5,0,5])B(a,6.5,6.7,1.6,2,.14,'#ffd9a0')})}
  };
  const solid=(ox,oz,size,l)=>{if(pads)for(const p of pads){if(p.x<ox||p.x>=ox+size||p.z<oz||p.z>=oz+size)continue;for(const a of[-6.5,0,6.5]){const [x,z]=at(p,a,10);l.push([x,z,5])}}};

  /* ================= ON THE ISLAND ================= */
  function label(q){
    const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d'),mineNow=own(q);g.fillStyle='#14171c';g.beginPath();g.roundRect(2,2,508,156,26);g.fill();g.fillStyle=mineNow?'#0c7a43':'#fbfaf6';g.beginPath();g.roundRect(10,10,492,140,20);g.fill();g.fillStyle=mineNow?'#fff':'#14171c';g.textAlign='center';g.font='900 46px Overpass,sans-serif';g.fillText(q.name,256,66,470);g.font='800 40px Overpass,sans-serif';g.fillText(mineNow?due(q)?`Rent: ${num(due(q))} coins`:'Your house':`For sale: ${num(q.price)}`,256,120,470);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(9,2.8,1);const [x,z]=at(q.pad,0,-3);s.position.set(x,q.pad.y+(q.w==JUNGLE?4.4:6.4),z);if([JUNGLE].includes(q.w))s.position.y=q.pad.y+12;s.renderOrder=7;W().scene.add(s);return s}
  function sign(){for(const o of signs)if(o){o.removeFromParent();o.material.map.dispose();o.material.dispose()}signs=HOMES.map(q=>q.pad?label(q):null)}
  function begin(b){
    T=W().T;box=b;on=true;pick=null;beat=0;/* whoever begins at home is only greeted when there is rent to take */const q=start();inside=!!q&&!due(q)&&Math.hypot(W().me.x-spot(q)[0],W().me.z-spot(q)[1])<6;sign();ring=new T.Group();const m=new T.MeshBasicMaterial({color:0xffcb05,transparent:true,opacity:.55,side:2,depthWrite:false,blending:T.AdditiveBlending});ring.add(new T.Mesh(new T.CylinderGeometry(5,5,1.6,28,1,true),m));ring.visible=false;W().scene.add(ring);
  }
  function end(){if(!on)return;on=false;for(const o of signs)if(o){o.removeFromParent();o.material.map.dispose();o.material.dispose()}signs=[];clearCars();ring?.removeFromParent();ring?.children[0].geometry.dispose();ring?.children[0].material.dispose();ring=null;box=null;inside=false}
  const clearCars=()=>{for(const o of parked)W().dropCar(o);parked=[];parked.at=null};
  const others=()=>Object.keys(Save.own).filter(id=>id!=Save.cur&&CAR[id]).sort((a,b)=>CAR[b].price-CAR[a].price||CAR[b].lvl-CAR[a].lvl).slice(0,SLOTS.length);
  function frame(dt,me){
    if(!on)return;beat++;const busy=Island.busy||Jobs.on||Dash.on;let near=null,d=1e9;for(const p of pads){const q=Math.hypot(p.x-me.x,p.z-me.z);signs[p.q.i].visible=q<420&&!busy;if(q<d){d=q;near=p}}
    ring.visible=d<260&&!busy;if(ring.visible){const [x,z]=near.door;ring.position.set(x,near.y+.8,z);ring.children[0].material.opacity=.4+.15*Math.sin(W().clock*3)}
    /* your own cars stand outside, one built at a time */
    if(beat%12==0){if(d<230&&own(near.q)&&ECO<3){if(parked.at!==near)clearCars();parked.at=near;const l=others().slice(0,[4,3,2][ECO]);if(parked.length<l.length){const id=l[parked.length],o=W().carMesh(id,Save.own[id],0),[x,z]=at(near,SLOTS[[1,2,0,3][parked.length]],-6);W().pose(o,{x,z,y:near.y+.06,yaw:near.yaw,v:0,steer:0,vy:0},1);o.group.position.y=near.y+.06;parked.push(o)}}else if(parked.length&&d>300)clearCars()}
    /* stop at the door */
    const [x,z]=near.door,here=d<60&&!busy&&Math.hypot(me.x-x,me.z-z)<5.5;if(!here)inside=false;else if(!inside&&Math.abs(me.v)<2.5){inside=true;Island.sheet('homes',near.q)}
  }
  /* your parked cars and the walls do not give way */
  function meet(nx,nz){for(const o of parked){const p=o.group.position,dx=nx-p.x,dz=nz-p.z,d=Math.hypot(dx,dz);if(d<2.5)return [p.x+dx/(d||1)*2.5,p.z+dz/(d||1)*2.5]}return null}
  function buy(q){
    if(own(q)||!q.pad||level()<q.lvl||!spend(q.price))return;Save.st['home'+q.i]=day();if(!Save.st.homeAt)Save.st.homeAt=q.i+1;addXp(q.price*.02);keep(1);Sound.cash();buzz(60);cheer(`The ${q.name} is yours!`);if(on)sign();Island.sheet('homes',q)}
  function collect(q){const n=due(q);if(!n)return;Save.st['home'+q.i]=day();addCoins(n);keep(1);Sound.cash();if(on){const e=$('icoins');if(e)e.textContent=num(Save.coins);sign()}Island.sheet('homes',q)}
  const spot=q=>[...at(q.pad,0,-13),q.pad.yaw],visit=q=>{inside=true;W().land(...spot(q))};

  /* ================= THE PAGE ================= */
  function page(q){
    q=q||pick||start()||mine()[0]||HOMES[0];pick=q;const has=own(q),n=due(q),me=W().me,near=on&&inside,lock=level()<q.lvl;
    return [h('div',{class:'hlist',role:'listbox','aria-label':'Houses'},HOMES.map(o=>h('button',{class:(o==q?'on':'')+(own(o)?' own':''),role:'option','aria-selected':String(o==q),'aria-label':o.name,onclick:press(()=>Island.sheet('homes',o))},picto('w'+o.w),own(o)&&due(o)?h('i',{class:'dotty'}):null))),
      h('div',{class:'hcard'},h('h2',{},q.name),h('p',{},WORLDS[q.w].name),h('ul',{class:'deeds'},[['coin',has?'Rent waiting':'Rent a day',num(has?n:q.rent)],has?['star','You start here',Save.st.homeAt==q.i+1?'Yes':'No']:['coin','Price',num(q.price)]].map(([i,t,v])=>h('li',{},picto(i),h('span',{},t),h('b',{},v))))),
      has?[n?h('button',{class:'cta',onclick:press(()=>collect(q))},coin(),`Take the rent: ${num(n)}`):h('p',{class:'say dim'},`Rent: ${num(q.rent)} coins every day, for up to three days.`),
        near?h('button',{class:'cta'+(n?' quiet':''),onclick:press(()=>Island.sheet('cars'))},picto('cars'),'Change car'):h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();visit(q)})},picto('house'),'Go there'),
        Save.st.homeAt==q.i+1?null:h('button',{class:'cta quiet',onclick:press(()=>{Save.st.homeAt=q.i+1;keep(1);Island.sheet('homes',q)})},'Start here from now on')]
      :[h('button',{class:'cta',disabled:lock||Save.coins<q.price,onclick:press(()=>buy(q))},lock?[picto('lock'),`Opens at level ${q.lvl}`]:[coin(),Save.coins<q.price?`${num(q.price-Save.coins)} more coins`:`Buy it: ${num(q.price)}`]),near?null:h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();visit(q)})},picto('house'),'Have a look')]];
  }
  /* another car, out of your own garage */
  function cars(){return [h('h2',{class:'sheethead'},'Which car?'),h('div',{class:'pickcar'},Object.keys(Save.own).filter(id=>CAR[id]).sort((a,b)=>CAR[b].lvl-CAR[a].lvl).map(id=>h('button',{class:id==Save.cur?'on':'',onclick:press(()=>{clearCars();Island.swap(id);Island.shut()})},picture(CAR[id],Save.own[id]),h('b',{},CAR[id].name))))]}
  function draw(q,at2,k,big){if(!pads)return;q.save();for(const p of pads){const [x,y]=at2(p.x,p.z),s=big?9:8;q.fillStyle='#14171c';q.beginPath();q.moveTo(x-s-2,y-1);q.lineTo(x,y-s-3);q.lineTo(x+s+2,y-1);q.lineTo(x+s,y+s);q.lineTo(x-s,y+s);q.closePath();q.fill();q.fillStyle=own(p.q)?'#38d37a':'#fbfaf6';q.beginPath();q.moveTo(x-s+1,y-1);q.lineTo(x,y-s+1);q.lineTo(x+s-1,y-1);q.lineTo(x+s-3,y+s-2.500);q.lineTo(x-s+3,y+s-2.5);q.closePath();q.fill()}q.restore()}
  return {plan,flat,keepClear,build,solid,begin,end,frame,meet,page,cars,draw,start,spot,visit,own,due,get count(){return mine().length},get waiting(){return mine().reduce((n,q)=>n+due(q),0)},test:{get pads(){return pads},at}};
})();
