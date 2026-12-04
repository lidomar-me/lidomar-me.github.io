import { json } from '../../_lib.js';
import { sessao, leConta } from './_conta.js';
// Estatística de audição, sem dados pessoais.
// POST {id, seg, dur, pos, d}: uma audição de uma faixa (segundos realmente ouvidos).
// Quem ouviu é só um código: o da conta Google (anônimo) ou um código aleatório do aparelho.
const okId = x => typeof x === 'string' && x.length <= 120 && /^[\w.:-]+$/.test(x);
const num = (x, max) => { x = +x; return isFinite(x) && x >= 0 ? Math.min(x, max) : 0; };

export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch (e) { return json({ erro: 'json' }, 400); }
  if (!okId(b.id)) return json({ erro: 'id' }, 400);
  const seg = num(b.seg, 3600), dur = num(b.dur, 3600), pos = num(b.pos, 3600);
  const uid = await sessao(request, env);
  const dev = typeof b.d === 'string' && /^[0-9a-f]{16,32}$/.test(b.d) ? b.d : null;
  const quem = uid ? 'c:' + uid.slice(0, 16) : dev ? 'a:' + dev.slice(0, 16) : null;
  const conta = uid ? await leConta(env, uid) : null;

  if (seg >= 5) {   // a partir de 5 s conta como audição
    const k = `metricas/f/${b.id}.json`, o = await env.MEDIA.get(k);
    const m = o ? await o.json() : { plays: 0, comp: 0, seg: 0, dur: 0, ouv: {} };
    const pct = dur ? Math.min(1, seg / dur) : 0;
    m.plays++; m.seg = Math.round(m.seg + seg); if (dur) m.dur = Math.round(dur); if (pct >= 0.9) m.comp++;
    if (quem) {
      const q = m.ouv[quem] || (m.ouv[quem] = { n: 0, seg: 0, max: 0 });
      q.n++; q.seg = Math.round(q.seg + seg); q.max = Math.max(q.max, Math.round(pct * 100)); q.ult = Date.now(); q.conta = !!uid;
    }
    await env.MEDIA.put(k, JSON.stringify(m), { httpMetadata: { contentType: 'application/json' } });
  }
  if (conta) {   // na conta: mais ouvidas e "continuar de onde parou"
    const ou = conta.ouvidas || (conta.ouvidas = {});
    if (seg >= 5) { const x = ou[b.id] || (ou[b.id] = { n: 0, seg: 0 }); x.n++; x.seg = Math.round(x.seg + seg); x.ult = Date.now(); }
    if (dur && pos < dur - 8) conta.continua = { id: b.id, pos: Math.round(pos), em: Date.now() };
    else if (conta.continua && conta.continua.id === b.id) delete conta.continua;
    const ids = Object.keys(ou); if (ids.length > 600) ids.sort((a, c) => (ou[a].ult || 0) - (ou[c].ult || 0)).slice(0, ids.length - 600).forEach(i => delete ou[i]);
    await env.MEDIA.put(`conta/u/${uid}.json`, JSON.stringify(conta), { httpMetadata: { contentType: 'application/json' } });
  }
  return json({ ok: true });
}
