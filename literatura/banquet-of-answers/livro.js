/* The Banquet of Answers · edição em inglês (20/12/2026), cópia do livro.js de O Banquete das Respostas.
   Só mudam os textos da tela (inglês), a memória (outra chave) e as faixas (álbum 36, Brilliant Answers).
   Folhear com StPageFlip (/vendor), uma página em pé por tela no celular, duas no computador.
   No celular, a página que não cabe vira mais telas, sempre cortada entre blocos (nunca no meio de uma fala).
   Nenhum som antes do primeiro toque. Toda nota e todo ruído têm legenda. Sons que ainda não chegaram (lote 2):
   o gesto acontece em silêncio e mostra a legenda.
   Memória da leitura só neste aparelho (localStorage): tiras, palco, mandala, mão e ossos. O nome de M4 nunca é salvo. */
(function () {
document.body.classList.remove('sem-js');
const D = window.BANQUETE;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const K = 'banquet-en-';   // memória separada da do livro em português
const lerJ = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CFG = Object.assign({ som: false, mov: !REDUZ, gestos: true }, lerJ('cfg', {}));
let escolheuSom = 'som' in (lerJ('cfg', {}) || {});
const salvaCfg = () => gravar('cfg', CFG);
const lidos = new Set(lerJ('lidos', [])), ossos = new Set(lerJ('ossos', [])), gestosFeitos = new Set(lerJ('gestos', []));
let nomeLeitor = '';   // G23: só na tela, nunca salvo nem enviado
const SONS = new Set(D.sons);

/* ---------------- legenda ---------------- */
const leg = $('#legenda'); let tLeg;
function legenda(t, ms = 2600) { if (!t) return; leg.textContent = t; leg.classList.add('on'); clearTimeout(tLeg); tLeg = setTimeout(() => leg.classList.remove('on'), ms); }

/* ---------------- som (Web Audio) ---------------- */
let AC = null; const BUF = {}; let atual = null, refraoTocando = null, voltaPara = null, albumModo = false;
const faixaAu = new Audio(); faixaAu.preload = 'none'; let faixaN = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function ctx() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function destrava() { const c = ctx(); if (!c) return; if (c.state !== 'running') c.resume().catch(() => {});
  try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {} }
['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, () => { if (CFG.som && (!AC || AC.state !== 'running')) destrava(); }, { capture: true, passive: true }));
function buffer(f) {
  // arquivo que ainda não chegou: o servidor pode responder com a página do site (200), por isso o tipo é conferido
  if (!BUF[f]) BUF[f] = fetch('sons/' + f + '.mp3').then(r => { const t = r.headers.get('content-type') || ''; if (!r.ok || /html/.test(t)) throw new Error('sem arquivo'); return r.arrayBuffer(); })
    .then(b => new Promise((ok, erro) => { const pr = ctx().decodeAudioData(b, ok, erro); if (pr && pr.catch) pr.catch(() => {}); }));
  return BUF[f];
}
const existe = f => SONS.has(f);
function para(fade = .4) {
  if (!atual) return; const a = atual; atual = null;
  try { const t = AC.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + fade); a.stop(t + fade + .05); } catch (e) {}
  if (a.fim) a.fim();
}
function nodo(vol) { const g = AC.createGain(); g.gain.value = vol; g.connect(AC.destination); return g; }
// arquivo do álbum; se ainda não chegou (lote 2), fica em silêncio e mostra a legenda
async function toca(f, vol, txt, o = {}) {
  legenda(txt, o.ms);
  if (!CFG.som || !ctx() || faixaToca()) return null;
  if (!o.junto) para(.4);
  const meu = { fim: o.fim }; if (!o.junto) atual = meu;
  let b; try { b = await buffer(f); } catch (e) { if (atual === meu) atual = null; if (o.fim) o.fim(); return null; }
  if (!o.junto && atual !== meu) return null;
  let s = AC.createBufferSource();
  if (o.inverte) { const r = AC.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(Array.from(b.getChannelData(c)).reverse()); s.buffer = r; } else s.buffer = b;
  if (o.taxa) s.playbackRate.value = o.taxa;
  const g = nodo(0); s.connect(g); const t = AC.currentTime, ini = o.ini || 0, dur = o.dur || (b.duration - ini);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04);
  if (o.dur) { g.gain.setValueAtTime(vol, t + Math.max(.05, dur - .35)); g.gain.linearRampToValueAtTime(0, t + dur); }
  s.start(t, ini, o.dur ? dur + .05 : undefined); meu.g = g; meu.stop = w => s.stop(w);
  s.onended = () => { if (atual === meu) { atual = null; } if (o.fim) o.fim(); };
  return meu;
}
// ruídos feitos em código (sem arquivo): sopro, cinzel, tesoura, folhas, chiado do rádio, tim-tim, osso
function ruido(seg, rosa) {
  const n = Math.max(1, AC.sampleRate * seg | 0), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let x = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; x = rosa ? .97 * x + .03 * w * 6 : w; d[i] = rosa ? x : w; }
  return b;
}
function sint(txt, monta, ms) {
  if (txt) legenda(txt, ms || 1800);
  if (!CFG.som || !ctx() || faixaToca()) return;
  const g = nodo(1); try { monta(g, AC.currentTime); } catch (e) {}
}
const RU = {
  sopro: (txt = '(wind)') => sint(txt, (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(.5); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .12); g.gain.linearRampToValueAtTime(0, t + .45); s.connect(f).connect(g); s.start(t); }),
  cinzel: () => sint('', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(.05); const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500 + Math.random() * 2500;
    g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .04); s.connect(f).connect(g); s.start(t); }),
  tesoura: () => sint('(scissors)', (g, t) => { [0, .07].forEach(d => { const s = AC.createBufferSource(); s.buffer = ruido(.03); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; const gg = AC.createGain();
    gg.gain.setValueAtTime(.6, t + d); gg.gain.exponentialRampToValueAtTime(.001, t + d + .03); s.connect(f).connect(gg).connect(g); s.start(t + d); }); }, 1200),
  folhas: () => sint('(sketch pages turning)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(1.4, true); const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); for (let i = 0; i < 6; i++) { g.gain.linearRampToValueAtTime(.25, t + i * .22 + .05); g.gain.linearRampToValueAtTime(.02, t + i * .22 + .18); } s.connect(f).connect(g); s.start(t); }),
  chiado: v => sint('', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(.25); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = .5;
    g.gain.setValueAtTime(.18 * v, t); g.gain.linearRampToValueAtTime(0, t + .24); s.connect(f).connect(g); s.start(t); }),
  timtim: (k = 0) => sint('(clink)', (g, t) => { const d = 1 + (k % 5) * .03; [2400, 3100, 4800].forEach((fq, i) => { const o = AC.createOscillator(), gg = AC.createGain(); o.frequency.value = fq * d;
    gg.gain.setValueAtTime(.12 / (i + 1), t); gg.gain.exponentialRampToValueAtTime(.0001, t + 1.2); o.connect(gg).connect(g); o.start(t); o.stop(t + 1.25); }); }, 1000),
  osso: () => sint('', (g, t) => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(380, t + .08);
    gg.gain.setValueAtTime(.35, t); gg.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(gg).connect(g); o.start(t); o.stop(t + .14); }),
  projetor: () => sint('(the projector)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(1.6); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 18; lg.gain.value = .08;
    g.gain.setValueAtTime(.12, t); g.gain.linearRampToValueAtTime(0, t + 1.6); l.connect(lg).connect(g.gain); s.connect(f).connect(g); s.start(t); l.start(t); l.stop(t + 1.6); }),
  rangido: () => sint('(the string creaks)', (g, t) => { const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700 + Math.random() * 300, t); o.frequency.linearRampToValueAtTime(520, t + .2);
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; gg.gain.setValueAtTime(.08, t); gg.gain.linearRampToValueAtTime(0, t + .2); o.connect(f).connect(gg).connect(g); o.start(t); o.stop(t + .22); }, 900)
};
// as notas da flauta de osso (uma nota limpa de 35.02, afinada para cada altura)
const FL = { 'ré': 'flauta-re', 'fá': 'flauta-fa', 'fá#': 'flauta-fas', 'sol': 'flauta-sol', 'lá': 'flauta-la', 'ré2': 'flauta-re-agudo' };
function notaFl(n, vol = .9) { return toca(FL[n], vol, '', { junto: true, dur: 1.4, ms: 1 }); }
const NOTA = { 'ré': 'D', 'fá': 'F', 'fá#': 'F♯', 'sol': 'G', 'lá': 'A', 'ré2': 'D' };
function frase(notas, txt, passo = 480, el) {
  legenda(txt || '(' + notas.map(n => NOTA[n] || n).join(' · ') + ')', notas.length * passo + 1200);
  notas.forEach((n, i) => setTimeout(() => { if (CFG.som && ctx()) notaFl(n); if (el) { $$('.nota', el).forEach(x => x.classList.toggle('soa', +x.dataset.i === i)); } }, i * passo));
  if (el) setTimeout(() => $$('.nota', el).forEach(x => x.classList.remove('soa')), notas.length * passo + 600);
}

/* ---------------- botão de som e ajustes ---------------- */
const btSom = $('#bt-som');
function aplicaSom() { btSom.setAttribute('aria-pressed', CFG.som); btSom.lastChild.textContent = CFG.som ? 'Sound' : 'Sound off'; if (!CFG.som) { para(.2); refraoBt(false); if (faixaN) faixaAu.pause(); } }
function ligaSom(on) { CFG.som = on; escolheuSom = true; salvaCfg(); aplicaSom(); if (on) ctx(); }
btSom.onclick = () => ligaSom(!CFG.som);
addEventListener('pointerdown', e => { if (!escolheuSom && !e.target.closest('#bt-som,#bt-cfg,#cfg,#sair')) { CFG.som = true; escolheuSom = true; salvaCfg(); aplicaSom(); ctx(); } }, { capture: true });
const cfg = $('#cfg');
$('#bt-cfg').onclick = () => { $$('[data-cfg]', cfg).forEach(i => i.checked = !!CFG[i.dataset.cfg]); cfg.hidden = false; $('#bt-cfg').setAttribute('aria-expanded', 'true'); };
const fechaCfg = () => { cfg.hidden = true; $('#bt-cfg').setAttribute('aria-expanded', 'false'); };
$('#cfg-ok').onclick = fechaCfg; cfg.addEventListener('click', e => { if (e.target === cfg) fechaCfg(); });
$$('[data-cfg]', cfg).forEach(i => i.onchange = () => {
  const k = i.dataset.cfg; CFG[k] = i.checked; if (k === 'som') escolheuSom = true; salvaCfg();
  if (k === 'som') aplicaSom(); if (k === 'mov') { aplicaMov(); monta(); } if (k === 'gestos') aplicaGestos();
});
function aplicaMov() { document.body.classList.toggle('sem-mov', !CFG.mov); }
aplicaMov(); aplicaSom();

