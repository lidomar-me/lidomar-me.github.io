import { json } from '../../_lib.js';
import { confereGoogle, idConta, abreSessao, leConta, gravaConta } from './_conta.js';
// POST {credential, curtidas}: confere o token do Google, junta as curtidas do aparelho com as da conta
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  const sub = await confereGoogle(b.credential, env); if (!sub) return json({ erro: 'Não foi possível confirmar a conta Google.' }, 401);
  const uid = await idConta(env, sub), atual = await leConta(env, uid);
  const d = await gravaConta(env, uid, [...(atual.curtidas || []), ...((Array.isArray(b.curtidas) && b.curtidas) || [])]);
  return json({ conectado: true, ...d }, 200, { 'set-cookie': await abreSessao(env, uid) });
}
