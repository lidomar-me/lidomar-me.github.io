import { DOCS, json, dono } from '../../../_lib.js';
// Gravação dos documentos: só o dono, autenticado pelo Cloudflare Access
export async function onRequestPut({ request, params, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  if (!DOCS.includes(params.name)) return json({ erro: 'documento desconhecido' }, 404);
  const txt = await request.text();
  if (txt.length > 2_000_000) return json({ erro: 'documento grande demais' }, 413);
  let v; try { v = JSON.parse(txt); } catch (e) { return json({ erro: 'JSON inválido' }, 400); }
  const k = 'docs/' + params.name + '.json', ant = await env.MEDIA.get(k);
  if (ant) await env.MEDIA.put('docs/historico/' + params.name + '-' + Date.now() + '.json', ant.body);
  await env.MEDIA.put(k, JSON.stringify(v), { httpMetadata: { contentType: 'application/json' } });
  return json({ ok: true });
}
