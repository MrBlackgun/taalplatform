/* ===== Badge op het app-icoon: "oefenblok van vandaag nog niet gedaan" =====
   Het getal = aantal taken van vandaag in je weekplanning dat nog niet is afgevinkt.
   Beperking (geen eigen server, dus geen echte push): een telefoon laat de badge alleen veranderen terwijl de app draait.
   De badge klopt dus op het moment dat je de app verlaat. Een nieuwe dag begint pas met een nieuw getal zodra je de app opent.
   Op iPhone werkt dit alleen voor een app op het beginscherm (iOS 16.4 of nieuwer) en na toestemming voor meldingen;
   er worden géén meldingen verstuurd, de toestemming is alleen nodig voor de badge. */
const Badge=(()=>{
 const K='taalplatform-badge';   // staat per apparaat, niet in de gesynchroniseerde voortgang
 const lget=()=>{try{return localStorage.getItem(K)}catch(e){return null}},lset=v=>{try{localStorage.setItem(K,v)}catch(e){}};
 const supported=()=>'setAppBadge' in navigator;
 const perm=()=>typeof Notification==='undefined'?'n/a':Notification.permission;
 const on=()=>lget()==='1'&&(perm()==='granted'||perm()==='n/a');
 const openToday=()=>{try{return week().filter(t=>t.d===tdy()&&!t.done).length}catch(e){return 0}};
 function update(){
  const n=openToday();
  document.title=n?'('+n+') Русский':'Русский шаг за шагом';
  const b=document.querySelector('#nav button[data-v=dash]');if(b)b.textContent='Dashboard'+(n?' ('+n+')':'');
  if(!supported())return;
  try{if(on()&&n>0)navigator.setAppBadge(n).catch(()=>{});else navigator.clearAppBadge().catch(()=>{})}catch(e){}}
 function html(){
  const n=openToday();
  let h='<h3>Badge op het app-icoon</h3>';
  if(!supported())return h+'<p class=mut>Deze browser ondersteunt geen app-badge. Op iPhone werkt het alleen voor een app op het beginscherm (iOS 16.4 of nieuwer).</p>';
  if(perm()==='denied')return h+'<p class=mut>Meldingen zijn voor deze app geweigerd. Zet ze aan bij Instellingen van je telefoon, dan kun je de badge gebruiken. Er worden geen meldingen verstuurd.</p>';
  h+=`<p class=mut>Toont het aantal taken van vandaag dat nog niet is afgevinkt (nu: ${n}). De badge wordt bijgewerkt als je de app gebruikt of verlaat. Een nieuwe dag toont pas een getal zodra je de app opent. Er worden geen meldingen verstuurd.</p>`;
  return h+(on()?'<button class="b s" data-a=badgeoff>Badge uitzetten</button>':'<button class=b data-a=badgeon>Badge aanzetten</button>')}
 ACT.badgeon=()=>{
  if(typeof Notification!=='undefined'&&Notification.permission==='default'){Notification.requestPermission().then(p=>{if(p==='granted')lset('1');update();render()}).catch(()=>{});return 1}
  lset('1');update()};
 ACT.badgeoff=()=>{lset('0');update()};
 AFTER.push(update);
 document.addEventListener('visibilitychange',update);addEventListener('pagehide',update);addEventListener('focus',update);
 setInterval(update,6e4);   // een nieuwe dag oppikken zolang de app open staat
 return{update,html,openToday}})();
