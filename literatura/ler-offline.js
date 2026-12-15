/* Literatura · "Ler sem internet": guarda no aparelho tudo o que um livro usa (manifesto.json do livro).
   Usado pela vitrine (app do site) e pela página de cada livro. O PDF não entra.
   - cada livro tem a sua caixa (cache) "lido-livro-<slug>", com o manifesto guardado junto;
   - ao abrir com internet, o aparelho confere o manifesto e baixa só o que mudou;
   - o service worker /literatura/sw.js abre o livro a partir da caixa quando não há rede. */
(function () {
'use strict';
const CX = s => 'lido-livro-' + s, MAN = s => `/literatura/${s}/manifesto.json`, CHAVE = '/__manifesto__';
const ok = 'caches' in window && 'serviceWorker' in navigator;

async function guardado(slug) {
  if (!ok) return null;
  try { if (!(await caches.has(CX(slug)))) return null; const r = await (await caches.open(CX(slug))).match(CHAVE); return r ? await r.json() : null; } catch (e) { return null; }
}
async function manifesto(slug) { const r = await fetch(MAN(slug), { cache: 'no-store' }); if (!r.ok) throw new Error('sem manifesto'); return r.json(); }
function registra() { if (!ok) return Promise.resolve(); return navigator.serviceWorker.register('/literatura/sw.js', { scope: '/literatura/' }).catch(() => {}); }
function persiste() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }

// baixa os arquivos que faltam ou mudaram; prog(baixados, total) em bytes
async function sincroniza(slug, m, prog) {
  const c = await caches.open(CX(slug)), antes = await guardado(slug);
  const tinha = new Map(((antes && antes.arquivos) || []).map(a => [a.u, a.h]));
  const falta = [];
  for (const a of m.arquivos) if (tinha.get(a.u) !== a.h || !(await c.match(a.u))) falta.push(a);
  const total = falta.reduce((s, a) => s + a.b, 0); let feito = 0;
  if (prog) prog(0, total);
  for (const a of falta) {
    const r = await fetch(a.u, { cache: 'no-cache' });
    if (!r.ok) throw new Error('falhou: ' + a.u);
    await c.put(a.u, r); feito += a.b; if (prog) prog(feito, total);
  }
  const novos = new Set(m.arquivos.map(a => a.u));
  for (const k of await c.keys()) { const u = new URL(k.url); const p = u.pathname + u.search; if (p !== CHAVE && !novos.has(p)) await c.delete(k); }
  await c.put(CHAVE, new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/json' } }));
  return falta.length;
}

const LerOffline = {
  suportado: ok,
  guardado,
  async tamanho(slug) { return (await manifesto(slug)).bytes; },
  async baixar(slug, prog) { const m = await manifesto(slug); await registra(); persiste(); await sincroniza(slug, m, prog); return m; },
  // na abertura, com internet: se o livro está guardado e mudou, baixa só o que mudou (sem o leitor fazer nada)
  async atualizar(slug) {
    if (!ok || !navigator.onLine) return 0; const g = await guardado(slug); if (!g) return 0;
    registra(); let m; try { m = await manifesto(slug); } catch (e) { return 0; }
    if (m.versao === g.versao) return 0; try { return await sincroniza(slug, m); } catch (e) { return 0; }
  },
  async remover(slug) { if (ok) await caches.delete(CX(slug)); },
  movel() { const c = navigator.connection; return !!(c && (c.type === 'cellular' || c.saveData)); },
  // iPhone e iPad no Safari (fora do app da Tela de Início): o Safari pode apagar o guardado depois de um tempo
  dicaIOS() {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!ios || app) return false; try { if (localStorage.getItem('lido.dicaLivroIOS')) return false; localStorage.setItem('lido.dicaLivroIOS', '1'); } catch (e) {}
    return true;
  },
  mb: b => (b / 1048576).toFixed(b > 10485760 ? 0 : 1).replace('.', ',') + ' MB'
};
window.LerOffline = LerOffline;
})();
