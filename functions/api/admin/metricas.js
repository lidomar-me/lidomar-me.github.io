import { json, dono } from '../../_lib.js';
// GET: estatística de audição de todas as faixas (só o dono). Ouvintes aparecem por código anônimo.
export async function onRequestGet({ request, env }) {
  if (!await dono(request, env)) return json({ erro: 'restrito' }, 401);
  const faixas = {}; let cur;
  do {
    const l = await env.MEDIA.list({ prefix: 'metricas/f/', cursor: cur, limit: 1000 });
    await Promise.all(l.objects.map(async o => { const r = await env.MEDIA.get(o.key); if (r) faixas[o.key.slice(11, -5)] = await r.json(); }));
    cur = l.truncated ? l.cursor : null;
  } while (cur);
  return json({ faixas, em: Date.now() });
}
