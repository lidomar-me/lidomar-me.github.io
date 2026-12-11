import { resp, catalogo } from '../_api.js';
export async function onRequestGet({ request, env, params }) {
  const c = await catalogo(env, request), a = c.vis.find(x => x.slug === params.slug);
  if (!a) return resp({ erro: 'álbum não encontrado' }, 404);
  return resp({ ...c.albRes(a), descricao: a.desc || null, links: (a.links || []).map(l => ({ nome: l[0], url: l[1] })), faixas: a.faixas.map(t => c.faixa(a, t)) });
}
