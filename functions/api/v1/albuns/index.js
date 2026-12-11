import { resp, catalogo } from '../_api.js';
export async function onRequestGet({ request, env }) {
  const c = await catalogo(env, request), st = new URL(request.url).searchParams.get('status');
  return resp({ albuns: c.vis.filter(a => !st || a.status === st).map(c.albRes) });
}