/* ---------------- a luz da hora (G9b): só o mosaico de Monet e a borda das páginas da Cena 4 seguem o relógio do leitor ---------------- */
function luzDaHora() { const h = new Date().getHours(); return h >= 5 && h < 10 ? ['#f2b6c4', 'manhã'] : h >= 10 && h < 15 ? ['#f3e2a8', 'meio-dia'] : h >= 15 && h < 19 ? ['#e8ab45', 'fim de tarde'] : ['#6a5fb5', 'noite']; }
const PALETA_HORA = { 'manhã': ['#f2b6c4', '#f6d6c8', '#b9c8e8', '#e8c8d8', '#f8e6d0', '#c8b0d8'], 'meio-dia': ['#f6edc8', '#fff8e0', '#c8dce8', '#e8e0b0', '#f0f0e8', '#d8c890'], 'fim de tarde': ['#e8ab45', '#f0c060', '#c86a3a', '#f2d08a', '#b8743a', '#e89a6a'], 'noite': ['#4a4a9a', '#6a5fb5', '#2c3a78', '#8a7ac8', '#3a5a9a', '#a08ad8'] };

/* ---------------- páginas lógicas ---------------- */
const fonte = $('#fonte');
const LPS = $$('.lp', fonte).map(s => ({ s, id: s.id, parte: s.dataset.parte, cena: s.dataset.cena || null, luz: s.dataset.luz || null, tit: s.dataset.tit || '', fichas: (s.dataset.fichas || '').split(',').filter(Boolean), esc: s.classList.contains('escondida'), cls: s.className, blocos: [...s.children] }));
let telas = [], primeira = {}, livro = null, W = 0, H = 0;
const m6Liberada = () => ossos.size >= D.ossos.length;

function tamanho() {
  const r = $('#palco').getBoundingClientRect();
  let h = Math.floor(r.height), w = Math.floor(h / 1.5);
  const duplo = r.width >= w * 2 + 16 && r.width > 760;
  if (!duplo) { w = Math.floor(Math.min(r.width, h / 1.25)); if (h > w * 2.15) h = Math.floor(w * 2.15); }   // no celular a página ocupa a altura toda: o rodapé fica embaixo
  return [w, h];
}
function novaTela(lp, cont) {
  const page = document.createElement('div'); page.className = 'page'; page.style.width = W + 'px'; page.style.height = H + 'px';
  const pg = document.createElement('div');
  pg.className = 'pg p-' + lp.parte + (lp.parte === 'capa' ? ' capa sem-rod' : '') + (lp.luz ? ' l-' + lp.luz : '') + (cont ? ' cont' : '') + (/\bescura\b/.test(lp.cls) ? ' escura' : '') + (/\bnotas\b/.test(lp.cls) ? ' notas' : '') + (/\bcartoes\b/.test(lp.cls) ? ' cartoes' : '');
  pg.dataset.lp = lp.id;
  if (lp.cena === 'cena4') pg.style.setProperty('--luz', luzDaHora()[0]);   // G9b
  if (lp.parte !== 'capa') pg.insertAdjacentHTML('beforeend', `<div class="banda"><span>The Banquet of Answers</span><span>${lp.tit}</span></div>`);
  const pc = document.createElement('div'); pc.className = 'pc'; pg.appendChild(pc);
  if (lp.parte !== 'capa') pg.insertAdjacentHTML('beforeend', LP.rodape({ sumario: '☰ Menu', notas: '✎ Notes', ant: 'Previous page', pro: 'Next page', irSumario: 'cardapio', irNotas: 'notas-1' }));
  page.appendChild(pg); return page;
}
const passa = pc => pc.scrollHeight > pc.clientHeight + 1;
// corta um bloco que não cabe: o que couber fica nesta tela e a continuação (cópia) vai para a próxima.
// Parágrafo: entre frases; se nenhuma frase couber, entre vírgulas; por último, entre palavras (pelo menos 2 linhas ficam).
// Caixa de texto (div, lista, citação): entre os parágrafos/itens de dentro, descendo nos níveis se for preciso.
// Nunca corta blocos interativos. O bloco original fica guardado fora das telas, para repaginar noutro tamanho.
const INL = /^(EM|I|B|STRONG|SPAN|BR|SMALL|SUP|SUB|CITE|Q|ABBR)$/, BLOQ = /^(DIV|UL|OL|LI|BLOCKQUOTE|SECTION|DL|DD|DT)$/;
const VIVO = 'button,input,textarea,select,canvas,video,audio,iframe,svg,a,[data-ir],[id],.g-area,.gesto,.graos,.gezer,.roda';
const comData = el => [...el.attributes].some(x => x.name.startsWith('data-'));
function cortaP(pc, b) {
  if (b.tagName !== 'P' || b.id || b.classList.contains('kn') || comData(b) || [...b.children].some(e => !INL.test(e.tagName))) return null;
  const nos = [...b.childNodes], lh = parseFloat(getComputedStyle(b).lineHeight) || 30, pai = b.parentNode;
  const monta2 = ([i, o]) => { const a = b.cloneNode(false), z = b.cloneNode(false);
    nos.forEach((n, j) => { if (j < i) a.appendChild(n.cloneNode(true)); else if (j > i) z.appendChild(n.cloneNode(true));
      else { a.appendChild(document.createTextNode(n.data.slice(0, o).replace(/\s+$/, ''))); z.appendChild(document.createTextNode(n.data.slice(o))); } });
    return [a, z]; };
  const cabe = c => { const [a] = monta2(c); pai.replaceChild(a, b); const ok = !passa(pc) && a.getBoundingClientRect().height >= lh * 2 - 1; pai.replaceChild(b, a); return ok; };
  for (const re of [/[.!?…;:]["”»’)]?\s+/g, /[,—–]\s+/g, /\s+/g]) {
    const cortes = [];
    nos.forEach((n, i) => { if (n.nodeType !== 3) return; re.lastIndex = 0; let m; while ((m = re.exec(n.data))) if (m.index + m[0].length < n.data.length) cortes.push([i, m.index + m[0].length]); });
    let lo = 0, hi = cortes.length - 1, melhor = -1;   // busca binária: o maior corte que ainda cabe
    while (lo <= hi) { const k = (lo + hi) >> 1; if (cabe(cortes[k])) { melhor = k; lo = k + 1; } else hi = k - 1; }
    if (melhor >= 0) { const [a, z] = monta2(cortes[melhor]); pai.replaceChild(a, b); a.classList.add('corte-a'); z.classList.add('corte-z'); return z; }
  }
  return null;
}
function apara(pc, no) {   // "no" está dentro da tela: tira do fim o que não cabe e devolve a continuação
  if ([...no.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return null;
  const fs = [...no.children]; if (!fs.length) return null;
  const tira = k => { const fora = fs.slice(k); fora.forEach(f => f.remove()); return fora; };
  const volta = fora => fora.forEach(f => no.appendChild(f));
  let lo = 1, hi = fs.length - 1, melhor = 0;
  while (lo <= hi) { const k = (lo + hi) >> 1; const fora = tira(k); const ok = !passa(pc); volta(fora); if (ok) { melhor = k; lo = k + 1; } else hi = k - 1; }
  if (melhor && fs[melhor - 1].classList.contains('kn')) melhor--;   // título não fica sozinho no pé da tela
  if (melhor) { const fora = tira(melhor); const z = no.cloneNode(false); fora.forEach(f => z.appendChild(f)); return z; }
  const fora = tira(1), f0 = fs[0];   // nem o primeiro de dentro cabe sozinho: corta dentro dele
  const z0 = f0.tagName === 'P' ? cortaP(pc, f0) : BLOQ.test(f0.tagName) ? apara(pc, f0) : null;
  if (!z0) { volta(fora); return null; }
  if (z0.tagName !== 'P') { z0.classList.add('corte-z'); f0.classList.add('corte-a'); }
  const z = no.cloneNode(false); z.appendChild(z0); fora.forEach(f => z.appendChild(f)); return z;
}
function parte(pc, b) {
  if (b.id || b.classList.contains('kn') || comData(b)) return null;
  if (b.tagName === 'P') return cortaP(pc, b);
  if (!BLOQ.test(b.tagName) || b.matches(VIVO) || b.querySelector(VIVO)) return null;
  const a = b.cloneNode(true); pc.replaceChild(a, b);
  const z = apara(pc, a);
  if (z) { a.classList.add('corte-a'); z.classList.add('corte-z'); return z; }
  pc.replaceChild(b, a); return null;
}
function paginar() {
  LPS.forEach(l => l.blocos.forEach(b => l.s.appendChild(b)));
  $$('.il.menor').forEach(f => f.classList.remove('menor'));
  const med = document.createElement('div'); med.className = 'medidor'; document.body.appendChild(med);
  telas = []; primeira = {};
  $$('[data-pn]').forEach(el => { el.textContent = '000'; });   // reserva o lugar do número (preenchido no fim)
  const guarda = document.createDocumentFragment();
  for (const lp of LPS) {
    if (lp.esc && !m6Liberada()) continue;
    if (med.firstChild) guarda.appendChild(med.firstChild);
    let page = novaTela(lp, false); med.appendChild(page); let pc = $('.pc', page);
    primeira[lp.id] = telas.length; telas.push({ page, lp });
    if (lp.parte === 'capa' || lp.parte === 'abertura') { lp.blocos.forEach(b => pc.appendChild(b)); if (passa(pc)) page.firstChild.classList.add('rola'); continue; }
    const fila = [...lp.blocos];
    while (fila.length) {
      const b = fila.shift();
      pc.appendChild(b);
      if (!passa(pc)) continue;
      const fig = $('.il:not(.peq):not(.menor)', pc);
      if (fig) { fig.classList.add('menor'); if (!passa(pc)) continue; }
      const resto = parte(pc, b);   // parágrafo longo: o que cabe fica, o resto continua na próxima tela
      if (resto) { guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp }); fila.unshift(resto); continue; }
      if (pc.children.length > 1) {
        pc.removeChild(b);
        const leva = []; while (pc.children.length > 1 && pc.lastElementChild.classList.contains('kn')) leva.unshift(pc.removeChild(pc.lastElementChild));
        guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp });
        leva.forEach(x => pc.appendChild(x)); pc.appendChild(b);
      }
      if (passa(pc) && pc.contains(b)) { const r2 = parte(pc, b); if (r2) { guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp }); fila.unshift(r2); continue; } }
      if (passa(pc)) page.firstChild.classList.add('rola');
    }
  }
  if (med.firstChild) guarda.appendChild(med.firstChild);
  telas.forEach((t, i) => { const n = $('.lp-n', t.page); if (n) n.textContent = i + 1;
    $$('[data-pn]', t.page).forEach(el => { const k = primeira[el.dataset.pn]; el.textContent = k == null ? '' : k + 1; }); });
  return med;
}

