import { resp, catalogo } from './_api.js';
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export async function onRequestGet({ request, env }) {
  const q = norm(new URL(request.url).searchParams.get('q')).trim();
  if (q.length < 2) return resp({ erro: 'use ?q= com pelo menos 2 letras' }, 400);
  const c = await catalogo(env, request);
  const albuns = c.vis.filter(a => norm(a.titulo).includes(q)).map(c.albRes);
  const faixas = Object.values(c.TR).filter(([a, t]) => norm(t.title).includes(q)).slice(0, 50).map(([a, t]) => c.faixa(a, t));
  return resp({ albuns, faixas });
}
