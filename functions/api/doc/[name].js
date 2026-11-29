import { DOCS, json } from '../../_lib.js';
// Leitura pública dos documentos do site (galeria, destaque, singles, álbuns)
export async function onRequestGet({ params, env }) {
  if (!DOCS.includes(params.name)) return json({ erro: 'documento desconhecido' }, 404);
  const o = await env.MEDIA.get('docs/' + params.name + '.json');
  return o ? new Response(o.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' } }) : json(null);
}
