// Opens the app without internet. Slides and accounts are never handled here.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== 'GET' ||
    url.origin !== location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/media/')
  )
    return;
  const kept = (key) => caches.open('masar-app').then((c) => c.match(key));
  if (e.request.mode === 'navigate')
    e.respondWith(fetch(e.request).catch(async () => (await kept('/')) ?? Response.error()));
  else if (url.pathname.startsWith('/assets/') || url.pathname === '/logo.png')
    e.respondWith(kept(url.pathname).then((hit) => hit ?? fetch(e.request)));
});
