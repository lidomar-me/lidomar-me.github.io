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

// Dados estruturados (schema.org) e um resumo em texto na página, para buscadores que não rodam o app.
// O app substitui o resumo pelo conteúdo completo assim que carrega (é o mesmo conteúdo, só que simples).
const iso = s => { s = Math.round(+s || 0); return `PT${Math.floor(s / 60)}M${s % 60}S`; };
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const capaDe = a => a.capa ? `${SITE}/${a.capa}-720.webp` : `${SITE}/img/og/${a.slug}.jpg`;
function artista(D) {
  const ar = D.artista || {}, pub = (D.albuns || []).find(a => a.status === 'publicado' && (a.links || []).length);
  return { '@type': 'MusicGroup', '@id': SITE + '/#artista', name: ar.nome || 'Lidomar', url: SITE + '/', genre: ['Música brasileira', 'Álbum conceitual'],
    description: (ar.bio || [])[0] || undefined, sameAs: pub ? pub.links.map(l => l[1]).filter(u => /^https:/.test(u) && /artist|channel/.test(u)) : undefined };
}
function ldInicio(D) {
  const pub = (D.albuns || []).filter(a => a.status === 'publicado');
  return ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Lidomar · Música, arte e livros', url: SITE + '/', inLanguage: 'pt-BR', publisher: { '@id': SITE + '/#artista' } },
    { ...artista(D), album: pub.map(a => ({ '@type': 'MusicAlbum', name: a.titulo, url: `${SITE}/?a=${a.slug}` })) },
    ...(D.livros || []).map(l => ({ '@type': 'Book', name: l.titulo, url: SITE + '/' + String(l.url).replace(/^\//, ''), author: { '@id': SITE + '/#artista' }, inLanguage: 'pt-BR' }))
  ] });
}
function textoInicio(D) {
  const pub = (D.albuns || []).filter(a => a.status === 'publicado' || a.status === 'em-breve');
  return `<div class="ssr"><h1>Lidomar · Música, arte e livros</h1><p>${esc((D.artista && D.artista.bio || [])[0] || '')}</p><h2>Álbuns</h2><ul>${pub.map(a => `<li><a href="/?a=${esc(a.slug)}">${esc(a.titulo)}</a>${a.sub ? ' · ' + esc(a.sub) : ''}</li>`).join('')}</ul><h2>Livros</h2><ul>${(D.livros || []).map(l => `<li><a href="/${esc(String(l.url).replace(/^\//, ''))}">${esc(l.titulo)}</a></li>`).join('')}</ul></div>`;
}
// lançamento agendado: vira publicado sozinho na data, se todas as faixas já têm áudio
function lancado(a) { return !!(a.lanca && Date.now() >= Date.parse(a.lanca) && (a.faixas || []).length && a.faixas.every(t => t.audio)); }
function estado(a) { return a.status === 'em-breve' && lancado(a) ? 'publicado' : a.status; }
function ldAlbum(D, a, img) {
  const fx = a.faixas || [];
  return ld({ '@context': 'https://schema.org', '@type': 'MusicAlbum', '@id': `${SITE}/?a=${a.slug}`, name: a.lingua === 'en' && a.sub ? `${a.titulo} — ${a.sub}` : a.titulo, alternativeHeadline: a.lingua === 'en' ? undefined : a.sub || undefined, url: `${SITE}/?a=${a.slug}`,
    image: img, description: (a.lingua === 'en' && a.seo && a.seo.d ? a.seo.d : (a.desc || '').slice(0, 500)) || undefined, datePublished: a.lanca ? String(a.lanca).slice(0, 10) : a.ano ? String(a.ano) : undefined, genre: (a.seo && a.seo.g) || undefined, inLanguage: a.lingua || 'pt-BR', albumProductionType: 'https://schema.org/StudioAlbum',
    byArtist: artista(D), numTracks: fx.length, duration: a.duracao || (fx.some(t => t.seg) ? iso(fx.reduce((n, t) => n + (+t.seg || 0), 0)) : undefined),
    copyrightYear: a.ano ? +a.ano : undefined, ...(a.gemeo ? { [a.lingua === 'en' ? 'translationOfWork' : 'workTranslation']: { '@id': `${SITE}/?a=${a.gemeo}` } } : {}), copyrightHolder: { '@id': SITE + '/#artista' }, sameAs: (a.links || []).map(l => l[1]).filter(u => /^https:/.test(u)),
    track: { '@type': 'ItemList', numberOfItems: fx.length, itemListElement: fx.map((t, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'MusicRecording', name: t.title, duration: t.seg ? iso(t.seg) : undefined, byArtist: { '@id': SITE + '/#artista' }, inAlbum: { '@id': `${SITE}/?a=${a.slug}` } } })) } });
}
function textoAlbum(a) {
  return `<div class="ssr"><h1>${esc(a.titulo)}</h1>${a.sub ? `<p>${esc(a.sub)}</p>` : ''}<p>Álbum de Lidomar${a.ano ? ', ' + esc(a.ano) : ''} · ${(a.faixas || []).length} faixas${a.status === 'publicado' ? ' para ouvir no site' : ' · lançamento em breve'}.</p>${a.desc ? `<p>${esc(a.desc)}</p>` : ''}<ol>${(a.faixas || []).map(t => `<li>${esc(t.title)}${t.desc ? ' — ' + esc(String(t.desc).slice(0, 200)) : ''}</li>`).join('')}</ol><p><a href="/">Lidomar · Música, arte e livros</a></p></div>`;
}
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
    // seções compartilhadas pelo botão do cabeçalho (?s=artes, musica, literatura, playlists, artes-<seção>)
    const SEC = { artes: ['Artes · Lidomar', 'Ilustrações dos livros e dos álbuns, capas e artes digitais de Lidomar.'], musica: ['Música · Lidomar', 'Álbuns e singles de Lidomar para ouvir no site.'], literatura: ['Literatura · Lidomar', 'Livros digitais ilustrados de Lidomar, com narração e as músicas dos álbuns.'], playlists: ['Playlists · Lidomar', 'Playlists de Lidomar para ouvir no site, com a música do dia.'],
      'artes-obras-literarias': ['Artes das Obras Literárias · Lidomar', 'As ilustrações dos livros de Lidomar: O Banquete das Respostas, Nove de Dante, O Ano do Semeador e Tem Tampo? Tem Pé?'], 'artes-ilustracoes': ['Ilustrações dos Álbuns · Lidomar', 'As ilustrações de Parábolas e de O Pulso e a Pausa.'], 'artes-capas': ['Capas · Lidomar', 'As capas dos álbuns, singles e livros de Lidomar.'], 'artes-texturas': ['Texturas · Lidomar', 'Matéria 3D: o mesmo símbolo atravessando materiais.'], 'artes-paineis': ['Painéis e Retábulos · Lidomar', 'As composições grandes das obras de Lidomar.'] };
    const sk = url.searchParams.get('s');
    if (sk && SEC[sk]) {
      const [titulo, desc] = SEC[sk], link = `${url.origin}/?s=${sk}`, img = `${url.origin}/img/og/s-${sk}.jpg`;
      const tags = canon(`${SITE}/?s=${sk}`) + `<meta property="og:type" content="website"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${esc(link)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
      return new HTMLRewriter()
        .on('title', { element: e => e.setInnerContent(titulo) })
        .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
        .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
        .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
        .on('head', { element: e => e.append(tags, { html: true }) })
        .transform(res);
    }
    let slug = url.searchParams.get('a'), alb = null;
    if (slug && D.redirA && D.redirA[slug]) return Response.redirect(`${url.origin}/?a=${D.redirA[slug]}`, 301);   // endereço antigo de álbum (MOTION 31 → leaving-behind)
    try { const o = await env.MEDIA.get('docs/albuns.json'); alb = o ? await o.json() : null; } catch (e) {}
    if (!slug) {
      // página inicial: prévia fixa do site (capa de TRAVEL · Open Road), sem depender do álbum do dia
      const titulo = 'Lidomar · Música, arte e livros', desc = 'Álbuns-conceito, arte gráfica, Cadernos da Obra e livros ilustrados para leitura ou degustação de leitura. Um lugar para ir com calma.';
      const img = `${url.origin}/img/og/travel-22-openroad.jpg`;
      const tags = canon(`${SITE}/`) + ldInicio(D) + `<meta property="og:type" content="website"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${url.origin}/"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="720"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">`;
      return new HTMLRewriter()
        .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
        .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
        .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
        .on('head', { element: e => e.append(tags, { html: true }) })
        .on('main#conteudo', { element: e => e.setInnerContent(textoInicio(D), { html: true }) })
        .transform(res);
    }
    const a = (D.albuns || []).find(x => x.slug === slug && (x.status === 'publicado' || x.status === 'em-breve'));
    if (!a) {
      // endereço reservado de álbum ainda não publicado (D.reservas): título "em breve" e fora dos buscadores
      const rv = (D.reservas || []).find(r => r.slug === slug);
      if (rv) { const t = `${rv.titulo} · em breve · Lidomar`; return new HTMLRewriter().on('title', { element: e => e.setInnerContent(t) }).on('meta[property="og:title"]', { element: e => e.setAttribute('content', t) }).on('head', { element: e => e.append('<meta name="robots" content="noindex">', { html: true }) }).transform(res); }
      return new HTMLRewriter().on('head', { element: e => e.append(canon(`${SITE}/`), { html: true }) }).transform(res);
    }
    if (a.status !== estado(a)) a.status = estado(a);
    const sx = a.seo || {}, titulo = sx.t || `Lidomar · ${a.titulo}`, desc = sx.d ? sx.d + (a.status !== 'publicado' && !a.lanca && !/breve/.test(sx.d) ? ' Lançamento em breve.' : '') : a.slug === 'parabolas' ? 'Doze canções inspiradas nas parábolas de Jesus, com Caderno da Obra.' : ([a.sub, a.desc].filter(Boolean).join(' · ').slice(0, 160) || 'Álbum de Lidomar') + (a.status === 'publicado' ? ` · ${a.faixas.length} faixas para ouvir no site.` : ' · Lançamento em breve, com o Caderno da Obra já no site.');
    // capa: a enviada pelo painel; senão a imagem de prévia do repositório; senão Parábolas
    const ed = ((alb && alb.edit) || {})[a.slug] || {};
    let img = /^\/_blob\/[\w.-]+$/.test(ed.capa || '') ? url.origin + ed.capa : `${url.origin}/${sx.og || `img/og/${a.slug}.jpg`}`;
    if (!ed.capa) { try { const h = await env.ASSETS.fetch(new URL(img)); if (!h.ok || !(h.headers.get('content-type') || '').includes('image')) img = `${url.origin}/img/og/parabolas.jpg`; } catch (e) {} }
    const link = `${url.origin}/?a=${a.slug}`;
    const tags = canon(`${SITE}/?a=${a.slug}`) + ldAlbum(D, a, img) + `<meta property="og:type" content="music.album"><meta property="og:site_name" content="Lidomar"><meta property="og:url" content="${esc(link)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image:width" content="720"><meta property="og:image:height" content="720"><meta name="twitter:card" content="summary_large_image">`;
    return new HTMLRewriter()
      .on('title', { element: e => e.setInnerContent(titulo) })
      .on('meta[property="og:title"]', { element: e => e.setAttribute('content', titulo) })
      .on('meta[property="og:image"]', { element: e => e.setAttribute('content', img) })
      .on('meta[name="description"]', { element: e => e.setAttribute('content', desc) })
      .on('head', { element: e => e.append(tags, { html: true }) })
      .on('main#conteudo', { element: e => e.setInnerContent(textoAlbum(a), { html: true }) })
      .transform(res);
  } catch (e) { return res; }
}
