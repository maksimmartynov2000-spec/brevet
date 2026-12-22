// Работа без интернета: хранит копию страницы, значков и html2canvas.js (им делается PDF листа).
// Обычный запуск — сразу из копии (и тихо обновляем её из сети);
// проверка обновления (?upd=…) всегда идёт в сеть; переход на новую сборку (?v=…) — из сети с запасным вариантом из копии.
const CACHE = 'brevet-v4';
const FILES = ['./', 'manifest.webmanifest', 'icon-192-v2.png', 'icon-512-v2.png', 'icon-maskable-512-v2.png', 'apple-touch-icon-v2.png', 'html2canvas.js'];
// html2canvas.js нужен только для PDF: если его не удалось скачать, приложение всё равно получает свою копию для работы без сети
// (а сам файл сохранится при первом нажатии «PDF», см. fetch ниже).
const SOFT = ['html2canvas.js'];
// Файлы берём мимо кэша браузера (cache: 'reload'): иначе в новую копию может попасть прежний manifest со старыми адресами значков.

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.filter((f) => !SOFT.includes(f)).map((f) => new Request(f, { cache: 'reload' })))
    .then(() => Promise.all(SOFT.map((f) => c.add(f).catch(() => {})))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('brevet-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fromNet(cache) {
  const r = await fetch('./', { cache: 'no-store' });
  if (r && r.ok) await cache.put('./', r.clone());
  return r;
}
async function page(e, fresh) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match('./');
  if (hit && !fresh) {
    e.waitUntil(fromNet(cache).catch(() => {}));
    return hit;
  }
  try {
    const r = await fromNet(cache);
    if (r && r.ok) return r;
    throw new Error('bad response');
  } catch (err) {
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has('upd')) return;
  const scope = new URL('./', self.location.href).pathname;
  if (!url.pathname.startsWith(scope)) return;
  const isPage = req.mode === 'navigate' || url.pathname === scope || url.pathname === scope + 'index.html';
  if (isPage) { e.respondWith(page(e, url.searchParams.has('v'))); return; }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return r;
  })));
});
