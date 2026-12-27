/* EVERYTHING THAT STANDS ON THE ISLAND: houses, trees, lamps, boats. Each of them was modelled once (see the isle folder) in three versions,
   from near, from a distance and from far away, and packed into props.bin. The graphics chip draws all copies of one thing in one go. */
'use strict';
const Props=(()=>{
  let T=null,head=null,raw=null,base=0,job=null,solidM=null,leafM=null,shadeM1=null,shadeM2=null,signT=null;const kept=new Map();
  const load=()=>job||=(async()=>{try{const r=await fetch('props.bin');if(!r.ok)throw Error(r.status);raw=await Models.unzip(await r.arrayBuffer());const n=raw[0]|raw[1]<<8|raw[2]<<16|raw[3]<<24;head=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+n)));base=4+n;let i=0;for(const k in head.models){const m=head.models[k];m.id=k;m.nr=i++;m.r=Math.hypot(...[0,1,2].map(e=>Math.max(-m.lo[e],m.hi[e])))}}catch{raw=head=null;job=null}return !!head})();
  /* names on signs are painted here with the game's own letters */
  function signs(){
    const W=2048,H=1024,K=ECO>1?.5:1,c=document.createElement('canvas');c.width=W*K;c.height=H*K;const q=c.getContext('2d');q.scale(K,K);q.fillStyle='#0c0f16';q.fillRect(0,0,W,H);let x=8,y=4,row=0;const at=[];
    for(const [text,style,asp] of head.signs||[]){
      const tall=asp<1,h=style.px||56,w=Math.min(W-16,Math.round((tall?h/asp:h*asp)/8)*8);if(x+w+8>W){x=8;y+=row+4;row=0}row=Math.max(row,h);q.save();q.beginPath();q.rect(x,y,w,h);q.clip();q.fillStyle=style.bg||'#0c0f16';q.fillRect(x,y,w,h);
      if(style.rim){q.strokeStyle=style.rim;q.lineWidth=h*.07;q.strokeRect(x+h*.07,y+h*.07,w-h*.14,h-h*.14)}
      q.textAlign='center';q.textBaseline='middle';let s=h*(style.k||.74);const font=()=>q.font=`900 ${s}px Overpass,sans-serif`;font();const room=w*(style.rim?.84:.93),lines=text.split('|');s/=lines.length>1?lines.length*.62+.35:1;font();const wide=Math.max(...lines.map(l=>q.measureText(l).width));if(wide>room){s*=room/wide;font()}
      lines.forEach((l,i)=>{const Y=y+h*(.54+(i-(lines.length-1)/2)*(.86/lines.length));if(style.glow){q.shadowColor=style.glow;q.shadowBlur=h*.22}q.fillStyle=style.fg||'#fff';q.fillText(l,x+w/2,Y);if(style.glow){q.fillText(l,x+w/2,Y);q.shadowBlur=0}});q.restore();
      at.push([x/W,y/H,(x+w)/W,(y+h)/H,tall]);x+=w+8;
    }
    if(y+row>H)console.warn('signs do not fit',y+row);signT=new T.CanvasTexture(c);signT.flipY=false;signT.generateMipmaps=true;signT.minFilter=T.LinearMipmapLinearFilter;signT.anisotropy=ECO<2?4:1;head.at=at;
  }
  /* the numbers of one version of a model, ready for the graphics chip */
  function shape(name,l){
    const key=name+l;let g=kept.get(key);if(g)return g;const M=head.models[name],[n,m,at]=M.L[l],w=raw,p=new Int16Array(n*4),q=new Int8Array(n*4),c=new Uint8Array(n*4),I=n>65535?new Uint32Array(m):new Uint16Array(m);let o=base+at;
    for(let k=0;k<3;k++){let v=0;for(let j=0;j<n;j++){const d=w[o+j]|w[o+n+j]<<8;v=(v+(d&1?-(d+1)/2:d/2))<<16>>16;p[j*4+k]=v}o+=n*2}
    const X=new Int8Array(n),Y=new Int8Array(n);for(const s of[X,Y]){let v=0;for(let j=0;j<n;j++)s[j]=v=(v+w[o+j])<<24>>24;o+=n}
    for(let j=0;j<n;j++){let x=X[j]/127,y=Y[j]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const t=x;x=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(t))*(y<0?-1:1)}const e=127/(Math.hypot(x,y,z)||1);q[j*4]=Math.round(x*e);q[j*4+1]=Math.round(y*e);q[j*4+2]=Math.round(z*e);c[j*4+3]=w[o+j]}o+=n;
    const D=o+n;for(let j=0;j<n;j++){const [r,g2,b,k,s]=head.mats[w[o+j]];p[j*4+3]=k+s*32;let R=r,G=g2,B=b;if(k==2||k==3||k==11||k==14){R=w[D+j];G=w[D+n+j];B=w[D+2*n+j];if(k==14){const a=head.at[R];if(a){const u=G/255,v=B/255;const Z=256;/* a tall sign lies on its side in the picture */if(a[4]){G=(a[0]+(a[2]-a[0])*(1-v))*Z;B=(a[1]+(a[3]-a[1])*(1-u))*Z}else{G=(a[0]+(a[2]-a[0])*u)*Z;B=(a[1]+(a[3]-a[1])*(1-v))*Z}}}}c[j*4]=R;c[j*4+1]=G;c[j*4+2]=B}o=D+3*n;
    let v=0;for(let j=0;j<m;j++){const d=w[o+j]|w[o+m+j]<<8;v=(v+(d&1?-(d+1)/2:d/2))<<16>>16;I[j]=v&65535}
    g={pos:new T.BufferAttribute(p,4),nrm:new T.BufferAttribute(q,4,true),col:new T.BufferAttribute(c,4,true),idx:new T.BufferAttribute(I,1),n:m/3};kept.set(key,g);return g;
  }
  const VERT=`attribute vec4 pos,nrm,col,iP,iQ;attribute vec2 iC;uniform float time;varying vec4 vC,vT,vQ,vW;varying vec3 vN,vO;
    vec3 turn(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    vec3 open_(float f){return vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;}
    void main(){float s=floor(pos.w/32.+.001),k=pos.w-s*32.;vec3 p=pos.xyz*iP.w,w=turn(p,iQ)+iP.xyz;
      if(k==9.){float e=min(3.,p.y)*.016;w.xz+=vec2(sin(time*1.9+w.x*.31+w.z*.23+p.y*.5),cos(time*1.6+w.x*.27-w.z*.33))*e;}
      vC=col;vT=vec4(s==1.?open_(iC.x):s==2.?open_(iC.y):vec3(1.),fract(iP.x*.731+iP.z*.417));vQ=vec4(p,k);vO=nrm.xyz;vN=turn(nrm.xyz,iQ);vW=vec4(w,iP.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
  const FRAG=()=>`precision highp float;varying vec4 vC,vT,vQ,vW;varying vec3 vN,vO;uniform sampler2D signT,grain;${Air.SKY}${Air.FOG}${Air.LIGHT}uniform sampler2D shadeT;uniform vec4 picR;
    float shade(vec3 w,vec3 N,float up,float own){float h=texture2D(shadeT,(w.xz-picR.xy)*picR.z).r;return h*sunny(w,N,mix(mix(bakeAt(w.xz+N.xz*3.2).a,1.,smoothstep(3.,15.,up)),1.,own));}
    float bar(float x,float w,float e){return smoothstep(-e,e,x)*smoothstep(-e,e,w-x);}
    /* a joint between two boards or bricks: never thinner than a pixel, but fainter instead */
    float seam(float f,float w,float e){float d=min(f,1.-f),W=max(w,e);return (1.-smoothstep(W*.45,W*1.15,d))*min(1.,w/W);}
    vec3 warm(float r){return r<.34?vec3(1.,.80,.46):r<.62?vec3(1.,.70,.36):r<.8?vec3(1.,.90,.70):r<.92?vec3(.62,.84,1.):vec3(1.,.62,.62);}
    void main(){
      vec3 w=vW.xyz,q=vQ.xyz,N=normalize(vN),O=normalize(vO),b=vC.rgb*vT.rgb,V=eye-w;float k=floor(vQ.w+.5),ao=vC.a,dist=length(V),spec=0.,gloss=0.,up=w.y-vW.w;V/=dist;
#if TWO>0
      if(!gl_FrontFacing&&k!=9.)N=-N;
#endif
      vec3 t=abs(O.y)>.94?vec3(1.,0.,0.):normalize(vec3(O.z,0.,-O.x)),bt=cross(O,t);vec2 p=vec2(dot(q,t),dot(q,bt)),fw=fwidth(p)+1e-4;float px=max(fw.x,fw.y);
      vec3 o;float glow=0.;
      if(k==0.){b*=.97+.06*texture2D(grain,p*.09).r;}
#if DETAIL>0
      else if(k==5.){vec2 g=p/vec2(.27,.36),e=fw/vec2(.27,.36);float a=1.-smoothstep(.3,1.,e.x),c=1.-smoothstep(.3,1.,e.y);float r=fract(g.x)-.5,l=fract(g.y);b*=1.+a*(.16-1.4*r*r)-seam(fract(g.x),.05,e.x)*.16*a-c*.30*smoothstep(.16+e.y,.0,l)*min(1.,.16/(e.y+.04))+(h2(floor(g)+vT.w)-.5)*.17*a*c;b*=.92+.20*texture2D(grain,p*.045).r;}
      else if(k==6.){bool lie=abs(O.y)>.94;float g=(lie?p.y:p.x)/.17,e=(lie?fw.y:fw.x)/.17,a=1.-smoothstep(.45,1.2,e);b*=1.-a*.36*seam(fract(g),.055,e)+(h2(vec2(floor(g),vT.w))-.5)*.15*a;b*=.93+.16*texture2D(grain,lie?p*vec2(.05,.8):p*vec2(.8,.05)).g*(1.-smoothstep(.02,.12,px));}
      else if(k==7.){vec2 g=p/vec2(.27,.09),e=fw/vec2(.27,.09);g.x+=.5*mod(floor(g.y),2.);float a=1.-smoothstep(.45,1.2,max(e.x,e.y));vec2 f=fract(g);b*=1.+(h2(floor(g))-.5)*.26*a;b=mix(b,vec3(.67,.63,.57),max(seam(f.x,.035,e.x),seam(f.y,.09,e.y))*.42*a);b*=.92+.18*texture2D(grain,p*.05).r;}
      else if(k==8.){vec2 g=p/vec2(.62,.33),e=fw/vec2(.62,.33);g.x+=h2(vec2(floor(g.y),3.))*.8;float a=1.-smoothstep(.45,1.2,max(e.x,e.y));vec2 f=fract(g);b*=1.+(h2(floor(g))-.5)*.20*a;b*=1.-.30*a*max(seam(f.x,.045,e.x),seam(f.y,.07,e.y));b*=.90+.22*texture2D(grain,p*.06).r;}
      else if(k==10.){float g=p.x/.24,a=1.-smoothstep(.2,.7,fw.x/.24);b*=1.+a*.16*sin(g*6.283);b*=.94+.12*texture2D(grain,p*vec2(.12,.02)).r;}
      else if(k==13.){float s=texture2D(grain,vec2(.31,w.y*.021)+w.xz*.0011).r,m=texture2D(grain,w.xz*.031+w.y*.017).g;b*=.80+.30*s+.24*(m-.2)+.10*texture2D(grain,(w.xz+w.y)*.13).b*(1.-smoothstep(20.,90.,dist));}
#endif
      else if(k==16.){float an=atan(q.x,q.z)*length(q.xz)*3.2;b*=.80+.34*texture2D(grain,vec2(an*.30,q.y*.05)).g;b*=1.-.20*smoothstep(.22,.0,fract(q.y*1.5+.12*sin(an*2.)))*(1.-smoothstep(.1,.5,px));}
      else if(k==12.){b*=.97+.06*texture2D(grain,w.xz*.05).r;}
      else if(k==9.){b*=.90+.20*vT.w;}
      else if(k==4.){gloss=.10;spec=.6;}
      if(k==2.){                                            /* a window: a dark room with curtains by day, lit at night in some of the houses */
        float id=floor(vC.r*255.+.5)+floor(vT.w*97.+.01),r=h2(vec2(id,floor(vT.w*31.+.01))),r2=h2(vec2(id+3.7,5.1));vec2 u=vC.gb;float cur=smoothstep(.02,.0,min(u.x,1.-u.x)-.10-.16*r2)*step(.25,r2),on=step(.42,r)*night;
        vec3 day=mix(vec3(.10,.14,.18),vec3(.20,.25,.29),u.y);day=mix(day,vec3(.78,.76,.70),cur*.55);vec3 lit=warm(r2)*(.52+.42*u.y+.25*exp(-9.*dot(u-vec2(.5,.95),u-vec2(.5,.95))));lit*=1.-.34*cur*(1.-.6*u.y);
        vec3 L=mix(gnd,amb,.5+.5*N.y);vec3 R=reflect(-V,N);float f=.10+.62*pow(1.-max(0.,dot(V,N)),3.);o=mix(day*(L+sun*.35*max(0.,dot(N,sunD))),lit,on);o=mix(o,skyAt(vec3(R.x,abs(R.y)*.9+.05,R.z)),f*(1.-.6*on));o+=min(vec3(1.),sunC)*pow(max(0.,dot(R,sunD)),90.)*.5*(1.-night);gl_FragColor=vec4(fogged(o,w),1.);return;}
      if(k==11.){                                           /* a shop behind glass, bright at night: shelves, a warm room with lamps, or a cafe */
        float id=floor(vC.r*255.+.5)+floor(vT.w*97.+.01),sort=ao<.1?.6:h2(vec2(id,9.1));vec2 u=vC.gb;vec3 tan=normalize(vec3(N.z,0.,-N.x));float vn=max(.3,dot(V,N));vec2 par=vec2(dot(V,tan),V.y)/vn;vec2 z=p-par*vec2(1.,.5)*1.3;      /* the back wall lies a good metre behind the glass */
        float fine=1.-smoothstep(.05,.16,px);vec3 back=warm(h2(vec2(id,2.3)))*vec3(1.,.95,.88),in_=back*(.50+.42*u.y);
        if(sort<.5){float sh=fract(z.y/.7),c=floor(z.x/.42),d=floor(z.y/.7),col=h2(vec2(c+id,d));vec3 goods=mix(vec3(.62,.5,.4),.5+.4*cos(6.283*(col+vec3(0.,.33,.67))+id*.7),.55);float item=step(.1,sh)*step(sh,.35+.45*h2(vec2(c,d+id)))*step(.16,fract(z.x/.42))*step(.22,col);in_=mix(in_,goods*back*(.6+.4*u.y),item*.75*fine);in_*=1.-.3*step(sh,.08)*fine;}
        else{float x=fract(z.x/1.5+.3)-.5,lamp=exp(-60.*(x*x+(u.y-.78)*(u.y-.78)*2.2));in_+=back*lamp*1.1;float a=step(abs(x),.17)*step(u.y,.42+.12*h2(vec2(floor(z.x/1.5+.3),id)))+step(abs(x),.32)*step(abs(u.y-.24),.025);in_*=1.-.62*min(1.,a)*fine;in_*=sort>.78?vec3(1.,.86,.92):vec3(1.);}
        in_+=back*.45*smoothstep(.09,.0,abs(u.y-.95))*(.4+.6*night);
        vec3 L=mix(gnd,amb,.6),R=reflect(-V,N);float f=.12+.6*pow(1.-max(0.,dot(V,N)),3.);o=mix(in_*L*.62,in_*1.06,.22+.78*night);o=mix(o,skyAt(vec3(R.x,abs(R.y)*.9+.05,R.z)),f*(1.-.7*night));gl_FragColor=vec4(fogged(o,w),1.);return;}
      if(k==3.){                                            /* a tall house: rows of windows. Colours carry the kind of front and the number of the window */
        float st=floor(vC.r*255.+.5),va=mod(st,8.);vec2 g=vC.gb*255.,f=fract(g),i=floor(g),e=fwidth(g);float a=1.-smoothstep(.3,1.1,max(e.x,e.y)),win;
        vec4 m=va<.5?vec4(.24,.76,.26,.82):va<1.5?vec4(.0,1.,.30,.84):va<2.5?vec4(.05,.95,.07,.93):va<3.5?vec4(.32,.68,.10,.90):vec4(.14,.86,.18,.88);
        float wx=va==1.?1.:bar(f.x-m.x,m.y-m.x,e.x),near=1.-smoothstep(.02,.09,max(e.x,e.y)),mean=(m.y-m.x)*(m.w-m.z),frame=0.;win=wx*bar(f.y-m.z,m.w-m.z,e.y);
        vec2 c=(f-m.xz)/(m.yw-m.xz);if(va==1.)c.x=fract(f.x*2.);
        if(near>.01){vec2 z=min(c,1.-c)*(m.yw-m.xz);frame=1.-smoothstep(.0,e.x*1.5+.022,min(z.x,z.y)-.012);if(va!=2.&&va!=3.)frame=max(frame,1.-smoothstep(.0,e.x*1.5,abs(c.x-.5)*(m.y-m.x)-.010));if(va==0.||va==4.)frame=max(frame,1.-smoothstep(.0,e.y*1.5,abs(c.y-.62)*(m.w-m.z)-.012));frame*=near;}
        win=mix(mean,win,a);
        float r=h2(i+st*1.7+floor(vT.w*53.+.01)),fl=h2(vec2(i.y,st+floor(vT.w*53.+.01)));float on=step(va==2.?.48:.54,r*.75+fl*.25)*night,cu=h2(i+7.7);vec3 lit=warm(h2(i.yx+3.1)*.93)*(.50+.5*c.y);lit*=1.-.35*step(cu,.45)*step(.55-cu*.6,c.y)*a;
        vec3 L=mix(gnd,amb,.5+.5*N.y),wall=vT.rgb*(.9+.1*texture2D(grain,p*.03).r);float sh=shade(w,N,up,0.);vec3 R=reflect(-V,N);vec3 glass=mix(vec3(.09,.13,.17),vec3(.16,.21,.26),f.y)*L+skyAt(vec3(R.x,abs(R.y)*.8+.08,R.z))*(.24+.5*pow(1.-max(0.,dot(V,N)),3.));
        o=wall*(L*ao+sun*max(0.,dot(N,sunD))*sh);o+=wall*bakeAt(w.xz+N.xz*4.).rgb*exp(-up*.09)*.9;glass=mix(glass,lit,mix(night*.42,on,a));glass=mix(glass,wall*1.1*(L+.25*on),frame*.8);glass*=1.-.45*smoothstep(.80,1.,c.y)*near*(1.-on*.6);float sill=near*wx*bar(f.y-m.z+.045,.045,e.y);o*=1.+.35*sill;o=mix(o,glass,win);gl_FragColor=vec4(fogged(o,w),1.);return;}
      if(k==1.){o=b*(.90+.26*night);gl_FragColor=vec4(fogged(o,w),1.);return;}
      if(k==14.){vec3 s=texture2D(signT,vC.gb*(255./256.)).rgb;o=s*mix(mix(gnd,amb,.6)+sun*.4*max(0.,dot(N,sunD))+.18,vec3(1.12),night);gl_FragColor=vec4(fogged(o,w),1.);return;}
      vec3 L=mix(gnd,amb,.5+.5*N.y)*ao;float nl=dot(N,sunD),sh=shade(w,N,up,k==9.?1.:0.);
      if(k==9.){float th=max(0.,dot(-V,sunD));L+=sun*(max(0.,(nl+.45)/1.45)*mix(.35,1.,ao)*mix(.45,1.,sh)+.35*pow(th,3.)*sh*ao);}else L+=sun*max(0.,nl)*sh*(.55+.45*ao);
      o=b*L;o+=b*bakeAt(w.xz+N.xz*1.5).rgb*exp(-max(0.,up)*.13)*(k==9.?.8:1.1)*(.35+.65*ao);
      if(k==4.||k==15.){vec3 R=reflect(-V,N);float f=gloss+.5*pow(1.-max(0.,dot(V,N)),3.);if(k==15.)f+=.15;vec3 s=R.y>0.?skyAt(R):mix(low,gnd*.5,min(1.,-R.y*4.));o=mix(o,s,f)+min(vec3(1.),sunC)*pow(max(0.,dot(R,sunD)),60.)*.5*sh;}
      o+=beam(w,b);gl_FragColor=vec4(fogged(o,w),1.);}`;
  function open(three,grain){
    T=three;kept.clear();signs();const u={...Air.U,grain:{value:grain},signT:{value:signT}},m=two=>new T.ShaderMaterial({defines:{DETAIL:ECO<3?1:0,TWO:two,SHADOW:Air.SHADOW},uniforms:u,vertexShader:VERT,fragmentShader:FRAG(),side:two?2:0});
    solidM=m(0);leafM=m(1);
  }
  /* a pile of copies of one version of a model. Ten numbers each: place, size, turn, two colours */
  function pile(name,l,cap=8,m){
    const M=head.models[name],s=shape(name,l),g=new T.InstancedBufferGeometry();g.setIndex(s.idx);g.setAttribute('pos',s.pos);g.setAttribute('nrm',s.nrm);g.setAttribute('col',s.col);
    const o={name,l,M,cap,n:0,mesh:null,data:null,buf:null,sig:0,grow(c){/* three.js remembers how many copies fitted the first time and would never draw more than that */g._maxInstanceCount=undefined;o.cap=c;const d=new Float32Array(c*10);if(o.data)d.set(o.data);o.data=d;const b=o.buf=new T.InstancedInterleavedBuffer(d,10);b.setUsage(T.DynamicDrawUsage);g.setAttribute('iP',new T.InterleavedBufferAttribute(b,4,0));g.setAttribute('iQ',new T.InterleavedBufferAttribute(b,4,4));g.setAttribute('iC',new T.InterleavedBufferAttribute(b,2,8))},
      put(x,y,z,k,qx,qy,qz,qw,a,b){if(o.n>=o.cap)o.grow(o.cap*2);const d=o.data,i=o.n++*10;d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=k/M.u;d[i+4]=qx;d[i+5]=qy;d[i+6]=qz;d[i+7]=qw;d[i+8]=a;d[i+9]=b},
      /* takes over what lies on another pile of the same thing */
      take(p){while(o.n+p.n>o.cap)o.grow(o.cap*2);o.data.set(p.data.subarray(0,p.n*10),o.n*10);o.n+=p.n},
      done(){g.instanceCount=o.n;o.mesh.visible=o.n>0;if(o.n){o.buf.clearUpdateRanges?.();o.buf.addUpdateRange?.(0,o.n*10);o.buf.needsUpdate=true}}};
    o.grow(cap);o.mesh=new T.Mesh(g,m||(M.two?leafM:solidM));o.mesh.frustumCulled=false;o.mesh.renderOrder=l;o.mesh.visible=false;return o;
  }
  return {load,open,pile,shape,get head(){return head},get mats(){return [solidM,leafM]},VERT};
})();
