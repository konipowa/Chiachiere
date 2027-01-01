// Service worker: rete prima, cache come riserva (solo file dell'app, mai i dati).
const CACHE = 'chiacchiere-v270';
// file dell'avvio già con la loro versione: li scarico in anticipo, così la prima apertura dopo un aggiornamento è veloce
const SHELL = ['./', './index.html', './css/style.css?v=270', './js/app.js?v=270', './js/filtro-rete.js?v=270', './js/caricamento.js?v=270', './js/vendor/supabase.js', './js/parole.js', './js/vendor/chess.js', './manifest.webmanifest', './icons/icon-192.png',
  ...['icone-temi', 'tema-natale26', 'balilla', 'biliardo-fisica', 'biliardo', 'calendario', 'look', 'muro-dati', 'muro', 'offline', 'offline-client', 'paese', 'ponti', 'puzzle', 'scacchi', 'sudoku', 'tavolo'].map((f) => `./js/${f}.js?v=270`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('chiacchiere-v') && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 📤 "Condividi" del telefono → Chiacchiere: metto da parte testo e foto e apro l'app per scegliere la cerchia
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/condividi')) {
    e.respondWith((async () => {
      try {
        const fd = await e.request.formData(), files = fd.getAll('files').filter((f) => f && f.size);
        await caches.delete('chiacchiere-share'); const c = await caches.open('chiacchiere-share');
        await c.put('./share-inbox', new Response(JSON.stringify({ title: fd.get('title') || '', text: fd.get('text') || '', url: fd.get('url') || '', files: files.length })));
        for (let i = 0; i < files.length; i++) await c.put(`./share-file-${i}`, new Response(files[i], { headers: { 'Content-Type': files[i].type } }));
      } catch {}
      return Response.redirect(new URL('./?condividi=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('.mp4')) return; // i video li gestisce il browser (a pezzi)
  // ⚡ file con la versione nel nome (…?v=270) o che non cambiano mai: dal telefono, subito, senza chiedere a internet
  const fisso = url.searchParams.has('v') || /\/(icons|fonts|giochi|vendor)\//.test(url.pathname) || /\.(png|jpg|jpeg|webp|svg|woff2?|mp3|ogg)$/.test(url.pathname);
  if (fisso) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })));
    return;
  }
  // la pagina e i pochi file senza versione: internet prima (per avere gli aggiornamenti), ma se tarda più di 2,5 secondi uso quella salvata
  e.respondWith(new Promise((resolve) => {
    let done = false; const fine = (r) => { if (!done && r) { done = true; resolve(r); } };
    const cached = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'));
    const t = setTimeout(() => cached().then(fine), 2500);
    fetch(e.request.url, { cache: 'no-cache' }).then((r) => { clearTimeout(t); const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); fine(r); })
      .catch(() => { clearTimeout(t); cached().then((r) => fine(r || Response.error())); });
  }));
});

// ---- notifiche push ----
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Chiacchiere', body: e.data && e.data.text() }; }
  e.waitUntil((async () => {
    // se l'utente sta già guardando quella partita o quella chat, niente notifica (vibra e basta)
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of wins) {
      if (c.visibilityState !== 'visible') continue;
      const seen = await new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = (m) => res(!!m.data); setTimeout(() => res(false), 400);
        try { c.postMessage({ type: 'stai-guardando', url: d.url || '', turn: /tocca a te/i.test(d.title || '') }, [ch.port2]); } catch { res(false); } });
      if (seen) return;
    }
    await self.registration.showNotification(d.title || 'Chiacchiere', {
      body: d.body || '', icon: /^richiamo-(triste|saluto)/.test(d.tag || '') ? './icons/cocal-triste-192.png' : './icons/icon-192.png', badge: './icons/badge-96.png',
      tag: d.tag, renotify: !!d.tag, data: { url: d.url || './' }, vibrate: [60, 40, 60],
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  // 📲 pagina di un'altra app (giochi separati): sempre in una scheda nuova del browser, mai dentro Chiacchiere
  if (e.notification.data?.fuori || !new URL(url, self.registration.scope).href.startsWith(self.registration.scope)) { e.waitUntil(clients.openWindow(url)); return; }
  e.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url); } catch {} return c.focus(); } }
    return clients.openWindow(url);
  })());
});
