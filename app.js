/* APP: what differs when the game runs as a Home Screen app instead of inside Claude.
   There is no Claude account here, so the leaderboard shows your own records. */
'use strict';
window.APP={
  board(){
    const row=(name,v)=>h('li',{},h('div',{class:'plate-no'},h('i',{},'8'),h('strong',{},name)),h('em',{},v));
    const daily=Save.dl.day==today()?Save.dl.best:0;
    return [h('div',{class:'body'},h('h3',{},'Your records'),
      h('ol',{class:'ranks'},row('Best run',num(Save.best)),row('Time trial',((Save.rec.trial||0)/1000).toFixed(2)+' km'),row('Today',num(daily||0))),
      h('p',{class:'dim'},'To see who is faster, race your friends: tap Friends on the first page.'))];
  }
};
if('serviceWorker' in navigator){
  /* a new version is looked for whenever the game comes back on screen, and swapped in while you are in the menus, never during a race */
  const sw=navigator.serviceWorker,had=!!sw.controller;let fresh=false;
  const swap=()=>{if(fresh&&!$('gate')&&U.view=='home'&&!Net.on&&!Net.busy){fresh=false;location.reload()}};
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden){r.update().catch(()=>{});swap()}})).catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});
}
