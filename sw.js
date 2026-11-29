/* TeslaTV — service worker (PWA) */
const VERSION = 'teslatv-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

/* À l'installation : on garde une copie des fichiers de l'app */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

/* Au démarrage : on nettoie les anciennes versions */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const STREAM = /\.(m3u8|mpd|ts|m4s|mp4|webm|mp3|aac)(\?|$)/i;
const CDN = ['cdn.jsdelivr.net', 'cdn.dashjs.org', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith('http')) return;

  if (url.origin === location.origin) {
    /* JAMAIS de cache sur la vidéo, le proxy, le scanner ou les listes : tout reste en direct */
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/live/') ||
        STREAM.test(url.pathname) || req.headers.has('range') ||
        req.destination === 'video' || req.destination === 'audio') return;

    /* Les pages : internet d'abord, copie de secours si pas de réseau */
    if (req.mode === 'navigate') {
      e.respondWith(
        fetch(req).then(rep => {
          if (rep.ok) { const copy = rep.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
          return rep;
        }).catch(() => caches.match(req).then(r => r || caches.match('/index.html')))
      );
      return;
    }
  } else {
    /* Sites externes : on ne garde que les librairies et les polices, rien d'autre */
    if (!CDN.includes(url.hostname)) return;
  }

  /* Le reste : copie locale d'abord (rapide), mise à jour en arrière-plan */
  e.respondWith(
    caches.match(req).then(cached => {
      const refresh = fetch(req).then(rep => {
        if (rep && (rep.ok || rep.type === 'opaque')) {
          const copy = rep.clone();
          caches.open(VERSION).then(c => c.put(req, copy));
        }
        return rep;
      }).catch(() => cached);
      return cached || refresh;
    })
  );
});
