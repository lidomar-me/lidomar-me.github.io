import { json } from '../../_lib.js';
import { sessao, leConta, gravaConta } from './_conta.js';
// GET: curtidas da conta (ou {conectado:false}); PUT {curtidas:[...]}: grava
export async function onRequestGet({ request, env }) {
  const uid = await sessao(request, env); if (!uid) return json({ conectado: false });
  return json({ conectado: true, ...(await leConta(env, uid)) });
}
export async function onRequestPut({ request, env }) {
  const uid = await sessao(request, env); if (!uid) return json({ conectado: false }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  return json({ conectado: true, ...(await gravaConta(env, uid, b.curtidas)) });
}
