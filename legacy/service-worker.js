import { handleLegacyService } from './src/services/legacy-services.js';
import { renderLaunchPage } from './src/services/launch-page.js';

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.endsWith('.php')) return;
  event.respondWith((async () => {
    const response = await handleLegacyService(event.request);
    if (response) return response;
    if (url.pathname === '/base.php' || url.pathname === '/index.php') {
      const shell = await fetch(new Request(new URL('/', self.location.origin), { cache: 'no-store' }));
      if (!shell.ok) return shell;
      return renderLaunchPage(event.request, await shell.text());
    }
    return new Response('Unavailable legacy endpoint', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  })());
});
