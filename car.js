/* ===== Autostand: alleen luisteren =====
   Idee: thuis (op wifi) bereid je een playlist voor, in de auto tik je één keer op Start en daarna bedien je niets meer.
   Alle stukjes (woord, vertaling, voorbeeldzin, pauzes) worden aan elkaar geplakt tot ÉÉN lang audiobestand.
   Eén lang bestand blijft doorspelen als het scherm uitgaat of de app naar de achtergrond gaat; een rij losse bestanden
   met JavaScript ertussen wordt op een iPhone vaak stilgezet. Pauzes zijn stukjes stilte (audio/stil.mp3).
   Alle losse bestanden hebben dezelfde samplefrequentie en bitrate (zie tools/generate_audio.py), daarom passen ze aan elkaar.
   Bediening onderweg: knoppen op het stuur, Bluetooth, koptelefoon of CarPlay-"Now Playing" (Media Session).
   Zonder opgenomen stemmen gebruikt de Autostand de stem van je telefoon; dat werkt alleen met het scherm aan. */
const CAR={src:'les',mins:20,pace:1,ready:false,mode:null,words:[],track:null,marks:[],i:0,playing:false,busy:'',dl:null,dlmsg:''};
const BPS=(self.APP_CONFIG.audioKbps||32)*125;            // bytes per seconde (constante bitrate): duur = bytes / BPS
const RUSTEMS=['irina','denis','dmitri','ruslan'];
const NLT=AudioKeys.nlText;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ruStems=()=>RUSTEMS.filter(s=>AVV.includes(s)||AudioStore.stems().includes(s));
const carStems=()=>{const a=ruStems();return (S.voice&&a.includes(S.voice)?[S.voice,...a.filter(x=>x!=S.voice)]:a).slice(0,2)};

function carWords(){
 let ids;
 if(CAR.src==='due')ids=dueIds();
 else if(CAR.src==='week'){const p=A1PLAN[Math.min(curWeek(),A1PLAN.length-1)],l=p&&LES.find(x=>x.id==p[2]);ids=l?l.v:[]}
 else ids=LES.filter(l=>S.done[l.id]).flatMap(l=>l.v);
 let ws=[...new Set(ids)].map(byId).filter(Boolean);
 if(!ws.length)ws=W.slice();            // nog niets afgerond: neem alle woorden
 return rnd(ws)}

/* Bestanden die nodig zijn: voor de Autostand (woorden en zinnen, 2 stemmen) of alle audio (alle stemmen) */
function carFiles(all){
 const L=[{rel:'audio/stil.mp3',t:'.'}],R=AudioStore.rel,st=all?ruStems():carStems();
 W.forEach(w=>{st.forEach(s=>{L.push({rel:R(s,H(w.ru)),t:w.ru});L.push({rel:R(s,H(w.ex)),t:w.ex})});
  L.push({rel:R('nl',H(NLT(w.nl))),t:NLT(w.nl)});L.push({rel:R('nl',H(NLT(w.exnl))),t:NLT(w.exnl)})});
 if(all)AudioKeys.collect(W,LES,REG.fd).forEach(t=>st.forEach(s=>L.push({rel:R(s,H(t)),t})));
 const seen=new Set();return L.filter(x=>!seen.has(x.rel)&&seen.add(x.rel))}
const estMB=L=>L.reduce((n,x)=>n+(0.35+x.t.length/13)*BPS,0)/1e6;

/* ---- afspeellijst bouwen: alles aan elkaar plakken ---- */
async function buildTrack(ws,mins,pace){
 const R=AudioStore.rel,vs=ruStems(),sil=await AudioStore.bytes('audio/stil.mp3');
 if(!vs.length||!sil)return null;
 const nlOk=!!(await AudioStore.bytes(R('nl',H(NLT(ws[0].nl)))));
 const sd=sil.byteLength/BPS,parts=[],marks=[];let t=0;
 const add=u=>{parts.push(u);t+=u.byteLength/BPS};
 const pause=s=>{const n=Math.max(1,Math.round(s/sd));for(let k=0;k<n;k++)add(sil)};
 /* Te weinig woorden voor de gekozen tijd? Dan komt de lijst nog een keer langs (maximaal 3 rondes), met de stemmen verwisseld. */
 for(let i=0;i<ws.length*3&&t<mins*60;i++){
  const w=ws[i%ws.length],r=Math.floor(i/ws.length),vA=vs[(i+r)%vs.length],vB=vs[(i+r+1)%vs.length];
  const a=await AudioStore.bytes(R(vA,H(w.ru)));if(!a)continue;
  const e=await AudioStore.bytes(R(vB,H(w.ex))),n=nlOk?await AudioStore.bytes(R('nl',H(NLT(w.nl)))):null,en=nlOk?await AudioStore.bytes(R('nl',H(NLT(w.exnl)))):null;
  marks.push({start:t,w});
  add(a);pause(Math.max(1.5,a.byteLength/BPS*1.2)*pace);            // tijd om het woord na te zeggen
  if(n){add(n);pause(1*pace)}
  add(a);pause(1.5*pace);                                              // het woord nog een keer
  if(e){add(e);pause((e.byteLength/BPS*1.1+0.6)*pace);               // tijd om de zin na te zeggen
   if(en){add(en);pause(1.5*pace)}}
  else pause(1*pace)}
 if(!marks.length)return null;
 const b=new Blob(parts,{type:'audio/mpeg'});return{blob:b,url:URL.createObjectURL(b),marks,total:t}}

