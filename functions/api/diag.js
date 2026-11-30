import { json } from '../_lib.js';
// Diagnóstico anônimo do player (só o aparelho/navegador e a mensagem técnica; nada pessoal). Guarda os últimos 40.
export async function onRequestPost({ request, env }) {
  let v; try { v = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  const item = { quando: new Date().toISOString(), nav: String(request.headers.get('user-agent') || '').slice(0, 200), onde: String(v.onde || '').slice(0, 60), msg: String(v.msg || '').slice(0, 4000) };
  const o = await env.MEDIA.get('docs/diag.json'); const L = o ? await o.json() : [];
  L.unshift(item); await env.MEDIA.put('docs/diag.json', JSON.stringify(L.slice(0, 40)), { httpMetadata: { contentType: 'application/json' } });
  return json({ ok: true });
}
