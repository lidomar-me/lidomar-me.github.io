/* Nove de Dante · romance (v1, 17/12/2026)
   Folhear com StPageFlip (/vendor): uma página em pé por tela no celular, duas lado a lado no computador.
   No celular, a página que não cabe vira mais telas, sempre cortada entre parágrafos; a letra nunca diminui.
   No computador, o painel de cada parte fica sozinho na página da esquerda, inteiro, e o texto começa na da direita.
   As faixas tocam numa barra abaixo da página, sem sair do livro. Até a liberação (25/12/2026, 00:00 de Brasília,
   com as 18 faixas no site), a página mostra o "em breve". */
(function () {
document.body.classList.remove('sem-js');
const D = window.NOVE;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const K = D.k || 'nove-de-dante-';
// edição em inglês (/en/): textos de interface em D.ui; os caminhos relativos sobem um nível (D.base)
const U = Object.assign({ sumario: 'Sumário', fxPagina: 'Ouvir a faixa desta parte da noite', naoSite: 'Esta faixa ainda não está no site.', pausada: 'pausada', carregando: 'carregando…', naoCarregou: 'a faixa não carregou. Toque de novo.', fechaFx: 'Fechar a faixa', volta: 'Voltar à leitura', pagina: 'página', cont: n => `Continuar na ${D.ordinal[n - 1].toLowerCase()} noite`, noite: n => `${D.ordinal[n - 1]} noite`, material: 'Material', vermelho: 'O vermelho', lerNoite: 'Ler a noite ›', tit: 'Nove de Dante · Lidomar', url: 'https://lidomar.art/literatura/nove-de-dante/' }, D.ui || {});
if (typeof U.cont === 'string') { const c = U.cont; U.cont = n => c.replace('%s', D.ordinalCont[n - 1]); }
if (typeof U.noite === 'string') { const c = U.noite; U.noite = n => c.replace('%s', D.ordinal[n - 1]); }
const B = D.base || '';
const lerJ = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) {} };
const MOV = !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!MOV) document.body.classList.add('sem-mov');
const LANCA = Date.parse(D.lanca);
const PREVIA = /[?&]previa\b/.test(location.search);
const liberado = () => D.publicado || (D.pronto && Date.now() >= LANCA);
const dataLanca = 'em 25 de dezembro';

/* ---------------- legenda ---------------- */
const leg = $('#legenda'); let tLeg;
function legenda(t, ms = 2600) { if (!t) return; leg.textContent = t; leg.classList.add('on'); clearTimeout(tLeg); tLeg = setTimeout(() => leg.classList.remove('on'), ms); }

/* ---------------- em breve ---------------- */
function emBreve() {
  const eb = $('#embreve'), fora = !liberado() && !PREVIA;
  eb.hidden = !fora; document.body.classList.toggle('fechado', fora);
  if (fora) { const falta = LANCA - Date.now(); if (falta > 0 && falta < 864e5 * 3) setTimeout(() => location.reload(), falta + 2000); }
}
emBreve();

/* ---------------- páginas lógicas ---------------- */
const fonte = $('#fonte');
const LPS = $$('.lp', fonte).map(s => ({ s, id: s.id, parte: s.dataset.parte, tit: s.dataset.tit || '', noite: +s.dataset.noite || 0, faixa: s.dataset.faixa || null,
  painel: s.classList.contains('com-painel'), blocos: [...s.children] }));
const FIXAS = new Set(['capa', 'rosto', 'epigrafe', 'abertura', 'quarta']);
let telas = [], primeira = {}, livro = null, W = 0, H = 0, duplo = false;

