const CFG=self.APP_CONFIG,EXT=CFG.audioExt||"mp3";
/* Lesdata staat in lessons/ (een bestand per week) */
const W=REG.words;

const LES=REG.lessons;
const A1PLAN=REG.plan.map(p=>[p[0],p[1],null]);REG.lessons.forEach(l=>{const i=REG.weekOf[l.id]-1;if(A1PLAN[i])A1PLAN[i][2]=l.id});
const ROAD={A1:["Alfabet en uitspraak (kort)","Basiswoordenschat","Jezelf voorstellen","Eenvoudige vragen","Dagelijkse situaties"],A2:["Dagelijkse gesprekken","Familie en werk","Reizen en boodschappen","Verleden en toekomst","Eenvoudige teksten"],B1:["Spontane gesprekken","Meningen","Ervaringen beschrijven","Nieuws en video","Zelfstandig communiceren"]};
const GRAM=["Persoonlijke voornaamwoorden","Werkwoordvervoegingen","Geslacht","Enkelvoud en meervoud","Tegenwoordige tijd","Verleden tijd","Toekomende tijd","Naamvallen","Werkwoordaspect","Bewegingswerkwoorden","Voorzetsels","Vraagzinnen en ontkenningen"];
const GDONE=REG.gdone;

/* ===== OPSLAG: zie storage.js (lokaal + synchronisatie) ===== */
let S;function save(){Store.save(S)}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const norm=s=>s.toLowerCase().replace(/ё/g,"е").replace(/[.,!?"«»]/g,"").replace(/\s+/g," ").trim();
const day=(d=new Date())=>d.toLocaleDateString("sv");
const words=()=>W.concat(S.custom);
const byId=id=>words().find(w=>w.id===id);

/* ===== WEEKPLANNING ===== */
/* Weken lopen van zondag t/m zaterdag. mon() geeft de datum van de ZONDAG waarmee de huidige week begint (naam bleef behouden). */
const DN=["Zo","Ma","Di","Wo","Do","Vr","Za"];
const TT=[["Woordenschat herhalen",15,"voc"],["Dagles",25,"les"],["Luisteren",10,"lis"],["Schrijven: 3 eigen zinnen",10,"les"]];
function mon(){const d=new Date();d.setDate(d.getDate()-d.getDay());return day(d)}
function tdy(){return new Date().getDay()}
/* Nieuwe week: oude planningen waren van maandag t/m zondag. Voortgang wordt overgenomen: zondag komt uit de vorige maandag-week (d=6),
   maandag t/m zaterdag uit de maandag-week die erna begint (d=0..5). Ontbrekende dagen krijgen een verse planning. */
function week(){const k=mon();if(!S.weeks[k]){const at=n=>{const d=new Date(k+"T12:00");d.setDate(d.getDate()+n);return day(d)},a=S.weeks[at(-6)]||[],b=S.weeks[at(1)]||[],w=[];
 for(let d=0;d<7;d++){const old=d==0?a.filter(t=>t.d==6):b.filter(t=>t.d==d-1);
  if(old.length)old.forEach(t=>w.push({...t,d}));else TT.forEach((t,i)=>w.push({id:"n"+d+"-"+i,d,t:t[0],m:t[1],go:t[2],done:false}))}
 S.weeks[k]=w;save()}return S.weeks[k]}
function hoursTotal(){return Object.values(S.log).reduce((a,b)=>a+b,0)/60}

/* ===== SM-2 herhaling: q = 1 (opnieuw), 3 (moeilijk), 4 (goed), 5 (makkelijk) ===== */
function grade(id,q){const c=S.cards[id]||{ef:2.5,n:0,iv:0};
 if(q<3){c.n=0;c.iv=0;c.due=Date.now()+6e5}
 else{c.n++;c.iv=c.n==1?1:c.n==2?4:Math.round(c.iv*c.ef);c.due=Date.now()+c.iv*864e5}
 c.ef=Math.max(1.3,c.ef+0.1-(5-q)*(0.08+(5-q)*0.02));S.cards[id]=c;save()}
const dueIds=()=>Object.keys(S.cards).filter(i=>S.cards[i].due<=Date.now()&&byId(i));
const known=()=>Object.values(S.cards).filter(c=>c.n>=1).length;

/* ===== SPRAAK (browser TTS) ===== */
/* Eerst een opgenomen AI-stem uit de map audio/ (bestandsnaam = hash van de tekst), anders de browserstem */
const H=AudioKeys.H;
let AU=null;
function tts(t,r){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="ru-RU";u.rate=r||S.rate;speechSynthesis.speak(u)}catch(e){}}
function say(t,r){let f=0;const fb=()=>{if(!f){f=1;tts(t,r)}};try{if(AU)AU.pause();AU=new Audio("audio/"+H(t)+'.'+EXT);AU.playbackRate=r||S.rate;AU.onerror=fb;AU.play().catch(fb)}catch(e){fb()}}

/* ===== STATUS ===== */
let LASTACT=null,V="dash",R=null,Q=null,filt="Alle",tab=tdy();
const NAV=[["dash","Dashboard"],["les","Mijn lessen"],["voc","Woordenschat"],["gram","Grammatica"],["lis","Luisteren"],["toets","Toetsen"],["voor","Voortgang"],["inst","Instellingen"]];

/* ===== OEFENRUNNER (lessen en toetsen) ===== */
function startRun(title,list,onEnd,intro){R={title,list,i:0,sc:0,fb:null,pk:[],onEnd,end:false,intro:intro||null};setupEx();render()}
function setupEx(){const x=R.list[R.i];if(x&&x.t=="order"){R.sh=x.w.map((_,i)=>i).reverse();R.pk=[]}}
function answer(ok){const x=R.list[R.i];R.fb={ok,txt:x.t=="mc"?x.o[x.a]:x.t=="order"?x.w.join(" "):x.a[0],e:x.e};if(ok)R.sc++;S[ok?"ok":"bad"]++;save();render()}
function exHTML(){const x=R.list[R.i];let h=`<div class="mut">Vraag ${R.i+1} van ${R.list.length}</div><div class="bar"><i style="width:${R.i/R.list.length*100}%"></i></div><h3>${esc(x.q)}</h3>`;
 if(R.fb)return h+`<div class="fb ${R.fb.ok?"ok":"no"}"><b>${R.fb.ok?"Goed!":"Niet helemaal."}</b> Antwoord: <span class=ru>${esc(R.fb.txt)}</span><br>${esc(R.fb.e)}</div><button class="b" data-a="next">Volgende</button>`;
 if(x.t=="mc")h+='<div class="opts">'+x.o.map((o,i)=>`<button class="b s" data-a="mc" data-v="${i}">${esc(o)}</button>`).join("")+"</div>";
 else if(x.t=="order")h+=`<div class="pick ru">${R.pk.map(i=>esc(x.w[i])).join(" ")}</div><div class="chips">${R.sh.filter(i=>!R.pk.includes(i)).map(i=>`<button class="b s ru" data-a="pk" data-v="${i}">${esc(x.w[i])}</button>`).join("")}</div><button class="b" data-a="chk">Controleer</button><button class="b s" data-a="rst">Wissen</button>`;
 else h+=`<input id="inp" class="ru" autocomplete="off" autocapitalize="off" placeholder="Typ in het Russisch"><button class="b" data-a="chk">Controleer</button><div class="mut">Tip: typ met een Russisch toetsenbord of schakel dit in via je instellingen.</div>`;
 return h}
function runHTML(){
 if(R.end){const p=Math.round(R.sc/R.list.length*100);return `<div class="card"><h2>${esc(R.title)}: klaar</h2><div class="stat"><b>${p}%</b>${R.sc} van ${R.list.length} goed</div><p>${R.msg||""}</p><button class="b" data-a="stop">Terug</button></div>`}
 if(R.intro){return `<div class="card"><h2>${esc(R.title)}</h2>${R.intro}<button class="b" data-a="begin">Start oefeningen</button><button class="b s" data-a="stop">Terug</button></div>`}
 return `<div class="card"><h2>${esc(R.title)}</h2>${exHTML()}<button class="b s sm" data-a="stop">Stoppen</button></div>`}

function openLesson(id){const l=LES.find(x=>x.id==id);
 const intro=`<p><b>Leerdoel:</b> ${l.goal}</p><h3>Nieuwe woorden</h3><div class=wrap><table>${l.v.map(i=>{const w=byId(i);return `<tr><td class=ru>${w.ru}</td><td>${esc(w.nl)}<div class=mut>${esc(w.ph)}</div></td><td><button class="b s sm" data-a="say" data-v="${esc(w.ru)}">Luister</button></td></tr>`}).join("")}</table></div><h3>Grammatica</h3><p>${l.g}</p><h3>Voorbeelden</h3>${l.ex.map(e=>`<p><span class=ru>${e[0]}</span> <button class="b s sm" data-a="say" data-v="${esc(e[0])}">Luister</button><br><span class=mut>${esc(e[1])}</span></p>`).join("")}`;
 startRun("Les: "+l.t,lessonSet(l),(sc,n)=>{const p=Math.round(sc/n*100);if(p>=70){S.done[l.id]=Math.max(S.done[l.id]||0,p);l.v.forEach(i=>{if(!S.cards[i])S.cards[i]={ef:2.5,n:0,iv:0,due:Date.now()}});save();return "Les afgerond. De woorden staan nu in je herhaalset."}return "Minder dan 70%: bekijk de uitleg nog eens en probeer opnieuw."},intro)}

function startTest(){const all=LES.flatMap(l=>l.x);const pick=all.slice().sort(()=>Math.random()-.5).slice(0,10);
 startRun("A1-eindtoets",pick,(sc,n)=>{const p=Math.round(sc/n*100),k=known();S.res.push({d:day(),n:"A1-eindtoets",p});
 let m=`Score ${p}%. Gekende woorden: ${k} (minimaal 15 nodig).`;if(p>=80&&k>=15){S.level="A1";m+=" Je niveau is nu <b>A1</b>."}else m+=" Voor promotie naar A1 heb je minstens 80% en 15 gekende woorden nodig.";save();return m})}

/* ===== WEERGAVE ===== */
function dash(){const wk=week(),min=wk.reduce((a,t)=>a+t.m,0),dn=wk.filter(t=>t.done).reduce((a,t)=>a+t.m,0);
 const lv=["A0+","A1","A2","B1"].indexOf(S.level),pr=Math.max(5,lv*30+Math.min(30,known()));
 const miss=wk.filter(t=>t.d<tdy()&&!t.done).length,dl=Object.keys(S.done).length;
 let h=`<div class="card"><h2>Welkom terug</h2><div class="grid"><div class="stat"><b>${S.level}</b>huidig niveau</div><div class="stat"><b>B1</b>streefniveau</div><div class="stat"><b>${hoursTotal().toFixed(1)} u</b>totaal gestudeerd</div><div class="stat"><b>${known()}</b>woorden geleerd</div><div class="stat"><b>${dl}/${LES.length}</b>lessen voltooid</div><div class="stat"><b>${dueIds().length}</b>woorden te herhalen</div></div><p class=mut>Weg naar B1</p><div class=bar><i style="width:${Math.min(100,pr)}%"></i></div></div>
 <div class="card"><h2>Dagelijkse mix</h2><p class=mut>Oude en nieuwe stof door elkaar: woorden, zinnen en luisteren.</p><button class=b data-a="mix">Start dagelijkse mix</button><button class="b s" data-a="speed">Snelle ronde (60 s)</button><button class="b s" data-a="theme" data-v="${Math.min(curWeek(),A1PLAN.length-1)}">Thema van deze week</button></div><div class="card"><h2>Weekplanning</h2><div class=mut>${(dn/60).toFixed(1)} van ${(min/60).toFixed(0)} uur</div><div class=bar><i style="width:${dn/min*100}%"></i></div><div class=days>${DN.map((n,i)=>`<button class="b sm ${i==tab?"":"s"}" data-a="tab" data-v="${i}">${n}${i==tdy()?" •":""}</button>`).join("")}</div>`;
 wk.filter(t=>t.d==tab).forEach(t=>{h+=`<label class="task ${t.done?"d":""}"><input type=checkbox data-a="tog" data-v="${t.id}" ${t.done?"checked":""}><span>${esc(t.t)} <span class=mut>(${t.m} min)</span></span><button class="b s sm" style="margin-left:auto" data-a="go" data-v="${t.go}">Open</button></label>`});
 h+=miss?`<p>${miss} gemiste taken. <button class="b r sm" data-a="resched">Plan opnieuw voor vandaag</button></p>`:"";return h+"</div>"}

function les(){let h=`<div class="card"><h2>Mijn lessen</h2>`+LES.map(l=>`<div class=task><div><b>${esc(l.t)}</b> <span class=mut>(${l.lvl})</span><br><span class=mut>${esc(l.goal)}</span></div><span style="margin-left:auto">${S.done[l.id]?S.done[l.id]+"%":""}</span><button class="b sm" data-a="les" data-v="${l.id}">${S.done[l.id]?"Herhaal":"Start"}</button></div>`).join("")+"</div>";
 h+=`<div class="card"><h2>Curriculum A1 tot B1</h2>`+A1PLAN.map((p,i)=>`<div class=task><span><b>Week ${i+1}</b> ${esc(p[0])}<br><span class=mut>${esc(p[1])}</span>${p[2]&&S.done[p[2]]?`<br><b>Eindtaak:</b> ${esc(UT[p[2]]||'')} ✔`:''}</span>${p[2]?`<button class="b sm" style="margin-left:auto" data-a="les" data-v="${p[2]}">Open</button><button class="b s sm" data-a="theme" data-v="${i}">Themaset</button>`:`<span class=mut style="margin-left:auto">volgt</span>`}</div>`).join("")+`<h3>A2 en B1</h3>`+["A2","B1"].map(k=>`<div class=mut>${k}: ${ROAD[k].join(" · ")}</div>`).join("")+`<p class=mut>A1 beslaat ongeveer 24 weken (168 uur). Uitgewerkt: ${LES.length} lessen.</p></div>`;return h}

function voc(){
 if(Q){if(!Q.q.length)return `<div class=card><h2>Klaar</h2><p>Alle kaarten voor nu zijn herhaald.</p><button class=b data-a="vstop">Terug</button></div>`;
  const w=byId(Q.q[0]);let h=`<div class=card><div class=mut>${Q.q.length} kaarten over</div><h2 class=ru style="font-size:30px">${w.ru}</h2>`;
  if(!Q.show)return h+`<button class=b data-a="say" data-v="${esc(w.ru)}">Luister</button><button class=b data-a="vshow">Toon antwoord</button></div>`;
  return h+`<p><b>${esc(w.nl)}</b><br><span class=mut>${esc(w.ph)}</span></p><p class=ru>${esc(w.ex)}</p><p class=mut>${esc(w.exnl)}</p><button class="b r" data-a="gr" data-v="1">Opnieuw</button><button class="b s" data-a="gr" data-v="3">Moeilijk</button><button class=b data-a="gr" data-v="4">Goed</button><button class="b s" data-a="gr" data-v="5">Makkelijk</button></div>`}
 const cats=["Alle",...new Set(words().map(w=>w.cat))];
 let h=`<div class=card><h2>Woordenschat</h2><p>${dueIds().length} te herhalen · ${Object.keys(S.cards).length} van ${words().length} woorden in je set</p><button class=b data-a="vstart">Start herhaling</button><button class="b s" data-a="vnew">Voeg 5 nieuwe woorden toe</button></div>
 <div class=card><h3>Eigen woord toevoegen</h3><input id=n1 class=ru placeholder="Russisch"><input id=n2 placeholder="Nederlands"><input id=n3 class=ru placeholder="Voorbeeldzin (Russisch)"><input id=n4 placeholder="Vertaling voorbeeldzin"><select id=n5>${cats.slice(1).map(c=>`<option>${c}</option>`).join("")}</select><button class=b data-a="vadd">Toevoegen</button></div>
 <div class=card><select data-a="filt">${cats.map(c=>`<option ${c==filt?"selected":""}>${c}</option>`).join("")}</select><div class=wrap><table>`;
 words().filter(w=>filt=="Alle"||w.cat==filt).forEach(w=>{h+=`<tr><td class=ru>${esc(w.ru)}</td><td>${esc(w.nl)}</td><td><button class="b s sm" data-a="say" data-v="${esc(w.ru)}">Luister</button>${w.id[0]=="c"?`<button class="b s sm" data-a="vdel" data-v="${w.id}">Wis</button>`:""}</td></tr>`});return h+"</table></div></div>"}

function gram(){return `<div class=card><h2>Grammatica</h2><p class=mut>Stapsgewijs; eerdere onderwerpen komen terug in de toetsen.</p>`+GRAM.map(g=>`<div class=task><span>${g}</span>${GDONE[g]?`<button class="b sm" style="margin-left:auto" data-a="les" data-v="${GDONE[g]}">Naar les</button>`:`<span class=mut style="margin-left:auto">gepland</span>`}</div>`).join("")+"</div>"}

function lis(){const ex=words();return `<div class=card><h2>Luisteren</h2><p class=mut>Gebruikt de Russische stem van je browser (indien beschikbaar). Tempo: ${S.rate.toFixed(2)}x</p><input type=range min=0.7 max=1.2 step=0.05 value=${S.rate} data-a="rate"><div class=wrap><table>`+ex.map(w=>`<tr><td class=ru>${esc(w.ex)}</td><td class=mut>${esc(w.exnl)}</td><td><button class="b sm" data-a="say" data-v="${esc(w.ex)}">Speel</button><button class="b s sm" data-a="say3" data-v="${esc(w.ex)}">3x</button></td></tr>`).join("")+`</table></div></div>`}

function toets(){return `<div class=card><h2>Toetsen</h2><p>De A1-eindtoets bestaat uit 10 willekeurige vragen uit alle lessen. Je promoveert bij minstens 80% én 15 gekende woorden.</p><button class=b data-a="test">Start A1-eindtoets</button></div><div class=card><h3>Resultaten</h3>${S.res.length?S.res.slice().reverse().map(r=>`<div class=task><span>${r.d} · ${esc(r.n)}</span><b style="margin-left:auto">${r.p}%</b></div>`).join(""):"<p class=mut>Nog geen toetsen gemaakt.</p>"}</div>`}

function voor(){const ds=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);ds.push([day(d),S.log[day(d)]||0])}
 const mx=Math.max(30,...ds.map(d=>d[1])),tot=S.ok+S.bad,w7=ds.slice(7).reduce((a,d)=>a+d[1],0),m30=Object.entries(S.log).filter(([k])=>k.slice(0,7)==day().slice(0,7)).reduce((a,[,v])=>a+v,0);
 return `<div class=card><h2>Voortgang</h2><div class=grid><div class=stat><b>${(w7/60).toFixed(1)} u</b>afgelopen 7 dagen</div><div class=stat><b>${(m30/60).toFixed(1)} u</b>deze maand</div><div class=stat><b>${tot?Math.round(S.ok/tot*100):0}%</b>goed (${S.ok} goed, ${S.bad} fout)</div><div class=stat><b>${known()}</b>woorden beheerst</div></div><h3>Studieminuten per dag (14 dagen)</h3><div class=cols>${ds.map(d=>`<div title="${d[0]}: ${d[1]} min" style="height:${d[1]/mx*100}%"></div>`).join("")}</div><h3>Per les</h3>${LES.map(l=>`<div class=task><span>${esc(l.t)}</span><b style="margin-left:auto">${S.done[l.id]?S.done[l.id]+"%":"–"}</b></div>`).join("")}</div>`}

