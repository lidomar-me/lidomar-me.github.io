import { json, dono } from '../../_lib.js';
// LIDOMAR PRESS · mensagens do formulário de imprensa (só o dono)
// GET: lista (mais novas primeiro) · GET ?csv=1: exporta CSV · POST {id, status}: marca como lida/respondida · DELETE ?id=: apaga
export async function onRequestGet({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  const lista = [];
  let cur;
  do {
    const r = await env.MEDIA.list({ prefix: 'imprensa/msg/', cursor: cur, limit: 1000 });
    for (const o of r.objects) { const v = await env.MEDIA.get(o.key); if (v) lista.push(await v.json()); }
    cur = r.truncated ? r.cursor : null;
  } while (cur && lista.length < 2000);
  lista.sort((a, b) => (b.quando || '').localeCompare(a.quando || ''));
  if (new URL(request.url).searchParams.get('csv')) {
    const cols = ['quando', 'status', 'nome', 'veiculo', 'pais', 'email', 'tel', 'obra', 'motivo', 'assunto', 'msg', 'lg', 'pagina', 'paisIp'];
    const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = '\ufeff' + [cols.join(';'), ...lista.map(m => cols.map(c => esc(m[c])).join(';'))].join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="imprensa-mensagens.csv"', 'cache-control': 'no-store' } });
  }
  return json(lista);
}

export async function onRequestPost({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  let d; try { d = await request.json(); } catch (e) { return json({ erro: 'JSON inválido' }, 400); }
  if (!/^[\w-]+$/.test(d.id || '')) return json({ erro: 'id' }, 400);
  const k = 'imprensa/msg/' + d.id + '.json', o = await env.MEDIA.get(k);
  if (!o) return json({ erro: 'não encontrada' }, 404);
  const m = await o.json(); m.status = ['nova', 'lida', 'respondida', 'arquivada'].includes(d.status) ? d.status : m.status;
  await env.MEDIA.put(k, JSON.stringify(m)); return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[\w-]+$/.test(id)) return json({ erro: 'id' }, 400);
  await env.MEDIA.delete('imprensa/msg/' + id + '.json'); return json({ ok: true });
}
