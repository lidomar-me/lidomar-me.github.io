/* Literatura · "Ler sem internet" (escopo /literatura/).
   Com internet, a página do livro vem da rede (as atualizações chegam); sem internet (ou sinal fraco, 3 s),
   abre a cópia guardada pelo botão "Ler sem internet". Os outros arquivos do livro saem da cópia guardada,
   se houver; o que não foi guardado segue para a rede, como sempre. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const espera = ms => new Promise(ok => setTimeout(ok, ms));
const livro = p => (p.match(/^\/literatura\/([^/]+)\//) || [])[1];
async function guardado(url, slug) {
  if (slug) { const c = await caches.open('lido-livro-' + slug); const r = await c.match(url); if (r) return r; }
  const nomes = (await caches.keys()).filter(n => n.startsWith('lido-livro-'));
  for (const n of nomes) { const r = await (await caches.open(n)).match(url); if (r) return r; }
  return null;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // a página do livro: rede primeiro, até 3 s; sem resposta, a guardada
  if (req.mode === 'navigate') {
    const slug = livro(url.pathname); if (!slug) return;
    e.respondWith((async () => {
      // a própria página (ex.: a edição em inglês, /en/); se não estiver guardada, a do livro
      const g = await guardado(url.origin + url.pathname.replace(/index\.html$/, ''), slug) || await guardado(url.origin + '/literatura/' + slug + '/', slug);
      const rede = fetch(req);
      if (!g) return rede;
      return Promise.race([rede.then(r => r.ok ? r : g, () => g), espera(3000).then(() => g)]);
    })());
    return;
  }
  // faixa baixada pelo recurso de músicas off-line do site (?off=1)
  if (url.searchParams.get('off') === '1') {
    e.respondWith((async () => { const r = await caches.match(url.origin + url.pathname, { cacheName: 'lido-off' }); return r ? trecho(req, r) : fetch(req); })());
    return;
  }
  // as faixas do site seguem direto para a rede, sem passar por aqui (no iPhone, áudio repassado pelo
  // service worker não toca). As baixadas vêm com ?off=1, acima.
  if (url.pathname.startsWith('/audio/')) return;
  // arquivos do livro: da cópia guardada, se houver
  const ref = req.referrer ? livro(new URL(req.referrer).pathname) : null;
  e.respondWith((async () => {
    const g = await guardado(url.href, livro(url.pathname) || ref);
    if (g) return g;
    return fetch(req);
  })());
});

async function trecho(req, r) {
  const range = req.headers.get('range'); if (!range) return r;
  const buf = await r.arrayBuffer(), total = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let ini = m[1] ? +m[1] : 0, fim = m[2] ? +m[2] : total - 1;
  if (!m[1] && m[2]) { ini = Math.max(0, total - +m[2]); fim = total - 1; }
  fim = Math.min(fim, total - 1);
  if (ini > fim) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  return new Response(buf.slice(ini, fim + 1), { status: 206, headers: { 'Content-Type': r.headers.get('content-type') || 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${ini}-${fim}/${total}`, 'Content-Length': String(fim - ini + 1) } });
}
