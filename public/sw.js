// A minimal service worker to enable PWA installability.
// It doesn't do any caching yet.

self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
});

self.addEventListener('fetch', (event) => {
  // Pass-through fetch handler.
  event.respondWith(fetch(event.request));
});