function inst(){return `<div class=card><h2>Instellingen en back-up</h2><p class=mut>Versie ${esc(self.APP_CONFIG.version)} · Lesstand: ${esc(RUNST)}</p>${codeBlock()}<p>Je voortgang wordt automatisch opgeslagen in deze browser. Kopieer de tekst hieronder om een back-up te maken, of plak een eerdere back-up om te herstellen.</p><textarea id=ex readonly>${esc(JSON.stringify(S))}</textarea><button class=b data-a="copy">Kopieer back-up</button><textarea id=im placeholder="Plak hier je back-up (JSON)"></textarea><button class=b data-a="imp">Herstel back-up</button><button class="b r" data-a="reset">Alles wissen</button><h3>Stem</h3><select data-a="voice"><option value="">Willekeurig</option>${AVV.map(v=>`<option ${S.voice==v?'selected':''}>${v}</option>`).join('')}</select>${AVV.length?'':'<p class=mut>Nog geen opgenomen stemmen gevonden. Zie de README, onderdeel Audio.</p>'}${Badge.html()}<h3>Verbinding testen</h3><p class=mut>Controleert stap voor stap of Firebase goed is ingesteld (README, stap 4 t/m 6) en vertelt wat je nog moet doen.</p><button class=b data-a=diag>Test verbinding</button><pre id=diag class=mut style="white-space:pre-wrap">${esc(Store.lastHint()||'')}</pre><p id=msg class=mut></p></div>`}

