/* Service worker SYGNOSC : mode hors ligne.
   - Le fichier index.html est d'abord demandé au réseau (toujours la version la plus récente),
     puis mis en cache pour un usage hors ligne.
   - Les autres fichiers du même site sont servis depuis le cache si le réseau est indisponible.
   - Les ressources d'autres sites (CDN, Firebase, etc.) ne sont pas mises en cache ici. */
const CACHE = 'sygnosc-cache-v1';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copie = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copie));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((r) => r || caches.match('./index.html'))
      )
  );
});
