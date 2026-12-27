/* HOUSES on the island: one in each of the eight worlds. A house pays rent every day, your other cars stand outside it, you can change cars there,
   and the island can begin at your door. */
'use strict';
const HOMES=[
  {w:COAST,name:'White sea villa',price:9000,lvl:3},{w:BRIDGE,name:'Old lighthouse',price:28000,lvl:6},{w:HARBOUR,name:'Container loft',price:70000,lvl:10},{w:CITY,name:'City penthouse',price:150000,lvl:15},
  {w:DESERT,name:'Desert hangar',price:260000,lvl:19},{w:SNOW,name:'Mountain chalet',price:420000,lvl:23},{w:JUNGLE,name:'Jungle lodge',price:650000,lvl:28},{w:CANYON,name:'Golden saloon',price:1000000,lvl:33}];
HOMES.forEach((q,i)=>{q.i=i;q.rent=round(q.price*.012/10)*10});
const Homes=(()=>{
  const SLOTS=[-12,-8,8,12],MOST=3;
  let pads=null,signs=[],parked=[],ring=null,inside=false,box=null,beat=0,T=null,on=false,pick=null;
  const W=()=>Island.inside,own=q=>!!Save.st['home'+q.i],mine=()=>HOMES.filter(own),day=()=>Math.floor(Date.now()/864e5);
  /* rent that waits in the letterbox: three days at most */
  const due=q=>own(q)?clamp(day()-Save.st['home'+q.i],0,MOST)*q.rent:0,start=()=>{const q=HOMES[(Save.st.homeAt||0)-1];return q&&own(q)?q:null};

  /* ================= WHERE THEY STAND ================= */
  function plan({spots}){
    if(pads)return;pads=[];spots.fun.homes.forEach(([model,x,y,z,yaw,front,half],i)=>{const q=HOMES[i],p={q,x,z,y,yaw:yaw+Math.PI,front,half,hi:Props.head.models[model].hi[1]};p.door=at(p,0,-front-6.5);q.pad=p;pads.push(p)})
  }
  /* a spot by the house: a to the right as you look at the road from the door, b away from the road */
  const at=(p,a,b)=>{const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.x+a*c+b*s,p.z-a*s+b*c]};

  /* ================= ON THE ISLAND ================= */
  function label(q){
    const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d'),mineNow=own(q);g.fillStyle='#14171c';g.beginPath();g.roundRect(2,2,508,156,26);g.fill();g.fillStyle=mineNow?'#0c7a43':'#fbfaf6';g.beginPath();g.roundRect(10,10,492,140,20);g.fill();g.fillStyle=mineNow?'#fff':'#14171c';g.textAlign='center';g.font='900 46px Overpass,sans-serif';g.fillText(q.name,256,66,470);g.font='800 40px Overpass,sans-serif';g.fillText(mineNow?due(q)?`Rent: ${num(due(q))} coins`:'Your house':`For sale: ${num(q.price)}`,256,120,470);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.scale.set(9,2.8,1);const [x,z]=at(q.pad,0,-q.pad.front-3.2);s.position.set(x,q.pad.y+(q.pad.hi>13?9:q.pad.hi+1.8),z);s.renderOrder=7;W().scene.add(s);return s}
  function sign(){for(const o of signs)if(o){o.removeFromParent();o.material.map.dispose();o.material.dispose()}signs=HOMES.map(q=>q.pad?label(q):null)}
  function begin(b){
    T=W().T;box=b;on=true;pick=null;beat=0;/* whoever begins at home is only greeted when there is rent to take */const q=start();inside=!!q&&!due(q)&&Math.hypot(W().me.x-spot(q)[0],W().me.z-spot(q)[1])<6;sign();ring=new T.Group();const m=new T.MeshBasicMaterial({color:0xffcb05,transparent:true,opacity:.55,side:2,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending});ring.add(new T.Mesh(new T.CylinderGeometry(5,5,1.6,28,1,true),m));ring.visible=false;W().scene.add(ring);
  }
  function end(){if(!on)return;on=false;for(const o of signs)if(o){o.removeFromParent();o.material.map.dispose();o.material.dispose()}signs=[];clearCars();ring?.removeFromParent();ring?.children[0].geometry.dispose();ring?.children[0].material.dispose();ring=null;box=null;inside=false}
  const clearCars=()=>{for(const o of parked)W().dropCar(o);parked=[];parked.at=null};
  const others=()=>Object.keys(Save.own).filter(id=>id!=Save.cur&&CAR[id]).sort((a,b)=>CAR[b].price-CAR[a].price||CAR[b].lvl-CAR[a].lvl).slice(0,SLOTS.length);
  function frame(dt,me){
    if(!on)return;beat++;const busy=Island.busy||Jobs.on||Dash.on||Fun.busy;let near=null,d=1e9;for(const p of pads){const q=Math.hypot(p.x-me.x,p.z-me.z);signs[p.q.i].visible=q<420&&!busy;if(q<d){d=q;near=p}}
    ring.visible=d<260&&!busy;if(ring.visible){const [x,z]=near.door;ring.position.set(x,near.y+.8,z);ring.children[0].material.opacity=.4+.15*Math.sin(W().clock*3)}
    /* your own cars stand outside, one built at a time */
    if(beat%12==0){if(d<230&&own(near.q)&&ECO<3){if(parked.at!==near)clearCars();parked.at=near;const l=others().slice(0,[4,3,2][ECO]);if(parked.length<l.length){const id=l[parked.length],o=W().hire(id,Save.own[id]),[x,z]=at(near,SLOTS[[1,2,0,3][parked.length]],-near.front-5);W().pose(o,{x,z,y:near.y+.06,yaw:near.yaw,v:0,steer:0,vy:0},1);o.group.position.y=near.y+.06;parked.push(o)}}else if(parked.length&&d>300)clearCars()}
    /* stop at the door */
    const [x,z]=near.door,here=d<60&&!busy&&Math.hypot(me.x-x,me.z-z)<5.5;if(!here)inside=false;else if(!inside&&Math.abs(me.v)<2.5){inside=true;Island.sheet('homes',near.q)}
  }
  /* your parked cars and the walls do not give way */
  function meet(nx,nz){for(const o of parked){const p=o.group.position,dx=nx-p.x,dz=nz-p.z,d=Math.hypot(dx,dz);if(d<2.5)return [p.x+dx/(d||1)*2.5,p.z+dz/(d||1)*2.5]}return null}
  function buy(q){
    if(own(q)||!q.pad||level()<q.lvl||!spend(q.price))return;Save.st['home'+q.i]=day();if(!Save.st.homeAt)Save.st.homeAt=q.i+1;addXp(q.price*.02);keep(1);Sound.cash();buzz(60);cheer(`The ${q.name} is yours!`);if(on)sign();Island.sheet('homes',q)}
  function collect(q){const n=due(q);if(!n)return;Save.st['home'+q.i]=day();addCoins(n);keep(1);Sound.cash();if(on){const e=$('icoins');if(e)e.textContent=num(Save.coins);sign()}Island.sheet('homes',q)}
  const spot=q=>[...at(q.pad,0,-q.pad.front-6.5),q.pad.yaw,q.pad.y+1],visit=q=>{inside=true;W().land(...spot(q))};

  /* ================= THE PAGE ================= */
  function page(q){
    q=q||pick||start()||mine()[0]||HOMES[0];pick=q;const has=own(q),n=due(q),me=W().me,near=on&&inside,lock=level()<q.lvl;
    return [h('div',{class:'hlist',role:'listbox','aria-label':'Houses'},HOMES.map(o=>h('button',{class:(o==q?'on':'')+(own(o)?' own':''),role:'option','aria-selected':String(o==q),'aria-label':o.name,onclick:press(()=>Island.sheet('homes',o))},picto('w'+o.w),own(o)&&due(o)?h('i',{class:'dotty'}):null))),
      h('div',{class:'hcard'},h('h2',{},q.name),h('p',{},WORLDS[q.w].name),h('ul',{class:'deeds'},[['coin',has?'Rent waiting':'Rent a day',num(has?n:q.rent)],has?['star','You start here',Save.st.homeAt==q.i+1?'Yes':'No']:['coin','Price',num(q.price)]].map(([i,t,v])=>h('li',{},picto(i),h('span',{},t),h('b',{},v))))),
      has?[n?h('button',{class:'cta',onclick:press(()=>collect(q))},coin(),`Take the rent: ${num(n)}`):h('p',{class:'say dim'},`Rent: ${num(q.rent)} coins every day, for up to three days.`),
        near?h('button',{class:'cta'+(n?' quiet':''),onclick:press(()=>Island.sheet('cars'))},picto('cars'),'Change car'):h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();Fun.free();visit(q)})},picto('house'),'Go there'),
        Save.st.homeAt==q.i+1?null:h('button',{class:'cta quiet',onclick:press(()=>{Save.st.homeAt=q.i+1;keep(1);Island.sheet('homes',q)})},'Start here from now on')]
      :[h('button',{class:'cta',disabled:lock||Save.coins<q.price,onclick:press(()=>buy(q))},lock?[picto('lock'),`Opens at level ${q.lvl}`]:[coin(),Save.coins<q.price?`${num(q.price-Save.coins)} more coins`:`Buy it: ${num(q.price)}`]),near?null:h('button',{class:'cta quiet',onclick:press(()=>{Island.shut();Fun.free();visit(q)})},picto('house'),'Have a look')]];
  }
  /* another car, out of your own garage */
  function cars(){return [h('h2',{class:'sheethead'},'Which car?'),h('div',{class:'pickcar'},Object.keys(Save.own).filter(id=>CAR[id]).sort((a,b)=>CAR[b].lvl-CAR[a].lvl).map(id=>h('button',{class:id==Save.cur?'on':'',onclick:press(()=>{clearCars();Island.swap(id);Island.shut()})},picture(CAR[id],Save.own[id]),h('b',{},CAR[id].name))))]}
  function draw(q,at2,k,big){if(!pads)return;q.save();for(const p of pads)if(big||own(p.q))Fun.mark(q,...at2(p.x,p.z),'house',own(p.q)?'#1fa65a':'#fbfaf6',big?15:13,own(p.q)?'#fff':'#14171c');q.restore()}
  return {plan,begin,end,frame,meet,page,cars,draw,start,spot,visit,own,due,get count(){return mine().length},get waiting(){return mine().reduce((n,q)=>n+due(q),0)},test:{get pads(){return pads},at}};
})();
