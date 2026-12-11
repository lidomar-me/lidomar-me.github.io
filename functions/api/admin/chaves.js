import { json, dono } from '../../_lib.js';
import { limpaChaves } from '../v1/_api.js';
// Chaves da API pública (só o dono): GET lista, POST {nome} cria, DELETE ?chave= desativa
const ler = async env => { const o = await env.MEDIA.get('docs/api-chaves.json'); return o ? await o.json() : { chaves: [] }; };
const grava = (env, v) => env.MEDIA.put('docs/api-chaves.json', JSON.stringify(v), { httpMetadata: { contentType: 'application/json' } });
export async function onRequestGet({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  return json(await ler(env));
}
export async function onRequestPost({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  let v = {}; try { v = await request.json(); } catch (e) {}
  const nome = String(v.nome || '').trim().slice(0, 80); if (!nome) return json({ erro: 'informe o nome do site parceiro' }, 400);
  const b = crypto.getRandomValues(new Uint8Array(16)), chave = 'lid_' + [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  const d = await ler(env); d.chaves = d.chaves || []; d.chaves.push({ chave, nome, criada: new Date().toISOString(), ativa: true });
  await grava(env, d); limpaChaves(); return json({ chave, nome });
}
export async function onRequestDelete({ request, env }) {
  if (!(await dono(request, env))) return json({ erro: 'não autorizado' }, 401);
  const k = new URL(request.url).searchParams.get('chave'), d = await ler(env);
  const c = (d.chaves || []).find(x => x.chave === k); if (!c) return json({ erro: 'chave não encontrada' }, 404);
  c.ativa = false; c.desativada = new Date().toISOString(); await grava(env, d); limpaChaves(); return json({ ok: true });
}
