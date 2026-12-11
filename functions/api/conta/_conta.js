// Contas dos ouvintes (Entrar com Google): só guarda as curtidas.
// Não guarda nome nem e-mail: a conta é um código derivado do identificador anônimo do Google.
export const GOOGLE_CLIENT_ID = '870341453826-bk5klphjodqme43mfissmnma604sl7pk.apps.googleusercontent.com';
const enc = new TextEncoder();
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

let gCerts = null, gAt = 0;
async function certsGoogle() {
  if (gCerts && Date.now() - gAt < 3600e3) return gCerts;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  gCerts = (await r.json()).keys || []; gAt = Date.now(); return gCerts;
}
// Confere o token do botão do Google e devolve o "sub" (identificador anônimo) ou null
export async function confereGoogle(tok, env) {
  try {
    const [h, p, s] = String(tok).split('.'), head = JSON.parse(new TextDecoder().decode(b64u(h))), pl = JSON.parse(new TextDecoder().decode(b64u(p)));
    const k = (await certsGoogle()).find(x => x.kid === head.kid); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), enc.encode(h + '.' + p))) return null;
    const cid = env.GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID;
    if (pl.aud !== cid || !['accounts.google.com', 'https://accounts.google.com'].includes(pl.iss) || pl.exp * 1000 < Date.now()) return null;
    return pl.sub ? String(pl.sub) : null;
  } catch (e) { return null; }
}

// Entrar com a Apple: identificador do serviço (Services ID) cadastrado no Apple Developer
export const APPLE_CLIENT_ID = 'art.lidomar.login';
let aCerts = null, aAt = 0;
async function certsApple() {
  if (aCerts && Date.now() - aAt < 3600e3) return aCerts;
  const r = await fetch('https://appleid.apple.com/auth/keys');
  aCerts = (await r.json()).keys || []; aAt = Date.now(); return aCerts;
}
// Confere o id_token da Apple (assinatura, emissor, público, validade e nonce) e devolve o "sub" ou null
export async function confereApple(tok, env, nonce) {
  try {
    const [h, p, s] = String(tok).split('.'), head = JSON.parse(new TextDecoder().decode(b64u(h))), pl = JSON.parse(new TextDecoder().decode(b64u(p)));
    const k = (await certsApple()).find(x => x.kid === head.kid); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), enc.encode(h + '.' + p))) return null;
    if (pl.iss !== 'https://appleid.apple.com' || pl.aud !== (env.APPLE_CLIENT_ID || APPLE_CLIENT_ID) || pl.exp * 1000 < Date.now()) return null;
    if (nonce && pl.nonce !== nonce) return null;
    return pl.sub ? String(pl.sub) : null;
  } catch (e) { return null; }
}

// Chave secreta das sessões: criada sozinha no R2 na primeira vez (fora da área pública)
let chave = null;
async function chaveSessao(env) {
  if (chave) return chave;
  let o = await env.MEDIA.get('conta/_chave'), raw;
  if (o) raw = await o.text(); else { raw = hex(crypto.getRandomValues(new Uint8Array(32))); await env.MEDIA.put('conta/_chave', raw); }
  chave = await crypto.subtle.importKey('raw', enc.encode(raw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return chave;
}
const assina = async (env, t) => hex(await crypto.subtle.sign('HMAC', await chaveSessao(env), enc.encode(t)));
export const idConta = async (env, sub) => (await assina(env, 'conta:' + sub)).slice(0, 40);

const DIAS = 365, NOME = 'lid_s';
export async function abreSessao(env, uid) {
  const exp = Math.floor(Date.now() / 1000) + DIAS * 86400, v = `${uid}.${exp}`, sig = await assina(env, v);
  return `${NOME}=${v}.${sig}; Path=/api/conta; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
export const fechaSessao = () => `${NOME}=; Path=/api/conta; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
export async function sessao(request, env) {
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)lid_s=([0-9a-f]{40})\.(\d+)\.([0-9a-f]{64})/);
  if (!m || +m[2] * 1000 < Date.now()) return null;
  return (await assina(env, `${m[1]}.${m[2]}`)) === m[3] ? m[1] : null;
}
export async function leConta(env, uid) { const o = await env.MEDIA.get(`conta/u/${uid}.json`); return o ? await o.json() : { curtidas: [] }; }
export const limpa = l => [...new Set((Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && x.length <= 120 && /^[\w.:-]+$/.test(x)))].slice(0, 5000);
export async function gravaConta(env, uid, curtidas) { const atual = await leConta(env, uid); const d = { ...atual, curtidas: limpa(curtidas), em: Date.now() }; /* preserva ouvidas e continuar */ await env.MEDIA.put(`conta/u/${uid}.json`, JSON.stringify(d), { httpMetadata: { contentType: 'application/json' } }); return d; }
