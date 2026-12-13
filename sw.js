/* متراكمي — service worker: يخزّن الصفحة كلها عشان تفتح من غير نت */
const CACHE = 'metrakem-v14';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './lessons.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url0 = new URL(req.url);

  /* lessons.json: الشبكة الأول عشان أي حصة جديدة توصل، والكاش لو مفيش نت */
  if (url0.pathname.endsWith('/lessons.json')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || new Response('{"lessons":[]}', {headers:{'Content-Type':'application/json'}})))
    );
    return;
  }

  /* فتح الصفحة: جرّب الشبكة الأول عشان أي تحديث يوصلك، ولو مفيش نت هاتها من الكاش */
  if (req.mode === 'navigate') {
    const url = new URL(req.url);
    const isShell = url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
    event.respondWith(
      fetch(req)
        .then(res => {
          if (isShell) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  /* الباقي (الأيقونات والمانيفست): من الكاش الأول */
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }))
  );
});
