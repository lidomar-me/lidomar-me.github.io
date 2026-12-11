import { resp, catalogo } from '../_api.js';
export async function onRequestGet({ request, env, params }) {
  const c = await catalogo(env, request), x = c.TR[decodeURIComponent(params.id)];
  if (!x) return resp({ erro: 'faixa não encontrada' }, 404);
  return resp(c.faixa(x[0], x[1]));
}
