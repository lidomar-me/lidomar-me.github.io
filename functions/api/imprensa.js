import { json } from '../_lib.js';
// LIDOMAR PRESS · recebe o formulário de imprensa e guarda no R2 em imprensa/msg/
// Proteções: campo isca (site), tempo mínimo de preenchimento, limite por IP e Turnstile quando TURNSTILE_SECRET existir.
const CAMPOS = { nome: 120, veiculo: 160, pais: 80, email: 160, tel: 40, obra: 60, motivo: 4, assunto: 160, msg: 5000, lg: 4, pagina: 120 };

export async function onRequestGet({ env }) {
  return json({ turnstile: env.TURNSTILE_SITEKEY && env.TURNSTILE_SECRET ? env.TURNSTILE_SITEKEY : null });
}

export async function onRequestPost({ request, env }) {
  let d; try { d = await request.json(); } catch (e) { return json({ erro: 'JSON inválido' }, 400); }
  if (d.site) return json({ ok: true }); // isca: robôs preenchem, pessoas não veem
  if (!(+d.t > 4000)) return json({ erro: 'rápido demais' }, 429);
  const ip = request.headers.get('cf-connecting-ip') || '0';
  if (env.TURNSTILE_SECRET) {
    const fd = new FormData(); fd.append('secret', env.TURNSTILE_SECRET); fd.append('response', d['cf-turnstile-response'] || ''); fd.append('remoteip', ip);
    const r = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd })).json();
    if (!r.success) return json({ erro: 'verificação' }, 403);
  }
  const m = {};
  for (const [k, max] of Object.entries(CAMPOS)) m[k] = String(d[k] ?? '').trim().slice(0, max);
  if (!m.nome || !m.veiculo || !m.pais || !m.assunto || !m.msg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)) return json({ erro: 'campos' }, 400);
  // limite: 5 mensagens por IP a cada hora
  const h = new Date().toISOString().slice(0, 13), ipk = 'imprensa/limite/' + h + '/' + (await hash(ip)).slice(0, 16);
  const o = await env.MEDIA.get(ipk); const n = o ? +(await o.text()) : 0;
  if (n >= 5) return json({ erro: 'limite' }, 429);
  await env.MEDIA.put(ipk, String(n + 1));
  const quando = new Date().toISOString(), id = quando.replace(/[-:.TZ]/g, '').slice(0, 14) + '-' + crypto.randomUUID().slice(0, 8);
  const pais = request.cf?.country || '';
  await env.MEDIA.put('imprensa/msg/' + id + '.json', JSON.stringify({ id, quando, ...m, paisIp: pais, status: 'nova' }), { httpMetadata: { contentType: 'application/json' } });
  return json({ ok: true, id });
}

async function hash(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
