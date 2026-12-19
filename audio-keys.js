/* Gedeeld door de app en door tools/make-texts.mjs.
   1. H(tekst): hoe een tekst een bestandsnaam wordt (audio/<stem>/<H>.mp3). Een hash is een korte code die uit de tekst
      wordt berekend; dezelfde tekst geeft altijd dezelfde code, zodat app en script het bestand op dezelfde plek zoeken.
   2. collect(): alle Russische teksten die ooit uitgesproken kunnen worden (woorden, zinnen, afleiders, losse woorden).
   3. nlText(): de Nederlandse vertaling, opgeschoond voor de Nederlandse stem (zonder haakjes en schuine strepen). */
self.AudioKeys=(()=>{
 const H=t=>{let h=5381;for(const c of t)h=((h*33)^c.charCodeAt(0))>>>0;return h.toString(16)};
 const tok=s=>s.replace(/[.,!?«»]/g,'').split(' ').filter(Boolean);
 const cyr=s=>/[а-яё]/i.test(s);
 const nlText=t=>String(t).replace(/\s*\([^)]*\)/g,'').replace(/\s*\/\s*/g,' of ').replace(/\s+/g,' ').trim();
 function collect(words,lessons,fd){
  const s=new Set(),add=t=>{t=String(t).trim();if(t){s.add(t);s.add(t.toLowerCase())}};
  words.forEach(w=>{add(w.ru);add(w.ex);tok(w.ex).forEach(add)});
  lessons.forEach(l=>{
   l.ex.forEach(e=>add(e[0]));
   l.x.forEach(x=>{
    (Array.isArray(x.a)?x.a:[]).forEach(a=>{add(a);tok(a).forEach(add)});
    (x.w||[]).forEach(add);(x.d||[]).forEach(add);
    if(x.say)add(x.say);
    if(x.ru&&Array.isArray(x.o))x.o.forEach(add);
    for(const m of String(x.q||'').matchAll(/«([^»]+)»/g))if(cyr(m[1]))add(m[1])})});
  Object.entries(fd||{}).forEach(([k,v])=>{add(k);v.forEach(add)});
  return [...s].filter(cyr)}
 function collectNl(words){const s=new Set();words.forEach(w=>{s.add(nlText(w.nl));s.add(nlText(w.exnl))});return [...s].filter(Boolean)}
 return{H,tok,cyr,nlText,collect,collectNl}})();