/* VIEWS = welk scherm bij welk tabblad hoort; AFTER = functies die na elke weergave draaien (badge, QR-code). Nieuwe onderdelen hangen zich hier aan. */
const VIEWS={dash,les,voc,gram,lis,toets,voor,inst},AFTER=[];
function render(){$("#nav").innerHTML=NAV.map(n=>`<button class="${V==n[0]?"on":""}" data-a="nav" data-v="${n[0]}">${n[1]}</button>`).join("");
 $("#app").innerHTML=SP?spHTML():R?runHTML():(VIEWS[V]||dash)();
 saveRun();AFTER.forEach(f=>{try{f()}catch(e){}})}

/* ===== LESSTAND BEWAREN =====
   Na elke stap (render) wordt de lopende les opgeslagen in localStorage (alleen op dit apparaat, niet in Firestore).
   Bij het starten van de app gaat de les automatisch verder waar je was (resumeRun, aangeroepen in start.js).
   onEnd is een functie en kan niet worden opgeslagen: daarom onthouden we welke knop de les startte (R.src),
   starten we die opnieuw en zetten daarna de bewaarde stand terug. */
const RUNKEY=(self.APP_CONFIG.storageKey||'app')+'-run';let RESUMING=false,RUNHOLD=true;
let STASH=null;   /* een les die even is weggeborgen omdat je naar een ander tabblad ging: {R, vw} */
let RUNST='geen les bezig';   /* status voor Instellingen: laat zien of het bewaren van de lesstand werkt */
function saveRun(){if(RESUMING||RUNHOLD)return;try{const r=R||(STASH&&STASH.R);
 if(r&&r.src&&r.steps&&!r.end){const{onEnd,cur,list,...st}=r;localStorage.setItem(RUNKEY,JSON.stringify({src:r.src,V:r.vw||V,st}));
  RUNST='bewaard om '+new Date().toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})+' (stap '+(r.si+1)+', vraag '+((r.i||0)+1)+')'}
 else{localStorage.removeItem(RUNKEY);RUNST='geen les bezig'}}catch(e){RUNST='bewaren mislukt: '+((e&&e.name)||e)}}
/* iOS kan de app zonder waarschuwing uit het geheugen halen: bewaar de lesstand ook op het moment dat de app naar de achtergrond gaat */
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveRun()});addEventListener('pagehide',saveRun);
function resumeRun(){let d=null;try{d=JSON.parse(localStorage.getItem(RUNKEY)||'null')}catch(e){}
 RESUMING=true;
 try{if(d&&d.src&&d.st&&d.st.steps&&ACT[d.src.a]){ACT[d.src.a](d.src.v);
   if(R&&R.steps){Object.assign(R,d.st);R.cur=R.steps[R.si]||null;R.list=(R.cur&&R.cur.k=='ex')?R.cur.list:[];if(d.V)V=d.V}else R=null}}
 catch(e){R=null}
 RESUMING=false;RUNHOLD=false}

