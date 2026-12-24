// Fresh files when there is a connection, the saved ones when there is not.
const C = 'dragon-tidy-ff6a30657a', FILES = ["./", "fonts/alegreya-sans-latin-500-normal.woff2", "fonts/alegreya-sans-latin-700-normal.woff2", "fonts/alegreya-sans-latin-ext-500-normal.woff2", "fonts/alegreya-sans-latin-ext-700-normal.woff2", "fonts/fonts.css", "fonts/grenze-gotisch-latin-700-normal.woff2", "fonts/grenze-gotisch-latin-ext-700-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png", "img/garden.jpg", "lib/three.min.js", "manifest.webmanifest", "src/audio.js", "src/dialog.js", "src/extras.js", "src/fx.js", "src/game.js", "src/i18n.js", "src/icons.js", "src/items.js", "src/items2.js", "src/items3.js", "src/lang/de.js", "src/lang/dialog.de.js", "src/lang/dialog.en.js", "src/lang/dialog.es.js", "src/lang/en.js", "src/lang/es.js", "src/layout.js", "src/lite.js", "src/panels.css", "src/part.js", "src/room.js", "src/ui.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dragon-tidy-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