function showNow(w){const e=document.getElementById('carnow');if(e)e.innerHTML=w?`<div class=ru style="font-size:44px;line-height:1.2">${esc(stressed(w.ru))}</div><div style="font-size:22px">${esc(NLT(w.nl))}</div><div class="ru mut" style="margin-top:8px">${esc(w.ex)}</div>`:''}
function setBtn(){const b=document.getElementById('carbtn');if(b)b.textContent=CAR.playing?'⏸ Pauze':'▶ Start'}
function setMsg(m){CAR.busy=m;const e=document.getElementById('carmsg');if(e)e.textContent=m}

/* ---- Media Session: bediening via stuur, Bluetooth en lockscreen ---- */
function skip(d){if(CAR.mode!=='audio'||!CAR.marks.length)return;
 const t=AUEL.currentTime,M=CAR.marks;let cur=0;while(cur+1<M.length&&M[cur+1].start<=t)cur++;
 let i=d>0?cur+1:(t-M[cur].start>3?cur:cur-1);i=Math.max(0,Math.min(M.length-1,i));
 AUEL.currentTime=M[i].start;CAR.i=i;showNow(M[i].w)}
function mediaSession(){
 if(!('mediaSession' in navigator))return;
 try{navigator.mediaSession.metadata=new MediaMetadata({title:'Autostand',artist:'Русский шаг за шагом',album:'Russisch luisteren'});
  const A=(n,f)=>{try{navigator.mediaSession.setActionHandler(n,f)}catch(e){}};
  A('play',()=>AUEL.play());A('pause',()=>AUEL.pause());A('nexttrack',()=>skip(1));A('previoustrack',()=>skip(-1));
  A('seekforward',()=>skip(1));A('seekbackward',()=>skip(-1))}catch(e){}}
AUEL.addEventListener('timeupdate',()=>{if(AUEL.dataset.car!=='1'||!CAR.marks.length)return;const t=AUEL.currentTime;let i=0;while(i+1<CAR.marks.length&&CAR.marks[i+1].start<=t)i++;if(i!==CAR.i||!CAR.shown){CAR.i=i;CAR.shown=1;showNow(CAR.marks[i].w)}});
AUEL.addEventListener('play',()=>{if(AUEL.dataset.car==='1'){CAR.playing=true;setBtn()}});
AUEL.addEventListener('pause',()=>{if(AUEL.dataset.car==='1'){CAR.playing=false;setBtn()}});
AUEL.addEventListener('ended',()=>{if(AUEL.dataset.car==='1'){CAR.playing=false;setBtn();setMsg('Klaar. Tik op Start om opnieuw te beginnen.');AUEL.currentTime=0}});

/* ---- reserve: stem van de telefoon (werkt alleen met scherm aan) ---- */
function speak(text,lang,rate){return new Promise(res=>{try{const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate;const v=lang==='ru-RU'?ruVoice():null;if(v)u.voice=v;u.onend=u.onerror=()=>res();speechSynthesis.speak(u)}catch(e){res()}})}
async function ttsLoop(){
 const my=CAR.run=(CAR.run||0)+1;
 while(CAR.playing&&CAR.run===my&&CAR.i<CAR.words.length){
  const w=CAR.words[CAR.i],p=CAR.pace;showNow(w);
  await speak(w.ru,'ru-RU',S.rate);if(CAR.run!==my)return;await wait(1800*p);
  await speak(NLT(w.nl),'nl-NL',1);await wait(1000*p);
  await speak(w.ru,'ru-RU',S.rate);await wait(1500*p);
  await speak(w.ex,'ru-RU',S.rate);await wait(2500*p);
  await speak(NLT(w.exnl),'nl-NL',1);await wait(1500*p);
  if(CAR.run===my)CAR.i++}
 if(CAR.run===my&&CAR.i>=CAR.words.length){CAR.playing=false;CAR.i=0;setBtn();setMsg('Klaar. Tik op Start om opnieuw te beginnen.')}}

