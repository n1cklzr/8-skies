/* APP: what differs when the game runs as a Home Screen app instead of inside Claude.
   There is no Claude account here, so the leaderboard shows your own records and saves move by code. */
'use strict';
window.APP={
  board(){
    const row=(name,v)=>h('li',{},h('div',{class:'plate-no'},h('i',{},'8'),h('strong',{},name)),h('em',{},v));
    const daily=Save.dl.day==today()?Save.dl.best:0;
    return [h('div',{class:'body'},h('h3',{},'Your records'),
      h('ol',{class:'ranks'},row('Best run',num(Save.best)),row('Time trial',((Save.rec.trial||0)/1000).toFixed(2)+' km'),row('Today',num(daily||0))),
      h('p',{class:'dim'},'To see who is faster, race your friends: tap Friends on the first page.'))];
  },
  settings(){
    const box=h('textarea',{class:'code',rows:4,'aria-label':'Save code',placeholder:'Paste your save code here',autocapitalize:'off',autocomplete:'off',spellcheck:'false'});
    const say=h('p',{class:'dim note',role:'status'},'Copy your code on one phone and load it on another. Codes from before the fresh start no longer work.');
    let sure='';
    const load=press(()=>{
      const got=readCode(box.value);
      if(!got){say.textContent='That code is not complete. Copy all of it and try again.';return}
      if(sure!=box.value){sure=box.value;say.textContent='This replaces the progress in this app. Tap Load again to go ahead.';return}
      Object.assign(Save,got,{pending:0,set:{...Save.set,...got.set}});store();location.reload();
    });
    const copy=press(async()=>{
      box.value=saveCode();let ok=false;
      try{await navigator.clipboard.writeText(box.value);ok=true}catch{box.focus();box.select()}
      say.textContent=ok?'Copied. Keep it somewhere safe as a backup.':'Press and hold the code, choose Select All, then Copy.';
    });
    return [h('h3',{},'Move or back up your save'),box,h('button',{class:'cta',onclick:load},'Load this code'),h('button',{class:'cta quiet',style:'margin-top:10px',onclick:copy},'Copy my save code'),say];
  }
};
if('serviceWorker' in navigator){
  /* a new version is looked for whenever the game comes back on screen, and swapped in while you are in the menus, never during a race */
  const sw=navigator.serviceWorker,had=!!sw.controller;let fresh=false;
  const swap=()=>{if(fresh&&U.view=='home'&&!Net.on&&!Net.busy){fresh=false;location.reload()}};
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden){r.update().catch(()=>{});swap()}})).catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});
}
