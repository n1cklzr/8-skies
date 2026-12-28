/* THE ISLAND: an open world, alone or with friends. How it looks comes from the workshop (land.js); here are the driving, the cars, the camera and the screen.
   It is the same island on every phone, so nothing about it has to be sent. x is east, z is south, metres. */
'use strict';
const Island=(()=>{
  const SEA=0,TAU=Math.PI*2,roads=Land.roads,roadsNear=Land.roadsNear,regionAt=Land.region,HUB=w=>Land.data.hubs[w];
  let T=null,ren=null,scene=null,cam=null,canvas=null,on=false,ready=false,box=null,map=null,mapCtx=null,coinsMesh=null,planned=false;
  const lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  const rnd=(x,z,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
  /* everybody looks for their places on the new land once */
  function survey(){if(planned)return;planned=true;const land={roads,by:Land.by,regionAt,roadsNear,rnd,ground:Land.ground,hubs:Land.data.hubs,spots:Land.data.spots};Tricks.plan(land);Traffic.plan(land);Homes.plan(land);Fun.plan(land)}

  /* ================= WRITING SHAPES ================= */
  /* what a corner is made of: place, direction, colour, and what kind of surface (0 plain, 1 glowing, 2 windows, 3 road, 4 shiny, 5 tail light) with two numbers */
  const hexed=new Map(),rgb=c=>{if(typeof c!='string')return c;let v=hexed.get(c);if(!v)hexed.set(c,v=hex(c));return v};
  function Shape(cap=4096){
    let P=new Float32Array(cap*3),N=new Int8Array(cap*4),C=new Uint8Array(cap*4),A=new Float32Array(cap*3),n=0;
    const grow=()=>{const f=(a,K)=>{const b=new K(a.length*2);b.set(a);return b};P=f(P,Float32Array);N=f(N,Int8Array);C=f(C,Uint8Array);A=f(A,Float32Array)};
    const put=(x,y,z,nx,ny,nz,c,k,u,v)=>{if((n+1)*3>P.length)grow();const i=n*3,j=n*4;P[i]=x;P[i+1]=y;P[i+2]=z;N[j]=nx*127;N[j+1]=ny*127;N[j+2]=nz*127;C[j]=c[0];C[j+1]=c[1];C[j+2]=c[2];C[j+3]=255;A[i]=k;A[i+1]=u;A[i+2]=v;n++};
    const S={put,k:0,
      tri(a,b,c,col,uv){col=rgb(col);const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.sqrt(x*x+y*y+z*z)||1;x/=l;y/=l;z/=l;const k=S.k;put(a[0],a[1],a[2],x,y,z,col,k,uv?uv[0]:0,uv?uv[1]:0);put(b[0],b[1],b[2],x,y,z,col,k,uv?uv[2]:0,uv?uv[3]:0);put(c[0],c[1],c[2],x,y,z,col,k,uv?uv[4]:0,uv?uv[5]:0)},
      quad(a,b,c,d,col,uv){S.tri(a,b,c,col,uv&&[uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]]);S.tri(a,c,d,col,uv&&[uv[0],uv[1],uv[4],uv[5],uv[6],uv[7]])},
      /* a box standing on y. o: yaw, roof colour, bays (windows), top (scale of the upper face) */
      box(x,y,z,w,h,d,col,o={}){
        const c=cos(o.yaw||0),s=sin(o.yaw||0),t=o.top??1,p=(a,b,e)=>{const k=b?t:1,X=a*w/2*k,Z=e*d/2*k;return [x+X*c+Z*s,y+(b?h:0),z-X*s+Z*c]};
        const f=[[-1,1],[1,1],[1,-1],[-1,-1]],was=S.k;
        for(let i=0;i<4;i++){const a=f[i],b=f[(i+1)%4],L=i%2?d:w;let uv=null;if(o.bays){S.k=o.shops?2.2:2;const m=max(1,round(L/o.bays)),q=max(1,round(h/(o.floor||3.6)));uv=[0,0,m,0,m,q,0,q]}S.quad(p(a[0],0,a[1]),p(b[0],0,b[1]),p(b[0],1,b[1]),p(a[0],1,a[1]),col,uv);S.k=was}
        if(t>0)S.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),o.roof||col);
      },
      /* a round post or cone: r at the foot, r2 at the top */
      cone(x,y,z,r,r2,h,m,col,lean=0){for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,q=(e,k,t)=>[x+cos(e)*k+(t?lean:0),y+(t?h:0),z+sin(e)*k];if(r2>.01)S.quad(q(b,r,0),q(a,r,0),q(a,r2,1),q(b,r2,1),col);else S.tri(q(b,r,0),q(a,r,0),[x+lean,y+h,z],col);if(r2>.3)S.tri([x+lean,y+h,z],q(b,r2,1),q(a,r2,1),col)}},
      /* a lump: a rough ball with flat sides */
      ball(x,y,z,r,sq,col,col2,m=6){const R=[[-.55,.8],[.25,1],[.8,.6]],q=(i,k)=>{const a=(i+k*.5)/m*TAU;return [x+cos(a)*r*R[k][1],y+r*sq*R[k][0],z+sin(a)*r*R[k][1]]};for(let i=0;i<m;i++){for(let k=0;k<2;k++)S.quad(q(i+1,k),q(i,k),q(i,k+1),q(i+1,k+1),k?col:col2||col);S.tri(q(i+1,2),q(i,2),[x,y+r*sq,z],col)}},
      get n(){return n},
      done(ox=0,oy=0,oz=0,rad=0,idx=null){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P.slice(0,n*3),3));g.setAttribute('normal',new T.BufferAttribute(N.slice(0,n*4),4,true));g.setAttribute('color',new T.BufferAttribute(C.slice(0,n*4),4,true));g.setAttribute('aux',new T.BufferAttribute(A.slice(0,n*3),3));if(idx)g.setIndex(idx);if(rad)g.boundingSphere=new T.Sphere(new T.Vector3(ox,oy,oz),rad);else g.computeBoundingSphere();return g},
      clear(){n=0;S.k=0}};
    return S;
  }

  /* ================= DRAWING ================= */
  /* cars, coins and small things. The first number of a corner says what it is: 0 plain, 1 glowing, 4 shiny, 5 a tail light, 6 paint with a pattern. Light and shade are those of the land */
  function surface(own={}){
    const pat=!!own.patM;
    return new T.ShaderMaterial({defines:{SHADOW:Air.SHADOW,...(pat?{PAT:1}:{})},uniforms:{...Air.U,stop:{value:0},...own},side:own.two?2:0,vertexShader:`attribute vec4 color;attribute vec3 aux;varying vec3 c,n,w,a;
#ifdef PAT
varying vec3 q,qn;
#endif
void main(){
#ifdef PAT
q=position;qn=normal;
#endif
c=color.rgb;a=aux;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`precision highp float;varying vec3 c,n,w,a;uniform float stop,cave;uniform sampler2D shadeT;uniform vec4 picR;${Air.SKY}${Air.FOG}${Air.LIGHT}
#ifdef PAT
varying vec3 q,qn;uniform sampler2D patM;uniform vec3 patC;uniform vec2 patS;uniform float patK;${Pattern.GLSL}
#endif
        void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 b=c;float k=floor(a.x+.05);bool room=k==7.;if(room)k=4.;
#ifdef PAT
if(k==6.){b=mix(b,patC*a.z,texture2D(patM,onCar(q,normalize(qn),patS)).r*patK);k=4.;}
#endif
          vec4 bk=bakeAt(w.xz);float sh=texture2D(shadeT,(w.xz-picR.xy)*picR.z).r*sunny(w,N,bk.a)*(1.-cave);
          vec3 L=mix(gnd,amb,.5+.5*N.y)+bk.rgb*(.62+.38*N.y)*.85;L=mix(L,vec3(1.,.86,.64)*(.50+.26*N.y),cave);L+=sun*max(0.,dot(N,sunD))*sh;
          vec3 o=b*L;
          if(k==1.)o=c*(.92+.25*night);
          if(k==4.){vec3 v=normalize(eye-w);vec3 r=reflect(-v,N);float f=.05+.55*pow(1.-max(0.,dot(v,N)),3.);f=max(f,a.y);vec3 s=r.y>0.?skyAt(r):mix(low,gnd*.5,min(1.,-r.y*4.));s=mix(s,vec3(.66,.54,.38)*(.55+.45*step(.9,fract(w.z*.11+r.y))),cave);o=mix(o,s,f)+min(vec3(1.),sunC)*pow(max(0.,dot(r,sunD)),70.)*.55*(.25+.75*sh)*(1.-cave);}
          if(room)o=mix(o,vec3(1.,.90,.68),night*.8);      /* windows of a bus: light inside at night */
          if(k==5.)o=c*(.5+.5*night)+vec3(1.,.08,.04)*stop*.7+c*night*.4;
          if(k!=1.)o+=beam(w,b);
          gl_FragColor=vec4(fogged(o,w),1.);}`});
  }

  /* ================= CARS ================= */
  const KIND4={gloss:.3,steel:.5,bezel:.2,reflector:.6,accent:.1,redglass:.12,paint:.0,glass:.12,glassF:.12,glassR:.12,glassS:.12,black:.08,chrome:.42,rim:.25,disc:.3,pipe:.14,lens:.2,stripe:.0,carbon:.08},COLS={gloss:'#0b0d11',well:'#08090b',steel:'#9aa1aa',bezel:'#171a20',reflector:'#c9d0d8',accent:'#d8202a',redglass:'#5c0a0a',led:'#ffffff',bulb:'#f4f8ff',glass:'#1b2632',glassF:'#1b2632',glassR:'#1b2632',glassS:'#1b2632',black:'#0e0f12',dark:'#191b1f',trim:'#101114',gap:'#07080a',hole:'#040405',chrome:'#b4bac2',pipe:'#83888f',carbon:'#1d1f24',mesh:'#1a1c20',slat:'#4a4f57',cross:'#4a4f57',slot:'#26292f',lens:'#2a313b',tail:'#d8221a',blue:'#2f7dff',cream:'#fff1dc',candy:'#ff7fb2',waffle:'#c98a45',red:'#c8201c',amber:'#d97a12',seat:'#8a3b2a',tyre:'#17181b',white:'#eef0f2',lit:'#22303f',sign:'#ffc14a',wall:'#26282c',disc:'#8d9299',nut:'#3a3e45',plate:'#f3f3ec',head:'#fff8e8',beam:'#fffaf0',drl:'#ffffff'};
  /* the game that is being played with friends, if any, and how it wants somebody's car to look */
  const act=()=>Flag.on?Flag:Party.on?Party:Chase,worn=id=>act().on&&act().coat(id);
  /* a police car is the same car in other colours, dark with white doors, and with lights on the roof. Painted over, not built again */
  const DOORS=[246,248,250],ENDS=[30,35,45];
  function dress(o,as){
    as=as||false;const key=as===true?'cop':as?as.join():'';if(!o||(o.worn||'')==key)return;o.worn=key;const cop=as===true;const g=o.body.geometry.attributes,l=o.coat;
    for(let i=0;i<l.length;i+=7){const v=l[i],k=l[i+1],c=cop?l[i+2]?DOORS:ENDS:as?as:[l[i+3],l[i+4],l[i+5]];g.color.setXYZ(v,c[0]*k/255,c[1]*k/255,c[2]*k/255);g.aux.setY(v,cop?.07:l[i+6])}
    g.color.needsUpdate=g.aux.needsUpdate=true;if(o.m.uniforms.patK)o.m.uniforms.patK.value=as?0:1;
    if(cop&&!o.bar){const B=Shape(256),top=new T.Group(),at=o.c.id=='brezza'?-(o.c.gh.z[2]-.5)*o.c.L:0,P=g.position,hi=(()=>{let y=.6;for(let i=0;i<P.count;i++)if(abs(P.getX(i))<.6&&abs(P.getZ(i)-at)<.4)y=max(y,P.getY(i));return y})();top.position.set(0,hi-o.c.H+.03,at);B.box(0,o.c.H-.03,0,1.16,.07,.34,'#17191d');top.add(new T.Mesh(B.done(),o.m));o.bar=['#ff2b2b','#2f7dff'].map((k,i)=>{const g=new T.Group(),x=i?.31:-.31,l=new T.Mesh(new T.BoxGeometry(.52,.17,.32),glowMat(k,0));l.position.set(x,o.c.H+.1,0);const s=new T.Sprite(glowMat(k,1));s.position.set(x*1.6,o.c.H+.25,0);g.add(l,s);top.add(g);return g});o.roof=top;o.hull.add(top)}
    else if(!cop&&o.bar){o.hull.remove(o.roof);o.roof.traverse(e=>e.isMesh&&e.geometry.dispose());o.bar=o.roof=null}
  }
  function carMesh(id,cfg,lod){
    /* nobody but the police looks like the police in a game of cops and robbers */
    const c=typeof id=='object'?id:Net.game.kind=='cops'&&CAR[id].cop?CAR[CAR[id].body]:CAR[id],sh=Studio.shape(c,{...cfg,seam:1},lod),S=Shape(8192),group=new T.Group(),tilt=new T.Group(),hull=new T.Group(),pat=Pattern.has(cfg.pat)&&sh.info.real&&!c.cop,m=surface(pat?{patM:{value:Pattern.texture(T,cfg.pat,'island')},patC:{value:new T.Color(...rgb(cfg.patC||'#17191d').map(v=>v/255))},patS:{value:new T.Vector2(c.W/2,c.L)},patK:{value:1}}:{}),wheels=[],coat=[];group.add(tilt);tilt.add(hull);
    const col=k=>k=='paint'?cfg.paint:k=='stripe'?cfg.stripeC:k=='rim'?cfg.rimC||'#c9ced5':k=='cal'?cfg.cal||'#d8232a':COLS[k]||'#222428',type=k=>k=='tail'?5:k=='lit'?7:k=='sign'||k=='blue'||k=='led'||k=='bulb'||k=='head'||k=='beam'||k=='drl'?1:k=='paint'&&pat?6:k in KIND4?4:0;
    const pour=(set,at)=>{S.clear();const idx=[];for(const k in set){if(k=='cover'||k=='number')continue;const b=set[k],q=rgb(col(k)),t=type(k),f=k=='paint'?(cfg.fin=='chrome'?.75:cfg.fin=='matte'?0:cfg.fin=='metal'?.12:.07):KIND4[k]||0;const map=new Map(),N=b.p.length/3;for(let i=0;i<b.i.length;i+=3){if(at&&!at(b.p[b.i[i]*3],b.p[b.i[i]*3+2]))continue;for(let e=0;e<3;e++){const v=b.i[i+e];let w=map.get(v);if(w===undefined){w=S.n;map.set(v,w);const o=k=='paint'||sh.info.real&&t!=1&&t!=5?b.c?.[v*3]??1:1;if(!at&&(k=='paint'||k=='stripe'))coat.push(w,o,abs(b.p[b.i[i]*3+2]+b.p[b.i[i+1]*3+2]+b.p[b.i[i+2]*3+2])<c.L*.6?1:0,...q,f);S.put(b.p[v*3],b.p[v*3+1],b.p[v*3+2],b.n[v*3],b.n[v*3+1],b.n[v*3+2],o<1?[q[0]*o,q[1]*o,q[2]*o]:q,t,f,t==6?o:0);map.set(v,w)}idx.push(w)}}}return idx};
    const two=m;two.side=2;const add=(set,at)=>{const idx=pour(set,at);if(!idx.length)return null;return new T.Mesh(S.done(0,0,0,0,idx),two)};
    const body=add(sh.bufs);hull.add(body);
    const zf=-sh.info.zF,zr=-sh.info.zR,mids=(zf+zr)/2,has=Object.keys(sh.wheels).length;
    for(const [sx,front] of[[-1,1],[1,1],[-1,0],[1,0]]){
      const R=front?sh.info.RF:sh.info.R,X=sx*(c.W/2-c.tw/2),Z=front?zf:zr,turn=new T.Group(),spin=new T.Group();turn.position.set(has?0:X,R,Z);
      let w;if(has){w=add(sh.wheels,(x,z)=>x*sx>0&&(z<mids)==!!front);w.position.set(0,-R,-Z)}
      else{S.clear();S.k=0;const q=14,t=c.tw/2;for(let i=0;i<q;i++){const a=i/q*TAU,b=(i+1)/q*TAU,p=(e,r,x)=>[x,cos(e)*r,sin(e)*r];S.quad(p(a,R,-t),p(b,R,-t),p(b,R,t),p(a,R,t),'#17181b');for(const e of[-1,1]){S.tri([e*t,0,0],p(a,R,e*t),p(b,R,e*t),'#1c1d21');if(i%3)S.tri([e*(t+.012),0,0],p(a,R*.68,e*(t+.012)),p(b,R*.68,e*(t+.012)),cfg.rimC||'#c9ced5')}}w=new T.Mesh(S.done(),two)}
      spin.add(w);turn.add(spin);tilt.add(turn);wheels.push({turn,spin,R,front});
    }
    const shade=new T.Mesh(new T.PlaneGeometry(c.W*2.06,c.L*1.36),shadeMat());shade.rotation.x=-Math.PI/2;shade.position.y=.09;shade.renderOrder=1;tilt.add(shade);
    const S2=Shape(256);S2.k=1;const EX=sh.info.ex?.length?sh.info.ex:[[.42,.64,.06]],EY=EX[0][1];for(const [x,y,r] of EX)for(const e of x>.02?[-x,x]:[0]){const w=max(.09,r*1.6);S2.cone(e,-.05,EY-y,w,0,1,6,'#8fd0ff');S2.cone(e,-.05,EY-y,w*.6,0,.7,5,'#ffffff')}const fire=new T.Mesh(S2.done(),two);fire.rotation.x=Math.PI/2;fire.position.set(0,EY,c.L/2);fire.visible=false;hull.add(fire);
    scene.add(group);return {group,tilt,hull,ride:[0,0,0,0,0,0],ac:0,wheels,fire,m,c,body,coat,bar:null,roll:0,pitch:0,spin:0};
  }
  /* a car in one piece with white paint, for many of the same kind at once. lev 1: from close by, 2: from a distance, with simple wheels */
  function plain(id,lev=1){
    if(!Models.ready)return null;const c=Object.values(LORRY).find(q=>q.id==id)||CAR[id],sh=Models.build(c,newCfg(c),lev),S=Shape(8192),idx=[],own=k=>!c.cop&&(k=='paint'||k=='stripe'),col=k=>own(k)?'#ffffff':k=='paint'?'#20252e':k=='stripe'?'#f1f4f7':k=='rim'?'#c9ced5':COLS[k]||'#222428';
    for(const set of lev>1?[sh.bufs]:[sh.bufs,sh.wheels])for(const k in set){if(k=='cover'||k=='number')continue;const b=set[k],q=rgb(col(k)),w=own(k),t=k=='tail'?5:k=='lit'?7:['blue','led','bulb','head','beam','drl','sign'].includes(k)?1:w||k=='paint'||k=='stripe'||k in KIND4?4:0,f=k=='paint'||k=='stripe'?.07:KIND4[k]||0,o0=S.n;for(let v=0;v<b.p.length/3;v++){const o=t!=1&&t!=5?b.c?.[v*3]??1:1;S.put(b.p[v*3],b.p[v*3+1],b.p[v*3+2],b.n[v*3],b.n[v*3+1],b.n[v*3+2],[q[0]*o,q[1]*o,q[2]*o],t,f,w?1:0)}for(const i of b.i)idx.push(o0+i)}
    if(lev>1&&!Object.keys(sh.bufs).includes('tyre'))for(const [z,r] of[[-sh.info.zF,sh.info.RF],[-sh.info.zR,sh.info.R]])for(const e of[-1,1]){const x=e*(c.W/2-.02),n=9,p=(a,k,X)=>[X,r+cos(a)*r*k,z+sin(a)*r*k];
      const face=(k,X,q)=>{for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,o=S.n,l=e>0?[[X,r,z],p(b,k,X),p(a,k,X)]:[[X,r,z],p(a,k,X),p(b,k,X)];for(const v of l)S.put(...v,e,0,0,q,0,0,0);idx.push(o,o+1,o+2)}};face(1,x,[23,24,27]);face(.62,x+e*.012,[150,156,164]);
      for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,o=S.n,l=e>0?[p(b,1,x),p(a,1,x),p(a,1,x-.24),p(b,1,x-.24)]:[p(a,1,x),p(b,1,x),p(b,1,x+.24),p(a,1,x+.24)];for(const v of l)S.put(...v,0,cos(a),sin(a),[15,16,19],0,0,0);idx.push(o,o+1,o+2,o,o+2,o+3)}}
    return S.done(0,0,0,0,idx);
  }
  /* the lights on a police car: a lamp, and the glow around it */
  const glows={};function glowMat(k,halo){const n=k+halo;if(glows[n])return glows[n];if(!halo)return glows[n]=new T.MeshBasicMaterial({color:k});
    const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,k);r.addColorStop(.25,k+'99');r.addColorStop(1,k+'00');q.fillStyle=r;q.fillRect(0,0,64,64);return glows[n]=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})}
  let shadeM=null;const shadeMat=()=>shadeM||=new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    /* uneven ground beside the car must not cut the shadow off, so it counts as a bit nearer than it is */
    onBeforeCompile:s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 near9=projectionMatrix*(mvPosition+vec4(normalize(-mvPosition.xyz)*.3,0.));gl_Position.z=near9.z/near9.w*gl_Position.w;')},map:(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const q=c.getContext('2d');q.shadowColor='rgba(8,8,18,.85)';q.shadowBlur=10;q.shadowOffsetX=500;q.fillStyle='#000';q.beginPath();q.roundRect?q.roundRect(-486,15,36,98,10):q.rect(-486,15,36,98);q.fill();return new T.CanvasTexture(c)})()});
  /* cars that turn up by surprise (police, a gold car, rivals) are built once and used again, because building one takes a slow phone a moment.
     Two of the same kind share their shapes */
  const garage=new Map();let idle=[];
  function hire(id,cfg,cop){
    const key=JSON.stringify([id.id||id,cfg,!!cop]),i=idle.findIndex(o=>o.key==key);let o;
    if(i>=0){o=idle.splice(i,1)[0];scene.add(o.group)}else if(garage.has(key))o=twin(garage.get(key));else{o=carMesh(id,cfg,0);if(cop)dress(o,true);garage.set(key,o)}
    o.key=key;o.pitch=o.roll=o.spin=o.ac=0;o.ride.fill(0);o.v0=o.w0=null;o.flew=false;o.fire.visible=false;o.hull.rotation.set(0,0,0);o.hull.position.y=0;o.group.visible=true;return o;
  }
  function twin(a){
    const g=a.group.clone(),from=[],to=[];a.group.traverse(e=>from.push(e));g.traverse(e=>to.push(e));const m=e=>e&&to[from.indexOf(e)];scene.add(g);
    return {...a,group:g,tilt:m(a.tilt),hull:m(a.hull),fire:m(a.fire),body:m(a.body),roof:m(a.roof),bar:a.bar&&a.bar.map(m),ride:[0,0,0,0,0,0],wheels:a.wheels.map(w=>({...w,turn:m(w.turn),spin:m(w.spin)}))};
  }
  function dropCar(o){scene.remove(o.group);if(o.key){idle.push(o);return}o.group.traverse(e=>e.isMesh&&e.geometry.dispose());o.m.dispose();if(o.tag){o.tag.material.map.dispose();o.tag.material.dispose()}}
  /* the plate over a friend's car. In team games its stripe has the colour of the team */
  const hueOf=id=>act().on?act().tint(id):PCOL[id],wipe=s=>{s.removeFromParent();s.material.map.dispose();s.material.dispose()};
  function tagUp(p,o){const hue=hueOf(p.id);if(p.tag?.hue==hue)return;if(p.tag)wipe(p.tag);p.tag=nameTag(o,hue);p.tag.hue=hue;p.car.group.add(p.tag);p.tag.position.y=p.car.c.H+1.1}
  function nameTag(p,hue){
    const c=document.createElement('canvas');c.width=256;c.height=64;const q=c.getContext('2d');q.font='900 34px Overpass,sans-serif';const k=p.crew?40:0,w=min(248,q.measureText(p.name).width+48+k);q.fillStyle='#14171c';q.beginPath();q.roundRect(128-w/2,6,w,52,10);q.fill();q.fillStyle='#fbfaf6';q.beginPath();q.roundRect(132-w/2,10,w-8,44,7);q.fill();q.fillStyle=hue;q.fillRect(132-w/2,10,14,44);q.fillStyle='#14171c';q.textAlign='center';q.textBaseline='middle';q.fillText(p.name,135+k/2,35,w-34-k);if(k)Crest.on(q,p.crew.l,150-w/2,14,36);
    const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));s.renderOrder=20;return s;
  }

  /* ================= DRIVING ================= */
  let me=null,pals=new Map(),input={},view=0,shakeT=0,clock=0,CD=null,honkT=0,earned=0,menuOpen=false,place=-1,beatN=0;
  /* what is under a wheel: the highest floor that is not above the car */
  const floorAt=(x,z,y=1e9)=>Party.here?{y:Party.floor(x,z,y)??-30,road:true,f:null}:Land.under(x,z,y);
  /* how fast a car is and how well it holds on grass, sand, rock, snow and ice, and on a dirt road. Big wheels mind it less */
  const SOIL=[[.76,4.4],[.66,3.7],[.78,4.8],[.72,2.9],[.88,1.05]],DIRT=[.92,5.1],ROUGH={mesa:.75,fjell:.55,jotunn:.5,monster:1,regent:.2};
  function place1(x,z,yaw,y=1e9){me.x=x;me.z=z;me.yaw=yaw;me.vx=me.vz=me.vy=0;me.y=floorAt(x,z,y).y;me.air=false;me.cy=null;me.gy=null;me.drift=me.wall=null;look.k=1;Tricks.land(me,false)}
  /* puts you on the nearest road, pointing along it */
  function toRoad(x=me.x,z=me.z,side=1){let b=null,d=1e18;for(const r of roads){if(r.kind=='runway')continue;for(let i=1;i<r.x.length-1;i+=2){const q=(r.x[i]-x)**2+(r.z[i]-z)**2;if(q<d){d=q;b=[r,i]}}}const [r,i]=b,o=sign(side)*min(3.8,r.w/4);place1(r.x[i]-r.tz[i]*o,r.z[i]+r.tx[i]*o,Math.atan2(-r.tx[i],-r.tz[i]),r.y[i]+1)}
  /* somebody who is stuck, or far off the course of a race, gets a button that puts the car back on the road. On a keyboard: R */
  let jam=0;const putBack=()=>{if(!me||Party.here||posed||menuOpen)return;jam=0;if(!Dash.reset())toRoad();jump();Sound.whoosh?.()};
  function stranded(dt){const e=$('fback');if(!e)return;const still=Math.hypot(me.vx,me.vz)<1.6,push=input.gas||input.nos||input.brake;jam=Party.here||Dash.frozen||Fun.frozen?0:still&&push&&!me.air?jam+dt:still?jam:max(0,jam-dt*3);const show=jam>1.8||Dash.astray>3;if(e.hidden==show)e.hidden=!show}
  const touch=(a,b)=>hit([a,b]);
  /* a lamp or a bench gives way if you are fast enough, a cone always */
  function gives(i,o){
    const s=o.soft,v=Math.hypot(me.vx,me.vz);if(v<3+s*7&&s>.06)return false;const k=1-s*.1;me.vx*=k;me.vz*=k;me.v*=k;
    if(!Tricks.smash(i,s,v))Land.knock(i,me.vx,me.vz,v);if(clock-(gives.t||0)>.05){gives.t=clock;Sound.knock(s>.5)}if(s>.5){shakeT=max(shakeT,.16);buzz(18)}return true;
  }
  function drive(dt){
    if(me.loose>0)me.loose-=dt;const g=floorAt(me.x,me.z,me.y+.4),sn=-sin(me.yaw),cs=-cos(me.yaw);let f=me.vx*sn+me.vz*cs,s=me.vx*-cs+me.vz*sn;      /* forward and sideways speed */
    const steerTo=clamp((input.right?1:0)-(input.left?1:0)+(Save.set.steer=='tilt'&&tilt.on?tilt.s*1.2:0),-1,1)*Save.set.sens;me.steer+=(clamp(steerTo,-1.4,1.4)-me.steer)*min(1,dt*(steerTo&&steerTo*me.steer>=0?7:11));
    const firm=!me.air,road=g.road,lake=Party.here?SEA-9:max(SEA,Land.wet(me.x,me.z)),wade=firm&&me.y<lake-.12,tough=ROUGH[MINE.id]||0,soil=road?null:g.dirt?DIRT:SOIL[Land.feel(me.x,me.z)],pull=(soil?lerp(soil[0],1,tough):1)*(wade?.55:1),hold=soil?lerp(soil[1],7.5,tough*.6):7.5;
    me.soil=road?-1:g.dirt?9:Land.feel(me.x,me.z);me.wade=wade;me.cave=!!g.cave;me.deck=g.deck||null;
    me.burn=!!(input.nos&&me.nos>0&&firm&&f>-1);me.nos=clamp(me.nos+(me.burn?-D.drain*.6:.045)*dt,0,1);
    const top=(D.top+(me.burn?D.boost:0))*pull,gas=input.gas||input.nos,acc=(D.acc*(me.burn?1.9:1.15))*(1-clamp(f/top,-.2,1)**2);
    if(firm){
      if(gas)f+=max(0,acc)*dt;else f-=sign(f)*min(abs(f),(2.4+abs(f)*.06)*dt);
      /* the brake stops the car, waits a moment, and only then goes backwards */
      if(input.brake){if(f>.5){f=max(0,f-D.brk*dt);me.rest=.3}else if(me.rest>0){me.rest-=dt;f=0}else f=max(-13,f-9*dt)}else me.rest=0;
      if(f>top&&!me.drift)f-=(f-top)*min(1,dt*(wade?4:1.6));
      /* a tap on the brake in a bend starts a drift: the car keeps its speed and swings sideways until you steer out of it */
      if(!me.drift&&input.brake&&abs(me.steer)>.3&&f>13)me.drift={dir:sign(me.steer),beta:.05,t:0,out:0};
      if(me.drift){
        const o=me.drift,into=me.steer*o.dir;let V=Math.hypot(me.vx,me.vz),way=Math.atan2(-me.vx,-me.vz);o.t+=dt;o.beta+=(clamp(.42+.4*into,.06,.92)-o.beta)*min(1,dt*4.5);o.out=into<-.35||!gas&&abs(me.steer)<.2?o.out+dt:0;
        way-=o.dir*dt*(.62+.44*into)*(road||g.dirt?1:.8)/(1+V/70)*(D.turn||1);const want=top*(me.burn?.98:.8)*(1-.2*o.beta);V+=gas?(want-V)*dt*(V>want?.35:.6):-(3+V*.1)*dt;if(input.brake)V-=13*dt;V=max(0,V);
        let turn=way-o.dir*o.beta-me.yaw;turn=Math.atan2(sin(turn),cos(turn));me.yaw+=turn*min(1,dt*9);const a=way-me.yaw;f=V*cos(a);s=-V*sin(a);me.skid=true;
        if(V<8||o.out>.2){me.nos=min(1,me.nos+min(.35,o.t*.06));me.drift=null}
      }else{
        const grip=hold*(me.loose>0?.12:1);me.skid=abs(s)>4&&f>10;s*=Math.exp(-grip*dt);
        /* against a wall the nose is pushed round until the car slides along it. The wheel decides which way */
        if(me.wall&&clock<me.wall[2]){const [a,b]=me.wall,into=-(sn*a+cs*b),q=cs*a-sn*b;if(into>.06&&(gas||f>3))me.yaw+=(abs(me.steer)>.3?-sign(me.steer):sign(q)||1)*min(2.6,into*(abs(q)<.1?1.4:3.8))*dt}
        const turn=me.steer*clamp(abs(f)/7,0,1)*sign(f||1)*1.75/(1+abs(f)/27)*(.8+D.lat*.022)*(D.turn||1)*(hold<2?.7:1);me.yaw-=turn*dt;const q=turn*dt,k=f*sin(q);s-=k*.55;f=f*cos(q);
      }
      /* hills pull */
      const e=2,up=(floorAt(me.x+sn*e,me.z+cs*e,me.y+1.4).y-floorAt(me.x-sn*e,me.z-cs*e,me.y+1.4).y)/(2*e);f-=clamp(up,-.6,.6)*7*dt;me.up=up;if(!road&&up>.75&&f>0)f*=1-min(1,dt*4);
    }
    const S1=-sin(me.yaw),C1=-cos(me.yaw);me.vx=S1*f-C1*s;me.vz=C1*f+S1*s;me.v=f;
    let nx=me.x+me.vx*dt,nz=me.z+me.vz*dt;
    if(Party.here)[nx,nz]=Party.collide(nx,nz,dt);
    else{
      /* houses, trees and rocks: the car is felt as three circles, so that no corner gets between them. The ramp under you is no wall */
      for(const e of[1.25,0,-1.25]){const p=Land.push(nx+S1*e,nz+C1*e,me.y,1,touch,gives,me.deck?me.deck.s?me.deck:me.deck.i:-1);nx=p[0]-S1*e;nz=p[1]-C1*e}
      for(const p of pals.values()){if(!p.car)continue;const dx=nx-p.x,dz=nz-p.z,d=dx*dx+dz*dz;if(d<4.8&&abs(p.y-me.y)<2.5){const l=Math.sqrt(d)||1,k=2.2-l;nx+=dx/l*k;nz+=dz/l*k;hit([dx/l,dz/l],.5,true)}}
    }
    {const q=Traffic.meet(nx,nz,me,dt);if(q)[nx,nz]=q}
    if(!Party.here){const q=Homes.meet(nx,nz)||Dash.meet(nx,nz)||Fun.meet(nx,nz,me);if(q){const l=Math.hypot(q[0]-nx,q[1]-nz)||1,n=[(q[0]-nx)/l,(q[1]-nz)/l];[nx,nz]=q;hit(n,.5)}}
    let n=floorAt(nx,nz,me.y+(me.air?0:.4));
    /* too steep to drive: a cliff is a wall */
    if(!me.air&&!n.road&&!n.dirt&&!Party.here&&me.gy!=null){const d=Math.hypot(nx-me.x,nz-me.z);if(d>.01&&n.y-me.gy>d*1.2+.03){const e=1.3,a=Land.ground(nx-e,nz)-Land.ground(nx+e,nz),b=Land.ground(nx,nz-e)-Land.ground(nx,nz+e),l=Math.hypot(a,b)||1;nx=me.x;nz=me.z;hit([a/l,b/l],.6);n=floorAt(nx,nz,me.y+.4)}}
    /* the railings of a bridge, but not where another road leaves it */
    if(n.over!=null&&!Party.here){const F=n.f,r=F.r,w=r.w/2-1.1;if(F.d>w){const i=F.i,j=(i+1)%r.x.length,px=lerp(r.x[i],r.x[j],F.t),pz=lerp(r.z[i],r.z[j],F.t),d=F.d;if(!roadsNear(nx,nz).some(q=>q.r!==r&&q.d<q.r.w/2+1)){const dx=(nx-px)/d,dz=(nz-pz)/d;nx=px+dx*w;nz=pz+dz*w;hit([-dx,-dz],.3)}}}
    me.x=nx;me.z=nz;const y=n.y,was=me.gy??y;me.gy=y;if(Party.here&&!me.air&&was-y>3){me.air=true;me.drift=null;me.vy=0;Tricks.land(me,false)}
    if(me.air){if(Party.here)Party.drop(me,dt);me.vy-=21*dt;me.y+=me.vy*dt;if(me.y<=y){if(me.vy<-7){shakeT=.35;Sound.thud()}me.y=y;me.air=false;me.vy=0;Tricks.land(me)}}
    else{const rise=(y-was)/max(dt,.001);if(rise<me.vy-13*dt-1.2&&me.v>15&&me.vy>1.5||me.y-y>1.15&&abs(me.v)>3&&!Party.here){me.air=true;me.drift=null;Tricks.takeOff(me);me.y+=me.vy*dt}else if(n.deck?.ramp&&y>=me.y-.2){/* on a ramp the car follows it exactly, so that a jump is as far as it was fast and not a matter of luck */me.vy=lerp(me.vy,clamp(rise,-30,30),1-Math.exp(-dt*32));me.y=y}else{me.vy=lerp(me.vy,clamp(rise,-30,30),min(1,dt*12));me.y+=(y-me.y)*min(1,dt*24)}}
    if(Party.here){if(me.y<SEA-1.1)Party.splash()}
    else if(me.y<max(SEA,lake)-1.15&&n.over==null){Sound.whoosh?.();Tricks.land(me,false);Tricks.splash?.(me);note('Splash! Back to the road');toRoad();shakeT=.3}
    collect();
  }
  /* the car has run into something that gives way */
  function bang(v){Tricks.hit(v);Jobs.bump(v);if(v<-9)me.drift=null;me.v=me.vx*-sin(me.yaw)+me.vz*-cos(me.yaw);if(v<-3&&clock-honkT>.25){honkT=clock;shakeT=min(.5,-v*.018);Sound.thud();buzz(30)}}
  function hit(n,k=1,soft){const v=me.vx*n[0]+me.vz*n[1];if(v<0){if(!soft)me.wall=[n[0],n[1],clock+.13];Tricks.hit(v);Jobs.bump(v);if(v<-5)me.drift=null;me.vx-=n[0]*v*1.25;me.vz-=n[1]*v*1.25;const sn=-sin(me.yaw),cs=-cos(me.yaw);me.v=me.vx*sn+me.vz*cs;if(v<-5&&clock-honkT>.25){honkT=clock;shakeT=min(.6,-v*.02*k);Sound.thud();buzz(30)}}}

  /* ---- coins lie along the roads and come back after a while ---- */
  const COINS=[],taken=new Map();
  function mint(){if(COINS.length)return;for(const r of roads){const e=r.street?24:46;for(let i=r.id*5%e+4;i<r.x.length-6;i+=e){const side=((i*7+r.id)%3-1)*r.w*.28;for(let k=0;k<5;k++){const q=(i+k)%r.x.length;COINS.push([r.x[q]-r.tz[q]*side,r.y[q]+1,r.z[q]+r.tx[q]*side])}}}}
  let nearCoins=[],coinT=0;
  function collect(){for(const i of nearCoins){const c=COINS[i];if(taken.has(i))continue;if((c[0]-me.x)**2+(c[2]-me.z)**2<7&&abs(c[1]-1-me.y)<3){taken.set(i,clock);earned+=1;me.nos=min(1,me.nos+.04);addCoins(1);Sound.coin(3);put('icoins',num(Save.coins))}}}
  function coinage(){if((coinT-=1)<0){coinT=20;nearCoins=[];for(let i=0;i<COINS.length;i++){const c=COINS[i];if(abs(c[0]-me.x)<260&&abs(c[2]-me.z)<260)nearCoins.push(i)}for(const [i,t] of taken)if(clock-t>150)taken.delete(i)}
    const M=coinage.m||=new T.Matrix4(),q=coinage.q||=new T.Quaternion(),e=coinage.e||=new T.Euler(),p=coinage.p||=new T.Vector3(),o=coinage.o||=new T.Vector3(1,1,1);let n=0;for(const i of nearCoins){if(taken.has(i)||n>=90)continue;const c=COINS[i];e.set(0,clock*2.6+i,0);M.compose(p.set(c[0],c[1]+.15,c[2]),q.setFromEuler(e),o);coinsMesh.setMatrixAt(n++,M)}coinsMesh.count=n;coinsMesh.instanceMatrix.needsUpdate=true}

  /* ---- friends ---- */
  function people(){
    if(!on)return;const l=Net.others;for(const [id,p] of pals)if(!l.some(o=>o.id==id&&o.look==p.look&&o.name==p.name)){Ribbon.drop(p);if(p.car){if(p.tag)p.car.tag=p.tag;dropCar(p.car)}pals.delete(id)}
    for(const o of l)if(!pals.has(o.id))pals.set(o.id,{id:o.id,look:o.look,name:o.name,car:null,x:0,y:0,z:0,yaw:0,v:0,vx:0,vz:0,steer:0,fresh:true});for(const p of pals.values())dress(p.car,worn(p.id));if(menuOpen)menu();
  }
  function crowd(dt){
    for(const p of pals.values()){
      const n=Net.news(p.id),o=Net.who(p.id);if(!o)continue;if(!n){if(p.car)p.car.group.visible=false;continue}
      if(!p.car){if(ready&&crowd.made==beatN)continue;crowd.made=beatN;p.car=carMesh(o.car,o.cfg,!ready&&ECO<2&&pals.size<4?1:0);dress(p.car,worn(p.id));p.tag=null}tagUp(p,o);
      const [x,z,yaw,vx,vz,f,st]=n.d,a=n.age,tx=x+vx*a,tz=z+vz*a,d=Math.hypot(tx-p.x,tz-p.z),k=min(1,dt*7);p.x+=vx*dt;p.z+=vz*dt;
      if(p.fresh||d>35){p.fresh=false;p.x=tx;p.z=tz;p.yaw=yaw;p.y=floorAt(tx,tz,(n.d[7]??1e9)+1.4).y}else{p.x+=(tx-p.x)*k;p.z+=(tz-p.z)*k;let q=yaw-p.yaw;q=Math.atan2(sin(q),cos(q));p.yaw+=q*min(1,dt*10)}
      p.vx=vx;p.vz=vz;p.v=vx*-sin(p.yaw)+vz*-cos(p.yaw);p.steer=st;p.flags=f;p.vy=0;p.air=!!(f&4)&&n.d.length>7;let y=p.air?n.d[7]:floorAt(p.x,p.z,p.y+1.6).y;if(y<p.y-6&&!p.air)y=p.y;p.y+=(y-p.y)*min(1,dt*14);p.far=Math.hypot(p.x-me.x,p.z-me.z);
      p.car.group.visible=p.far<Air.U.far.value;pose(p.car,p,dt);p.car.fire.visible=!!(f&1);p.car.m.uniforms.stop.value=f&2?1:0;const s=clamp(1.2-p.far/900,.55,1)*.12*(cam.aspect<1?1.15:.8);p.tag.scale.set(s*2.6*(p.honk>clock?1.35:1),s*.65*(p.honk>clock?1.35:1),1);p.tag.visible=p.far<700&&!act().hides(p);if(p.say&&p.say.t<clock){p.car.group.remove(p.say.s);p.say.s.material.map.dispose();p.say.s.material.dispose();p.say=null}if(p.say)p.say.s.scale.set(s*3.6,s*.9,1);
    }
  }
  /* stands a car on the ground: nose up on a climb, leaning in a bend */
  function pose(o,p,dt){
    const L=o.c.wb/2,sn=-sin(p.yaw),cs=-cos(p.yaw),air=p.air,H=p.y+(air?0:1),a=floorAt(p.x+sn*L,p.z+cs*L,H).y,b=floorAt(p.x-sn*L,p.z-cs*L,H).y,w=o.c.W/2,l=floorAt(p.x+cs*w,p.z-sn*w,H).y,r=floorAt(p.x-cs*w,p.z+sn*w,H).y,k=min(1,dt*(air?1.5:13)),tip=air&&Party.here?Party.tip(p):null;
    if(tip){const e=min(1,dt*6);o.pitch-=(tip[0]*1.1+o.pitch)*e;o.roll-=(tip[1]*1.1+o.roll)*e}else o.pitch+=((air?clamp(p.vy*.02,-.25,.25):clamp(Math.atan2(a-b,2*L),-.6,.6))-o.pitch)*k;if(!tip)o.roll+=((air?0:clamp(Math.atan2(r-l,2*w),-.5,.5))-o.roll)*k;
    o.group.position.set(p.x,p.y+(air?0:max(0,((a+b)/2-p.y)*.6)),p.z);o.group.rotation.set(0,p.yaw,0);o.tilt.rotation.set(o.pitch,0,o.roll+(o.c.bike?-p.steer*min(1,abs(p.v)/18)*.55:0),'YXZ');const wheel=p.wheel??p.steer;
    /* the body rides on springs: the nose lifts when you pull away and dives when you brake, it leans out of a bend and sinks in after a jump. The wheels stay on the ground */
    if(dt>0&&!o.c.bike){
      const s=o.ride,h=min(dt,.04),spring=(i,to,k,c)=>{s[i+1]+=((to-s[i])*k-s[i+1]*c)*h;s[i]+=s[i+1]*h},turn=o.w0==null?0:Math.atan2(sin(p.yaw-o.w0),cos(p.yaw-o.w0))/dt;
      o.ac+=((o.v0==null||calm?0:clamp((p.v-o.v0)/dt,-32,20))-o.ac)*min(1,dt*10);o.v0=p.v;o.w0=p.yaw;if(o.flew&&!air)s[5]-=min(3.2,abs(o.fell||0)*.22);o.flew=air;if(air)o.fell=p.vy;
      spring(0,clamp(o.ac*.0021,-.055,.032),150,11);spring(2,calm||air?0:clamp(-turn*p.v*.0025,-.078,.078),130,10);spring(4,0,190,11);s[4]=clamp(s[4],-.13,.09);o.hull.rotation.set(s[0],0,s[2]);o.hull.position.y=s[4];
    }
    o.spin-=p.v*dt;for(const q of o.wheels){q.spin.rotation.x=o.spin/q.R;q.turn.rotation.y=q.front?-wheel*.42:0}
  }

  /* ---- the camera ---- */
  const look={yaw:0,d:0,s:0,r:0,k:1};
  const VIEWS=[[7.4,2.7,1.2],[11.5,4.4,1.3],[.2,1.35,1.2]];
  let posed=null;                                        /* set while a photo is being taken: {turn,h,back} */
  function film(dt){
    if(posed){const a=me.yaw+posed.turn,x=me.x+sin(a)*posed.back,z=me.z+cos(a)*posed.back;cam.position.set(x,max(me.y+posed.h,floorAt(x,z,me.y+3).y+.35),z);cam.lookAt(me.x,me.y+.65,me.z);if(cam.fov!=50){cam.fov=50;cam.updateProjectionMatrix()}return}
    const [b,u,t]=VIEWS[view],v=abs(me.v),back=me.v<-2&&input.brake;let q=me.yaw+(me.drift?me.drift.dir*me.drift.beta*.6:0)+(view==2||calm?0:Tricks.swing*.85)-look.yaw;q=Math.atan2(sin(q),cos(q));look.yaw+=q*min(1,dt*(view==2?30:5.5));
    const tall=cam.aspect<1,sn=-sin(look.yaw),cs=-cos(look.yaw);let far=b*(tall?1.12:1)+v*.028+look.s*.5;
    me.cy=me.cy==null?me.y:me.cy+(me.y-me.cy)*min(1,dt*9);const soft=calm||!Save.set.shake?0:1;look.s+=(clamp((me.car?.ac||0)/15,-1,1)*soft-look.s)*min(1,dt*3.5);look.r+=(clamp(q*.16,-.035,.035)*soft-look.r)*min(1,dt*4);
    if(view==2){const h=me.c.H+.12;cam.position.set(me.x+sn*.2,me.y+h,me.z+cs*.2);cam.lookAt(me.x+sn*20,me.y+h-.8+me.pitch0*18,me.z+cs*20)}
    else{
      /* never inside a house: the camera comes closer at once and goes back slowly */
      const free=Party.here?1:Land.free(me.x,me.z,me.cy+u*.7,me.x-sn*far,me.z-cs*far);look.k=free<look.k?max(.2,free):min(free,look.k+dt*.9);far*=look.k;
      const x=me.x-sn*far,z=me.z-cs*far,y=max(me.cy+u*(.55+.45*look.k),floorAt(x,z,Party.here?1e9:me.y+3).y+1.3,Party.here?2.5:-99);cam.position.set(x,y,z);cam.lookAt(me.x+sn*5,me.cy+t+(tall?.7:.3),me.z+cs*5);cam.rotateZ(look.r)}
    if(shakeT>0&&Save.set.shake&&!calm){shakeT=max(0,shakeT-dt);cam.position.x+=(random()-.5)*shakeT;cam.position.y+=(random()-.5)*shakeT}
    const fov=(tall?72:52)+min(14,v*.12)+(me.burn?5:0);if(abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*min(1,dt*4);cam.updateProjectionMatrix()}
  }

  /* ================= THE SCREEN ================= */
  const put=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
  /* in cops and robbers the horn is a gadget */
  const toot=()=>{if(act().tool?.())return;Net.honk();Sound.honk(Save.gear.horn)};
  function screen(){
    box=h('div',{id:'isle'});canvas=h('canvas',{class:'scene','aria-label':'The island'});
    const pedal=(k,cls,ic,t)=>{const b=h('button',{class:cls,'data-i':k,'aria-label':t||{left:'Steer left',right:'Steer right'}[k]},ic?picto(ic):null,h('span',{},t)),off=()=>{input[k]=false;b.classList.remove('on')};b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}input[k]=true;b.classList.add('on');if(k=='horn')toot()});for(const t2 of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t2,off);return b};
    map=h('canvas',{id:'imap',class:'tapok',width:220,height:220,'aria-label':'Open the map',onclick:press(()=>{if(!ready||menuOpen)return;menuOpen=true;menu()})});mapCtx=map.getContext('2d');
    box.append(canvas,h('div',{id:'itop'},h('span',{class:'ipurse'},h('i',{class:'coin'}),h('b',{id:'icoins'},num(Save.coins))),h('div',{class:'row'},h('button',{class:'sq t tapok','aria-label':'Change camera',onclick:press(()=>{view=(view+1)%VIEWS.length;look.yaw=me.yaw})},picto('camera')),solo?null:h('button',{class:'sq t tapok','aria-label':'Quick messages',onclick:press(()=>Talk.open())},picto('chat')),h('button',{class:'sq tapok','aria-label':'Map and menu',onclick:press(()=>{if(!ready)return;menuOpen=true;menu()})},picto('globe')))),
      map,h('div',{id:'iplace','aria-live':'polite'}),h('div',{id:'inote',class:'sign',role:'status'}),
      h('div',{id:'ipad'},h('div',{class:'ileft'},pedal('left','steer','buttonL',''),pedal('right','steer','buttonR','')),h('div',{id:'ispeed'},h('b',{id:'ikm'},'0'),h('span',{},paceUnit())),h('div',{class:'iright'},pedal('horn','pedal small','horn','Horn'),pedal('nos','pedal small nos',D.ev?'bat':'nos',D.ev?'Boost':'Nitro'),pedal('brake','pedal','','Brake'),pedal('gas','pedal gas','','Gas'))),
      h('div',{id:'imenu',class:'tapok',hidden:true}),h('div',{id:'iload'},h('b',{},'Building the island'),h('div',{class:'bar'},h('u',{id:'ibar'}))));
    document.body.append(box);
  }
  /* ---- the map: the ground from above, calm blue water, houses and roads ---- */
  const SPAN=3840;let atlas=null;
  function chart(){
    if(atlas)return atlas;const n=ECO>1?1024:2048,k=n/SPAN,c=document.createElement('canvas'),X=v=>(v+SPAN/2)*k;c.width=c.height=n;const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(Land.pic,0,0,n,n);
    const s=document.createElement('canvas'),w=320,d=SPAN/w;s.width=s.height=w;const g=s.getContext('2d'),im=g.createImageData(w,w);for(let j=0,o=0;j<w;j++)for(let i=0;i<w;i++,o+=4){const y=Land.ground((i+.5)*d-SPAN/2,(j+.5)*d-SPAN/2),a=clamp((.5-y)/3,0,1),t=clamp(-y/14,0,1);im.data[o]=74-t*36;im.data[o+1]=178-t*50;im.data[o+2]=202-t*34;im.data[o+3]=a*255}g.putImageData(im,0,0);q.drawImage(s,0,0,n,n);
    const t=Land.things;q.lineWidth=max(1,n/2048);for(let i=0;i<t.n;i++){const m=t.model[t.m[i]];if(!m.solid||m.soft||m.two)continue;for(const b of m.solid){if(b[0]=='c'||b[2]<2.2||b[3]<2.2||b[4]<2.4)continue;const e=t.k[i],sn=Math.sin(t.yaw[i]),cs=Math.cos(t.yaw[i]),p=(u,v)=>{u=(b[0]+u*b[2])*e;v=(b[1]+v*b[3])*e;return [X(t.x[i]+u*cs+v*sn),X(t.z[i]-u*sn+v*cs)]};q.fillStyle=b[4]>16?'#dfd8ca':'#f3ecdd';q.strokeStyle='rgba(40,34,30,.55)';q.beginPath();q.moveTo(...p(-1,-1));q.lineTo(...p(1,-1));q.lineTo(...p(1,1));q.lineTo(...p(-1,1));q.closePath();q.fill();q.stroke()}}
    q.lineJoin=q.lineCap='round';const LOOK={dirt:['#6b4526','#d9ae76',.9],lane:['#2a2d34','#f1ece0',1],runway:['#2a2d34','#a9afb7',1],street:['#2a2d34','#f7f4ec',1],road:['#22252c','#ffffff',1.15],ring:['#22252c','#ffd257',1.35]};
    for(const kind of['dirt','runway','lane','street','road','ring'])for(const e of[0,1])for(const r of roads){if(r.kind!=kind)continue;const [a,b,f]=LOOK[kind];q.strokeStyle=e?b:a;q.lineWidth=max(e?1.6:3.4,r.w*f*k+(e?0:n/520));q.beginPath();r.x.forEach((x,i)=>q[i?'lineTo':'moveTo'](X(x),X(r.z[i])));if(r.closed)q.closePath();q.stroke()}
    return atlas=c;
  }
  const arrow=(q,x,y,a,c,s)=>{q.save();q.translate(x,y);q.rotate(a);q.fillStyle=c;q.strokeStyle='#14171c';q.lineWidth=s*.28;q.beginPath();q.moveTo(0,-s);q.lineTo(s*.72,s*.8);q.lineTo(0,s*.4);q.lineTo(-s*.72,s*.8);q.closePath();q.stroke();q.fill();q.restore()};
  /* the round map turns with you: up is where you are going */
  function minimap(){
    const q=mapCtx,n=220,m=n/2,wide=Party.on?170:act().on?430:min(720,470+abs(me.v)*3),k=n/wide,yaw=me.yaw,c=cos(yaw),s=sin(yaw),at=(x,z)=>{const a=(x-me.x)*k,b=(z-me.z)*k;return [m+a*c-b*s,m+a*s+b*c]};
    q.clearRect(0,0,n,n);q.save();q.beginPath();q.arc(m,m,m-4,0,7);q.clip();q.fillStyle='#2680a8';q.fillRect(0,0,n,n);q.save();q.translate(m,m);q.rotate(yaw);q.drawImage(chart(),-(me.x+SPAN/2)*k,-(me.z+SPAN/2)*k,SPAN*k,SPAN*k);q.restore();
    for(const g of[Homes,Tricks,Fun,act(),Guide])g.draw(q,at,k);
    for(const p of pals.values()){if(!p.car||p.fresh)continue;const o=act().seen(p);if(!o)continue;let [x,y]=at(o.x,o.z);x-=m;y-=m;const d=Math.hypot(x,y);if(d>m-20){x*=(m-20)/d;y*=(m-20)/d}arrow(q,m+x,m+y,yaw-p.yaw,act().on?act().tint(p.id):PCOL[p.id],13)}
    arrow(q,m,m,0,act().on?act().tint(Net.me):PCOL[Net.me],16);q.restore();q.lineWidth=6;q.strokeStyle='#fbfaf6';q.beginPath();q.arc(m,m,m-4,0,7);q.stroke();
    const a=-Math.PI/2+yaw,x=m+cos(a)*(m-15),y=m+sin(a)*(m-15);q.fillStyle='#14171c';q.beginPath();q.arc(x,y,13,0,7);q.fill();q.fillStyle='#fbfaf6';q.font='900 18px Overpass,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('N',x,y+1);
  }
  /* pages that fill the menu: jobs, races, houses. One of them can open by itself, for example at your front door */
  let leaf=null;const PAGES={jobs:()=>Jobs.page(),jobdone:q=>Jobs.donePage(q),dash:()=>Dash.page(),dashdone:q=>Dash.donePage(q),homes:q=>Homes.page(q),cars:()=>Homes.cars(),fun:q=>Fun.page(q),fundone:q=>Fun.donePage(q)},shut=()=>{menuOpen=false;leaf=null;menu()},sheet=(n,q)=>{if(!ready||act().on)return;leaf=[n,q];menuOpen=true;menu()};
  /* another car, right where you are */
  function swap(id){if(!ready||id==Save.cur||!Save.own[id])return;Save.cur=id;keep(1);MINE=myCar();FIT=myCfg();D=driveOf(MINE,FIT);dropCar(me.car);me.car=carMesh(id,FIT,ECO>2?0:1);dress(me.car,worn(Net.me));me.c=MINE;const b=box.querySelector('.nos');if(b)b.replaceChildren(picto(D.ev?'bat':'nos'),h('span',{},D.ev?'Boost':'Nitro'));Net.refresh();note(MINE.name)}
  const NAMES=['Coast','Bridge','City','Snow pass','Canyon','Jungle','Desert','Harbour'];
  /* the whole island on one picture. Tap a mark to see what is there */
  let redrawn=null;const redraw=only=>only?redrawn?.():menu();
  function bigMap(){
    const N=880,c=h('canvas',{width:N,height:N,class:'bigmap tapok','aria-label':'Map of the island'}),q=c.getContext('2d'),X0=-1760,W0=3400,k=N/W0,at=(x,z)=>[(x-X0)*k,(z+1690)*k],chase=act().on;
    const paint=()=>{q.clearRect(0,0,N,N);q.fillStyle='#2680a8';q.fillRect(0,0,N,N);q.imageSmoothingQuality='high';q.drawImage(chart(),(-SPAN/2-X0)*k,(-SPAN/2+1690)*k,SPAN*k,SPAN*k);
      Homes.draw(q,at,k,1);for(const g of[Tricks,Fun,act(),Guide])g.draw(q,at,k,1);
      q.font='900 25px Overpass,sans-serif';q.textAlign='center';q.textBaseline='middle';q.lineWidth=7;q.lineJoin='round';q.strokeStyle='rgba(20,23,28,.85)';q.fillStyle='#fff';for(let w=0;w<8;w++){const H=HUB(w),[x,y]=at(H[0],H[1]);q.strokeText(NAMES[w],x,y);q.fillText(NAMES[w],x,y)}
      for(const p of pals.values()){const s=p.car&&!p.fresh&&act().seen(p);if(s)arrow(q,...at(s.x,s.z),-p.yaw,chase?act().tint(p.id):PCOL[p.id],19)}arrow(q,...at(me.x,me.z),-me.yaw,chase?act().tint(Net.me):PCOL[Net.me],23)};
    redrawn=paint;paint();if(!chase)c.addEventListener('click',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W0+X0,z=(e.clientY-r.top)/r.height*W0-1690,s=Fun.pick(x,z,34/r.width*W0);if(s){Sound.tap();$('imenu').querySelector('.mapside')?.replaceChildren(...Fun.card(s,()=>menu()));paint()}});return c;
  }
  function menu(){
    const e=$('imenu');if(!e||e.classList.contains('round'))return;e.hidden=!menuOpen;box?.classList.toggle('inmenu',menuOpen);if(!menuOpen){leaf=null;return}input={};if(leaf)return e.replaceChildren(h('div',{class:'isheet one leaf'},...[].concat(PAGES[leaf[0]](leaf[1])),h('button',{class:'cta quiet',onclick:press(shut)},picto('up'),'Drive on'))),e.scrollTo(0,0);
    const chase=act().on;Fun.pick(null);
    e.replaceChildren(h('div',{class:'isheet'+(Party.on?' one':'')},Party.on?null:h('div',{class:'mapcol'},bigMap(),KeyHelp.on?KeyHelp.isle():null),h('div',{class:'stack2 mapside'},h('button',{class:'cta',onclick:press(shut)},picto('up'),'Drive on'),chase?null:Fun.list(),chase?null:h('div',{class:'todo'},[['dash','goal',Dash.on?'In a race':'Races'],['jobs','taxi',Jobs.on?'At work':'Jobs'],['homes','house','Houses'],['','photo','Photo']].map(([k,ic,t])=>h('button',{class:k=='jobs'&&Jobs.on||k=='dash'&&Dash.on?'on':'',onclick:press(()=>{if(k)sheet(k);else{shut();Photo.open('isle')}})},picto(ic),h('b',{},t),k=='homes'&&Homes.waiting?h('i',{class:'dotty'}):null))),
      ...(chase?[]:[...pals.values()]).map(p=>h('button',{class:'cta quiet',disabled:!p.car||p.fresh,onclick:press(()=>{Fun.free();toRoad(p.x,p.z,-1);jump();shut();note(`Welcome to ${WORLDS[regionAt(me.x,me.z)].name}`)})},h('i',{class:'pdot',style:`background:${PCOL[p.id]}`}),`Go to ${p.name}`)),
      h('div',{class:Party.on?'stack2':'pair'},Party.on?null:h('button',{class:'cta quiet',onclick:press(()=>{toRoad();shut()})},'Back on the road'),Net.host?h('button',{class:'cta quiet',onclick:press(()=>Net.set({kind:'lobby'}))},'Everyone to the room'):h('button',{class:'cta quiet',onclick:press(()=>{if(!solo)Net.leave();Room.back()})},picto('exit'),'Leave')))));
  }
  let noteT=0;function note(t){const e=$('inote');if(!e)return;e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(noteT);noteT=setTimeout(()=>e.classList.remove('on'),2200)}
  function honked(id){const p=pals.get(id);if(!p)return;p.honk=clock+.6;Sound.honk(Net.who(id)?.gear?.horn,clamp(1.1-(p.far??400)/400,.12,1))}

  /* ================= COMING AND GOING ================= */
  let solo=false;
  /* after a jump to another place: its light at once, and everything there drawn before the next picture */
  const jump=()=>{look.yaw=me.yaw;look.k=1;me.cy=null;Air.jump();fresh=true};let fresh=true;
  async function enter(alone){
    if(on)return;solo=!!alone;const sorry=t=>{Room.back();Net.tell(t);cheer(t)};if(!window.THREE||!Studio.ok){Net.tell('This phone cannot show the island.');cheer('This phone cannot show the island');return}
    T=window.THREE;on=true;ready=false;menuOpen=false;for(const k in glows)delete glows[k];U.view='open';$('shell').hidden=true;$('hud').hidden=$('pad').hidden=$('panel').hidden=true;$('mid2').hidden=true;cv.style.visibility='hidden';wholeScreen();MINE=myCar();FIT=myCfg();D=driveOf(MINE,FIT);input={};earned=0;place=-1;crisp=1;hard=0;
    screen();Sound.drive(null);const mineNow=box,bar=v=>{const e=$('ibar');if(e)e.style.width=round(v*100)+'%'},rest=()=>new Promise(r=>setTimeout(r,0));bar(.06);await new Promise(r=>setTimeout(r,60));if(box!==mineNow)return;bar(.14);
    const there=await Land.load();if(box!==mineNow)return;if(!there)return sorry('The island did not load. Check your internet and try again.');bar(.45);await rest();if(box!==mineNow)return;
    try{ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});ren.debug.checkShaderErrors=false}catch{return sorry('This phone cannot show the island.')}
    ren.outputColorSpace=T.LinearSRGBColorSpace;ren.toneMapping=T.NoToneMapping;ren.setClearColor(0x88aacc);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(on&&box===mineNow){const t='The phone took back its graphics memory, so the island had to close';Room.back();Net.tell(t);cheer(t)}});
    scene=new T.Scene();scene.matrixAutoUpdate=false;cam=new T.PerspectiveCamera(60,1,.4,Land.far+400);survey();mint();await rest();if(box!==mineNow)return;
    Air.open(T,ECO<2);Air.U.far.value=Land.far;Land.open(T,scene,ren);bar(.66);await rest();if(box!==mineNow)return;
    /* a coin: its faces shine by themselves, or nobody would see it at night */
    {const S=Shape(512),m=14,T2=(e,a,b,c,col)=>S.tri(...(e>0?[a,b,c]:[a,c,b]),col);S.k=1;for(const e of[-1,1]){const p=(q,r,z=.09)=>[cos(q)*r,sin(q)*r,e*z];for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU;T2(e,p(a,.55),p(a,.7),p(b,.7),'#ffb41a');T2(e,p(a,.55),p(b,.7),p(b,.55),'#ffb41a');T2(e,[0,0,e*.07],p(a,.55,.07),p(b,.55,.07),'#ffd650')}for(let i=0;i<5;i++){const a=(i/5+.25)*TAU,w=TAU/10;T2(e,[0,0,e*.1],p(a-w,.17,.1),p(a,.42,.1),'#f0920e');T2(e,[0,0,e*.1],p(a,.42,.1),p(a+w,.17,.1),'#ffb41a')}}S.k=4;for(let i=0;i<m;i++){const a=i/m*TAU,b=(i+1)/m*TAU,p=(q,z)=>[cos(q)*.7,sin(q)*.7,z];S.quad(p(b,.09),p(a,.09),p(a,-.09),p(b,-.09),'#c98a10')}
      const cm=surface();cm.vertexShader=cm.vertexShader.replace('modelMatrix*vec4(position,1.)','modelMatrix*instanceMatrix*vec4(position,1.)').replace('mat3(modelMatrix)*normal','mat3(instanceMatrix)*normal');coinsMesh=new T.InstancedMesh(S.done(),cm,90);coinsMesh.frustumCulled=false;scene.add(coinsMesh)}
    me={x:0,y:0,z:0,yaw:0,v:0,vx:0,vz:0,vy:0,steer:0,nos:.6,c:MINE,pitch0:0,air:false,soil:-1};
    /* everybody starts in a row on the sea front of the village coast */
    const r=Land.by.ring,n=r.x.length,q=(round((Land.data.spots.seafront[0]+70+(Net.me>>1)*14)/r.L*n)+n)%n,o=Net.me%2?-1.9:1.9;place1(r.x[q]-r.tz[q]*o,r.z[q]+r.tx[q]*o,Math.atan2(-r.tx[q],-r.tz[q]));if(Net.game.kind=='cops'){const [x,z,tx,tz]=Chase.startAt();place1(x,z,Math.atan2(-tx,-tz))}if(Party.here)place1(...Party.startAt());if(Net.game.kind=='flag')place1(...Flag.startAt());{const q=solo&&Homes.start();if(q)place1(...Homes.spot(q))}
    me.car=carMesh(MINE.id,FIT,ECO>2?0:1);bar(.78);await rest();if(box!==mineNow)return;people();chart();bar(.88);await rest();if(box!==mineNow)return;
    size();clock=0;const cast=[];if(!act().on)for(const a of[...Fun.cast(),...Cops.cast()]){const o=hire(...a);o.group.position.set(me.x-sin(me.yaw)*16,me.y-5,me.z-cos(me.yaw)*16);cast.push(o)}await rest();if(box!==mineNow)return;Tricks.begin(box);Fun.begin(box);Traffic.begin();Guide.begin(box);Homes.begin(box);Jobs.begin(box);Dash.wake(box);Holiday.island(inside,0,cam);box.append(h('button',{id:'fback',class:'tapok',hidden:true,onclick:press(putBack)},picto('again'),'Back to the road'));jam=0;jump();
    /* the first picture takes a while, because the graphics chip gets to know everything. It is drawn behind the loading page */
    try{await Promise.race([ren.compileAsync(scene,cam),new Promise(r=>setTimeout(r,3000))])}catch{}if(box!==mineNow)return;bar(.94);
    film(1);picture(0);for(const o of cast)dropCar(o);bar(1);await rest();if(box!==mineNow)return;ready=true;$('iload').remove();last=performance.now();
    if(Net.game.kind=='cops')Chase.begin();else if(Party.here)Party.begin();else if(Net.game.kind=='flag')Flag.begin();else if(Net.game.kind=='dash')Dash.begin();else Fun.hello(solo);
  }
  function leave(){
    if(!on)return;Photo.close(true);posed=null;Chase.end();Party.end(true);Flag.end();Talk.close();if(ready){Fun.end();Tricks.end();Traffic.end();Dash.sleep();Jobs.end();Homes.end();Guide.end()}leaf=null;on=ready=false;keep(1);for(const p of pals.values()){Ribbon.drop(p);if(p.car){p.car.tag=p.tag;dropCar(p.car)}}pals.clear();Ribbon.drop(me);if(me?.car)dropCar(me.car);for(const o of garage.values()){o.group.traverse(e=>e.isMesh&&e.geometry.dispose());o.m.dispose()}garage.clear();idle=[];Pattern.forget('island');Holiday.clearIsland();me=null;
    try{if(ren&&Air.dome){Land.close();Air.close()}coinsMesh?.geometry.dispose();shadeM?.map.dispose();shadeM?.dispose();ren?.dispose();ren?.forceContextLoss()}catch{}shadeM=null;coinsMesh=scene=ren=null;box?.remove();box=null;canvas=null;cv.style.visibility='';U.view='room';Sound.drive(null);
  }
  /* if the phone cannot keep up, the picture gets a little coarser, and finer again when there is power to spare. A phone that saves its battery draws thirty pictures however easy they are, so then it stays sharp */
  let crisp=1,hard=0,easy=0,shots=0,since=0,before=0;
  function keepPace(){
    const t=performance.now();if(!since||t-since>4000||menuOpen){since=t;shots=0;return}if(++shots<50)return;const ms=(t-since)/shots;since=t;shots=0;if(hard>2)return;
    if(ms>26&&crisp>.6){if(before&&ms>before*.94&&++hard>2){crisp=1;return size()}before=ms;easy=-6;crisp=max(.6,crisp-.13);size()}else if(ms<18.5&&crisp<1&&++easy>5){easy=0;before=0;crisp=min(1,crisp+.1);size()}
  }
  function size(){if(!ren||!on)return;const w=glassW(),h2=glassH(),d=devicePixelRatio||1;ren.setPixelRatio(min(SHARPS[Save.set.gfx](d),[2.5,2,1.75,1.5][ECO])*crisp);ren.setSize(w,h2,false);cam.aspect=w/h2;cam.updateProjectionMatrix();fresh=true}
  /* one picture of the world */
  function picture(dt){
    const U=Air.U;cam.updateMatrixWorld();U.time.value=clock;U.eye.value.copy(cam.position);U.lampP.value.set(me.x-sin(me.yaw)*1.5,me.y+.8,me.z-cos(me.yaw)*1.5);U.lampD.value.set(-sin(me.yaw),-.03,-cos(me.yaw)).normalize();U.cave.value+=((me.cave?1:0)-U.cave.value)*(fresh?1:min(1,dt*4));
    Air.light(Land.mix8(me.x,me.z),dt);Land.frame(ren,cam,me,dt,fresh);fresh=false;ren.render(scene,cam);
  }
  function frame(dt){
    if(!ready||!on)return;beatN++;clock+=dt;const still=act().frame(dt)||posed||Dash.frozen||Fun.frozen,keys=input;if(still){input={};const k=Math.exp(-dt*5);me.vx*=k;me.vz*=k}let left=dt*Tricks.slow;while(left>.0001){const d=min(left,1/40);drive(d);left-=d}
    crowd(dt);me.wheel=me.drift?clamp(-me.drift.dir*me.drift.beta*1.2,-1,1):me.steer;pose(me.car,me,dt);me.pitch0=me.car.pitch;Tricks.frame(dt,me);Fun.frame(dt,me);Traffic.frame(dt*Tricks.slow,me,pals);Homes.frame(dt,me);Jobs.frame(dt*Tricks.slow,me);Dash.frame(dt,me);Ribbon.island(me,view!=2&&Save.gear.trail,dt,T,scene);for(const p of pals.values())if(p.car)Ribbon.island(p,!p.fresh&&!p.ghost&&Net.who(p.id)?.gear?.trail,dt,T,scene);Season.drove(abs(me.v)*dt);me.car.fire.visible=me.burn;if(me.burn)me.car.fire.scale.set(1,1+random()*.9,1);me.car.m.uniforms.stop.value=input.brake?1:0;me.car.group.visible=view!=2||!!posed;input=keys;stranded(dt);
    coinage();film(dt);Holiday.island(inside,dt,cam);keepPace();picture(dt);      /* first the size, then the picture: a canvas that gets another size is empty */
    if(beatN%4==0){put('ikm',String(pace(abs(me.v))));const f=box.querySelector('.nos');if(f)f.style.setProperty('--n',me.nos.toFixed(2))}
    if(beatN%(ECO>1?5:3)==0&&!menuOpen)minimap();if(leaf&&beatN%4==1)thumbNext();
    if(beatN%20==0){const w=regionAt(me.x,me.z);if(w!=place){place=w;if(act().on)return;const e=$('iplace');e.textContent=WORLDS[w].name;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}}
  }
  function sing(){if(!ready||!me)return;Sound.play(tuned(Save.set.radio,max(0,place)));Sound.tense(max(act().tense(),Jobs.tense(),Fun.tense()));Sound.drive({v:abs(me.v),max:D.top+D.boost*.8,snd:MINE.snd,ev:MINE.ev,burn:me.burn,push:!!(input.gas||input.nos),idle:abs(me.v)<1.5,rev:input.gas?.5:.05,rain:0,skid:me.skid,siren:max(act().siren(),Jobs.siren(),Fun.siren()),heli:false})}
  const where=()=>ready&&me?[me.x,me.z,Math.atan2(sin(me.yaw),cos(me.yaw)),me.vx*Tricks.slow,me.vz*Tricks.slow,(me.burn?1:0)+(input.brake?2:0)+(me.air?4:0)+(me.drift?8:0),me.wheel??me.steer,me.y]:null;
  /* for games that are played on the island */
  const spot=id=>!ready?null:id==Net.me?[me.x,me.z]:(p=>p&&p.car&&!p.fresh?[p.x,p.z]:null)(pals.get(id));
  const redress=()=>{if(on)dress(me?.car,worn(Net.me))};
  /* a word above somebody's car */
  function speech(id,t){const p=pals.get(id);if(!p?.car)return;if(p.say){p.car.group.remove(p.say.s);p.say=null}const c=document.createElement('canvas');c.width=384;c.height=96;const q=c.getContext('2d');q.font='900 44px Overpass,sans-serif';const w=min(376,q.measureText(t).width+52);q.fillStyle='#ffcb05';q.beginPath();q.roundRect(192-w/2,8,w,66,18);q.fill();q.beginPath();q.moveTo(176,72);q.lineTo(208,72);q.lineTo(192,92);q.fill();q.fillStyle='#14171c';q.textAlign='center';q.textBaseline='middle';q.fillText(t,192,45,w-30);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false,depthWrite:false,sizeAttenuation:false}));s.renderOrder=21;s.center.set(.5,-.55);s.position.y=p.car.c.H+1.1;p.car.group.add(s);p.say={s,t:clock+3}}
  const inside={shake(v){shakeT=max(shakeT,v)},get T(){return T},get scene(){return scene},get me(){return me},get pals(){return pals},get box(){return box},get bright(){const a=Air.U.amb.value;return(a.x+a.y+a.z)/3},get clock(){return clock},get eye(){return cam.position},
    /* could a ball at this place be in the picture? As the camera stood a moment ago, so with some room */
    sees(x,y,z,r){if(fresh)return true;const e=cam.matrixWorld.elements,p=cam.position,X=x-p.x,Y=y-p.y,Z=z-p.z,d=-(e[8]*X+e[9]*Y+e[10]*Z);return d>-r-5&&abs(e[0]*X+e[1]*Y+e[2]*Z)<d*(Math.tan(cam.fov*Math.PI/360)*cam.aspect*1.12+.1)+r*1.8+5},get view(){return view},get input(){return input},Shape,surface,plain,bang,carMesh,hire,dress,dropCar,pose,hub:HUB,floorAt,toRoad,jump,roads,land(x,z,yaw,y){place1(x,z,yaw,y);me.skid=me.burn=false;menuOpen=false;menu();jump()}};
  const photo={canvas:()=>canvas,render(){film(0);picture(0);return canvas},set(o){if(o&&!posed)me.vx=me.vz=me.v=0;posed=o;input={};box?.classList.toggle('posing',!!o);if(!o&&me)look.yaw=me.yaw},world:()=>max(0,regionAt(me.x,me.z))};
  const KEYS={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',ArrowUp:'gas',KeyW:'gas',Space:'nos',KeyH:'horn',KeyE:'horn'};
  addEventListener('keydown',e=>{if(U.view!='open'||posed)return;if((e.code=='Escape'||e.code=='KeyM')&&!e.repeat){menuOpen=!menuOpen;menu();return}if(e.code=='KeyC'&&!e.repeat)view=(view+1)%VIEWS.length;if(e.code=='KeyR'&&!e.repeat&&ready&&!act().on)putBack();const k=KEYS[e.code];if(k){if(k=='horn'){if(!e.repeat)toot()}else input[k]=true;e.preventDefault()}});
  addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)input[k]=false});addEventListener('blur',()=>{input={}});
  return {enter,leave,frame,size,people,speech,sheet,shut,swap,redraw,get busy(){return act().on},note,honked,where,sing,spot,redress,inside,photo,get on(){return on},get ready(){return ready},get solo(){return solo},get menuOpen(){return menuOpen},test:{regionAt,roads,survey,go:(x,z,y,h9)=>{place1(x,z,y,h9);jump()},get me(){return me},get input(){return input},get cam(){return cam},get ren(){return ren},get crisp(){return crisp},view:v=>view=v}};
})();