/* ---- scherm ---- */
function carView(){
 const a=ruStems(),nlTxt=a.length?`Stemmen op dit apparaat: ${a.join(', ')}.`:'Nog geen opgenomen stemmen gevonden; de telefoonstem wordt gebruikt.';
 const sel=(k,opts)=>`<select data-a=carset data-v=${k}>${opts.map(o=>`<option value="${o[0]}" ${String(CAR[k])===String(o[0])?'selected':''}>${o[1]}</option>`).join('')}</select>`;
 const files=carFiles(false),all=carFiles(true),have=files.filter(x=>AudioStore.has(x.rel)).length;
 let h=`<div class=card><h2>Autostand</h2><p class=mut>Alleen luisteren. Bereid thuis een playlist voor, leg je telefoon neer, tik één keer op Start en bedien verder alleen met de knoppen van je auto of koptelefoon. Je hoort het woord, de Nederlandse vertaling, het woord nog eens en een voorbeeldzin, met pauzes om na te zeggen.</p>
 <h3>1. Kies wat je wilt horen</h3>
 ${sel('src',[['les','Woorden van mijn afgeronde lessen'],['due','Woorden die ik moet herhalen'],['week','Thema van deze week']])}
 ${sel('mins',[[10,'ongeveer 10 minuten'],[20,'ongeveer 20 minuten'],[30,'ongeveer 30 minuten'],[45,'ongeveer 45 minuten']])}
 ${sel('pace',[[0.7,'Pauzes: kort'],[1,'Pauzes: normaal'],[1.5,'Pauzes: lang']])}
 <button class=b data-a=carbuild>Maak playlist klaar</button><p id=carmsg class=mut>${esc(CAR.busy)}</p></div>`;
 if(CAR.ready)h+=`<div class=card><h3>2. Afspelen</h3><p class=mut>${CAR.mode==='audio'?`Klaar: ${CAR.marks.length} woorden, ongeveer ${Math.round(CAR.track.total/60)} minuten. Dit blijft ook doorspelen als het scherm uit gaat.`:`Klaar: ${CAR.words.length} woorden met de stem van je telefoon. Houd het scherm aan.`}</p>
  <div id=carnow style="min-height:130px;text-align:center;padding:10px"></div>
  <button id=carbtn class=b style="width:100%;font-size:26px;padding:22px" data-a=carplay>${CAR.playing?'⏸ Pauze':'▶ Start'}</button>
  <div style="display:flex;gap:8px"><button class="b s" style="flex:1;font-size:20px;padding:16px" data-a=carprev>⏮ Vorige</button><button class="b s" style="flex:1;font-size:20px;padding:16px" data-a=carnext>Volgende ⏭</button></div>
  <button class="b s sm" data-a=carstop>Stoppen</button></div>`;
 h+=`<div class=card><h3>Audio offline bewaren</h3><p class=mut>${nlTxt} Offline staat nu ${have} van ${files.length} bestanden voor de Autostand${AudioStore.supported()?'':' (deze browser kan dat niet bewaren)'}.</p>
 <p class=mut>Doe dit op wifi en laat de app open tot het klaar is.</p>
 <button class=b data-a=cardl data-v=car>Voor de Autostand (±${estMB(files).toFixed(1)} MB)</button><button class="b s" data-a=cardl data-v=all>Alle oefen-audio (±${estMB(all).toFixed(1)} MB)</button>
 ${CAR.dl?'<button class="b r sm" data-a=dlstop>Stop</button>':''}<p id=dlmsg class=mut>${esc(CAR.dlmsg)}</p>
 ${AudioStore.count()?'<button class="b s sm" data-a=dlclear>Offline audio wissen</button>':''}</div>`;
 return h}
VIEWS.car=carView;NAV.splice(NAV.findIndex(n=>n[0]=='lis')+1,0,['car','Auto']);
AFTER.push(()=>{if(V==='car'&&CAR.ready&&CAR.marks.length){CAR.shown=0;if(CAR.mode==='audio')showNow(CAR.marks[CAR.i]&&CAR.marks[CAR.i].w);else showNow(CAR.words[CAR.i])}});