function tamanho() {
  const r = $('#palco').getBoundingClientRect();
  let h = Math.floor(r.height), w = Math.floor(h / 1.5);
  duplo = r.width >= w * 2 + 16 && r.width > 760;
  if (!duplo) { w = Math.floor(Math.min(r.width, h / 1.25)); if (h > w * 1.85) h = Math.floor(w * 1.85); }
  return [w, h];
}
function novaTela(lp, extra) {
  const page = document.createElement('div'); page.className = 'page'; page.style.width = W + 'px'; page.style.height = H + 'px';
  const pg = document.createElement('div');
  pg.className = 'pg p-' + lp.parte + (lp.parte === 'capa' ? ' sem-rod' : '') + (extra ? ' ' + extra : '');
  pg.dataset.lp = lp.id;
  const pc = document.createElement('div'); pc.className = 'pc'; pg.appendChild(pc);
  if (lp.parte !== 'capa') pg.insertAdjacentHTML('beforeend', `<div class="rod"><button type="button" data-ir="sumario">☰ ${U.sumario}</button><span class="n"></span>`
    + `<button type="button" data-rod-faixa${lp.faixa ? '' : ' hidden'} aria-label="${U.fxPagina}">▶</button></div>`);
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
  const med = document.createElement('div'); med.className = 'medidor'; document.body.appendChild(med);
  telas = []; primeira = {};
  $$('[data-pn]').forEach(el => { el.textContent = '000'; });   // reserva o lugar do número (preenchido no fim)
  const guarda = document.createDocumentFragment();
  const poe = (lp, extra) => { if (med.firstChild) guarda.appendChild(med.firstChild); const page = novaTela(lp, extra); med.appendChild(page); telas.push({ page, lp }); return page; };
  for (const lp of LPS) {
    let blocos = lp.blocos.slice(), page;
    // computador: o painel sozinho na página da esquerda (índice ímpar), o texto na da direita
    if (duplo && lp.painel && blocos[0] && blocos[0].classList.contains('painel')) {
      if (telas.length % 2 === 0) poe(lp, 'vazia');
      primeira[lp.id] = telas.length;
      page = poe(lp, 'so-painel'); $('.pc', page).appendChild(blocos.shift());
      page = poe(lp, 'cont');
    } else { primeira[lp.id] = telas.length; page = poe(lp); }
    let pc = $('.pc', page);
    if (FIXAS.has(lp.parte)) { blocos.forEach(b => pc.appendChild(b)); if (passa(pc)) page.firstChild.classList.add('rola'); continue; }
    const fila = [...blocos];
    while (fila.length) {
      const b = fila.shift();
      pc.appendChild(b);
      if (!passa(pc)) continue;
      const resto = parte(pc, b);   // parágrafo longo: o que cabe fica, o resto continua na próxima tela
      if (resto) { page = poe(lp, 'cont'); pc = $('.pc', page); fila.unshift(resto); continue; }
      if (pc.children.length > 1) {
        pc.removeChild(b);
        const leva = []; while (pc.children.length > 1 && pc.lastElementChild.classList.contains('kn')) leva.unshift(pc.removeChild(pc.lastElementChild));
        page = poe(lp, 'cont'); pc = $('.pc', page);
        leva.forEach(x => pc.appendChild(x)); pc.appendChild(b);
      }
      if (passa(pc) && pc.contains(b)) { const r2 = parte(pc, b); if (r2) { page = poe(lp, 'cont'); pc = $('.pc', page); fila.unshift(r2); continue; } }
      if (passa(pc)) page.firstChild.classList.add('rola');
    }
  }
  if (med.firstChild) guarda.appendChild(med.firstChild);
  telas.forEach((t, i) => { const n = $('.rod .n', t.page); if (n) n.textContent = i + 1;
    $$('[data-pn]', t.page).forEach(el => { const k = primeira[el.dataset.pn]; el.textContent = k == null ? '' : k + 1; }); });
  return med;
}

