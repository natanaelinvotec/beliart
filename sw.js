// Service worker Beli Art: funciona offline (páginas já vistas) e abre o painel ao tocar numa notificação.
const CACHE = 'beli-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
// Push do Firebase Cloud Messaging (enviado pela função novoPedidoSite), chega mesmo com o app fechado.
self.addEventListener('push', (e) => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || j; } catch { d = { corpo: e.data && e.data.text() }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo || 'Beli Art', {
      body: d.corpo || 'Novidade no painel', icon: '/assets/img/icon-192.png', badge: '/assets/img/icon-192.png',
      tag: d.tag || 'beli', renotify: true, vibrate: [200, 100, 200, 100, 300], requireInteraction: true,
      data: { url: d.url || '/admin/#loja' }
    }),
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => {}) : null
  ]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/admin/#loja';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
    const aberto = lista.find((c) => c.url.includes('/admin/'));
    if (aberto) { aberto.focus(); return aberto.navigate(url); }
    return self.clients.openWindow(url);
  }));
});
