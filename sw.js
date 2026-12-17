const CACHE = 'cumples-v1';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './css/estilos.css', './js/app.js', './js/db.js', './js/fechas.js',
  './js/exportar.js', './js/notif.js', './icons/icon.svg',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    const copia = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
    return res;
  }).catch(() => caches.match('./index.html'))));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.tipo === 'notificar') {
    self.registration.showNotification(d.title || '🎂 Cumples', {
      body: d.body || '', tag: d.tag || 'cumples', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
      data: { url: './' }
    });
  }
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(lista => {
    if (lista.length) return lista[0].focus();
    return clients.openWindow('./');
  }));
});
