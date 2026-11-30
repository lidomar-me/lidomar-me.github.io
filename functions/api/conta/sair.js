import { json } from '../../_lib.js';
import { fechaSessao } from './_conta.js';
export async function onRequestPost() { return json({ conectado: false }, 200, { 'set-cookie': fechaSessao() }); }