/* ===== ACTIES (één listener voor alle knoppen) ===== */
const ACT={
 nav:v=>{V=v;R=null;Q=null},tab:v=>tab=+v,
 tog:v=>{const t=week().find(t=>t.id==v);t.done=!t.done;S.log[day()]=Math.max(0,(S.log[day()]||0)+(t.done?t.m:-t.m));save()},
 resched:()=>{week().forEach(t=>{if(t.d<tdy()&&!t.done)t.d=tdy()});tab=tdy();save()},
 go:v=>{if(v=="les")V="les";else if(v=="voc"){V="voc"}else V="lis"},
 les:v=>{V="les";openLesson(v)},say:v=>say(v),say3:v=>{say(v);setTimeout(()=>say(v),3500);setTimeout(()=>say(v),7000)},
 rate:(v,e)=>{S.rate=+e.target.value;save()},
 begin:()=>{R.intro=null;setupEx()},stop:()=>{R=null;speechSynthesis&&speechSynthesis.cancel()},
 mc:v=>answer(+v==R.list[R.i].a),pk:v=>R.pk.push(+v),rst:()=>R.pk=[],
 chk:()=>{const x=R.list[R.i];if(x.t=="order")answer(norm(R.pk.map(i=>x.w[i]).join(" "))==norm(x.w.join(" ")));else{const v=$("#inp").value;answer(x.a.map(norm).includes(norm(v)))}},
 next:()=>{R.fb=null;R.i++;if(R.i>=R.list.length){R.msg=R.onEnd(R.sc,R.list.length);R.end=true}else setupEx()},
 test:()=>startTest(),
 vstart:()=>{Q={q:dueIds(),show:false};if(!Q.q.length){Q=null;alert_("Geen kaarten te herhalen. Voeg nieuwe woorden toe.")}},
 vnew:()=>{let n=0;words().forEach(w=>{if(n<5&&!S.cards[w.id]){S.cards[w.id]={ef:2.5,n:0,iv:0,due:Date.now()};n++}});save()},
 vshow:()=>Q.show=true,vstop:()=>Q=null,
 gr:v=>{const id=Q.q.shift();grade(id,+v);if(+v<3)Q.q.push(id);Q.show=false},
 vadd:()=>{const r=$("#n1").value.trim(),n=$("#n2").value.trim();if(!r||!n)return;const id="c"+Date.now();S.custom.push({id,ru:r,nl:n,ph:"",ex:$("#n3").value||r,exnl:$("#n4").value||n,cat:$("#n5").value});S.cards[id]={ef:2.5,n:0,iv:0,due:Date.now()};save()},
 vdel:v=>{S.custom=S.custom.filter(w=>w.id!=v);delete S.cards[v];save()},
 filt:(v,e)=>filt=e.target.value,
 copy:()=>{const t=$("#ex");t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand("copy")}$("#msg").textContent="Gekopieerd.";return 1},
 imp:()=>{try{const d=JSON.parse($("#im").value);if(!d.cards||!d.weeks)throw 0;S=d;save();$("#msg").textContent="Hersteld.";return 0}catch(e){$("#msg").textContent="Ongeldige back-up.";return 1}},
 reset:()=>{if(!confirmClick())return 1;{S=Store.fresh();save()}}
};
let rc=0;function confirmClick(){rc++;setTimeout(()=>rc=0,4000);if(rc<2){$("#msg").textContent="Klik nogmaals binnen 4 seconden om alles te wissen.";return false}return true}
function alert_(m){setTimeout(()=>{const a=$("#app");a.insertAdjacentHTML("afterbegin",`<div class="fb no">${m}</div>`)},0)}
function fire(e){const el=e.target.closest("[data-a]");if(!el)return;if(e.type=="click"&&(el.tagName=="SELECT"||el.type=="range"||el.type=="checkbox"))return;
 if(e.type=="change"&&!(el.tagName=="SELECT"||el.type=="range"||el.type=="checkbox"))return;
 LASTACT={a:el.dataset.a,v:el.dataset.v};const skip=ACT[el.dataset.a](el.dataset.v,e);if(R&&!R.vw)R.vw=V;if(skip===1)return;render()}
document.addEventListener("click",fire);document.addEventListener("change",fire);
/* ===== v2: woordenbank (nooit letter voor letter typen), mix en match, beheersing, dagelijkse mix ===== */
const UT=REG.ut;
/* Vaste afleiders voor vormen van hetzelfde woord (naamvallen, vervoegingen); uitbreiden bij nieuwe lessen */
const FD=REG.fd;
const rnd=a=>a.slice().sort(()=>Math.random()-.5);
const tok=AudioKeys.tok;
function pool(){const p=new Set();words().forEach(w=>tok(w.ex).forEach(t=>p.add(t.toLowerCase())));LES.forEach(l=>l.x.forEach(x=>{if(Array.isArray(x.a))x.a.forEach(a=>tok(a).forEach(t=>p.add(t.toLowerCase())));if(x.w)x.w.forEach(t=>p.add(t.toLowerCase()))}));return [...p]}
/* bank = woordenbank: tik de juiste woorden in volgorde, met extra afleiders */
function bank(q,w,e){const lw=w.map(t=>t.toLowerCase());const d=rnd(pool().filter(p=>!lw.includes(p))).slice(0,2);return{t:'bank',q,w,all:rnd(w.concat(d)),e}}
/* Zet oude oefenvormen (typen, invullen, volgorde) om naar meerkeuze of woordenbank */
function prep(x){if(x.t=='mc'){const c=x.o[x.a],o=rnd(x.o);return{...x,o,a:o.indexOf(c)}}if(x.t=='bank')return x;
 if(x.t=='order')return bank(x.q,x.w,x.e);
 const a=x.a[0];
 if(x.t=='fill'){const d=x.d||FD[a]||rnd(pool().filter(p=>p!=a.toLowerCase())).slice(0,3);const o=rnd([a,...d]);return{t:'mc',q:x.q,o,a:o.indexOf(a),e:x.e,ru:1}}
 if(x.t=='type'){const w=tok(a);if(w.length==1){const d=rnd(words().map(v=>v.ru).filter(v=>v!=a)).slice(0,3);const o=rnd([a,...d]);return{t:'mc',q:x.q,o,a:o.indexOf(a),e:x.e,ru:1}}return bank(x.q,w,x.e)}
 return x}
/* Oefeningen die automatisch uit woorden ontstaan */
function wexs(w){const o=words().filter(v=>v.id!=w.id);
 const nlo=rnd([w.nl,...rnd(o).slice(0,3).map(v=>v.nl)]),ruo=rnd([w.ru,...rnd(o).slice(0,3).map(v=>v.ru)]);
 return [{t:'mc',q:'Wat betekent «'+w.ru+'»?',o:nlo,a:nlo.indexOf(w.nl),e:w.ru+' = '+w.nl+' ('+w.ph+')',say:w.ru,wid:w.id},
 {t:'mc',q:'Kies het Russische woord: '+w.nl,o:ruo,a:ruo.indexOf(w.ru),e:w.nl+' = '+w.ru,ru:1,wid:w.id}]}
function sex(w){const ws=tok(w.ex);if(ws.length<2)return null;const b=bank('Vertaal: '+w.exnl,ws,w.ex);b.wid=w.id;return b}
function lis1(w){const o=rnd([w.exnl,...rnd(words().filter(v=>v.id!=w.id)).slice(0,3).map(v=>v.exnl)]);return{t:'mc',q:'Luister en kies de vertaling.',o,a:o.indexOf(w.exnl),e:w.ex+' = '+w.exnl,say:w.ex,wid:w.id}}
function wmix(w){const a=[wexs(w)[Math.floor(Math.random()*2)],sex(w),lis1(w)].filter(Boolean);return a[Math.floor(Math.random()*a.length)]}
/* Les = eigen oefeningen + oefeningen op de nieuwe woorden + herhaling van eerdere lessen, door elkaar */
function lessonSet(l){const L=l.x.slice();
 rnd(l.v).slice(0,3).forEach(i=>{const w=byId(i);if(w)L.push(...wexs(w))});
 rnd(l.v).slice(0,2).forEach(i=>{const w=byId(i),s=w&&sex(w);if(s)L.push(s)});
 const w1=byId(rnd(l.v)[0]);if(w1)L.push(lis1(w1));
 const old=LES.filter(o=>o.id!=l.id&&S.done[o.id]);
 if(old.length){const oo=[];old.forEach(o=>oo.push(...o.x));L.push(...rnd(oo).slice(0,4));rnd(old.flatMap(o=>o.v)).slice(0,2).forEach(i=>{const w=byId(i);if(w)L.push(wmix(w))})}
 return L}
