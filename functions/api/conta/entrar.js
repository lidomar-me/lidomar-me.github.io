import { json } from '../../_lib.js';
import { confereGoogle, idConta, abreSessao, leConta, gravaConta } from './_conta.js';
// POST {credential, curtidas}: confere o token do Google, junta as curtidas do aparelho com as da conta
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  const sub = await confereGoogle(b.credential, env); if (!sub) return json({ erro: 'Não foi possível confirmar a conta Google.' }, 401);
  const uid = await idConta(env, sub), atual = await leConta(env, uid);
  const d = await gravaConta(env, uid, [...(atual.curtidas || []), ...((Array.isArray(b.curtidas) && b.curtidas) || [])]);
  return json({ conectado: true, marca: await marca(uid), ...d }, 200, { 'set-cookie': await abreSessao(env, uid) });
}
// marca curta e anônima da conta (o aparelho sabe de qual conta são as músicas baixadas)
async function marca(uid) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('off:' + uid)); return [...new Uint8Array(h)].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join(''); }
