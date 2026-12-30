// Хранит само приложение для работы без интернета и принимает файлы из меню «Поделиться».
const CACHE = 'app-__VERSION__', FILES = '__FILES__', SHARED = 'shared-files';
// Все файлы берём одной версией: метка в адресе не даёт серверу отдать старую копию. Не скачался хоть один, остаётся прежняя версия.
async function fill() {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${CACHE}`, { cache: 'reload' });
    if (!r.ok) throw new Error(f + ' ' + r.status);
    await c.put(f, r);
  }));
}
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.location);
  if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  if (e.request.method === 'POST' && u.pathname === root.pathname + 'share') return e.respondWith((async () => {
    const files = (await e.request.formData()).getAll('files'), c = await caches.open(SHARED);
    for (const [i, f] of files.entries()) if (f.name) await c.put(`./shared/${Date.now()}-${i}`, new Response(f, { headers: { 'x-name': encodeURIComponent(f.name) } }));
    return Response.redirect('./', 303);
  })());
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
