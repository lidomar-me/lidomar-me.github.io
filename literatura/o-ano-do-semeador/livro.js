/* O Ano do Semeador · livro digital (v1, 14/12/2026)
   - O texto está todo no HTML (main#fonte), em páginas lógicas (section.lp). Aqui elas viram telas:
     cada página lógica começa numa tela nova e, se não couber, continua na seguinte, sempre cortando
     entre parágrafos. Antes de cortar, a aquarela desce de 42% para 38% da altura (a letra nunca diminui).
   - Memória só no aparelho (localStorage, sempre com try/catch). Nada é enviado.
   - Sons: nenhum antes do primeiro toque; nunca dois ao mesmo tempo; todo som tem legenda. */
(function () {
'use strict';
const D = window.SEMEADOR, M = D.meses;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const K = D.k || 'semeador-';
// edição em inglês (/en/): D.tr traduz os textos da interface (exatos) e D.trp os que levam nomes ou números; D.base sobe um nível nos caminhos
const TR = D.tr || {}, TRP = (D.trp || []).map(([a, b]) => [new RegExp(a), b]);
const T = s => { if (typeof s !== 'string' || !s) return s; if (s in TR) return TR[s]; for (const [re, b] of TRP) if (re.test(s)) return s.replace(re, b); return s; };
const BASE = D.base || '';
function traduzDom(r) { if (!D.tr) return; r.querySelectorAll('[aria-label],[title]').forEach(e => { ['aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v && T(v) !== v) e.setAttribute(a, T(v)); }); }); }
const lerJ = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
document.body.classList.remove('sem-js');

const MES_AGORA = (new Date().getMonth() + 3) % 12;          // outubro = 0
const REDUZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CFG = Object.assign({ som: false, mov: !REDUZ, gestos: true }, lerJ('cfg', {}));
let escolheuSom = lerJ('cfg', null) !== null && 'som' in (lerJ('cfg', {}) || {});
let palavra = lerJ('palavra', ''), caderno = lerJ('caderno', {}), modo = lerJ('modo', 'corrido');
const gestosFeitos = new Set(lerJ('gestos', [])), lidos = new Set(lerJ('lidos', []));
let frase = lerJ('frase', '');
const salvaCfg = () => gravar('cfg', CFG);

/* ---------------- legenda ---------------- */
const leg = $('#legenda'); let tLeg;
function legenda(t, ms = 2800) { if (!t) return; leg.textContent = T(t); leg.classList.add('on'); clearTimeout(tLeg); tLeg = setTimeout(() => leg.classList.remove('on'), ms); }

/* ---------------- som (Web Audio: o volume funciona também no iPhone) ---------------- */
let AC = null; const BUF = {}; let atual = null; let refraoTocando = null;
const faixaAu = new Audio(); faixaAu.preload = 'none'; let faixaN = null;   // a faixa inteira, tocada dentro do livro
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function destrava() { const c = ctx(); if (!c) return; if (c.state !== 'running') c.resume().catch(() => {});
  try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {} }
['touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, () => { if (CFG.som && (!AC || AC.state !== 'running')) destrava(); }, { capture: true, passive: true }));
function ctx() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
async function buffer(f) {
  if (BUF[f]) return BUF[f];
  BUF[f] = fetch(BASE + 'sons/' + f + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, erro) => ctx().decodeAudioData(b, ok, erro)));
  return BUF[f];
}
function para(fade = .4) {
  if (!atual) return; const a = atual; atual = null;
  try { const t = AC.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(a.g.gain.value, t); a.g.gain.linearRampToValueAtTime(0, t + fade); a.stop(t + fade + .05); } catch (e) {}
  if (a.fim) a.fim();
}
function nodo(vol) { const g = AC.createGain(); g.gain.value = vol; g.connect(AC.destination); return g; }
// arquivo do álbum
async function toca(f, vol, txt, fim) {
  if (!CFG.som || !ctx()) return null;
  para(); const meu = {}; atual = meu; meu.fim = fim;
  let b; try { b = await buffer(f); } catch (e) { return null; }
  if (atual !== meu) return null;
  const s = AC.createBufferSource(); s.buffer = b; const g = nodo(0); s.connect(g);
  const t = AC.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .05);
  s.start(); meu.g = g; meu.stop = w => s.stop(w); s.onended = () => { if (atual === meu) { atual = null; if (fim) fim(); } };
  legenda(txt); return meu;
}
// ruídos feitos em código (sem arquivo)
function ruido(seg, rosa) {
  const n = AC.sampleRate * seg, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let x = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; x = rosa ? .97 * x + .03 * w * 6 : w; d[i] = rosa ? x : w; }
  return b;
}
function sintetico(txt, monta, dur) {
  if (!CFG.som || !ctx() || faixaToca()) return null;
  para(.25); const g = nodo(0), fontes = monta(g, AC.currentTime) || [], meu = { g, stop: w => fontes.forEach(f => { try { f.stop(w); } catch (e) {} }) };
  atual = meu; legenda(txt); setTimeout(() => { if (atual === meu) atual = null; }, dur * 1000 + 300); return meu;
}
const SOM = {
  vento: () => sintetico('(o vento)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(3.2, true); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + 1.4); f.frequency.linearRampToValueAtTime(380, t + 3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + 1); g.gain.linearRampToValueAtTime(0, t + 3); s.connect(f).connect(g); s.start(t); return [s]; }, 3),
  chuva: (seg = 4, txt = '(chuva fina sobre a terra)') => sintetico(txt, (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(seg + .2); const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400;
    const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 7000; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .8); g.gain.setValueAtTime(.16, t + seg - 1); g.gain.linearRampToValueAtTime(0, t + seg);
    s.connect(f).connect(l).connect(g); s.start(t); const gotas = [];
    for (let i = 0; i < seg * 14; i++) { const o = AC.createOscillator(), gg = AC.createGain(), tt = t + .3 + Math.random() * (seg - .6); o.frequency.value = 2500 + Math.random() * 3000; gg.gain.setValueAtTime(0, tt); gg.gain.linearRampToValueAtTime(.05, tt + .003); gg.gain.exponentialRampToValueAtTime(.0001, tt + .04); o.connect(gg).connect(g); o.start(tt); o.stop(tt + .05); gotas.push(o); }
    return [s, ...gotas]; }, seg),
  moeda: () => sintetico('(uma moeda)', (g, t) => { g.gain.value = .25; return [2200, 3400].map(fq => { const o = AC.createOscillator(), gg = AC.createGain(); o.frequency.value = fq; gg.gain.setValueAtTime(.5, t); gg.gain.exponentialRampToValueAtTime(.0001, t + .6); o.connect(gg).connect(g); o.start(t); o.stop(t + .65); return o; }); }, .7),
  porta: () => sintetico('(o rangido dos portões)', (g, t) => { const o = AC.createOscillator(), v = AC.createOscillator(), vg = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(70, t + .8);
    v.frequency.value = 7; vg.gain.value = 9; v.connect(vg).connect(o.frequency); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .1); g.gain.linearRampToValueAtTime(0, t + .8); o.connect(f).connect(g); o.start(t); v.start(t); o.stop(t + .85); v.stop(t + .85); return [o, v]; }, .9),
  multidao: () => sintetico('(a multidão, ao longe)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(3.5, true); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.4); s.connect(f).connect(g); s.start(t); return [s]; }, 3.5),
  massa: () => sintetico('(a massa)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(.2); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    g.gain.setValueAtTime(.7, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); s.connect(f).connect(g); s.start(t); return [s]; }, .25),
  barro: () => sintetico('(a pedra no escuro e o barro se quebrando)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(1.6); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const d = AC.createDelay(); d.delayTime.value = .22; const fb = AC.createGain(); fb.gain.value = .45; g.gain.value = .5;
    const e = AC.createGain(); e.gain.setValueAtTime(0, t); e.gain.setValueAtTime(0, t + .35); e.gain.linearRampToValueAtTime(.8, t + .36); e.gain.exponentialRampToValueAtTime(.001, t + .6);
    s.connect(f).connect(e); e.connect(g); e.connect(d); d.connect(fb).connect(d); d.connect(g); s.start(t); return [s]; }, 1.8),
  folha: () => sintetico('(a folha do calendário)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(.4); const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); s.connect(f).connect(g); s.start(t); return [s]; }, .4),
  assobio: () => sintetico('(o vento leva as letras)', (g, t) => { const o = AC.createOscillator(); o.frequency.setValueAtTime(1100, t); o.frequency.linearRampToValueAtTime(1165, t + 1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .3); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(g); o.start(t); o.stop(t + 1.05);
    const s = AC.createBufferSource(); s.buffer = ruido(1.1); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; const sg = AC.createGain(); sg.gain.value = .08; s.connect(f).connect(sg).connect(g); s.start(t); return [o, s]; }, 1.1),
  sopro: () => sintetico('(o sopro na eira)', (g, t) => { const s = AC.createBufferSource(); s.buffer = ruido(2.2); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .4); g.gain.linearRampToValueAtTime(0, t + 2); s.connect(f).connect(g); s.start(t); return [s]; }, 2.2)
};
const ESTACAO = { outono: ['estacao-outono', 'Sementes ao Vento'], inverno: ['estacao-inverno', 'Na Beira da Estrada'], primavera: ['estacao-primavera', 'Setenta Vezes Sete'], verao: ['estacao-verao', 'Lâmpadas da Noite'] };

/* ---------------- botão de som e ajustes ---------------- */
const btSom = $('#bt-som');
function aplicaSom() { btSom.setAttribute('aria-pressed', CFG.som); btSom.lastChild.textContent = T(CFG.som ? 'Som' : 'Sem som'); if (!CFG.som) { para(.2); refraoBt(false); if (faixaN) faixaAu.pause(); } }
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

/* ---------------- páginas lógicas ---------------- */
const fonte = $('#fonte');
const LPS = $$('.lp', fonte).map(s => ({ s, id: s.id, parte: s.dataset.parte, mes: s.dataset.mes != null ? +s.dataset.mes : null, est: s.dataset.est || null, blocos: [...s.children] }));
const LPI = Object.fromEntries(LPS.map((l, i) => [l.id, i]));
let telas = [], primeira = {}, livro = null, W = 0, H = 0;

function tamanho() {
  const r = $('#palco').getBoundingClientRect();
  let h = Math.floor(r.height), w = Math.floor(h / 1.42);
  const duplo = r.width >= w * 2 + 16 && r.width > 760;
  if (!duplo) { w = Math.floor(Math.min(r.width, h / 1.2)); if (h > w * 1.75) h = Math.floor(w * 1.75); }
  return [w, h];
}
function novaTela(lp, cont) {
  const page = document.createElement('div'); page.className = 'page'; page.style.width = W + 'px'; page.style.height = H + 'px';
  const pg = document.createElement('div'); pg.className = 'pg p-' + lp.parte + (lp.parte === 'capa' ? ' capa sem-rod' : '') + (lp.parte === 'notas' ? ' notas' : '') + (lp.est ? ' est-' + lp.est : '') + (cont ? ' cont' : '');
  pg.dataset.lp = lp.id;
  const pc = document.createElement('div'); pc.className = 'pc'; pg.appendChild(pc);
  if (lp.parte !== 'capa') pg.insertAdjacentHTML('beforeend', '<div class="rod"><button type="button" data-ir="sumario-p">☰ ' + T('Sumário') + '</button><span class="n"></span><button type="button" data-ir="notas-1">✎ ' + T('Notas do campo') + '</button></div>');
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
  // devolve os blocos às páginas lógicas (para poder paginar de novo num outro tamanho)
  LPS.forEach(l => l.blocos.forEach(b => l.s.appendChild(b)));
  $$('.aq.menor').forEach(f => f.classList.remove('menor'));
  const med = document.createElement('div'); med.className = 'medidor'; document.body.appendChild(med);
  telas = []; primeira = {};
  try { eiraMonta(); } catch (e) {}   // os grãos da eira entram antes de medir, para a página já nascer com eles
  $$('[data-pn]').forEach(el => { el.textContent = '000'; });   // reserva o lugar do número (preenchido no fim): sem isso a linha do sumário cresce depois de medida
  const guarda = document.createDocumentFragment();   // telas prontas saem do medidor (medir fica rápido)
  for (const lp of LPS) {
    if (med.firstChild) guarda.appendChild(med.firstChild);
    let page = novaTela(lp, false); med.appendChild(page); let pc = $('.pc', page);
    primeira[lp.id] = telas.length; telas.push({ page, lp });
    if (lp.parte === 'capa') { lp.blocos.forEach(b => pc.appendChild(b)); continue; }
    const fila = [...lp.blocos];
    while (fila.length) {
      const b = fila.shift();
      pc.appendChild(b);
      if (!passa(pc)) continue;
      const fig = $('.aq:not(.peq):not(.menor)', pc);
      if (fig) { fig.classList.add('menor'); if (!passa(pc)) continue; }
      // parágrafo longo: o que cabe fica nesta tela e o resto continua na próxima (corte entre frases)
      const resto = parte(pc, b);
      if (resto) { guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp }); fila.unshift(resto); continue; }
      if (pc.children.length > 1) {
        pc.removeChild(b);
        const leva = [];
        if (b.classList.contains('kp') && pc.children.length > 1) leva.unshift(pc.removeChild(pc.lastElementChild));
        while (pc.children.length > 1 && pc.lastElementChild.classList.contains('kn')) leva.unshift(pc.removeChild(pc.lastElementChild));
        guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp });
        leva.forEach(x => pc.appendChild(x)); pc.appendChild(b);
        if (passa(pc)) { const f2 = $('.aq:not(.peq):not(.menor)', pc); if (f2) f2.classList.add('menor'); }
      }
      if (passa(pc) && pc.contains(b)) { const r2 = parte(pc, b);
        if (r2) { guarda.appendChild(page); page = novaTela(lp, true); med.appendChild(page); pc = $('.pc', page); telas.push({ page, lp }); fila.unshift(r2); continue; } }
      if (passa(pc)) page.firstChild.classList.add('rola');   // um parágrafo maior que a tela inteira: último recurso
    }
  }
  if (med.firstChild) guarda.appendChild(med.firstChild);
  telas.forEach((t, i) => { const n = $('.rod .n', t.page); if (n) n.textContent = i + 1;
    $$('[data-pn]', t.page).forEach(el => { const k = primeira[el.dataset.pn]; el.textContent = k == null ? '' : k + 1; }); });
  return med;
}

