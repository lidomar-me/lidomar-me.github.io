// Prévia de link (WhatsApp, Instagram, etc.): título, descrição e capa do destaque atual
// ou do álbum indicado em ?a=<slug>. Só roda na página inicial ("/" e "/admin").
let CAT = null, CAT_AT = 0;
async function catalogo(env, url) {
  if (CAT && Date.now() - CAT_AT < 600e3) return CAT;
  const t = await (await env.ASSETS.fetch(new URL('/data.js', url))).text();
  CAT = JSON.parse(t.slice(t.indexOf('{')).trim().replace(/;$/, '')); CAT_AT = Date.now(); return CAT;
}
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export async function onRequestGet({ request, env, next }) {
  const res = await next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  try {
    const url = new URL(request.url), D = await catalogo(env, url);
    let slug = url.searchParams.get('a');
    if (!slug) {
      let cfg = null; try { const o = await env.MEDIA.get('docs/config.json'); cfg = o ? await o.json() : null; } catch (e) {}
      slug = (cfg && cfg.tipo !== 'single' && cfg.album) || (D.destaque && D.destaque.album);
    }
    const a = (D.albuns || []).find(x => x.slug === slug && x.status === 'publicado');
    if (!a) return res;
    const titulo = `Lidomar · ${a.titulo}`, desc = a.slug === 'parabolas' ? 'Doze canções inspiradas nas parábolas de Jesus, com Caderno da Obra.' : ([a.sub, a.desc].filter(Boolean).join(' · ').slice(0, 160) || 'Álbum de Lidomar') + ` · ${a.faixas.length} faixas para ouvir no site.`;
    const img = `${url.origin}/img/og/${a.slug}.jpg`, link = `${url.origin}/?a=${a.slug}`;
    const tags = `<meta property="og:type" content="music.album"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${esc(link)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="720"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">`;
    return new HTMLRewriter()
      .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
      .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
      .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
      .on('head', { element: e => e.append(tags, { html: true }) })
      .transform(res);
  } catch (e) { return res; }
}