/* ---------------- folhear ---------------- */
let atual = 0, pronto = false;
function telaInicial() {
  const h = decodeURIComponent(location.hash.slice(1)); if (h && h in primeira) return primeira[h];
  const q = new URLSearchParams(location.search).get('p'); if (q) return Math.max(0, Math.min(telas.length - 1, +q - 1));
  return 0;
}
async function monta() {
  if (document.fonts && document.fonts.load) { try { await Promise.all(['18px "EB Garamond"', 'italic 18px "EB Garamond"', '500 18px "EB Garamond"', '600 18px "EB Garamond"', '18px "Cinzel"', '600 18px "Cinzel"'].map(f => document.fonts.load(f))); } catch (e) {} }
  let ref = null;
  if (livro) { const t = telas[livro.getCurrentPageIndex()]; if (t) ref = t.lp.id; try { livro.destroy(); } catch (e) {} livro = null; $('#palco').innerHTML = '<div id="livro"></div>'; }
  [W, H] = tamanho();
  document.documentElement.style.setProperty('--pw', W + 'px'); document.documentElement.style.setProperty('--ph', H + 'px');
  const med = paginar(), el = $('#livro');
  telas.forEach((t, i) => { if (i === 0 || i === telas.length - 1) t.page.dataset.density = 'hard'; el.appendChild(t.page); });
  med.remove();
  const ini = ref && ref in primeira ? primeira[ref] : (pronto ? Math.min(atual, telas.length - 1) : telaInicial());
  livro = new St.PageFlip(el, { width: W, height: H, size: 'fixed', showCover: true, usePortrait: true, maxShadowOpacity: .25, mobileScrollSupport: false, clickEventForward: true,
    disableFlipByClick: true, useMouseEvents: false, flippingTime: MOV ? 700 : 1, startPage: ini, drawShadow: MOV });
  livro.loadFromHTML($$('.page', el));
  livro.on('flip', e => chegou(e.data));
  atual = ini; pronto = true; chegou(ini, true);
}
function visiveis() { if (!livro) return [atual]; const i = livro.getCurrentPageIndex(); if (livro.getOrientation() === 'portrait' || i === 0) return [i]; return i % 2 ? [i, i + 1] : [i - 1, i]; }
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
function irTela(i) { if (!livro) return; i = Math.max(0, Math.min(telas.length - 1, i)); const c = livro.getCurrentPageIndex(); if (i === c) return;
  if (MOV && i - c === 1) virar(1); else if (i - c === -1 && livro.getOrientation() === 'portrait') volta(); else { livro.turnToPage(i); chegou(i); } }
function irLp(id) { if (id in primeira) irTela(primeira[id]); }
function avanca() { if (!livro) return; if (MOV) virar(1); else irTela(livro.getCurrentPageIndex() + (livro.getOrientation() === 'portrait' ? 1 : 2)); }
function volta() { if (!livro) return; const i = livro.getCurrentPageIndex(); if (i <= 0) return;
  if (livro.getOrientation() !== 'portrait') { if (MOV) virar(-1); else irTela(i <= 2 ? 0 : i - 2); return; }
  const pal = $('#palco'), alvo = i - 1;
  if (!MOV) { livro.turnToPage(alvo); chegou(alvo); return; }
  pal.style.transition = 'opacity .16s'; pal.style.opacity = 0;
  setTimeout(() => { livro.turnToPage(alvo); chegou(alvo); pal.style.opacity = 1; }, 160); }

// cada noite só baixa as próprias imagens (e as das telas vizinhas)
function carregaImagens(i) {
  const n = telas[i] && telas[i].lp.noite;
  telas.forEach((t, k) => { if (Math.abs(k - i) <= 2 || (n && t.lp.noite === n && Math.abs(k - i) <= 14)) $$('img[data-src]', t.page).forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); }); });
}
let continuar = null;   // "Continuar na Nª noite"
function chegou(i, inicio) {
  atual = i; const t = telas[i]; if (!t) return;
  carregaImagens(i);
  const n = visiveis().map(k => telas[k] && telas[k].lp.noite).find(Boolean);
  if (n) { gravar('noite', n); continuar = null; }
  if (voltaPara != null && visiveis().includes(voltaPara)) voltaPara = null;
  const id = t.lp.id; if (!inicio && location.hash !== '#' + id && ['capa', 'sumario', 'prefacio', 'epilogo', 'menino', 'posfacio', 'cronologia', 'glossario', 'retabulo', 'ouca', 'ficha'].concat([...Array(9)].map((_, k) => 'noite-' + (k + 1))).includes(id) && primeira[id] === i)
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
  barra();
}