/* ---------------- folhear ---------------- */
let atualTela = 0, pronto = false;
function posicaoSalva() { const p = lerJ('pos', null); if (!p || !(p.id in primeira)) return null; return Math.min(primeira[p.id] + (p.off || 0), telas.length - 1); }
// âncoras: #<página lógica> (ex.: #marco-3, que o livro grava ao folhear) ou os nomes curtos (#outubro, #cena-marco, #nota-marco, #ficha…);
// iguais nas duas edições, para a troca PT · EN cair no mesmo lugar
const ALIAS = { sumario: 'sumario-p', prefacio: 'pref-1', guia: 'guia-1', notas: 'notas-1', ano: 'ano-agricola' };
function telaDaAncora(h) {
  h = decodeURIComponent(h || '').replace(/^#/, ''); if (!h) return null;
  if (ALIAS[h]) h = ALIAS[h];
  let m = h.match(/^cena-(\w+)$/); if (m) h = m[1] + '-2';
  m = h.match(/^nota-(\w+)$/); if (m) { const k = M.findIndex(x => x.slug === m[1]); const n = document.querySelector(`.nota[data-nota-mes="${k}"]`); const pg = n && n.closest('.pg'); h = pg ? pg.dataset.lp : 'notas-1'; }
  if (M.some(x => x.slug === h)) h += '-1';
  return h in primeira ? primeira[h] : null;
}
function telaInicial() {
  const q = new URLSearchParams(location.search).get('p'); if (q) return Math.max(0, Math.min(telas.length - 1, +q - 1));
  const ha = telaDaAncora(location.hash); if (ha != null) return ha;
  const s = posicaoSalva();
  if (modo === 'mes') {
    const id = M[MES_AGORA].slug + '-'; const p = lerJ('pos', null);
    if (s != null && p && p.id.startsWith(id)) return s;
    return primeira[id + '1'];
  }
  return 0;
}
async function monta() {
  if (!document.fonts || !document.fonts.load) {} else { try { await Promise.all(['18px "EB Garamond"', 'italic 18px "EB Garamond"', '600 18px "EB Garamond"', '18px "IM Fell English"', 'italic 18px "IM Fell English"'].map(f => document.fonts.load(f))); } catch (e) {} }
  let ref = null;
  if (livro) { const t = telas[livro.getCurrentPageIndex()]; if (t) ref = { id: t.lp.id, off: livro.getCurrentPageIndex() - primeira[t.lp.id] }; try { livro.destroy(); } catch (e) {} livro = null; $('#palco').innerHTML = '<div id="livro"></div>'; }
  [W, H] = tamanho();
  document.documentElement.style.setProperty('--pw', W + 'px');
  document.documentElement.style.setProperty('--ph', H + 'px');
  const med = paginar();
  const el = $('#livro');
  telas.forEach((t, i) => { if (i === 0 || i === telas.length - 1) t.page.dataset.density = 'hard'; el.appendChild(t.page); });
  med.remove();
  const ini = ref ? Math.min(primeira[ref.id] + ref.off, telas.length - 1) : (pronto ? atualTela : telaInicial());
  livro = new St.PageFlip(el, { width: W, height: H, size: 'fixed', showCover: true, usePortrait: true, maxShadowOpacity: .3, mobileScrollSupport: false, clickEventForward: true, disableFlipByClick: true, useMouseEvents: false, flippingTime: CFG.mov ? 700 : 1, startPage: ini, drawShadow: CFG.mov });
  livro.loadFromHTML($$('.page', el));
  livro.on('flip', e => chegou(e.data));
  livro.on('changeOrientation', () => barra());
  atualTela = ini; pronto = true; chegou(ini, true);
  continuar();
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
  // uma página por tela: o folhear não volta, então a página anterior entra com um esmaecido rápido
  const pal = $('#palco'), alvo = i - 1;
  if (!CFG.mov) { livro.turnToPage(alvo); chegou(alvo); return; }
  pal.style.transition = 'opacity .16s'; pal.style.opacity = 0;
  setTimeout(() => { livro.turnToPage(alvo); chegou(alvo); pal.style.opacity = 1; }, 160); }

/* o que acontece ao chegar numa tela */
let anterior = -1;
function chegou(i, inicio) {
  const de = anterior; anterior = i; atualTela = i;
  const vis = visiveis(); const t = telas[i]; if (!t) return;
  // memória: onde o leitor está, e os capítulos lidos (a semente cresce)
  if (t.lp.parte !== 'capa') gravar('pos', { id: t.lp.id, off: i - primeira[t.lp.id] });
  if (pronto) try { history.replaceState(null, '', t.lp.parte === 'capa' ? location.pathname + location.search : '#' + t.lp.id); } catch (e) {}
  vis.forEach(k => { const l = telas[k] && telas[k].lp; if (l && l.parte === 'verso' && !lidos.has(l.mes)) { lidos.add(l.mes); gravar('lidos', [...lidos]); semente(); } });
  barra(); vis.forEach(k => telas[k] && aoMostrar(telas[k]));
  if (inicio || faixaToca()) return;
  // som da virada: um só, e só ao chegar no começo de uma parte (decisão do autor, 14/12/2026)
  // · a música da estação toca na primeira página de cada capítulo
  // · na abertura (capa, prefácio, sumário e Antes de semear) toca a do outono
  if (refraoTocando) refraoBt(false);
  const comeco = vis.map(k => telas[k]).find(x => x && primeira[x.lp.id] === telas.indexOf(x) && /^(capa|pref-1|sumario-p|guia-1|eira|colheita|chuva|[a-z]+-1)$/.test(x.lp.id));
  if (!comeco) return;
  const id = comeco.lp.id;
  if (id === 'colheita') { toca('colheita-acorde', 1, '(o acorde final de Tempo de Colheita)'); return; }
  if (id === 'chuva') { SOM.chuva(4); return; }
  if (id === 'eira') { SOM.vento(); return; }
  const est = comeco.lp.est || 'outono', [f, nome] = ESTACAO[est];
  toca(f, .3, `(abertura de ${nome})`);
}
function aoMostrar(t) {
  $$('.gesto', t.page).forEach(g => { if (g.classList.contains('feito') && CFG.gestos) armaGesto(g); if (g._mostra) g._mostra(); });
  if (t.lp.id === 'eira') eiraMonta();
  if (t.lp.id === 'colheita') multiplica();
}

/* barra abaixo da página: o refrão do capítulo (não cobre o texto) */
function barra() {
  const b = $('#barra');
  if (faixaN) {   // a faixa inteira tocando: o player fica no rodapé enquanto se folheia
    const m = M[+faixaN - 1], on = !faixaAu.paused;
    b.dataset.mes = ''; b.innerHTML = `<button class="pill" type="button" id="bt-faixa" aria-pressed="${on}"><i class="pi play" aria-hidden="true">${on ? '❚❚' : '▶'}</i><span>${m.nn} ${m.faixa}<small id="faixa-t">${tempoFaixa()}</small></span></button><button class="nav fx-x" type="button" id="bt-faixa-x" aria-label="Fechar a faixa">✕</button>`;
    $('#bt-faixa').onclick = () => tocaFaixa(faixaN); $('#bt-faixa-x').onclick = fechaFaixa; return;
  }
  const vis = visiveis().map(k => telas[k]).filter(Boolean);
  const v = vis.find(t => t.lp.parte === 'verso');
  if (!v) { b.innerHTML = ''; b.dataset.mes = ''; return; }
  const m = M[v.lp.mes];
  if (b.dataset.mes == v.lp.mes && b.innerHTML) return;
  b.dataset.mes = v.lp.mes;
  b.innerHTML = `<button class="pill" type="button" id="bt-refrao"><i class="pi play" aria-hidden="true">▶</i><span>${T('Refrão')} · ${m.faixa}</span></button><button class="ouvir" type="button" data-faixa="${m.nn}">${T('Ouvir a faixa inteira')}</button>`;
  $('#bt-refrao').onclick = () => { if (refraoTocando) { refraoBt(false); return; } if (!CFG.som) ligaSom(true);
    if (faixaN) fechaFaixa(); refraoBt(true); toca('refrao-' + m.nn, 1, `(refrão de ${m.faixa})`, () => refraoBt(false, true)); };
}
/* a faixa inteira toca dentro do livro (o leitor não sai da página) */
const mmss = x => isFinite(x) ? `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}` : '';
function tempoFaixa() { return faixaAu.duration ? `${mmss(faixaAu.currentTime)} / ${mmss(faixaAu.duration)}` : T(faixaAu.paused ? 'pausada' : 'carregando…'); }
const faixaToca = () => faixaN && !faixaAu.paused;
function tocaFaixa(nn) {
  if (faixaN === nn && !faixaAu.paused) { faixaAu.pause(); barra(); return; }
  if (!CFG.som) ligaSom(true);
  if (refraoTocando) refraoBt(false); para(.3);
  if (faixaN !== nn) {
    // primeiro a faixa já baixada pelas músicas off-line do site (toca com ou sem internet, pelo ?off=1,
    // que o service worker entrega do aparelho em trechos, como o player do iPhone pede); senão, da rede.
    // Tudo no mesmo toque: o iPhone só deixa tocar se o play() vier direto do toque.
    const arq = '/audio/f/parabolas-' + nn + '.mp3', baixada = FAIXAS_OFF.has(nn) && navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!baixada && !navigator.onLine) { legenda(SEM_REDE, 2600); return; }
    faixaN = nn; faixaAu.src = baixada ? arq + '?off=1' : arq;
  }
  tocaFaixa2(nn);
}
// faixas do álbum já baixadas pelas músicas off-line do site (verificado ao abrir o livro)
const FAIXAS_OFF = new Set();
if ('caches' in window) caches.open('lido-off').then(c => c.keys()).then(ks => ks.forEach(k => { const m = new URL(k.url).pathname.match(/^\/audio\/f\/parabolas-(\d\d)\.mp3$/); if (m) FAIXAS_OFF.add(m[1]); })).catch(() => {});
function tocaFaixa2(nn) {
  faixaAu.play().catch(() => {}); const m = M[+nn - 1]; legenda(`(${m.nn} ${m.faixa}, a faixa inteira)`);
  if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: m.faixa, artist: 'Lidomar', album: 'Parábolas' }); } catch (e) {}
  barra();
}
function fechaFaixa() { faixaAu.pause(); faixaN = null; $('#barra').innerHTML = ''; barra(); }
faixaAu.addEventListener('timeupdate', () => { const t = $('#faixa-t'); if (t) t.textContent = tempoFaixa(); });
['play', 'pause'].forEach(ev => faixaAu.addEventListener(ev, () => { const bt = $('#bt-faixa'); if (bt) { bt.querySelector('.pi').textContent = faixaAu.paused ? '▶' : '❚❚'; bt.setAttribute('aria-pressed', !faixaAu.paused); } }));
faixaAu.addEventListener('ended', fechaFaixa);
faixaAu.addEventListener('error', () => { if (faixaN && faixaAu.src) { fechaFaixa(); legenda(navigator.onLine ? 'A faixa não carregou. Toque de novo.' : SEM_REDE, 2600); } });
function refraoBt(on, acabou) {
  const bt = $('#bt-refrao'); if (bt) { bt.querySelector('.pi').textContent = on ? '■' : '▶'; bt.setAttribute('aria-pressed', on); }
  if (!on && refraoTocando && !acabou) para(.4);
  refraoTocando = on || null;
}