/* ---------------- folhear ---------------- */
let atualTela = 0, pronto = false;
function telaInicial() {
  const q = new URLSearchParams(location.search).get('p'); if (q) return Math.max(0, Math.min(telas.length - 1, +q - 1));
  const p = lerJ('pos', null); if (p && p.id in primeira) return Math.min(primeira[p.id] + (p.off || 0), telas.length - 1);
  return 0;
}
async function monta() {
  if (document.fonts && document.fonts.load) { try { await Promise.all(['18px "EB Garamond"', 'italic 18px "EB Garamond"', '500 18px "EB Garamond"', 'italic 500 18px "EB Garamond"', '600 18px "EB Garamond"', '18px "Cinzel"', '600 18px "Cinzel"'].map(f => document.fonts.load(f))); } catch (e) {} }
  let ref = null;
  if (livro) { const t = telas[livro.getCurrentPageIndex()]; if (t) ref = { id: t.lp.id, off: livro.getCurrentPageIndex() - primeira[t.lp.id] }; try { livro.destroy(); } catch (e) {} livro = null; $('#palco').innerHTML = '<div id="livro"></div>'; }
  [W, H] = tamanho();
  document.documentElement.style.setProperty('--pw', W + 'px');
  document.documentElement.style.setProperty('--ph', H + 'px');
  const med = paginar();
  const el = $('#livro');
  telas.forEach((t, i) => { if (i === 0 || i === telas.length - 1) t.page.dataset.density = 'hard'; el.appendChild(t.page); });
  med.remove();
  const ini = ref && ref.id in primeira ? Math.min(primeira[ref.id] + ref.off, telas.length - 1) : (pronto ? Math.min(atualTela, telas.length - 1) : telaInicial());
  livro = new St.PageFlip(el, { width: W, height: H, size: 'fixed', showCover: true, usePortrait: true, maxShadowOpacity: .3, mobileScrollSupport: false, clickEventForward: true, disableFlipByClick: true, useMouseEvents: false, flippingTime: CFG.mov ? 700 : 1, startPage: ini, drawShadow: CFG.mov });
  livro.loadFromHTML($$('.page', el));
  livro.on('flip', e => chegou(e.data));
  livro.on('changeOrientation', () => barra());
  atualTela = ini; pronto = true; chegou(ini, true);
  aplicaMemoria();
}
function visiveis() { if (!livro) return [atualTela]; const i = livro.getCurrentPageIndex(); if (livro.getOrientation() === 'portrait' || i === 0) return [i]; return i % 2 ? [i, i + 1] : [i - 1, i]; }
// no tablet (iPad) o folhear animado do StPageFlip pode não responder: lá a página vira direto, com um esmaecer;
// nos outros aparelhos o folhear segue, e se em 1,5 s a página não tiver virado, vira direto do mesmo jeito
// o iPad com teclado ou trackpad não se apresenta como tela de toque: por isso também a identificação direta do iPad
const IPAD = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const TABLET = IPAD || (matchMedia('(any-pointer:coarse)').matches && Math.min(screen.width, screen.height) >= 700);
function viraDireto(i, d) { const alvo = Math.max(0, Math.min(livro.getPageCount() - 1, i + d * (livro.getOrientation() === 'portrait' ? 1 : 2))); if (alvo === i) return;
  const pal = document.getElementById('palco'); if (pal) { pal.style.transition = 'opacity .14s'; pal.style.opacity = 0; }
  setTimeout(() => { livro.turnToPage(alvo); chegou(alvo); if (pal) pal.style.opacity = 1; }, pal ? 140 : 0); }
function virar(d) { const i = livro.getCurrentPageIndex(); if (TABLET) return viraDireto(i, d);
  if (d > 0) livro.flipNext(); else livro.flipPrev();
  if (livro.getState() !== 'flipping') return viraDireto(i, d);
  const marca = ++toques; setTimeout(() => { if (toques === marca && livro.getCurrentPageIndex() === i) viraDireto(i, d); }, 1500); }
let toques = 0; ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => toques++, true));
function irTela(i) { if (!livro) return; i = Math.max(0, Math.min(telas.length - 1, i)); if (i === livro.getCurrentPageIndex()) return; if (CFG.mov && i - livro.getCurrentPageIndex() === 1) virar(1); else if (i - livro.getCurrentPageIndex() === -1 && livro.getOrientation() === 'portrait') volta(); else { livro.turnToPage(i); chegou(i); } }
function irLp(id) { if (id in primeira) irTela(primeira[id]); }
function avanca() { if (livro) { if (CFG.mov) virar(1); else irTela(livro.getCurrentPageIndex() + (livro.getOrientation() === 'portrait' ? 1 : 2)); } }
function volta() { if (!livro) return; const i = livro.getCurrentPageIndex(); if (i <= 0) return;
  if (livro.getOrientation() !== 'portrait') { if (CFG.mov) virar(-1); else irTela(i <= 2 ? 0 : i - 2); return; }
  const pal = $('#palco'), alvo = i - 1;
  if (!CFG.mov) { livro.turnToPage(alvo); chegou(alvo); return; }
  pal.style.transition = 'opacity .16s'; pal.style.opacity = 0;
  setTimeout(() => { livro.turnToPage(alvo); chegou(alvo); pal.style.opacity = 1; }, 160); }

// cada cena só baixa as imagens dela (e as das telas vizinhas)
function carregaImagens(i) {
  const c = telas[i] && telas[i].lp.cena;
  telas.forEach((t, k) => { if (Math.abs(k - i) <= 2 || (c && t.lp.cena === c && Math.abs(k - i) <= 8)) $$('img[data-src]', t.page).forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); }); });
}
let anterior = -1;
function chegou(i, inicio) {
  anterior = i; atualTela = i;
  const vis = visiveis(); const t = telas[i]; if (!t) return;
  carregaImagens(i);
  if (t.lp.parte !== 'capa') gravar('pos', { id: t.lp.id, off: i - primeira[t.lp.id] });
  vis.forEach(k => { const l = telas[k] && telas[k].lp; if (l && $('.cad-nota', telas[k].page) && !lidos.has(l.id)) { lidos.add(l.id); gravar('lidos', [...lidos]); cadN(); } });
  barra(); vis.forEach(k => telas[k] && aoMostrar(telas[k]));
  if (inicio || faixaToca() || refraoTocando) return;
  // camada A: o motivo, bem baixo (30%), só na primeira tela de cada seção (decisão do autor, 15/12/2026):
  // a página 3, o cardápio, os convidados, a abertura de cada prato, as notas da cozinha, o glossário e a ficha técnica
  if (voltaPara != null && vis.includes(voltaPara)) { voltaPara = null; barra(); }
  const comeco = vis.some(k => k === 2 || (telas[k] && primeira[telas[k].lp.id] === k && /^(cardapio|convidados-1|abre-.+|notas-1|glossario|ficha)$/.test(telas[k].lp.id)));
  if (comeco && CFG.som && !atual) toca('motivo-virada-3501', .3, '(D · F · G · A)', { ms: 1400 });
}
function aoMostrar(t) {
  $$('.gesto', t.page).forEach(g => { if (g._mostra) g._mostra(); });
  const id = t.lp.id;
  if (id === 'm5') montaFrase();
  if (id === 'b4') mostraEscolha();
  if (id === 'e8') remontado(t.page);
}

/* topo: o player com a música da cena (padrão dos livros); acima do rodapé, o refrão tocando ou o Voltar à leitura */
function faixaPagina() { for (const k of visiveis()) { const c = telas[k] && telas[k].lp.cena, cn = c && D.cenas.find(x => x.id === c); if (cn && cn.fx && cn.fx.length) return cn.fx[0]; } return '01'; }
function barra() {
  try { livro; } catch (e) { return; }   // ainda abrindo: o livro chama barra() de novo ao montar
  const tocando = faixaToca(), nn = faixaN || faixaPagina(), f = D.faixas[nn];
  LP.faixa({ tocando, rotulo: faixaN ? (tocando ? 'Playing · ' : '') + tempoFaixa() : 'Listen', titulo: `${nn} ${f.t}`, prog: faixaAu.duration ? faixaAu.currentTime / faixaAu.duration * 100 : 0 });
  LP.capa(livro && livro.getCurrentPageIndex() === 0);
  if (livro) { const i = livro.getCurrentPageIndex(); $$('#palco .lp-ant').forEach(b => b.disabled = i <= 0); $$('#palco .lp-pro').forEach(b => b.disabled = i >= telas.length - 1); }
  if (refraoTocando) { const r = D.faixas[refraoTocando];
    LP.flutua(`<button type="button" id="bt-refrao" aria-pressed="true">■ Refrain · ${r.t}<small>tap to stop</small></button>`, b => { b.firstChild.onclick = () => refraoBt(false); }); return; }
  if (voltaPara != null) {
    LP.flutua(`<button type="button" id="bt-volta">↩ Back to reading<small>page ${voltaPara + 1}</small></button>`, b => { b.firstChild.onclick = () => { const v = voltaPara; voltaPara = null; irTela(v); barra(); }; }); return; }
  LP.flutua('');
}
function mmss(x) { return isFinite(x) ? `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}` : ''; }
function tempoFaixa() { return faixaAu.duration ? `${mmss(faixaAu.currentTime)} / ${mmss(faixaAu.duration)}` : (faixaAu.paused ? 'paused' : 'loading…'); }
function faixaToca() { return faixaN && !faixaAu.paused; }
const FAIXAS_OFF = new Set();
if ('caches' in window) caches.open('lido-off').then(c => c.keys()).then(ks => ks.forEach(k => { const m = new URL(k.url).pathname.match(/^\/audio\/f\/brilliant-answers-(\d\d)\.mp3$/); if (m) FAIXAS_OFF.add(m[1]); })).catch(() => {});
// a faixa inteira toca dentro do livro; se ainda não está no site, abre a faixa no site
function tocaFaixa(nn) {
  // antes do lançamento, só as faixas antecipadas tocam; na data (D.lanca), todas; no link de prévia (?previa=1), todas já
  if (!D.faixas[nn].audio && !(D.lanca && Date.now() >= Date.parse(D.lanca)) && !/[?&]previa\b/.test(location.search)) { legenda(`${nn} ${D.faixas[nn].t}: this track is not on the site yet.`, 3200); return; }
  if (faixaN === nn && !faixaAu.paused) { faixaAu.pause(); barra(); return; }
  if (faixaN !== nn) {
    const arq = '/audio/f/brilliant-answers-' + nn + '.mp3', baixada = FAIXAS_OFF.has(nn) && navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!baixada && !navigator.onLine) { legenda(SEM_REDE, 2600); return; }
    if (!CFG.som) ligaSom(true);
    if (refraoTocando) refraoBt(false); para(.3);
    faixaN = nn; faixaAu.src = baixada ? arq + '?off=1' : arq;
  }
  faixaAu.play().catch(() => {}); legenda(`(${nn} ${D.faixas[nn].t}, the whole track)`);
  if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: D.faixas[nn].t, artist: 'Lidomar', album: 'Brilliant Answers' }); } catch (e) {}
  barra();
}
function fechaFaixa() { faixaAu.pause(); faixaN = null; barra(); }
faixaAu.addEventListener('timeupdate', barra);
['play', 'pause'].forEach(ev => faixaAu.addEventListener(ev, barra));
// o álbum inteiro toca dentro do livro, na ordem, pulando as faixas que ainda não estão no site
function proximaDoAlbum() { const n = +faixaN; fechaFaixa(); if (!albumModo || n >= 24) { albumModo = false; return; } tocaFaixa(String(n + 1).padStart(2, '0')); }
function tocaAlbum() { if (faixaN && !faixaAu.paused && albumModo) { faixaAu.pause(); barra(); return; } albumModo = true; const ja = Object.keys(D.faixas).find(k => D.faixas[k].audio) || '01'; tocaFaixa(faixaN || ja); }
faixaAu.addEventListener('ended', () => { if (albumModo) proximaDoAlbum(); else fechaFaixa(); });
faixaAu.addEventListener('error', () => { if (!faixaN || !faixaAu.src) return;
  if (!navigator.onLine) { fechaFaixa(); legenda(SEM_REDE, 2600); return; }
  const nn = faixaN; legenda(D.faixas[nn].audio ? `${nn} ${D.faixas[nn].t}: the track did not load. Touch again.` : `${nn} ${D.faixas[nn].t}: this track is not on the site yet.`, 3200);
  if (albumModo) proximaDoAlbum(); else fechaFaixa(); });
