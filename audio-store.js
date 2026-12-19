/* ===== Offline audio-opslag =====
   Waarom niet in de service worker? iPhones vragen audio in stukjes op ("Range-verzoeken"). Een service worker die een
   heel bestand teruggeeft, laat het afspelen op iPhones soms mislukken. Daarom blijft sw.js audio doorsturen naar het
   netwerk, en bewaart de app zelf de bestanden in een aparte opslag (Cache Storage, naam "tp-audio-v1").
   Afspelen gaat dan via een "blob-adres": de app leest het bestand uit die opslag en geeft het aan de audiospeler.
   Er is dan nooit een Range-verzoek naar het netwerk, dus ook geen probleem op iPhone.
   (De naam begint niet met "taalplatform-", dus ruimt sw.js deze opslag niet op bij een nieuwe versie.) */
self.AUEL=new Audio();   // één audiospeler voor de hele app: iPhones laten een speler die je eenmaal zelf startte later weer zelf afspelen
const AudioStore=(()=>{
 const NAME='tp-audio-v1',CFG=self.APP_CONFIG,EXT=CFG.audioExt||'mp3';
 let cache=null,keys=new Set(),ready=null;const urls=new Map();
 const ok=()=>typeof caches!=='undefined';
 const open=async()=>cache||(cache=await caches.open(NAME));
 const rel=(stem,h)=>'audio/'+stem+'/'+h+'.'+EXT;
 const keyOf=u=>{const p=new URL(u,location.href).pathname,i=p.lastIndexOf('/audio/');return i<0?null:p.slice(i+1)};
 function init(){return ready||(ready=(async()=>{if(!ok())return;try{const c=await open();(await c.keys()).forEach(r=>{const k=keyOf(r.url);if(k)keys.add(k)})}catch(e){}})())}
 const has=r=>keys.has(r);
 const stems=()=>[...new Set([...keys].map(k=>k.split('/')[1]).filter(s=>s&&!/\.mp3$/.test(s)))];
 async function blob(r){try{const c=await open(),h=await c.match(r);return h?await h.blob():null}catch(e){return null}}
 /* blob-adres voor een bestand uit de opslag (of null) */
 async function url(r){if(urls.has(r))return urls.get(r);const b=await blob(r);if(!b)return null;
  const u=URL.createObjectURL(b);urls.set(r,u);
  if(urls.size>60){const k=urls.keys().next().value;URL.revokeObjectURL(urls.get(k));urls.delete(k)}return u}
 /* bytes van een bestand: eerst uit de opslag, anders van het netwerk (zonder het te bewaren) */
 async function bytes(r){const b=await blob(r);if(b)return new Uint8Array(await b.arrayBuffer());
  try{const h=await fetch(r);if(!h.ok||!/audio|mpeg|octet/.test(h.headers.get('content-type')||''))return null;return new Uint8Array(await h.arrayBuffer())}catch(e){return null}}
 async function put(r){if(!ok())return 0;
  try{const h=await fetch(r);if(!h.ok||!/audio|mpeg|octet/.test(h.headers.get('content-type')||''))return h.status===404?-1:0;
   const c=await open();await c.put(r,h.clone());keys.add(r);return +h.headers.get('content-length')||1}catch(e){return 0}}
 /* list = [{rel,t}]; 4 tegelijk; onProg(klaar,totaal,bytes); stop() = afbreken */
 function download(list,onProg){
  let stop=false,done=0,miss=0,fail=0,bytesN=0;const todo=list.filter(x=>!has(x.rel));const total=list.length;done=total-todo.length;
  const run=async()=>{while(!stop&&todo.length){const x=todo.shift(),n=await put(x.rel);if(n>0){done++;bytesN+=n}else if(n<0)miss++;else fail++;onProg&&onProg(done,total,bytesN,miss,fail)}};
  const p=Promise.all([run(),run(),run(),run()]).then(()=>({done,total,miss,fail,bytes:bytesN,stopped:stop}));
  return{promise:p,stop:()=>{stop=true}}}
 const persist=()=>{try{return navigator.storage&&navigator.storage.persist?navigator.storage.persist():Promise.resolve(false)}catch(e){return Promise.resolve(false)}};
 const estimate=()=>{try{return navigator.storage&&navigator.storage.estimate?navigator.storage.estimate():Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
 async function clear(){keys.clear();urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();cache=null;if(ok())try{await caches.delete(NAME)}catch(e){}}
 return{init,has,stems,url,bytes,download,persist,estimate,clear,rel,count:()=>keys.size,supported:ok}})();
