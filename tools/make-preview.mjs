/* Maakt preview.html: de hele app in één bestand, altijd in voorbeeldmodus (demodata, nep-Firebase, niets gaat naar internet).
   Zo kun je een wijziging bekijken voordat je hem op GitHub zet. Draai: npm run preview, en open preview.html in je browser. */
import { readFileSync, writeFileSync } from 'node:fs';
const out = process.argv[2] || 'preview.html';
let html = readFileSync('index.html', 'utf8');
const inline = f => '<script>' + readFileSync(f, 'utf8').replace(/<\/script/g, '<\\/script') + '</script>';
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => inline(f) + (f === 'config.js' ? "<script>self.APP_CONFIG.backend='fake';self.APP_CONFIG.storageKey='taalplatform-demo'</script>" : ''));
html = html.replace('</head>', '<style>#pv{background:#fff3cd;color:#5c4400;font:13px system-ui;padding:6px 12px;text-align:center}</style></head>')
  .replace(/<link rel="(manifest|apple-touch-icon|icon)"[^>]*>\n?/g, '')
  .replace('<body>', '<body><div id="pv">VOORBEELD met demodata (versie ' + /version:"([^"]+)"/.exec(readFileSync('config.js', 'utf8'))[1] + '). Er wordt niets opgeslagen op internet.</div>')
  .replace('</body>', inline('vendor/qrcode.js') + '</body>');
writeFileSync(out, html);
console.log(`${out} geschreven (${(html.length / 1024).toFixed(0)} kB)`);