function refraoBt(on, nn) {
  if (!on) { if (refraoTocando) { const x = refraoTocando; refraoTocando = null; para(.4); $$(`[data-refrao="${x}"]`).forEach(b => b.setAttribute('aria-pressed', false)); } barra(); return; }
  refraoTocando = nn; $$(`[data-refrao="${nn}"]`).forEach(b => b.setAttribute('aria-pressed', true)); barra();
}
function tocaRefrao(nn) {
  if (refraoTocando === nn) { refraoBt(false); return; }
  // os refrões gravados são cantados em português: no inglês, só 01 e 24 (instrumentais, iguais nos dois álbuns) usam o arquivo;
  // as outras faixas tocam inteiras, do álbum 36, na barra do livro
  const f = 'refrao-35' + nn;
  if (!['01', '24'].includes(nn) || !existe(f)) { tocaFaixa(nn); return; }
  if (!CFG.som) ligaSom(true);
  if (faixaN) fechaFaixa(); if (refraoTocando) refraoBt(false);
  refraoBt(true, nn); toca(f, 1, `(chorus of ${D.faixas[nn].t})`, { fim: () => { if (refraoTocando === nn) { refraoTocando = null; $$(`[data-refrao="${nn}"]`).forEach(b => b.setAttribute('aria-pressed', false)); barra(); } } });
}

/* ---------------- toques: botões e campos não viram a página ---------------- */
const INTERATIVO = '#palco button, #palco a, #palco textarea, #palco input, #palco .g-area, #palco .g-fala, #palco .osso, #palco .tiras';
const AREAS = '.g-area, .g-fala';
['pointerdown', 'mousedown', 'touchstart'].forEach(ev => {
  document.addEventListener(ev, e => { if (e.target.closest(INTERATIVO) && !e.target.closest(AREAS)) e.stopPropagation(); }, { capture: true, passive: true });
});
let ultimaMexida = Date.now();
['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove'].forEach(ev => addEventListener(ev, () => { ultimaMexida = Date.now(); }, { capture: true, passive: true }));
document.addEventListener('click', e => {
  const fx = e.target.closest('[data-faixa]'); if (fx) { e.preventDefault(); tocaFaixa(fx.dataset.faixa); return; }
  const rf = e.target.closest('[data-refrao]'); if (rf) { e.preventDefault(); tocaRefrao(rf.dataset.refrao); return; }
  const ir = e.target.closest('[data-ir]'); if (ir) { e.preventDefault(); const de = livro ? livro.getCurrentPageIndex() : null; const t = telas[de];
    if (de != null && t && !['cardapio', 'notas-1', 'notas-2', 'glossario', 'ficha'].includes(t.lp.id) && voltaPara == null) voltaPara = de; irLp(ir.dataset.ir); barra(); return; }
  if (e.target.closest('[data-album]')) { e.preventDefault(); tocaAlbum(); return; }
  const nm = e.target.closest('[data-nome]'); if (nm) { e.preventDefault(); somNome(nm.dataset.nome); return; }
  const fc = e.target.closest('[data-ficha]'); if (fc) { e.preventDefault(); abreFichas([fc.dataset.ficha]); return; }
  const pt = e.target.closest('[data-pauta]'); if (pt) { e.preventDefault(); tocaPauta(pt); return; }
  const os = e.target.closest('.osso'); if (os) { e.preventDefault(); achaOsso(os); return; }
  if (e.target.closest('[data-selo]')) { e.preventDefault(); toca('flauta-re', .9, '(bone flute: D)', { dur: 1.6 }); setTimeout(avanca, 900); return; }
  if (e.target.closest('[data-compartilhar]')) { e.preventDefault(); compartilha(); return; }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('osso')) { e.preventDefault(); achaOsso(e.target); } });
let ini = null; const palco = $('#palco');
palco.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, Date.now()]; }, true);
palco.addEventListener('pointerup', e => { if (!ini || e.target.closest(INTERATIVO)) return; const dx = e.clientX - ini[0], dy = e.clientY - ini[1];
  if (Math.abs(dx) > 45 && Math.abs(dy) < Math.abs(dx) && Date.now() - ini[2] < 1000 && livro) { ini = null; if (dx < 0) avanca(); else volta(); } }, true);
