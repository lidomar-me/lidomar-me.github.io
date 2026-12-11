/* Lidomar: ouvir off-line no app instalado.
   - lido-off: faixas baixadas pelo ouvinte (só quem entrou com a conta Google). Tocam daqui, com ou sem internet.
   - lido-app: o "esqueleto" do site (página, scripts, estilos, capas das faixas baixadas), para o app abrir sem internet.
   Com internet, tudo vem da rede como sempre (as atualizações continuam chegando); o guardado só entra quando a rede falha. */
const OFF = 'lido-off', APP = 'lido-app';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// a página manda a lista do que precisa para abrir sem internet
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.tipo === 'guardaApp' && Array.isArray(d.urls)) e.waitUntil(guardaApp(d.urls));
});
async function guardaApp(urls) {
  const c = await caches.open(APP);
  for (const u of urls) { try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await poe(c, u, r); } catch (e) {} }
}
// guarda uma versão por arquivo: app.js?v=1 substitui app.js?v=0
async function poe(c, u, r) {
  const url = new URL(u, self.location.href); url.hash = '';
  const base = url.origin + url.pathname;
  for (const k of await c.keys()) { const x = new URL(k.url); if (x.origin + x.pathname === base && k.url !== url.href) await c.delete(k); }
  await c.put(url.href, r);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/cdn-cgi/')) return;

  // faixas baixadas (o app pede com ?off=1): tocam do aparelho, com pedido de trecho, que o player do iPhone usa.
  // As outras faixas nem passam por aqui: seguem direto para a rede, como sempre.
  if (url.searchParams.get('off') === '1') {
    e.respondWith((async () => {
      const r = await caches.match(url.origin + url.pathname, { cacheName: OFF });
      if (r) return trecho(req, r);
      return fetch(req);
    })());
    return;
  }
  if (url.pathname.startsWith('/audio/')) return;

  // página: rede primeiro, mas com sinal fraco ou sem internet não espera mais que 3 s: abre a última guardada
  // (sem isso, no 4G sem sinal o iPhone fica com a tela branca esperando a rede)
  if (req.mode === 'navigate') {
    const rede = fetch(req).then(async r => { if (r.ok && url.pathname === '/') { const c = await caches.open(APP); await c.put(url.origin + '/', r.clone()); } return r; });
    e.waitUntil(rede.catch(() => {}));
    e.respondWith((async () => {
      const guardada = () => caches.match(url.origin + '/', { cacheName: APP }).then(r => r || caches.match(url.origin + '/index.html', { cacheName: APP }));
      const g = await guardada();
      if (!g) { try { return await rede; } catch (err) { return Response.error(); } }
      return Promise.race([rede.then(r => r.ok ? r : g, () => g), espera(3000).then(() => g)]);
    })());
    return;
  }

  // scripts e estilos com versão (?v=...) não mudam: se já estão guardados, abrem do aparelho na hora
  if (url.searchParams.has('v') && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(APP), g = await c.match(req.url);
      if (g) return g;
      try { const r = await fetch(req); if (r.ok) poe(c, req.url, r.clone()); return r; }
      catch (err) { return (await c.match(req.url, { ignoreSearch: true })) || Response.error(); }
    })());
    return;
  }

  // o resto (imagens, manifesto...): rede primeiro, até 4 s; sem resposta, o que estiver guardado
  e.respondWith((async () => {
    const c = await caches.open(APP);
    const rede = fetch(req).then(r => { if (r.ok && /\.(js|css|webmanifest)$/.test(url.pathname)) poe(c, req.url, r.clone()); return r; });
    const g = () => c.match(req.url).then(r => r || c.match(req.url, { ignoreSearch: true })).then(r => r || caches.match(req.url, { cacheName: OFF, ignoreSearch: true }));
    try { return await Promise.race([rede, espera(4000).then(async () => (await g()) || rede)]); }
    catch (err) { return (await g()) || Response.error(); }
  })());
});
const espera = ms => new Promise(ok => setTimeout(ok, ms));

// responde só o trecho pedido (Range), como um servidor faria
async function trecho(req, r) {
  const range = req.headers.get('range');
  const tipo = r.headers.get('content-type') || 'audio/mpeg';
  if (!range) return r;
  const buf = await r.arrayBuffer(), total = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let ini = m[1] ? +m[1] : 0, fim = m[2] ? +m[2] : total - 1;
  if (!m[1] && m[2]) { ini = Math.max(0, total - +m[2]); fim = total - 1; }
  fim = Math.min(fim, total - 1);
  if (ini > fim || ini >= total) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  return new Response(buf.slice(ini, fim + 1), { status: 206, headers: { 'Content-Type': tipo, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${ini}-${fim}/${total}`, 'Content-Length': String(fim - ini + 1) } });
}
