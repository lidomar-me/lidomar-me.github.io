// Utilitários das funções do lidomar.art (Cloudflare Pages Functions)
export const DOCS = ['galeria', 'config', 'singles', 'albuns', 'erros', 'playlists', 'diag'];
export const json = (v, s = 200, h = {}) => new Response(JSON.stringify(v), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });

const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
let certs = null, certsAt = 0;
async function chaves(team) {
  if (certs && Date.now() - certsAt < 3600e3) return certs;
  const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`);
  certs = (await r.json()).keys || []; certsAt = Date.now(); return certs;
}
// Confere o token do Cloudflare Access e devolve o e-mail do dono, ou null
export async function dono(request, env) {
  if (env.DEV_ADMIN === '1') return 'dev@local';
  const tok = request.headers.get('cf-access-jwt-assertion') || (request.headers.get('cookie') || '').match(/CF_Authorization=([^;]+)/)?.[1];
  if (!tok || !env.ACCESS_TEAM) return null;
  try {
    const [h, p, s] = tok.split('.'), head = JSON.parse(new TextDecoder().decode(b64u(h))), pl = JSON.parse(new TextDecoder().decode(b64u(p)));
    const k = (await chaves(env.ACCESS_TEAM)).find(x => x.kid === head.kid); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
    const aud = [].concat(pl.aud || []);
    if (!ok || (env.ACCESS_AUD && !aud.includes(env.ACCESS_AUD)) || pl.exp * 1000 < Date.now()) return null;
    if (pl.iss && pl.iss !== `https://${env.ACCESS_TEAM}.cloudflareaccess.com`) return null;
    const email = String(pl.email || '').toLowerCase(), lista = String(env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
    return lista.includes(email) ? email : null; // só os e-mails autorizados em ADMIN_EMAILS
  } catch (e) { return null; }
}

// Entrega um objeto do R2 com suporte a Range (o player e o vídeo de 15 s usam)
export async function serveR2(request, env, key, cache) {
  const rg = request.headers.get('range'); let range;
  if (rg) {
    const m = /bytes=(\d*)-(\d*)/.exec(rg);
    if (m) range = m[1] === '' ? { suffix: +m[2] } : { offset: +m[1], ...(m[2] !== '' ? { length: +m[2] - +m[1] + 1 } : {}) };
  }
  const obj = await env.MEDIA.get(key, range ? { range } : {});
  if (!obj) return new Response('Não encontrado', { status: 404 });
  const h = new Headers(); obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag); h.set('accept-ranges', 'bytes'); h.set('access-control-allow-origin', '*');
  h.set('cache-control', cache || 'public, max-age=31536000, immutable');
  if (range && obj.range) {
    const off = obj.range.offset ?? (obj.size - obj.range.length), len = obj.range.length ?? (obj.size - off);
    h.set('content-range', `bytes ${off}-${off + len - 1}/${obj.size}`); h.set('content-length', len);
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers: h });
  }
  h.set('content-length', obj.size);
  return new Response(request.method === 'HEAD' ? null : obj.body, { headers: h });
}
