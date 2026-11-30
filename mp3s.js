/* Codificador MP3 contínuo (lamejs, LGPL): recebe blocos de áudio em sequência e devolve MP3 sem emendas.
   Um único codificador para a sessão inteira: não há silêncio nem salto entre os blocos. */
importScripts('vendor/lame.min.js');
let enc = null;
const i16 = f => { const a = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])); a[i] = x < 0 ? x * 0x8000 : x * 0x7FFF; } return a; };
onmessage = e => {
  const { id, L, R, novo, fim } = e.data;
  if (novo || !enc) enc = new lamejs.Mp3Encoder(2, 44100, 160);
  const out = [], l = i16(L), r = i16(R || L), B = 1152 * 20;
  for (let i = 0; i < l.length; i += B) { const b = enc.encodeBuffer(l.subarray(i, i + B), r.subarray(i, i + B)); if (b.length) out.push(b); }
  if (fim) { const f = enc.flush(); if (f.length) out.push(f); }
  let n = 0; for (const b of out) n += b.length;
  const u = new Uint8Array(n); let k = 0; for (const b of out) { u.set(b, k); k += b.length; }
  postMessage({ id, b: u }, [u.buffer]);
};
