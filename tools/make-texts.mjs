/* Maakt tools/texts.json: de lijst met alle teksten waarvoor audio gegenereerd moet worden.
   Draai: node tools/make-texts.mjs   (of: npm run texts)
   Het leest dezelfde lesbestanden als de app en gebruikt dezelfde hash (audio-keys.js), dus app en audio kloppen altijd. */
import vm from 'node:vm';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
const run = f => vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });
const html = readFileSync('index.html', 'utf8');
run('registry.js'); run('audio-keys.js');
for (const s of [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => s.startsWith('lessons/'))) run(s);
const K = ctx.AudioKeys, R = ctx.REG;
R.finish();
const mk = (list, label) => {
  const seen = new Map(), out = [];
  for (const t of list) {
    const h = K.H(t);
    if (seen.has(h) && seen.get(h) !== t) { console.log(`FOUT: botsing in ${label}: «${t}» en «${seen.get(h)}» hebben dezelfde code ${h}`); process.exitCode = 1; continue; }
    seen.set(h, t); out.push({ h, t });
  }
  return out.sort((a, b) => a.t.localeCompare(b.t, 'ru'));
};
const ru = mk(K.collect(R.words, R.lessons, R.fd), 'ru'), nl = mk(K.collectNl(R.words), 'nl');
writeFileSync('tools/texts.json', JSON.stringify({ ru, nl }, null, 0));
const chars = a => a.reduce((n, x) => n + x.t.length, 0);
console.log(`Russisch: ${ru.length} teksten (${chars(ru)} tekens) | Nederlands: ${nl.length} teksten (${chars(nl)} tekens)`);
console.log('Geschreven: tools/texts.json');
