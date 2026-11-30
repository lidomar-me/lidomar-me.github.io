import { json, dono } from '../../_lib.js';
// Guarda os últimos erros do painel (para diagnóstico)
export async function onRequestPost({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  let v; try { v = await request.json(); } catch (e) { return json({ erro: 'JSON inválido' }, 400); }
  const o = await env.MEDIA.get('docs/erros.json'); const lista = o ? await o.json() : [];
  lista.unshift(v); await env.MEDIA.put('docs/erros.json', JSON.stringify(lista.slice(0, 30)));
  return json({ ok: true });
}
