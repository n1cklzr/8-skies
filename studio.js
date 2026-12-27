/* THE STUDIO: builds your car in 3D (three.js), parks it on the road in the menus, and photographs it from behind for the race.
   Every world lights the car with its own sky, so paint and glass always match the scenery around them. */
'use strict';
const Studio=(()=>{
  let T,ren,scene,cam,key,rim,fill,shadow,glow,holder,pm,car=null,carKey='',ok=false,cv,size=[0,0,1],tex={},look='';
  const spin={a:2.55,tilt:.1,v:0,drag:false,zoom:1,idle:0},still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const lum=h=>{const n=parseInt(h.slice(1),16);return ((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255};

  function sheet(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c}
  function asTex(c,rep){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  const canvasTex=(w,h,paint,rep)=>asTex(sheet(w,h,paint),rep);
  /* three.js makes the canvas anew each time it is told a size, even the same one. For small pictures that took longer than the picture */
  function fit(w,h,d=1){if(ren.getPixelRatio()!=d||cv.width!=Math.floor(w*d)||cv.height!=Math.floor(h*d))ren.setDrawingBufferSize(w,h,d)}

  function init(canvas){
    if(!window.THREE)return false;T=window.THREE;cv=canvas;
    try{ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true})}catch{return false}
    ren.debug.checkShaderErrors=false;                    /* asking whether a shader came out right makes the phone wait until it is built */
    ren.toneMapping=T.LinearToneMapping;ren.toneMappingExposure=.95;canvas.addEventListener('webglcontextrestored',again);
    scene=new T.Scene();cam=new T.PerspectiveCamera(24,1,.1,60);holder=new T.Group();scene.add(holder);pm=new T.PMREMGenerator(ren);
    key=new T.DirectionalLight(0xffffff,1);fill=new T.HemisphereLight(0xffffff,0x888888,1);rim=new T.DirectionalLight(0xffffff,1);scene.add(key,fill,rim);
    shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x0a0a14}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.004;holder.add(shadow);
    const halo=canvasTex(256,256,(g,w,h)=>{const q=g.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w*.5);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.5,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h)});
    glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.008;glow.visible=false;holder.add(glow);
    tex.mesh=canvasTex(64,64,(g)=>{g.fillStyle='#0b0c0f';g.fillRect(0,0,64,64);g.strokeStyle='#4a4f58';g.lineWidth=5;for(const [x,y] of[[0,0],[32,32],[64,0],[0,64],[64,64]]){g.beginPath();for(let k=0;k<=6;k++){const a=k*Math.PI/3;g.lineTo(x+Math.cos(a)*22,y+Math.sin(a)*20)}g.stroke()}},1);
    tex.slat=canvasTex(64,64,g=>{g.fillStyle='#090a0c';g.fillRect(0,0,64,64);g.fillStyle='#8b929c';g.fillRect(22,0,14,64);g.fillStyle='#d5dae0';g.fillRect(22,0,4,64)},1);
    tex.cross=canvasTex(64,64,g=>{g.fillStyle='#0b0c0e';g.fillRect(0,0,64,64);g.strokeStyle='#a9b0b8';g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(64,0);g.lineTo(0,64);g.stroke()},1);
    tex.carbon=canvasTex(32,32,g=>{g.fillStyle='#1a1c21';g.fillRect(0,0,32,32);g.fillStyle='#20232a';g.fillRect(0,0,16,16);g.fillRect(16,16,16,16)},1);
    /* lamps: three projector cells for square lights, a bright core for round ones, a soft tube for tail lights */
    tex.cells=canvasTex(192,64,(g,w,h)=>{g.fillStyle='#8d97a3';g.fillRect(0,0,w,h);for(let k=0;k<3;k++){const x=k*64+4;g.fillStyle='#39414c';g.fillRect(x,5,56,54);const q=g.createRadialGradient(x+28,32,2,x+28,32,34);q.addColorStop(0,'#ffffff');q.addColorStop(.5,'#f4f8ff');q.addColorStop(1,'#8fa0b4');g.fillStyle=q;g.fillRect(x+5,10,46,44)}});
    tex.core=canvasTex(8,64,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#ffffff');q.addColorStop(.5,'#fdfeff');q.addColorStop(.8,'#a9bacd');q.addColorStop(1,'#4d5a69');g.fillStyle=q;g.fillRect(0,0,w,h)});
    tex.tube=canvasTex(8,64,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#6d6d6d');q.addColorStop(.3,'#ffffff');q.addColorStop(.7,'#ffffff');q.addColorStop(1,'#6d6d6d');g.fillStyle=q;g.fillRect(0,0,w,h)});
    cabin();return ok=true;
  }
  /* a phone may take the graphics memory away, mostly while the game is in the background. The reflections lived only there, so they are made again: without
     them the car would stay dark. Nothing is photographed while it is gone */
  const gone=()=>!ren||ren.getContext().isContextLost();
  function again(){rooms.clear();plans.clear();shades.clear();shots.clear();flats.clear();pm=new T.PMREMGenerator(ren);size=[0,0,0];if(car){car.userData.shade=null;light(look||'studio');stand(car)}}
  /* what you glimpse through the glass: seats, a steering wheel and a dashboard */
  function cabin(){
    const back=(g,w,h,a,b)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,w,h)},
      seat=(g,x,y,s,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x-s*.5,y,s,s*2.4,s*.28);g.fill();g.beginPath();g.roundRect(x-s*.3,y-s*.46,s*.6,s*.4,s*.14);g.fill();g.fillRect(x-s*.12,y-s*.1,s*.05,s*.14);g.fillRect(x+s*.08,y-s*.1,s*.05,s*.14)};
    tex.windF=canvasTex(128,256,(c,h,w)=>{c.setTransform(0,1,1,0,0,0);const g=c;back(g,w,h,'#0c1016','#33424f');for(const x of[.27,.73])seat(g,w*x,h*.4,w*.2,'#10151b');
      g.fillStyle='#0b0e12';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.86);g.quadraticCurveTo(w*.28,h*.72,w*.5,h*.82);g.quadraticCurveTo(w*.75,h*.8,w,h*.86);g.lineTo(w,h);g.fill();
      g.strokeStyle='#07090c';g.lineWidth=6;g.beginPath();g.ellipse(w*.28,h*.76,w*.085,h*.13,0,0,7);g.stroke();g.fillStyle='#07090c';g.fillRect(w*.445,h*.05,w*.11,h*.09);g.fillStyle='#05070a';g.fillRect(0,0,w,h*.05)});
    tex.windR=canvasTex(128,256,(c,h,w)=>{c.setTransform(0,1,1,0,0,0);const g=c;g.save();g.translate(0,h);g.scale(1,-1);back(g,w,h,'#0b0f15','#26323d');for(const x of[.24,.5,.76])seat(g,w*x,h*.62,w*.18,'#0d1117');g.fillStyle='#3a0c0a';g.fillRect(w*.38,h*.05,w*.24,h*.04);g.restore()});
    tex.windS=canvasTex(128,96,(g,w,h)=>{g.setTransform(1,0,0,-1,0,h);back(g,w,h,'#0a0e14','#293642');seat(g,w*.34,h*.42,w*.27,'#0e1319');g.strokeStyle='#080a0d';g.lineWidth=5;g.beginPath();g.moveTo(w*.86,h*.55);g.lineTo(w*.78,h);g.stroke()});
  }

  /* ---------- light: one mood per world, plus a tunnel and a plain photo studio ---------- */
  const MOODS={
    studio:{key:[-5,8,4,'#fff4e2',1.35],rim:[5,5,-6,'#dfeaff',.8],sky:['#eef4ff','#8a7a70',.9],env:1.05,tail:.8},
    tunnel:{key:[0,9,2,'#ffd49a',.5],rim:[0,5,-8,'#ffc27a',.8],sky:['#a88a66','#3a3029',.5],env:.95,tail:2.1,dark:1},
    0:{key:[-4,8,3,'#fff6e0',1.3],rim:[-5,7,-8,'#ffffff',1.3],sky:['#d5ecf6','#a08a70',.75],env:1.05,tail:.8},
    1:{key:[3,6,6,'#fff0e6',1.2],rim:[0,2.6,-9,'#ffb56a',2.1],sky:['#b79ab4','#6a4048',.6],env:1,tail:1.5},
    2:{key:[-4,8,5,'#ffdcae',.7],rim:[5,6,-7,'#8fb4ff',.8],sky:['#4a6488','#2a2620',.42],env:1,tail:2.2,dark:1},
    3:{key:[-3,7,5,'#fff0e4',1.1],rim:[-3,4,-8,'#ffd9b8',1.5],sky:['#dcecff','#b5c2d6',.85],env:1.02,tail:.9},
    4:{key:[4,8,4,'#fff3d8',1.45],rim:[4,7,-8,'#fff2d0',1.4],sky:['#cfe6f6','#c07848',.72],env:1.02,tail:.8},
    5:{key:[-3,9,3,'#fdf6d0',1.05],rim:[-4,6,-8,'#f6ffd8',1.2],sky:['#cfe8c8','#5a5a38',.75],env:1,tail:.9},
    6:{key:[-4,8,4,'#b5c8ff',.55],rim:[-5,6,-7,'#dfe6ff',1.2],sky:['#5a72b0','#2c3350',.5],env:1.1,tail:2.2,dark:1},
    7:{key:[-4,6,5,'#ffc4de',.6],rim:[5,5,-7,'#66d8ff',1.2],sky:['#8a80b8','#2a2234',.5],env:1.05,tail:2.3,dark:1}
  };
  const rooms=new Map(),plans=new Map();
  /* three.js throws a shader away as soon as nothing uses it any more, and these small worlds are gone right after their picture was taken.
     So one material of each kind stays: then the next world does not have to build the same shaders again in the middle of a race */
  const stay=new Map();
  /* a small painted world wrapped round the car, used only for reflections. Setting it up and taking its picture are two jobs, so that neither makes the race stop */
  function plan(k){
    if(!stay.size){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:1}));m.frustumCulled=false;m.scale.setScalar(0);stay.set('blank',m)}
    const R=new T.Scene(),bin=[],put=m=>{R.add(m);bin.push(m)},w=WORLDS[k],
      panel=(c,q,a,b,x,y,z,rx=0,ry=0)=>{const m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(q),side:2}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);put(m)},
      dome=t=>put(new T.Mesh(new T.SphereGeometry(20,32,20),new T.MeshBasicMaterial({map:t,side:1}))),rgb=c=>`rgb(${c.map(v=>v|0)})`;
    if(!w){
      const tun=k=='tunnel';
      dome(canvasTex(8,64,(g,a,b)=>{const q=g.createLinearGradient(0,0,0,b);for(const [t,c] of tun?[[0,'#1d1a19'],[.45,'#4a3d33'],[.52,'#2b2624'],[1,'#141211']]:[[0,'#4a525e'],[.5,'#6a727d'],[.52,'#4c5058'],[1,'#3c4048']])q.addColorStop(t,c);g.fillStyle=q;g.fillRect(0,0,a,b)}));
      if(tun)for(const m of[-1,1])for(let i=0;i<5;i++)panel('#ffc987',5.5,.9,1.9,m*5,6.4,-12+i*6,Math.PI/2,0);
      else{panel('#ffffff',4,2.2,16,0,9,0,Math.PI/2);for(const m of[-1,1]){panel('#ffffff',3.6,1,16,m*6,7.4,0,Math.PI/2,-m*.5);panel('#ffffff',3.4,16,1.4,m*14,2.2,0,0,Math.PI/2)}panel('#fff1dd',4.5,14,2,0,4,14);panel('#dcebff',3,14,2.2,0,4.4,-14)}
    }else{
      const night=w.night>.8,ground=mix(mix(w.l0,w.r0,.5),w.low,.25);
      dome(canvasTex(512,256,(g,a,b)=>{
        const q=g.createLinearGradient(0,0,0,b);q.addColorStop(0,rgb(w.top));q.addColorStop(.3,rgb(mix(w.top,w.mid,.6)));q.addColorStop(.43,rgb(w.mid));q.addColorStop(.497,rgb(w.low));q.addColorStop(.503,rgb(mix(ground,[0,0,0],.25)));q.addColorStop(.56,rgb(mix(w.road,ground,.35)));q.addColorStop(1,rgb(mix(w.road,[0,0,0],.35)));g.fillStyle=q;g.fillRect(0,0,a,b);
        let s=k*37+5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
        if(night)for(let i=0;i<(k==DESERT?14:150);i++){const x=rnd()*a,h=6+rnd()*(k==CITY?34:22);g.fillStyle=['#ffd58a','#ffe9b8','#8fd8e8','#ff5fa8','#45d0ff','#ffb469'][k==HARBOUR?(rnd()*6|0):(rnd()*3|0)];g.globalAlpha=.35+rnd()*.6;g.fillRect(x,b*.5-h,2+rnd()*4,rnd()*5+2)}
        else for(let i=0;i<20;i++){const x=rnd()*a,y=b*(.12+rnd()*.3),r=18+rnd()*46;g.globalAlpha=.16+rnd()*.3;g.fillStyle=rgb(w.cloud);g.beginPath();g.ellipse(x,y,r,r*.16,0,0,7);g.fill()}
        g.globalAlpha=1}));
      /* a long soft strip overhead keeps the shoulder of the car crisp; by night it becomes street lights or neon */
      if(!night){panel(rgb(mix(w.cloud,[255,255,255],.5)),k==BRIDGE?1.6:2.6,1.8,18,-2.5,9.5,-1,Math.PI/2);panel(rgb(mix(w.low,[255,255,255],.35)),k==BRIDGE?2.6:1.9,40,1,0,.9,-17);for(const m of[-1,1])panel(rgb(mix(w.low,[255,255,255],.5)),1.5,30,.8,m*17,1.2,0,0,Math.PI/2);
        const sun=new T.Mesh(new T.SphereGeometry(k==BRIDGE?1.7:1.1,14,10),new T.MeshBasicMaterial({color:new T.Color(rgb(w.sun)).multiplyScalar(k==BRIDGE?6:9)}));sun.position.set((w.sx-.5)*12,k==BRIDGE?2.2:9,-14);put(sun)}
      if(k==CITY){for(let i=0;i<5;i++)for(const m of[-1,1])panel('#ffcf8a',6,1.4,.7,m*4.4,8.4,-12+i*6,Math.PI/2);for(const m of[-1,1])for(let i=0;i<6;i++)panel(['#ffd98a','#8fd8e8','#ff4f5e','#ffc93c','#7fc8ff','#ff8a3c'][i],1.7,2.6,.8,m*13,1.6+i%3*1.8,-11+i*4.4,0,Math.PI/2)}
      if(k==DESERT){panel('#dfe8ff',9,1.6,1.6,-6,9,-10,1,.4);panel('#a9bcf0',1.1,2.4,18,-2,10,0,Math.PI/2);panel('#6f8fc8',.9,40,1.2,0,.8,-17);panel('#ff9ab0',1.8,3,.8,13,1.8,-6,0,Math.PI/2)}
      if(k==HARBOUR){for(const [m,c] of[[-1,'#45d0ff'],[1,'#ff5fa8']])for(let i=0;i<4;i++)panel(c,2.6,3,.7,m*12,1.8+i%2*2.4,-10+i*6,0,Math.PI/2);for(let i=0;i<4;i++)panel(NEON[i%3],4.4,.5,9,-4.5+i*3,8.6,-3,Math.PI/2);panel('#b06ae0',1.2,40,1.2,0,.8,-17)}
    }
    R.add(stay.get('blank'));for(const m of bin)if(m.material.map)ren.initTexture(m.material.map);
    return {R,bin};
  }
  function room(k){
    if(rooms.has(k)){const v=rooms.get(k);rooms.delete(k);rooms.set(k,v);return v}
    const {R,bin}=plans.get(k)||plan(k);plans.delete(k);const rt=pm.fromScene(R,k==='studio'?.02:.012);
    for(const m of bin){const q=m.material,kind=q.side+(q.map?'m':'');m.geometry.dispose();q.map?.dispose();if(stay.has(kind))q.dispose();else stay.set(kind,q)}
    rooms.set(k,rt);if(rooms.size>4){const old=[...rooms.keys()].find(q=>q!==k&&q!=='studio');if(old!==undefined){rooms.get(old).dispose();rooms.delete(old)}}
    return rt;
  }
  function light(k){
    const m=MOODS[k]||MOODS.studio;scene.environment=room(MOODS[k]?k:'studio').texture;
    for(const [l,v] of[[key,m.key],[rim,m.rim]]){l.position.set(v[0],v[1],v[2]);l.color.set(v[3]);l.intensity=v[4]}
    fill.color.set(m.sky[0]);fill.groundColor.set(m.sky[1]);fill.intensity=m.sky[2];look=k;
    if(car)for(const n in car.userData.M){const q=car.userData.M[n];q.envMapIntensity=(car.userData.real?SHINE[n]??1:n=='cover'?.11:n.startsWith('glass')?1.15:n=='tyre'?.5:1.1)*m.env;if(n=='tail')q.emissiveIntensity=m.tail;if(n=='led'||n=='bulb')q.emissiveIntensity=(n=='led'?1.3:1)*(m.dark?1.5:1);if(n=='head'||n=='beam'||n=='drl')q.emissiveIntensity=(n=='drl'?1.5:.75)*(m.dark?1.7:1)}
  }

  /* ---------- materials ---------- */
  /* a pattern in a second colour, laid over the paint before light falls on it */
  function paintOver(p,c,cfg){
    const two={value:new T.Color(cfg.patC||'#17191d')},map={value:Pattern.texture(T,cfg.pat,'studio')},size={value:new T.Vector2(c.W/2,c.L)};p.userData.two=two.value;p.customProgramCacheKey=()=>'pattern';
    p.onBeforeCompile=s=>{Object.assign(s.uniforms,{patC:two,patM:map,patS:size});s.vertexShader='varying vec3 vCar,vCarN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCar=position;vCarN=normal;');
      s.fragmentShader='uniform vec3 patC;uniform sampler2D patM;uniform vec2 patS;varying vec3 vCar,vCarN;\n'+Pattern.GLSL+'\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,patC,texture2D(patM,onCar(vCar,normalize(vCarN),patS)).r);')};
  }
  const FIN={gloss:[.05,.34,1],metal:[.55,.34,1],pearl:[.3,.28,1],matte:[.08,.66,0],chrome:[1,.06,0]};
  function materials(c,cfg){
    const S=(col,metal,rough,o={})=>new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough,side:2,...o}),lit=(col,e,k,map)=>S(col,0,.35,{emissive:e,emissiveIntensity:k,...(map?{map,emissiveMap:map}:{})});
    const f=FIN[cfg.fin]||FIN.gloss,back={polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2},paint=new T.MeshPhysicalMaterial({color:cfg.paint,metalness:f[0],roughness:f[1],clearcoat:f[2],clearcoatRoughness:.04,side:2,vertexColors:true,...back});
    if(cfg.fin=='pearl'){paint.iridescence=1;paint.iridescenceIOR=1.7;paint.iridescenceThicknessRange=[180,420]}
    const tone=['#ffffff','#4a4f58','#d9944a','#4f94d6'][cfg.tint||0],pane=m=>S(tone,.12,.05,{map:m});
    const plate=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#f6f7f4';g.fillRect(0,0,w,h);g.fillStyle='#0b56a6';g.fillRect(0,0,26,h);g.strokeStyle='#20242c';g.lineWidth=5;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#14181f';g.font='900 42px Overpass,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(c.name.replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,9),w/2+12,h/2+3,w-50)});
    const num=cfg.stripe!='number'?null:canvasTex(128,128,(g)=>{g.clearRect(0,0,128,128);g.fillStyle=cfg.stripeC||'#fff';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.fillStyle=lum(cfg.stripeC||'#ffffff')>.5?'#14181f':'#fff';g.font='900 78px Overpass,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(cfg.no||27),64,70)});
    if(Pattern.has(cfg.pat))paintOver(paint,c,cfg);
    return {paint,glass:S(mixHex('#141b24',tone),.2,.05),glassF:pane(tex.windF),glassR:pane(tex.windR),glassS:pane(tex.windS),black:S('#0c0d10',.25,.16),dark:S('#17191d',.1,.72,{vertexColors:false}),trim:S('#0d0e11',.1,.5),gap:S('#050608',0,.9),hole:S('#020203',0,1),
      chrome:S('#e4e8ec',1,.1),pipe:S('#b9bdc3',1,.22),carbon:S('#ffffff',.35,.32,{map:tex.carbon}),mesh:S('#ffffff',.4,.5,{map:tex.mesh}),slat:S('#ffffff',.7,.3,{map:tex.slat}),cross:S('#ffffff',.6,.4,{map:tex.cross}),slot:S('#1e2126',.5,.4),
      head:lit('#ffffff','#fff6e0',.75,tex.cells),beam:lit('#ffffff','#fff8ea',.75,tex.core),cover:new T.MeshStandardMaterial({color:'#000000',metalness:0,roughness:.02,envMapIntensity:.4,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:2,forceSinglePass:true}),lens:S('#262c35',.5,.08),drl:lit('#ffffff','#eaf4ff',1.5,tex.tube),tail:lit('#d01a14','#ff1c12',.8,tex.tube),red:S('#c8201c',.1,.4),amber:lit('#d97a12','#ff8a00',.3),seat:S('#8a3b2a',0,.7),
      tyre:S('#16171a',0,.88),wall:S('#24262a',0,.6),rim:S(cfg.rimC||'#c9ced5',.85,.24),disc:S('#8d9299',.9,.36),cal:S(cfg.cal||'#d8232a',.1,.35),nut:S('#3a3e45',.7,.4),stripe:new T.MeshPhysicalMaterial({color:cfg.stripeC||'#fff',roughness:.35,clearcoat:f[2],side:2}),
      plate:S('#ffffff',0,.5,{map:plate}),number:S('#ffffff',0,.5,{map:num,transparent:true,alphaTest:.4})};
  }
  /* the same for the cars made in Blender: they carry their own shading, and their surfaces are solid, so each has one side only */
  const SHINE={paint:.85,stripe:.85,number:.6,carbon:.42,dark:.12,well:.08,black:.4,mesh:.35,tyre:.35,wall:.35,bezel:.7,cover:.5,glass:.8,redglass:.8,plate:.6};
  function realMaterials(c,cfg){
    const o=materials(c,cfg),S=(col,metal,rough,x={})=>new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough,vertexColors:true,...x}),lamp=(col,e)=>S(col,0,.3,{emissive:e,emissiveIntensity:1}),tone=['#10161e','#07090c','#3a2716','#132c47'][cfg.tint||0],p=o.paint,f=FIN[cfg.fin]||FIN.gloss,
      M={paint:p,stripe:o.stripe,number:o.number,plate:o.plate,cover:o.cover,mesh:o.mesh,rim:o.rim,cal:o.cal,disc:o.disc,nut:o.nut,black:S('#101216',.1,.4),gloss:S('#07090c',.2,.08),glass:S(tone,.25,.04),carbon:S('#ffffff',.3,.34,{map:tex.carbon}),dark:S('#050607',0,.85),well:S('#08090b',0,.95),bezel:S('#171a20',.6,.22),steel:S('#9aa1aa',1,.3),chrome:S('#e4e8ec',1,.08),accent:S(c.cfg?.rimC||'#d8202a',.35,.3),
        led:lamp('#ffffff','#eef6ff'),bulb:lamp('#ffffff','#f4f8ff'),tail:lamp('#d01a14','#ff1c12'),blue:lamp('#1746c8','#2f7dff'),cream:S('#fff1dc',0,.4),candy:S('#ff7fb2',0,.35),waffle:S('#c98a45',0,.75),amber:S('#d97a12',0,.35,{emissive:'#ff8a00',emissiveIntensity:.35}),redglass:S('#5c0a0a',.1,.1),reflector:S('#c9d0d8',1,.12),seat:S('#8a3b2a',0,.7),tyre:S('#17181b',0,.82),wall:S('#24262a',0,.6)};
    for(const k in o)if(o[k]!==M[k]&&!Object.values(M).includes(o[k]))o[k].dispose();
    for(const n of['stripe','plate','cover','mesh','rim','cal','disc','nut','number'])M[n].vertexColors=n!='cover';for(const n in M)M[n].side=n=='cover'?2:0;
    if(cfg.fin!='chrome'&&cfg.fin!='metal'){for(const q of[p.color,p.userData.two])if(q)for(const k of'rgb')q[k]=Math.pow(q[k],1.14)*1.22;p.metalness=cfg.fin=='pearl'?.12:0;p.roughness=cfg.fin=='matte'?.62:.5;p.specularIntensity=cfg.fin=='matte'?.3:.15}
    p.clearcoatRoughness=.02;return M;
  }
  const mixHex=(a,b)=>{const p=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v*(.35+.65*y[i]/255)*1.2).toString(16).padStart(2,'0')).join('')};
  const SCALED={mesh:22,cross:16,slat:17,carbon:14};
  /* the bare shapes of a car: bodywork, wheels and where the axles are. The island uses these too */
  function shape(c,cfg,lod=1){
    if(Models.ready)return Models.build(c,cfg,lod==1?0:1);
    const bufs={},wheels={},add=(mat,g,layer)=>{
      const set=layer==9?wheels:bufs,b=set[mat]??={p:[],n:[],u:[],i:[],c:[]},R=g.length,C=g[0].length,base=b.p.length/3,N=Array.from({length:R*C},()=>[0,0,0]);
      for(let i=0;i<R-1;i++)for(let j=0;j<C-1;j++){const a=i*C+j,q=a+1,d=a+C,e=d+1,P=k=>g[k/C|0][k%C];
        for(const t of[[a,d,q],[q,d,e]]){const n=cross(sub(P(t[1]),P(t[0])),sub(P(t[2]),P(t[0])));for(const k of t)for(let x=0;x<3;x++)N[k][x]+=n[x];b.i.push(base+t[0],base+t[1],base+t[2])}}
      /* closed rings: share the normal across the seam so no line shows */
      for(let j=0;j<C;j++){const a=g[0][j],z=g[R-1][j];if(R>4&&Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2])<1e-5)for(let x=0;x<3;x++)N[j][x]=N[(R-1)*C+j][x]=N[j][x]+N[(R-1)*C+j][x]}
      const k=SCALED[mat],lu=k?Math.hypot(...sub(g[R-1][0],g[0][0]))*k:1,lv=k?Math.hypot(...sub(g[0][C-1],g[0][0]))*k:1;
      g.forEach((r,i)=>r.forEach((p,j)=>{const n=unit(N[i*C+j]),s=lim((p[1]-.05)/.5,0,1),ao=.5+.5*s*(2-s);b.p.push(p[0],p[1],p[2]);b.n.push(n[0],n[1],n[2]);b.u.push(i/(R-1)*lu,(1-j/(C-1))*lv);b.c.push(ao,ao,ao)}));
    };
    /* loose triangles, for the body once openings have been cut into it */
    add.mesh=(mat,tris)=>{const b=bufs[mat]??={p:[],n:[],u:[],i:[],c:[]};for(const t of tris)for(const k of t){const n=unit(k.n),s=lim((k.p[1]-.05)/.5,0,1),ao=.5+.5*s*(2-s);b.i.push(b.p.length/3);b.p.push(...k.p);b.n.push(...n);b.u.push(0,0);b.c.push(ao,ao,ao)}};
    const info=buildCar(c,cfg,add,lod);return {bufs,wheels,info};
  }
  function make(c,cfg){
    const {bufs,wheels,info}=shape(c,cfg),M=info.real?realMaterials(c,cfg):materials(c,cfg),G=new T.Group(),body=new T.Group(),low=[0,.014,.026][cfg.drop||0];
    const skin=(b,m)=>{const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(b.p,3));q.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));q.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));if(m=='paint'||info.real)q.setAttribute('color',new T.Float32BufferAttribute(b.c,3));return q};
    for(const m in bufs){const q=skin(bufs[m],m);q.setIndex(bufs[m].i);body.add(new T.Mesh(q,M[m]||M.dark))}
    /* the wheels hang on two axles, so that they can turn */
    let far=1e9,near=-1e9;for(const m in wheels)for(let k=2,p=wheels[m].p;k<p.length;k+=3){far=Math.min(far,p[k]);near=Math.max(near,p[k])}
    const mid=(far+near)/2,axles=[0,1].map(a=>{let lo=1e9,hi=-1e9,top=0;for(const m in wheels)for(let k=0,p=wheels[m].p;k<p.length;k+=3)if(p[k+2]>mid==!!a){lo=Math.min(lo,p[k+2]);hi=Math.max(hi,p[k+2]);top=Math.max(top,p[k+1])}const g=new T.Group();g.position.set(0,top/2,(lo+hi)/2);G.add(g);return {g,R:top/2||.33}});
    for(const m in wheels){const b=wheels[m],q=skin(b,m);
      if(m=='cal'){q.setIndex(b.i);G.add(new T.Mesh(q,M[m]||M.dark));continue}
      axles.forEach((x,a)=>{const l=[];for(let k=0;k<b.i.length;k+=3)if(b.p[b.i[k]*3+2]>mid==!!a)l.push(b.i[k],b.i[k+1],b.i[k+2]);if(!l.length)return;const e=a?skin(b,m):q;e.setIndex(l);const o=new T.Mesh(e,M[m]||M.dark);o.position.copy(x.g.position).negate();x.g.add(o)})}
    body.position.y=-low;G.add(body);G.userData={M,L:c.L,W:c.W,H:c.H,info,c,real:info.real,axles,outline:[c.id,info.real||0,cfg.wing,cfg.up?.aer,cfg.rim].join()};return G;
  }
  function drop(G){G.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map&&!Object.values(tex).includes(o.material.map)&&o.material.map.dispose();o.material.dispose()}})}

  /* the car's own outline from above, softened: this is the shadow it stands on. The same for every colour, so the last ones are kept */
  const shades=new Map();
  function shade(G){
    const U=G.userData;if(U.shade)return U.shade;const had=shades.get(U.outline);if(had){shades.delete(U.outline);shades.set(U.outline,had);[U.shadeW,U.shadeL]=had.at;return U.shade=had.t}
    const w=96,h=192,L=G.userData.L,k=3.2,o=new T.OrthographicCamera(-L*.5*w/h*k/2.4,L*.5*w/h*k/2.4,L*.5*k/2.4,-L*.5*k/2.4,.1,20),bg=scene.environment,vis=[shadow.visible,glow.visible],keep=holder.rotation.y,px=holder.position.clone();
    o.position.set(0,10,0);o.up.set(0,0,-1);o.lookAt(0,0,0);shadow.visible=glow.visible=false;holder.rotation.y=0;holder.position.set(0,0,0);fit(w,h);size=[0,0,0];ren.render(scene,o);
    const lost=gone(),one=sheet(w,h,g=>{g.drawImage(cv,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,w,h)});
    const t=canvasTex(w,h,g=>{for(const [r,n,a] of[[2,8,.16],[5,14,.075],[9,18,.04],[14,20,.022]])for(let i=0;i<n;i++){const q=i/n*6.283;g.globalAlpha=a;g.drawImage(one,Math.cos(q)*r,Math.sin(q)*r)}});
    holder.rotation.y=keep;holder.position.copy(px);[shadow.visible,glow.visible]=vis;U.shadeW=L*w/h*k/2.4;U.shadeL=L*k/2.4;if(lost)return t;shades.set(U.outline,{t,at:[U.shadeW,U.shadeL]});if(shades.size>32){const [n,o]=shades.entries().next().value;shades.delete(n);o.t.dispose()}return U.shade=t;
  }
  function stand(G){const t=shade(G);shadow.material.map=t;shadow.material.needsUpdate=true;shadow.scale.set(G.userData.shadeW,G.userData.shadeL,1)}
  function setCar(c,cfg){
    if(!ok)return;const k=c.id+JSON.stringify(cfg);if(k==carKey)return;
    if(car){holder.remove(car);drop(car)}
    car=make(c,cfg);holder.add(car);carKey=k;if(look==='')light('studio');else light(look);stand(car);
    glow.visible=!!cfg.glow;if(cfg.glow){glow.material.color.set(cfg.glow);glow.scale.set(c.W*2.1,c.L*1.5,1)}
  }

  /* ---------- parked on the road in the menus ----------
     view: {W,H, y0,y1 (the band of screen to draw), F,HOR (the road camera), back, y (camera height), mood} */
  let view=null,roll=0;
  function park(v){view=v}
  function enter(d=1){if(!still)roll=d}
  let skip=0;
  function tick(dt){
    if(!ok||!car)return;
    if(!spin.drag){spin.idle+=dt;spin.a+=spin.v*dt;spin.v+=((spin.idle>2.4&&!still?.16:0)-spin.v)*Math.min(1,dt*2.5)}
    const was=roll;roll-=roll*Math.min(1,dt*6.5);if(Math.abs(roll)<.002)roll=0;
    for(const x of car.userData.axles)x.g.rotation.x=(x.g.rotation.x-(SET.v*dt+(roll-was)*7)/x.R)%6.283;
    if(lite&&!spin.drag&&++skip%2&&size[0])return;      /* half the pictures while it only turns by itself */
    const v=view;if(!v)return;const w=Math.max(1,v.W),h=Math.max(1,v.y1-v.y0),d=Math.min(devicePixelRatio||1,[2,2,1.5,1.5,1][ECO]);
    if(size[0]!=w||size[1]!=h||size[2]!=d){fit(w,h,d);size=[w,h,d];cv.style.width=w+'px';cv.style.height=h+'px';cv.style.top=v.y0+'px'}
    if(look!==v.mood)light(v.mood);
    const near=.6,k=near/v.F,pc=stage;pc.projectionMatrix.makePerspective(-(v.cx??w/2)*k,(w-(v.cx??w/2))*k,(v.HOR-v.y0)*k,(v.HOR-v.y1)*k,near,60);pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();pc.position.set(0,v.y,v.back);pc.updateMatrixWorld();
    holder.rotation.y=-spin.a;const r=roll*7;holder.position.set(-Math.sin(-spin.a)*r,0,-Math.cos(-spin.a)*r);holder.updateMatrixWorld(true);
    /* the sky stays where it is while the car turns */
    shadow.material.opacity=MOODS[v.mood]?.dark?.8:1;ren.render(scene,pc);
  }
  let stage=null;const readyStage=()=>stage||(stage=new T.PerspectiveCamera());
  const tick0=dt=>{if(ok)readyStage();tick(dt)};

  /* ---------- pictures for lists, option tiles and small controls ---------- */
  const thumbs=new Map();
  const SHOTS={
    side:{w:300,h:132,a:2.42,t:.2,z:1.12,fit:1},top:{w:64,h:128,top:1},
    rim:{w:150,h:110,a:1.32,t:.06,at:c=>[c.W/2-.05,(c.rf||c.R)+.01,-(c.L/2-c.fo)],d:c=>(c.rf||c.R)*2.75},
    wing:{w:150,h:110,a:.55,t:.24,at:c=>[0,c.H*.72,c.L*.36],d:c=>1.62},
    fin:{w:150,h:110,a:2.35,t:.24,at:c=>[c.W*.32,c.H*.5,-c.L*.24],d:c=>1.5},
    stripe:{w:150,h:110,a:2.62,t:.62,at:c=>[0,c.H*.35,0],d:c=>c.L*.92},
    tint:{w:150,h:110,a:1.7,t:.14,at:c=>[c.W*.3,c.H*.76,-c.L*(c.gh.z[2]-.5)*.6],d:c=>1.42},
    drop:{w:150,h:110,a:1.571,t:.02,at:c=>[c.W/2,(c.rf||c.R)*1.2,-(c.L/2-c.fo)],d:c=>(c.rf||c.R)*3.5}
  };
  function shootAt(c,s){
    const pc=cam;pc.aspect=s.w/s.h;pc.clearViewOffset?.();
    if(s.top){const o=new T.OrthographicCamera(-c.L*.27,c.L*.27,c.L*.54,-c.L*.54,.1,20);o.position.set(0,10,0);o.up.set(0,0,-1);o.lookAt(0,0,0);return o}
    pc.fov=24;const half=Math.tan(pc.fov*Math.PI/360),at=s.at?s.at(c):[0,c.H*.42,0],d=s.d?s.d(c)/(2*half):Math.max((c.L*.5+.35)/(half*pc.aspect),(c.H*.5+.55)/half)*1.02/(s.z||1);
    pc.position.set(at[0]+Math.sin(s.a)*Math.cos(s.t)*d,at[1]+Math.sin(s.t)*d,at[2]+Math.cos(s.a)*Math.cos(s.t)*d);pc.lookAt(...at);pc.updateProjectionMatrix();if(!s.fit)return pc;
    /* moves and scales the picture so that the whole car is in it, whatever its size: from where the corners of the car would be */
    pc.updateMatrixWorld(true);let a=9,b=-9,e=9,f=-9;const v=new T.Vector3;for(const x of[-1,1])for(const y of[0,1])for(const z of[-1,1]){v.set(x*c.W/2,y*c.H,z*c.L/2*(y?.62:1)).project(pc);a=Math.min(a,v.x);b=Math.max(b,v.x);e=Math.min(e,v.y);f=Math.max(f,v.y)}
    const k=Math.min(2.1/(b-a),1.98/(f-e)),m=new T.Matrix4().set(k,0,0,-k*(a+b)/2+.09,0,k,0,-k*(e+f)/2-.1,0,0,1,0,0,0,0,1);pc.projectionMatrix.premultiply(m);pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();return pc;
  }
  function thumb(c,cfg,kind='side',mood='studio'){
    if(!ok)return '';const id=c.id+kind+mood+JSON.stringify(cfg);if(thumbs.has(id))return thumbs.get(id);if(gone())return '';
    const s=SHOTS[kind],old=car,was=look,vis=glow.visible,G=old&&carKey==c.id+JSON.stringify(cfg)?old:make(c,cfg),map=shadow.material.map,sc=shadow.scale.clone(),ry=holder.rotation.y,pos=holder.position.clone();
    if(G!==old){if(old)holder.remove(old);holder.add(G)}
    car=G;glow.visible=false;holder.rotation.y=0;holder.position.set(0,0,0);light(mood);stand(G);shadow.visible=!s.top;shadow.material.opacity=1;holder.updateMatrixWorld(true);
    fit(s.w,s.h);size=[0,0,0];ren.render(scene,shootAt(c,s));cam.updateProjectionMatrix();
    const url=sheet(s.w,s.h,g=>g.drawImage(cv,0,0,s.w,s.h)).toDataURL('image/png');if(thumbs.size>150)thumbs.delete(thumbs.keys().next().value);thumbs.set(id,url);
    if(G!==old){holder.remove(G);drop(G);car=old;if(old)holder.add(old)}
    shadow.visible=true;shadow.material.map=map;shadow.scale.copy(sc);glow.visible=vis;holder.rotation.y=ry;holder.position.copy(pos);if(car)light(was||'studio');return url;
  }
  const hasThumb=(c,cfg,kind='side',mood='studio')=>thumbs.has(c.id+kind+mood+JSON.stringify(cfg));

  /* ---------- photographs for the race ----------
     19 viewing angles for each mood that is needed, lined up exactly with the road camera */
  const BOX={w:2.5,lo:-1,hi:4.6},STEPS=9,RANGE=.42;const ANGLES=[0];for(let i=1;i<=STEPS;i++)ANGLES.push(-i,i);let shots=new Map(),shotKey='',film=null;
  /* v describes the road camera: chase views give {back,y,scale}; the bonnet view gives {hood:1,...} */
  function prepare(c,cfg,v){
    if(!ok)return;setCar(c,cfg);const n=v.hood?0:Math.min(520,Math.ceil(BOX.w*2*v.scale)),k=carKey+JSON.stringify(v)+n;if(k!=shotKey){shots.clear();shotKey=k}
    film={...v,n,L:c.L};
  }
  function snap(n,m,pc,mood,turn){
    fit(n,m);size=[0,0,0];light(mood);const g=glow.visible;shadow.visible=false;glow.visible=false;holder.position.set(0,0,0);holder.rotation.y=turn;holder.updateMatrixWorld(true);
    pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();pc.updateMatrixWorld();ren.render(scene,pc);holder.rotation.y=0;shadow.visible=true;glow.visible=g;
    return sheet(n,m,q=>q.drawImage(cv,0,0));
  }
  const album=mood=>{if(!shots.has(mood))shots.set(mood,new Map());return shots.get(mood)};
  function shoot(i,mood){
    const a=album(mood);if(a.has(i))return a.get(i);if(gone())return null;
    const o=film,n=o.n,m=Math.round(n*(BOX.hi-BOX.lo)/(BOX.w*2)),pc=new T.PerspectiveCamera(),near=.5,k=near/o.back;
    pc.projectionMatrix.makePerspective(-BOX.w*k,BOX.w*k,(BOX.hi-o.y)*k,(BOX.lo-o.y)*k,near,60);pc.position.set(0,o.y,o.back+o.L/2);
    const s=snap(n,m,pc,mood,-(i/STEPS)*RANGE);s.at=i/STEPS*RANGE;a.set(i,s);return s;
  }
  /* the car this very moment, turned and leaning any way: for crashes and photos. One canvas is used over and over */
  let liveCv=null;const livePc=()=>livePc.c||(livePc.c=new T.PerspectiveCamera());
  function live(o){
    if(!ok)return null;setCar(o.c,o.cfg);const B=o.box,n=Math.min(o.most,Math.ceil(B.w*2*o.scale/32)*32),m=Math.round(n*(B.hi-B.lo)/(B.w*2)),near=.4,k=near/o.back,pc=livePc();
    pc.projectionMatrix.makePerspective(-B.w*k,B.w*k,(B.hi-o.y)*k,(B.lo-o.y)*k,near,60);pc.projectionMatrixInverse.copy(pc.projectionMatrix).invert();pc.position.set(0,o.y,o.back+o.c.L/2);pc.updateMatrixWorld();
    fit(n,m);size=[0,0,0];light(o.mood);const g=glow.visible,s=shadow.visible;shadow.visible=glow.visible=false;holder.position.set(0,0,0);holder.rotation.set(0,-o.yaw,o.roll);holder.updateMatrixWorld(true);ren.render(scene,pc);holder.rotation.set(0,0,0);shadow.visible=s;glow.visible=g;
    if(!liveCv)liveCv=document.createElement('canvas');if(liveCv.width!=n||liveCv.height!=m){liveCv.width=n;liveCv.height=m}const q=liveCv.getContext('2d');q.globalCompositeOperation='copy';q.drawImage(cv,0,0);return liveCv;
  }
  /* the view over your own bonnet, matching the road below the horizon */
  function hood(mood){
    const o=film;if(!ok||!o||!o.hood)return null;const a=album(mood);if(a.has(0))return a.get(0);if(gone())return null;
    const k=o.near/o.F,pc=new T.PerspectiveCamera();pc.projectionMatrix.makePerspective(-o.W/2*k,o.W/2*k,o.up*k,-o.down*k,o.near,40);pc.projectionMatrix.multiply(new T.Matrix4().set(1,0,0,0, 0,1,-o.tilt,-o.tilt*o.dist, 0,0,1,0, 0,0,0,1));pc.position.set(0,o.y,-(o.L/2-o.dist));
    const s=snap(Math.round(o.W*o.sharp),Math.round((o.up+o.down)*o.sharp),pc,mood,0);a.set(0,s);return s;
  }
  /* does one small job, if any is left: builds a mood's reflections, or takes one missing photograph.
     The first mood is the one on screen; the others are only needed soon, so they are taken at a gentler pace */
  let beat=0;
  function bakeNext(moods){
    if(!ok||!film||gone())return false;beat++;for(const k of[...shots.keys()])if(!moods.includes(k))shots.delete(k);
    for(const mood of moods){
      const a=album(mood),want=film.hood?[0]:ANGLES,miss=want.find(i=>!a.has(i));if(miss===undefined)continue;if(mood!==moods[0]&&beat%4)return false;
      if(!rooms.has(mood)){plans.has(mood)?room(mood):plans.set(mood,plan(mood));return true}film.hood?hood(mood):shoot(miss,mood);return true}
    return false;
  }
  /* the car's bare outline, laid over a photograph to darken it under storm clouds */
  const flats=new Map();
  function flat(angle){if(!ok||!film||film.hood)return null;const i=step(angle),mood=[...shots.keys()][0];if(mood===undefined)return null;if(flats.key!=shotKey){flats.clear();flats.key=shotKey}if(!flats.has(i)){const s=shoot(i,mood);if(!s)return null;const f=sheet(s.width,s.height,q=>{q.drawImage(s,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#121a2e';q.fillRect(0,0,s.width,s.height)});f.at=s.at;flats.set(i,f)}return flats.get(i)}
  const step=a=>Math.round(lim(a/RANGE,-1,1)*STEPS),
    /* slower phones show the nearest photograph that is ready instead of stopping to take one */
    shot=(angle,mood)=>{if(!ok||!film||film.hood)return null;const i=step(angle),a=album(mood);if((lite||ECO)&&!a.has(i)&&a.size){let b=null;for(const k of a.keys())if(b===null||Math.abs(k-i)<Math.abs(b-i))b=k;return a.get(b)}return shoot(i,mood)};

  function drag(node){
    let x=0,y=0;node.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input'))return;spin.drag=true;x=e.clientX;y=e.clientY;try{node.setPointerCapture(e.pointerId)}catch{}});
    node.addEventListener('pointermove',e=>{if(!spin.drag)return;const d=(e.clientX-x)*.011;spin.a-=d;spin.v=-d*22;x=e.clientX;y=e.clientY;spin.idle=0});
    for(const t of['pointerup','pointercancel'])node.addEventListener(t,()=>{spin.drag=false;spin.idle=0;spin.v=lim(spin.v,-3,3)});
  }
  return {init,shape,setCar,tick:tick0,park,enter,thumb,hasThumb,gone,prepare,shot,live,flat,hood,bakeNext,drag,spin,BOX,light,get ok(){return ok}};
})();
