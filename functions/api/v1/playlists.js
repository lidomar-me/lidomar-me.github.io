import { resp, catalogo } from './_api.js';
export async function onRequestGet({ request, env }) {
  const c = await catalogo(env, request);
  return resp({ playlists: c.playlists.map(p => ({ ...p, faixas: p.faixas.map(id => c.faixa(...c.TR[id])) })) });
}
