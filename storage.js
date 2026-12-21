/* ===== Opslaglaag =====
   Lokaal: localStorage (werkt altijd, ook offline). Synchronisatie: een "backend" met vier functies:
   read(code), write(code,doc), backup(code,id,doc), subscribe(code,cb,errCb). Dat is backend-fake.js (demo)
   of backend-firebase.js (Firestore). Een doc is {json:"<alle voortgang als tekst>", u:<tijdstip van laatste wijziging>}.
   Regel bij verschil: de nieuwste wijziging wint; de oudere versie wordt als back-up bewaard. */
const Store=(()=>{
 const CFG=self.APP_CONFIG,KEY=CFG.storageKey,CK=KEY+'-code',AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 let H=null,be=null,code=null,unsub=null,pushT=null,dirty=false,lastErr=null,pend,hasPend=false,boot=true,join=null,cflAt=0,retired=false;
 const lget=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,''),valid=c=>c.length===20&&[...c].every(x=>AL.includes(x));
 const fmt=c=>c?c.match(/.{4}/g).join('-'):'',rnd20=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(x=>AL[x&31]).join('');
 const stamp=()=>new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'});
 const st=m=>H&&H.status(m),off=()=>st('Alleen lokaal opgeslagen (geen verbinding)'),fail=e=>{lastErr=e||new Error('onbekend');off()};
 const fresh=()=>({level:'A0+',cards:{},done:{},weeks:{},log:{},res:[],custom:[],ok:0,bad:0,rate:1,hist:{}});
 const toDoc=S=>({json:JSON.stringify(S),u:S._u||0}),local=S=>lset(KEY,JSON.stringify(S));
 function load(){let S=null;try{S=JSON.parse(lget(KEY))}catch(e){}return S||fresh()}
 /* save: _u = tijdstip van de laatste lokale wijziging. Tijdens het opstarten telt een automatische opslag niet mee. */
 function save(S){if(!H||boot||retired){local(S);return}S._u=Date.now();local(S);dirty=true;clearTimeout(pushT);pushT=setTimeout(push,1500)}
 /* flush: een wijziging die nog op de timer van 1,5 s wacht, direct wegschrijven (bijv. net voordat je de app verlaat) */
 function flush(){if(dirty&&be&&!boot){clearTimeout(pushT);push()}}
 /* push: schrijf lokale voortgang weg. Eerst kijken of een ander apparaat intussen iets nieuwers schreef (force = al beoordeeld) */
 async function push(force){
  dirty=false;
  if(retired)return;
  if(!be){st('Alleen lokaal opgeslagen');return}
  try{if(!code){code=rnd20();lset(CK,code)}const S=H.get(),u=S._u||(S._u=Date.now());
   if(!force){const r=await be.read(code);if(r&&(r.u||0)!==(S._base||0)&&(r.u||0)!==u){await reconcile(r);return}}
   await be.write(code,toDoc(S));S._base=u;local(S);st('Gesynchroniseerd '+stamp());listen()}catch(e){fail(e)}}
 function adopt(d){const S=JSON.parse(d.json);S._u=d.u||0;S._base=d.u||0;H.set(S);local(S);H.after();st('Gesynchroniseerd '+stamp())}
 /* reconcile: vergelijk de versie op de server (d) met de lokale versie */
 /* Een vervangen herstelcode krijgt als "grafsteen" het document {_moved:1}: dat is geen voortgang, dus nooit overnemen of overschrijven */
 const gone=d=>!!(d&&typeof d.json==='string'&&d.json.indexOf('"_moved"')>0);
 function movedAway(){unlisten();clearTimeout(pushT);dirty=false;retired=true;boot=false;st('Deze herstelcode is vervangen. Ga naar Instellingen en vul de nieuwe code in bij Koppel.')}
 async function reconcile(d){
  if(gone(d)){movedAway();return}
  if(H.busy()){pend=d;hasPend=true;return}        // midden in een les: later opnieuw proberen
  try{if(!d){await push(true);return}
   const S=H.get(),su=d.u||0,lu=S._u||0,base=S._base||0;
   if(su===lu&&su){if(Date.now()-cflAt>1e4)st('Gesynchroniseerd '+stamp());return}
   if(su===base&&lu>base){await push(true);return}
   if(lu===base){adopt(d);return}
   const id=new Date().toISOString().replace(/[:.]/g,'-');
   if(lu>su){await be.backup(code,id,d);await push(true)}else{await be.backup(code,id,toDoc(S));adopt(d)}
   cflAt=Date.now();st('Conflict opgelost, oude versie bewaard als back-up')}catch(e){fail(e)}
  finally{boot=false}}
 function listen(){if(!be||!code||unsub||document.hidden)return;unsub=be.subscribe(code,reconcile,fail)}
 function unlisten(){if(unsub){unsub();unsub=null}}
 async function joinCode(raw){
  const c=norm(raw);if(!valid(c))return 'Ongeldige herstelcode: 20 tekens, letters en cijfers.';
  if(!be)return 'Synchronisatie staat nog uit.';
  try{const d=await be.read(c);if(!d)return 'Deze herstelcode bestaat niet.';
   if(gone(d))return 'Deze herstelcode is vervangen door een nieuwe. Gebruik de nieuwe code.';
   lset(KEY+'-voor-koppelen',JSON.stringify(H.get()));unlisten();code=c;lset(CK,c);retired=false;adopt(d);listen();return ''}
  catch(e){lastErr=e;return 'Geen verbinding, probeer het later opnieuw.'}}
 /* rotate: nieuwe herstelcode maken. Eerst de voortgang onder de nieuwe code zetten (lukt dat niet, dan verandert er niets),
    daarna de oude code onbruikbaar maken. Wissen mag niet van de regels, dus het oude document wordt overschreven. */
 async function rotate(){
  if(!be||!code)return 'Synchronisatie staat nog uit.';
  try{const old=code,nc=rnd20(),S=H.get(),u=Date.now(),D=JSON.parse(JSON.stringify(S));D._u=u;D._base=u;
   unlisten();clearTimeout(pushT);dirty=false;
   await be.write(nc,toDoc(D));
   S._u=u;S._base=u;code=nc;lset(CK,nc);retired=false;local(S);
   try{await be.write(old,{json:'{"_moved":1}',u:Date.now()})}catch(e){}
   listen();st('Gesynchroniseerd '+stamp());return ''}
  catch(e){lastErr=e;listen();return 'Vernieuwen mislukt (geen verbinding?). Er is niets veranderd.'}}
 /* Foutcode van Firebase vertalen naar wat je moet doen (nummers verwijzen naar de README) */
 function hint(e){const c=String((e&&(e.code||e.message))||e||'');
  const m=[[/operation-not-allowed|configuration-not-found/,'Anoniem inloggen staat nog niet aan. README stap 5: Authentication > Sign-in method > Anonymous > Enable.'],
   [/unauthorized-domain/,'Het domein van je site staat niet bij Authorized domains. README stap 5: voeg mrblackgun.github.io toe.'],
   [/invalid-api-key|api-key-not-valid/,'De apiKey in config.js klopt niet. Kopieer hem opnieuw uit de Firebase-console (README stap 4).'],
   [/network/,'Geen verbinding met Firebase. Probeer het op wifi of mobiel internet nog eens.'],
   [/permission-denied/,'Firestore weigert dit. Zijn de regels gepubliceerd? README stap 6: plak firestore.rules volledig onder Rules en klik Publish.'],
   [/not-found|failed-precondition/,'De Firestore-database bestaat nog niet. README stap 6: Build > Firestore Database > Create database.'],
   [/unavailable|time-out/,'Geen antwoord van Firestore binnen 12 seconden. Controleer je verbinding en of de database bestaat (README stap 6).']];
  for(const [r,t] of m)if(r.test(c))return t+'\n   (technische code: '+c+')';return 'Onbekende fout. Technische code: '+c}
 /* diagnose: stap voor stap testen of Firebase goed is ingesteld; geeft regels tekst terug */
 async function diagnose(){
  const L=[],ok=m=>L.push('OK   '+m),no=(m,h)=>L.push('FOUT '+m+(h?'\n   -> '+h:''));
  if(CFG.backend==='fake'){L.push('Voorbeeldmodus: er is geen echte verbinding om te testen. Open de app zonder ?demo.');return L}
  if(CFG.backend!=='firebase'){L.push('config.js staat op "'+CFG.backend+'": alleen lokaal opslaan.');return L}
  if(!CFG.firebase||!CFG.firebase.apiKey){no('config.js heeft nog geen Firebase-gegevens.','README stap 4: vul apiKey, authDomain, projectId en appId in en verhoog version.');return L}
  ok('Firebase-gegevens staan in config.js (project '+CFG.firebase.projectId+').');
  if(!navigator.onLine){no('Dit apparaat heeft geen internet.');return L}
  if(!be){no('De Firebase-bibliotheek (vendor/firebase.js) kon niet laden.','Is de map vendor/ meegestuurd naar GitHub? Zo niet: upload hem alsnog.');return L}
  ok('Firebase-bibliotheek geladen.');
  const r=await be.diagnose();
  if(!r.auth){no('Anoniem inloggen mislukt.',hint({code:r.code}));return L}
  ok('Anoniem inloggen gelukt.');
  if(!r.db){no('Database lezen mislukt.',hint({code:r.code}));return L}
  ok('Database bereikbaar en de regels laten lezen toe.');
  lastErr=null;await push(true);
  if(lastErr){no('Voortgang wegschrijven mislukt.',hint(lastErr));return L}
  ok('Voortgang wegschrijven gelukt (de regels laten schrijven toe). Herstelcode: '+fmt(code));
  L.push('');L.push('Alles werkt. Test nu de koppeling: open de link met ?join=<code> op een tweede apparaat.');return L}
 function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
 async function init(h){
  H=h;code=lget(CK)||null;
  try{
   if(CFG.backend==='fake'){be=FakeBackend.create();if(!code){code=DEMO_CODE;lset(CK,code)}}
   else if(CFG.backend==='firebase'){if(!CFG.firebase||!CFG.firebase.apiKey)throw new Error('firebase-config-leeg');await loadScript('vendor/firebase.js');await loadScript('backend-firebase.js');be=firebaseBackend(CFG.firebase)}
  }catch(e){be=null}
  const p=new URLSearchParams(location.search).get('join');
  if(p){history.replaceState(null,'',location.pathname);const c=norm(p);if(valid(c)&&be)join=c}
  if(!be){boot=false;st('Alleen lokaal opgeslagen');return}
  if(code)listen();else{boot=false;st('Nog niet gekoppeld');push()}
  const away=()=>{flush();unlisten()};
  document.addEventListener('visibilitychange',()=>document.hidden?away():listen());
  addEventListener('pagehide',away);document.addEventListener('freeze',away);addEventListener('pageshow',()=>{if(!document.hidden)listen()});
  addEventListener('online',listen);
  setInterval(()=>{if(hasPend&&!H.busy()){hasPend=false;reconcile(pend)}},5000)}
 return{init,load,save,fresh,push,
  unboot:()=>{boot=false},join:joinCode,rotate,
  pendingJoin:()=>join,clearJoin:()=>{join=null},
  diagnose,flush,lastHint:()=>lastErr?hint(lastErr):'',get code(){return fmt(code)},get hasBackend(){return !!be},get isFake(){return CFG.backend==='fake'},be:()=>be,
  link:()=>code?location.origin+location.pathname+'?join='+code:''}})();
