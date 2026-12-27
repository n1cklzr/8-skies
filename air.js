/* THE AIR OVER THE ISLAND: the sky, the sun, the haze and the light. Every world has its own, and between two worlds they blend.
   Everything that is drawn on the island takes its light from here, so that all of it belongs together. */
'use strict';
const Air=(()=>{
  const U={},mood=new Float64Array(8);let T=null,set1=false,dome=null;
  /* how high the sun stands and how strong it is */
  const SUNS={[COAST]:[.75,1.05],[BRIDGE]:[.2,.95],[CITY]:[.6,.2],[SNOW]:[.4,.95],[CANYON]:[.72,1.1],[JUNGLE]:[.62,.95],[DESERT]:[.6,.34],[HARBOUR]:[.5,.24]};
  const SKY=`
    uniform vec3 top,mid,low,sunC,sunD;uniform float night,time,cloudy;
    float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 skyAt(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(low,mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.2,.8,y));float s=max(0.,dot(d,sunD));return c+sunC*(pow(s,18.)*.22);}`;
  const FOG=`uniform vec3 eye;uniform float far;vec3 fogged(vec3 c,vec3 p){vec3 d=p-eye;float l=length(d);float f=smoothstep(.10,1.,l/far);return mix(c,skyAt(vec3(d.x,max(0.,d.y),d.z)/l),f*f*.45+f*.55);}`;
  /* light: from the sky, the sun with its shadows, the street lamps (a picture of the island from above) and your own headlights */
  const LIGHT=`
    uniform vec3 sun,amb,gnd,lampP,lampD;uniform sampler2D bakeT;uniform vec4 bakeR;
#if SHADOW>0
    uniform highp sampler2DShadow shadowT;uniform mat4 shadowM;uniform float shadowS;
#endif
    vec4 bakeAt(vec2 p){vec2 q=(p-bakeR.xy)*bakeR.z;vec4 t=texture2D(bakeT,q);t.rgb*=night;return mix(vec4(0.,0.,0.,1.),t,step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.));}
    float sunny(vec3 w,vec3 n,float def){
#if SHADOW>0
      vec3 s=(shadowM*vec4(w+n*.14,1.)).xyz;vec2 e=abs(s.xy-.5);float m=smoothstep(.5,.43,max(e.x,e.y));
      if(m>0.&&s.z<1.){float a=shadowS;float q=texture(shadowT,s+vec3(-a,-a*.4,0.))+texture(shadowT,s+vec3(a*.4,-a,0.))+texture(shadowT,s+vec3(a,a*.4,0.))+texture(shadowT,s+vec3(-a*.4,a,0.));return mix(def,q*.25,m);}
#endif
      return def;}
    vec3 beam(vec3 w,vec3 b){if(night<.26)return vec3(0.);vec3 d=w-lampP;float l=length(d);float q=dot(d/l,lampD);return b*vec3(1.,.92,.72)*(night-.25)*pow(smoothstep(.8,.995,q),1.5)*(1.-smoothstep(8.,85.,l))*smoothstep(1.,7.,l)*1.3;}`;
  function open(three,shadow){
    T=three;const v=(x=0,y=0,z=0)=>({value:new T.Vector3(x,y,z)}),n=x=>({value:x});
    Object.assign(U,{top:v(),mid:v(),low:v(),sunC:v(),sunD:v(.4,.5,.3),night:n(0),time:n(0),cloudy:n(ECO>2?0:1),eye:v(),far:n(1500),sun:v(),amb:v(),gnd:v(),lampP:v(0,-999,0),lampD:v(0,0,-1),bakeT:n(blank()),bakeR:{value:new T.Vector4(0,0,0,0)},shadowT:n(null),shadowM:{value:new T.Matrix4()},shadowS:n(.0006),cave:n(0)});
    Air.SHADOW=shadow?1:0;set1=false;mood.fill(0);
    dome=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({uniforms:U,side:1,depthWrite:false,
      vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}',
      fragmentShader:`precision highp float;varying vec3 d;${SKY}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 n=normalize(d);vec3 c=skyAt(n);float s=dot(n,sunD);c=mix(c,min(vec3(1.),sunC+.25),smoothstep(.9986,.9990,s));
          if(night>.3&&n.y>.02){vec2 q=n.xz/(n.y+.35)*46.;vec2 i=floor(q);float k=h2(i);vec2 o=fract(q)-.5-(vec2(h2(i+7.),h2(i+13.))-.5)*.7;c+=vec3(.9,.93,1.)*step(.86,k)*smoothstep(.09,.02,length(o))*(night-.3)*1.4*smoothstep(.02,.2,n.y);}
          if(cloudy>.5&&n.y>.03){vec2 q=n.xz/(n.y+.12)*1.7+time*.006;float k=vn(q)*.6+vn(q*2.3+3.)*.28+vn(q*5.1)*.12;float a=smoothstep(.52,.78,k)*smoothstep(.03,.22,n.y);vec3 w=mix(mix(low,vec3(1.),.72),mid*1.25,night);c=mix(c,w*(.9+.18*smoothstep(.55,.9,k)),a*(.85-.45*night));}
          gl_FragColor=vec4(c,1.);}`}));dome.frustumCulled=false;dome.renderOrder=50;      /* last of the solid things and as far away as possible: only the sky that can be seen is painted */
    return U;
  }
  function blank(){const t=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1,T.RGBAFormat);t.needsUpdate=true;return t}
  /* m: how much of each world there is where you are */
  function light(m,dt){
    const k=set1?1-Math.exp(-dt*1.1):1;set1=true;let t=0;for(let w=0;w<8;w++)t+=mood[w]+=(m[w]-mood[w])*k;const lerp=(a,b,q)=>a+(b-a)*q;
    const sum=f=>{const o=[0,0,0];for(let w=0;w<8;w++){const c=f(w),q=mood[w]/t/255;o[0]+=c[0]*q;o[1]+=c[1]*q;o[2]+=c[2]*q}return o},one=f=>{let o=0;for(let w=0;w<8;w++)o+=f(w)*mood[w]/t;return o};
    const tp=sum(w=>WORLDS[w].top),md=sum(w=>WORLDS[w].mid),lw=sum(w=>WORLDS[w].low),sc=sum(w=>WORLDS[w].sun),el=one(w=>SUNS[w][0]),pw=one(w=>SUNS[w][1]),nt=one(w=>WORLDS[w].night),set=(u,a,q=1)=>U[u].value.set(a[0]*q,a[1]*q,a[2]*q);
    set('top',tp);set('mid',md);set('low',lw);set('sunC',sc);U.night.value=nt;const c=Math.sqrt(1-el*el*.8);U.sunD.value.set(-.55*c,el,.83*c).normalize();
    set('sun',[sc[0]*pw,sc[1]*pw*.97,sc[2]*pw*.9],.72);const a=lerp(.70,.78,nt);set('amb',[lerp(md[0],1,.5)*a,lerp(md[1],1,.47)*a,lerp(md[2],1,.5)*a]);set('gnd',[lerp(lw[0],.5,.5)*.5,lerp(lw[1],.5,.5)*.48,lerp(lw[2],.55,.5)*.52]);
  }
  return {U,SKY,FOG,LIGHT,SUNS,SHADOW:0,open,light,jump(){set1=false},get dome(){return dome},close(){dome?.geometry.dispose();dome=null}};
})();
