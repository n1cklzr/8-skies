/* THE PAINTER: hands the drawing over to the phone's graphics chip (WebGL).
   It takes the same commands as a normal canvas, so everything in the world is described only once. What never changes (the road, all that
   stands beside it, the shape of every car) is sent to the chip a single time and kept there; roadmesh.js looks after that part.
   When a phone cannot do this, `on` stays false and the game paints on a normal canvas, as it always did. */
'use strict';
const GPU=(()=>{
  const {min,max,abs,floor,ceil,round,sqrt,hypot,sin,cos,PI}=Math,lim=(v,a,b)=>v<a?a:v>b?b:v;
  let gl=null,cvs=null,on=false,VW=1,VH=1,PR=1,vao=null,frameNo=0,gen=0,lostAt=0,epoch=0;
  const onReset=[];                                      /* called when the chip has forgotten everything */

  /* ================= THE THREE SMALL PROGRAMS THAT RUN ON THE CHIP ================= */
  const PATH=96;
  /* every point is coloured by a picture (t) times a colour (k), plus a second colour (h) that fills the picture's outline: that one is the haze */
  const FRAG=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 q;varying vec4 k;varying vec3 h;uniform sampler2D s;void main(){vec4 t=texture2D(s,q);gl_FragColor=vec4(t.rgb*k.rgb+h*t.a,t.a*k.a);}`;
  /* flat things, placed directly on the screen */
  const FLAT=`attribute vec2 p;attribute vec2 t;attribute vec4 c;attribute vec4 d;uniform vec4 A;varying vec2 q;varying vec4 k;varying vec3 h;
void main(){q=t;k=c;h=d.rgb;gl_Position=vec4(p.x*A.x-1.,1.-p.y*A.y,0.,1.);}`;
  /* the world: metres in, screen out. `path` says how far the road has turned and climbed at each slice ahead */
  const WORLD=`precision highp float;
attribute vec3 p;attribute vec4 c;attribute vec4 e;attribute vec2 t;attribute vec2 w;
uniform vec2 path[${PATH}];uniform vec4 A;uniform vec4 M;uniform vec4 B;uniform vec4 C;uniform vec4 D;uniform vec3 hz;uniform vec3 hzT;uniform vec3 mid;uniform vec4 sun;uniform float ch[8];
varying vec2 q;varying vec4 k;varying vec3 h;
void main(){
  float kind=floor(e.y*255.+.5),chn=floor(e.z*255.+.5),mo=floor(e.w*255.+.5);
  float r=p.z+C.x,u=clamp((p.z+C.y)*.25,0.,${PATH-2}.),i=floor(u);int n=int(i);
  vec2 o=mix(path[n],path[n+1],u-i);
  float s=B.z/max(r,1.2),a=c.a,T=clamp(r/320.,0.,1.);
  vec2 P=vec2(B.x+(p.x+o.x)*s,B.y+(o.y-p.y)*s);
  if(mo<.5){
    /* thin things never get thinner than a pixel, only fainter, so they do not flicker far away */
    if(kind<2.5||kind>3.5){
      if(w.x!=0.){float m=abs(w.x)*.001*s,b=max(m,B.w);P.x+=sign(w.x)*b;a*=m/b;}
      if(w.y!=0.){float m=abs(w.y)*.001*s,b=max(m,B.w);P.y-=sign(w.y)*b;a*=m/b;}
    }
  }else if(mo<2.5)P.x+=sin(C.w*(mo<1.5?1.6:1.3)+w.x*.001)*w.y*.001*s;                 /* 1: palms in the wind, 2: the edge of the sea */
  else if(mo<3.5){if(w.y>0.)P.y-=max(.8,w.y*.001*s);a*=step(-.2,sin(C.w*1.6+w.x*.001));}  /* 3: sparkle on the water */
  else{                                                                              /* 4: the sun's reflection */
    float cn=mod(w.y,4.),j=floor(w.y*.25),kk=chn<.5?.75:chn<1.5?1.:.5,X=chn<.5?sun.x:chn<1.5?sun.y:sun.z;
    float U=(fract(sin((w.x*.013+mod(floor(C.w*3.+j*.4),89.)*.37)*127.1+11.7)*4375.85)-.5)*2.,l=(2.+7.*(1.-T))*(1.-abs(U)*.6)*kk*1.6;
    X+=U*(8.+46.*(1.-T))*kk*sun.w;a*=(.75-.45*abs(U))*step(19.,r)*(p.x<0.?step(X+l,P.x):step(P.x,X-l));
    P.x=X+(cn>.5&&cn<2.5?l:-l);P.y+=cn>1.5?max(.2,.3*(1.-T)):-max(.7,1.6*(1.-T));chn=7.;
  }
  bool tun=kind>4.5;float th=tun?0.:D.x*pow(clamp((r-12.)/165.,0.,1.),.75),f=1.-(1.-T*T*(kind>1.5&&kind<2.5?.5:1.))*(1.-th);
  vec3 col=c.rgb;
  if(kind>2.5&&kind<3.5){                                                            /* tarmac: rain turns it into a dull mirror of the sky */
    if(D.z>.04)col=mix(mix(col,vec3(.0706,.0863,.1255),.2*D.z),mid,D.z*(.06+.36*T));
    col=min(col*(1.+w.y*.001),1.);
  }
  if(kind<.5||(kind>5.5&&kind<6.5))a*=clamp((1.-r/C.z)*7.,0.,1.)*(1.-D.y*clamp((r-22.)/150.,0.,1.));
  if((kind>3.5&&kind<4.5)||kind>6.5){a*=1.-f;f=0.;}                                   /* light from lamps */
  f*=e.x;a*=ch[int(chn)];
  k=vec4(col*(1.-f)*a,a);h=(tun?hzT:hz)*f*a;q=t;
  vec2 S=(vec2(P.x*M.x+P.y*M.z,P.x*M.y+P.y*M.w)+A.zw)*A.xy;gl_Position=vec4(S.x-1.,1.-S.y,0.,1.);
}`;
  /* cars: a stiff body that follows the road between its two ends. V: offsets left and up at both ends; distance, length, how clear, how bright; paint.
     Cars are the only things here with real depth. e.w brings lamps and thin lines up to 25 cm nearer, so they never sink into the paint */
  const CAR=`precision highp float;
attribute vec3 p;attribute vec4 c;attribute vec4 e;attribute vec2 t;uniform vec4 A;uniform vec4 M;uniform vec4 B;uniform vec4 V[3];varying vec2 q;varying vec4 k;varying vec3 h;
void main(){
  float u=p.z/V[1].y,s=B.z/max(V[1].x+p.z,1.2);vec2 P=vec2(B.x+(mix(V[0].x,V[0].y,u)+p.x)*s,B.y+(mix(V[0].z,V[0].w,u)-p.y)*s);
  vec3 col=min(mix(c.rgb,V[2].rgb,e.x)*e.y*2.*mix(1.,V[1].w,e.z),1.);float a=c.a*V[1].z;k=vec4(col*a,a);h=vec3(0.);q=t;
  vec2 S=(vec2(P.x*M.x+P.y*M.z,P.x*M.y+P.y*M.w)+A.zw)*A.xy;gl_Position=vec4(S.x-1.,1.-S.y,1.-2.4/max(V[1].x+p.z-e.w*.25,1.2),1.);
}`;
  const ATT=['p','c','e','t','w','d'];                   /* the same places in every program */
  function program(v,f,names){
    const mk=(k,src)=>{const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s));return s},P=gl.createProgram();
    gl.attachShader(P,mk(gl.VERTEX_SHADER,v));gl.attachShader(P,mk(gl.FRAGMENT_SHADER,f));ATT.forEach((n,i)=>gl.bindAttribLocation(P,i,n));gl.linkProgram(P);
    if(!gl.getProgramParameter(P,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(P));
    const u={};for(const n of names)u[n]=gl.getUniformLocation(P,n);return {P,u};
  }
  /* what a point is made of. World and cars, 28 bytes: place, colour, kind, spot in the picture sheet, half width. Flat, 20 bytes */
  function layout(buf,flat){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);const a=(i,n,t,norm,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,flat?20:28,o)};
    if(flat){a(0,2,gl.FLOAT,false,0);a(3,2,gl.UNSIGNED_SHORT,true,8);a(1,4,gl.UNSIGNED_BYTE,true,12);a(5,4,gl.UNSIGNED_BYTE,true,16);if(!vao){gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(4)}}
    else{a(0,3,gl.FLOAT,false,0);a(1,4,gl.UNSIGNED_BYTE,true,12);a(2,4,gl.UNSIGNED_BYTE,true,16);a(3,2,gl.UNSIGNED_SHORT,true,20);a(4,2,gl.SHORT,false,24);if(!vao)gl.disableVertexAttribArray(5)}
  }
  const holder=(buf,flat,ib)=>{const m={buf,flat,ib,v:null};if(vao){m.v=vao.make();vao.bind(m.v);layout(buf,flat);if(ib)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);vao.bind(null)}return m};
  let held=null;const hold=m=>{if(held===m)return;held=m;if(vao)vao.bind(m.v);else{layout(m.buf,m.flat);if(m.ib)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib)}};

  let pFlat,pWorld,pCar,streams=[],turn=0,maxTex=4096;
  function build(){
    const x=gl.getExtension('OES_vertex_array_object');
    vao=gl.createVertexArray?{make:()=>gl.createVertexArray(),bind:v=>gl.bindVertexArray(v),drop:v=>gl.deleteVertexArray(v)}:x?{make:()=>x.createVertexArrayOES(),bind:v=>x.bindVertexArrayOES(v),drop:v=>x.deleteVertexArrayOES(v)}:null;
    pFlat=program(FLAT,FRAG,['A','s']);pWorld=program(WORLD,FRAG,['path','A','M','B','C','D','hz','hzT','mid','sun','ch','s']);pCar=program(CAR,FRAG,['A','M','B','V','s']);
    held=null;streams=[0,1,2].map(()=>holder(gl.createBuffer(),true,gl.createBuffer()));
    maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);gl.disable(gl.DEPTH_TEST);gl.disable(gl.DITHER);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);sheetInit();
  }
  /* draws one small square whose place depends on `path`, and looks whether it came out right. Some old chips get this wrong */
  function works(){
    const t=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,16,16,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,16,16);gl.clear(gl.COLOR_BUFFER_BIT);
    const w=writer(12),path=new Float32Array(PATH*2);path[2*41]=2;path[2*41+1]=0;path[2*42]=2;w.kind(1,0);w.colour([255,128,0]);w.box(2,2,164,2,2);w.done();
    const m=mesh(w);gl.useProgram(pWorld.P);uniforms(pWorld,{path,W:16,H:16,sx:0,sy:0,HOR:8,F:164,PR:1,sight:320,clock:0,hazeFog:0,fadeFog:0,rain:0,haze:[0,0,255],low:[0,0,0],mid:[0,0,0],sun:[0,0,0,1],ch:[1,1,1,1,1,1,1,1]});
    gl.uniform4f(pWorld.u.C,0,0,320,0);gl.uniform1i(pWorld.u.s,0);gl.bindTexture(gl.TEXTURE_2D,sheet.tex);gl.generateMipmap(gl.TEXTURE_2D);hold(m.h);gl.drawArrays(gl.TRIANGLES,0,m.n);
    const px=new Uint8Array(16*16*4);gl.readPixels(0,0,16,16,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteTexture(t);dropMesh(m);bound=null;
    const at=(x,y)=>px[(y*16+x)*4];                      /* the square belongs right of the middle and below the horizon's line, nowhere else */
    return at(12,9)>120&&at(3,9)<40&&at(12,2)<40&&gl.getError()==0;
  }

  /* ================= THE PICTURE SHEET: words, pictograms, glows and discs, all in one picture ================= */
  const SW=2048,SH=2048;let sheet=null,scrap=null,rowX=0,rowY=0,rowH=0,stale=false;const spots=new Map();
  function sheetInit(){
    sheet={tex:gl.createTexture()};gl.bindTexture(gl.TEXTURE_2D,sheet.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SW,SH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);
    bound=null;spots.clear();rowX=rowY=rowH=0;scrap??=document.createElement('canvas');
    const w=spot('white',16,16,(q,a,b)=>{q.fillStyle='#fff';q.fillRect(-8,-8,a+16,b+16)});WU=(w.u0+w.u1)>>1;WV=(w.v0+w.v1)>>1;WHITE=(WV<<16|WU)>>>0;
  }
  let WU=0,WV=0,WHITE=0;
  /* finds room on the sheet and paints there. The result says where: u0,v0 to u1,v1, out of 65535 */
  function spot(id,w,h,paint,pad=6){
    let s=spots.get(id);if(s)return s;w=ceil(w);h=ceil(h);const W=w+pad*2,H=h+pad*2;
    if(rowX+W>SW){rowX=0;rowY+=rowH;rowH=0}
    if(rowY+H>SH){forget();return spot(id,w,h,paint,pad)}      /* full: start afresh, everything is painted again when it is next needed */
    scrap.width=W;scrap.height=H;const q=scrap.getContext('2d',{willReadFrequently:true});q.translate(pad,pad);paint(q,w,h);
    gl.bindTexture(gl.TEXTURE_2D,sheet.tex);bound=null;gl.texSubImage2D(gl.TEXTURE_2D,0,rowX,rowY,gl.RGBA,gl.UNSIGNED_BYTE,scrap);stale=true;
    const u=x=>round(x/SW*65535),v=y=>round(y/SH*65535);s={u0:u(rowX+pad),v0:v(rowY+pad),u1:u(rowX+pad+w),v1:v(rowY+pad+h),w,h};spots.set(id,s);rowX+=W;rowH=max(rowH,H);return s;
  }
  const glowSpot=()=>spot('glow',64,64,q=>{const r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffffa8');r.addColorStop(.55,'#ffffff38');r.addColorStop(1,'#ffffff00');q.fillStyle=r;q.fillRect(0,0,64,64)},10);
  /* the shadow under a car: dark in the middle, soft all round. Made with a canvas shadow, which every browser can blur */
  const shadeSpot=()=>spot('shade',64,128,(q,a,b)=>{q.shadowColor='#fff';q.shadowBlur=13;q.shadowOffsetX=500;q.fillStyle='#fff';for(const [i,j] of[[13,14],[19,24]]){q.globalAlpha=.75;q.beginPath();q.roundRect?q.roundRect(i-500,j,a-i*2,b-j*2,9):q.rect(i-500,j,a-i*2,b-j*2);q.fill()}},4);
  const discSpot=()=>spot('disc',126,126,q=>{q.fillStyle='#fff';q.beginPath();q.arc(63,63,63,0,7);q.fill()});
  const fonts=new Map(),fontOf=f=>{let v=fonts.get(f);if(!v){const m=/([\d.]+)px\s*(.*)$/.exec(f)||[0,10,'sans-serif'];v={px:+m[1],face:m[2]};if(fonts.size>400)fonts.clear();fonts.set(f,v)}return v};
  function word(t,face,big){
    const px=big?72:32,id=(big?'W':'w')+face+'|'+t;let s=spots.get(id);if(s)return s;
    const f=`900 ${px}px ${face}`,q=scrap.getContext('2d',{willReadFrequently:true});q.font=f;const w=q.measureText(t).width;s=spot(id,min(w,1200),px*1.3,(q,a,b)=>{q.font=f;q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fff';q.fillText(t,a/2,b/2+px*.02,a)});s.size=px;return s;
  }
  /* a pictogram as two masks: its whole outline, and the parts in the main colour */
  function icon(name){
    const n=128,draw=(q,c,hole)=>{q.scale(n/32,n/32);for(const e of PICTO[name]||[]){const [d,w,cut,rd]=typeof e=='string'?[e]:e,p=new Path2D(d);if(w){q.strokeStyle=cut?hole:c;q.lineWidth=w;q.lineCap=rd?'round':'butt';q.stroke(p)}else{q.fillStyle=c;q.fill(p,'evenodd')}}};
    const all=spot('i'+name,n,n,q=>draw(q,'#fff','#fff'));
    const top=spot('I'+name,n,n,q=>{const pad=6,c=document.createElement('canvas');c.width=c.height=n+pad*2;const z=c.getContext('2d');z.translate(pad,pad);draw(z,'#fff','#000');const im=z.getImageData(0,0,c.width,c.height),D=im.data;for(let i=0;i<D.length;i+=4){D[i+3]=D[i+3]*D[i]/255;D[i]=D[i+1]=D[i+2]=255}z.putImageData(im,0,0);q.setTransform(1,0,0,1,0,0);q.drawImage(c,0,0)});
    return [all,top];
  }
  function forget(){epoch++;if(!on)return;sheetFree();for(const f of onReset)f(false)}
  function sheetFree(){gl.deleteTexture(sheet.tex);sheetInit()}

  /* ================= PICTURES THAT LIVE ON THE CHIP ================= */
  const texs=new Map();let bound=null;
  const bindTex=t=>{if(bound!==t){bound=t;gl.bindTexture(gl.TEXTURE_2D,t)}};
  function upload(im){
    let w=im.width,h=im.height,src=im;if(w>maxTex||h>maxTex){const k=min(maxTex/w,maxTex/h),c=document.createElement('canvas');c.width=floor(w*k);c.height=floor(h*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);src=c}
    const tex=gl.createTexture();bindTex(tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    for(const [k,v] of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    return {tex,width:w,height:h,gen,used:frameNo};
  }
  function texOf(im){if(im.tex)return im;let t=texs.get(im);if(!t)texs.set(im,t=upload(im));t.used=frameNo;return t}
  /* copies what another canvas shows right now; the caller gives it back with free() */
  const grab=im=>upload(im),free=t=>{if(t&&t.tex&&t.gen===gen)gl.deleteTexture(t.tex);if(t)t.tex=null};
  /* sends a picture ahead of time, so that the first frame that shows it does not have to wait. true if it had to be sent */
  const warm=im=>{if(!on||!im||im.tex||texs.has(im))return false;texs.set(im,upload(im));return true};
  function tidy(){for(const [im,t] of texs)if(frameNo-t.used>900){gl.deleteTexture(t.tex);texs.delete(im)}}

  /* ================= SHAPES THAT STAY: written once, kept on the chip ================= */
  const pack=(r,g,b,a)=>((lim(a*255,0,255)+.5|0)<<24|(lim(b,0,255)+.5|0)<<16|(lim(g,0,255)+.5|0)<<8|(lim(r,0,255)+.5|0))>>>0;
  /* collects points. x: metres right of the road's centre, y: up, z: ahead */
  function writer(cap){
    let buf,F,U,S;const o={n:0,c:0,e:0,t:0,room(k){if(o.n+k>cap){const old=buf;cap=max(cap*2,o.n+k);make();new Uint8Array(buf).set(new Uint8Array(old))}},
      v(x,y,z,wx=0,wy=0){if(o.n>=cap)o.room(64);const f=o.n++*7;F[f]=x;F[f+1]=y;F[f+2]=z;U[f+3]=o.c;U[f+4]=o.e;U[f+5]=o.t;S[f*2+12]=wx;S[f*2+13]=wy},
      colour(c,k=0,a=1){o.c=pack(c[0]*(1+k),c[1]*(1+k),c[2]*(1+k),(c.length>3?c[3]:1)*a)},
      kind(kind,haze=1,ch=0,mo=0){o.e=(mo<<24|ch<<16|kind<<8|(haze*255|0))>>>0},
      quad(a,b,c,d,wx=0,wy=0){o.v(a[0],a[1],a[2],wx,wy);o.v(b[0],b[1],b[2],wx,wy);o.v(c[0],c[1],c[2],wx,wy);o.v(a[0],a[1],a[2],wx,wy);o.v(c[0],c[1],c[2],wx,wy);o.v(d[0],d[1],d[2],wx,wy)},
      /* an upright rectangle that knows how thin it is; hw and hh are half its size */
      box(x,y,z,hw,hh){const a=round(hw*1000)||1,b=round(hh*1000)||1;o.v(x,y,z,-a,-b);o.v(x,y,z,a,-b);o.v(x,y,z,a,b);o.v(x,y,z,-a,-b);o.v(x,y,z,a,b);o.v(x,y,z,-a,b)},
      /* a line along the road from z0 to z1 */
      line(x,z0,z1,hw){const a=round(hw*1000)||1;o.v(x,0,z0,-a);o.v(x,0,z0,a);o.v(x,0,z1,a);o.v(x,0,z0,-a);o.v(x,0,z1,a);o.v(x,0,z1,-a)},
      clear(){o.n=0;o.t=WHITE},done(){return o},bytes:()=>new Uint8Array(buf,0,o.n*28)};
    const make=()=>{buf=new ArrayBuffer(cap*28);F=new Float32Array(buf);U=new Uint32Array(buf);S=new Int16Array(buf)};make();o.t=WHITE;return o;
  }
  const spare=[];
  function mesh(w,old){
    const m=old||spare.pop()||{h:holder(gl.createBuffer(),false)};if(vao&&held){held=null;vao.bind(null)}gl.bindBuffer(gl.ARRAY_BUFFER,m.h.buf);gl.bufferData(gl.ARRAY_BUFFER,w.bytes(),gl.STATIC_DRAW);m.n=w.n;m.gen=gen;if(!vao)held=null;return m;
  }
  function dropMesh(m){if(m&&m.gen===gen&&spare.length<24)spare.push(m)}

  /* ================= THE PEN: a canvas in all but name ================= */
  /* ---------- colours ---------- */
  const known=new Map();
  function read(s){
    if(s[0]=='#'){const h=s.slice(1),w=h.length>4?2:1,p=i=>{const v=parseInt(h.substr(i*w,w),16);return w>1?v:v*17};return h.length==8||h.length==4?[p(0),p(1),p(2),p(3)/255]:[p(0),p(1),p(2),1]}
    const m=s.match(/[-\d.e]+/g);return m&&m.length>2?[+m[0],+m[1],+m[2],m.length>3?+m[3]:1]:[0,0,0,s=='transparent'?0:1];
  }
  const rgba=s=>{if(typeof s!='string')return s;let c=known.get(s);if(!c){if(known.size>5000)known.clear();known.set(s,c=read(s))}return c};
  /* ready for the chip: colour times see-through; `glow` adds light instead of covering */
  function ink32(c,al,glow){const a=al*(c.length>3?c[3]:1);return a<.002?0:((glow?0:(a>1?255:a*255+.5|0))<<24|(lim(c[2]*a,0,255)+.5|0)<<16|(lim(c[1]*a,0,255)+.5|0)<<8|(lim(c[0]*a,0,255)+.5|0))>>>0}

  /* ---------- the points of the current path ---------- */
  const CAP=24000,X=new Float64Array(CAP),Y=new Float64Array(CAP);let np=0,sub=[],shut=[],a11=1,a12=0,a21=0,a22=1,dx=0,dy=0,size1=1,pile=[],clips=null;
  let rec=null;                                          /* set while shapes are being recorded instead of drawn */
  const put=(x,y)=>{if(np<CAP){X[np]=a11*x+a21*y+dx;Y[np++]=a12*x+a22*y+dy}};
  const steps=r=>rec?rec.steps(r/rec.S):lim(ceil(4.6*sqrt(r*PR)),7,72);
  const pen={
    fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',globalAlpha:1,globalCompositeOperation:'source-over',font:'10px sans-serif',textAlign:'start',textBaseline:'alphabetic',
    save(){pile.push([a11,a12,a21,a22,dx,dy,size1,pen.fillStyle,pen.strokeStyle,pen.lineWidth,pen.lineCap,pen.globalAlpha,pen.globalCompositeOperation,pen.font,pen.textAlign,pen.textBaseline,clips])},
    restore(){const s=pile.pop();if(s)[a11,a12,a21,a22,dx,dy,size1,pen.fillStyle,pen.strokeStyle,pen.lineWidth,pen.lineCap,pen.globalAlpha,pen.globalCompositeOperation,pen.font,pen.textAlign,pen.textBaseline,clips]=s},
    setTransform(){a11=a22=size1=1;a12=a21=dx=dy=0},     /* the painter counts in CSS pixels, so the scale for sharp screens is not needed here */
    translate(x,y){dx+=a11*x+a21*y;dy+=a12*x+a22*y},scale(x,y){a11*=x;a12*=x;a21*=y;a22*=y;size1*=sqrt(abs(x*y))},
    rotate(r){const c=cos(r),s=sin(r),p=a11,q=a12;a11=p*c+a21*s;a12=q*c+a22*s;a21=a21*c-p*s;a22=a22*c-q*s},
    transform(a,b,c,d,e,f){const p=a11,q=a12,r=a21,s=a22;dx+=p*e+r*f;dy+=q*e+s*f;a11=p*a+r*b;a12=q*a+s*b;a21=p*c+r*d;a22=q*c+s*d},
    beginPath(){np=0;sub.length=shut.length=0},closePath(){if(sub.length)shut[sub.length-1]=1},
    moveTo(x,y){sub.push(np);shut.push(0);put(x,y)},lineTo(x,y){if(!sub.length){sub.push(np);shut.push(0)}put(x,y)},
    quadraticCurveTo(cx,cy,x,y){
      const i=np-1,x0=X[i],y0=Y[i],x1=a11*cx+a21*cy+dx,y1=a12*cx+a22*cy+dy,x2=a11*x+a21*y+dx,y2=a12*x+a22*y+dy,n=rec?rec.bends:lim(ceil(sqrt((hypot(x1-x0,y1-y0)+hypot(x2-x1,y2-y1))*PR)/2),3,18);
      for(let k=1;k<=n&&np<CAP;k++){const t=k/n,u=1-t;X[np]=u*u*x0+2*u*t*x1+t*t*x2;Y[np++]=u*u*y0+2*u*t*y1+t*t*y2}},
    bezierCurveTo(cx,cy,ex,ey,x,y){
      const i=np-1,x0=X[i],y0=Y[i],x1=a11*cx+a21*cy+dx,y1=a12*cx+a22*cy+dy,x2=a11*ex+a21*ey+dx,y2=a12*ex+a22*ey+dy,x3=a11*x+a21*y+dx,y3=a12*x+a22*y+dy,n=rec?rec.bends+3:lim(ceil(sqrt((hypot(x1-x0,y1-y0)+hypot(x2-x1,y2-y1)+hypot(x3-x2,y3-y2))*PR)/2),4,20);
      for(let k=1;k<=n&&np<CAP;k++){const t=k/n,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;X[np]=a*x0+b*x1+c*x2+d*x3;Y[np++]=a*y0+b*y1+c*y2+d*y3}},
    arc(x,y,r,a0,a1,back){pen.ellipse(x,y,r,r,0,a0,a1,back)},
    ellipse(x,y,rx,ry,rot,a0,a1,back){
      if(!sub.length){sub.push(np);shut.push(0)}let d=a1-a0;const full=abs(d)>=2*PI-1e-6;if(full)d=back?-2*PI:2*PI;else if(back)while(d>0)d-=2*PI;else while(d<0)d+=2*PI;
      const n=max(2,ceil(steps(max(abs(rx),abs(ry))*size1)*abs(d)/(2*PI))),cr=cos(rot||0),sr=sin(rot||0);if(full)shut[sub.length-1]=1;
      for(let i=0;i<(full?n:n+1);i++){const t=a0+d*i/n,u=cos(t)*rx,v=sin(t)*ry;put(x+u*cr-v*sr,y+u*sr+v*cr)}},
    rect(x,y,w,h){sub.push(np);shut.push(1);put(x,y);put(x+w,y);put(x+w,y+h);put(x,y+h)},
    roundRect(x,y,w,h,r){r=min(r,abs(w)/2,abs(h)/2);sub.push(np);shut.push(1);const n=rec?rec.corners:3;for(const [cx,cy,a] of[[x+w-r,y+r,-PI/2],[x+w-r,y+h-r,0],[x+r,y+h-r,PI/2],[x+r,y+r,PI]])for(let i=0;i<=n;i++)put(cx+cos(a+i/n*PI/2)*r,cy+sin(a+i/n*PI/2)*r)},
    fill(rule){if(pen.globalAlpha<=0||!np)return;join(rule);for(let i=0;i<sub.length;i++){const a=sub[i],n=(i+1<sub.length?sub[i+1]:np)-a;if(n>2)area(a,n)}},
    fillRect(x,y,w,h){
      if(rec&&!clips){rec.rect(a11*x+dx,a22*y+dy,w*a11,h*a22,pen.fillStyle,pen.globalAlpha);return}
      const s=pen.fillStyle;if(s.st&&s.round){pool(s,x,y,w,h);return}
      const k=np,q=sub,u=shut;sub=[np];shut=[1];put(x,y);put(x+w,y);put(x+w,y+h);put(x,y+h);area(k,4);np=k;sub=q;shut=u},
    stroke(){if(pen.globalAlpha<=0)return;for(let i=0;i<sub.length;i++){const a=sub[i],n=(i+1<sub.length?sub[i+1]:np)-a;if(n>1){const w=pen.lineWidth*size1;if(rec)rec.line(a,n,shut[i],w,pen.strokeStyle,pen.globalAlpha);else thick(a,n,shut[i],w)}}},
    clip(rule){join(rule);clips=[];for(let i=0;i<sub.length;i++){const a=sub[i],n=(i+1<sub.length?sub[i+1]:np)-a,t=tris(X,Y,a,n);for(let k=0;k<t.length;k+=3)clips.push([X[t[k]],Y[t[k]],X[t[k+1]],Y[t[k+1]],X[t[k+2]],Y[t[k+2]]])}},
    createLinearGradient:(x0,y0,x1,y1)=>({x0,y0,x1,y1,round:false,st:[],addColorStop(t,c){this.st.push([t,rgba(c)])}}),
    createRadialGradient:(x0,y0,r0,x1,y1,r1)=>({x0:x1,y0:y1,r0,r1,round:true,st:[],addColorStop(t,c){this.st.push([t,rgba(c)])}}),
    drawImage(im,...a){
      if(!im||pen.globalAlpha<=0)return;const t=texOf(im);if(!t.tex)return;let u0=0,v0=0,u1=65535,v1=65535,x,y,w=im.width,h=im.height;
      if(a.length>4){u0=a[0]/w*65535;v0=a[1]/h*65535;u1=(a[0]+a[2])/w*65535;v1=(a[1]+a[3])/h*65535;[,,,,x,y,w,h]=a}else{x=a[0];y=a[1];if(a.length>2){w=a[2];h=a[3]}}
      face(t.tex,x,y,w,h,u0,v0,u1,v1,ink32(NONE,pen.globalAlpha,pen.globalCompositeOperation=='lighter'),0)},
    measureText(t){const f=fontOf(pen.font),s=word(t,f.face,f.px*size1*PR>34);return {width:s.w/s.size*f.px}},
    fillText(t,x,y,most){
      t=String(t);const f=fontOf(pen.font),s=word(t,f.face,rec||f.px*size1*PR>34),k=f.px/s.size;let w=s.w*k;const h=s.h*k;if(most&&w>most)w=most;
      const l=pen.textAlign=='center'?x-w/2:pen.textAlign=='right'||pen.textAlign=='end'?x-w:x,p=pen.textBaseline=='middle'?y-h/2:y-h*.78;mark(s,l,p,w,h,pen.fillStyle)},
    /* ---------- three things a canvas does not have ---------- */
    glow(x,y,rx,ry,c,a){mark(glowSpot(),x-rx,y-ry,rx*2,ry*2,c,a)},
    disc(x,y,rx,ry,c){mark(discSpot(),x-rx,y-ry,rx*2,ry*2,c)},
    /* a soft shadow between four points on the ground */
    soft(a,b,c,d,al){const s=shadeSpot(),k=ink32([15,10,30,1],al*pen.globalAlpha);if(!k)return;loose(sheet.tex,4,6);const n=vn,p=(q,u,v)=>vert(a11*q[0]+a21*q[1]+dx,a12*q[0]+a22*q[1]+dy,((v<<16)|u)>>>0,k,0);p(a,s.u0,s.v1);p(b,s.u1,s.v1);p(c,s.u1,s.v0);p(d,s.u0,s.v0);for(const i of[0,1,2,0,2,3])si[inn++]=n+i},
    icon(name,x,y,r,c,hole){const [all,top]=icon(name);if(hole)mark(all,x-r,y-r,r*2,r*2,hole);mark(top,x-r,y-r,r*2,r*2,c)},
    /* a picture whose colours are pulled towards c by k */
    toned(im,x,y,w,h,c,k){const t=texOf(im);if(!t.tex)return;const a=pen.globalAlpha;face(t.tex,x,y,w,h,0,0,65535,65535,((a*255+.5|0)<<24|((1-k)*a*255+.5|0)*0x10101)>>>0,ink32(c,k*a))}
  };
  const NONE=[255,255,255,1];
  /* something from the picture sheet, in one colour */
  function mark(s,x,y,w,h,c,a=1){a*=pen.globalAlpha;if(a<=0)return;if(rec){rec.face(s,a11*x+dx,a22*y+dy,w*a11,h*a22,c,a);return}face(sheet.tex,x,y,w,h,s.u0,s.v0,s.u1,s.v1,ink32(rgba(c),a,pen.globalCompositeOperation=='lighter'),0)}
  /* an outline with a hole in it becomes one line that walks round both */
  function join(rule){
    if(rule!='evenodd'||sub.length!=2)return;const a=sub[0],b=sub[1],e=np,n=b-a;if(np+n+2+(e-b)>CAP)return;const o=np,area2=(p,q)=>{let s=0;for(let i=p,j=q-1;i<q;j=i++)s+=X[j]*Y[i]-X[i]*Y[j];return s},same=area2(a,b)>0==area2(b,e)>0;
    for(let i=a;i<b;i++){X[np]=X[i];Y[np++]=Y[i]}X[np]=X[a];Y[np++]=Y[a];
    if(same){X[np]=X[b];Y[np++]=Y[b];for(let i=e-1;i>=b;i--){X[np]=X[i];Y[np++]=Y[i]}}else{for(let i=b;i<e;i++){X[np]=X[i];Y[np++]=Y[i]}X[np]=X[b];Y[np++]=Y[b]}
    sub=[o];shut=[1];
  }
  /* cuts any outline into triangles; the answer lists points three by three */
  function tris(X,Y,a,n){
    const out=[];let s=0,flat=true,turn=0;for(let i=0;i<n;i++){const p=a+i,q=a+(i+1)%n,r=a+(i+2)%n;s+=X[p]*Y[q]-X[q]*Y[p];const c=(X[q]-X[p])*(Y[r]-Y[q])-(Y[q]-Y[p])*(X[r]-X[q]);if(abs(c)>1e-9){if(!turn)turn=c>0?1:-1;else if((c>0?1:-1)!=turn)flat=false}}
    if(flat||n<4){for(let i=1;i<n-1;i++)out.push(a,a+i,a+i+1);return out}
    const id=[];for(let i=0;i<n;i++)id.push(s>0?a+i:a+n-1-i);let m=n;
    while(m>3){
      let done=false;
      for(let k=0;k<m;k++){
        const p=id[(k+m-1)%m],q=id[k],r=id[(k+1)%m],x0=X[p],y0=Y[p],x1=X[q],y1=Y[q],x2=X[r],y2=Y[r],c=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
        if(c<-1e-9)continue;if(c<=1e-9){id.splice(k,1);m--;done=true;break}
        let hit=false;for(let j=0;j<m;j++){const t=id[j];if(t==p||t==q||t==r)continue;const x=X[t],y=Y[t];if(x==x0&&y==y0||x==x1&&y==y1||x==x2&&y==y2)continue;
          if((x1-x0)*(y-y0)-(y1-y0)*(x-x0)>=-1e-9&&(x2-x1)*(y-y1)-(y2-y1)*(x-x1)>=-1e-9&&(x0-x2)*(y-y2)-(y0-y2)*(x-x2)>=-1e-9){hit=true;break}}
        if(!hit){out.push(p,q,r);id.splice(k,1);m--;done=true;break}
      }
      if(!done)break;
    }
    for(let i=1;i<m-1;i++)out.push(id[0],id[i],id[i+1]);return out;
  }
  /* keeps the part of a shape that lies inside a triangle */
  function cut(px,py,t){
    let P=px,Q=py;const s=(t[2]-t[0])*(t[5]-t[1])-(t[3]-t[1])*(t[4]-t[0])>0?1:-1;
    for(let e=0;e<3&&P.length;e++){const ax=t[e*2],ay=t[e*2+1],bx=t[(e*2+2)%6],by=t[(e*2+3)%6],d=i=>((bx-ax)*(Q[i]-ay)-(by-ay)*(P[i]-ax))*s,u=[],v=[];
      for(let i=0;i<P.length;i++){const j=(i+1)%P.length,p=d(i),q=d(j);if(p>=0){u.push(P[i]);v.push(Q[i])}if(p>=0!=q>=0){const k=p/(p-q);u.push(P[i]+(P[j]-P[i])*k);v.push(Q[i]+(Q[j]-Q[i])*k)}}P=u;Q=v}
    return [P,Q];
  }

  /* ================= THIS FRAME'S LOOSE SHAPES ================= */
  const VC=65000,IC=VC*3,sb=new ArrayBuffer(VC*20),sf=new Float32Array(sb),su=new Uint32Array(sb),si=new Uint16Array(IC);let vn=0,inn=0,jobs=[],nj=0;
  const job=()=>jobs[nj]||(jobs[nj]={k:0,tex:null,a:0,n:0,m:null,z:0,V:new Float32Array(12)});
  function loose(tex,nv,ni){if(vn+nv>VC||inn+ni>IC)run(false);const l=nj&&jobs[nj-1];if(l&&l.k==0&&l.tex===tex)l.n+=ni;else{const j=job();nj++;j.k=0;j.tex=tex;j.a=inn;j.n=ni}}
  const vert=(x,y,uv,c,h)=>{const f=vn++*5;sf[f]=x;sf[f+1]=y;su[f+2]=uv;su[f+3]=c;su[f+4]=h};
  function face(tex,x,y,w,h,u0,v0,u1,v1,c,hz){
    if(!c&&!hz)return;loose(tex,4,6);const b=vn,x0=a11*x+a21*y+dx,y0=a12*x+a22*y+dy,wx=a11*w,wy=a12*w,hx=a21*h,hy=a22*h;let f=b*5;vn+=4;
    sf[f]=x0;sf[f+1]=y0;su[f+2]=(v0<<16)|u0;su[f+3]=c;su[f+4]=hz;f+=5;sf[f]=x0+wx;sf[f+1]=y0+wy;su[f+2]=(v0<<16)|u1;su[f+3]=c;su[f+4]=hz;f+=5;
    sf[f]=x0+wx+hx;sf[f+1]=y0+wy+hy;su[f+2]=(v1<<16)|u1;su[f+3]=c;su[f+4]=hz;f+=5;sf[f]=x0+hx;sf[f+1]=y0+hy;su[f+2]=(v1<<16)|u0;su[f+3]=c;su[f+4]=hz;
    si[inn++]=b;si[inn++]=b+1;si[inn++]=b+2;si[inn++]=b;si[inn++]=b+2;si[inn++]=b+3;
  }
  function area(a,n){
    const s=pen.fillStyle;
    if(clips){const all=tris(X,Y,a,n);for(let k=0;k<all.length;k+=3)for(const t of clips){const [p,q]=cut([X[all[k]],X[all[k+1]],X[all[k+2]]],[Y[all[k]],Y[all[k+1]],Y[all[k+2]]],t);if(p.length>2){if(rec)rec.area(p,q,0,p.length,s,pen.globalAlpha);else solid(p,q,0,p.length,s)}}return}
    if(rec)rec.area(X,Y,a,n,s,pen.globalAlpha);else solid(X,Y,a,n,s);
  }
  function solid(X,Y,a,n,s){
    if(s.st){blend(X,Y,a,n,s);return}
    const c=ink32(rgba(s),pen.globalAlpha,pen.globalCompositeOperation=='lighter');if(!c)return;
    if(n==4||n==3){const x0=X[a],x1=X[a+1],x2=X[a+2],y0=Y[a],y1=Y[a+1],y2=Y[a+2];
      if(n==3){loose(sheet.tex,3,3);const b=vn;vert(x0,y0,WHITE,c,0);vert(x1,y1,WHITE,c,0);vert(x2,y2,WHITE,c,0);si[inn++]=b;si[inn++]=b+1;si[inn++]=b+2;return}
      const x3=X[a+3],y3=Y[a+3],p=(x2-x0)*(y1-y0)-(y2-y0)*(x1-x0),q=(x2-x0)*(y3-y0)-(y2-y0)*(x3-x0);loose(sheet.tex,4,6);const b=vn;vert(x0,y0,WHITE,c,0);vert(x1,y1,WHITE,c,0);vert(x2,y2,WHITE,c,0);vert(x3,y3,WHITE,c,0);
      if(p*q<=0){si[inn++]=b;si[inn++]=b+1;si[inn++]=b+2;si[inn++]=b;si[inn++]=b+2;si[inn++]=b+3}else{si[inn++]=b+1;si[inn++]=b+2;si[inn++]=b+3;si[inn++]=b+1;si[inn++]=b+3;si[inn++]=b}return}
    const t=tris(X,Y,a,n);loose(sheet.tex,n,t.length);const b=vn-a;for(let i=0;i<n;i++)vert(X[a+i],Y[a+i],WHITE,c,0);for(let i=0;i<t.length;i++)si[inn++]=t[i]+b;
  }
  /* a colour that changes across the shape: cut into bands at each colour stop; the chip blends in between */
  function shadeAt(st,t){if(t<=st[0][0])return st[0][1];for(let i=1;i<st.length;i++)if(t<=st[i][0]){const [a,A]=st[i-1],[b,B]=st[i],k=b>a?(t-a)/(b-a):1;return [A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k,A[2]+(B[2]-A[2])*k,A[3]+(B[3]-A[3])*k]}return st[st.length-1][1]}
  function blend(X,Y,a,n,s){
    const st=s.st,al=pen.globalAlpha,add=pen.globalCompositeOperation=='lighter',ox=a11*s.x0+a21*s.y0+dx,oy=a12*s.x0+a22*s.y0+dy;let at;
    if(s.round){const r=s.r1*size1||1;at=(x,y)=>hypot(x-ox,y-oy)/r}
    else{const ex=a11*s.x1+a21*s.y1+dx-ox,ey=a12*s.x1+a22*s.y1+dy-oy,l=ex*ex+ey*ey||1;at=(x,y)=>((x-ox)*ex+(y-oy)*ey)/l}
    let P=[],Q=[],T=[],lo=1e9,hi=-1e9;for(let i=0;i<n;i++){const t=at(X[a+i],Y[a+i]);P.push(X[a+i]);Q.push(Y[a+i]);T.push(t);lo=min(lo,t);hi=max(hi,t)}
    const edge=[-1e9,...st.map(v=>v[0]),1e9];
    for(let e=0;e<edge.length-1;e++){const l=edge[e],h=edge[e+1];if(h<=lo&&lo>l&&h<1e9||l>=hi&&e>0||h<=l)continue;let p=P,q=Q,t=T;
      if(lo<l)[p,q,t]=half(p,q,t,l,1);if(hi>h)[p,q,t]=half(p,q,t,h,-1);const m=p.length;if(m<3)continue;
      const k=tris(p,q,0,m);loose(sheet.tex,m,k.length);const b=vn;for(let i=0;i<m;i++)vert(p[i],q[i],WHITE,ink32(shadeAt(st,lim(t[i],l,h)),al,add),0);for(const i of k)si[inn++]=b+i}
  }
  function half(P,Q,T,v,s){const p=[],q=[],t=[];for(let i=0;i<P.length;i++){const j=(i+1)%P.length,a=(T[i]-v)*s,b=(T[j]-v)*s;if(a>=0){p.push(P[i]);q.push(Q[i]);t.push(T[i])}if(a>=0!=b>=0){const k=a/(a-b);p.push(P[i]+(P[j]-P[i])*k);q.push(Q[i]+(Q[j]-Q[i])*k);t.push(v)}}return [p,q,t]}
  /* a round gradient over a rectangle: rings round its centre */
  const ringU=Array.from({length:41},(_,k)=>cos(k/40*2*PI)),ringV=Array.from({length:41},(_,k)=>sin(k/40*2*PI));
  function pool(s,x,y,w,h){
    const st=s.st,al=pen.globalAlpha,add=pen.globalCompositeOperation=='lighter',n=40,far=max(hypot(x-s.x0,y-s.y0),hypot(x+w-s.x0,y-s.y0),hypot(x-s.x0,y+h-s.y0),hypot(x+w-s.x0,y+h-s.y0));
    const R=[[0,st[0][1]],...st.map(([t,c])=>[s.r0+(s.r1-s.r0)*t,c])];if(st[st.length-1][1][3]>0&&far>s.r1)R.push([far*1.02,st[st.length-1][1]]);
    /* a canvas fades the colour and the strength apart; a few rings in between give the same look */
    for(let i=R.length-1;i>0;i--){const [r0,a]=R[i-1],[r1,b]=R[i];if(a[3]!=b[3]&&abs(a[0]-b[0])+abs(a[1]-b[1])+abs(a[2]-b[2])>60)R.splice(i,0,...[.25,.5,.75].map(u=>[r0+(r1-r0)*u,a.map((v,q)=>v+(b[q]-v)*u)]))}
    for(let i=1;i<R.length;i++){const [r0,c0]=R[i-1],[r1,c1]=R[i];if(r1<=r0)continue;const p=ink32(c0,al,add),q=ink32(c1,al,add);if(!p&&!q)continue;loose(sheet.tex,(n+1)*2,n*6);const b=vn;
      for(let k=0;k<=n;k++){const u=ringU[k],v=ringV[k];let X0=s.x0+u*r0,Y0=s.y0+v*r0;vert(a11*X0+a21*Y0+dx,a12*X0+a22*Y0+dy,WHITE,p,0);X0=s.x0+u*r1;Y0=s.y0+v*r1;vert(a11*X0+a21*Y0+dx,a12*X0+a22*Y0+dy,WHITE,q,0)}
      for(let k=0;k<n;k++){const o=b+k*2;si[inn++]=o;si[inn++]=o+1;si[inn++]=o+3;si[inn++]=o;si[inn++]=o+3;si[inn++]=o+2}}
  }
  /* a line with some width. Never thinner than a pixel, only fainter */
  function thick(a,n,closed,w){
    const s=pen.strokeStyle,add=pen.globalCompositeOperation=='lighter',least=1/PR;let al=pen.globalAlpha;if(w<least){al*=w/least;w=least}const hw=w/2,grad=s.st;let col=0,at;
    if(grad){const ex=s.x1-s.x0,ey=s.y1-s.y0,l=ex*ex+ey*ey||1;at=(x,y)=>ink32(shadeAt(s.st,((x-s.x0-dx)*ex+(y-s.y0-dy)*ey)/l),al,add)}else{col=ink32(rgba(s),al,add);if(!col)return}
    while(n>1&&closed&&hypot(X[a]-X[a+n-1],Y[a]-Y[a+n-1])<1e-6)n--;
    if(n==2){let ux=X[a+1]-X[a],uy=Y[a+1]-Y[a];const l=hypot(ux,uy);if(l<1e-6)return;ux*=hw/l;uy*=hw/l;const e=pen.lineCap=='butt'?0:1;loose(sheet.tex,4,6);const b=vn,x0=X[a]-ux*e,y0=Y[a]-uy*e,x1=X[a+1]+ux*e,y1=Y[a+1]+uy*e,c0=grad?at(X[a],Y[a]):col,c1=grad?at(X[a+1],Y[a+1]):col;
      vert(x0-uy,y0+ux,WHITE,c0,0);vert(x0+uy,y0-ux,WHITE,c0,0);vert(x1+uy,y1-ux,WHITE,c1,0);vert(x1-uy,y1+ux,WHITE,c1,0);si[inn++]=b;si[inn++]=b+1;si[inn++]=b+2;si[inn++]=b;si[inn++]=b+2;si[inn++]=b+3;return}
    loose(sheet.tex,n*2,(closed?n:n-1)*6);const b=vn;
    for(let i=0;i<n;i++){const p=a+(closed?(i+n-1)%n:max(0,i-1)),q=a+i,r=a+(closed?(i+1)%n:min(n-1,i+1));let ax=X[q]-X[p],ay=Y[q]-Y[p],bx=X[r]-X[q],by=Y[r]-Y[q],l=hypot(ax,ay);if(l>1e-9){ax/=l;ay/=l}l=hypot(bx,by);if(l>1e-9){bx/=l;by/=l}
      let mx=-(ay+by),my=ax+bx;l=hypot(mx,my);if(l<1e-6){mx=-ay||-by;my=ax||bx;l=1}mx/=l;my/=l;const nx=-(ay||by),ny=ax||bx,k=hw/max(.4,abs(mx*nx+my*ny)),c=grad?at(X[q],Y[q]):col;vert(X[q]+mx*k,Y[q]+my*k,WHITE,c,0);vert(X[q]-mx*k,Y[q]-my*k,WHITE,c,0)}
    for(let i=0;i<(closed?n:n-1);i++){const o=b+i*2,e=b+(i+1)%n*2;si[inn++]=o;si[inn++]=o+1;si[inn++]=e+1;si[inn++]=o;si[inn++]=e+1;si[inn++]=e}
  }

  /* ================= PUTTING THE FRAME TOGETHER ================= */
  let view=null,smearTex=null;const shift=()=>[dx,dy,[a11,a12,a21,a22]];
  const chunk=(m,a,n,z,zp)=>{const l=nj&&jobs[nj-1];if(l&&l.k==1&&l.m===m&&l.a+l.n==a){l.n+=n;return}const j=job();nj++;j.k=1;j.m=m;j.a=a;j.n=n;j.z=z;j.zp=zp};
  function car(m,oa,ob,ya,yb,r,l,al,amb,c){const j=job();nj++;j.k=2;j.m=m;const V=j.V;V[0]=oa;V[1]=ob;V[2]=ya;V[3]=yb;V[4]=r;V[5]=l;V[6]=al;V[7]=amb;V[8]=c[0]/255;V[9]=c[1]/255;V[10]=c[2]/255}
  /* copies the picture so far; what comes next may use it */
  function echo(){const j=job();nj++;j.k=3}
  function begin(){frameNo++;vn=inn=nj=0;pile.length=0;clips=null;pen.setTransform();pen.globalAlpha=1;pen.globalCompositeOperation='source-over';view=null;if(frameNo%300==0)tidy();fresh=true}
  let fresh=true;
  function uniforms(p,v){
    const u=p.u,m=v.m;gl.uniform4f(u.A,2/v.W,2/v.H,v.sx,v.sy);m?gl.uniform4f(u.M,m[0],m[1],m[2],m[3]):gl.uniform4f(u.M,1,0,0,1);gl.uniform4f(u.B,v.W/2,v.HOR,v.F,.5/v.PR);if(p!==pWorld)return;
    gl.uniform2fv(u.path,v.path);gl.uniform4f(u.D,v.hazeFog,v.fadeFog,v.rain,0);const c=(l,a)=>gl.uniform3f(l,a[0]/255,a[1]/255,a[2]/255);c(u.hz,v.haze);c(u.hzT,v.low);c(u.mid,v.mid);gl.uniform4f(u.sun,v.sun[0],v.sun[1],v.sun[2],v.sun[3]);gl.uniform1fv(u.ch,v.ch);
  }
  function run(last){
    if(gl.isContextLost()){vn=inn=nj=0;return}
    if(stale){stale=false;bindTex(sheet.tex);gl.generateMipmap(gl.TEXTURE_2D)}
    const st=streams[turn=(turn+1)%3];if(vn){hold(st);gl.bindBuffer(gl.ARRAY_BUFFER,st.buf);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(sb,0,vn*20),gl.STREAM_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,st.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,si.subarray(0,inn),gl.STREAM_DRAW)}
    if(fresh){fresh=false;gl.viewport(0,0,cvs.width,cvs.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
    let prog=null,ready1=false,ready2=false,cull=false,deep=false;const use=(p,want,z=false)=>{if(deep!=z){deep=z;z?gl.enable(gl.DEPTH_TEST):gl.disable(gl.DEPTH_TEST)}if(prog!==p){prog=p;gl.useProgram(p.P)}if(cull!=want){cull=want;want?gl.enable(gl.CULL_FACE):gl.disable(gl.CULL_FACE)}};
    for(let i=0;i<nj;i++){const j=jobs[i];
      if(j.k==0){if(j.n){use(pFlat,false);if(!pFlat.set||pFlat.W!=VW||pFlat.H!=VH){pFlat.set=1;pFlat.W=VW;pFlat.H=VH;gl.uniform4f(pFlat.u.A,2/VW,2/VH,0,0);gl.uniform1i(pFlat.u.s,0)}hold(st);bindTex(j.tex);gl.drawElements(gl.TRIANGLES,j.n,gl.UNSIGNED_SHORT,j.a*2)}}
      else if(j.k==1){use(pWorld,false);if(!ready1){ready1=true;uniforms(pWorld,view)}hold(j.m.h);bindTex(sheet.tex);gl.uniform4f(pWorld.u.C,j.z,j.zp,view.sight,view.clock);gl.drawArrays(gl.TRIANGLES,j.a,j.n)}
      else if(j.k==2){use(pCar,true,!!j.m.deep);if(!ready2){ready2=true;uniforms(pCar,view)}hold(j.m.h);bindTex(sheet.tex);gl.uniform4fv(pCar.u.V,j.V);gl.drawArrays(gl.TRIANGLES,0,j.m.n)}
      else{const w=cvs.width,h=cvs.height;if(!smearTex||smearTex.gen!==gen||smearTex.width!=w||smearTex.height!=h){if(smearTex)free(smearTex);const tex=gl.createTexture();bindTex(tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);for(const [k,v] of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);smearTex={tex,width:w,height:h,gen}}
        bindTex(smearTex.tex);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);for(let q=i+1;q<nj;q++)if(jobs[q].k==0&&jobs[q].tex===ECHOED)jobs[q].tex=smearTex.tex}
    }
    if(cull)gl.disable(gl.CULL_FACE);if(deep)gl.disable(gl.DEPTH_TEST);vn=inn=nj=0;
  }
  const ECHOED={};                                       /* stands for the copied picture until it exists */
  /* the copied picture laid back a little larger, only towards the edges: that is what speed looks like */
  function smearOut(cx,cy,s,rx,ry,oy,al,W,H){
    const n=40,R=[[1,0],[1.35,al],[9,al]],c=[];loose(ECHOED,(n+1)*3,n*12);const b=vn;for(const [k,a] of R)c.push(((a*255+.5|0)*0x1010101)>>>0);
    for(let i=0;i<=n;i++){const u=cos(i/n*2*PI),v=sin(i/n*2*PI);R.forEach(([k],q)=>{let x=lim(cx+u*rx*k,-30,W+30),y=lim(oy+v*ry*k,-30,H+30);const sx=lim((cx+(x-cx)/s)/W,0,1),sy=lim(1-(cy+(y-cy)/s)/H,0,1);vert(x,y,((sy*65535|0)<<16|(sx*65535|0))>>>0,c[q],0)})}
    for(let i=0;i<n;i++)for(let q=0;q<2;q++){const o=b+i*3+q;si[inn++]=o;si[inn++]=o+1;si[inn++]=o+4;si[inn++]=o;si[inn++]=o+4;si[inn++]=o+3}
  }

  /* ================= RECORDING: the same drawing code, but its shapes are kept in metres =================
     Things are drawn as if seen from straight ahead, S pixels to the metre. A shape that reaches away from you is drawn twice, the second time
     with everything pushed sideways by K for every metre of depth; the difference tells how deep each point lies. */
  function record(o,paint){
    const list=[],r={S:o.S,K:0,z0:0,cull:false,ch:0,sway:null,deep:false,live:[],near:o.near,bends:o.near?7:4,corners:o.near?3:1,
      steps:m=>o.near?lim(round(6+9*sqrt(m)),8,m>8?48:28):lim(round(5+3*sqrt(m)),6,m>8?28:14),
      add(s){s.cull=r.cull;s.ch=r.ch;s.sway=r.sway;if(pass)list[at].x2=s.x;else list.push(s);at++},
      area(X,Y,a,n,c,al){r.add({k:0,x:Array.from(X.subarray?X.subarray(a,a+n):X.slice(a,a+n)),y:Array.from(Y.subarray?Y.subarray(a,a+n):Y.slice(a,a+n)),c,al})},
      rect(x,y,w,h,c,al){if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}r.add({k:1,x:[x,x+w],y:[y,y+h],c,al})},
      line(a,n,closed,w,c,al){r.add({k:2,x:Array.from(X.subarray(a,a+n)),y:Array.from(Y.subarray(a,a+n)),closed,w,c,al})},
      face(s,x,y,w,h,c,al){r.add({k:3,x:[x,x+w],y:[y,y+h],s,c,al})}};
    let pass=0,at=0;const keep=[a11,a12,a21,a22,dx,dy,size1,clips,pen.globalAlpha],go=()=>{at=0;pen.setTransform();clips=null;pen.globalAlpha=1;pen.globalCompositeOperation='source-over';rec=r;api.rec=r;try{paint(r)}finally{rec=null;api.rec=null}};
    go();const live=r.live;if(r.deep){pass=1;r.K=64;r.live=[];go();r.live=live}[a11,a12,a21,a22,dx,dy,size1,clips,pen.globalAlpha]=keep;
    /* back to metres */
    for(const s of list){s.z=s.x.map((v,i)=>s.x2?(s.x2[i]-v)/r.K:0);s.x=s.x.map(v=>v/r.S);s.y=s.y.map(v=>-v/r.S)}
    r.list=list;return r;
  }
  /* writes recorded shapes into a mesh. at: how far into the piece they stand; how(shape,colour) sets the colour and kind; both: also draw the backs */
  function keep(r,w,at,how,both){
    for(const s of r.list){
      const c=rgba(s.c);how(s,c);const x=s.x,y=s.y,z=s.z,two=both&&!s.cull;
      if(s.k==1){const hw=(x[1]-x[0])/2,hh=(y[0]-y[1])/2,flat=!both&&z[0]==z[1];if(flat&&!s.sway&&hw<32&&hh<32){w.box((x[0]+x[1])/2,(y[0]+y[1])/2,z[0]+at,hw,hh)}else{const a=[x[0],y[0],z[0]+at],b=[x[1],y[0],z[1]+at],d=[x[1],y[1],z[1]+at],e=[x[0],y[1],z[0]+at];w.quad(a,b,d,e);if(two)w.quad(a,e,d,b)}continue}
      if(s.k==3){const q=s.s,uv=(u,v)=>{w.t=((v<<16)|u)>>>0},Z=z[0]+at,A=()=>{uv(q.u0,q.v0);w.v(x[0],y[0],Z)},B=()=>{uv(q.u1,q.v0);w.v(x[1],y[0],Z)},C=()=>{uv(q.u1,q.v1);w.v(x[1],y[1],Z)},D=()=>{uv(q.u0,q.v1);w.v(x[0],y[1],Z)};A();B();C();A();C();D();w.t=WHITE;continue}
      const sw=s.sway,sx=sw?round(sw[1]*1000):0,sy=sw?round(sw[2]*1000):0;
      if(s.k==2){                                        /* a line: a ribbon, widened across its own direction, or upwards when it runs away from you */
        const hw=s.w/r.S/2,n=x.length,deep=z.some(v=>abs(v-z[0])>.01),m=s.closed?n:n-1;
        for(let i=0;i<m;i++){const j=(i+1)%n;let nx=0,ny=hw;if(!deep){const ux=x[j]-x[i],uy=y[j]-y[i],l=hypot(ux,uy)||1;nx=-uy/l*hw;ny=ux/l*hw}
          w.quad([x[i]-nx,y[i]-ny,z[i]+at],[x[j]-nx,y[j]-ny,z[j]+at],[x[j]+nx,y[j]+ny,z[j]+at],[x[i]+nx,y[i]+ny,z[i]+at])}continue}
      const n=x.length;let t;if(n==4&&s.x2)t=[0,1,2,0,2,3];else if(s.x2&&z.some(v=>abs(v-z[0])>.01))t=tris(x.map((v,i)=>v+z[i]*.7),y.map((v,i)=>v+z[i]*.4),0,n);else t=tris(x,y,0,n);
      for(let i=0;i<t.length;i++){const p=t[i];w.v(x[p],y[p],z[p]+at,sx,sy)}
      if(two)for(let i=0;i<t.length;i+=3)for(const p of[t[i],t[i+2],t[i+1]])w.v(x[p],y[p],z[p]+at,sx,sy);
    }
  }

  /* ================= STARTING, AND STARTING AGAIN ================= */
  /* returns the canvas to use, which is a new one if this chip turned out not to work */
  function init(c){
    let want=null;try{want=new URLSearchParams(location.search).get('gl')||sessionStorage.getItem('skiesGL')}catch{}if(want=='0')return c;
    const o={alpha:false,antialias:true,depth:true,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:want!='1'};
    try{gl=c.getContext('webgl2',o)||c.getContext('webgl',o)}catch{gl=null}if(!gl)return c;cvs=c;
    try{build();if(!works())throw Error('wrong picture')}catch(e){console.warn('8 Skies paints without the graphics chip:',e.message);gl=null;const n=c.cloneNode();c.replaceWith(n);return n}
    on=true;
    c.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();lostAt=performance.now();gen++;texs.clear();spare.length=0;smearTex=null;
      /* if the phone never gives the chip back, open again without it */
      setTimeout(()=>{if(gl.isContextLost()&&!document.hidden){try{sessionStorage.setItem('skiesGL','0')}catch{}location.reload()}},5000)});
    c.addEventListener('webglcontextrestored',()=>{gen++;texs.clear();spare.length=0;smearTex=null;bound=held=null;pFlat=null;try{build();for(const f of onReset)f(true)}catch{location.reload()}});
    return c;
  }
  /* paints a pictogram or a sign on the sheet before it is needed */
  const prime=(name,t)=>{if(on)name?icon(name):word(t,'Overpass,"Trebuchet MS",sans-serif',true)};
  const api={init,pen,begin,run,prime,chunk,car,echo,smearOut,writer,mesh,dropMesh,record,keep,forget,grab,free,warm,onReset,rec:null,shift,get shade(){return shadeSpot()},read,rgba,PATH,
    size(w,h,p){VW=w;VH=h;PR=p;const a=max(1,round(w*p)),b=max(1,round(h*p));if(cvs.width!=a)cvs.width=a;if(cvs.height!=b)cvs.height=b},
    look(v){view=v},get on(){return on},get gen(){return gen},get epoch(){return epoch},get gl(){return gl},get lost(){return on&&gl.isContextLost()},get white(){return WHITE},get stats(){return {verts:vn,index:inn,jobs:nj,texs:texs.size}}};
  return api;
})();
