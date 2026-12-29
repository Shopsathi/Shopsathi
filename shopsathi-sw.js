const SHELL_CACHE = 'shopsathi-shell-v6';
const IMAGE_CACHE = 'shopsathi-product-images-v2';
const API_CACHE = 'shopsathi-public-api-v2';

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

const PRODUCT_IMAGE_HOST = 'gooscpeznchqkowvimdo.supabase.co';
const PRODUCT_IMAGE_PATH = '/storage/v1/object/public/product-images/';
const MAX_CACHED_IMAGES = 250;

async function trimImageCache(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_CACHED_IMAGES;
  if (excess > 0) {
    await Promise.all(keys.slice(0, excess).map(key => cache.delete(key)));
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.allSettled(SHELL.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, IMAGE_CACHE, API_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith('shopsathi-') && !keep.has(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Public product images: cache-first to avoid repeat Storage downloads.
  // Only cache successful CORS-readable responses from the product-images bucket.
  if (
    url.hostname === PRODUCT_IMAGE_HOST &&
    url.pathname.startsWith(PRODUCT_IMAGE_PATH) &&
    request.destination === 'image'
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(IMAGE_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        // Cross-origin <img> requests are often opaque (no-cors).
        // Cache API can store opaque responses, so allow them too.
        if (response && (response.ok || response.type === 'opaque')) {
          await cache.put(request, response.clone());
          await trimImageCache(cache);
        }
        return response;
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
    return;
  }

  // Public catalogue endpoints: network-first, with cached fallback when offline.
  if (
    url.origin === self.location.origin &&
    (url.pathname === '/api/products' || url.pathname === '/api/products/categories')
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin || request.mode !== 'navigate') return;

  // Keep app pages usable offline; leave auth and private data requests online.
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(SHELL_CACHE);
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
