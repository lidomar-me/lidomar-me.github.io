// API pública de leitura do lidomar.art (v1): catálogo de álbuns, faixas, letras e playlists.
// Acesso com chave (cabeçalho X-API-Key ou ?chave=). As chaves ficam no R2 em docs/api-chaves.json.
const ORIGEM = 'https://lidomar.art';
export const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-allow-headers': 'X-API-Key, Content-Type', 'access-control-max-age': '86400' };
export const resp = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': s === 200 ? 'public, max-age=300' : 'no-store', ...CORS } });

let chavesCache = null, chavesEm = 0;
export async function chaveValida(env, k) {
  if (!k || !/^lid_[a-f0-9]{32}$/.test(k)) return null;
  if (!chavesCache || Date.now() - chavesEm > 60e3) { const o = await env.MEDIA.get('docs/api-chaves.json'); chavesCache = o ? await o.json() : { chaves: [] }; chavesEm = Date.now(); }
  return (chavesCache.chaves || []).find(c => c.chave === k && c.ativa !== false) || null;
}
export const limpaChaves = () => { chavesCache = null; };

const abs = u => !u ? null : /^https?:/.test(u) ? u : ORIGEM + '/' + String(u).replace(/^\//, '');
const okBlob = x => typeof x === 'string' && /^\/_blob\/[\w.-]+$/.test(x);
const fmt = s => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function letraTexto(t) {
  if (Array.isArray(t.sync) && t.sync.length) return t.sync.map(l => l[2]).join('\n');
  if (Array.isArray(t.ly) && t.ly.length) return t.ly.map(l => l[1]).join('\n');
  if (Array.isArray(t.letra)) return t.letra.map(e => (e.v || []).join('\n')).join('\n\n');
  if (typeof t.letra === 'string') return t.letra;
  return null;
}
function letraSync(t) {
  if (Array.isArray(t.sync) && t.sync.length) return t.sync.map(l => ({ inicio: l[0], fim: l[1], texto: l[2] }));
  if (Array.isArray(t.ly) && t.ly.length) return t.ly.map((l, i) => ({ inicio: l[0], fim: t.ly[i + 1] ? t.ly[i + 1][0] : null, texto: l[1] }));
  return null;
}

let cat = null, catEm = 0;
export async function catalogo(env, request) {
  if (cat && Date.now() - catEm < 120e3) return cat;
  const r = await env.ASSETS.fetch(new Request(new URL('/data.js', request.url)));
  const txt = await r.text(), D = JSON.parse(txt.slice(txt.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
  let V = {}; try { const o = await env.MEDIA.get('docs/albuns.json'); if (o) V = await o.json() || {}; } catch (e) {}
  let PLV = null; try { const o = await env.MEDIA.get('docs/playlists.json'); if (o) { const v = await o.json(); if (v && Array.isArray(v.lista)) PLV = v.lista; } } catch (e) {}
  const albuns = [], BY = {}, TR = {};
  for (const a0 of D.albuns || []) { const a = { ...a0, faixas: (a0.faixas || []).map(t => ({ ...t })) }; albuns.push(a); BY[a.slug] = a; }
  // álbuns novos e edições feitos pelo painel (mesma regra do site)
  for (const x of Array.isArray(V.novos) ? V.novos : []) {
    if (!x || !/^n-[\w-]+$/.test(x.slug || '')) continue;
    let a = BY[x.slug]; if (!a) { a = { slug: x.slug, rotulo: 'Álbum', links: [], faixas: [] }; albuns.push(a); BY[a.slug] = a; }
    Object.assign(a, { titulo: String(x.titulo || 'Álbum sem título').slice(0, 120), sub: String(x.sub || '').slice(0, 160), desc: String(x.desc || '').slice(0, 1500), ano: +x.ano || 2026, coletanea: x.coletanea || null });
    a.capaUrl = okBlob(x.capa) ? x.capa : '';
    a.faixas = (x.faixas || []).map((f, i) => ({ n: i + 1, title: String(f.title || 'Faixa ' + (i + 1)).slice(0, 160), audio: okBlob(f.audio) ? f.audio : '', seg: +f.seg || 0, completa: okBlob(f.audio), desc: typeof f.desc === 'string' ? f.desc : undefined, letra: typeof f.letra === 'string' ? f.letra : undefined }));
    a.status = a.faixas.some(t => t.audio) ? 'publicado' : 'em-breve';
  }
  const ed = V.edit || {};
  for (const slug in ed) {
    const a = BY[slug], x = ed[slug]; if (!a || !x) continue;
    if (x.titulo) a.titulo = String(x.titulo).slice(0, 120);
    if (typeof x.sub === 'string') a.sub = x.sub.slice(0, 160);
    if (typeof x.desc === 'string') a.desc = x.desc.slice(0, 1500);
    if (okBlob(x.capa)) a.capaUrl = x.capa;
    if (x.faixasDesc) for (const n in x.faixasDesc) { const t = a.faixas.find(f => f.n === +n); if (t) t.desc = String(x.faixasDesc[n]).slice(0, 1500); }
    if (x.oculto) a.oculto = true;
  }
  const fx = V.faixas || {};
  for (const slug in fx) for (const n in fx[slug]) {
    const a = BY[slug], t = a && a.faixas.find(f => f.n === +n), x = fx[slug][n];
    if (!t || !x || !okBlob(x.audio)) continue;
    const seg = +x.seg || t.seg || 0; Object.assign(t, { audio: x.audio, of: 0, pv: seg, seg, completa: true });
  }
  // Caderno da Obra: letra, tema (descritivo) e ficha de cada faixa
  const CAD = {}; for (const c of Object.values(D.cadernos || {})) if (c && c.slug && c.faixas) CAD[c.slug] = c.faixas;
  const vis = albuns.filter(a => !a.oculto);
  const capa = a => a.capaUrl ? { grande: abs(a.capaUrl), pequena: abs(a.capaUrl) } : a.capa ? { grande: abs(a.capa + '-720.webp'), pequena: abs(a.capa + '-320.webp') } : null;
  const albRes = a => ({ slug: a.slug, titulo: a.titulo, subtitulo: a.sub || null, tipo: a.rotulo || 'Álbum', ano: a.ano || null, status: a.status, coletanea: a.coletanea || null, faixas: a.faixas.length, capa: capa(a), pagina: ORIGEM + '/#a-' + a.slug });
  const faixa = (a, t) => {
    const pub = (a.status === 'publicado' || !!t.antecipada) && !!t.audio, comp = pub && !!t.completa;
    const cf = (CAD[a.slug] || {})[t.n];
    return {
      id: a.slug + ':' + t.n, numero: t.n, titulo: t.title, artista: 'Lidomar',
      album: { slug: a.slug, titulo: a.titulo }, capa: t.imgBase ? { grande: abs(t.imgBase + '-540.webp'), pequena: abs(t.imgBase + '-160.webp') } : capa(a),
      duracao_seg: t.seg || null, duracao: t.dur || (t.seg ? fmt(t.seg) : null),
      disponivel: comp, audio: comp ? abs(t.audio) : null,
      previa: pub && !comp ? { audio: abs(t.audio), inicio: t.of || 0, duracao: t.pv || 30 } : null,
      descricao: t.desc || (cf && cf.tema) || null, letra: letraTexto(t) || (cf && Array.isArray(cf.letra) && cf.letra.length ? cf.letra.map(e => e.join('\n')).join('\n\n') : null),
      instrumental: !!(cf && !(Array.isArray(cf.letra) && cf.letra.length) && !letraTexto(t)), letra_sincronizada: letraSync(t),
      ficha: cf ? { genero: cf.genero || null, bloco: cf.ato || null, direcao_musical: cf.direcao || null } : null,
      pagina: ORIGEM + '/#a-' + a.slug
    };
  };
  for (const a of vis) for (const t of a.faixas) TR[a.slug + ':' + t.n] = [a, t];
  const playlists = (PLV || D.playlists || []).filter(p => p && p.slug).map(p => ({ slug: p.slug, titulo: p.titulo, descricao: p.desc || null, capa: p.img ? abs(p.img) : null, faixas: (p.faixas || []).filter(id => TR[id]) }));
  cat = { vis, BY, TR, albRes, faixa, playlists, artista: { nome: (D.artista || {}).nome || 'Lidomar', site: ORIGEM } };
  catEm = Date.now();
  return cat;
}
