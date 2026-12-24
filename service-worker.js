/* JA Travel Inc. offline support. Change VERSION when releasing updated offline files. */
const VERSION = 'v10-umrah-navigation';
const ROOT = new URL('./', self.location.href);
const PREFIX = 'ja-travel-pwa-' + encodeURIComponent(ROOT.pathname) + '-';
const CACHE = PREFIX + VERSION;
const PAGES = [
  'index.html', 'about.html', 'contact.html', 'destinations.html', 'services.html',
  'quote.html', 'feedback.html', 'privacy.html', 'terms.html', 'image-credits.html', 'umrah.html',
  'offline.html', 'install.html', 'thanks.html'
];
const SHELL = [
  ...PAGES, 'site.css', 'site.js', 'hero-slideshow.css', 'hero-slideshow.js',
  'travel-gallery.css', 'travel-gallery.js',
  'location-config.js', 'ja-install-page.css', 'assets/ja-travel-install-qr.svg', 'ja-pwa.css', 'ja-pwa.js', 'site-chat-loader.js',
  'manifest.webmanifest', 'assets/logo.png', 'assets/homepage-hero.webp', 'assets/umrah-package-flyer.webp',
  'assets/app-icons/ja-icon-192.png', 'assets/app-icons/ja-icon-512.png',
  'assets/app-icons/ja-icon-maskable-512.png', 'assets/app-icons/apple-touch-icon.png'
];
const shellURLs = SHELL.map(file => new URL(file, ROOT).href);
const pagePaths = new Set(PAGES.map(file => new URL(file, ROOT).pathname));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(shellURLs.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys())
      .filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin ||
      !url.pathname.startsWith(ROOT.pathname) || url.search ||
      request.headers.has('Authorization')) return;
  const relative = url.pathname.slice(ROOT.pathname.length);
  const isPage = pagePaths.has(url.pathname) || relative === '';
  const isAsset = /^(?:assets\/[^?]+|[\w.-]+\.(?:css|js|webmanifest))$/i.test(relative);
  if (!isPage && !isAsset) return;
  const cacheURL = relative === '' ? new URL('index.html', ROOT).href : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic' && !response.redirected &&
          !/no-store/i.test(response.headers.get('Cache-Control') || '')) {
        try {
          await cache.put(cacheURL, response.clone());
          const keys = await cache.keys();
          if (keys.length > 150) {
            const removable = keys.filter(key => !shellURLs.includes(key.url));
            for (const key of removable.slice(0, keys.length - 150)) await cache.delete(key);
          }
        } catch (_) { /* Storage may be unavailable or full. */ }
      }
      return response;
    } catch (_) {
      const saved = await cache.match(cacheURL);
      if (saved) return saved;
      if (request.mode === 'navigate') {
        return (await cache.match(new URL('offline.html', ROOT).href)) || Response.error();
      }
      return Response.error();
    }
  })());
});