palco.addEventListener('click', e => {
  if (!livro || e.target.closest(INTERATIVO)) return;
  if (ini && (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 10 || Date.now() - ini[2] > 600)) return;
  const r = ($('#palco .stf__parent') || $('#livro')).getBoundingClientRect(); const x = (e.clientX - r.left) / r.width;
  if (livro.getOrientation() === 'portrait') { if (x > .35) avanca(); else volta(); return; }
  if (livro.getCurrentPageIndex() === 0) { if (x > .5) avanca(); return; }
  if (x > .5) avanca(); else volta();
});
document.addEventListener('click', e => { const b = e.target.closest('#palco .lp-vp'); if (!b) return; e.preventDefault(); if (b.classList.contains('lp-pro')) avanca(); else volta(); });
// o player do topo toca a música da cena e segue pelo álbum
LP.topo({ ouvir: () => { if (faixaToca()) { faixaAu.pause(); return; } albumModo = true; tocaFaixa(faixaN && faixaN === faixaPagina() ? faixaN : faixaPagina()); } });
// no Safari do iPad, em certos tamanhos de tela, uma camada invisível do folhear cobre os botões ‹ ›:
// o toque é conferido pela posição e a página vira mesmo assim (o clique que viria depois é descartado)
let viaPonto = 0;
const sobre = (e, el) => { const r = el.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
document.addEventListener('pointerup', e => { if (!e.target.closest || !e.target.closest('#palco')) return;
  for (const [c, f] of [['.lp-pro', avanca], ['.lp-ant', volta]]) for (const el of $$('#palco ' + c)) if (sobre(e, el) && !el.disabled) { viaPonto = Date.now(); f(); return; } }, true);
document.addEventListener('click', e => { if (Date.now() - viaPonto < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', e => { if (e.target.closest('textarea,input')) return; if (e.key === 'ArrowRight') avanca(); else if (e.key === 'ArrowLeft') volta(); else if (e.key === 'Escape') { fechaGaveta(); fechaCfg(); } });

/* ---------------- nomes que soam, pautas ---------------- */
function somNome(k) {
  const s = D.nomeSom[k]; if (!s) { abreFichas([k]); return; }
  toca(s[0], .85, `(${s[3]})`, { ini: s[1], dur: s[2] });
}
function tocaPauta(el) {
  const notas = el.dataset.pauta.split(',');
  if (el.classList.contains('epi-p')) { toca('motivo-3501', .9, '(D · F · G · A — and it does not land)', { ms: 4000 }); $$('.nota', el).forEach((x, i) => setTimeout(() => x.classList.add('soa'), i * 600)); setTimeout(() => $$('.nota', el).forEach(x => x.classList.remove('soa')), 4200); return; }
  frase(notas, null, 480, el);
}

/* ---------------- gaveta: fichas ⓘ e caderninho ---------------- */
const gav = $('#gaveta');
function abreGaveta(html) { $('.gv-c', gav).innerHTML = html; gav.hidden = false; }
function fechaGaveta() { gav.hidden = true; }
$('.gv-x', gav).onclick = fechaGaveta; gav.addEventListener('click', e => { if (e.target === gav) fechaGaveta(); });
let gy = null; $('.gv-in', gav).addEventListener('touchstart', e => { gy = e.touches[0].clientY; }, { passive: true });
$('.gv-in', gav).addEventListener('touchend', e => { if (gy != null && e.changedTouches[0].clientY - gy > 70 && $('.gv-in', gav).scrollTop <= 0) fechaGaveta(); gy = null; }, { passive: true });
function abreFichas(ks) {
  ks = ks.filter(k => D.fichas[k]);
  if (!ks.length) { legenda('On this page, only the host and the table.', 2200); ks = ['HOST']; }
  abreGaveta(ks.map(k => `<div class="ficha">${D.fichas[k]}</div>`).join(''));
}
$('#bt-info').onclick = () => { const ks = []; visiveis().forEach(i => { const t = telas[i]; if (t) t.lp.fichas.forEach(k => { if (!ks.includes(k)) ks.push(k); }); }); abreFichas(ks); };
function cadN() { const n = D.caderno.filter(c => lidos.has(c.lp)).length, b = $('#cad-n'); b.hidden = !n; b.textContent = n; }
$('#bt-cad').onclick = () => {
  const itens = D.caderno.filter(c => lidos.has(c.lp));
  const nomes = Object.fromEntries(D.cenas.map(c => [c.id, c.id === 'chegada' ? 'Arrival' : c.rot]));
  const ossosH = `<p class="ossos">Bones found: ${D.ossos.map(o => `<i class="${ossos.has(o) ? 'on' : ''}"></i>`).join('')} ${ossos.size} of ${D.ossos.length}</p>`;
  abreGaveta('<p class="cad-titulo">The Apprentice\'s notebook</p>' + (itens.length ? itens.map(c => `<p class="cad-l"><small>${nomes[c.cena]}</small>${c.t}</p>`).join('') : '<p class="cad-l">Still blank. Each scene adds an answer.</p>') + ossosH);
};
cadN();

/* ---------------- os ossos escondidos e a página M6 ---------------- */
function achaOsso(el) {
  const k = el.dataset.osso; el.classList.add('achado');
  if (ossos.has(k)) { legenda('You already found this bone.', 1600); return; }
  ossos.add(k); gravar('ossos', [...ossos]); RU.osso(); legenda(`A bone. (${ossos.size} of ${D.ossos.length})`, 2200);
  if (m6Liberada()) setTimeout(() => { legenda('All the bones. A hidden page has opened at the end of Dawn.', 4200); monta(); }, 1400);
}
function aplicaMemoria() {
  $$('.osso').forEach(o => o.classList.toggle('achado', ossos.has(o.dataset.osso)));
  marcasNaParede(); mandalaNasParedes();
}

/* ---------------- a frase que sobra (M5) ---------------- */
function mantidas() { const t = lerJ('tiras', null); return t || D.tiras.map((_, i) => i + 1); }
function montaFrase() {
  const el = $$('#frase-sobra').find(x => x.isConnected && x.closest('#palco')) || $('#frase-sobra'); if (!el) return;
  const pal = mantidas().map(i => D.tiras[i - 1]); if (!pal.includes('silence')) pal.splice(Math.min(5, pal.length), 0, 'silence');
  const ordem = D.tiras.filter(p => pal.includes(p));
  const op = lerJ('palco', 'partilha');
  $('[data-fs="palavras"]', el).textContent = ordem.join(', ');
  $('[data-fs="palco"]', el).textContent = { descanso: 'your rest', firmeza: 'your strength', partilha: 'your sharing' }[op];
  $('[data-fs="nome"]', el).textContent = nomeLeitor ? nomeLeitor + ', ' : '';
  $('[data-fs="pedra"]', el).textContent = nomeLeitor ? 'the stone is yours.' : 'The stone is yours.';
  if (el._feita) return; el._feita = true;
  // todas as falas passam rapidamente e se apagam palavra por palavra, até restar só a frase
  if (CFG.mov && CFG.gestos) {
    const pg = el.closest('.pg'), fan = document.createElement('div'); fan.className = 'fantasmas';
    const falas = $$('#fonte .fala').concat($$('#palco .fala')).map(p => p.textContent.split('—').slice(1).join('—')).join(' ').split(/\s+/).filter(w => w.length > 3);
    for (let i = 0; i < 46; i++) { const s = document.createElement('span'); s.textContent = falas[(Math.random() * falas.length) | 0] || ''; s.style.left = (Math.random() * 86) + '%'; s.style.top = (10 + Math.random() * 80) + '%'; s.style.opacity = .9; fan.appendChild(s); }
    pg.appendChild(fan); el.classList.add('apaga');
    $$('span', fan).forEach((s, i) => setTimeout(() => s.style.opacity = 0, 300 + i * 55));
    setTimeout(() => { fan.remove(); el.classList.remove('apaga'); toca('resolucao-3524', .9, '(landing on D)'); }, 300 + 46 * 55 + 900);
  } else toca('resolucao-3524', .9, '(landing on D)');
}
function mostraEscolha() {
  const op = lerJ('palco', null);
  $$('.escolha').forEach(p => { p.classList.toggle('on', !op || p.dataset.op === op); p.classList.toggle('sem-esc', !op); });
}
function remontado(page) {
  const p = $('.rub', page); if (!p || p._feito) return; p._feito = true;
  const k = mantidas(); p.insertAdjacentHTML('beforeend', ` <span class="cad-obs">(Strips kept: ${k.join(', ')}.)</span>`);
}
function maoSvg(cor = '#b4552a', neg = true) { return `<svg viewBox="0 0 54 64" width="54" height="64" aria-hidden="true">${neg ? `<circle cx="27" cy="34" r="30" fill="${cor}" opacity=".35"/>` : ''}<path fill="${neg ? '#f3e6d2' : cor}" opacity=".9" d="M18 60c-7-6-10-13-9-18 1-3 4-2 5 1l2 4V20c0-3 4-3 4 0v12-18c0-3 4-3 4 0v18-16c0-3 4-3 4 0v17-12c0-3 4-3 4 0v21c0 7-3 12-6 14z"/></svg>`; }
function mandalaSvg(cores, tam = 100) {
  const n = 12; let p = '';
  for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, r = 46, r2 = 20;
    const P = (a, rr) => `${50 + rr * Math.cos(a)} ${50 + rr * Math.sin(a)}`;
    p += `<path data-gomo="${i}" d="M${P(a0, r2)} L${P(a0, r)} A${r} ${r} 0 0 1 ${P(a1, r)} L${P(a1, r2)} A${r2} ${r2} 0 0 0 ${P(a0, r2)}Z" fill="${cores[i] || '#efe6d2'}"/>`; }
  p += `<circle cx="50" cy="50" r="20" fill="${cores[12] || '#f3e3b0'}" stroke="#5a4a33" stroke-width="1"/>`;
  return `<svg viewBox="0 0 100 100" width="${tam}" height="${tam}" aria-hidden="true">${p}</svg>`;
}
const MANDALA_PADRAO = ['#c8503a', '#e0a83a', '#3f795c', '#2e4a79', '#e0a83a', '#c8503a', '#c8503a', '#e0a83a', '#3f795c', '#2e4a79', '#e0a83a', '#c8503a', '#f3d68a'];
function mandalaNasParedes() {
  const c = lerJ('mandala', null); if (!c) return;
  ['s10', 'b2', 'b5', 'b6', 'b7', 'b8'].forEach(id => $$(`.pg[data-lp="${id}"] .il`).forEach(f => { if (!$('.mandala-parede', f)) f.insertAdjacentHTML('beforeend', `<div class="mandala-parede">${mandalaSvg(c, 60)}</div>`); }));
}
function marcasNaParede() {
  $$('.marcas').forEach(m => {
    const mao = lerJ('mao', { x: .5, y: .5 }), c = lerJ('mandala', MANDALA_PADRAO);
    m.innerHTML = `<div style="position:absolute;left:12%;top:22%;width:40px;opacity:.75">${maoSvg('#9c3c2e', true)}</div>`
      + `<div style="position:absolute;right:10%;top:12%;width:64px;opacity:.8">${mandalaSvg(c, 64)}</div>`
      + `<div style="position:absolute;left:${15 + mao.x * 65}%;top:${10 + mao.y * 45}%;width:40px;opacity:.85">${maoSvg('#b4552a', true)}</div>`;
    $$('svg', m).forEach(s => { s.style.width = '100%'; s.style.height = 'auto'; });
  });
}

/* ---------------- compartilhar ---------------- */
async function compartilha() {
  const SH = { title: 'The Banquet of Answers · Lidomar', text: D.compartilhar, url: 'https://lidomar.art/literatura/banquet-of-answers/' };
  try { if (navigator.share) { await navigator.share(SH); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const t = SH.text + ' ' + SH.url; try { await navigator.clipboard.writeText(t); } catch (e) {} window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}

/* ---------------- Ler sem internet ---------------- */
(function lerSemInternet() {
  const LO = window.LerOffline, SLUG = 'banquet-of-answers'; if (!LO) return;
  const g = 'en';   // o livro é em inglês
  const T = { pt: ['Ler sem internet', 'Disponível sem internet', 'Remover do aparelho', 'Baixando', 'Livro guardado neste aparelho', 'Livro removido do aparelho', 'Não foi possível guardar o livro agora. Tente de novo com internet.', 'O livro tem %s. Baixar usando dados móveis?', 'Para o livro ficar guardado, adicione o lidomar.art à Tela de Início: Compartilhar → Adicionar à Tela de Início.'],
    en: ['Read offline', 'Available offline', 'Remove from device', 'Downloading', 'Book saved on this device', 'Book removed from device', 'Could not save the book now. Try again with internet.', 'The book is %s. Download using mobile data?', 'To keep the book saved, add lidomar.art to your Home Screen: Share → Add to Home Screen.'],
    es: ['Leer sin conexión', 'Disponible sin conexión', 'Quitar del dispositivo', 'Descargando', 'Libro guardado en este dispositivo', 'Libro quitado del dispositivo', 'No se pudo guardar el libro ahora. Inténtalo de nuevo con internet.', 'El libro ocupa %s. ¿Descargar con datos móviles?', 'Para que el libro quede guardado, agrega lidomar.art a la pantalla de inicio: Compartir → Agregar a inicio.'],
    de: ['Offline lesen', 'Offline verfügbar', 'Vom Gerät entfernen', 'Wird geladen', 'Buch auf diesem Gerät gespeichert', 'Buch vom Gerät entfernt', 'Das Buch konnte gerade nicht gespeichert werden. Bitte mit Internet erneut versuchen.', 'Das Buch hat %s. Mit mobilen Daten herunterladen?', 'Damit das Buch gespeichert bleibt, füge lidomar.art zum Home-Bildschirm hinzu: Teilen → Zum Home-Bildschirm.'] };
  const L = T[g] || T.pt;
  if (!LO.suportado) { $$('[data-off-box]').forEach(b => b.hidden = true); return; }
  let baixando = false, est = ['nao'];
  function mostra(estado, pct, tam) {
    est = [estado, pct, tam];
    $$('[data-off-box]').forEach(box => {
      const bt = $('[data-off-baixar]', box), rm = $('[data-off-remover]', box), sp = $('span', bt), ic = $('.pi', bt);
      bt.style.setProperty('--p', (pct || 0) + '%'); bt.classList.toggle('baixando', estado === 'baixando'); bt.classList.toggle('ok', estado === 'ok');
      if (estado === 'ok') { ic.textContent = '✓'; sp.textContent = L[1]; rm.hidden = false; rm.textContent = L[2]; bt.disabled = true; }
      else if (estado === 'baixando') { ic.textContent = '⤓'; sp.innerHTML = `${L[3]} ${pct | 0}%<small>${tam || ''}</small>`; rm.hidden = true; bt.disabled = true; }
      else { ic.textContent = '⤓'; sp.textContent = L[0]; rm.hidden = true; bt.disabled = false; }
    });
  }
  window.__offMostra = () => mostra(...est);
  LO.guardado(SLUG).then(m => { mostra(m ? 'ok' : 'nao'); if (m) LO.atualizar(SLUG).then(n => {
    // a cópia guardada estava desatualizada (o app instalado pode ter aberto a versão antiga): recarrega uma vez com a nova
    try { if (n > 0 && !sessionStorage.getItem('lido.recarregou')) { sessionStorage.setItem('lido.recarregou', '1'); location.reload(); } } catch (e) {}
  }); });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-off-remover]')) { e.preventDefault(); await LO.remover(SLUG); mostra('nao'); legenda(L[5], 2600); return; }
    if (!e.target.closest('[data-off-baixar]') || baixando) return;
    e.preventDefault();
    let tam = 0; try { tam = await LO.tamanho(SLUG); } catch (er) { legenda(L[6], 3600); return; }
    if (LO.movel() && !confirm(L[7].replace('%s', LO.mb(tam)))) return;
    baixando = true; mostra('baixando', 0, LO.mb(tam));
    try { await LO.baixar(SLUG, (f, t) => mostra('baixando', t ? f / t * 100 : 100, LO.mb(t || tam))); mostra('ok'); legenda(L[4], 3200);
      if (LO.dicaIOS()) setTimeout(() => legenda(L[8], 7000), 3400); }
    catch (er) { mostra('nao'); legenda(L[6], 3600); }
    baixando = false;
  });
})();
const SEM_REDE = 'Available with internet';
document.addEventListener('click', e => {
  if (navigator.onLine) return;
  const a = e.target.closest('a[href^="http"]'); if (!a || a.dataset.faixa) return;
  e.preventDefault(); e.stopPropagation(); legenda(SEM_REDE, 2600);
}, true);

/* ---------------- os gestos (G0 a G23) ---------------- */
function arrasto(el, cb) { let x0 = null, y0 = 0; el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (er) {} cb(0, 0, e, false, true); });
  el.addEventListener('pointermove', e => { if (x0 != null) cb(e.clientX - x0, e.clientY - y0, e, false); }); const fim = e => { if (x0 != null) cb(e.clientX - x0, e.clientY - y0, e, true); x0 = null; }; el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim); }
function segurar(el, ini, fim) { let on = false; el.addEventListener('pointerdown', e => { on = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} ini(e); });
  const solta = e => { if (on) { on = false; fim(e); } }; el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta); }
