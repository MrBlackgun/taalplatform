/* Controle voor je uploadt: bestaan alle bestanden, staan ze in de service worker, kloppen de scripts? */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
const html = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
const files = [...sw.matchAll(/'([^']+\.(?:js|webmanifest|png|html))'/g)].map(m => m[1]);
let bad = 0;
const fail = m => { console.log('FOUT: ' + m); bad++; };
for (const f of files) if (!existsSync(f)) fail(`${f} staat in sw.js maar bestaat niet`);
const tags = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const t of tags) {
  if (!existsSync(t)) fail(`${t} staat in index.html maar bestaat niet`);
  if (!files.includes(t)) fail(`${t} staat in index.html maar niet in de lijst van sw.js`);
  else execFileSync('node', ['--check', t]);
}
for (const f of ['backend-firebase.js', 'vendor/firebase.js', 'sw.js']) { if (!files.includes(f) && f !== 'sw.js') fail(`${f} ontbreekt in sw.js`); execFileSync('node', ['--check', f]); }

/* ---- lesinhoud controleren: ids, verwijzingen, vorm van de oefeningen, uitspraak-regel ---- */
{
  const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  const run = f => vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });
  run('registry.js'); run('audio-keys.js');
  const weeks = tags.filter(t => t.startsWith('lessons/'));
  for (const w of weeks) run(w);
  const R = ctx.REG, ids = new Set();
  for (const w of R.words) {
    if (ids.has(w.id)) fail(`woord-id ${w.id} komt twee keer voor`);
    ids.add(w.id);
    if (w.id[0] === 'c') fail(`woord-id ${w.id} begint met c (die letter is voor eigen woorden; de app toont dan een Wis-knop)`);
    for (const k of ['ru', 'nl', 'ph', 'ex', 'exnl', 'cat']) if (!w[k]) fail(`woord ${w.id} mist ${k}`);
    const a = w.ru.split(' '), p = w.ph.split(' ');
    if (a.length !== p.length) fail(`woord ${w.id}: ${a.length} woord(en) maar ${p.length} stuk(ken) uitspraak`);
    if (!/[A-Z]/.test(w.ph) && (w.ru.match(/[аеёиоуыэюя]/g) || []).length > 1) console.log(`LET OP: woord ${w.id} heeft geen hoofdletter (klemtoon) in de uitspraak`);
  }
  const lids = new Set();
  for (const l of R.lessons) {
    if (lids.has(l.id)) fail(`les-id ${l.id} komt twee keer voor`); lids.add(l.id);
    for (const v of l.v) if (!ids.has(v)) fail(`les ${l.id} verwijst naar onbekend woord ${v}`);
    l.x.forEach((x, i) => {
      const at = `les ${l.id}, oefening ${i + 1}`;
      if (!['mc', 'fill', 'type', 'order', 'bank'].includes(x.t)) fail(`${at}: onbekend type ${x.t}`);
      if (x.t === 'mc' && !(Number.isInteger(x.a) && x.a >= 0 && x.a < x.o.length)) fail(`${at}: antwoord-nummer klopt niet`);
      if (x.t === 'mc' && new Set(x.o).size !== x.o.length) fail(`${at}: dubbele keuzes`);
      if ((x.t === 'fill' || x.t === 'type') && !(Array.isArray(x.a) && x.a.length)) fail(`${at}: antwoord ontbreekt`);
      if (x.t === 'fill' && x.d && x.d.includes(x.a[0])) fail(`${at}: het juiste antwoord staat ook bij de afleiders`);
      if (x.t === 'order' && !(Array.isArray(x.w) && x.w.length > 1)) fail(`${at}: woorden ontbreken`);
      if (!x.q || !x.e) fail(`${at}: vraag of uitleg ontbreekt`);
    });
  }
  const gweek = {};
  for (const [g, l] of Object.entries(R.gdone)) (gweek[l] = gweek[l] || []).push(g);
  /* texts.json moet bij de lessen passen, anders ontbreekt er audio voor nieuwe woorden */
  R.finish();
  const K = ctx.AudioKeys, now = [K.collect(R.words, R.lessons, R.fd).length, K.collectNl(R.words).length];
  if (existsSync('tools/texts.json')) {
    const t = JSON.parse(readFileSync('tools/texts.json', 'utf8'));
    if (t.ru.length !== now[0] || t.nl.length !== now[1]) fail(`tools/texts.json is verouderd (${t.ru.length}/${t.nl.length} teksten, lessen hebben er ${now[0]}/${now[1]}). Draai: npm run texts`);
  } else fail('tools/texts.json ontbreekt. Draai: npm run texts');
  console.log(`${R.lessons.length} lessen, ${R.words.length} woorden, ${now[0]} Russische en ${now[1]} Nederlandse audio-teksten.`);
}
/* bitrate in config.js en in het audio-script moet gelijk zijn */
{
  const k1 = /audioKbps:(\d+)/.exec(readFileSync('config.js', 'utf8')), k2 = /^KBPS = (\d+)/m.exec(readFileSync('tools/generate_audio.py', 'utf8'));
  if (!k1 || !k2 || k1[1] !== k2[1]) fail('audioKbps in config.js en KBPS in tools/generate_audio.py zijn niet gelijk');
}
const cfg = readFileSync('config.js', 'utf8');
console.log(/apiKey:""/.test(cfg) ? 'LET OP: config.js heeft nog geen Firebase-gegevens (de app werkt dan alleen lokaal).' : 'Firebase-gegevens ingevuld.');
console.log(bad ? `${bad} probleem(en) gevonden` : `Alles in orde (${tags.length} scripts, ${files.length} offline-bestanden)`);
process.exit(bad ? 1 : 0);
