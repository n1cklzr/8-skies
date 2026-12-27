/* APP: the copy of the game that is kept on the device, and how a new version takes its place */
'use strict';
if('serviceWorker' in navigator){
  /* a new version is looked for whenever the game comes back on screen, and swapped in while you are in the menus, never during a race */
  const sw=navigator.serviceWorker,had=!!sw.controller;let fresh=false;
  const swap=()=>{if(fresh&&(U.view=='home'||U.view=='title')&&!Net.on&&!Net.busy){fresh=false;Title.pass();location.reload()}};
  sw.register('sw.js').then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden){r.update().catch(()=>{});swap()}})).catch(()=>{});
  sw.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});
}
