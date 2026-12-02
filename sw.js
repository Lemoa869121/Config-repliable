/* Service worker de Config Repliable : rend l'application installable et l'ouvre même hors connexion.
   Stratégie « réseau d'abord » : en ligne, toujours la dernière version publiée (données comprises) ;
   hors ligne, la dernière copie gardée. Incrémenter CACHE si la liste des fichiers change. */
const CACHE = 'config-repliable-v4';
const FICHIERS = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/calcul.js', 'js/modele-import-excel.js', 'js/export-excel.js', 'js/app.js', 'js/pwa.js',
  'data/presto.json', 'data/fmf150.json', 'data/fmf100.json', 'data/fermeture-presto.json',
  'data/unico.json', 'data/fmf-unico.json', 'data/fermeture-unico.json', 'data/coupes.json', 'data/wss.json',
  'assets/logo-forster.svg', 'assets/logo-forster-blanc.svg',
  'assets/fonts/Faktum-Regular.woff', 'assets/fonts/Faktum-Medium.woff', 'assets/fonts/Faktum-SemiBold.woff',
  'icones/icone.svg', 'icones/icone-192.png', 'icones/icone-512.png', 'icones/icone-masquable-512.png', 'icones/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // Uniquement les fichiers de l'application
  if (req.method !== 'GET' || url.origin !== self.location.origin ||
      !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const cle = url.origin + url.pathname;
  e.respondWith(
    fetch(req)
      .then(rep => {
        if (rep.ok) {
          const copie = rep.clone();
          caches.open(CACHE).then(c => c.put(cle, copie));
        }
        return rep;
      })
      .catch(() => caches.match(cle).then(r => r ||
        (req.mode === 'navigate' ? caches.match(new URL('index.html', self.registration.scope).href) : undefined) ||
        new Response('Hors connexion', { status: 503 })))
  );
});