/* ---------------- faixas: tocam dentro do livro, numa barra abaixo da página ---------------- */
const faixaAu = new Audio(); faixaAu.preload = 'none'; let faixaN = null, voltaPara = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
const SEM_REDE = { pt: 'Disponível com internet', en: 'Available with internet', es: 'Disponible con internet', de: 'Mit Internet verfügbar' }[(D.lang || (() => { try { return localStorage.getItem('lido.lang') || 'pt'; } catch (e) { return 'pt'; } })())] || 'Disponível com internet';
const FAIXAS_OFF = new Set();
if ('caches' in window) caches.open('lido-off').then(c => c.keys()).then(ks => ks.forEach(k => { const m = new URL(k.url).pathname.match(/^\/audio\/f\/nove-de-dante-(\d\d)\.mp3$/); if (m) FAIXAS_OFF.add(m[1]); })).catch(() => {});
const mmss = x => isFinite(x) ? `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}` : '';
const tempo = () => faixaAu.duration ? `${mmss(faixaAu.currentTime)} / ${mmss(faixaAu.duration)}` : (faixaAu.paused ? U.pausada : U.carregando);
function tocaFaixa(nn) {
  // no link de prévia (?previa=1), as faixas que já estão no site tocam antes do lançamento
  if (!liberado() && !(PREVIA && D.faixas[nn].audio)) { legenda(PREVIA ? U.naoSite : `Esta faixa chega ${dataLanca}.`, 2800); return; }
  if (faixaN === nn && !faixaAu.paused) { faixaAu.pause(); barra(); return; }
  if (faixaN !== nn) {
    const arq = '/audio/f/nove-de-dante-' + nn + '.mp3', baixada = FAIXAS_OFF.has(nn) && navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!baixada && !navigator.onLine) { legenda(SEM_REDE); return; }
    faixaN = nn; faixaAu.src = baixada ? arq + '?off=1' : arq;
  }
  faixaAu.play().catch(() => {});   // direto do toque (iPhone)
  legenda(`(37.${nn} ${D.faixas[nn].t})`);
  if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: D.faixas[nn].t, artist: 'Lidomar', album: '9 de Dante', artwork: [{ src: '/img/capas/nove-de-dante-720.webp', sizes: '720x720', type: 'image/webp' }] }); } catch (e) {}
  barra();
}
function fechaFaixa() { faixaAu.pause(); faixaN = null; barra(); }
faixaAu.addEventListener('timeupdate', () => { const t = $('#faixa-t'); if (t) t.textContent = tempo(); });
['play', 'pause'].forEach(ev => faixaAu.addEventListener(ev, () => { const bt = $('#bt-faixa'); if (bt) { $('.pi', bt).textContent = faixaAu.paused ? '▶' : '❚❚'; bt.setAttribute('aria-pressed', !faixaAu.paused); } }));
faixaAu.addEventListener('ended', fechaFaixa);
faixaAu.addEventListener('error', () => { if (!faixaN || !faixaAu.src) return; const nn = faixaN; fechaFaixa();
  legenda(navigator.onLine ? `37.${nn} ${D.faixas[nn].t}${': ' + U.naoCarregou}` : SEM_REDE, 3200); });

function barra() {
  const b = $('#barra');
  if (faixaN) {
    const on = !faixaAu.paused;
    b.innerHTML = `<button class="pill" type="button" id="bt-faixa" aria-pressed="${on}"><i class="pi" aria-hidden="true">${on ? '❚❚' : '▶'}</i><span>37.${faixaN} ${D.faixas[faixaN].t}<small id="faixa-t">${tempo()}</small></span></button><button class="nav fx-x" type="button" id="bt-faixa-x" aria-label="${U.fechaFx}">✕</button>`;
    $('#bt-faixa').onclick = () => tocaFaixa(faixaN); $('#bt-faixa-x').onclick = fechaFaixa; return;
  }
  if (voltaPara != null) {
    b.innerHTML = `<button class="pill" type="button" id="bt-volta"><i class="pi" aria-hidden="true">↩</i><span>${U.volta}<small>${U.pagina} ${voltaPara + 1}</small></span></button>`;
    $('#bt-volta').onclick = () => { const v = voltaPara; voltaPara = null; irTela(v); barra(); }; return;
  }
  if (continuar) {
    b.innerHTML = `<button class="pill" type="button" id="bt-cont"><i class="pi" aria-hidden="true">☾</i><span>${U.cont(continuar)}</span></button>`;
    $('#bt-cont').onclick = () => { const n = continuar; continuar = null; irLp('noite-' + n); barra(); }; return;
  }
  b.innerHTML = '';
}

