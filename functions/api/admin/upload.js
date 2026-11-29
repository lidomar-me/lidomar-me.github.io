import { json, dono } from '../../_lib.js';
const TIPOS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3' };
// Envio de capas, imagens e MP3 para o R2. Devolve { id } usado em /_blob/<id>
export async function onRequestPost({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  const tipo = (request.headers.get('content-type') || '').split(';')[0].trim();
  if (!TIPOS[tipo]) return json({ erro: 'tipo de arquivo não aceito: ' + tipo }, 415);
  const tam = +request.headers.get('content-length') || 0;
  if (tam > 25 * 1024 * 1024) return json({ erro: 'arquivo acima de 25 MB' }, 413);
  const id = crypto.randomUUID().replace(/-/g, '') + '.' + TIPOS[tipo];
  await env.MEDIA.put('b/' + id, request.body, { httpMetadata: { contentType: tipo, cacheControl: 'public, max-age=31536000, immutable' } });
  return json({ id });
}
