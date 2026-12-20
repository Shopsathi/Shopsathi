// Admin panel ka service worker: sirf push notification ke liye (scope /admin)
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let data = { title: 'New order on shopsathi', body: 'Tap here', url: '/admin.html', tag: 'shopsathi-order' };
  try { data = { ...data, ...(e.data ? e.data.json() : {}) }; } catch (_) {}
  e.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    tag: data.tag,
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 100, 300],
    icon: '/shopsathi-icon-192.png',
    badge: '/shopsathi-icon-192.png',
    data: { url: data.url || '/admin.html' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = e.notification.data?.url || '/admin.html';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate(target); return c.focus(); } }
    return clients.openWindow(target);
  }));
});
