import { json, dono } from '../../_lib.js';
export async function onRequestGet({ request, env }) {
  const e = await dono(request, env);
  return e ? json({ admin: true, email: e }) : json({ admin: false }, 401);
}
