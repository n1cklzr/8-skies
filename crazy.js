/* THE CRAZYGAMES VERSION: everything the game does differently on crazygames.com. Only that version loads this file (see crazy/build.py); it starts the game's
   other scripts itself, once CrazyGames has answered. The rest of the game asks `window.CG?.` and does nothing special when it is not there.
   Progress is kept by CrazyGames (their Data module), adverts come only from them, and a friend's invite opens the right room. */
'use strict';
const CG=window.CG=(()=>{
  const $id=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),quiet=f=>{try{return f()}catch{}},now=()=>performance.now();
  let sdk=null,playing=false,muted=false,adOn=false,busy=false,adsOk=false,lastGift=-1e9,lastOffer=-1e9,skipNext=false,offer=null,user=null,room='',percent=-1,mem={},data=null,want=null;

  /* ================= PROGRESS ================= */
  /* like localStorage. If their Data module is switched off or full, the device keeps it instead */
  const store={
    getItem(k){try{if(data)return data.getItem(k)}catch{data=null}try{return localStorage.getItem('cg_'+k)}catch{return mem[k]??null}},
    setItem(k,v){try{if(data)return data.setItem(k,v)}catch{data=null}try{localStorage.setItem('cg_'+k,v)}catch{mem[k]=v}},
    removeItem(k){try{if(data)return data.removeItem(k)}catch{data=null}try{localStorage.removeItem('cg_'+k)}catch{delete mem[k]}}
  };

  /* ================= START ================= */
  async function boot(){
    const tag=$id('cgsdk');
    if(!window.CrazyGames&&tag)await Promise.race([new Promise(r=>{tag.addEventListener('load',r);tag.addEventListener('error',r)}),wait(8000)]);
    try{const s=window.CrazyGames?.SDK;if(s){await Promise.race([s.init(),wait(9000)]);if(s.environment=='crazygames'||s.environment=='local')sdk=s}}catch{}
    if(sdk){
      quiet(()=>sdk.game.loadingStart());data=quiet(()=>{sdk.data.getItem('skiesSave3');return sdk.data});
      try{user=await Promise.race([sdk.user.getUser(),wait(3000)])}catch{}
      /* somebody logs in while the game is open: their own progress is loaded by starting again */
      quiet(()=>sdk.user.addAuthListener(()=>{quiet(()=>keep(1));setTimeout(()=>location.reload(),1500)}));
      quiet(()=>sdk.game.addSettingsChangeListener(tick));quiet(()=>sdk.game.addJoinRoomListener(p=>join(codeOf(p))));
      want=codeOf(quiet(()=>sdk.game.inviteParams));if(!want&&quiet(()=>sdk.game.isInstantMultiplayer))want='new';
      /* the CrazyGames page turns the phone by itself */
      if(sdk.environment=='crazygames')document.documentElement.classList.add('oncg');
    }
    if(want)quiet(()=>sessionStorage.setItem('skiesRoom',want=='new'?'':want));
    for(const s of document.querySelectorAll('script[type=game]')){const n=document.createElement('script');n.async=false;for(const a of['onload','onerror'])if(s.hasAttribute(a))n.setAttribute(a,s.getAttribute(a));n.src=s.getAttribute('src');s.replaceWith(n)}
  }
  const codeOf=p=>{const c=String(p?.room??'').toUpperCase();return /^[A-Z]{4}$/.test(c)?c:null};
  /* title.js calls this when everything is there: whoever is new drives at once, everybody else comes to the main screen without a tap */
  function ready(){
    quiet(()=>sdk?.game.loadingStop());quiet(()=>focus());setInterval(tick,200);const w=want;want=null;
    if(w){Title.enter();go('room');if(w=='new')Net.make();else Net.join(w)}
    else if(Lesson.wanted()){Title.enter();start({mode:'lesson'})}else Title.enter();
    tick();
  }

  /* ================= WHAT CRAZYGAMES WANTS TO KNOW ================= */
  function tick(){
    if(typeof Net=='undefined'||typeof mode=='undefined')return;
    const on=!busy&&(U.view=='race'&&mode=='play'||U.view=='open'&&Island.ready&&!!$id('imenu')?.hidden);
    if(on!=playing){playing=on;if(on)skipNext=false;quiet(()=>on?sdk?.game.gameplayStart():sdk?.game.gameplayStop());if(on)quiet(()=>sdk?.game.setGameContext({level:level(),car:Save.cur,where:U.view=='open'?'island':RUN.mode}))}
    const hush=adOn||!!quiet(()=>sdk?.game.settings.muteAudio);if(hush!=muted){muted=hush;Sound.mute(hush)}
    const r=Net.on?`${Net.code} ${Net.list.length<8?1:0}`:'';
    if(r!=room){room=r;quiet(()=>{if(!r)sdk?.game.leftRoom();else sdk?.game.updateRoom({roomId:Net.code,isJoinable:Net.list.length<8,inviteParams:{room:Net.code}})})}
    /* how much of the game is done: half for the rivals, half for the cars */
    const p=Math.floor(50*RIVALS.filter(q=>Save.riv[q.id]).length/RIVALS.length+50*CARS.filter(c=>Save.own[c.id]).length/CARS.length);if(p>percent){percent=p;quiet(()=>sdk?.game.reportGameCompletedPercentage(Math.min(100,p)))}
  }
  /* a friend's invite, while the game is already open */
  async function join(code){
    if(!code||Net.on&&Net.code==code)return;if(offer)offer(false);if(typeof Title!='undefined'&&Title.on)Title.enter();if(G&&U.view=='race')toMenu('room');Island.leave();if(U.view!='room')go('room');
    if(Net.on){Net.leave();await wait(600)}Net.join(code);
  }

  /* ================= ADVERTS ================= */
  /* shows one and answers whether it was seen to the end. Until then nothing in the game can be pressed */
  function show(kind){
    if(!sdk||busy)return Promise.resolve(false);busy=true;tick();const veil=h('div',{id:'adwait',role:'status'},h('i'),h('b',{},'One moment…'));document.body.append(veil);
    return new Promise(done=>{
      let over=false,timer=0;const end=(ok,code)=>{if(over)return;over=true;clearTimeout(timer);if(code!='slow')adsOk=code!='adsDisabled'&&code!='adblock';busy=false;if(code=='slow')adOn=false;veil.remove();last=now();tick();done(ok)};
      timer=setTimeout(()=>{if(!adOn)end(false,'slow')},10000);
      try{sdk.ad.requestAd(kind,{
        /* one that comes after the game stopped waiting for it: the drive pauses for as long as it runs */
        adStarted:()=>{adOn=true;if(over&&mode=='play'&&U.view=='race')pause();tick()},adFinished:()=>{adOn=false;tick();end(true)},adError:e=>{adOn=false;tick();end(false,e?.code||'other')}})}catch{end(false,'adsDisabled')}
    });
  }
  /* between two races. Never straight after a film the player chose to watch */
  async function between(go){if(skipNext||!sdk){skipNext=false;return go()}await show('midgame');go()}
  const film=()=>h('span',{class:'film','aria-hidden':'true'},h('i'));

  /* on the report: the coins of this run twice, for a film. Only when there really are adverts, and not after every run */
  function twice(){
    if(!sdk||!adsOk||skipNext||G.coins<40||now()-lastGift<150000)return null;const n=G.coins,b=h('button',{class:'cta',id:'twice',onclick:press(async()=>{
      b.disabled=true;const run=G;if(await show('rewarded')){lastGift=now();skipNext=true;addCoins(n);keep(1);Sound.cash();if(G===run)b.replaceWith(h('p',{class:'sign g twiced',role:'status'},coin(),h('b',{},`+${num(n)} coins`)))}else b.replaceWith(h('p',{class:'dim note twiced',role:'status'},'No film right now. Try again later.'))
    })},film(),h('span',{},'Watch an ad: ',h('span',{style:'white-space:nowrap'},`+${num(n)} coins`)));return b;
  }
  /* the last car is wrecked after a good drive: once in a run and once in a while there is a way to go on */
  function second(end){
    const cost=150+25*level();if(!sdk||!adsOk||G.again||far()<1500||now()-lastOffer<240000||G.star||!['endless','twoway'].includes(RUN.mode))return false;
    G.again=true;lastOffer=now();bank();window.show('pause');
    const close=on=>{if(!offer)return;offer=null;if(on){G.lives=1;G.safe=3.5;G.spin=null;G.wreck=null;G.v=22;cars=cars.filter(c=>c.z<G.z-20||c.z>G.z+70);last=now();window.show('play');feed('Second chance!',0,1,0,'life');Sound.good()}else{window.show('play');end()}};offer=close;
    const note=h('p',{class:'dim note',role:'status'}),row=[h('button',{class:'cta',onclick:press(async()=>{row.forEach(b=>b.disabled=true);const ok=await show('rewarded');if(ok){lastGift=now();close(true)}else{note.textContent='No film right now.';row.slice(1).forEach(b=>b.disabled=false);row[1].disabled=Save.coins<cost}})},film(),'Watch an ad'),
      h('button',{class:'cta',disabled:Save.coins<cost,onclick:press(()=>{if(spend(cost)){keep(1);close(true)}})},coin(),num(cost)),h('button',{class:'cta',onclick:press(()=>close(false))},'End the run')];
    $id('card').replaceChildren(h('div',{class:'parked chance'},h('div',{class:'sq'},picto('life')),h('div',{},h('h2',{id:'ttl'},'Second chance?'),h('p',{},'One more car, and the drive goes on.'),h('p',{class:'num'},coin(),` ${num(G.coins)} so far`))),h('div',{class:'stack'},...row,note));
    return true;
  }
  addEventListener('keydown',e=>{if(busy||offer&&/^(Escape|KeyP)$/.test(e.code)){e.preventDefault();e.stopImmediatePropagation()}},true);

  /* the CrazyGames page around the game must not move: the arrows and the space bar belong to the game, and so does the wheel, except where a list can scroll */
  addEventListener('keydown',e=>{const t=e.target;if(/^Arrow/.test(e.code)&&!t.matches?.('input,select,textarea')||e.code=='Space'&&!t.matches?.('input,textarea,button,a'))e.preventDefault()});
  addEventListener('wheel',e=>{for(let p=e.target;p&&p!=document.documentElement;p=p.parentElement)if(p.scrollHeight>p.clientHeight+1&&/auto|scroll/.test(getComputedStyle(p).overflowY)&&(e.deltaY<0?p.scrollTop>0:p.scrollTop+p.clientHeight<p.scrollHeight-1))return;if(!e.ctrlKey)e.preventDefault()},{passive:false});

  const link=code=>quiet(()=>sdk.game.inviteLink({room:code}))||'';
  const happy=()=>quiet(()=>sdk?.game.happytime());
  return {boot,ready,store,between,twice,second,link,happy,get name(){return /^[\w.]{1,20}$/.test(user?.username||'')?user.username:''},get noChat(){return !!quiet(()=>sdk?.game.settings.disableChat)},get muted(){return muted},get offering(){return !!offer},
    test:{get sdk(){return sdk},get adsOk(){return adsOk},set adsOk(v){adsOk=v},get busy(){return busy},get playing(){return playing},calm(){lastGift=lastOffer=-1e9}}};
})();
CG.boot();