/* Runner: alles gemixt; een fout antwoord komt later terug (max 2x), zo eindigt de les pas als het zit */
function startRun(title,list,onEnd,intro){const L=rnd(list.map(prep));R={title,list:L,n0:L.length,i:0,sc:0,fb:null,pk:[],onEnd,end:false,intro:intro||null};render()}
function setupEx(){R.pk=[]}
function answer(ok){const x=R.list[R.i];R.fb={ok,txt:x.t=='mc'?x.o[x.a]:x.w.join(' '),e:x.e};
 if(ok&&!x.re)R.sc++;if(!ok&&(x.re||0)<2)R.list.push(reshuf({...x,re:(x.re||0)+1}));
 if(x.wid&&!x.re)grade(x.wid,ok?4:1);S[ok?'ok':'bad']++;save();render()}
function exHTML(){const x=R.list[R.i];
 let h=`<div class='mut'>Vraag ${R.i+1} van ${R.list.length}${x.re?' (herhaling)':''}</div><div class='bar'><i style='width:${R.i/R.list.length*100}%'></i></div><h3>${esc(x.q)}</h3>`;
 if(x.say)h+=`<button class='b s' data-a='say' data-v='${esc(x.say)}'>Luister</button>`;
 if(R.fb)return h+`<div class='fb ${R.fb.ok?'ok':'no'}'><b>${R.fb.ok?'Goed!':'Niet helemaal.'}</b> Antwoord: <span class=ru>${esc(R.fb.txt)}</span><br>${esc(R.fb.e)}${sayBlock(x)}</div><button class='b' data-a='next'>Volgende</button>`;
 if(x.t=='mc')return h+`<div class='opts'>`+x.o.map((o,i)=>`<button class='b s ${x.ru?'ru':''}' data-a='mc' data-v='${i}'>${esc(o)}</button>`).join('')+`</div>`;
 return h+`<div class='pick ru'>${R.pk.map(i=>esc(x.all[i])).join(' ')}</div><div class='chips'>${x.all.map((w,i)=>R.pk.includes(i)?'':`<button class='b s ru' data-a='pk' data-v='${i}'>${esc(w)}</button>`).join('')}</div><button class='b' data-a='chk'>Controleer</button><button class='b s' data-a='rst'>Wissen</button>`}
function runHTML(){
 if(R.end){const p=Math.round(R.sc/R.n0*100);return `<div class='card'><h2>${esc(R.title)}: klaar</h2><div class='stat'><b>${p}%</b>${R.sc} van ${R.n0} meteen goed</div><p>${R.msg||''}</p><button class='b' data-a='stop'>Terug</button></div>`}
 if(R.intro)return `<div class='card'><h2>${esc(R.title)}</h2>${R.intro}<button class='b' data-a='begin'>Start oefeningen</button><button class='b s' data-a='stop'>Terug</button></div>`;
 return `<div class='card'><h2>${esc(R.title)}</h2>${exHTML()}<button class='b s sm' data-a='stop'>Stoppen</button></div>`}
ACT.begin=()=>{R.intro=null;R.pk=[]};
ACT.chk=()=>{const x=R.list[R.i];answer(norm(R.pk.map(i=>x.all[i]).join(' '))==norm(x.w.join(' ')))};
ACT.next=()=>{R.fb=null;R.pk=[];R.i++;if(R.i>=R.list.length){R.msg=R.onEnd(R.sc,R.n0);R.end=true}};
/* Dagelijkse mix: eerdere lessen + woorden die aan de beurt zijn, door elkaar */
ACT.mix=()=>{V='les';const dn=LES.filter(l=>S.done[l.id]),ids=dueIds().length?dueIds():Object.keys(S.cards);
 if(!dn.length&&!ids.length){alert_('Rond eerst een les af, dan kun je mixen.');return}
 let L=[];dn.forEach(l=>L.push(...l.x));L=rnd(L).slice(0,8);
 rnd(ids).slice(0,8).forEach(i=>{const w=byId(i);if(w)L.push(wmix(w))});
 startRun('Dagelijkse mix',L,()=>'Goed gedaan. Woorden die je fout had, komen eerder terug in je herhaalset.')};
/* Halve snelheid: aparte knop naast elke Luister-knop */
ACT.slow=v=>{say(v,0.5);return 1};
function addSlow(){document.querySelectorAll("button[data-a='say']:not([data-sl])").forEach(b=>{b.dataset.sl=1;const s=document.createElement('button');s.className=b.className;s.textContent='½ tempo';s.dataset.a='slow';s.dataset.v=b.dataset.v;b.after(s)})}
new MutationObserver(addSlow).observe(document.getElementById('app'),{childList:true,subtree:true});
/* Geluid bij het aantikken van een Russisch woord (woordenbank en keuzeknoppen) */
ACT.pk=v=>{const x=R.list[R.i];R.pk.push(+v);say(x.all[+v])};
ACT.mc=v=>{const x=R.list[R.i];if(x.ru)say(x.o[+v]);answer(+v==x.a)};
/* ===== v4: spraak direct starten bij de klik (anders blokkeren telefoons het geluid) ===== */
let HASAUDIO=false,WARNED=false;
try{fetch('audio/'+H('привет')+'.'+EXT,{method:'HEAD'}).then(r=>{HASAUDIO=r.ok&&/audio|mpeg|mp3|octet/.test(r.headers.get('content-type')||'')}).catch(()=>{})}catch(e){}
try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices()}catch(e){}
function ruVoice(){try{return speechSynthesis.getVoices().find(v=>/^ru/i.test(v.lang))||null}catch(e){return null}}
function tts(t,r){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),v=ruVoice();u.lang='ru-RU';if(v)u.voice=v;u.rate=r||S.rate;speechSynthesis.speak(u);
 if(!v&&!WARNED){WARNED=true;alert_('Geen Russische stem gevonden op dit apparaat. Installeer een Russische stem in de spraakinstellingen van je telefoon of computer, of gebruik de AI-stemmen via het script.')}}catch(e){}}
function say(t,r){if(!HASAUDIO){tts(t,r);return}let f=0;const fb=()=>{if(!f){f=1;tts(t,r)}};try{if(AU)AU.pause();AU=new Audio('audio/'+H(t)+'.'+EXT);AU.playbackRate=r||S.rate;AU.onerror=fb;AU.play().catch(fb)}catch(e){fb()}}
/* v5: normaal tempo is echt 1.0 (was 0.8), halve snelheid = 0.5; cancel alleen als er iets speelt */
function tts(t,r){try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t),v=ruVoice();u.lang='ru-RU';if(v)u.voice=v;u.rate=r||S.rate;speechSynthesis.speak(u);
 if(!v&&!WARNED){WARNED=true;alert_('Geen Russische stem gevonden op dit apparaat. Installeer een Russische stem in de spraakinstellingen van je telefoon of computer, of gebruik de AI-stemmen via het script.')}}catch(e){}}
