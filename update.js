/* Service worker registreren en "Nieuwe versie beschikbaar" tonen. Een service worker is een script dat de browser
   op de achtergrond houdt: het bewaart de app-bestanden zodat de app ook offline opent. */
function showUpdate(w){
 banner('upd','<b>Nieuwe versie beschikbaar.</b> <button class="b sm" data-a=upd>Vernieuwen</button>');
 ACT.upd=()=>{w.postMessage({type:'SKIP_WAITING'});return 1}}
(function(){
 if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
 let reloading=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading)return;reloading=true;location.reload()});
 navigator.serviceWorker.register('sw.js').then(reg=>{
  const check=()=>{if(reg.waiting&&navigator.serviceWorker.controller)showUpdate(reg.waiting)};
  check();
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')check()})});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})});
  setInterval(()=>reg.update().catch(()=>{}),36e5);
 }).catch(()=>{});
})();