/* ---------------- tela cheia ---------------- */
const tc = $('#tc');
function telaCheia(src, alt, ficha) { $('img', tc).src = src; $('img', tc).alt = alt || ''; $('.tc-f', tc).innerHTML = ficha || ''; tc.hidden = false; $('.tc-x', tc).focus(); }
function fechaTC() { tc.hidden = true; $('img', tc).removeAttribute('src'); }
$('.tc-x', tc).onclick = fechaTC;
tc.addEventListener('click', e => { if (e.target === tc || e.target.tagName === 'IMG') fechaTC(); });
function fichaPainel(k) {
  const p = D.ret[k]; if (!p) return;
  const f = p.f, ft = D.faixas[f];
  telaCheia(B + 'img/' + p.img + '.webp', p.alt, `<h3>${U.noite(p.n)} · ${p.parte}</h3><p>${D.noites[p.n]}. ${U.material}: ${p.mat}. ${U.vermelho}: ${p.verm}.</p>`
    + `<p class="tcb"><button class="pill" type="button" data-faixa="${f}"><i class="pi" aria-hidden="true">▶</i><span>37.${f} ${ft.t}</span></button><button class="pill suave" type="button" data-ir-tc="noite-${p.n}"><span>${U.lerNoite}</span></button></p>`);
}

/* ---------------- toques: botões não viram a página ---------------- */
const INTERATIVO = '#palco button, #palco a';
['pointerdown', 'mousedown', 'touchstart'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest(INTERATIVO)) e.stopPropagation(); }, { capture: true, passive: true }));
document.addEventListener('click', e => {
  const fx = e.target.closest('[data-faixa]'); if (fx && fx.tagName === 'BUTTON') { e.preventDefault(); tocaFaixa(fx.dataset.faixa); return; }
  if (e.target.closest('[data-rod-faixa]')) { e.preventDefault(); const t = telas[livro ? livro.getCurrentPageIndex() : atual]; const f = t && (visiveis().map(k => telas[k] && telas[k].lp.faixa).filter(Boolean).pop()); if (f) tocaFaixa(f); return; }
  const ir = e.target.closest('[data-ir]'); if (ir) { e.preventDefault(); const de = livro ? livro.getCurrentPageIndex() : null;
    if (ir.dataset.ir === 'sumario' && de != null && telas[de] && telas[de].lp.id !== 'sumario') voltaPara = de; else voltaPara = null; irLp(ir.dataset.ir); barra(); return; }
  const it = e.target.closest('[data-ir-tc]'); if (it) { e.preventDefault(); fechaTC(); irLp(it.dataset.irTc); return; }
  const pn = e.target.closest('[data-painel]'); if (pn) { e.preventDefault(); fichaPainel(pn.dataset.painel); return; }
  const tb = e.target.closest('[data-tc]'); if (tb) { e.preventDefault(); const im = $('img', tb); telaCheia(tb.dataset.tc, im ? im.alt : tb.getAttribute('aria-label')); return; }
  if (e.target.closest('[data-compartilhar]')) { e.preventDefault(); compartilha(); return; }
});
let ini = null; const palco = $('#palco');
palco.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, Date.now()]; }, true);
palco.addEventListener('pointerup', e => { if (!ini || e.target.closest(INTERATIVO)) return; const dx = e.clientX - ini[0], dy = e.clientY - ini[1];
  if (Math.abs(dx) > 45 && Math.abs(dy) < Math.abs(dx) && Date.now() - ini[2] < 1000 && livro) { ini = null; if (dx < 0) avanca(); else volta(); } }, true);