/* ===== synchronisatie: zie storage.js. Hier alleen de koppeling met het scherm ===== */
let SYNCMSG='';function setSync(m){SYNCMSG=m;const e=document.getElementById('sync');if(e)e.textContent=m;const k=document.getElementById('syncs');if(k)k.textContent=m}
(function(){const d=document.createElement('div');d.id='sync';d.style.cssText='font-size:12px;color:#cdd8f3;margin:-4px 0 8px';d.textContent='Synchroniseren...';document.querySelector('header h1').after(d)})();
document.addEventListener('click',()=>Store.unboot(),true);
/* Eerste tik: de audiospeler "ontgrendelen" (iPhone staat afspelen alleen toe nadat jij de speler hebt gestart) */
let UNL=false;document.addEventListener('click',()=>{if(UNL)return;UNL=true;try{AUEL.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=';AUEL.play().catch(()=>{})}catch(e){}},true);
/* Meldingen bovenaan (nieuwe versie, koppelverzoek): banner(sleutel, html); lege html verwijdert */
const BN={};function banner(k,h){if(h)BN[k]=h;else delete BN[k];$('#banner').innerHTML=Object.values(BN).map(x=>`<div class=ban>${x}</div>`).join('')}
/* ===== v7: na het antwoord Luister, ½ tempo, uitspraak en klemtoon; keuzes altijd in willekeurige volgorde ===== */
function reshuf(x){if(x.t=='mc'){const c=x.o[x.a],o=rnd(x.o);return{...x,o,a:o.indexOf(c)}}if(x.t=='bank')return{...x,all:rnd(x.all)};return x}
/* Uitspraak per woord: hoofdletters = beklemtoonde lettergreep. Eerst uit de woordenschat, anders uit deze lijst */
const PHX={'как':'kak','дела':'dje-LA','иван':'i-WAN','за':'za','помощь':'PO-masj','понимаю':'pa-ni-MA-joe','мартин':'MAR-tin','анна':'AN-na','живу':'zjy-WOE','в':'w','нидерландах':'ni-dir-LAN-dach','работаешь':'ra-BO-ta-jesj','говорите':'ga-wa-RI-tje','по-русски':'pa-ROES-ski','моя':'ma-JA','интересная':'in-ti-RJES-na-ja','работаю':'ra-BO-ta-joe','инженером':'in-zje-NJE-rom','он':'on','говорит':'ga-wa-RIET','немного':'nje-MNO-ga','живёт':'zjy-WJOT','роттердаме':'rat-tir-DA-mje','мой':'moj','любит':'LJOE-bit','машины':'ma-SJY-ny','хочу':'cha-TSJOE','воду':'WO-doe','люблю':'ljoe-BLJOE','вокзал':'wak-ZAL','билет':'bi-LJET','работает':'ra-BO-ta-jet','хорошо':'cha-ra-SJO','нужно':'NOEZJ-na','поменять':'pa-mi-NJAT','низкое':'NIS-ka-je','не':'nje','проверить':'pra-WJE-rit','купить':'koe-PIET','займёт':'zaj-MJOT','дня':'dnja','у':'oe','есть':'jest','шумит':'sjoe-MIET','брата':'BRA-ta','мне':'mnje','минут':'mi-NOET','это':'E-ta','евро':'JE-wro','хорошего':'cha-RO-sje-wa','субботу':'soeb-BO-toe','дома':'DO-ma','году':'ga-DOE','двенадцать':'dwi-NAT-tsat','месяцев':'MJE-si-tsef','плачу':'pla-TSJOE','наличными':'na-LIETSJ-ny-mi','можно':'MOZJ-na','картой':'KAR-toj','будете':'BOE-dje-tje','а':'a','тебя':'ti-BJA','вас':'was','говоришь':'ga-wa-RIESJ','мы':'my','работаем':'ra-BO-ta-jem','вместе':'WMJES-tje','для':'dlja','нивы':'NI-wy','работают':'ra-BO-ta-joet','работаете':'ra-BO-ta-je-tje','вторник':'FTOR-nik','среда':'sri-DA','пятница':'PJAT-ni-tsa'};
function phTok(t){const m={};W.concat(S.custom).forEach(w=>{const a=tok(w.ru),p=(w.ph||'').split(' ');if(a.length==p.length)a.forEach((x,i)=>{if(p[i])m[x.toLowerCase()]=p[i]})});return m[t.toLowerCase()]||PHX[t.toLowerCase()]||''}
function phrase(t){return tok(t).map(phTok).filter(Boolean).join(' ')}
/* Klemtoonteken (́) op de beklemtoonde klinker, afgeleid van de hoofdletters in de uitspraak */
function stressed(t){return t.split(' ').map(w=>{const ph=phTok(w.replace(/[.,!?«»]/g,''));if(!ph)return w;const p=ph.split('-');if(p.length<2)return w;const i=p.findIndex(s=>/[A-Z]/.test(s)&&s===s.toUpperCase());if(i<0)return w;let n=-1,o='';for(const c of w){o+=c;if(/[аеёиоуыэюя]/i.test(c)){n++;if(n===i)o+='\u0301'}}return o}).join(' ')}
function ruOf(x){if(x.t=='bank')return x.w.join(' ');if(x.ru)return x.o[x.a];if(x.say)return x.say;const m=/«([^»]+)»/.exec(x.q||'');return m&&AudioKeys.cyr(m[1])?m[1]:''}
function sayBlock(x){const t=ruOf(x);if(!t)return '';const ph=phrase(t);return `<div style='margin-top:10px'><span class=ru>${esc(stressed(t))}</span><br>${ph?`<span class=mut>Uitspraak: ${esc(ph)}</span><br>`:''}<button class='b s sm' data-a='say' data-v='${esc(t)}'>Luister</button></div>`}
/* ===== v8: woordenportie van 3 + eindquiz, meerdere stemmen, snelle ronde, themasets per week ===== */
let SP=null,SPT=null,AVV=[];
/* Een les is een reeks stappen: kaartjes (3 woorden), tekst (uitleg) en oefeningen */
function startSteps(title,steps,onEnd){steps.forEach(s=>{if(s.k=='ex')s.list=rnd(s.list.map(prep))});
 R={title,steps,si:-1,n0:steps.filter(s=>s.k=='ex').reduce((a,s)=>a+s.list.length,0),sc:0,fb:null,pk:[],onEnd,end:false,list:[],i:0,cur:null,src:LASTACT};nextStep();render()}
function startRun(title,list,onEnd){startSteps(title,[{k:'ex',list}],onEnd)}
function nextStep(){R.si++;R.fb=null;R.pk=[];if(R.si>=R.steps.length){R.msg=R.onEnd(R.sc,R.n0);R.end=true;R.cur=null;return}R.cur=R.steps[R.si];if(R.cur.k=='ex'){R.list=R.cur.list;R.i=0}}
function cardsHTML(s){return `<h3>${esc(s.t)}</h3>`+s.w.map(i=>{const w=byId(i);return `<div class='card' style='margin:8px 0'><div class='ru' style='font-size:24px'>${esc(stressed(w.ru))}</div><div><b>${esc(w.nl)}</b></div><div class='mut'>Uitspraak: ${esc(w.ph)}</div><div class='ru'>${esc(w.ex)}</div><div class='mut'>${esc(w.exnl)}</div><button class='b s sm' data-a='say' data-v='${esc(w.ru)}'>Luister woord</button><button class='b s sm' data-a='say' data-v='${esc(w.ex)}'>Luister zin</button></div>`}).join('')+`<button class='b' data-a='step'>Oefen deze woorden</button>`}
function runHTML(){
 if(R.end){const p=Math.round(R.sc/R.n0*100);return `<div class='card'><h2>${esc(R.title)}: klaar</h2><div class='stat'><b>${p}%</b>${R.sc} van ${R.n0} meteen goed</div><p>${R.msg||''}</p><button class='b' data-a='stop'>Terug</button></div>`}
 const s=R.cur,top=`<h2>${esc(R.title)}</h2><div class='mut'>Stap ${R.si+1} van ${R.steps.length}</div>`;
 if(s.k=='text')return `<div class='card'>${top}${s.h}<button class='b' data-a='step'>Verder</button><button class='b s' data-a='stop'>Stoppen</button></div>`;
 if(s.k=='cards')return `<div class='card'>${top}${cardsHTML(s)}<button class='b s' data-a='stop'>Stoppen</button></div>`;
 return `<div class='card'>${top}<h3>${esc(s.t||'')}</h3>${exHTML()}<button class='b s sm' data-a='stop'>Stoppen</button></div>`}
ACT.step=()=>nextStep();
ACT.next=()=>{R.fb=null;R.pk=[];R.i++;if(R.i>=R.list.length)nextStep()};
function lessonSteps(l){
 const ids=l.v.filter(i=>byId(i)),B=[];for(let i=0;i<ids.length;i+=3)B.push(ids.slice(i,i+3));
 if(B.length>1&&B[B.length-1].length==1){const x=B.pop();B[B.length-1].push(...x)}
 const st=[{k:'text',h:`<p><b>Leerdoel:</b> ${l.goal}</p><p class='mut'>Je leert eerst de woorden, drie per keer, met na elke portie een korte oefening in beide richtingen. Daarna volgen de uitleg, oefeningen met zinnen en een eindquiz met alle woorden.</p>`}];
 B.forEach((b,j)=>{st.push({k:'cards',w:b,t:`Nieuwe woorden ${j+1} van ${B.length}`});st.push({k:'ex',t:`Oefenen: woorden ${j+1} van ${B.length}`,list:b.flatMap(i=>wexs(byId(i)))})});
 st.push({k:'text',h:`<h3>Grammatica</h3><p>${l.g}</p><h3>Voorbeelden</h3>`+l.ex.map(e=>`<p><span class='ru'>${e[0]}</span> <button class='b s sm' data-a='say' data-v='${esc(e[0])}'>Luister</button><br><span class='mut'>${esc(e[1])}</span></p>`).join('')});
 const rest=l.x.slice();rnd(ids).slice(0,2).forEach(i=>{const s=sex(byId(i));if(s)rest.push(s)});
 const old=LES.filter(o=>o.id!=l.id&&S.done[o.id]);
 if(old.length){const oo=[];old.forEach(o=>oo.push(...o.x));rest.push(...rnd(oo).slice(0,4));rnd(old.flatMap(o=>o.v)).slice(0,2).forEach(i=>{const w=byId(i);if(w)rest.push(wmix(w))})}
 st.push({k:'ex',t:'Oefenen met zinnen en herhaling',list:rest});
 const off=Math.floor(Math.random()*2);
 st.push({k:'ex',t:'Eindquiz: alle woorden',list:ids.map((i,n)=>wexs(byId(i))[(n+off)%2])});
 return st}
function openLesson(id){const l=LES.find(x=>x.id==id);
 startSteps('Les: '+l.t,lessonSteps(l),(sc,n)=>{const p=Math.round(sc/n*100);
 if(p>=70){S.done[l.id]=Math.max(S.done[l.id]||0,p);l.v.forEach(i=>{if(!S.cards[i])S.cards[i]={ef:2.5,n:0,iv:0,due:Date.now()}});save();return 'Les afgerond. De woorden staan nu in je herhaalset.'}
 return 'Minder dan 70%: bekijk de woorden en uitleg nog eens en probeer opnieuw.'})}
/* Meerdere stemmen: audio/<stem>/<hash>.mp3; de app gebruikt de stemmen die op de server staan */
['irina','denis','dmitri','ruslan'].forEach(v=>{try{fetch('audio/'+v+'/'+H('привет')+'.'+EXT,{method:'HEAD'}).then(r=>{if(r.ok&&/audio|mpeg|mp3|octet/.test(r.headers.get('content-type')||'')&&!AVV.includes(v))AVV.push(v)}).catch(()=>{})}catch(e){}});
AudioStore.init().then(()=>AudioStore.stems().forEach(v=>{if(v!=='nl'&&!AVV.includes(v))AVV.push(v)}));
/* Eerst de offline kopie (zie audio-store.js), anders het bestand van de server, anders de browserstem.
   Er is één gedeelde audiospeler (AUEL): op een iPhone mag een speler die je zelf startte daarna ook later zelf afspelen. */
function say(t,r){if(!AVV.length){tts(t,r);return}let f=0;const fb=()=>{if(!f){f=1;tts(t,r)}};
 const v=(S.voice&&AVV.includes(S.voice))?S.voice:AVV[Math.floor(Math.random()*AVV.length)],h=H(t),relN='audio/'+v+'/'+h+'.'+EXT,relS='audio/'+v+'/slow/'+h+'.'+EXT;
 /* go(bron, tempo, bijFout): speelt af; tempo 1 = bestand zoals het is. preservesPitch houdt de toonhoogte gelijk bij tempo-wijziging. */
 const go=(src,rate,err)=>{try{AUEL.pause();AUEL.dataset.car='';AUEL.onerror=err||fb;AUEL.src=src;AUEL.preservesPitch=true;AUEL.webkitPreservesPitch=true;AUEL.defaultPlaybackRate=rate;AUEL.playbackRate=rate;AUEL.play().catch(err||fb)}catch(e){(err||fb)()}};
 /* normaal bestand; uitgerekt tempo nooit onder 0.75, daaronder klinkt het vervormd */
 const normal=rate=>{rate=Math.max(.75,rate||S.rate);if(AudioStore.has(relN))AudioStore.url(relN).then(u=>go(u||relN,rate));else go(relN,rate)};
 if(!(r&&r<=.6)){normal(r);return}
 /* ½ tempo: het langzaam uitgesproken bestand (audio/<stem>/slow/); ontbreekt dat, dan het normale bestand op 0.8 */
 const back=()=>normal(.8);
 if(AudioStore.has(relS))AudioStore.url(relS).then(u=>go(u||relS,1,back));else go(relS,1,back)}
ACT.voice=(v,e)=>{S.voice=e.target.value;save();return 1};
/* Themaset: alle woorden van de les van een week, in beide richtingen, met zinnen en luisteren */
/* Weeknummer in het curriculum: weken lopen van zondag t/m zaterdag, net als de weekplanning (dus niet per 7 dagen vanaf je startdatum) */
function curWeek(){if(!S.start)S.start=day();const sun=x=>{const d=new Date(x+'T12:00');d.setDate(d.getDate()-d.getDay());return d};return Math.max(0,Math.round((sun(day())-sun(S.start))/6048e5))}
ACT.theme=v=>{const p=A1PLAN[+v],l=p&&LES.find(x=>x.id==p[2]);if(!l){alert_('Voor week '+(+v+1)+' is nog geen les uitgewerkt.');return}
 const L=[];l.v.forEach(i=>{const w=byId(i);if(w)L.push(...wexs(w))});rnd(l.v).slice(0,3).forEach(i=>{const w=byId(i),s=w&&sex(w);if(s)L.push(s)});rnd(l.v).slice(0,3).forEach(i=>{const w=byId(i);if(w)L.push(lis1(w))});
 startRun('Themaset week '+(+v+1)+': '+p[0],L,()=>'Goed gedaan. Woorden die fout gingen, komen eerder terug in je herhaalset.')};
/* Snelle ronde: 60 seconden meerkeuze, beide richtingen, zonder strafpunten */
function spQ(){const pl=words().filter(w=>S.cards[w.id]||LES.some(l=>S.done[l.id]&&l.v.includes(w.id))),src=pl.length>=4?pl:words(),w=src[Math.floor(Math.random()*src.length)],dir=Math.random()<.5,o=rnd(words().filter(v=>v.id!=w.id)).slice(0,3);
 return{w,dir,opts:rnd([dir?w.nl:w.ru,...o.map(v=>dir?v.nl:v.ru)]),c:dir?w.nl:w.ru,q:dir?w.ru:w.nl}}
function spStop(){clearInterval(SPT);SP=null}
function spHTML(){if(SP.end)return `<div class='card'><h2>Snelle ronde klaar</h2><div class='stat'><b>${SP.ok} goed</b>van ${SP.n} in 60 seconden</div>${SP.miss.length?`<h3>Nog even oefenen</h3>`+SP.miss.map(m=>`<div class='task'><span><span class='ru'>${esc(m.ru)}</span> = ${esc(m.nl)}</span><button class='b s sm' style='margin-left:auto' data-a='say' data-v='${esc(m.ru)}'>Luister</button></div>`).join(''):'<p>Geen fouten!</p>'}<button class='b' data-a='speed'>Nog een ronde</button><button class='b s' data-a='spstop'>Terug</button></div>`;
 const q=SP.cur;return `<div class='card'><div class='mut'>Tijd: <b id='spt'>${SP.left}</b> s, goed: ${SP.ok}</div><h2 class='${q.dir?'ru':''}' style='font-size:28px'>${esc(q.q)}</h2><div class='opts'>${q.opts.map((o,i)=>`<button class='b s ${q.dir?'':'ru'}' data-a='spa' data-v='${i}'>${esc(o)}</button>`).join('')}</div><button class='b s sm' data-a='spstop'>Stoppen</button></div>`}
ACT.speed=()=>{R=null;Q=null;clearInterval(SPT);SP={left:60,ok:0,n:0,miss:[],end:false,cur:spQ()};
 SPT=setInterval(()=>{if(!SP)return;SP.left--;const e=document.getElementById('spt');if(e)e.textContent=SP.left;if(SP.left<=0){clearInterval(SPT);SP.end=true;render()}},1000)};
ACT.spa=v=>{if(!SP||SP.end)return;const q=SP.cur,ok=q.opts[+v]==q.c;SP.n++;if(ok)SP.ok++;else if(!SP.miss.includes(q.w))SP.miss.push(q.w);grade(q.w.id,ok?4:1);if(!q.dir)say(q.opts[+v]);SP.cur=spQ()};
ACT.spstop=()=>{spStop();V='dash'};
/* Naar een ander tabblad gaan wist een lopende les niet meer: ze wordt weggeborgen en komt terug zodra je weer naar het tabblad van die les gaat */
ACT.nav=v=>{if(R&&!R.end&&R.src&&R.steps)STASH={R,vw:R.vw||V};V=v;R=null;Q=null;spStop();if(STASH&&STASH.vw===v){R=STASH.R;STASH=null}};
Object.assign(PHX,{'большой':'bal-SJOJ','моё':'ma-JO'});
/* ===== herstelcode, koppelen en voorbeeldmodus ===== */
let QRON=false;
const shareText=()=>'Mijn herstelcode voor Русский шаг за шагом: '+Store.code+'\n'+Store.link();
function codeBlock(){
 if(!Store.hasBackend)return `<h3>Herstelcode</h3><p class=mut>Synchronisatie staat nog uit. Je voortgang staat alleen op dit apparaat; maak een back-up met de knoppen hieronder.</p>`;
 const c=Store.code;
 return `<h3>Herstelcode</h3><p class=mut>Met deze code haal je je voortgang terug op een nieuw apparaat of na het wissen van je browser. Bewaar hem veilig: wie de code heeft, kan je voortgang lezen en wijzigen.</p>`+
 (c?`<div class=card style="font:700 19px monospace;text-align:center">${c}</div><p><b>${/^Gesynchroniseerd/.test(SYNCMSG)?'✓ Gekoppeld.':'Gekoppeld aan deze code.'}</b> <span id=syncs class=mut>${esc(SYNCMSG)}</span></p><button class=b data-a=ccode>Kopieer code</button>${navigator.share?'<button class="b s" data-a=cshare>Deel...</button>':''}<a class=b href="https://wa.me/?text=${encodeURIComponent(shareText())}" target=_blank rel=noopener>Deel via WhatsApp</a><button class="b s" data-a=cqr>${QRON?'Verberg QR-code':'Toon QR-code'}</button>${QRON?`<div style="text-align:center"><div id=qr style="display:inline-block;width:240px;max-width:100%;background:#fff;padding:8px;border-radius:8px">QR-code laden...</div></div><p class=mut>Scan met de camera van je andere telefoon: de link opent in Safari en vraagt of je wilt koppelen. Wie deze QR-code ziet, kan je voortgang lezen en wijzigen.</p>`:''}<button class="b r" data-a=rot>Nieuwe herstelcode maken</button><p class=mut>Code uitgelekt of per ongeluk gedeeld? Maak dan een nieuwe. De oude code werkt daarna niet meer; koppel je andere apparaten opnieuw met de nieuwe code.</p><p class=mut>Staat de app op het beginscherm van die andere telefoon? Dat is een aparte opslag dan Safari. Open dan de app zelf, ga naar Instellingen, plak daar de herstelcode bij "Koppel" en tik op Koppel.</p>`:`<button class=b data-a=mkcode>Maak herstelcode aan</button>`)+
 `<h3>Dit apparaat koppelen aan een bestaande code</h3><input id=jc placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autocapitalize=characters autocomplete=off><button class=b data-a=jgo>Koppel</button><p class=mut>Je huidige voortgang op dit apparaat wordt eerst apart bewaard.</p>`+(Store.isFake?demoBlock():'')}
/* Scripts die pas nodig zijn als je erom vraagt (zoals de QR-bibliotheek) laden we dan pas */
const LZ={};function lazy(src,test){if(test&&test())return Promise.resolve();return LZ[src]||(LZ[src]=new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>{delete LZ[src];no()};document.head.appendChild(e)}))}
function drawQr(){const el=document.getElementById('qr');if(!el||!QRON)return;const l=Store.link();if(!l){el.textContent='Nog geen herstelcode.';return}
 lazy('vendor/qrcode.js',()=>self.qrcode).then(()=>{const q=self.qrcode(0,'M');q.addData(l);q.make();el.innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true})}).catch(()=>{el.textContent='De QR-code kon niet geladen worden. Gebruik de herstelcode of de link.'})}
