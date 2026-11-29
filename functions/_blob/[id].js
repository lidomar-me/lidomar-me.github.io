import { serveR2 } from '../_lib.js';
// Arquivos enviados pelo painel (capas, galeria, MP3)
export async function onRequest({ request, params, env }) {
  if (!/^[\w.-]+$/.test(params.id)) return new Response('Não encontrado', { status: 404 });
  return serveR2(request, env, 'b/' + params.id);
}