/* ---------------- toques: botões e campos não viram a página ---------------- */
const INTERATIVO = '#palco button, #palco a, #palco textarea, #palco input, #palco .g-area, #palco .graos, #palco .roda, #palco .gezer';
const AREAS = '.g-area, .graos, .gezer, .roda';
['pointerdown', 'mousedown', 'touchstart'].forEach(ev => {
  document.addEventListener(ev, e => { if (e.target.closest(INTERATIVO) && !e.target.closest(AREAS)) e.stopPropagation(); }, { capture: true, passive: true });
  // nas áreas de gesto, o toque chega primeiro à área e só depois é barrado (o livro não vira)
  $$(AREAS).forEach(a => a.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
});
document.addEventListener('click', e => {
  const fx = e.target.closest('[data-faixa], a[href*="lidomar.art/#parabolas-"]');
  if (fx) { const nn = fx.dataset.faixa || (fx.getAttribute('href').match(/#parabolas-(\d\d)/) || [])[1]; if (nn) { e.preventDefault(); tocaFaixa(nn); return; } }
  const gd = e.target.closest('[data-guardar]'); if (gd) { e.preventDefault(); const k = gd.dataset.guardar, t = $('#cad-' + k);
    caderno[k] = t.value; gravar('caderno', caderno); eiraFeita = false; t.blur();
    const ok = gd.parentNode.querySelector('.cad-ok'); ok.textContent = T(t.value.trim() ? 'Guardado neste aparelho ✓' : 'Nada escrito ainda.');
    legenda(t.value.trim() ? 'Resposta guardada. Ela volta na eira, em setembro.' : 'Escreva algo antes de guardar.', 3000); return; }
  const ir = e.target.closest('[data-ir]'); if (ir) { e.preventDefault(); irLp(ir.dataset.ir); return; }
  const sg = e.target.closest('[data-nota]'); if (sg) { e.preventDefault(); abreNota(+sg.dataset.nota); return; }
  if (e.target.closest('[data-compartilhar]')) { e.preventDefault(); compartilha(); return; }
  if (e.target.closest('[data-levar]')) { e.preventDefault(); levar(); return; }
  const md = e.target.closest('[data-modo]'); if (md) { modo = md.dataset.modo; gravar('modo', modo); marcaModo(); legenda(modo === 'mes' ? `Na próxima visita, o livro abre em ${M[MES_AGORA].nome.toLowerCase()}.` : 'O livro abre na capa, do começo.', 3600); return; }
});
let ini = null; const palco = $('#palco');
palco.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, Date.now()]; }, true);
palco.addEventListener('pointerup', e => { if (!ini || e.target.closest(INTERATIVO)) return; const dx = e.clientX - ini[0], dy = e.clientY - ini[1];
  // o arrastar é tratado aqui: para a esquerda avança, para a direita volta
  if (Math.abs(dx) > 45 && Math.abs(dy) < Math.abs(dx) && Date.now() - ini[2] < 1000 && livro) { ini = null; if (dx < 0) avanca(); else volta(); } }, true);
palco.addEventListener('click', e => {
  if (!livro || e.target.closest(INTERATIVO)) return;
  if (ini && (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 10 || Date.now() - ini[2] > 600)) return;
  const r = ($('#palco .stf__parent') || $('#livro')).getBoundingClientRect(); const x = (e.clientX - r.left) / r.width;
  if (livro.getOrientation() === 'portrait') { if (x > .35) avanca(); else volta(); return; }
  if (livro.getCurrentPageIndex() === 0) { if (x > .5) avanca(); return; }
  if (x > .5) avanca(); else volta();
});
$('#ant').onclick = volta; $('#prox').onclick = avanca;
addEventListener('hashchange', () => { const i = telaDaAncora(location.hash); if (i != null && i !== atualTela) irTela(i); });
// no Safari do iPad, em certos tamanhos de tela, uma camada invisível do folhear cobre os botões ‹ ›:
// o toque é conferido pela posição e a página vira mesmo assim (o clique que viria depois é descartado)
let viaPonto = 0;
const sobre = (e, el) => { const r = el.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
document.addEventListener('pointerup', e => { if (!e.target.closest || !e.target.closest('#palco')) return;
  for (const [id, f] of [['prox', avanca], ['ant', volta]]) { const el = document.getElementById(id); if (el && sobre(e, el)) { viaPonto = Date.now(); f(); return; } } }, true);
document.addEventListener('click', e => { if (Date.now() - viaPonto < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', e => { if (e.target.closest('textarea,input')) return; if (e.key === 'ArrowRight') avanca(); else if (e.key === 'ArrowLeft') volta(); else if (e.key === 'Escape') { fechaNota(); fechaCfg(); } });
$('#sair').addEventListener('touchend', e => { e.preventDefault(); location.href = '/#literatura'; }, { passive: false });

/* ---------------- capa ---------------- */
let capaMolhou = false;
document.addEventListener('pointerdown', e => {
  const pg = e.target.closest('.pg.capa'); if (!pg || capaMolhou || e.target.closest('a,button')) return;
  capaMolhou = true; $$('.pg.capa').forEach(p => p.classList.add('molhada'));
  setTimeout(() => { if (!faixaToca()) toca('estacao-outono', .3, '(abertura de Sementes ao Vento)'); }, 60);
}, true);
function continuar() {
  const b = $('.continuar'); if (!b) return; const s = posicaoSalva();
  if (modo === 'corrido' && s && s > 2 && atualTela === 0) { b.hidden = false; b.textContent = T(`Continuar na página ${s + 1}`); b.onclick = () => irTela(s); } else b.hidden = true;
}
function marcaModo() { $$('[data-modo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === modo)); }
marcaModo();

/* ---------------- epígrafe: cada linha acende sob o dedo ---------------- */
const gez = $('.gezer');
if (gez) {
  const acende = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const gz = el && el.closest('.gz'); if (gz) gz.classList.add('acesa'); };
  gez.addEventListener('pointermove', acende); gez.addEventListener('pointerdown', acende);
}

/* ---------------- sumário: a roda do ano ---------------- */
(function roda() {
  const el = $('.roda'); if (!el) return;
  const COR = { outono: '#d7a75c', inverno: '#9fb0b3', primavera: '#a9b678', verao: '#e2bd63' };
  const ab = D.ab || ['Out', 'Nov', 'Dez', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set'];
  const P = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
  let s = '<svg viewBox="-160 -160 320 320" role="img" aria-label="' + T('A roda do ano') + '">';
  M.forEach((m, k) => {
    const a0 = k * Math.PI / 6, a1 = (k + 1) * Math.PI / 6, [x0, y0] = P(146, a0), [x1, y1] = P(146, a1), [x2, y2] = P(84, a1), [x3, y3] = P(84, a0), am = (a0 + a1) / 2;
    const [lx, ly] = P(118, am), [tx, ty] = P(98, am);
    s += `<g class="seg${k === MES_AGORA ? ' agora' : ''}" data-ir="${m.slug}-1" tabindex="0" role="button" aria-label="${m.nome} · ${T('faixa')} ${m.nn} ${m.faixa}">`
      + `<path d="M${x0},${y0} A146,146 0 0 1 ${x1},${y1} L${x2},${y2} A84,84 0 0 0 ${x3},${y3} Z" fill="${COR[m.est]}"/>`
      + `<text x="${lx}" y="${ly + 5}" text-anchor="middle" font-size="16">${ab[k]}</text><text x="${tx}" y="${ty + 4}" text-anchor="middle" font-size="10" opacity=".75">${m.nn}</text></g>`;
  });
  [['Outono', 0, 3], ['Inverno', 3, 7], ['Primavera', 7, 10], ['Verão', 10, 12]].map(([n, a, b]) => [T(n), a, b]).forEach(([n, a, b]) => { const [x, y] = P(64, (a + b) / 2 * Math.PI / 6); s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-style="italic" fill="#8a5a1c">${n}</text>`; });
  s += '<text x="0" y="-2" text-anchor="middle" font-size="13">' + T('a roda') + '</text><text x="0" y="14" text-anchor="middle" font-size="13">' + T('do ano') + '</text></svg>';
  el.innerHTML = s;
  el.addEventListener('keydown', e => { const g = e.target.closest('[data-ir]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); irLp(g.dataset.ir); } });
})();

/* ---------------- gaveta da nota do campo ---------------- */
const gav = $('#gaveta');
function abreNota(k) { const n = $(`.nota[data-nota-mes="${k}"]`); if (!n) return; $('.gv-c', gav).innerHTML = n.innerHTML; gav.hidden = false; }
function fechaNota() { gav.hidden = true; }
gav.addEventListener('click', fechaNota);

/* ---------------- a semente do leitor ---------------- */
function palavraTxt() { return palavra || T('semente'); }
function aplicaPalavra() { $$('[data-palavra]').forEach(e => e.textContent = palavra ? `“${palavra}”` : T('uma palavra')); const i = $('#palavra'); if (i && palavra && !i.value) i.value = palavra; }
$('#bt-plantar') && ($('#bt-plantar').onclick = () => {
  const v = $('#palavra').value.trim().split(/\s+/)[0] || ''; if (!v) { $('#palavra').focus(); return; }
  palavra = v.slice(0, 24); gravar('palavra', palavra); aplicaPalavra(); semente();
  const c = $('.terra .cai'); c.textContent = palavra; c.classList.remove('desce'); void c.offsetWidth; c.classList.add('desce');
  legenda('A palavra desceu para a terra. Ela vai crescer no canto da tela.', 3600); multiplicada = false;
});
$('#palavra') && $('#palavra').addEventListener('keydown', e => { if (e.key === 'Enter') $('#bt-plantar').click(); });
function semente() {
  const b = $('#semente-canto'); if (!palavra) { b.hidden = true; return; }
  const s = Math.min(12, lidos.size); b.hidden = false; b.title = `A sua semente: ${palavra}`;
  let svg = '<svg viewBox="0 0 44 64" aria-hidden="true"><path d="M2 58 Q22 54 42 58" stroke="#6b4a2b" stroke-width="3" fill="none"/>';
  if (s === 0) svg += '<ellipse cx="22" cy="55" rx="5" ry="3.2" fill="#c9963b"/>';
  else {
    const h = 6 + s * 3.6, topo = 56 - h;
    svg += `<path d="M22 56 Q${22 + (s % 2 ? 2 : -2)} ${56 - h / 2} 22 ${topo}" stroke="#6f8a3c" stroke-width="2.4" fill="none"/>`;
    for (let k = 1; k <= Math.min(5, Math.floor(s / 2) + 1); k++) { const y = 56 - k * h / 6.5, d = k % 2 ? 1 : -1; svg += `<path d="M22 ${y} q${8 * d} -3 ${11 * d} -9 q${-7 * d} 1 ${-11 * d} 9" fill="#8aa34d"/>`; }
    if (s >= 12) for (let k = 0; k < 7; k++) svg += `<ellipse cx="${22 + (k % 2 ? 2.6 : -2.6)}" cy="${topo + 2 + k * 3}" rx="2.6" ry="3.6" fill="#d9a441"/>`;
  }
  b.innerHTML = svg + '</svg>';
}
$('#semente-canto').onclick = () => legenda(lidos.size >= 12 ? `A sua palavra virou espiga: ${palavra}` : `A sua semente: ${palavra} · ${lidos.size} de 12 meses`, 3200);
aplicaPalavra(); semente();

/* ---------------- caderno do campo ---------------- */
$$('[data-cad]').forEach(t => { t.value = caderno[t.dataset.cad] || ''; t.addEventListener('input', () => { caderno[t.dataset.cad] = t.value; gravar('caderno', caderno); eiraFeita = false; const ok = t.parentNode.querySelector('.cad-ok'); if (ok) ok.textContent = ''; }); });

/* ---------------- a eira: as respostas viram grãos ---------------- */
let eiraFeita = false;
function eiraMonta() {
  const box = $('.graos'); if (!box || eiraFeita) return;
  const resp = M.map((m, k) => (caderno[k] || '').trim()).filter(Boolean);
  const itens = resp.length ? resp : D.perguntas;
  box.innerHTML = itens.map((t, k) => `<button class="grao${frase && frase === t ? ' guardado' : ''}" type="button" data-k="${k}">${t.length > 90 ? t.slice(0, 88) + '…' : t}</button>`).join('');
  box.dataset.todos = JSON.stringify(itens);
}
document.addEventListener('click', e => {
  const g = e.target.closest('.grao'); if (g) { const on = !g.classList.contains('guardado'); $$('.grao').forEach(x => x.classList.remove('guardado')); if (on) g.classList.add('guardado'); return; }
  if (e.target.closest('[data-joeirar]')) joeira();
  if (e.target.closest('[data-soprar]')) sopraMic();
});
function joeira() {
  const gs = $$('.grao'); if (!gs.length) return;
  const g = $('.grao.guardado'); if (!g) { legenda('Toque primeiro no grão que você quer guardar.', 3000); return; }
  const todos = JSON.parse($('.graos').dataset.todos || '[]'); frase = todos[+g.dataset.k] || g.textContent; gravar('frase', frase);
  SOM.sopro(); gs.forEach((x, i) => { if (x !== g) setTimeout(() => x.classList.add('voa'), i * 90); });
  eiraFeita = true; setTimeout(() => legenda('O vento levou a palha. A sua frase ficou.', 3200), 1200);
}
let gx = null; const graos = $('.graos');
if (graos) { graos.addEventListener('pointerdown', e => gx = e.clientX); graos.addEventListener('pointerup', e => { if (gx != null && Math.abs(e.clientX - gx) > 90) joeira(); gx = null; }); }
async function sopraMic() {
  if (!$('.grao.guardado')) { legenda('Toque primeiro no grão que você quer guardar.', 3000); return; }
  if (!navigator.mediaDevices || !ctx()) { joeira(); return; }
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { legenda('Sem microfone: deslize o dedo pela eira.', 3000); return; }
  legenda('Sopre agora… (o som fica só neste aparelho)', 4000);
  const src = AC.createMediaStreamSource(st), an = AC.createAnalyser(); an.fftSize = 512; src.connect(an); const d = new Uint8Array(an.fftSize); let forte = 0; const t0 = Date.now();
  (function ouve() {
    an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; const rms = Math.sqrt(s / d.length);
    forte = rms > 18 ? forte + 1 : 0;
    if (forte > 8 || Date.now() - t0 > 8000) { st.getTracks().forEach(t => t.stop()); if (forte > 8) joeira(); else legenda('Não ouvi o sopro. Deslize o dedo pela eira.', 3000); return; }
    requestAnimationFrame(ouve);
  })();
}

/* ---------------- a colheita da palavra: 30, 60 e 100 por um ---------------- */
let multiplicada = false;
function multiplica() {
  const box = $('.multi'); if (!box) return;
  if (!multiplicada) { box.innerHTML = Array.from({ length: 190 }, () => `<span>${palavraTxt()}</span>`).join(' '); multiplicada = true; }
  const sp = $$('span', box); sp.forEach(s => s.classList.remove('on'));
  if (!CFG.mov) { sp.forEach(s => s.classList.add('on')); return; }
  [30, 90, 190].forEach((fim, k) => setTimeout(() => sp.slice(k ? [30, 90][k - 1] : 0, fim).forEach((s, j) => setTimeout(() => s.classList.add('on'), j * 8)), k * 900));
}

/* ---------------- levar a colheita: cartão feito no aparelho ---------------- */
function linhas(c, t, larg) { const out = []; let l = ''; for (const w of t.split(' ')) { const x = l ? l + ' ' + w : w; if (c.measureText(x).width > larg && l) { out.push(l); l = w; } else l = x; } if (l) out.push(l); return out; }
async function levar() {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  const gr = g.createRadialGradient(540, 640, 120, 540, 640, 820); gr.addColorStop(0, '#FFFEFB'); gr.addColorStop(1, '#EED6B8'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1350);
  try { await document.fonts.load('60px "IM Fell English"'); } catch (e) {}
  g.fillStyle = '#3a2414'; g.textAlign = 'center'; g.font = '64px "IM Fell English", Georgia'; g.fillText(T('O Ano do Semeador'), 540, 170);
  g.font = 'italic 36px "IM Fell English", Georgia'; g.fillStyle = '#8a5a1c'; g.fillText(T('a minha colheita'), 540, 230);
  g.fillStyle = '#2e2118'; g.font = 'italic 50px "EB Garamond", Georgia';
  const fr = frase || T('Que estas páginas sejam semente.'); const ls = linhas(g, '“' + fr + '”', 860).slice(0, 8);
  ls.forEach((l, i) => g.fillText(l, 540, 520 - ls.length * 30 + i * 66));
  g.font = '34px "EB Garamond", Georgia'; g.fillStyle = '#8a5a1c'; g.fillText(T(`Em outubro, eu plantei: ${palavraTxt()}`), 540, 1060);
  g.font = '28px "IM Fell English", Georgia'; g.fillText(T('lidomar.art · O Ano do Semeador'), 540, 1260);
  c.toBlob(async b => {
    const f = new File([b], 'minha-colheita.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: T('A minha colheita') }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'minha-colheita.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }, 'image/png');
}

/* ---------------- PDF conforme o idioma escolhido no site: pt → original; en, es e de → edição em inglês ---------------- */
(function pdfIdioma() {
  let g = D.lang || 'pt'; if (!D.lang) try { g = localStorage.getItem('lido.lang') || 'pt'; } catch (e) {}
  if (g === 'pt' || D.lang) return;   // a edição em inglês já leva ao PDF em inglês
  const ROT = { en: ['Download PDF', 'English edition'], es: ['Descargar PDF', 'Edición en inglés'], de: ['PDF herunterladen', 'Englische Ausgabe'] }[g] || ['Download PDF', 'English edition'];
  $$('a.pill.pdf').forEach(a => { a.href = 'The_Year_of_the_Sower.pdf?v=2'; a.setAttribute('hreflang', 'en'); const sp = $('span', a); sp.innerHTML = `${ROT[0]}<small>${ROT[1]}</small>`; });
})();

/* ---------------- compartilhar ---------------- */
async function compartilha() {
  const SH = { title: T('O Ano do Semeador · Lidomar'), text: D.compartilhar, url: D.url || 'https://lidomar.art/literatura/o-ano-do-semeador/' };
  try { if (navigator.share) { await navigator.share(SH); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const t = SH.text + ' ' + SH.url; try { await navigator.clipboard.writeText(t); } catch (e) {} window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}


/* ---------------- Ler sem internet (guarda o livro no aparelho; o PDF não entra) ---------------- */
(function lerSemInternet() {
  const LO = window.LerOffline, SLUG = 'o-ano-do-semeador'; if (!LO) return;
  let g = D.lang || 'pt'; if (!D.lang) try { g = localStorage.getItem('lido.lang') || 'pt'; } catch (e) {}
  const T = { pt: ['Ler sem internet', 'Disponível sem internet', 'Remover do aparelho', 'Baixando', 'Livro guardado neste aparelho', 'Livro removido do aparelho', 'Não foi possível guardar o livro agora. Tente de novo com internet.', 'O livro tem %s. Baixar usando dados móveis?', 'Para o livro ficar guardado, adicione o lidomar.art à Tela de Início: Compartilhar → Adicionar à Tela de Início.'],
    en: ['Read offline', 'Available offline', 'Remove from device', 'Downloading', 'Book saved on this device', 'Book removed from device', 'Could not save the book now. Try again with internet.', 'The book is %s. Download using mobile data?', 'To keep the book saved, add lidomar.art to your Home Screen: Share → Add to Home Screen.'],
    es: ['Leer sin conexión', 'Disponible sin conexión', 'Quitar del dispositivo', 'Descargando', 'Libro guardado en este dispositivo', 'Libro quitado del dispositivo', 'No se pudo guardar el libro ahora. Inténtalo de nuevo con internet.', 'El libro ocupa %s. ¿Descargar con datos móviles?', 'Para que el libro quede guardado, agrega lidomar.art a la pantalla de inicio: Compartir → Agregar a inicio.'],
    de: ['Offline lesen', 'Offline verfügbar', 'Vom Gerät entfernen', 'Wird geladen', 'Buch auf diesem Gerät gespeichert', 'Buch vom Gerät entfernt', 'Das Buch konnte gerade nicht gespeichert werden. Bitte mit Internet erneut versuchen.', 'Das Buch hat %s. Mit mobilen Daten herunterladen?', 'Damit das Buch gespeichert bleibt, füge lidomar.art zum Home-Bildschirm hinzu: Teilen → Zum Home-Bildschirm.'] }[g] || null;
  const L = T || ['Ler sem internet', 'Disponível sem internet', 'Remover do aparelho', 'Baixando', 'Livro guardado neste aparelho', 'Livro removido do aparelho', 'Não foi possível guardar o livro agora. Tente de novo com internet.', 'O livro tem %s. Baixar usando dados móveis?', 'Para o livro ficar guardado, adicione o lidomar.art à Tela de Início: Compartilhar → Adicionar à Tela de Início.'];
  if (!LO.suportado) { $$('[data-off-box]').forEach(b => b.hidden = true); return; }
  let baixando = false;
  function mostra(estado, pct, tam) {
    $$('[data-off-box]').forEach(box => {
      const bt = $('[data-off-baixar]', box), rm = $('[data-off-remover]', box), sp = $('span', bt), ic = $('.pi', bt);
      bt.style.setProperty('--p', (pct || 0) + '%'); bt.classList.toggle('baixando', estado === 'baixando'); bt.classList.toggle('ok', estado === 'ok');
      if (estado === 'ok') { ic.textContent = '✓'; sp.textContent = L[1]; rm.hidden = false; rm.textContent = L[2]; bt.disabled = true; }
      else if (estado === 'baixando') { ic.textContent = '⤓'; sp.innerHTML = `${L[3]} ${pct | 0}%<small>${tam || ''}</small>`; rm.hidden = true; bt.disabled = true; }
      else { ic.textContent = '⤓'; sp.textContent = L[0]; rm.hidden = true; bt.disabled = false; }
    });
  }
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

/* ---------------- sem internet: a faixa inteira só toca se estiver baixada; links externos avisam ---------------- */
const SEM_REDE = { pt: 'Disponível com internet', en: 'Available with internet', es: 'Disponible con internet', de: 'Mit Internet verfügbar' }[D.lang || (() => { try { return localStorage.getItem('lido.lang') || 'pt'; } catch (e) { return 'pt'; } })()] || 'Disponível com internet';
document.addEventListener('click', e => {
  if (navigator.onLine) return;
  const a = e.target.closest('a[href^="http"]'); if (!a || a.href.includes('lidomar.art/#parabolas-')) return;
  e.preventDefault(); e.stopPropagation(); legenda(SEM_REDE, 2600);
}, true);

/* ---------------- os gestos (um por capítulo, na página da cena) ---------------- */
function arrasto(el, cb) { let x0 = null, y0 = 0; el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
  el.addEventListener('pointermove', e => { if (x0 != null) cb(e.clientX - x0, e.clientY - y0, e, false); }); const fim = e => { if (x0 != null) cb(e.clientX - x0, e.clientY - y0, e, true); x0 = null; }; el.addEventListener('pointerup', fim); el.addEventListener('pointercancel', fim); }
function segurar(el, alvo, ini, fim) { let on = false; el.addEventListener('pointerdown', e => { if (alvo && !e.target.closest(alvo)) return; on = true; try { el.setPointerCapture(e.pointerId); } catch (er) {} ini(); });
  const solta = () => { if (on) { on = false; fim(); } }; el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta); el.addEventListener('pointerleave', solta); }
const G = [
  // outubro: as letras de chumbo voam como sementes e caem em fileiras, formando a primeira linha da página seguinte
  (a, api) => {
    const prox = $('#outubro-3 p'); const frase = prox ? prox.textContent.split(' ').slice(0, 7).join(' ') + '…' : 'Antes dele, um livro era copiado à mão…';
    // a frase de chegada, invisível, só para saber onde cada letra pousa
    const alvo = document.createElement('div'); alvo.className = 'g-alvo'; alvo.setAttribute('aria-hidden', 'true');
    alvo.innerHTML = [...frase].map(ch => ch === ' ' ? ' ' : `<span>${ch}</span>`).join(''); a.appendChild(alvo);
    const sr = document.createElement('p'); sr.className = 'sr'; sr.textContent = frase; a.appendChild(sr);
    const destinos = $$('span', alvo); const ls = [];
    destinos.forEach((d, k) => { const s = document.createElement('span'); s.className = 'g-letra'; s.textContent = d.textContent; s.setAttribute('aria-hidden', 'true');
      // na caixa de tipos: espalhadas em casinhas
      s.style.left = (4 + (k * 37) % 88) + '%'; s.style.top = (8 + ((k * 53) % 70)) + 'px'; s.style.transform = `rotate(${(k * 47) % 40 - 20}deg)`; a.appendChild(s); ls.push(s); });
    const voa = som => {
      const ra = a.getBoundingClientRect();
      ls.forEach((s, k) => { const d = destinos[k].getBoundingClientRect(), r = s.getBoundingClientRect();
        const dx = d.left - r.left, dy = d.top - r.top;
        s.style.transitionDelay = (CFG.mov ? k * 35 : 0) + 'ms';
        s.style.transform = `translate(${dx}px,${dy}px)`; s.classList.add('pousou'); });
      if (som) SOM.assobio(); api.feito('As letras caem em fileiras, como sementes.');
    };
    arrasto(a, (dx) => { if (!api.foi() && Math.abs(dx) > a.clientWidth * .3) voa(true); }); return voa; },
  // novembro: a pedra na boca da caverna
  (a, api) => { a.style.background = 'linear-gradient(160deg,#d8b98a,#b58a55 60%,#9a7042)';
    a.innerHTML = '<button type="button" class="g-boca" aria-label="A boca da caverna" style="position:absolute;left:50%;top:30px;width:64px;height:44px;margin-left:-32px;border:0;border-radius:50%;background:radial-gradient(#130d08,#3a2a1c 70%,transparent 72%);cursor:pointer"></button><span class="g-pedra" style="position:absolute;left:12%;bottom:10px;width:12px;height:10px;border-radius:50%;background:#7b6a58;transition:all .45s ease-in"></span>';
    const pedra = $('.g-pedra', a); const joga = som => { pedra.style.left = '50%'; pedra.style.bottom = '62px'; pedra.style.opacity = 0; if (som) SOM.barro(); setTimeout(() => api.feito('E ouviu barro se quebrar.'), som ? 500 : 0); };
    $('.g-boca', a).onclick = () => { if (!api.foi()) joga(true); }; return joga; },
  // dezembro: os tecidos respondem ao dedo; o de lã crua não brilha
  (a, api) => { const cs = [['#9b2d2a', 'veludo'], ['#2d4f8a', 'lã azul'], ['#d8b26a', 'seda'], ['#3f6b4a', 'lã verde'], ['#6a3a6e', 'veludo'], ['#e9e1cf', 'lã crua']];
    cs.forEach(([c, n], i) => { const s = document.createElement('span'); s.className = 'g-tecido' + (i === 5 ? ' cru' : ''); s.style.left = (3 + i * 16) + '%'; s.style.background = `linear-gradient(115deg,${c},${c}cc 45%,#fff6 50%,${c} 56%)`; s.title = n; a.appendChild(s); });
    const vistos = new Set(); const ts = $$('.g-tecido', a);
    const toca = x => { const r = a.getBoundingClientRect(); const i = Math.max(0, Math.min(5, Math.floor((x - r.left) / r.width * 6))); const t = ts[i]; t.classList.add('brilha'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('brilha'), 900); vistos.add(i); if (vistos.size === 6 && !api.foi()) api.feito('O último, de lã crua, não brilha.'); };
    a.addEventListener('pointermove', e => { if (e.buttons || e.pointerType !== 'mouse') toca(e.clientX); }); a.addEventListener('pointerdown', e => toca(e.clientX));
    return () => { ts.forEach((t, i) => i < 5 && t.classList.add('brilha')); api.feito('O último, de lã crua, não brilha.'); }; },
  // janeiro: segurar sobre o homem caído faz a carruagem parar
  (a, api) => { a.style.background = 'linear-gradient(#f3e3c4,#e2c79b)';
    a.innerHTML = '<span style="position:absolute;left:0;right:0;bottom:30px;height:3px;background:#b99568"></span><button type="button" class="g-caido" aria-label="O homem caído" style="position:absolute;left:62%;bottom:18px;width:60px;height:34px;border:0;background:none;cursor:pointer"><svg viewBox="0 0 60 34" width="60" height="34"><circle cx="12" cy="22" r="6" fill="#6b5a48"/><rect x="18" y="19" width="30" height="8" rx="4" fill="#7d6a55"/></svg></button><span class="g-carro" style="position:absolute;bottom:32px;left:0"><svg viewBox="0 0 70 40" width="70" height="40"><rect x="6" y="4" width="46" height="22" rx="4" fill="#5a4535"/><rect x="12" y="8" width="14" height="10" fill="#e9d6b0"/><circle cx="16" cy="32" r="7" fill="none" stroke="#3a2a1e" stroke-width="3"/><circle cx="44" cy="32" r="7" fill="none" stroke="#3a2a1e" stroke-width="3"/></svg></span>';
    const car = $('.g-carro', a); let x = 0, v = 1, seg = false, tParou = 0, raf = 0;
    const loop = () => { const lim = a.clientWidth * .62 - 74; if (seg && !api.foi()) { v = Math.max(0, v - .06); } else if (!api.foi()) v = Math.min(1, v + .04);
      x += v * 1.6; if (seg && x > lim) { x = lim; v = 0; } if (x > a.clientWidth + 10) x = -80; car.style.transform = `translateX(${x}px)`;
      if (seg && v === 0) { tParou = tParou || Date.now(); if (Date.now() - tParou > 600 && !api.foi()) api.feito('A carruagem parou.'); } else tParou = 0;
      if (!api.foi() || v > 0) raf = requestAnimationFrame(loop); };
    a._anda = () => { cancelAnimationFrame(raf); if (CFG.mov && !api.foi()) raf = requestAnimationFrame(loop); };
    segurar(a, '.g-caido', () => { seg = true; a._anda(); }, () => { seg = false; });
    return () => { x = a.clientWidth * .62 - 74; car.style.transform = `translateX(${x}px)`; api.feito('A carruagem parou.'); }; },
  // fevereiro: virar a folha do calendário
  (a, api) => { a.innerHTML = '<div style="position:absolute;left:50%;top:8px;width:230px;margin-left:-115px;bottom:8px;background:#fffaf0;border:1px solid #d6bb8c;border-radius:6px;display:grid;place-items:center;font:15px var(--fell);color:#3a2414;padding:6px">Vindimário · Brumário<br>Germinal · Termidor</div><div class="g-folha" style="position:absolute;left:50%;top:8px;width:230px;margin-left:-115px;bottom:8px;background:#f1e3c6;border:1px solid #c4a06a;border-radius:6px;display:grid;place-items:center;font:italic 15px var(--gar);color:#5a4632;transition:transform .9s ease-in,opacity .9s;transform-origin:50% 0">Janvier · Février · Mars<br>Avril · Mai · Juin</div>';
    const f = $('.g-folha', a); const vira = som => { f.style.transform = 'rotate(-14deg) translateY(130px)'; f.style.opacity = 0; if (som) SOM.folha(); api.feito('Os meses antigos caem. Aparecem os novos nomes.'); };
    arrasto(a, (dx, dy, e, fim) => { if (api.foi()) return; if (!fim) f.style.transform = `rotate(${Math.max(-10, Math.min(10, dx / 12))}deg)`; else if (Math.abs(dx) > 50 || Math.abs(dy) > 40) vira(true); else f.style.transform = ''; }); return vira; },
  // março: acender as velas ao longo da trincheira
  (a, api) => { a.style.background = 'linear-gradient(#141210,#2a241e)'; a.innerHTML = '<span style="position:absolute;left:0;right:0;bottom:20px;height:6px;background:#3d342b"></span><svg class="g-arvore" viewBox="0 0 40 50" width="40" height="50" style="position:absolute;left:50%;top:4px;margin-left:-20px;opacity:0;transition:opacity 1.2s"><path d="M20 4 L34 40 L6 40 Z" fill="#2f4a2b"/><rect x="17" y="40" width="6" height="8" fill="#4a3424"/><g fill="#ffd46b"><circle cx="20" cy="10" r="2"/><circle cx="15" cy="24" r="2"/><circle cx="26" cy="26" r="2"/><circle cx="12" cy="36" r="2"/><circle cx="28" cy="36" r="2"/></g></svg>';
    const vs = []; for (let i = 0; i < 8; i++) { const v = document.createElement('span'); v.className = 'g-vela'; v.style.left = (8 + i * 11.5) + '%'; a.appendChild(v); vs.push(v); }
    const fim = () => { $('.g-arvore', a).style.opacity = 1; api.feito('Uma pequena árvore iluminada.'); };
    const acende = x => { const r = a.getBoundingClientRect(); const p = (x - r.left) / r.width; vs.forEach((v, i) => { if (Math.abs((8 + i * 11.5 + .6) / 100 - p) < .07) v.classList.add('acesa'); }); if (vs.every(v => v.classList.contains('acesa')) && !api.foi()) fim(); };
    a.addEventListener('pointermove', e => { if (e.buttons || e.pointerType !== 'mouse') acende(e.clientX); }); a.addEventListener('pointerdown', e => acende(e.clientX));
    return () => { vs.forEach((v, i) => setTimeout(() => v.classList.add('acesa'), CFG.mov ? i * 150 : 0)); setTimeout(fim, CFG.mov ? 1300 : 0); }; },
  // abril: abrir os portões
  (a, api) => { a.style.background = 'linear-gradient(#f6d9a0,#e7b86a)'; a.innerHTML = '<span class="g-portao" style="left:0"></span><span class="g-portao" style="right:0"></span>';
    const [p1, p2] = $$('.g-portao', a); let ab = 0, rangeu = false;
    const poe = v => { p1.style.transform = `translateX(${-v * 100}%)`; p2.style.transform = `translateX(${v * 100}%)`; };
    const abre = som => { poe(1); if (som) SOM.multidao(); api.feito('Os portões se abrem.'); };
    arrasto(a, (dx, dy, e, fim) => { if (api.foi()) return; if (!rangeu && Math.abs(dx) > 8) { rangeu = true; SOM.porta(); } const v = Math.min(1, ab + Math.abs(dx) / a.clientWidth * 1.4); poe(v); if (fim) { ab = v; if (ab > .8) abre(true); } }); return abre; },
  // maio: soltar os sete nós da corrente
  (a, api) => { a.innerHTML = '<span class="g-corda" style="position:absolute;left:4%;right:4%;top:52px;height:4px;background:#8a6a44;border-radius:2px;transition:opacity .8s"></span><svg class="g-maos" viewBox="0 0 280 60" style="position:absolute;left:4%;width:92%;top:20px;height:64px;opacity:0;transition:opacity 1s"></svg>';
    const svg = $('.g-maos', a); let h = ''; for (let i = 0; i < 9; i++) { const x = 16 + i * 31; h += `<circle cx="${x}" cy="12" r="7" fill="#7a5f45"/><rect x="${x - 6}" y="20" width="12" height="22" rx="5" fill="#9b7b58"/>`; if (i < 8) h += `<path d="M${x + 6} 28 Q${x + 15} 34 ${x + 25} 28" stroke="#9b7b58" stroke-width="4" fill="none"/>`; } svg.innerHTML = h;
    const ns = []; for (let i = 0; i < 7; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'g-no'; b.setAttribute('aria-label', `Nó ${i + 1}`); b.style.left = `calc(${8 + i * 13}% - 15px)`; a.appendChild(b); ns.push(b);
      b.onclick = () => { if (b.classList.contains('solto')) return; b.classList.add('solto'); SOM.moeda(); if (ns.every(x => x.classList.contains('solto'))) fim(); }; }
    const fim = () => { $('.g-corda', a).style.opacity = 0; svg.style.opacity = 1; api.feito('A corrente virou uma fileira de mãos dadas.'); };
    return () => { ns.forEach(b => b.classList.add('solto')); fim(); }; },
  // junho: segurar o dedo sobre o assento
  (a, api) => { a.style.background = 'linear-gradient(#e8d3ae,#d2b585)';
    a.innerHTML = '<div class="g-onibus" style="position:absolute;inset:0;transition:transform 1.6s ease-in"><span style="position:absolute;left:8%;right:8%;top:10px;height:34px;background:#f7ecd6;border:3px solid #7c6247;border-radius:6px"></span><button type="button" class="g-assento" aria-label="O assento" style="position:absolute;left:50%;bottom:8px;margin-left:-34px;width:68px;height:62px;border:0;background:none;cursor:pointer"><svg viewBox="0 0 68 62" width="68" height="62"><rect x="6" y="26" width="56" height="30" rx="6" fill="#6f4f36"/><circle cx="34" cy="16" r="8" fill="#5a4030"/><rect x="25" y="24" width="18" height="22" rx="6" fill="#3f5a6a"/></svg></button></div>';
    const as = $('.g-assento', a), on = $('.g-onibus', a); let t0 = 0;
    segurar(a, '.g-assento', () => { if (api.foi()) return; t0 = Date.now(); as.style.filter = 'drop-shadow(0 0 8px #f0b54a)'; api.res('Ela fica sentada.'); },
      () => { as.style.filter = ''; if (api.foi()) return; if (Date.now() - t0 > 700) segue(); else api.res(''); });
    const segue = () => { if (CFG.mov) { on.style.transform = 'translateX(110%)'; setTimeout(() => { on.style.transition = 'none'; on.style.transform = ''; void on.offsetWidth; on.style.transition = ''; }, 1800); } api.feito('O ônibus segue.'); };
    return segue; },
  // julho: sovar a massa; ela só cresce com o tempo
  (a, api) => { a.innerHTML = '<button type="button" class="g-massa" aria-label="A massa"></button>'; const m = $('.g-massa', a); let n = 0;
    const cresceu = () => { m.classList.add('cresceu'); api.feito('A massa cresceu.'); };
    m.onclick = () => { if (api.foi()) return; n++; m.style.transform = 'scale(1.08,.86)'; setTimeout(() => m.style.transform = '', 180); SOM.massa();
      if (n >= 5 && !lerJ('sova', 0)) { gravar('sova', Date.now()); api.res('Agora é esperar. Volte a esta página mais tarde.'); } };
    a.closest('.gesto')._mostra = () => { const t = lerJ('sova', 0); if (!api.foi() && t && Date.now() - t > 3 * 60 * 1000) cresceu(); else if (t && !api.foi()) api.res('Agora é esperar. Volte a esta página mais tarde.'); };
    return cresceu; },
  // agosto: a lâmpada diminui enquanto você lê; o jarro de azeite a reabastece
  (a, api) => { a.style.background = 'radial-gradient(circle at 40% 50%,#3a2c1c,#141009 75%)';
    a.innerHTML = '<svg class="g-lampada" viewBox="0 0 80 80" width="80" height="80" style="position:absolute;left:28%;top:16px"><ellipse cx="40" cy="62" rx="26" ry="9" fill="#8a5a2c"/><path d="M14 60 Q40 44 66 60" fill="#a06a35"/><g class="chama"><ellipse cx="62" cy="44" rx="14" ry="20" fill="#ffd46b" opacity=".35"/><path d="M62 30 Q70 46 62 56 Q54 46 62 30" fill="#ffb03b"/></g></svg><button type="button" class="g-jarro" aria-label="O jarro de azeite" style="position:absolute;right:20%;top:24px;width:52px;height:70px;border:0;background:none;cursor:pointer"><svg viewBox="0 0 52 70" width="52" height="70"><path d="M16 8 h20 v8 q12 8 12 26 q0 22 -22 24 q-22 -2 -22 -24 q0 -18 12 -26 z" fill="#b8865a"/><rect x="18" y="4" width="16" height="6" fill="#8a5a2c"/></svg></button>';
    const ch = $('.chama', a); let nivel = 1, ult = Date.now(), raf = 0;
    const desenha = () => { ch.style.opacity = nivel; ch.style.transform = `scale(${.6 + nivel * .4})`; ch.style.transformOrigin = '62px 56px'; };
    const loop = () => { const t = Date.now(); nivel = Math.max(.18, nivel - (t - ult) / 45000); ult = t; desenha(); if (nivel <= .3 && !api.foi()) api.res('A chama está baixa.'); if (a.isConnected && a.offsetParent) raf = requestAnimationFrame(loop); };
    const enche = () => { nivel = 1; ult = Date.now(); desenha(); api.feito('A lâmpada volta a brilhar.'); };
    $('.g-jarro', a).onclick = enche;
    a.closest('.gesto')._mostra = () => { ult = Date.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
    return enche; },
  // setembro: tentar arrancar a espiga
  (a, api) => { a.style.background = 'linear-gradient(#f8e7c4,#ecd09a)';
    a.innerHTML = '<span class="g-espiga" style="position:absolute;left:50%;bottom:0;margin-left:-14px;width:28px;height:100px;transition:transform .5s cubic-bezier(.3,1.8,.5,1);touch-action:none;cursor:grab"><svg viewBox="0 0 28 100" width="28" height="100"><path d="M14 100 V38" stroke="#b08a3e" stroke-width="3"/><g fill="#d9a441"><ellipse cx="10" cy="12" rx="4" ry="7"/><ellipse cx="18" cy="12" rx="4" ry="7"/><ellipse cx="10" cy="24" rx="4" ry="7"/><ellipse cx="18" cy="24" rx="4" ry="7"/><ellipse cx="14" cy="4" rx="3.5" ry="6"/><ellipse cx="14" cy="34" rx="4" ry="6"/></g></svg></span>';
    const e = $('.g-espiga', a); const ainda = () => api.feito('“Ainda não é hora.” A espiga fica.');
    arrasto(a, (dx, dy, ev, fim) => { if (!fim) { e.style.transition = 'none'; e.style.transform = `translateY(${Math.max(-22, Math.min(0, dy / 3))}px)`; } else { e.style.transition = ''; e.style.transform = ''; if (dy < -15 || Math.abs(dx) > 30) ainda(); } });
    return ainda; }
];
function aplicaGestos() {
  document.body.classList.toggle('sem-gestos', !CFG.gestos);
  if (!CFG.gestos) $$('.gesto').forEach(g => { if (!g.classList.contains('feito') && g._mostrar) g._mostrar(false); });
}
function armaGesto(g) {
  const k = +g.dataset.g, velha = $('.g-area', g), area = document.createElement('div'), res = $('.g-res', g);
  area.className = 'g-area'; velha.replaceWith(area); res.textContent = ''; g.classList.remove('feito');
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => area.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  const api = { foi: () => g.classList.contains('feito'), res: t => { res.textContent = T(t); },
    feito: t => { res.textContent = T(t); if (!g.classList.contains('feito')) { g.classList.add('feito'); gestosFeitos.add(k); gravar('gestos', [...gestosFeitos]); } } };
  if (k === 9 && gestosFeitos.has(9) && !lerJ('sova', 0)) {} else if (k === 9 && gestosFeitos.has(9)) gravar('sova', 0);
  delete g._mostra;
  const mostrar = G[k](area, api); traduzDom(area);
  g._mostrar = som => mostrar(som);
  $('.mostrar', g).onclick = () => mostrar(true);
  if (k === 3) { const m0 = g._mostra; g._mostra = () => { if (area._anda) area._anda(); if (m0) m0(); }; }
  if (!CFG.gestos) mostrar(false);
}
$$('.gesto').forEach(armaGesto);
aplicaGestos();

/* ---------------- montar e remontar ---------------- */
let rt, larg = innerWidth;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(innerWidth - larg) > 40 || !matchMedia('(pointer:coarse)').matches) { larg = innerWidth; monta(); } }, 300); });
monta();
})();