AFTER.push(drawQr);
ACT.cqr=()=>{QRON=!QRON};
function demoBlock(){return `<h3>Voorbeeldmodus (nep-Firebase)</h3><p class=mut>Je ziet demodata in het geheugen van je browser; er gaat niets naar internet.</p><button class="b s" data-a=sim1>Ander apparaat: +25 min</button><button class="b s" data-a=sim2>Simuleer conflict</button><button class="b s" data-a=sim3>Simuleer nieuwe versie</button>`}
ACT.ccode=()=>{try{navigator.clipboard.writeText(Store.code)}catch(e){}$('#msg').textContent='Code gekopieerd.';return 1};
ACT.cshare=()=>{try{navigator.share({title:'Русский шаг за шагом',text:shareText()}).catch(()=>{})}catch(e){}return 1};
ACT.diag=()=>{const e=$('#diag');e.textContent='Bezig met testen...';Store.diagnose().then(L=>{e.textContent=L.join('\n')});return 1};
ACT.mkcode=()=>{Store.push().then(()=>render());return 1};
ACT.rot=async()=>{if(!confirm('Een nieuwe herstelcode maken?\n\nDe oude code werkt daarna niet meer. Je andere apparaten moet je opnieuw koppelen met de nieuwe code.'))return 1;
 const m=await Store.rotate();if(m){$('#msg').textContent=m;return 1}
 render();$('#msg').innerHTML=`<b>Nieuwe herstelcode actief ✓</b> Je voortgang staat nu onder ${Store.code}. Koppel andere apparaten opnieuw met deze code; op een apparaat met de oude code verschijnt een melding.`;return 1};
ACT.jgo=async()=>{const m=await Store.join($('#jc').value);if(m){$('#msg').textContent=m;return 1}
 render();const n=Object.keys(S.done).length;$('#msg').innerHTML=`<b>Gekoppeld ✓</b> Dit apparaat gebruikt nu herstelcode ${Store.code}. Je voortgang is geladen: ${n} ${n==1?'les':'lessen'} afgerond.`;return 1};
ACT.jyes=async()=>{const m=await Store.join(Store.pendingJoin());Store.clearJoin();banner('join',m?`<b>${m}</b>`:'');if(!m)render();return 1};
ACT.jno=()=>{Store.clearJoin();banner('join','')};
ACT.sim1=()=>{Store.be().simulate();return 1};
ACT.sim2=()=>{Store.be().simulate({silent:true,ago:5000});setTimeout(()=>{S.log[day()]=(S.log[day()]||0)+5;save()},300);return 1};
ACT.sim3=()=>{showUpdate({postMessage(){banner('upd','<b>Voorbeeld:</b> in de echte app herlaadt de pagina nu met de nieuwe versie.')}});return 1};
