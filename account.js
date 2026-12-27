/* ACCOUNTS: there are none. Everybody is a guest: the game opens straight away, never asks for a name or a password, and keeps progress on the device.
   Friends lists, crews, trading and playing with strangers have to know who somebody is. Those parts (friends.js, crews.js, swaps.js, teams.js) are still
   here, but stay out of sight as long as `active` is false. The accounts this game once had can be found in its history, up to version 36. */
'use strict';
const Account=(()=>{
  /* what a login of an older version left on this device */
  try{localStorage.removeItem('skiesAccount')}catch{}
  const nobody=async()=>{throw Object.assign(new Error('offline'),{code:'offline'})},nothing=async()=>{};
  return {active:false,live:false,name:'',call:nobody,move:nobody,push:nothing,sync:nothing};
})();
