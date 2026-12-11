import { json } from '../../_lib.js';
import { sessao, leConta, gravaConta } from './_conta.js';
// GET: curtidas da conta (ou {conectado:false}); PUT {curtidas:[...]}: grava
export async function onRequestGet({ request, env }) {
  const uid = await sessao(request, env); if (!uid) return json({ conectado: false });
  return json({ conectado: true, marca: await marca(uid), ...(await leConta(env, uid)) });
}
export async function onRequestPut({ request, env }) {
  const uid = await sessao(request, env); if (!uid) return json({ conectado: false }, 401);
  let b; try { b = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  return json({ conectado: true, ...(await gravaConta(env, uid, b.curtidas)) });
}
// marca curta e anônima da conta (o aparelho sabe de qual conta são as músicas baixadas)
async function marca(uid) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('off:' + uid)); return [...new Uint8Array(h)].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join(''); }
