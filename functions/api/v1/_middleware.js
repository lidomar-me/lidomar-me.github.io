import { CORS, resp, chaveValida } from './_api.js';
// Toda a API v1: CORS aberto e chave obrigatória (menos na página de apresentação /api/v1)
export async function onRequest(ctx) {
  const { request, env } = ctx, url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET') return resp({ erro: 'só leitura (GET)' }, 405);
  if (/^\/api\/v1\/?$/.test(url.pathname)) return ctx.next();
  const k = request.headers.get('x-api-key') || url.searchParams.get('chave');
  if (!k) return resp({ erro: 'chave da API ausente: envie no cabeçalho X-API-Key ou em ?chave=' }, 401);
  if (!(await chaveValida(env, k))) return resp({ erro: 'chave da API inválida ou desativada' }, 403);
  try { return await ctx.next(); } catch (e) { return resp({ erro: 'falha interna' }, 500); }
}