const pgVisivel = el => { const pg = el.closest('.pg'); return pg && el.closest('#palco') && visiveis().some(i => telas[i] && telas[i].page.contains(pg)); };
const rnd = (a, b) => a + Math.random() * (b - a);
const G = {
  // G0 · a flauta: furos 1 a 4 tocam ré, fá, sol e lá; o quinto só solta um sopro
  0: (a, api) => flauta(a, api, false),
  // G22 · o quinto furo: agora soa fá#, e a flauta toca sozinha o motivo resolvido
  22: (a, api) => flauta(a, api, true),
  // G1 · raspar o mármore que cobre a fala
  1: (a, api, g) => {
    const box = $('.g-fala', g), cv = document.createElement('canvas'); cv.className = 'g-marmore'; box.appendChild(cv);
    let cx, feito = false, n = 0, ult = 0;
    function pinta() { const r = box.getBoundingClientRect(); if (!r.width) return; cv.width = r.width; cv.height = r.height; cx = cv.getContext('2d');
      const gr = cx.createLinearGradient(0, 0, r.width, r.height); gr.addColorStop(0, '#e9e6df'); gr.addColorStop(.5, '#d9d5cc'); gr.addColorStop(1, '#ece9e2'); cx.fillStyle = gr; cx.fillRect(0, 0, r.width, r.height);
      cx.strokeStyle = '#b9b3a8'; cx.lineWidth = 1; for (let i = 0; i < 7; i++) { cx.beginPath(); let x = rnd(0, r.width), y = 0; cx.moveTo(x, y); while (y < r.height) { x += rnd(-14, 14); y += rnd(6, 14); cx.lineTo(x, y); } cx.stroke(); } }
    const resto = () => { if (!cx) return 1; const d = cx.getImageData(0, 0, cv.width, cv.height).data; let k = 0, t = 0; for (let i = 3; i < d.length; i += 4 * 37) { t++; if (d[i] > 0) k++; } return k / t; };
    const fim = som => { if (feito) return; feito = true; cv.style.transition = 'opacity .9s'; cv.style.opacity = 0; setTimeout(() => cv.remove(), 1000); if (som) toca('g01-violao-3505', .9, '(chisel; three steel-string guitar chords)'); api.feito('The giant was already inside.'); };
    arrasto(cv, (dx, dy, e, acabou, comeco) => { if (feito || acabou) return; if (!cx) pinta(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      cx.globalCompositeOperation = 'destination-out'; cx.beginPath(); cx.arc(x, y, 20, 0, 7); cx.fill(); cx.globalCompositeOperation = 'source-over';
      if (Date.now() - ult > 110) { ult = Date.now(); RU.cinzel(); } if (++n % 8 === 0 && resto() < .4) fim(true); });
    g._mostra = () => { if (!cx && !feito) requestAnimationFrame(pinta); };
    return () => fim(true);
  },
  // G2 · esperar a pausa: a fala de Miles só aparece depois de 1,5 s parado; na terceira vez, fica
  2: (a, api, g) => {
    const box = $('.g-fala', g); let vezes = 0, fixa = false, on = false;
    const it = setInterval(() => { if (!box.isConnected) return; if (fixa || !pgVisivel(box)) return; const parado = Date.now() - ultimaMexida > 1500;
      if (parado && !on) { on = true; box.classList.add('on'); vezes++; toca('g02-nota-3506', .8, '(one muted trumpet note)'); if (vezes >= 3) { fixa = true; api.feito('The line stays.'); } else api.res('If you move, it disappears.'); }
      else if (!parado && on && !fixa) { on = false; box.classList.remove('on'); } }, 250);
    return () => { fixa = true; on = true; box.classList.add('on'); api.feito('The line stays.'); };
  },
  // G3 · a tesoura: as tiras mantidas viram palavras-semente para a madrugada
  3: (a, api, g) => {
    const tiras = $$('.tira', g); const marca = () => tiras.forEach(t => t.setAttribute('aria-pressed', !kept.includes(+t.dataset.t)));
    let kept = (lerJ('tiras', null) || [1, 2, 3, 4, 5, 6, 7, 8]).slice(); marca();
    tiras.forEach(t => t.onclick = () => { const k = +t.dataset.t; RU.tesoura();
      if (kept.includes(k)) { kept = kept.filter(x => x !== k); marca();
        if (k === 6) { setTimeout(() => { kept.push(6); kept.sort((x, y) => x - y); marca(); $$('.se-t6').forEach(p => p.classList.add('on')); legenda('Hey. That one was mine. — Miles', 2600); }, 700); } }
      else { kept.push(k); kept.sort((x, y) => x - y); marca(); } });
    const projeta = som => { gravar('tiras', kept); if (som) { RU.projetor(); setTimeout(() => toca('g03-pizzicato-3507', .9, '(pizzicato)'), 1500); } api.feito(`Projected: ${kept.length} strips kept.`); setTimeout(avanca, 1600); };
    $('[data-projetar]', g).onclick = () => projeta(true);
    return som => { if (som === false) { kept = [1, 2, 3, 4, 5, 6, 7, 8]; marca(); gravar('tiras', kept); api.feito('All the strips stayed.'); return; } kept = lerJ('tiras', null) || [1, 2, 3, 4, 5, 6, 7, 8]; marca(); gravar('tiras', kept); api.feito('All the strips stayed.'); };
  },
  // G4 · a mão na parede: segurar 1,5 s; fica a silhueta em negativo onde o dedo tocou
  4: (a, api) => {
    a.innerHTML = '<div class="g-parede"></div>'; const p = $('.g-parede', a); let t, anel;
    const marca = (x, y, som) => { $$('.g-mao', p).forEach(m => m.remove()); p.insertAdjacentHTML('beforeend', `<div class="g-mao" style="left:${x * 100}%;top:${y * 100}%">${maoSvg('#b4552a', true)}</div>`);
      gravar('mao', { x, y }); if (som) { RU.sopro('(wind, low)'); setTimeout(() => toca('g04-violoncelo-3504', .9, '(a long cello note)'), 350); } api.feito('Your hand stayed on the wall.'); marcasNaParede(); };
    segurar(p, e => { const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      anel = document.createElement('div'); anel.className = 'g-anel'; anel.style.left = x * 100 + '%'; anel.style.top = y * 100 + '%'; anel.innerHTML = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/></svg>'; p.appendChild(anel);
      requestAnimationFrame(() => anel.classList.add('anda')); t = setTimeout(() => { anel.remove(); marca(x, y, true); }, 1500); },
    () => { clearTimeout(t); if (anel) anel.remove(); });
    const m = lerJ('mao', null); if (m && gestosFeitos.has(4)) marca(m.x, m.y, false);
    return som => marca(.5, .5, som);
  },
  // G5 · segurar o quadro: pinta em 2 s; segurando mais, aparecem os esboços de uma vida
  5: (a, api) => {
    a.innerHTML = '<div class="g-quadro"><div class="esbocos">study no. 1 · 1866 · Valparaíso · nocturne in blue · attempt · 1871 · Battersea Bridge · grey and gold · study no. 12 · 1874 · Cremorne · fireworks · smudged, again · 1875 · the same night, once more · study no. 27 · …</div><div class="tinta"></div></div>';
    const q = $('.g-quadro', a); let t1, t2, pronto = false;
    segurar(q, () => { q.classList.add('pinta'); t1 = setTimeout(() => { pronto = true; t2 = setTimeout(() => { q.classList.add('vida'); RU.folhas(); }, 900); }, 2000); },
      () => { clearTimeout(t1); clearTimeout(t2); q.classList.remove('vida'); if (pronto) { toca('g05-piano-3508', .9, '(three piano notes)'); api.feito('Two days of brushwork. A whole lifetime.'); } else q.classList.remove('pinta'); });
    return som => { q.classList.add('pinta'); if (som) toca('g05-piano-3508', .9, '(three piano notes)'); api.feito('Two days of brushwork. A whole lifetime.'); };
  },
  // G6 · não tocar: cada toque apaga; 3 s sem tocar, as linhas de Leonardo se desenham
  6: (a, api) => {
    let s = '<svg class="g-linhas" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">';
    for (let i = 0; i < 9; i++) s += `<line x1="${i * 37.5}" y1="${i % 2 ? 0 : 120}" x2="150" y2="48"/>`;
    s += '<path d="M40 96 L150 52 L260 96 Z"/><path d="M60 96 L60 106 M240 96 L240 106"/>';
    for (let i = 0; i < 7; i++) s += `<path d="M${70 + i * 10} ${88 - i * 4} a4 4 0 1 0 0.1 0"/><path d="M${230 - i * 10} ${88 - i * 4} a4 4 0 1 0 0.1 0"/>`;
    s += '<path d="M146 46 h8 v10 h-8 z M146 46 v-6 h8 v6" /></svg>';
    a.innerHTML = s; const sv = $('svg', a); let ult = Date.now(), feito = false;
    a.addEventListener('pointerdown', () => { if (feito) return; ult = Date.now(); sv.classList.remove('desenha'); api.res('Leonardo keeps looking.'); });
    const it = setInterval(() => { if (feito || !pgVisivel(a)) { if (!feito) ult = Math.max(ult, Date.now() - 2000); return; } if (Date.now() - ult > 3000) fim(true); }, 300);
    const fim = som => { if (feito) return; feito = true; sv.classList.add('desenha'); if (som) toca('g06-violoncelo-3509', .9, '(a long cello note)'); api.feito('This table. And, at its end, an empty chair.'); };
    return fim;
  },
  // G7 · as rasuras de Mozart
  7: (a, api) => {
    const R = [['Allegro', 'Andante… no, Allegro!'], ['D F G A', '<span style="text-decoration:line-through">D · F · G · A</span>'], ['bar 12', '(a drawing of a dog)'], ['theme', 'no good!'], ['coda', 'earlier version: longer']];
    a.innerHTML = '<div class="g-folha">' + R.map((r, i) => `<button class="rasura" type="button" data-i="${i}"><span class="por-baixo">${r[1]}</span><span class="por-cima">${r[0]}</span></button>`).join('') + '</div>';
    let k = 0; const abre = (b, som) => { if (b.classList.contains('aberta')) return; b.classList.add('aberta'); k++; if (som) toca('g07-floreio-' + ((k - 1) % 3 + 1), .9, '(a piano flourish)'); if (k >= R.length) api.feito('It did not fall from the sky: it was a draft.'); else api.res(`${k} of ${R.length} crossings-out.`); };
    $$('.rasura', a).forEach(b => b.onclick = () => abre(b, true));
    return som => $$('.rasura', a).forEach(b => abre(b, false));
  },
  // G8 · a assinatura de Hokusai muda a cada toque; o papel amarela
  8: (a, api, g) => {
    const N = ['Shunrō', 'Sōri', 'Hokusai', 'Taito', 'Iitsu', 'Gakyō Rōjin Manji'];
    a.innerHTML = '<button class="g-guardanapo" type="button"><span>Shunrō<small>touch the signature</small></span></button>'; const b = $('button', a); let i = 0;
    const amarela = () => { const pg = g.closest('.pg'); if (pg) pg.style.setProperty('--amarelo', Math.min(.32, i * .055)); };
    b.onclick = () => { i = Math.min(i + 1, N.length - 1); b.firstChild.innerHTML = N[i] + (i === N.length - 1 ? '<small>“the old man mad about painting”</small>' : '<small>&nbsp;</small>'); toca('g08-harmonico-' + Math.min(6, i + 1), .9, '(a guitar harmonic)'); amarela();
      if (i === N.length - 1) api.feito('Dozens of names: he kept changing painters.'); else api.res(`${i + 1} of ${N.length} names.`); };
    g._mostra = amarela;
    return () => { i = N.length - 1; b.firstChild.innerHTML = N[i] + '<small>“the old man mad about painting”</small>'; amarela(); api.feito('Dozens of names: he kept changing painters.'); };
  },
  // G9 · apagar os nomes: cada coisa vira mosaico (as cores seguem a hora do leitor)
  9: (a, api) => {
    const pal = PALETA_HORA[luzDaHora()[1]], C = [['bread', '#c89a5a', 8], ['glass', '#b03040', 32], ['candle', '#f3e6c0', 56], ['fish', '#a8b8c0', 80]];
    a.innerHTML = '<div class="g-mesa"></div>' + C.map((c, i) => `<div class="g-coisa" style="left:${c[2] - 8}%"><div class="forma" style="background:${c[1]};border-radius:${i === 3 ? '50% 40% 40% 50%' : '10px'}"></div><div class="mosaico">${Array.from({ length: 12 }, (_, k) => `<i style="background:${i === 3 && k % 3 === 0 && k < 12 ? '#fff6d0' : pal[(k + i * 2) % 6]}"></i>`).join('')}</div><button class="g-palavra" type="button">${c[0]}</button></div>`).join('');
    let k = 0; const some = (c, som) => { if (c.classList.contains('cor')) return; c.classList.add('cor'); k++; if (som) toca(k === 4 ? 'g09-acorde' : 'g09-nota-' + k, .9, k === 4 ? '(an open piano chord)' : '(a high piano note)'); if (k === 4) api.feito('Without the names, the table turns to colour.'); };
    $$('.g-coisa', a).forEach(c => $('.g-palavra', c).onclick = () => some(c, true));
    return som => $$('.g-coisa', a).forEach(c => some(c, false));
  },
  // G10 · girar o bronze: uma volta inteira
  10: (a, api) => {
    a.innerHTML = '<div class="g-bronze"><svg viewBox="0 0 70 110" aria-hidden="true"><defs><linearGradient id="bz" x1="0" x2="1"><stop offset="0" stop-color="#4a3520"/><stop offset=".5" stop-color="#c8944a"/><stop offset="1" stop-color="#3a2814"/></linearGradient></defs><path fill="url(#bz)" d="M35 4a9 9 0 110 18 9 9 0 010-18zM22 26h26l6 32-8 2-3-18v62h-8V70h-6v38h-8V42l-3 18-8-2z"/></svg></div>';
    const sv = $('svg', a), gr = $('#bz stop:nth-child(2)', a); let ang = 0, tot = 0, ant = 0, feito = false, soou = false;
    arrasto(a, (dx, dy, e, fim, comeco) => { if (comeco) { ant = 0; soou = false; return; } const d = dx - ant; ant = dx; ang += d * 1.6; tot += Math.abs(d) * 1.6; sv.style.transform = `rotateY(${ang}deg)`; gr.setAttribute('offset', (.5 + .4 * Math.sin(ang / 57)).toFixed(2));
      if (!soou && Math.abs(dx) > 8) { soou = true; toca('g10-contrabaixo-3513', .9, '(a low double-bass note)'); } if (!feito && tot >= 360) { feito = true; api.feito('A full turn: the light slides over the bronze.'); } });
    return () => { sv.style.transition = 'transform 2s ease'; sv.style.transform = 'rotateY(360deg)'; api.feito('A full turn: the light slides over the bronze.'); };
  },
  // G11 · levar a linha de Klee para passear: 5 toques, a forma se fecha e recebe cores chapadas
  11: (a, api) => {
    a.innerHTML = '<div class="g-toalha"><svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path class="fecha" fill="none" stroke="none"/><polyline fill="none" stroke="#2a2620" stroke-width="2" stroke-linejoin="round"/></svg></div>';
    const t = $('.g-toalha', a), pl = $('polyline', a), fe = $('.fecha', a), pts = [[10, 100]]; let feito = false;
    const desenha = () => pl.setAttribute('points', pts.map(p => p.join(',')).join(' '));
    const fecha = som => { feito = true; const d = 'M' + pts.map(p => p.join(' ')).join(' L') + ' Z'; fe.setAttribute('d', d); fe.setAttribute('fill', ['#e0a83a', '#c8503a', '#3f795c', '#2e4a79'][(Math.random() * 4) | 0]); fe.setAttribute('fill-opacity', '.75'); pts.push(pts[0]); desenha();
      if (som) toca('g11-acorde', .9, '(a felt-piano chord)'); api.feito('Fear had no shape. Now it has one.'); };
    t.addEventListener('click', e => { if (feito) return; const r = t.getBoundingClientRect(); pts.push([((e.clientX - r.left) / r.width * 300) | 0, ((e.clientY - r.top) / r.height * 120) | 0]); desenha();
      toca('g11-feltro-' + Math.min(5, pts.length - 1), .9, '(a felt-piano note)'); if (pts.length >= 6) fecha(true); else api.res(`${pts.length - 1} of 5 points.`); });
    return som => { if (feito) return; while (pts.length < 6) pts.push([rnd(20, 280) | 0, rnd(10, 110) | 0]); desenha(); fecha(som); };
  },
  // G12 · a passagem impossível: as notas fogem; depois de 3 tentativas (ou 2 s parado), passam sozinhas
  12: (a, api) => {
    a.innerHTML = '<div class="g-pauta2">' + [0, 1, 2, 3, 4].map(i => `<i class="lin" style="top:${30 + i * 14}px"></i>`).join('') + [0, 1, 2, 3, 4, 5].map(i => `<span class="g-n" style="left:${12 + i * 14}%;top:${34 + (i * 7) % 50}px"></span>`).join('') + '</div>';
    const ns = $$('.g-n', a); let tent = 0, feito = false, tPar;
    const passa = som => { if (feito) return; feito = true; ns.forEach((n, i) => { n.style.left = (12 + i * 14) + '%'; n.style.top = (78 - i * 8) + 'px'; }); if (som) toca('g12-violino-3515', .9, '(the whole passage, on the violin)'); api.feito('The spirit goes ahead. The hand learns later.'); };
    a.addEventListener('pointerdown', e => { if (feito) return; tent++; ns.forEach(n => { n.style.left = rnd(4, 90) + '%'; n.style.top = rnd(24, 90) + 'px'; }); RU.rangido(); if (existe('g12-violino-3515')) toca('g12-violino-3515', .5, '', { ini: rnd(0, 3), dur: .2, junto: true });
      clearTimeout(tPar); tPar = setTimeout(() => passa(true), 2000); if (tent >= 3) setTimeout(() => passa(true), 500); else api.res('The notes run away from your finger.'); });
    a.addEventListener('pointerup', () => clearTimeout(tPar));
    return passa;
  },
  // G13 · a máscara: vestir e tirar; a rubrica alterna entre "É ele" e "É o personagem"
  13: (a, api) => {
    a.innerHTML = '<button class="g-rosto" type="button" aria-label="Put on or take off the mask"><span class="olhos"><i></i><i></i></span><svg class="mascara" viewBox="0 0 100 50" aria-hidden="true"><path fill="#f6efe0" stroke="#8a6a3a" d="M5 8c25-8 65-8 90 0 2 22-12 38-45 40C17 46 3 30 5 8z"/><ellipse cx="32" cy="22" rx="10" ry="6" fill="#2a2620"/><ellipse cx="68" cy="22" rx="10" ry="6" fill="#2a2620"/></svg></button>';
    const b = $('button', a); let veste = false;
    const muda = som => { veste = !veste; b.classList.toggle('veste', veste); api.res(veste ? "It's the character." : "It's him."); if (som) toca('g13-vaudeville-3516', .9, veste ? '(a vaudeville chord)' : '(the same chord, backwards)', { inverte: !veste }); if (veste) api.feito(veste ? "It's the character." : "It's him."); };
    b.onclick = () => muda(true); api.res("It's him.");
    return som => { if (!veste) muda(som); };
  },
  // G14 · o rádio: girar o botão; o chiado some, a valsa de harpa toca e a página dança
  14: (a, api, g) => {
    a.innerHTML = '<div class="g-radio"><div class="dial"><b style="left:8%">293</b><b style="left:32%">349</b><b style="left:56%">392</b><b style="left:80%">440</b><i class="agulha" style="left:5%"></i></div><div class="botao" role="slider" aria-label="Radio dial" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div></div>';
    const bt = $('.botao', a), ag = $('.agulha', a); let giro = 0, feito = false, ant = 0;
    const toca8 = som => { if (feito) return; feito = true; const pg = g.closest('.pg'); if (som) toca('g14-harpa-3517', .9, '(radio static, then a waltz on the harp)', { ms: 4000 });
      if (CFG.mov && pg) { pg.classList.add('valsa'); setTimeout(() => pg.classList.remove('valsa'), 8000); } setTimeout(() => api.feito('One, two, three.'), som ? 1500 : 0); };
    arrasto(bt, (dx, dy, e, fim, comeco) => { if (comeco) { ant = 0; return; } const d = dx - ant; ant = dx; giro = Math.max(0, Math.min(180, giro + d * 1.4)); bt.style.transform = `rotate(${giro * 2}deg)`; ag.style.left = (5 + giro / 180 * 82) + '%'; bt.setAttribute('aria-valuenow', giro / 1.8 | 0);
      if (!feito && Math.abs(d) > 1) RU.chiado(1 - giro / 180); if (giro >= 120) toca8(true); });
    return toca8;
  },
  // G15 · o osso vira nave
  15: (a, api) => {
    a.innerHTML = '<div class="g-ceu"><svg class="g-osso2" viewBox="0 0 70 20" aria-hidden="true"><path fill="#efe6d0" stroke="#a8987a" d="M8 4a5 5 0 017 3h40a5 5 0 117 3 5 5 0 11-7 3H15a5 5 0 11-7-3 5 5 0 010-6z"/></svg><svg class="g-nave" viewBox="0 0 110 30" aria-hidden="true"><path fill="#f4f4f0" d="M4 15c10-8 70-10 102 0-32 10-92 8-102 0z"/><rect x="40" y="12" width="30" height="2" fill="#9aa"/></svg></div>';
    const c = $('.g-ceu', a), o = $('.g-osso2', a); let feito = false;
    const vira = som => { if (feito) return; feito = true; if (som) toca('g15-subida-3518', .9, '(three rising notes)'); if (CFG.mov) { o.classList.add('voa'); setTimeout(() => c.classList.add('nave'), 1600); } else c.classList.add('nave'); api.feito('In one sharp cut, the bone becomes a ship.'); };
    arrasto(o, (dx, dy, e, fim) => { if (!fim) o.style.transform = `translateY(${Math.min(0, dy)}px)`; else { o.style.transform = ''; if (dy < -30) vira(true); } });
    return vira;
  },
  // G16 · o contágio: uma vela acende a vizinha, até a mesa inteira; a última é a da cadeira vazia
  16: (a, api) => {
    const n = 8; a.innerHTML = '<div class="g-velas">' + Array.from({ length: n }, (_, i) => `<button type="button" aria-label="Candle ${i + 1}${i === n - 1 ? ', in front of the empty chair' : ''}" class="${i === n - 1 ? 'vazia' : ''}"></button>`).join('') + '</div>';
    const vs = $$('button', a); let feito = false;
    const acende = (i0, som) => { if (feito) return; feito = true; const ordem = vs.map((_, i) => i).filter(i => i !== n - 1).sort((x, y) => Math.abs(x - i0) - Math.abs(y - i0)).concat([n - 1]);
      ordem.forEach((i, k) => setTimeout(() => { vs[i].classList.add('acesa'); if (som) toca('g16-violino-' + (k + 1), .8, '(a singing violin note)', { junto: true }); if (k === ordem.length - 1) api.feito("The empty chair's candle is the last."); }, (CFG.mov ? 380 : 0) * k)); };
    vs.forEach((v, i) => v.onclick = () => acende(i === n - 1 ? 0 : i, true));
    return som => acende(0, som);
  },
  // G17 · arrastar o tempo de 1913 até hoje: a vaia vira aplauso
  17: (a, api) => {
    const V = ['Get out!', 'Booo!', 'Scandal!', 'Silence!', '(whistles)', 'What a racket!'], P = ['(applause)', 'Bravo!', '(applause)', 'Bravo!', '(applause)', '(attentive silence)'];
    a.innerHTML = '<div class="g-tempo"><div class="g-plateia">' + V.map((v, i) => `<span data-i="${i}">${v}</span>`).join('') + '</div><label class="g-regua">1913<input type="range" min="1913" max="2026" value="1913" aria-label="Year">today</label></div>';
    const r = $('input', a), sp = $$('.g-plateia span', a); let feito = false, soou = false;
    const mostra = () => { const t = (r.value - 1913) / 113; sp.forEach((s, i) => { s.textContent = t > (i + 1) / 7 ? P[i] : V[i]; }); };
    r.addEventListener('input', () => { if (!soou) { soou = true; toca(+r.value < 1960 ? 'g17-fagote-3520' : 'g17-tutti-3520', .9, '(the high bassoon, alone)'); } mostra(); if (+r.value >= 2020 && !feito) { feito = true; toca('g17-tutti-3520', .9, '(the whole orchestra: the applause is the orchestra)'); api.feito('What calms us today was once booed.'); } });
    ['pointerdown', 'touchstart'].forEach(ev => r.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    return () => { r.value = 2026; mostra(); feito = true; api.feito('What calms us today was once booed.'); };
  },
  // G18 · a mandala de Nise: cada toque pinta o gomo e o seu espelho; completa, vai para a parede
  18: (a, api) => {
    const PAL = ['#c8503a', '#e0a83a', '#3f795c', '#2e4a79', '#b05379', '#f3d68a'];
    const cores = lerJ('mandala', null) || Array(13).fill(null);
    a.innerHTML = '<div class="g-mandala">' + mandalaSvg(cores.map(c => c || '#efe6d2'), 120) + '</div>';
    const viz = i => i === 12 ? 12 : (11 - i);
    let feito = false;
    const pinta = () => $$('path[data-gomo]', a).forEach(p => { const i = +p.dataset.gomo; p.setAttribute('fill', cores[i] || '#efe6d2'); });
    const completa = som => { feito = true; gravar('mandala', cores); if (som) toca('g18-acorde', .9, '(a viola chord)'); api.feito('Your mandala went to the cave wall.'); mandalaNasParedes(); marcasNaParede(); };
    $$('path[data-gomo]', a).forEach(p => p.addEventListener('click', () => { const i = +p.dataset.gomo, k = (PAL.indexOf(cores[i]) + 1) % PAL.length; cores[i] = PAL[k]; cores[viz(i)] = PAL[k]; pinta();
      toca('g18-viola-' + (i % 6 + 1), .8, '(a viola note)'); if (!feito && cores.slice(0, 12).every(Boolean)) completa(true); }));
    return som => { MANDALA_PADRAO.forEach((c, i) => cores[i] = c); pinta(); completa(som); };
  },
  // G19 · subir ao palco: escolher como a cena termina (a escolha é uma palavra-semente)
  19: (a, api, g) => {
    const O = [['descanso', 'Sit and listen to both'], ['firmeza', 'Put the stone on the table'], ['partilha', 'Show the stone to everyone']];
    a.innerHTML = '<div class="g-palco"><div class="fim"></div><div class="g-cortina e"></div><div class="g-cortina d"></div></div>';
    a.insertAdjacentHTML('afterend', '<div class="g-ops">' + O.map(o => `<button type="button" data-op="${o[0]}" aria-pressed="false">${o[1]}</button>`).join('') + '</div>');
    const pal = $('.g-palco', a), bts = $$('.g-ops button', g);
    const escolhe = (op, som) => { gravar('palco', op); bts.forEach(b => b.setAttribute('aria-pressed', b.dataset.op === op)); $('.fim', pal).textContent = O.find(o => o[0] === op)[1] + '.'; pal.classList.add('abre');
      if (som) toca('g19-violao-3522', .9, '(a steel-string guitar strum)'); api.feito('The curtain opens. Turn the page.'); mostraEscolha(); };
    bts.forEach(b => b.onclick = () => escolhe(b.dataset.op, true));
    const ja = lerJ('palco', null); if (ja && gestosFeitos.has(19)) escolhe(ja, false);
    return som => escolhe(lerJ('palco', null) || 'partilha', som);
  },
  // G20 · o brinde: a cada tim-tim, um mestre diz a sua resposta; no nono, o refrão de Respostas Geniais
  20: (a, api, g) => {
    a.innerHTML = '<button class="g-taca" type="button" aria-label="Raise the glass"><svg viewBox="0 0 70 110" aria-hidden="true"><path fill="#f6e4c8" fill-opacity=".35" stroke="#c9a45c" stroke-width="2" d="M12 6h46c0 26-8 40-23 42-15-2-23-16-23-42z"/><path fill="#7a1f2b" d="M14 18h42c-1 18-8 27-21 28-13-1-20-10-21-28z"/><path stroke="#c9a45c" stroke-width="2" d="M35 48v40M20 98h30"/></svg></button><div class="g-ditos"></div>';
    const b = $('button', a), ds = $('.g-ditos', a); let k = 0;
    const pos = [['l', 2], ['r', 2], ['l', 26], ['r', 26], ['l', 50], ['r', 50], ['l', 74], ['r', 74], ['c', 66]];
    const fim = () => { api.feito('To the truce. To strength. And the two of them drink together.'); const r = document.createElement('p'); r.className = 'refrao-bt'; r.innerHTML = `<button class="pill refrao pulsa" type="button" data-refrao="23"><i class="play" aria-hidden="true"></i><span>23 · Brilliant Answers</span></button>`; g.insertBefore(r, $('.g-res', g)); };
    b.onclick = () => { if (k >= D.brinde.length) { RU.timtim(k++); return; } const d = D.brinde[k]; RU.timtim(k); const el = document.createElement('span'); el.className = 'g-dito'; el.style.setProperty('--v', d.cor); const [lado, y] = pos[k]; if (lado === 'l') el.style.left = '1%'; else if (lado === 'r') el.style.right = '1%'; else { el.style.left = '50%'; el.style.transform = 'translateX(-50%)'; } el.style.top = y + '%'; el.innerHTML = `<b>${d.n}</b>${d.t}`; ds.appendChild(el); k++;
      if (k === D.brinde.length) fim(); else api.res(`${k} of ${D.brinde.length} answers.`); };
    return () => { ds.innerHTML = ''; a.insertAdjacentHTML('afterend', '<ul class="g-ditos-lista">' + D.brinde.map(d => `<li><b style="color:${d.cor}">${d.n}:</b> ${d.t}</li>`).join('') + '</ul>'); k = D.brinde.length; fim(); };
  },
  // G21 · o piano da manhã: Casals toca Bach; a luz da página clareia
  21: (a, api, g) => {
    a.innerHTML = '<button class="g-teclado" type="button" aria-label="Touch the keyboard">' + '<i></i>'.repeat(14) + '</button>';
    const toque = som => { const pg = g.closest('.pg'); if (pg) pg.classList.add('clareia'); if (som) toca('g21-piano-3524', 1, '(Casals plays a Bach prelude)', { ms: 5000 }); api.feito('It is a blessing on the house.'); };
    $('button', a).onclick = () => toque(true);
    return toque;
  },
  // G23 · o nome: só na tela, nunca salvo nem enviado
  23: (a, api, g) => {
    a.insertAdjacentHTML('afterend', '<div class="g-nome"><input type="text" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="The name of whoever stayed" placeholder="the name of whoever stayed"><p><button class="pill mini" type="button" data-n="ok"><span>Done</span></button><button class="pill mini" type="button" data-n="pular"><span>Skip</span></button></p></div>');
    const inp = $('input', g);
    ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => inp.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    const vai = (pular, som) => { nomeLeitor = pular ? '' : inp.value.trim().slice(0, 40); api.feito(nomeLeitor ? 'This name is not saved: it exists only here, on this screen.' : 'No name. The sentence stays as it is.');
      if (som) { legenda('(silence)', 1200); setTimeout(() => toca('flauta-re', .9, '(bone flute: a single D)', { dur: 2.2 }), 1300); } $$('#frase-sobra').forEach(f => f._feita = false); setTimeout(avanca, som ? 2600 : 300); };
    $('[data-n="ok"]', g).onclick = () => vai(false, true); $('[data-n="pular"]', g).onclick = () => vai(true, true);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); vai(false, true); } });
    return () => vai(true, false);
  }
};
function flauta(a, api, quinto) {
  const furos = ['ré', 'fá', 'sol', 'lá', quinto ? 'fá#' : null];
  a.innerHTML = '<div class="g-flauta"><div class="osso-f"></div>' + furos.map((n, i) => `<button class="g-furo${!n ? ' mudo' : ''}" type="button" style="left:${16 + i * 17}%" aria-label="Hole ${i + 1}${n ? ': ' + NOTA[n] : ', no note'}"></button>`).join('') + '</div>';
  const fs = $$('.g-furo', a), tocou = new Set(); let feito = false;
  const fim = som => { if (feito) return; feito = true;
    const seq = quinto ? ['ré', 'fá#', 'sol', 'lá', 'ré2'] : ['ré', 'fá', 'sol', 'lá'];
    if (som) setTimeout(() => frase(seq, quinto ? '(the flute plays by itself: D · F♯ · G · A · D)' : '(the host plays: D · F · G · A — and it does not land)', 520), 500);
    if (quinto) { const pg = a.closest('.pg'); if (pg) setTimeout(() => pg.classList.add('luz-plena'), som ? 2600 : 0); }
    api.feito(quinto ? 'The last note lands, at last.' : 'The last note hangs in the air.'); };
  fs.forEach((f, i) => f.onclick = () => { f.classList.add('soou');
    if (i === 4 && !quinto) { RU.sopro('(the fifth hole: only a breath, no note)'); return; }
    if (i === 4 && quinto) { notaFl('fá#'); legenda('(bone flute: F♯)', 1200); if (tocou.size >= 0) setTimeout(() => fim(true), 900); return; }
    notaFl(furos[i]); legenda(`(bone flute: ${NOTA[furos[i]]})`, 1000); tocou.add(i); if (!quinto && tocou.size === 4) fim(true); });
  return fim;
}
function aplicaGestos() {
  document.body.classList.toggle('sem-gestos', !CFG.gestos);
  if (!CFG.gestos) $$('.gesto').forEach(g => { if (!g.classList.contains('feito') && g._mostrar) g._mostrar(false); });
}
function revela(n) { $$(`[data-rev="${n}"]`).forEach(x => x.classList.add('on')); }
function armaGesto(g) {
  const k = +g.dataset.g, area = $('.g-area', g), res = $('.g-res', g);
  if (!G[k]) return;
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => area.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  const api = { res: t => { res.textContent = t; },
    feito: t => { res.textContent = t; revela(k); if (!g.classList.contains('feito')) { g.classList.add('feito'); gestosFeitos.add(k); gravar('gestos', [...gestosFeitos]); } } };
  const mostrar = G[k](area, api, g);
  g._mostrar = som => mostrar(som);
  $('.mostrar', g).onclick = () => mostrar(true);
  if (gestosFeitos.has(k) && [0, 1, 2, 5, 6, 9, 10, 13, 14, 15, 17, 20, 21, 22].includes(k)) revela(k);
  if (!CFG.gestos) mostrar(false);
}
$$('#fonte .gesto').forEach(armaGesto);
aplicaGestos();

/* ---------------- montar e remontar ---------------- */
let rt, larg = innerWidth;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(innerWidth - larg) > 40 || !matchMedia('(pointer:coarse)').matches) { larg = innerWidth; monta(); } }, 300); });
monta();
window.__banquete = { ir: irLp, irEl: sel => { const el = document.querySelector(sel); const i = telas.findIndex(t => t.page.contains(el)); if (i >= 0) irTela(i); return i; }, telas: () => telas.length, primeira: id => primeira[id] };
})();