palco.addEventListener('click', e => {
  if (!livro || e.target.closest(INTERATIVO)) return;
  if (ini && (Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 10 || Date.now() - ini[2] > 600)) return;
  const r = ($('#palco .stf__parent') || $('#livro')).getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
  if (livro.getOrientation() === 'portrait') { if (x > .35) avanca(); else volta(); return; }
  if (livro.getCurrentPageIndex() === 0) { if (x > .5) avanca(); return; }
  if (x > .5) avanca(); else volta();
});
$('#ant').onclick = volta; $('#prox').onclick = avanca;
// no Safari do iPad, em certos tamanhos de tela, uma camada invisível do folhear cobre os botões ‹ ›:
// o toque é conferido pela posição e a página vira mesmo assim (o clique que viria depois é descartado)
let viaPonto = 0;
const sobre = (e, el) => { const r = el.getBoundingClientRect(); return r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
document.addEventListener('pointerup', e => { if (!e.target.closest || !e.target.closest('#palco')) return;
  for (const [id, f] of [['prox', avanca], ['ant', volta]]) { const el = document.getElementById(id); if (el && sobre(e, el)) { viaPonto = Date.now(); f(); return; } } }, true);
// diagnóstico no aparelho: abra o livro com ?diag=1 para ver o estado do folhear e onde o toque caiu
if (/[?&]diag\b/.test(location.search)) { const dg = document.createElement('div'); dg.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99;background:#000c;color:#ff0;font:12px monospace;padding:4px 8px;pointer-events:none';
  document.body.appendChild(dg); let alvo = '-'; const v = (document.querySelector('script[src*="livro.js"]') || {}).src || '';
  addEventListener('pointerup', e => { const t = e.target; alvo = (t.id || t.className || t.tagName) + ' @' + Math.round(e.clientX) + ',' + Math.round(e.clientY); }, true);
  setInterval(() => { dg.textContent = `v=${v.split('v=')[1] || '?'} tablet=${TABLET} ipad=${IPAD} pag=${livro && livro.getCurrentPageIndex()}/${livro && livro.getPageCount()} ${livro && livro.getOrientation()} ${livro && livro.getState()} tela=${innerWidth}x${innerHeight} toque=${alvo}`; }, 400); }
document.addEventListener('click', e => { if (Date.now() - viaPonto < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', e => { if (!tc.hidden) { if (e.key === 'Escape') fechaTC(); return; } if (e.key === 'ArrowRight') avanca(); else if (e.key === 'ArrowLeft') volta(); });
$('#sair').addEventListener('touchend', e => { e.preventDefault(); location.href = '/#literatura'; }, { passive: false });
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h in primeira && telas[atual] && telas[atual].lp.id !== h) irLp(h); });

/* ---------------- compartilhar ---------------- */
async function compartilha() {
  const SH = { title: U.tit, text: D.compartilhar, url: U.url };
  try { if (navigator.share) { await navigator.share(SH); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const t = SH.text + ' ' + SH.url; try { await navigator.clipboard.writeText(t); } catch (e) {} window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}

/* ---------------- Ler sem internet ---------------- */
(function lerSemInternet() {
  const LO = window.LerOffline, SLUG = 'nove-de-dante'; if (!LO) return;
  let g = D.lang || 'pt'; if (!D.lang) try { g = localStorage.getItem('lido.lang') || 'pt'; } catch (e) {}
  const T = { pt: ['Ler sem internet', 'Disponível sem internet', 'Remover do aparelho', 'Baixando', 'Livro guardado neste aparelho', 'Livro removido do aparelho', 'Não foi possível guardar o livro agora. Tente de novo com internet.', 'O livro tem %s. Baixar usando dados móveis?', 'Para o livro ficar guardado, adicione o lidomar.art à Tela de Início: Compartilhar → Adicionar à Tela de Início.'],
    en: ['Read offline', 'Available offline', 'Remove from device', 'Downloading', 'Book saved on this device', 'Book removed from device', 'Could not save the book now. Try again with internet.', 'The book is %s. Download using mobile data?', 'To keep the book saved, add lidomar.art to your Home Screen: Share → Add to Home Screen.'],
    es: ['Leer sin conexión', 'Disponible sin conexión', 'Quitar del dispositivo', 'Descargando', 'Libro guardado en este dispositivo', 'Libro quitado del dispositivo', 'No se pudo guardar el libro ahora. Inténtalo de nuevo con internet.', 'El libro ocupa %s. ¿Descargar con datos móviles?', 'Para que el libro quede guardado, agrega lidomar.art a la pantalla de inicio: Compartir → Agregar a inicio.'],
    de: ['Offline lesen', 'Offline verfügbar', 'Vom Gerät entfernen', 'Wird geladen', 'Buch auf diesem Gerät gespeichert', 'Buch vom Gerät entfernt', 'Das Buch konnte gerade nicht gespeichert werden. Bitte mit Internet erneut versuchen.', 'Das Buch hat %s. Mit mobilen Daten herunterladen?', 'Damit das Buch gespeichert bleibt, füge lidomar.art zum Home-Bildschirm hinzu: Teilen → Zum Home-Bildschirm.'] };
  const L = T[g] || T.pt;
  if (!LO.suportado) { $$('[data-off-box]').forEach(b => b.hidden = true); return; }
  let baixando = false;
  function mostra(estado, pct, tam) {
    $$('[data-off-box]').forEach(box => {
      const bt = $('[data-off-baixar]', box), rm = $('[data-off-remover]', box), sp = $('span', bt), ic = $('.pi', bt);
      bt.classList.toggle('ok', estado === 'ok');
      if (estado === 'ok') { ic.textContent = '✓'; sp.textContent = L[1]; rm.hidden = false; rm.textContent = L[2]; bt.disabled = true; }
      else if (estado === 'baixando') { ic.textContent = '⤓'; sp.textContent = `${L[3]} ${pct | 0}% ${tam || ''}`; rm.hidden = true; bt.disabled = true; }
      else { ic.textContent = '⤓'; sp.textContent = L[0]; rm.hidden = true; bt.disabled = false; }
    });
  }
  LO.guardado(SLUG).then(m => { mostra(m ? 'ok' : 'nao'); if (m) LO.atualizar(SLUG).then(n => {
    // a cópia guardada estava desatualizada (o app instalado pode ter aberto a versão antiga): recarrega uma vez com a nova
    try { if (n > 0 && !sessionStorage.getItem('lido.recarregou')) { sessionStorage.setItem('lido.recarregou', '1'); location.reload(); } } catch (e) {}
  }); });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-off-remover]')) { e.preventDefault(); await LO.remover(SLUG); mostra('nao'); legenda(L[5]); return; }
    if (!e.target.closest('[data-off-baixar]') || baixando) return;
    e.preventDefault();
    let tam = 0; try { tam = await LO.tamanho(SLUG); } catch (er) { legenda(L[6], 3600); return; }
    if (LO.movel() && !confirm(L[7].replace('%s', LO.mb(tam)))) return;
    baixando = true; mostra('baixando', 0, LO.mb(tam));
    try { await LO.baixar(SLUG, (f, t) => mostra('baixando', t ? f / t * 100 : 100, LO.mb(t || tam))); mostra('ok'); legenda(L[4], 3200); if (LO.dicaIOS()) setTimeout(() => legenda(L[8], 7000), 3400); }
    catch (er) { mostra('nao'); legenda(L[6], 3600); }
    baixando = false;
  });
})();

/* ---------------- montar e remontar ---------------- */
let rt, larg = innerWidth;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(innerWidth - larg) > 40 || !matchMedia('(pointer:coarse)').matches) { larg = innerWidth; monta(); } }, 300); });
monta().then(() => {
  const n = lerJ('noite', 0), aqui = telas[atual] && telas[atual].lp.noite;
  if (n && n !== aqui && !location.hash.startsWith('#noite-')) { continuar = n; barra(); }
});
window.__nove = { ir: irLp, tela: irTela, telaDe: el => telas.findIndex(t => t.page.contains(el)), telas: () => telas.length, primeira: id => primeira[id], atual: () => atual, duplo: () => duplo };
})();
