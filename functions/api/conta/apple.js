import { APPLE_CLIENT_ID, confereApple, idConta, abreSessao } from './_conta.js';
// Entrar com a Apple (redirecionamento): GET leva à Apple; a Apple devolve por POST aqui mesmo.
// Não pede nome nem e-mail (escopo vazio): a conta é só um código anônimo, como no Google.
const VOLTA = 'https://lidomar.art/api/conta/apple';
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const COOKIE = 'lid_ap';
const vai = (url, cookies = []) => { const h = new Headers({ location: url, 'cache-control': 'no-store' }); for (const c of cookies) h.append('set-cookie', c); return new Response(null, { status: 303, headers: h }); };
const limpa = `${COOKIE}=; Path=/api/conta/apple; Max-Age=0; HttpOnly; Secure; SameSite=None`;

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url), volta = /^#[\w-]{0,60}$/.test(u.searchParams.get('volta') || '') ? u.searchParams.get('volta') : '#curtidas';
  const state = hex(crypto.getRandomValues(new Uint8Array(16))), nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
  const q = new URLSearchParams({ client_id: env.APPLE_CLIENT_ID || APPLE_CLIENT_ID, redirect_uri: VOLTA, response_type: 'code id_token', response_mode: 'form_post', state, nonce });
  // o cookie precisa ir no POST que vem da Apple (outro site): SameSite=None
  return vai('https://appleid.apple.com/auth/authorize?' + q, [`${COOKIE}=${state}.${nonce}.${encodeURIComponent(volta)}; Path=/api/conta/apple; Max-Age=900; HttpOnly; Secure; SameSite=None`]);
}

export async function onRequestPost({ request, env }) {
  const m = (request.headers.get('cookie') || '').match(/(?:^|;\s*)lid_ap=([0-9a-f]{32})\.([0-9a-f]{32})\.([^;]*)/);
  const volta = m ? decodeURIComponent(m[3]) : '#curtidas';
  let f; try { f = await request.formData(); } catch (e) { return vai('/?entrou=erro' + volta, [limpa]); }
  if (f.get('error')) return vai('/?entrou=cancelado' + volta, [limpa]);
  if (!m || f.get('state') !== m[1]) return vai('/?entrou=erro' + volta, [limpa]);
  const sub = await confereApple(f.get('id_token'), env, m[2]);
  if (!sub) return vai('/?entrou=erro' + volta, [limpa]);
  const uid = await idConta(env, 'apple:' + sub);
  return vai('/?entrou=apple' + volta, [limpa, await abreSessao(env, uid)]);
}
