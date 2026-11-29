/* Converte áudio para MP3 de 96 kbps no navegador (lamejs, LGPL) */
importScripts('vendor/lame.min.js');
onmessage = e => {
  const { L, R, rate, kbps } = e.data, enc = new lamejs.Mp3Encoder(R ? 2 : 1, rate, kbps || 96), out = [];
  const i16 = f => { const a = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])); a[i] = x < 0 ? x * 0x8000 : x * 0x7FFF; } return a; };
  const l = i16(L), r = R ? i16(R) : null, B = 1152 * 20;
  for (let i = 0; i < l.length; i += B) {
    const b = r ? enc.encodeBuffer(l.subarray(i, i + B), r.subarray(i, i + B)) : enc.encodeBuffer(l.subarray(i, i + B));
    if (b.length) out.push(b);
    if ((i / B) % 40 === 0) postMessage({ p: i / l.length });
  }
  const f = enc.flush(); if (f.length) out.push(f);
  postMessage({ fim: new Blob(out, { type: 'audio/mpeg' }) });
};