ACT.carset=(v,e)=>{CAR[v]=v==='src'?e.target.value:+e.target.value};
ACT.carbuild=async()=>{
 CAR.ready=false;CAR.playing=false;CAR.run=(CAR.run||0)+1;AUEL.pause();AUEL.dataset.car='';speechSynthesis&&speechSynthesis.cancel();
 const ws=carWords();setMsg('Bezig met klaarzetten...');render();
 let tr=null;try{tr=await buildTrack(ws,CAR.mins,CAR.pace)}catch(e){tr=null}
 if(tr){CAR.mode='audio';CAR.track=tr;CAR.marks=tr.marks;CAR.i=0;CAR.words=tr.marks.map(m=>m.w);setMsg('')}
 else{CAR.mode='tts';CAR.words=ws.slice(0,Math.max(5,Math.round(CAR.mins*60/(14*CAR.pace))));CAR.marks=CAR.words.map(w=>({w}));CAR.i=0;
  setMsg(ruStems().length?'Niet alle bestanden staan offline; de telefoonstem wordt gebruikt. Download eerst de audio hieronder.':'Er zijn nog geen opgenomen stemmen; de telefoonstem wordt gebruikt.')}
 CAR.ready=true;render();return 1};
/* Let op: Start moet direct bij de tik beginnen (geen "await" ervoor), anders blokkeert een iPhone het geluid. */
ACT.carplay=()=>{
 if(!CAR.ready)return 1;
 if(CAR.mode==='audio'){
  if(CAR.playing){AUEL.pause();return 1}
  if(AUEL.dataset.car!=='1'){AUEL.dataset.car='1';AUEL.src=CAR.track.url;const t0=CAR.marks[CAR.i]?CAR.marks[CAR.i].start:0;AUEL.addEventListener('loadedmetadata',()=>{AUEL.currentTime=t0},{once:true})}
  AUEL.defaultPlaybackRate=1;AUEL.playbackRate=1;AUEL.play().catch(()=>setMsg('Afspelen is geblokkeerd. Tik nog eens op Start.'));mediaSession();CAR.playing=true;setBtn();return 1}
 if(CAR.playing){CAR.playing=false;CAR.run++;speechSynthesis.cancel();setBtn();return 1}
 CAR.playing=true;setBtn();ttsLoop();return 1};
ACT.carnext=()=>{if(CAR.mode==='audio')skip(1);else{CAR.run++;speechSynthesis.cancel();CAR.i=Math.min(CAR.words.length-1,CAR.i+1);if(CAR.playing)ttsLoop();else showNow(CAR.words[CAR.i])}return 1};
ACT.carprev=()=>{if(CAR.mode==='audio')skip(-1);else{CAR.run++;speechSynthesis.cancel();CAR.i=Math.max(0,CAR.i-1);if(CAR.playing)ttsLoop();else showNow(CAR.words[CAR.i])}return 1};
ACT.carstop=()=>{CAR.playing=false;CAR.run++;AUEL.pause();AUEL.dataset.car='';speechSynthesis&&speechSynthesis.cancel();CAR.ready=false;CAR.i=0};
ACT.cardl=v=>{
 if(CAR.dl)return 1;
 const L=carFiles(v==='all');AudioStore.persist();
 const e=document.getElementById('dlmsg'),say_=m=>{CAR.dlmsg=m;const x=document.getElementById('dlmsg');if(x)x.textContent=m};
 if(!navigator.onLine){say_('Geen internet: downloaden kan alleen online.');return 1}
 if(!ruStems().length){say_('Er staan nog geen opgenomen stemmen op de server. Maak ze eerst met het script (README, onderdeel Audio).');return 1}
 say_('Starten...');
 CAR.dl=AudioStore.download(L,(d,n,b,miss,fail)=>say_(`${d} van ${n} bestanden, ${(b/1e6).toFixed(1)} MB${miss?`, ${miss} ontbreken op de server`:''}${fail?`, ${fail} mislukt`:''}`));
 CAR.dl.promise.then(r=>{CAR.dl=null;say_(r.stopped?'Gestopt.':`Klaar: ${r.done} van ${r.total} offline.${r.miss?` ${r.miss} bestanden ontbreken nog op de server (genereer de audio opnieuw).`:''}${r.fail?` ${r.fail} mislukt, probeer het later nog eens.`:''}`);if(V==='car')render()});
 return 1};
ACT.dlstop=()=>{if(CAR.dl)CAR.dl.stop();return 1};
ACT.dlclear=async()=>{await AudioStore.clear();CAR.dlmsg='Offline audio gewist.';render();return 1};
