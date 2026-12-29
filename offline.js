// 每個加密包只和自己那一版的解鎖頁配對。更新未完整下載時仍可用上一版。
const prefix = 'gate:' + self.registration.scope + ':';
const name = prefix + '740eb104f4d56fc69ff98dc6b6a920691ce9bca7c0861d361167727182ba43f7896df3746774b840fea957e3ea384ee4ef6dbe315c3576617fc87bb28472225f0788851dd886b2f07df24f85184655bfac5f55385074df41a5affea812ce3470';
const shell = new URL('index.html', self.registration.scope).href;
const data = new URL('data.bin', self.registration.scope).href;
const vision = new URL('vision.bin', self.registration.scope).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(name);
  const responses = await Promise.all([shell, data, vision].map(url => fetch(url, { cache: 'reload' })));
  for (const [i, r] of responses.entries()) {
    if (!r.ok) throw Error('下載失敗');
    const hash = await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer());
    const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
    if (hex !== ['740eb104f4d56fc69ff98dc6b6a920691ce9bca7c0861d361167727182ba43f7', '896df3746774b840fea957e3ea384ee4ef6dbe315c3576617fc87bb28472225f', '0788851dd886b2f07df24f85184655bfac5f55385074df41a5affea812ce3470'][i]) throw Error('版本不符');
  }
  await cache.put(shell, responses[0]);
  await cache.put(data, responses[1]);
  await cache.put(vision, responses[2]);
  await self.skipWaiting();      // 不等「關掉所有分頁」：手機上分頁常年開著，會一直停在舊版
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(prefix) && k !== name) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  u.search = ''; u.hash = '';
  const key = u.href === self.registration.scope ? shell : u.href;
  if (e.request.method === 'GET' && (key === shell || key === data || key === vision))
    e.respondWith(caches.open(name).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
