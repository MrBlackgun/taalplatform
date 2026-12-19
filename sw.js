/* Service worker: een script dat de browser op de achtergrond bewaart. Het zet de app-bestanden in een
   cache (opslag in de browser), zodat de app ook zonder internet opent. */
importScripts('config.js');                       // geeft self.APP_CONFIG, dus ook het versienummer
const CACHE = 'taalplatform-' + self.APP_CONFIG.version;

/* Alle bestanden die offline beschikbaar moeten zijn. Nieuw bestand erbij? Zet het hier ook in (npm run check controleert dit). */
const FILES = [
  './', 'index.html', 'config.js', 'registry.js', 'plan.js', 'audio-keys.js',
  'lessons/week-01.js', 'lessons/week-02.js', 'lessons/week-03.js', 'lessons/week-04.js', 'lessons/week-05.js',
  'lessons/week-06.js', 'lessons/week-07.js', 'lessons/week-08.js', 'lessons/week-09.js', 'lessons/week-20.js',
  'storage.js', 'backend-fake.js', 'backend-firebase.js', 'demo-data.js', 'audio-store.js', 'app.js', 'car.js', 'badge.js', 'update.js', 'start.js',
  'vendor/firebase.js', 'vendor/qrcode.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

/* Installeren: bestanden binnenhalen. We wachten bewust NIET zelf op activering ("skipWaiting"):
   de app toont eerst "Nieuwe versie beschikbaar", en pas als je op Vernieuwen tikt, neemt deze versie het over. */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* Activeren: caches van oudere versies opruimen. */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('taalplatform-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Ophalen: eigen bestanden eerst uit de cache. Alles van andere sites (Firebase) en de audio gaat rechtstreeks
   naar het netwerk; audio hoort niet in deze cache omdat iPhones daar delen van opvragen (Range-verzoeken).
   Offline audio bewaart de app zelf, in een andere opslag (zie audio-store.js); die ruimt deze service worker niet op. */
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/audio/') || r.headers.has('range')) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r))
  );
});
