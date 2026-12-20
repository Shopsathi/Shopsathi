const CACHE = 'shopsathi-shell-v4';
const SHELL = [
  '/',
  '/index.html',
  '/seller.html',
  '/common.js',
  '/manifest.webmanifest',
  '/seller-manifest.webmanifest',
  '/shopsathi-icon-192.png',
  '/shopsathi-icon-512.png',
  '/shopsathi-icon-64.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Cache each available file independently so one missing URL cannot
    // prevent the entire service worker from installing.
    await Promise.allSettled(SHELL.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('shopsathi-') && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Keep app pages usable offline; leave API, auth and other data requests online.
  if (request.mode !== 'navigate') return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    } catch (_) {
      const cached = await caches.match(request);
      if (cached) return cached;
      const fallback = url.pathname.startsWith('/seller') ? '/seller.html' : '/index.html';
      return (await caches.match(fallback)) || Response.error();
    }
  })());
});

// Seller order alerts use this shared root-scope worker.
self.addEventListener('push', event => {
  let data = {
    title: 'ShopSathi Notification',
    body: 'Tap to view',
    url: '/index.html',
    tag: 'shopsathi-order'
  };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (_) {}

  event.waitUntil(self.registration.showNotification(data.title || 'ShopSathi Notification', {
    body: data.body || 'New update available on ShopSathi.',
    tag: data.tag || 'shopsathi-notification',
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 100, 300],
    icon: '/shopsathi-icon-512.png',
    badge: '/shopsathi-icon-192.png',
    data: { url: data.url || '/index.html' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.url || '/seller.html';
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client) {
        await client.navigate(target);
        return client.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
