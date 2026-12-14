// 离线外壳：先用缓存秒开，同时在后台取新版本放进缓存，下次打开就是新的（stale-while-revalidate）。
const CACHE = 'mypocket';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// 第一次打开时页面已经在 Service Worker 接管之前加载完了，由页面把用到的文件列表发过来补进缓存
self.addEventListener('message', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(event.data)));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(request, { ignoreSearch: true });
    const fresh = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    });
    if (!cached) return fresh;
    // 离线时取新版本会失败，用缓存就够了
    event.waitUntil(fresh.catch(() => {}));
    return cached;
  }));
});
