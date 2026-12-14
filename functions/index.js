// Prévia de link (WhatsApp, Instagram, etc.): título, descrição e capa do destaque atual
// ou do álbum indicado em ?a=<slug>. Só roda na página inicial ("/" e "/admin").
let CAT = null, CAT_AT = 0;
async function catalogo(env, url) {
  if (CAT && Date.now() - CAT_AT < 600e3) return CAT;
  const t = await (await env.ASSETS.fetch(new URL('/data.js', url))).text();
  CAT = JSON.parse(t.slice(t.indexOf('{')).trim().replace(/;$/, '')); CAT_AT = Date.now(); return CAT;
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// endereço oficial de cada página (Search Console: "cópia sem página canônica"): ?lang, ?s=, lidomar.me, www e pages.dev apontam para cá
const SITE = 'https://lidomar.art';
const canon = u => `<link rel="canonical" href="${u}">`;
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A página é sempre revalidada, para o navegador e o app instalado pegarem a publicação mais recente.
export async function onRequestGet(ctx) {
  const r = await principal(ctx);
  if (!(r.headers.get('content-type') || '').includes('text/html')) return r;
  const x = new Response(r.body, r); x.headers.set('cache-control', 'no-cache, must-revalidate'); return x;
}
async function principal({ request, env, next }) {
  const res = await next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  try {
    const url = new URL(request.url), D = await catalogo(env, url);
    if (url.pathname.startsWith('/admin')) return new HTMLRewriter().on('head', { element: e => e.append('<meta name="robots" content="noindex">', { html: true }) }).transform(res);
    const ps = url.searchParams.get('p');
    if (ps) {
      let L = null;
      try { const o = await env.MEDIA.get('docs/playlists.json'); const j = o ? await o.json() : null; L = j && (j.lista || (Array.isArray(j) ? j : null)); } catch (e) {}
      const pl = (L || D.playlists || []).find(x => x && x.slug === ps);
      if (pl) {
        const n = (pl.faixas || []).length, titulo = `${pl.titulo} · Lidomar`, desc = ((pl.desc || 'Playlist com músicas de Lidomar').slice(0, 150)) + ` · ${n} faixas para ouvir no site.`;
        let im = /^\/_blob\/[\w.-]+$/.test(pl.img || '') ? url.origin + pl.img : null;
        if (!im) try { const h = await env.ASSETS.fetch(new URL(`/img/og/p-${pl.slug}.jpg`, url)); if (h.ok && (h.headers.get('content-type') || '').includes('image')) im = `${url.origin}/img/og/p-${pl.slug}.jpg`; } catch (e) {}
        if (!im) im = pl.img ? (/^https:\/\//.test(pl.img) ? pl.img : url.origin + '/' + pl.img.replace(/^\//, '')) : `${url.origin}/img/og/parabolas.jpg`;
        const link = `${url.origin}/?p=${encodeURIComponent(pl.slug)}`;
        const tags = canon(`${SITE}/?p=${encodeURIComponent(pl.slug)}`) + `<meta property="og:type" content="music.playlist"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${esc(link)}"><meta property="og:description" content="${esc(desc)}"><meta name="twitter:card" content="summary_large_image">`;
        return new HTMLRewriter()
          .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
          .on('meta[property="og:image"]', { element: e => e.setAttribute('content', im) })
          .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
          .on('head', { element: e => e.append(tags, { html: true }) })
          .transform(res);
      }
    }
    let slug = url.searchParams.get('a'), alb = null;
    try { const o = await env.MEDIA.get('docs/albuns.json'); alb = o ? await o.json() : null; } catch (e) {}
    if (!slug) {
      // página inicial: prévia fixa do site (capa de TRAVEL · Open Road), sem depender do álbum do dia
      const titulo = 'Lidomar · Música, arte e livros', desc = 'Álbuns-conceito, arte gráfica, Cadernos da Obra e livros ilustrados para leitura ou degustação de leitura. Um lugar para ir com calma.';
      const img = `${url.origin}/img/og/travel-22-openroad.jpg`;
      const tags = canon(`${SITE}/`) + `<meta property="og:type" content="website"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${url.origin}/"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="720"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">`;
      return new HTMLRewriter()
        .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
        .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
        .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
        .on('head', { element: e => e.append(tags, { html: true }) })
        .transform(res);
    }
    const a = (D.albuns || []).find(x => x.slug === slug && (x.status === 'publicado' || x.status === 'em-breve'));
    if (!a) return new HTMLRewriter().on('head', { element: e => e.append(canon(`${SITE}/`), { html: true }) }).transform(res);
    const titulo = `Lidomar · ${a.titulo}`, desc = a.slug === 'parabolas' ? 'Doze canções inspiradas nas parábolas de Jesus, com Caderno da Obra.' : ([a.sub, a.desc].filter(Boolean).join(' · ').slice(0, 160) || 'Álbum de Lidomar') + (a.status === 'publicado' ? ` · ${a.faixas.length} faixas para ouvir no site.` : ' · Lançamento em breve, com o Caderno da Obra já no site.');
    // capa: a enviada pelo painel; senão a imagem de prévia do repositório; senão Parábolas
    const ed = ((alb && alb.edit) || {})[a.slug] || {};
    let img = /^\/_blob\/[\w.-]+$/.test(ed.capa || '') ? url.origin + ed.capa : `${url.origin}/img/og/${a.slug}.jpg`;
    if (!ed.capa) { try { const h = await env.ASSETS.fetch(new URL(`/img/og/${a.slug}.jpg`, url)); if (!h.ok || !(h.headers.get('content-type') || '').includes('image')) img = `${url.origin}/img/og/parabolas.jpg`; } catch (e) {} }
    const link = `${url.origin}/?a=${a.slug}`;
    const tags = canon(`${SITE}/?a=${a.slug}`) + `<meta property="og:type" content="music.album"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${esc(link)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="720"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">`;
    return new HTMLRewriter()
      .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
      .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
      .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
      .on('head', { element: e => e.append(tags, { html: true }) })
      .transform(res);
  } catch (e) { return res; }
}
