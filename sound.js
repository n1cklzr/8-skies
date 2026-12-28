/* SOUND: engine notes, effects and an original soundtrack for every world. Everything is made in code; there are no recordings. */
'use strict';
const Sound=(()=>{
  let ac=null,top,muted=false,out,sfx,mus,tune,echo,noise,eng=null,lastSet=0;
  const gain=(v,to)=>{const n=ac.createGain();n.gain.value=v;n.connect(to);return n};
  const osc=(type,f,to)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.connect(to);o.start();return o};
  const filt=(type,f,q,to)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
  const loop=(type,f,q,to)=>{const s=ac.createBufferSource(),g=gain(0,to),b=filt(type,f,q,g);s.buffer=noise;s.loop=true;s.connect(b);s.start();return {f:b.frequency,g:g.gain}};
  const shaper=(k,to)=>{const s=ac.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++)c[i]=Math.tanh((i/128-1)*k);s.curve=c;s.connect(to);return s};

  /* browsers only allow sound after a tap, so this runs on the first one */
  function wake(){
    try{
      if(!ac){
        ac=new (window.AudioContext||window.webkitAudioContext)();
        out=ac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=5;top=ac.createGain();top.gain.value=muted?0:1;top.connect(ac.destination);out.connect(top);
        sfx=gain(Save.set.sfx,out);mus=gain(Save.set.music,out);const air=filt('peaking',1700,.6,mus);air.gain.value=5;tune=air;
        noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);{const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
        const wet=gain(.32,tune),d=ac.createDelay(1),f=gain(.36,d);d.delayTime.value=.31;d.connect(f);d.connect(wet);echo=gain(1,filt('highpass',500,.5,d));
        engine();setInterval(schedule,60);
      }
      if(ac.state!='running'&&!document.hidden)ac.resume().catch(()=>{});
    }catch{ac=null}
  }
  function levels(){if(!ac)return;sfx.gain.setTargetAtTime(Save.set.sfx,ac.currentTime,.05);mus.gain.setTargetAtTime(Save.set.music,ac.currentTime,.05)}
  /* everything silent, whatever the settings say: during an advert */
  function mute(v){muted=v;if(ac)top.gain.setTargetAtTime(v?0:1,ac.currentTime,.02)}
  document.addEventListener('visibilitychange',()=>{if(ac)(document.hidden?ac.suspend():ac.resume()).catch(()=>{})});

  /* ================= ENGINE: each car has its own pitch range, gears, roughness and brightness ================= */
  function engine(){
    const e=eng={gear:0,dip:0};
    e.out=gain(0,sfx);const mid=filt('peaking',820,.8,filt('highpass',70,.6,e.out));mid.gain.value=9;e.lp=filt('lowpass',600,.9,mid);const sh=shaper(3.4,e.lp),am=gain(1.25,sh);   /* phone speakers play little below 300 Hz, so the character sits higher up */
    e.a=osc('sawtooth',60,e.ga=gain(.5,am));e.b=osc('triangle',30,e.gb=gain(.5,am));e.c=osc('square',60,e.gc=gain(.18,am));
    e.beat=osc('sine',15,e.depth=gain(0,am.gain));
    e.ev=gain(0,sfx);const bp=filt('lowpass',2600,.6,e.ev);e.s1=osc('sine',300,gain(.5,bp));e.s2=osc('sine',450,gain(.22,bp));e.s3=osc('sawtooth',150,gain(.07,bp));
    e.wind=loop('lowpass',480,.4,sfx);e.rain=loop('highpass',1700,.3,sfx);e.turbo=loop('bandpass',4300,7,sfx);e.skid=loop('bandpass',1500,3,sfx);e.nitro=loop('bandpass',900,1.1,sfx);
    e.siren=gain(0,sfx);const so=osc('square',820,filt('lowpass',1500,.8,e.siren));osc('triangle',.42,gain(300,so.frequency));const so2=osc('sawtooth',1130,filt('lowpass',1300,.8,gain(.35,e.siren)));osc('triangle',.55,gain(260,so2.frequency));
    e.heli=gain(0,sfx);const chop=gain(.5,e.heli);osc('square',11,gain(.5,chop.gain));const hs=ac.createBufferSource();hs.buffer=noise;hs.loop=true;hs.connect(filt('lowpass',420,.8,chop));hs.start();
  }
  /* s: what the car is doing right now, or nothing when not driving */
  function drive(s){
    if(!ac||!eng)return;const t=ac.currentTime,e=eng;if(t-lastSet<.035)return;lastSet=t;
    const k=(p,v,c=.05)=>p.setTargetAtTime(v,t,c),hush=()=>{for(const n of['wind','rain','turbo','skid','nitro'])k(e[n].g,0,.12);k(e.siren.gain,0,.2);k(e.heli.gain,0,.2)};
    if(!s){k(e.out.gain,0,.08);k(e.ev.gain,0,.08);hush();return}
    const c=s.snd,sp=lim(s.v/s.max,0,1);
    if(s.ev){
      const f=c.lo+(c.hi-c.lo)*sp**.9+(s.burn?90:0);k(e.s1.frequency,f);k(e.s2.frequency,f*1.502);k(e.s3.frequency,f*.5);k(e.ev.gain,.05+.07*sp+(s.burn?.04:0));k(e.out.gain,0);
    }else{
      const x=Math.min(.999,sp)*c.g,g=Math.floor(x),lo=g?.45:.14,r=s.idle?.16+.5*(s.rev||0):lo+(1-lo)*(x-g);
      if(g!=e.gear){if(g>e.gear){e.dip=t+.11;if(c.turbo)burst('bandpass',3200,2,.16,.05*c.turbo)}e.gear=g}
      const f=c.lo+(c.hi-c.lo)*r+(s.burn?c.hi*.08:0),load=s.push?1:.55;
      k(e.a.frequency,f,.045);k(e.b.frequency,f/2,.045);k(e.c.frequency,f*1.006,.045);k(e.beat.frequency,f/4,.05);k(e.depth.gain,c.rough*.42*(1.2-r*.7));
      k(e.gc.gain,.08+.2*c.bright);k(e.lp.frequency,480+f*6+c.bright*3600*r*load+(s.burn?900:0));k(e.out.gain,(t<e.dip?.022:.052+.03*load)*(.8+.3*r),.03);
      k(e.turbo.g,(c.turbo||0)*.028*load*r,.1);k(e.turbo.f,2600+3200*r,.1);k(e.ev.gain,0);
    }
    k(e.wind.g,.16*lim(s.v/85,0,1)**2);k(e.wind.f,300+s.v*9);k(e.rain.g,(s.rain||0)*.085,.3);k(e.skid.g,s.skid?.09:0,.04);k(e.nitro.g,s.burn&&!s.ev?.14:s.burn?.05:0,.06);
    k(e.siren.gain,(s.siren||0)*.06,.15);k(e.heli.gain,s.heli?.3:0,.4);
  }

  /* ================= EFFECTS ================= */
  function tone(bus,f,t,len,v,type='sine',o={}){
    const a=ac.createOscillator(),g=ac.createGain();a.type=type;a.frequency.setValueAtTime(f,t);if(o.to)a.frequency.exponentialRampToValueAtTime(o.to,t+(o.in||len));
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.005));g.gain.exponentialRampToValueAtTime(.0001,t+len);
    if(o.lp){const b=filt('lowpass',o.lp,o.q||.8,g);if(o.lpTo)b.frequency.exponentialRampToValueAtTime(o.lpTo,t+len);b.frequency.setValueAtTime(o.lp,t);a.connect(b)}else a.connect(g);
    g.connect(bus);if(o.echo)g.connect(o.echo);a.start(t);a.stop(t+len+.03);
  }
  function hiss(bus,t,len,v,type,f,q=.7){const s=ac.createBufferSource(),g=ac.createGain(),b=filt(type,f,q,g);s.buffer=noise;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b);g.connect(bus);s.start(t,Math.random()*1.5);s.stop(t+len+.02)}
  const on=()=>ac&&ac.state=='running'&&Save.set.sfx>0,now=()=>ac.currentTime;
  const burst=(type,f,q,len,v)=>{if(on())hiss(sfx,now(),len,v,type,f,q)};
  const run=(list,type,v,gap,len)=>{if(on())list.forEach((f,i)=>tone(sfx,f,now()+i*gap,len,v,type))};
  const fx={
    stunt:(f,big)=>run((big?[1,1.25,1.5,2]:[1,1.5]).map(m=>f*m),'triangle',.13,.065,.2),
    coin:n=>{const f=880*2**(Math.min(n,12)/12);run([f,f*1.5],'sine',.075,.05,.13)},
    tap:()=>run([520],'triangle',.07,0,.06),
    cash:()=>run([660,878,1109,1320],'triangle',.11,.06,.24),
    good:()=>run([523,659,784,1047],'triangle',.13,.09,.34),
    bad:()=>run([330,262,196],'sawtooth',.07,.14,.32),
    count:last=>run([last?1175:587],'square',.07,0,last?.5:.16),
    power:()=>run([392,523,659,784,1047],'square',.05,.045,.13),
    crash:()=>{if(!on())return;const t=now();hiss(sfx,t,.5,.75,'lowpass',1400);hiss(sfx,t,.22,.4,'highpass',2600);tone(sfx,120,t,.35,.5,'sine',{to:38});for(let i=0;i<5;i++)tone(sfx,1900+Math.random()*2600,t+.04+i*.05,.12,.04,'triangle')},
    knock:big=>{if(!on())return;const t=now();hiss(sfx,t,.07,big?.34:.2,'bandpass',big?1500:2300);tone(sfx,big?410:620,t,big?.3:.12,big?.16:.08,'triangle',{to:big?330:480});if(big)tone(sfx,90,t,.14,.3,'sine',{to:48})},
    thud:()=>{if(!on())return;hiss(sfx,now(),.14,.4,'lowpass',700);tone(sfx,95,now(),.16,.35,'sine',{to:45})},
    shutter:()=>{burst('highpass',3000,.7,.05,.25);if(on())hiss(sfx,now()+.07,.05,.2,'highpass',2400)},
    /* the rush of air from a car you pass: on its side, and falling in tone */
    pass:(pan,v,big)=>{if(!on())return;const t=now(),s=ac.createBufferSource(),e=gain(0,sfx),p=ac.createStereoPanner?.(),b=filt('bandpass',big?620:980,.8,p||e);if(p){p.pan.value=Math.max(-.85,Math.min(.85,pan));p.connect(e)}s.buffer=noise;b.frequency.setValueAtTime(big?620:980,t);b.frequency.exponentialRampToValueAtTime(big?210:340,t+.34);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(Math.max(.001,(big?.3:.2)*v),t+.05);e.gain.exponentialRampToValueAtTime(.0001,t+(big?.46:.34));s.connect(b);s.start(t,Math.random()*1.4);s.stop(t+.5)},
    whoosh:()=>{if(!on())return;hiss(sfx,now(),.28,.16,'bandpass',1100,.9)},
    horn:f=>{if(!on())return;const t=now(),b=filt('lowpass',1500,.7,gain(1,sfx));for(const m of[1,1.26]){tone(b,f*m*1.05,t,.5,.06,'sawtooth',{to:f*m*.86,att:.02})}},
    /* somebody's own horn, see HORNS. v: how near they are */
    honk:(id,v=1)=>{if(!on())return;const o=(HORNS[id]||HORNS.beep)[2],t=now(),out=o.lp?filt('lowpass',o.lp,.7,gain(1,sfx)):sfx,hz=k=>440*2**((k-69)/12);for(const [k,at,len,to] of o.n)tone(out,hz(k),t+at,len,.075*(o.k||1)*v,o.w,{att:.012,...(to?{to:hz(to)}:{})})},
    thunder:()=>{if(!on())return;const t=now();hiss(sfx,t,2.6,.75,'lowpass',210);hiss(sfx,t+.12,1.4,.35,'lowpass',520);hiss(sfx,t+.6,1.9,.4,'lowpass',160)},
    tyre:()=>{if(!on())return;hiss(sfx,now(),.3,.5,'bandpass',2100,1);hiss(sfx,now()+.05,1.1,.12,'highpass',3800)}
  };

  /* ================= SOUNDTRACK =================
     Four chords per loop. Drum rows are sixteen steps long. lead: [step, note, length] across the four bars. */
  const TRACKS={
    menu:{bpm:88,swing:.13,chords:[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,64]],kick:'x.....x...x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:'0.....0...7...0.',bt:'round',comp:'x.....x.........',ct:'keys',arp:'....2...3...1...',at:'bell',
      lead:[[4,76,3],[8,79,4],[14,76,2],[16,72,8],[36,79,3],[40,83,4],[46,79,2],[48,74,10]],lt:'bell'},
    [COAST]:{bpm:108,swing:.06,chords:[[53,57,60,64],[55,59,62,64],[52,55,59,62],[57,60,64,67]],kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x...x...x...x.',shake:'x.xxx.xxx.xxx.xx',bass:'0..0..8...0..7..',bt:'round',comp:'..x...x...x...x.',ct:'pluck',arp:'0.2.1.3.0.2.1.3.',at:'marimba',
      lead:[[0,72,3],[3,76,3],[6,79,4],[10,76,2],[12,74,4],[16,74,3],[19,79,3],[22,83,4],[26,79,2],[28,76,4],[32,71,3],[35,76,3],[38,79,4],[42,76,2],[44,74,4],[48,72,3],[51,76,3],[54,81,4],[58,79,2],[60,76,4]],lt:'marimba'},
    [BRIDGE]:{bpm:100,chords:[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]],kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.xxx.xxx.xxx.xx',bass:'0.0.0.0.0.0.0.8.',bt:'saw',arp:'0121012131210121',at:'synth',pad:1,
      lead:[[0,76,10],[12,74,4],[16,72,10],[28,71,4],[32,72,6],[38,74,6],[44,76,4],[48,74,14]],lt:'saw'},
    [HARBOUR]:{bpm:82,swing:.2,chords:[[50,57,60,64,65],[46,57,62,65],[43,58,62,65],[45,55,61,64]],kick:'x..x....x.x.....',snare:'....x.......x..x',hat:'x.x.x.x.x.x.xxx.',bass:'0..0....0.7...5.',bt:'round',comp:'x..x......x.....',ct:'keys',arp:'......3...2...4.',at:'bell',pad:1,
      lead:[[4,69,4],[8,72,4],[12,74,8],[20,77,5],[26,74,5],[36,74,4],[40,70,4],[44,69,6],[52,67,4],[56,69,8]],lt:'horn'},
    [CITY]:{bpm:122,chords:[[52,59,64,67],[52,59,64,67],[48,55,64,67],[50,57,62,66]],kick:'x...x...x...x...',clap:'....x.......x...',open:'..x...x...x...x.',hat:'x.xxx.xxx.xxx.xx',bass:'0.00.00.0.00.0.8',bt:'saw',comp:'x..x..x.........',ct:'stab',arp:'0.2.3.2.1.3.2.0.',at:'synth',
      lead:[[0,71,5],[6,74,5],[12,76,4],[16,79,8],[28,76,4],[32,72,5],[38,74,5],[44,76,4],[48,74,6],[56,69,8]],lt:'square'},
    [DESERT]:{bpm:92,chords:[[50,57,62,65],[50,57,62,65],[51,58,63,67],[50,57,62,65]],kick:'x.......x.x.....',snare:'....x.......x...',shake:'..x...x...x...x.',bass:'0.....0...0.....',bt:'round',riff:[[0,50],[3,57],[6,62],[8,63],[10,62],[12,57],[14,53],[16,50],[19,57],[22,62],[24,65],[26,63],[28,62],[32,51],[35,58],[38,63],[40,67],[42,65],[44,63],[48,50],[51,57],[54,62],[56,61],[58,62]],pad:1,
      lead:[[0,81,10],[12,82,2],[14,81,2],[16,77,12],[32,79,8],[40,82,6],[48,81,14]],lt:'whistle'},
    [SNOW]:{bpm:86,chords:[[55,62,66,71],[50,62,66,69],[52,59,62,67],[48,59,64,67]],kick:'x.......x.......',shake:'....x.......x...',bass:'0.......0.......',bt:'round',arp:'0.1.2.3.2.1.2.3.',at:'bell',pad:1,
      lead:[[0,86,6],[8,83,4],[12,81,4],[16,78,8],[24,81,8],[32,83,8],[40,79,8],[48,76,8],[56,79,8]],lt:'bell'},
    [JUNGLE]:{bpm:114,chords:[[57,64,69,72],[55,62,67,71],[57,64,69,72],[53,60,65,69]],kick:'x..x..x...x..x..',tom:'1..2..1.2.1..22.',shake:'x.xxx.xxx.xxx.xx',bass:'0..0..0...0..5..',bt:'round',arp:'2.3.1.32.1.2.31.',at:'marimba',
      lead:[[0,81,3],[4,84,2],[6,81,6],[16,79,3],[20,76,8],[32,81,3],[36,84,3],[40,88,6],[48,86,3],[52,84,3],[56,81,8]],lt:'flute'},
    /* the stations you choose yourself. lead2 is a second tune that answers the first; dust: the crackle of an old record; soon: the tune starts at once */
    synth:{bpm:106,chords:[[57,60,64,69],[53,57,60,65],[48,55,60,64],[55,59,62,67]],kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:'0.0.0.0.0.0.8.0.',bt:'saw',arp:'0123212301232123',at:'synth',pad:1,
      lead:[[0,76,6],[6,74,2],[8,72,6],[14,74,2],[16,69,12],[32,79,6],[38,76,2],[40,74,6],[46,72,2],[48,74,14]],lead2:[[0,81,8],[8,79,4],[12,76,4],[16,77,8],[24,76,4],[28,72,4],[32,79,8],[40,76,8],[48,74,6],[54,71,4],[58,67,6]],lt:'saw'},
    surf:{bpm:154,chords:[[45,52,57],[45,52,57],[50,57,62],[52,56,59]],kick:'x.....x.x.....x.',snare:'....x..x....x...',hat:'x.x.x.x.x.x.x.x.',bass:'0...0...7...5...',bt:'round',comp:'..x...x...x...x.',ct:'twang',
      lead:[[0,69,1],[1,69,1],[2,72,2],[4,76,2],[6,75,2],[8,76,3],[12,72,3],[16,69,1],[17,69,1],[18,72,2],[20,76,2],[22,79,2],[24,76,6],[32,74,1],[33,74,1],[34,77,2],[36,81,2],[38,80,2],[40,81,3],[44,77,3],[48,76,2],[50,74,2],[52,71,2],[54,68,2],[56,64,7]],
      lead2:[[0,81,3],[3,79,3],[6,76,2],[8,72,7],[16,81,3],[19,79,3],[22,76,2],[24,69,7],[32,77,3],[35,76,3],[38,74,2],[40,77,7],[48,76,2],[50,77,2],[52,76,2],[54,74,2],[56,71,7]],lt:'twang'},
    lofi:{bpm:78,swing:.28,dust:1,chords:[[53,57,60,64],[52,55,59,62],[50,53,57,60],[55,59,62,65]],kick:'x......x..x.....',snare:'....x.......x...',hat:'x.x.x.xxx.x.x.x.',bass:'0......0..5.....',bt:'round',comp:'x.....x.........',ct:'keys',
      lead:[[2,76,4],[7,72,3],[11,74,5],[20,71,6],[28,67,4],[34,69,4],[39,72,3],[43,77,5],[52,74,4],[57,71,6]],lead2:[[0,79,3],[4,76,3],[8,72,6],[18,74,3],[22,71,6],[32,72,3],[36,69,3],[40,65,6],[50,71,3],[54,74,8]],lt:'bell'},
    latin:{bpm:96,chords:[[57,60,64,69],[53,57,60,65],[48,52,55,60],[55,59,62,65]],kick:'x...x...x...x...',snare:'...x..x....x..x.',shake:'x.x.x.x.x.x.x.x.',tom:'......1.......2.',bass:'0..0..0.7..7..5.',bt:'round',comp:'..x..x....x..x..',ct:'piano',arp:'0..1..2.3..2..1.',at:'marimba',
      lead:[[0,76,2],[3,76,2],[6,74,2],[8,72,3],[12,69,3],[16,72,2],[19,72,2],[22,74,2],[24,76,6],[32,79,2],[35,79,2],[38,76,2],[40,74,3],[44,72,3],[48,74,2],[51,76,2],[54,74,2],[56,71,6]],lead2:[[0,81,3],[4,79,2],[6,76,5],[16,77,3],[20,76,2],[22,72,5],[32,76,3],[36,74,2],[38,72,5],[48,74,2],[50,71,2],[52,67,2],[54,71,2],[56,74,7]],lt:'horn'},
    house:{bpm:124,chords:[[50,57,60,65],[55,58,62,65],[48,55,58,63],[53,57,60,64]],kick:'x...x...x...x...',clap:'....x.......x...',open:'..x...x...x...x.',shake:'x.xxx.xxx.xxx.xx',bass:'..0..0.8..0..0.7',bt:'saw',comp:'x..x..x...x..x..',ct:'piano',pad:1,
      lead:[[0,77,3],[4,74,2],[6,72,5],[16,74,3],[20,70,2],[22,67,5],[32,72,3],[36,75,2],[38,72,5],[48,72,2],[51,74,2],[54,77,8]],lead2:[[0,81,2],[3,81,2],[6,79,2],[9,77,5],[16,79,2],[19,79,2],[22,77,2],[25,74,5],[32,75,2],[35,75,2],[38,74,2],[41,72,5],[48,72,3],[52,76,3],[56,79,7]],lt:'square'},
    dnb:{bpm:174,chords:[[45,52,57,60],[45,52,57,60],[41,53,57,60],[43,50,55,59]],kick:'x.........x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.xxx.',shake:'..x..x..x..x..x.',bass:'0.....0..0......',bt:'saw',arp:'0...3..2..1...3.',at:'bell',pad:1,
      lead:[[0,76,12],[14,74,2],[16,72,14],[32,72,6],[40,76,6],[48,74,14]],lead2:[[0,81,6],[8,79,6],[16,76,14],[32,77,6],[40,81,6],[48,79,6],[56,74,8]],lt:'flute'},
    drift:{bpm:142,chords:[[40,47,52,55],[40,47,52,55],[43,50,55,58],[38,45,50,54]],kick:'x..x..x...x.x...',clap:'....x.......x...',hat:'x.xxx.xxx.xxx.xx',bass:'0..0..0...8.0...',bt:'sub',
      lead:[[0,64,2],[2,64,2],[4,67,2],[6,64,2],[8,71,2],[10,70,2],[12,67,2],[14,64,2],[16,64,2],[18,64,2],[20,67,2],[22,64,2],[24,62,2],[26,64,4],[32,67,2],[34,67,2],[36,70,2],[38,67,2],[40,74,2],[42,72,2],[44,70,2],[46,67,2],[48,66,2],[50,66,2],[52,69,2],[54,66,2],[56,62,2],[58,59,4]],
      lead2:[[0,76,2],[3,76,2],[6,74,2],[8,71,2],[11,71,2],[14,67,2],[16,76,2],[19,76,2],[22,79,2],[24,76,4],[32,74,2],[35,74,2],[38,72,2],[40,70,2],[43,70,2],[46,67,2],[48,66,2],[50,69,2],[52,74,2],[54,78,2],[56,74,6]],lt:'cow'},
    /* only in the menu, on holidays. Jingle Bells is from 1857 */
    xmas:{bpm:98,soon:1,chords:[[60,64,67,72],[60,64,67,72],[53,57,60,65],[55,59,62,65]],kick:'x.......x.......',shake:'x.x.x.x.x.x.x.x.',hat:'..x...x...x...x.',bass:'0...7...0...7...',bt:'round',comp:'..x...x...x...x.',ct:'keys',
      lead:[[0,76,2],[2,76,2],[4,76,4],[8,76,2],[10,76,2],[12,76,4],[16,76,2],[18,79,2],[20,72,3],[23,74,1],[24,76,8],[32,77,2],[34,77,2],[36,77,3],[39,77,1],[40,77,2],[42,76,2],[44,76,2],[46,76,1],[47,76,1],[48,76,2],[50,74,2],[52,74,2],[54,76,2],[56,74,4],[60,79,4]],
      lead2:[[0,76,2],[2,76,2],[4,76,4],[8,76,2],[10,76,2],[12,76,4],[16,76,2],[18,79,2],[20,72,3],[23,74,1],[24,76,8],[32,77,2],[34,77,2],[36,77,3],[39,77,1],[40,77,2],[42,76,2],[44,76,2],[46,76,1],[47,76,1],[48,79,2],[50,79,2],[52,77,2],[54,74,2],[56,72,8]],lt:'bell'},
    spook:{bpm:92,soon:1,chords:[[48,55,60,63],[44,51,56,60],[41,53,56,60],[43,50,55,59]],kick:'x.....x...x.....',snare:'............x...',shake:'x...x...x...x...',bass:'0.....0...7...0.',bt:'round',arp:'0.2.3.2.1.2.3.2.',at:'bell',pad:1,
      lead:[[0,75,6],[6,74,2],[8,72,8],[16,75,6],[22,74,2],[24,68,8],[32,77,6],[38,75,2],[40,72,8],[48,74,6],[54,71,4],[58,67,6]],lead2:[[0,84,8],[8,83,4],[12,82,4],[16,80,12],[32,80,6],[38,79,2],[40,77,8],[48,79,14]],lt:'whistle'},
    [CANYON]:{bpm:130,chords:[[40,47,52],[43,50,55],[45,52,57],[38,45,50]],kick:'x.x...x.x.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',bass:'0.0.0.0.0.0.0.0.',bt:'saw',comp:'x.xx..x.x.xx..x.',ct:'power',
      lead:[[0,76,4],[4,79,2],[6,76,2],[8,74,4],[12,71,4],[16,74,6],[22,76,2],[24,79,8],[32,81,4],[36,79,2],[38,76,2],[40,74,4],[44,76,4],[48,71,12]],lt:'guitar'}
  };
  const hz=m=>440*2**((m-69)/12);
  let track=null,wanted=null,bus=null,dist=null,step=0,when=0,heat=0;
  const play=name=>{wanted=name},tense=v=>{heat=v};
  function hold(f,t,len,v,type,lp,vib=0){                /* a sung or bowed note */
    const a=ac.createOscillator(),g=ac.createGain(),b=filt('lowpass',lp,.7,g);a.type=type;a.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v,t+Math.max(.06,len-.08));g.gain.linearRampToValueAtTime(.0001,t+len+.1);
    if(vib){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=5.4;d.gain.setValueAtTime(0,t);d.gain.linearRampToValueAtTime(f*vib,t+Math.min(.5,len));l.connect(d).connect(a.frequency);l.start(t);l.stop(t+len+.15)}
    a.connect(b);g.connect(bus);g.connect(echo);a.start(t);a.stop(t+len+.15);
  }
  const VOICE={
    keys:(f,t,l)=>{tone(bus,f,t,l+.7,.116,'sine',{echo});tone(bus,f*2,t,.4,.034,'triangle')},
    pluck:(f,t)=>tone(bus,f,t,.22,.109,'sawtooth',{lp:2400,lpTo:500}),
    stab:(f,t)=>tone(bus,f,t,.2,.085,'sawtooth',{lp:3000,lpTo:400,echo}),
    synth:(f,t)=>tone(bus,f*2,t,.16,.078,'sawtooth',{lp:1700,lpTo:500,q:4}),
    marimba:(f,t)=>{tone(bus,f*2,t,.26,.171,'sine');tone(bus,f*8,t,.05,.046,'sine')},
    bell:(f,t)=>{tone(bus,f*2,t,1,.085,'sine',{echo});tone(bus,f*5.52,t,.3,.022,'sine')},
    twang:(f,t)=>tone(bus,f,t,.2,.1,'sawtooth',{lp:3400,lpTo:800,echo}),piano:(f,t)=>{tone(bus,f,t,.42,.088,'triangle',{echo});tone(bus,f*2,t,.2,.04,'sawtooth',{lp:2600,lpTo:600})},
    power:(f,t,l)=>tone(dist,f,t,l*.9,.31,'sawtooth',{att:.008})
  };
  const LEAD={
    bell:(f,t,l)=>{tone(bus,f,t,l+.8,.132,'sine',{echo});tone(bus,f*2.76,t,.35,.031,'sine')},marimba:(f,t)=>{tone(bus,f,t,.36,.248,'sine',{echo});tone(bus,f*4,t,.07,.07,'sine')},
    saw:(f,t,l)=>{hold(f,t,l,.07,'sawtooth',1900,.006);hold(f*1.006,t,l,.054,'sawtooth',1500)},square:(f,t,l)=>hold(f,t,l,.054,'square',1500,.005),
    horn:(f,t,l)=>hold(f,t,l,.116,'triangle',1300,.008),whistle:(f,t,l)=>hold(f,t,l,.078,'sine',4000,.011),flute:(f,t,l)=>{hold(f,t,l,.101,'sine',3000,.008);hiss(bus,t,Math.min(.25,l),.012,'bandpass',f*2,3)},
    twang:(f,t,l)=>{tone(bus,f,t,l+.28,.15,'sawtooth',{lp:3600,lpTo:900,echo});tone(bus,f*2,t,.12,.05,'square',{lp:4200,lpTo:1200})},cow:(f,t)=>{for(const [k,v] of[[1,.085],[1.505,.06],[2.01,.035]])tone(bus,f*k,t,.24,v,'square',{lp:3600,lpTo:1100,q:1.6,echo:k==1?echo:null})},
    guitar:(f,t,l)=>tone(dist,f,t,l+.25,.202,'sawtooth',{att:.01})
  };
  function schedule(){
    if(!ac||ac.state!='running')return;
    if(Save.set.music<=0){when=0;return}
    if(when<ac.currentTime)when=ac.currentTime+.06;
    while(when<ac.currentTime+.22){
      if(step%16==0&&wanted!=track){                       /* change of world: fade the old tune under the new one */
        if(bus){const b=bus;b.gain.setTargetAtTime(0,when,.45);setTimeout(()=>b.disconnect(),3000)}
        track=wanted;step=0;bus=null;
        if(track!=null){bus=gain(0,tune);bus.gain.setTargetAtTime(1,when,.35);dist=shaper(7,filt('lowpass',2500,.7,gain(.17,bus)))}
      }
      if(track==null){when+=.1;continue}
      const T=TRACKS[track],six=60/T.bpm/4;beat(T,when+(step%2?six*(T.swing||0):0),six);when+=six;step++;
    }
  }
  function beat(T,t,six){
    const s=step%16,bar=(step>>4)%16,c=T.chords[bar%4],hit=(p,ch='x')=>p&&p[s]==ch,fill=bar%8==7&&s>=12;
    if(hit(T.kick)&&!(bar%8==7&&s>12)){tone(bus,170,t,.2,.4,'sine',{to:50,in:.08});hiss(bus,t,.014,.16,'highpass',2200)}
    if(hit(T.snare)||fill&&T.snare){hiss(bus,t,.15,.2,'highpass',1500);tone(bus,196,t,.09,.15,'triangle',{to:140})}
    if(hit(T.clap)||fill&&T.clap&&s%2==0)for(const d of[0,.011,.023])hiss(bus,t+d,d>.02?.13:.02,.15,'bandpass',1500,1.2);
    if(hit(T.hat))hiss(bus,t,.03,s%4==2?.06:.038,'highpass',8500);
    if(hit(T.open))hiss(bus,t,.14,.055,'highpass',7500);
    if(hit(T.shake))hiss(bus,t,.05,s%4?.022:.036,'bandpass',6200,.9);
    if(T.tom&&T.tom[s]!='.'){const f=T.tom[s]=='1'?115:172;tone(bus,f*1.7,t,.2,.24,'sine',{to:f,in:.05})}
    const b=T.bass[s];if(b!='.'){const f=hz(c[0]-(c[0]>47?12:0)+(b=='7'?7:b=='5'?5:b=='8'?12:0));T.bt=='sub'?(tone(dist,f,t,six*2.7,.2,'sine',{to:f*.98}),tone(bus,f,t,six*3,.17,'sine')):T.bt=='saw'?tone(bus,f,t,six*1.8,.19,'sawtooth',{lp:620,lpTo:180,q:3}):(tone(bus,f,t,six*2.8,.19,'triangle'),tone(bus,f*2,t,six*1.8,.08,'sawtooth',{lp:1100}))}
    if(T.pad&&s==0)for(const n of c.slice(1))for(const d of[.997,1.004])hold(hz(n)*d,t,six*15.5,.011,'sawtooth',760);
    if(hit(T.comp))for(const n of T.ct=='power'?c:c.slice(1))VOICE[T.ct](hz(n),t,six*2);
    if(T.riff)for(const [k,n] of T.riff)if(k==(bar%4)*16+s){tone(bus,hz(n+12),t,.7,.09,'sawtooth',{lp:2600,lpTo:420,echo});tone(bus,hz(n+12)*1.003,t,.5,.04,'square',{lp:1500,lpTo:300})}
    if(T.dust&&Math.random()<.55)hiss(bus,t+Math.random()*six,.012,.02+Math.random()*.03,'highpass',3500);
    if(T.arp&&(bar>=4||T.soon)&&T.arp[s]!='.'){const i=+T.arp[s];VOICE[T.at](hz(c[Math.min(i,c.length-1)]),t,six)}
    if(T.lead&&(bar>=8||T.soon))for(const [k,n,l] of (bar>>2)%2&&T.lead2||T.lead)if(k==(bar%4)*16+s)LEAD[T.lt](hz(n),t,l*six);
    if(heat>0){hiss(bus,t,.02,.045,'highpass',9000);if(s%2==0)tone(bus,hz((c[0]>47?c[0]-12:c[0])+(s%8<4?12:13)),t,six*1.5,.07*heat,'square',{lp:900,lpTo:250,q:2})}
  }
  return {wake,levels,mute,drive,play,tense,...fx,get ac(){return ac}};
})();
for(const t of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(t,()=>Sound.wake(),true);   /* iPhones only accept some of these */
