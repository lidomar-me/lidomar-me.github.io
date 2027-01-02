{
'use strict';
const SITE_URL = 'https://lidomar.art/';   // endereço público do site (sempre o domínio próprio)   // endereço público do site
const D = window.LIDO;
try { if (window.top !== window.self) document.documentElement.classList.add('emb'); } catch (e) { document.documentElement.classList.add('emb'); }
const ALB = D.albuns, BY = Object.fromEntries(ALB.map(a => [a.slug, a]));
// lançamento com data e hora marcadas (campo lanca, ex.: 9 de Dante em 25/12/2026 00:00, horário de Brasília):
// o álbum se libera sozinho no horário, desde que todas as faixas já tenham áudio
const AGORA = Date.now();
const lancou = a => !!(a && a.lanca && AGORA >= Date.parse(a.lanca));
for (const a of ALB) if (a.lanca && a.status === 'em-breve' && lancou(a) && a.faixas.length && a.faixas.every(t => t.audio)) a.status = 'publicado';
const seloLanc = a => a && a.selo ? `<p class="alb-selo">${esc(trC(a.status === 'publicado' ? a.selo.depois : a.selo.antes))}</p>` : '';
const gemeoLinha = a => { const g = a && a.gemeo && BY[a.gemeo]; if (!g) return '';
  const en = (g.lingua || 'pt') === 'en';   // os textos são fixos, como pede a obra: cada um anuncia o gêmeo na língua dele
  return `<p class="alb-gemeo" translate="no">${en ? 'Also in English' : 'Também em português'}: <a href="${linkA(g)}">${esc(g.titulo)} — ${esc(g.sub || '')}</a> (${en ? 'album' : 'álbum'} ${en ? 36 : 35})</p>`; };
const notaLanc = a => a && a.nota ? `<p class="alb-nota">${esc(trC(a.nota))}</p>` : '';
const COL = Object.fromEntries(D.coletaneas.map(c => [c.slug, c]));
const PA = BY.parabolas, PT = PA.faixas;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nn = n => String(n).padStart(2, '0');
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + nn(s % 60); };
const min = s => Math.round(s / 60) + ' min';

/* Faixas: identificador único "album:numero" */
const TR = {};
for (const a of ALB) for (const t of a.faixas) { t.id = a.slug + ':' + t.n; Object.defineProperty(t, 'a', { value: a }); TR[t.id] = t; }
const tid = id => TR[id];
const ptr = n => PT[n - 1];
// link de prévia (?previa=1): o autor ouve antes do lançamento as faixas que já têm áudio; vale até fechar a aba
const PREVIA = (() => { try { if (/[?&]previa\b/.test(location.search)) sessionStorage.setItem('lido.previa', '1'); return sessionStorage.getItem('lido.previa') === '1'; } catch (e) { return /[?&]previa\b/.test(location.search); } })();
const tocavel = t => !!(t && t.audio && (t.a.status === 'publicado' || t.antecipada || PREVIA));   // antecipada: faixa liberada antes do lançamento do álbum
const PLAY = Object.values(TR).filter(tocavel).map(t => t.id);
/* Singles: cada um vira um "álbum" de uma faixa, editável pelo dono */
const SG = D.singles.map((s, i) => ({ slug: 'single-' + i, single: i, titulo: s[0], rotulo: 'Single', ano: 2026, status: 'em-breve', cores: ['#E8DCCB', '#F3ECE1', '#3B3026', '#2A221B'], links: [], faixas: [], qtd: 1 }));
SG.forEach(a => { BY[a.slug] = a; });
function singleSet(i, x) {
  const a = SG[i]; if (!a) return; x = x || {};
  const ok = s => typeof s === 'string' && (/^\/_blob\/[\w.-]+$/.test(s) || /^(img|audio)\//.test(s));
  a.capaUrl = ok(x.capa) ? x.capa : ''; a.capaThumb = ok(x.capaThumb) ? x.capaThumb : a.capaUrl;
  const au2 = ok(x.audio) ? x.audio : '', seg = +x.seg || 0;
  a.status = au2 ? 'publicado' : 'em-breve'; a.ano = +x.ano || 2026;
  const t = { n: 1, title: a.titulo, audio: au2, seg, dur: seg ? fmt(seg) : '', of: 0, pv: seg, completa: !!au2 };
  a.desc = typeof x.desc === 'string' ? x.desc.slice(0, 1200) : '';
  if (typeof x.letra === 'string' && x.letra.trim()) t.ly = letraParaLy(x.letra);
  if (Array.isArray(x.sync) && x.sync.length) { t.sync = x.sync; delete t.ly; }
  for (const k of ['bpm', 'bpi', 'bpf', 'bi', 'mb', 'fs']) if (x[k] != null) t[k] = x[k];
  t.id = a.slug + ':1'; Object.defineProperty(t, 'a', { value: a }); a.faixas = [t]; TR[t.id] = t;
}
function letraParaLy(txt) {
  const out = []; let gap = false;
  for (const l of String(txt).replace(/\r/g, '').split('\n')) {
    const s = l.trim();
    if (!s || /^\[[^\]]*\]$/.test(s) || /^\([^)]*\)$/.test(s)) { gap = out.length > 0; continue; }
    out.push([null, s.slice(0, 200), gap]); gap = false;
    if (out.length > 300) break;
  }
  return out.length ? out : null;
}
const SGINFO = () => (VIVO_REF.singles) || D.singlesInfo || {};
const VIVO_REF = {};
SG.forEach((a, i) => singleSet(i, (D.singlesInfo || {})[a.titulo]));
/* Ordem de coletâneas, álbuns e singles (config.ordem, definida no painel) */
const ORDEM = { sg: null };
function aplicaOrdem(o) {
  if (!o) return;
  const pos = (lista, k) => { const i = (lista || []).indexOf(k); return i < 0 ? 1e6 : i; };
  if (Array.isArray(o.col)) D.coletaneas.sort((a, b) => pos(o.col, a.slug) - pos(o.col, b.slug));
  // álbum lançado (topo) que ainda não está na ordem do painel entra no começo, e não no fim
  const posA = a => { const i = o.alb.indexOf(a.slug); return i < 0 ? (a.topo ? -1 : 1e6) : i; };
  if (Array.isArray(o.alb)) { const sem = ALB.map((a, i) => [a, i]); sem.sort((x, y) => (posA(x[0]) - posA(y[0])) || (x[1] - y[1])); ALB.splice(0, ALB.length, ...sem.map(x => x[0])); }
  if (Array.isArray(o.sg)) ORDEM.sg = o.sg;
}
const sgIdx = () => { const ix = D.singles.map((s, i) => i); if (!ORDEM.sg) return ix; const pos = t => { const i = ORDEM.sg.indexOf(t); return i < 0 ? 1e6 : i; }; return ix.sort((a, b) => (pos(D.singles[a][0]) - pos(D.singles[b][0])) || (a - b)); };
const singlesHTML = () => sgIdx().map(i => singleCard(D.singles[i], i)).join('');
/* Singles novos criados pelo painel: entram no fim da lista */
function garanteSingle(titulo) {
  let i = D.singles.findIndex(s => s[0] === titulo); if (i >= 0) return i;
  i = D.singles.length; D.singles.push([titulo]);
  const a = { slug: 'single-' + i, single: i, titulo, rotulo: 'Single', ano: 2026, status: 'em-breve', cores: ['#E8DCCB', '#F3ECE1', '#3B3026', '#2A221B'], links: [], faixas: [], qtd: 1 };
  SG.push(a); BY[a.slug] = a; singleSet(i, {}); return i;
}
const faixasDe = a => a.faixas.filter(tocavel).map(t => t.id);
const totalSeg = a => a.faixas.reduce((s, t) => s + (t.seg || 0), 0);
const capaA = (a, s = 720) => !a ? null : a.capaUrl ? ((s <= 320 && a.capaThumb) || a.capaUrl) : a.capa ? `${a.capa}-${s <= 320 ? 320 : 720}.webp` : null;
// capa de reserva para álbuns sem capa: quadro no tom do site com o nome do álbum
const capaReserva = a => { const t = String((a && a.titulo) || 'Lidomar'), pal = t.split(/\s+/), lin = []; let l = ''; for (const w of pal) { if ((l + ' ' + w).trim().length > 13 && l) { lin.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) lin.push(l); const L = lin.slice(0, 4), y0 = 300 - L.length * 40; const e = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5E6449"/><stop offset=".6" stop-color="#3B3A31"/><stop offset="1" stop-color="#2C2B27"/></linearGradient></defs><rect width="360" height="360" fill="url(#g)"/><text x="32" y="58" fill="#E8DEC4" font-family="Georgia,serif" font-size="15" letter-spacing="6">LIDOMAR</text>${L.map((x, i) => `<text x="32" y="${y0 + i * 40}" fill="#F6F0E0" font-family="Georgia,serif" font-weight="700" font-size="34">${e(x)}</text>`).join('')}</svg>`); };
const capaX = (a, s = 720) => capaA(a, s) || capaReserva(a);
const art = (t, s = 540) => t.imgBase ? `${t.imgBase}-${t.imgSz ? (t.imgSz.find(z => z >= s) || t.imgSz[t.imgSz.length - 1]) : s <= 160 ? 160 : 540}.webp` : (capaA(t.a, s <= 160 ? 320 : s) || capaReserva(t.a));
const trT = x => (window.I18N && I18N.tt) ? I18N.tt(x) : x;   // nome de faixa no idioma escolhido
const trF = x => (window.I18N && I18N.f) ? I18N.f(x) : x;    // descritivo de faixa no idioma escolhido
const nomeA = a => a.coletanea && !String(a.titulo).startsWith(COL[a.coletanea].titulo) ? `${COL[a.coletanea].titulo} · ${a.titulo}` : a.single != null ? trT(a.titulo) : (a.tituloTr && a.tituloTr[(window.I18N && I18N.lang) || 'pt']) || a.titulo;   // tituloTr: nome traduzido quando a obra pede (Eras)
const seoT = a => a && a.seo && (!window.I18N || I18N.lang === 'pt') ? a.seo.t : '';   // título de busca (só em português)
const linkA = a => a.slug === 'parabolas' ? '#parabolas' : '#a-' + a.slug;
const CADS = D.cadernos || {};
// botão de baixar o Caderno da Obra em PDF (campo cadPdf do álbum)
const shufBtn = (attr, rot) => `<button class="ic-btn shuf-metal" ${attr} aria-label="${rot || 'Tocar em ordem aleatória'}" title="${rot || 'Tocar em ordem aleatória'}"><img src="img/shuffle-metal.webp" alt="" width="40" height="27"></button>`;
// Os PDFs dos Cadernos da Obra ficam só na área de imprensa (decisão de 27/12/2026): na música não há mais botão de PDF.
// Álbum com livro publicado: some o "Folhear o Caderno da Obra" (o caderno fica só na área de imprensa) e fica o "Ler o livro".
const temLivro = (slug, a) => !!(livroDe(slug) || (a && a.livroDe && livroDe(a.livroDe)));
// O link "Ler o livro" do álbum vem de livroDe(slug) (campo "album" do livro em data.js): cada livro novo ganha o link sozinho.
const cadPdfBtn = () => '';
const cadPdfBtnVelho = () => '';
const cadBase = a => a && a.slug === 'parabolas' ? 'parabolas' : (Object.keys(CADS).find(k => CADS[k].slug === (a && a.slug)) || null);
const linkT = t => cadBase(t.a) ? '#' + cadBase(t.a) + '-' + nn(t.n) : linkA(t.a);
const cores = a => a && a.cores ? `--capa-cor:light-dark(${a.cores[0]},${a.cores[2]});--capa-meio:light-dark(${a.cores[1]},${a.cores[3]})` : '';

const WAVE = '<svg viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 C10 4 20 4 30 20 S50 36 60 20 S80 4 90 20 S110 36 120 20" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const TRINCH = '<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 L12 16 L24 44 L36 16 L48 44 L60 16 L72 44 L84 30 C100 14 112 14 128 30 S156 46 172 30 S192 18 200 24" fill="none" stroke="#F5EBDD" stroke-width="2"/></svg>';
const trC = s => (window.I18N && I18N.c) ? I18N.c(s) : s;   // descrição traduzida, quando houver (singles)
const icon = (id, cls = '') => `<svg class="${cls}"><use href="#i-${id}"/></svg>`;
const metal = (size, attrs = '', label = 'Tocar') => `<button class="metal m${size}" ${attrs} aria-label="${label}"><span class="aro"><span class="disc">${icon('play', 'ico-play')}${icon('pause', 'ico-pause')}</span></span></button>`;
const store = {
  get(k, d) { try { const v = localStorage.getItem('lido.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('lido.' + k, JSON.stringify(v)); } catch (e) {} }
};
const mqWide = matchMedia('(min-width:1000px)');
const SG_H = [32, 18, 205, 140, 350, 260];
const capaImg = (a, s, cls = 'capa', extra = '') => (a.single != null && !a.capaUrl) ? `<span class="${cls} capa capa-tipo capa-single" style="--h:${SG_H[a.single % 6]}" aria-hidden="true"><span>${esc(a.titulo)}</span></span>` : (a.capa || a.capaUrl) ? `<img class="${cls}" src="${capaA(a, s)}" alt="Capa de ${esc(nomeA(a))}" loading="lazy" ${extra}>` : `<span class="${cls} capa capa-tipo capa-trinch" aria-hidden="true">${TRINCH}<span>${esc(a.titulo)}</span></span>`;

/* ---------------- Faixa do dia (troca às 9h, horário de Brasília) ---------------- */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function perm(c) { const r = rng(c * 7919 + 13), a = PLAY.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function diaIdx(ms = Date.now()) { return Math.floor((ms - 3 * 3600e3 - 9 * 3600e3) / 864e5); }
let _dia = null;
function faixaDoDia() {
  const d = diaIdx(); if (_dia && _dia[0] === d) return _dia[1];
  const L = PLAY.length, c = Math.floor(d / L), p = ((d % L) + L) % L, a = perm(c);
  _dia = [d, a[p]]; return a[p];
}
function dataHoje() { return new Date(Date.now() - 9 * 3600e3).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long' }); }

/* ---------------- Curtidas (no aparelho) ---------------- */
let curtidas = new Set(store.get('curtidas', []).map(x => typeof x === 'number' ? 'parabolas:' + x : x).filter(tid));
/* ---- Conta Google: guarda as curtidas para usar em qualquer aparelho ---- */
const G_CLIENT = '870341453826-bk5klphjodqme43mfissmnma604sl7pk.apps.googleusercontent.com';
const CONTA = { on: false, pronta: false };
let sincT = null;
function sincCur() {
  if (!CONTA.on) return; clearTimeout(sincT);
  sincT = setTimeout(() => fetch('/api/conta', { method: 'PUT', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ curtidas: [...curtidas] }) }).then(r => { if (r.status === 401) { CONTA.on = false; contaUI(); } }).catch(() => {}), 800);
}
function aplicaConta(d) {
  CONTA.on = !!(d && d.conectado); CONTA.pronta = true;
  // músicas baixadas ficam no aparelho ao sair da conta e voltam ao entrar de novo; se entrar outra conta, são apagadas
  if (CONTA.on && d.marca) { const dono = store.get('offDono', ''); if (dono && dono !== d.marca && OFFS.size) offApagaTudo(); store.set('offDono', d.marca); }
  if (CONTA.on) { curtidas = new Set((d.curtidas || []).filter(tid)); store.set('curtidas', [...curtidas]); CONTA.ouvidas = d.ouvidas || {}; setTimeout(() => continuaOferece(d.continua), 1500); }
  contaUI();
}
function gContaMenu() { const b = document.querySelector('[data-gconta]'); if (b) { b.setAttribute('aria-checked', !!CONTA.on); b.title = CONTA.on ? 'Conectado: toque para sair da conta' : 'Desconectado: toque para entrar com o Google'; } }
function contaUI() {
  curN(); ui(); gContaMenu();
  if (/^#(curtidas|curtidas-faixas|baixadas)$/.test(location.hash)) { const y = scrollY; rota(); scrollTo(0, y); }
}
async function contaInicia() {
  if (!/^https:|localhost/.test(location.protocol + location.hostname) || location.hostname.endsWith('github.io')) return;
  try { const ac = new AbortController(); setTimeout(() => ac.abort(), 6000); const r = await fetch('/api/conta', { credentials: 'same-origin', signal: ac.signal }); if (r.ok) { const d = await r.json(); await entrouApple(d); store.set('contaGuard', d && d.conectado ? { conectado: true, marca: d.marca || '', ouvidas: d.ouvidas || {} } : null); aplicaConta(d); } }
  catch (e) { const g = store.get('contaGuard', null); if (g && g.conectado) { CONTA.semRede = true; aplicaConta({ ...g, curtidas: [...curtidas] }); return; } }   // sem internet: usa a conta guardada neste aparelho
  if (!CONTA.pronta) { CONTA.pronta = true; contaUI(); }
  if (!CONTA.on && store.get('gUsou', 0)) entraSozinho();
}
let gisP = null;
const carregaGis = () => gisP || (gisP = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = ok; sc.onerror = () => { gisP = null; no(); }; document.head.appendChild(sc); }));
let gisIni = false;
function iniGis() { if (gisIni) return; gisIni = true; google.accounts.id.initialize({ client_id: G_CLIENT, callback: entrouGoogle, ux_mode: 'popup', auto_select: true, cancel_on_tap_outside: true, itp_support: true, use_fedcm_for_prompt: true, context: 'signin' }); }
// Entrada automática: se a conta Google do aparelho já autorizou o site, entra sem clicar
async function entraSozinho() { if (CONTA.on) return; try { await carregaGis(); iniGis(); google.accounts.id.prompt(); } catch (e) {} }
async function botaoGoogle() {
  const el = $('#gBtn'); if (!el || CONTA.on) return;
  try { await carregaGis(); } catch (e) { el.textContent = 'Não foi possível carregar o botão do Google. Verifique a conexão.'; return; }
  iniGis(); google.accounts.id.prompt();
  google.accounts.id.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: Math.min(320, el.clientWidth || 300) });
}
async function entrouGoogle(resp) {
  try {
    const r = await fetch('/api/conta/entrar', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ credential: resp.credential, curtidas: [...curtidas] }) });
    const d = await r.json(); if (!r.ok) throw new Error(d.erro || 'erro');
    aplicaConta(d); store.set('gUsou', 1); toast('Curtidas guardadas na sua conta Google');
  } catch (e) { toast('Não foi possível entrar com o Google'); }
}
async function sairConta() {
  try { await fetch('/api/conta/sair', { method: 'POST', credentials: 'same-origin' }); } catch (e) {}
  try { google.accounts.id.disableAutoSelect(); } catch (e) {}
  CONTA.on = false; store.set('gUsou', 0); store.set('contaGuard', null); store.set('contaVia', ''); toast(OFFS.size ? 'Você saiu. As curtidas e as músicas baixadas continuam neste aparelho; as baixadas voltam a aparecer quando você entrar.' : 'Você saiu. As curtidas continuam neste aparelho.'); contaUI();
}
const CONTA_VANT = `<ul class="conta-vant"><li>${icon('heart-on')}<span><b>Curtidas em qualquer aparelho</b> no celular, no computador e no tablet</span></li><li>${icon('play')}<span><b>Continue de onde parou</b> comece no celular e termine no computador</span></li><li>${icon('star')}<span><b>Suas mais ouvidas</b> a sua trilha pessoal, montada sozinha</span></li><li>${icon('dl')}<span><b>Ouça off-line</b> baixe álbuns, playlists e curtidas para o app instalado</span></li></ul>
  <p class="conta-priv">${icon('lock')} <b>Sem coleta de dados pessoais.</b> Não guardamos seu nome, e-mail nem foto: sua conta vira só um código anônimo. <a href="/privacidade">Como funciona</a></p>`;
/* ---- Entrar com a Apple (redirecionamento pela Apple; volta com ?entrou=apple) ----
   Fica escondido até o Services ID estar configurado no Apple Developer (APPLE_PRONTO); para testar antes: ?apple=1 */
const APPLE_PRONTO = false;
if (new URLSearchParams(location.search).get('apple') === '1') store.set('appleTeste', 1);
const APPLE_ON = APPLE_PRONTO || !!store.get('appleTeste', 0);
const ENTROU = new URLSearchParams(location.search).get('entrou');
if (ENTROU) { const u = new URL(location.href); u.searchParams.delete('entrou'); history.replaceState(null, '', u.pathname + u.search + location.hash); }
const APPLE_LOGO = '<svg class="a-logo" viewBox="0 0 17 20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 4.8 2 5.8 1.1 7.4c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.9 3.4-.9 1.6 0 2 .9 3.4.8 1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-3-4.3zM11.5 3c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z"/></svg>';
const appleBtn = () => APPLE_ON ? `<a class="a-btn" href="/api/conta/apple?volta=${encodeURIComponent(/^#[\w-]{0,60}$/.test(location.hash) ? location.hash : '#curtidas')}" data-apple>${APPLE_LOGO}<span>Continuar com a Apple</span></a>` : '';
// ao voltar da Apple: junta as curtidas deste aparelho com as da conta
async function entrouApple(d) {
  if (ENTROU === 'cancelado') return;
  if (ENTROU === 'erro') { toast('Não foi possível entrar com a Apple'); return; }
  if (ENTROU !== 'apple' || !d || !d.conectado) return;
  const uni = [...new Set([...(d.curtidas || []), ...curtidas])];
  try { const r = await fetch('/api/conta', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ curtidas: uni }) }); if (r.ok) d.curtidas = (await r.json()).curtidas || uni; } catch (e) { d.curtidas = uni; }
  store.set('contaVia', 'apple'); toast('Curtidas guardadas na sua conta Apple');
}
function contaBox() {
  // quem já entrou não vê o informativo (sair fica no menu); antes de saber se há conta, não mostra nada
  if (!CONTA.pronta || CONTA.on) return '';
  return `<div class="conta-box"><p><b>${APPLE_ON ? 'Entre com o Google ou a Apple e leve sua música com você.' : 'Entre com o Google e leve sua música com você.'}</b></p>${CONTA_VANT}<div id="gBtn" class="g-btn"></div>${appleBtn()}</div>`;
}
/* ---- Audição: estatística anônima por faixa + "continuar de onde parou" e "mais ouvidas" na conta ---- */
const OUV = { id: null, seg: 0, ct: null, total: 0 };
const ouvDev = (() => { let d = store.get('ouvId', ''); if (!/^[0-9a-f]{24}$/.test(d)) { d = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); store.set('ouvId', d); } return d; })();
function ouvEnvia(id, seg, pos) {
  if (!CF || !id) return; const t = tid(id); if (!t) return;
  const dur = t.seg || PV(t) || 0;
  try { fetch('/api/conta/ouvir', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, seg: Math.round(seg), dur: Math.round(dur), pos: Math.round(pos || 0), d: ouvDev }) }).catch(() => {}); } catch (e) {}
}
function ouvFecha(pos) {   // encerra a audição da faixa atual (troca de faixa, fim, saída do site)
  if (OUV.id && OUV.seg >= 5) {
    ouvEnvia(OUV.id, OUV.seg, pos); OUV.total++;
    if (CONTA.on) { const ou = CONTA.ouvidas || (CONTA.ouvidas = {}), x = ou[OUV.id] || (ou[OUV.id] = { n: 0, seg: 0 }); x.n++; x.seg += Math.round(OUV.seg); }
    convitePode();
  }
  OUV.id = null; OUV.seg = 0; OUV.ct = null;
}
function ouvPos() { const t = tid(atual()); return t ? Math.max(0, (au.currentTime || 0) - OF(t)) : 0; }
function ouvLiga() {   // (chamado depois que o player existe)
au.addEventListener('timeupdate', () => {
  const id = atual(); if (!id) return;
  if (OUV.id !== id) { ouvFecha(0); OUV.id = id; OUV.ct = au.currentTime; return; }
  const d = au.currentTime - (OUV.ct == null ? au.currentTime : OUV.ct); OUV.ct = au.currentTime;
  if (!au.paused && d > 0 && d < 2.5) OUV.seg += d;
});
au.addEventListener('pause', () => { if (CONTA.on && OUV.id && !au.ended) ouvEnvia(OUV.id, 0, ouvPos()); });   // só guarda onde parou
au.addEventListener('ended', () => ouvFecha(0));
addEventListener('pagehide', () => ouvFecha(ouvPos()));
}
function continuaOferece(c) {
  if (!c || !c.id || P.iniciou || Date.now() - c.em > 30 * 86400e3) return;
  const t = tid(c.id); if (!tocavel(t) || c.pos < 10) return;
  toast(`Continuar “${t.title}” de ${fmt(c.pos)}`, { rot: 'Continuar', fn: () => { tocaAlbum(t.a.slug, c.id, false); setTimeout(() => saltaPara(tid(c.id), c.pos), 900); } });
}
/* ---- Convite para entrar com o Google (no máximo a cada 3 semanas, nunca para quem já entrou) ---- */
function convitePode() {
  if (!CF || CONTA.on || !CONTA.pronta || $('.convite')) return;
  if (Date.now() - store.get('conviteEm', 0) < 21 * 86400e3) return;
  if (OUV.total < 2 && !curtidas.size) return;
  const el = document.createElement('div'); el.className = 'convite'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Entrar com o Google');
  el.innerHTML = `<button class="convite-x" aria-label="Agora não">×</button><p class="convite-tit">Guarde sua música na sua conta</p>${CONTA_VANT}<div id="gBtnConv" class="g-btn"></div><button class="convite-nao">Agora não</button>`;
  document.body.appendChild(el); store.set('conviteEm', Date.now());
  const fecha = () => { el.classList.add('sai'); setTimeout(() => el.remove(), 300); };
  el.querySelector('.convite-x').onclick = fecha; el.querySelector('.convite-nao').onclick = fecha;
  carregaGis().then(() => { iniGis(); const g = $('#gBtnConv'); if (g) google.accounts.id.renderButton(g, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: Math.min(300, g.clientWidth || 280) }); }).catch(() => {});
  const vigia = setInterval(() => { if (CONTA.on) { clearInterval(vigia); fecha(); } if (!el.isConnected) clearInterval(vigia); }, 1000);
}
function tiraTodas() {
  const antes = [...curtidas]; if (!antes.length) return;
  curtidas = new Set(); store.set('curtidas', []); sincCur(); ui(); curN();
  if (location.hash === '#curtidas') rota();
  toast(`${antes.length} faixa${antes.length === 1 ? '' : 's'} tirada${antes.length === 1 ? '' : 's'} das curtidas`, { rot: 'Desfazer', fn: () => { antes.forEach(id => curtidas.add(id)); store.set('curtidas', [...curtidas]); sincCur(); ui(); curN(); if (location.hash === '#curtidas') rota(); } });
}
function curtirPl(slug) {
  const pl = plBy(slug), ids = pl ? plIds(pl) : []; if (!ids.length) return;
  const todas = ids.every(id => curtidas.has(id));
  if (todas) ids.forEach(id => curtidas.delete(id)); else ids.forEach(id => curtidas.add(id));
  store.set('curtidas', [...curtidas]); sincCur();
  toast(todas ? `${ids.length} faixas tiradas de Suas curtidas` : `${ids.length} faixas guardadas em Suas curtidas`);
  ui(); curN();
}
function curtir(id) {
  curtidas.has(id) ? curtidas.delete(id) : curtidas.add(id);
  store.set('curtidas', [...curtidas]); sincCur();
  if (curtidas.has(id)) { toast('Guardada em Suas curtidas'); setTimeout(convitePode, 2500); } else toast('Removida de Suas curtidas', { rot: 'Desfazer', fn: () => { if (!curtidas.has(id)) curtir(id); } });
  ui();
  const c = $('#curtidasBox'); if (c) c.innerHTML = curtidasHTML(); curN(); if (location.hash === '#curtidas') { const y = scrollY; rota(); scrollTo(0, y); }
}

/* ---------------- Player ---------------- */
const au = $('#audio');
// faixas baixadas para ouvir off-line (só com a conta Google): o app pede com ?off=1 e o sw.js entrega do aparelho
const OFFS = new Set(store.get('off', []));
const AUD = t => t && OFFS.has(t.id) ? t.audio + (t.audio.includes('?') ? '&' : '?') + 'off=1' : t && t.audio;
// Diagnóstico: registra quem manda o player de volta ao início (posição ou arquivo trocado durante a reprodução)
(() => {
  try {
    const H = HTMLMediaElement.prototype, dt = Object.getOwnPropertyDescriptor(H, 'currentTime'), ds = Object.getOwnPropertyDescriptor(H, 'src');
    let ult = 0; setInterval(() => {
      if (au.paused) return; const c = au.currentTime;
      if (ult > 2 && c < ult - 2 && c < 2) { let b = ''; try { for (let i = 0; i < au.buffered.length; i++) b += au.buffered.start(i).toFixed(1) + '-' + au.buffered.end(i).toFixed(1) + ' '; } catch (e) {} diag('volta-sozinho', 'de ' + ult.toFixed(1) + ' para ' + c.toFixed(1) + ' id=' + au.dataset.id + ' cont=' + CONT.on + ' buf=' + b + ' src=' + String(au.getAttribute('src')).slice(0, 30)); }
      ult = c;
    }, 500);
    Object.defineProperty(au, 'currentTime', { get() { return dt.get.call(this); }, set(v) {
      // fluxo contínuo: pular para um ponto ainda não preparado recomeça o preparo a partir dali
      if (CONT.on && !CONT.saltando) { let fim = 0; try { const B = this.buffered; fim = B.length ? B.end(B.length - 1) : 0; } catch (e) {} const t = tid(atual()), g = contSeg(t);
        if (t && g && v > fim + 0.5 && v < g.fim) { CONT.saltando = true; const tocava = !this.paused; contInicia(t, v - g.ini); CONT.saltando = false; if (tocava) { const pr = this.play(); if (pr) pr.catch(() => {}); } return; } } if (ult > 2 && v < ult - 2 && v < 2) { const e = new Error('currentTime ' + (+ult).toFixed(1) + ' -> ' + v + ' id=' + au.dataset.id); setTimeout(() => diag('volta-tempo', e), 0); } dt.set.call(this, v); } });
    Object.defineProperty(au, 'src', { get() { return ds.get.call(this); }, set(v) { if (ult > 2 && !au.paused) { const e = new Error('src -> ' + String(v).slice(0, 60) + ' em ' + (+ult).toFixed(1) + ' id=' + au.dataset.id); setTimeout(() => diag('volta-src', e), 0); } ds.set.call(this, v); } });
    au.addEventListener('emptied', () => { if (ult > 2) diag('volta-emptied', 'emptied em ' + ult.toFixed(1) + ' id=' + au.dataset.id); });
    // linha do tempo dos primeiros 25 s de reprodução após abrir o app (uma vez por sessão)
    let t0 = 0, log = [];
    const reg = ev => { if (!t0) return; const dt = ((performance.now() - t0) / 1000).toFixed(1); let b = ''; try { const B = au.buffered; if (B.length) b = B.start(0).toFixed(1) + '-' + B.end(B.length - 1).toFixed(1) + (B.length > 1 ? '(' + B.length + ')' : ''); } catch (e) {} log.push(dt + ' ' + ev + ' t=' + (+dt_ct()).toFixed(1) + ' b=' + b + (CONT.on ? ' C' : '') + (au.paused ? ' P' : '')); };
    const dt_ct = () => dt.get.call(au);
    ['play', 'playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'emptied', 'loadstart', 'loadedmetadata', 'canplay', 'ended', 'error', 'durationchange'].forEach(e => au.addEventListener(e, () => reg(e)));
    au.addEventListener('play', () => { if (t0 || store.get('trilhaFeita', '') === new Date().toISOString().slice(0, 13)) return; t0 = performance.now(); reg('inicio src=' + String(au.getAttribute('src')).slice(0, 20) + ' MSX=' + !!MSX);
      const iv = setInterval(() => reg('tick'), 1000);
      setTimeout(() => { clearInterval(iv); diag('trilha', log.join('\n')); }, 25000); });
  } catch (e) {}
})();
const P = { fila: [], i: -1, shuffle: false, shuffleManual: store.get('shuf', null), rep: 'off', iniciou: false, origem: '' };
const atual = () => P.i >= 0 ? P.fila[P.i] : null;
/* Modo contínuo: no iPhone (ManagedMediaSource) as faixas completas da fila tocam num único fluxo de áudio,
   para o iOS não cortar o som na troca de faixa com o app em segundo plano. Teste em outro navegador: ?continuo=1 */
const MSX = window.ManagedMediaSource || (/[?&]continuo=1/.test(location.search) ? window.MediaSource : null);
const CONT = { on: false, ms: null, sb: null, segs: new Map(), url: '', ger: 0, fila: Promise.resolve(), bytes: new Map() };
const diagJa = new Set();
function diag(onde, err) {   // envia o erro técnico (sem dados pessoais) para diagnóstico
  const msg = typeof err === 'string' ? err.slice(0, 3800) : (err && (err.name || err.message) ? (err.name || '') + ': ' + (err.message || '') + ' | ' : '') + String((err && err.stack) || err).slice(0, 700) + (au.error ? ' | media ' + au.error.code + ' ' + (au.error.message || '') : '') + (CONT.ms ? ' | ms ' + CONT.ms.readyState : ''), k = onde + msg;
  if (diagJa.has(k) || diagJa.size > 8) return; diagJa.add(k);
  diagEnvia({ onde, msg: (navigator.onLine === false ? '[sem rede] ' : '') + msg, em: new Date().toISOString() });
}
// sem internet o diagnóstico fica guardado no aparelho e vai quando a rede voltar
function diagEnvia(x) {
  const guarda = () => { try { const f = store.get('diagFila', []); f.push(x); store.set('diagFila', f.slice(-15)); } catch (e) {} };
  if (navigator.onLine === false) return guarda();
  try { fetch('/api/diag', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ onde: x.onde, msg: (x.em ? '(' + x.em + ') ' : '') + x.msg }) }).then(r => { if (!r.ok) guarda(); }, guarda); } catch (e) { guarda(); }
}
function diagEsvazia() { if (navigator.onLine === false) return; const f = store.get('diagFila', []); if (!f.length) return; store.set('diagFila', []); f.forEach(diagEnvia); }
addEventListener('online', () => setTimeout(diagEsvazia, 2000)); setTimeout(diagEsvazia, 5000);
// detalhes quando uma faixa não carrega sem internet (para achar o que faltou no aparelho)
async function diagOff(onde, t) {
  try {
    const url = t ? new URL(t.audio, location.href) : null, k = url ? url.origin + url.pathname : '';
    const naCache = k ? !!(await caches.match(k, { cacheName: 'lido-off' })) : false;
    const w = !!(await caches.match(new URL('mp3s.js?v=202701012315', location.href).href, { ignoreSearch: true })), l = !!(await caches.match(new URL('vendor/lame.min.js', location.href).href, { ignoreSearch: true }));
    diag(onde, `id=${t && t.id} baixada=${t ? OFFS.has(t.id) : '-'} cache=${naCache} sw=${navigator.serviceWorker && navigator.serviceWorker.controller ? 'ativo' : 'nao'} cont=${CONT.on} mp3s=${w} lame=${l} online=${navigator.onLine} src=${(au.getAttribute('src') || '').slice(0, 60)} err=${au.error ? au.error.code : '-'}`);
  } catch (e) { diag(onde, 'falha no diagOff ' + e); }
}
const contSeg = t => { const g = t && CONT.on ? CONT.segs.get(t.id) : null; return g && !g.pend ? g : null; };
const OF = t => { const g = contSeg(t); return g ? g.ini : (t && t.of) || 0; };
const PV = t => { const g = contSeg(t); return g && g.fim > g.ini ? g.fim - g.ini : (t && t.pv) || 30; };
let fimGuard = false, userPause = false, mixando = false, MIXON = store.get('mix', 1) !== 0;
let pausaEm = 0, msPausaEm = 0;
function pausa() { userPause = true; pausaEm = Date.now(); au.pause(); }
const tocando = () => !au.paused && !au.ended;
function embaralha(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function montaFila(base, primeira, shuf) {
  if (!shuf) { P.fila = base.slice(); P.i = Math.max(0, P.fila.indexOf(primeira)); }
  else { P.fila = [primeira, ...embaralha(base.filter(x => x !== primeira))]; P.i = 0; }
  P.base = base; P.shuffle = shuf;
}
/* Na abertura do app, espera os arquivos completos das faixas (na nuvem) antes de começar a tocar:
   assim a música não começa pela versão provisória e depois volta ao início. */
let docsOk = false, docsT = null; const docsFila = [];
function docsProntos() { if (docsOk) return; docsOk = true; clearTimeout(docsT); const f = docsFila.splice(0); if (f.length) f[f.length - 1](); }
const SILENCIO = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//sQxAADwAABpAAAACAAADSAAAAETEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xLEKYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+xDEU4PAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EsR9A8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7EMSnA8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';
function carrega(id, auto = true) {
  if (!docsOk) {   // destrava o áudio no toque (exigência do iPhone) e toca assim que os dados chegarem
    if (auto && !au.getAttribute('src')) { au.src = SILENCIO; const pr = au.play(); if (pr) pr.catch(() => {}); }
    P.iniciou = true; docsFila.push(() => carrega(id, auto)); if (auto) toast('Preparando a música…'); ui(); return;
  }
  const t = tid(id); if (!tocavel(t)) return;
  if (!mixando && mixT) mixPara();
  const antes = au.dataset.id;
  if (antes !== id) {
    au.dataset.id = id; fimGuard = false;
    const g = CONT.on && CONT.segs.get(t.id);
    if (g && !g.pend && (au.currentTime < g.ini - 0.3 || au.currentTime > g.fim) && !contTem(g.ent)) contInicia(t);   // (ex.: faixa anterior já descartada do fluxo)
    else if (g) { if (!g.pend && (au.currentTime < g.ini - 0.3 || au.currentTime > g.fim)) { try { au.currentTime = g.ent; } catch (e) {} } }
    else if (contPode(t) && !(CONT.on && document.hidden && CONT.segs.size)) contInicia(t);
    else if (CONT.on && document.hidden) contAnexa(t, true);   // em segundo plano: emenda no fluxo atual
    else {
      contFecha();
      if (au.getAttribute('src') !== AUD(t)) au.src = AUD(t);
      const desl = mixando ? mixIni : 0;
      const vai = () => { try { au.currentTime = OF(t) + desl; } catch (e) {} };
      if (au.readyState >= 1) vai(); else au.addEventListener('loadedmetadata', vai, { once: true });
    }
    contAdianta();
  }
  P.iniciou = true; if (auto) P.miniOff = false;
  if (auto) { const p = au.play(); if (p) p.catch(() => { if (document.hidden) pendPlay = true; ui(); }); }
  sessao(t); ui(); janRender(); filaRender();
  segueCaderno(antes, id);
}
function contTem(s) { const bf = au.buffered; for (let i = 0; i < bf.length; i++) if (s >= bf.start(i) + 0.05 && s <= bf.end(i) - 1.5) return true; return false; }
function contPode(t) {
  try { return !window.__semContinuo && !!MSX && t && t.completa && !t.of && /\.mp3(\?|$)/i.test(t.audio) && MSX.isTypeSupported('audio/mpeg'); } catch (e) { return false; }
}
function contFecha() {
  if (!CONT.on) return;
  CONT.on = false; CONT.ger++; CONT.segs.clear(); CONT.sb = null; CONT.ms = null; CONT.forca = null;
  try { URL.revokeObjectURL(CONT.url); } catch (e) {}
  au.removeAttribute('src'); CONT.url = '';
}
function contInicia(t, desde = 0) {
  contFecha();
  const ms = new MSX(), ger = ++CONT.ger;
  Object.assign(CONT, { on: true, ms, sb: null, url: URL.createObjectURL(ms), fila: Promise.resolve() });
  try { au.disableRemotePlayback = true; } catch (e) {}
  CONT.pronto = new Promise(ok => ms.addEventListener('sourceopen', () => {
    if (ger !== CONT.ger) return;
    try { CONT.sb = ms.addSourceBuffer('audio/mpeg'); CONT.sb.mode = 'sequence'; } catch (e) { contDesiste(t); }
    ok();
  }, { once: true }));
  au.src = CONT.url;
  CONT.forca = null; contProdutor(ger, t, desde);
  // garantia: se em 7 s o fluxo novo não começou a tocar (com o app na tela), toca a faixa direto do arquivo
  const c0 = Date.now();
  setTimeout(() => {
    if (ger !== CONT.ger || !CONT.on || au.paused || document.hidden || au.dataset.id !== t.id) return;
    const g = contSeg(t), andou = g ? au.currentTime - g.ent : au.currentTime;
    if (andou > 0.8) { CONT.retentou = null; return; }
    let b = ''; try { for (let i = 0; i < au.buffered.length; i++) b += au.buffered.start(i).toFixed(1) + '-' + au.buffered.end(i).toFixed(1) + ' '; } catch (e) {}
    diag('cont-nao-iniciou', 'id=' + t.id + ' rs' + au.readyState + ' ns' + au.networkState + ' t=' + au.currentTime.toFixed(2) + ' buf=' + b + ' seg=' + (g ? 'ok' : 'pend') + ' ms=' + (CONT.ms && CONT.ms.readyState) + ' ' + (Date.now() - c0) + 'ms');
    if (CONT.retentou !== t.id) { CONT.retentou = t.id; contInicia(t, desde); const p = au.play(); if (p) p.catch(() => {}); return; }   // 1ª vez: refaz o fluxo
    contDesiste(t);   // 2ª vez: toca direto do arquivo
  }, 7000);
  if (!store.get('contAviso', 0)) { store.set('contAviso', 1); setTimeout(() => toast('Reprodução contínua ativada: a música segue com o app em segundo plano'), 1500); }
}
function contDesiste(t, motivo) {   // se o navegador recusar o fluxo contínuo, volta ao modo normal no mesmo ponto
  if (motivo) diag('continuo', motivo);
  if (navigator.onLine === false) diagOff('off-continuo', t);
  const pos = t && CONT.on ? Math.max(0, au.currentTime - OF(t)) : 0, tocava = !au.paused;
  contFecha(); window.__semContinuo = true;
  if (t && au.dataset.id === t.id) {
    au.src = AUD(t);
    const vai = () => { try { au.currentTime = OF(t) + pos; } catch (e) {} };
    if (au.readyState >= 1) vai(); else au.addEventListener('loadedmetadata', vai, { once: true });
    if (tocava) { const pr = au.play(); if (pr) pr.catch(() => ui()); }
  }
}
const semId3 = buf => {
  let u = new Uint8Array(buf), a = 0, b = u.length;
  while (b - a > 10 && u[a] === 73 && u[a + 1] === 68 && u[a + 2] === 51) a += 10 + ((u[a + 6] & 127) << 21 | (u[a + 7] & 127) << 14 | (u[a + 8] & 127) << 7 | (u[a + 9] & 127)) + (u[a + 5] & 16 ? 10 : 0);
  if (b - a > 128 && u[b - 128] === 84 && u[b - 127] === 65 && u[b - 126] === 71) b -= 128;
  return u.subarray(a, b);
};
async function contBytes(t) {
  if (!CONT.bytes.has(t.id)) CONT.bytes.set(t.id, fetch(AUD(t)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(semId3));
  return CONT.bytes.get(t.id);
}
// Quadros MP3: posição em bytes de cada quadro (para recortar trechos exatos)
function mp3Quadros(u) {
  const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000];
  const offs = []; let i = 0, sr = 44100;
  while (i + 4 < u.length) {
    if (u[i] === 255 && (u[i + 1] & 0xFE) === 0xFA) {      // MPEG-1 Layer III
      const br = BR[u[i + 2] >> 4], s2 = SR[(u[i + 2] >> 2) & 3], pad = (u[i + 2] >> 1) & 1;
      if (br && s2) { sr = s2; offs.push(i); i += Math.floor(144000 * br / s2) + pad; continue; }
    }
    i++;
  }
  return { offs, sr, dur: offs.length * 1152 / sr };
}
function sbFaz(sb, fn) {
  return new Promise((ok, no) => {
    const tira = () => { sb.removeEventListener('updateend', fim); sb.removeEventListener('error', erro); };
    const fim = () => { tira(); ok(); }, erro = () => { tira(); no(new Error('sb')); };
    sb.addEventListener('updateend', fim); sb.addEventListener('error', erro);
    try { fn(); } catch (e) { tira(); no(e); }
  });
}
/* Fluxo contínuo com mixagem sem emendas: todas as faixas passam pelo mesmo caminho
   (decodifica → mistura → codifica num único codificador), então não há "pulo de agulha" nas junções. */
const RATE = 44100, ENC_ATRASO = 1105 / RATE;
const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
let decCtx = null;
const ENC = { w: null, seq: 0, pend: new Map() };
// O codificador roda num Worker. No iPhone, o Worker e o importScripts dele podem não passar pelo sw.js:
// sem internet, não carregariam. Por isso o código é lido pela página (que passa pelo sw.js e acha a cópia
// guardada no aparelho) e o Worker nasce de um blob, já com a biblioteca dentro.
async function criaEnc() {
  try {
    const [a, b] = await Promise.all([fetch('vendor/lame.min.js').then(r => { if (!r.ok) throw 0; return r.text(); }), fetch('mp3s.js?v=202701012315').then(r => { if (!r.ok) throw 0; return r.text(); })]);
    return new Worker(URL.createObjectURL(new Blob([a + '\n' + b.replace(/importScripts\([^)]*\);?/, '')], { type: 'text/javascript' })));
  } catch (e) { return new Worker('mp3s.js?v=202701012315'); }
}
function encoda(L, R, novo) {
  if (!ENC.p) ENC.p = criaEnc().then(w => { ENC.w = w; w.onmessage = e => { const f = ENC.pend.get(e.data.id); ENC.pend.delete(e.data.id); if (f) f(e.data.b); }; return w; });
  return ENC.p.then(w => new Promise(ok => { const id = ++ENC.seq; ENC.pend.set(id, ok); w.postMessage({ id, L, R, novo }, [L.buffer, R.buffer]); }));
}
async function pcmQuadros(X, k0, k1) {   // PCM dos quadros [k0, k1), com quadros extras antes para o decodificador aquecer
  const a = Math.max(0, k0 - 4), b = Math.min(X.Q.offs.length, k1 + 2);
  const fatia = X.u.slice(X.Q.offs[a], b < X.Q.offs.length ? X.Q.offs[b] : X.u.length);
  decCtx = decCtx || new OAC(2, 1, RATE);
  const dec = ab => new Promise((ok, no) => { const p = decCtx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); });
  let buf;
  try { buf = await dec(fatia.buffer); }
  catch (e) {   // alguns navegadores só decodificam a partir do começo do arquivo: tenta com o primeiro quadro na frente
    diag('decodifica', e);
    const q0 = X.u.subarray(X.Q.offs[0], X.Q.offs[1]), junto = new Uint8Array(q0.length + fatia.length); junto.set(q0); junto.set(fatia, q0.length);
    const b2 = await dec(junto.buffer), pula = Math.round(1152 * RATE / X.Q.sr);
    const c2 = new (window.AudioBuffer)({ length: b2.length - pula, numberOfChannels: b2.numberOfChannels, sampleRate: RATE });
    for (let c = 0; c < b2.numberOfChannels; c++) c2.getChannelData(c).set(b2.getChannelData(c).subarray(pula));
    buf = c2;
  }
  const esc = RATE / X.Q.sr, i0 = Math.round((k0 - a) * 1152 * esc), n = Math.round((k1 - k0) * 1152 * esc);
  const L = new Float32Array(n), R = new Float32Array(n), cl = buf.getChannelData(0), cr = buf.numberOfChannels > 1 ? buf.getChannelData(1) : cl;
  L.set(cl.subarray(i0, Math.min(cl.length, i0 + n))); R.set(cr.subarray(i0, Math.min(cr.length, i0 + n)));
  return [L, R];
}
async function contProdutor(ger, t0, desde = 0) {
  await CONT.pronto; const sb = CONT.sb; if (ger !== CONT.ger || !sb) return;
  let amostras = 0, primeiro = true;
  const vivo = () => { if (ger !== CONT.ger) throw new Error('fim'); };
  const T = s => s / RATE + ENC_ATRASO;
  let resto = new Uint8Array(0), quadros = 0, ADIANTE = 100;   // segundos produzidos à frente (o iPhone tem pouca memória para isso)
  const poe = async (L, R) => {
    const n = L.length;   // (o bloco é transferido ao codificador e fica vazio aqui)
    try { eqPCM(L, R); } catch (e) {}
    const b = await encoda(L, R, primeiro); primeiro = false; vivo();
    // o Safari só aceita quadros MP3 inteiros em cada envio: manda até o último quadro completo e guarda o resto
    const u = new Uint8Array(resto.length + b.length); u.set(resto); u.set(b, resto.length);
    const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
    let i = 0, nq = 0;
    while (i + 4 <= u.length && u[i] === 255 && (u[i + 1] & 0xFE) === 0xFA) {
      const br = BR[u[i + 2] >> 4], len = Math.floor(144000 * br / 44100) + ((u[i + 2] >> 1) & 1);
      if (!br || i + len > u.length) break; i += len; nq++;
    }
    resto = u.slice(i);
    // posição explícita de cada envio no fluxo (o Safari não avança sozinho no modo "sequence" com MP3)
    if (i) {
      const pos = quadros * 1152 / RATE, pedaco = u.subarray(0, i);
      for (let tent = 0; ; tent++) {
        try { await sbFaz(sb, () => { sb.timestampOffset = pos; sb.appendBuffer(pedaco); }); break; }
        catch (e) {   // memória do iPhone cheia: libera o que já tocou, produz menos à frente e tenta de novo
          if (!(e && e.name === 'QuotaExceededError') || tent > 30) throw e;
          ADIANTE = Math.max(25, ADIANTE - 15); vivo();
          if (au.currentTime > 8 && !sb.updating) { try { await sbFaz(sb, () => sb.remove(0, au.currentTime - 5)); } catch (e2) {} }
          await new Promise(r => setTimeout(r, 2000)); vivo();
        }
      }
      quadros += nq;
    }
    amostras += n;
  };
  const espera = async () => {   // produz no máximo ~7 min à frente e libera o que já passou
    for (;;) {
      vivo(); const bf = sb.buffered, fim = bf.length ? bf.end(bf.length - 1) : 0, ini = bf.length ? bf.start(0) : 0;
      if (au.currentTime - ini > 40 && !sb.updating) { try { await sbFaz(sb, () => sb.remove(0, au.currentTime - 20)); } catch (e) {} }
      if (fim - au.currentTime < ADIANTE || CONT.forca) return;
      await new Promise(r => setTimeout(r, 1500));
    }
  };
  const prep = async t => { const u = await contBytes(t); vivo(); CONT.bytes.delete(t.id); const Q = mp3Quadros(u); return { t, u, Q }; };
  const marca = (t, seg) => {
    CONT.segs.set(t.id, seg);
    if (au.dataset.id === t.id && (au.currentTime < seg.ini - 0.3 || au.currentTime > seg.fim)) { try { au.currentTime = seg.ent; } catch (e) {} }
  };
  const bloco = async (X, k0, k1) => {   // toca a faixa X do quadro k0 ao k1, em blocos de ~10 s
    const P10 = Math.round(10 * X.Q.sr / 1152);
    for (let k = k0; k < k1; k += P10) {
      await espera(); if (CONT.forca) return k;
      const [L, R] = await pcmQuadros(X, k, Math.min(k1, k + P10)); vivo(); await poe(L, R);
      if (k === k0 && au.dataset.id === X.t.id) { const g = CONT.segs.get(X.t.id); if (g && (au.currentTime < g.ini - 0.3 || au.currentTime > g.fim)) { try { au.currentTime = g.ent; } catch (e) {} } }
    }
    return k1;
  };
  try {
    let X = await prep(t0), k = Math.max(0, Math.min(X.Q.offs.length - 10, Math.round(desde * X.Q.sr / 1152)));
    const d0 = k * 1152 / X.Q.sr;   // começa no meio da faixa quando o ouvinte pulou para um ponto ainda não preparado
    marca(t0, { ini: T(0) - d0, ent: T(0), fim: T(0) - d0 + X.Q.dur });
    for (;;) {
      vivo();
      if (CONT.forca) {   // o ouvinte (ou a fila) pediu outra faixa: começa ela logo depois do que já foi gerado
        const ft = tid(CONT.forca); CONT.forca = null;
        if (ft && contPode(ft)) { X = await prep(ft); k = 0; marca(ft, { ini: T(amostras), ent: T(amostras), fim: T(amostras) + X.Q.dur }); continue; }
      }
      const nt = tid(P.fila[P.fila.indexOf(X.t.id) + 1]);
      // (os arquivos podem ser 44,1 ou 48 kHz: o PCM sai sempre em RATE, e os quadros contam na taxa de cada arquivo)
      const mixar = MIXON && nt && contPode(nt) && P.rep !== 'um' && X.Q.dur > 30;
      if (mixar) {
        const Y = await prep(nt);
        if (Y.Q.dur > 30) {
          // final de X sobre o começo de Y; a primeira batida de Y cai sobre a batida medida de X
          const pl = mixPlano(X.t.mb && X.t.mb < X.Q.dur - 2 && X.t.mb > 20 ? X.t : Object.assign({}, X.t, { mb: 0 }), nt, X.Q.dur), mA = pl.ponto;
          const D = Math.min(pl.D, X.Q.dur - mA - 0.1, Y.Q.dur - 5);
          const qx = 1152 / X.Q.sr, qy = 1152 / Y.Q.sr;
          const kA = Math.round(mA / qx), kD = Math.round(D / qx), kDy = Math.round(D / qy), kB = 0;
          k = await bloco(X, k, kA); if (CONT.forca) continue;
          await espera(); vivo();
          const [LA, RA] = await pcmQuadros(X, kA, kA + kD), [LB, RB] = await pcmQuadros(Y, kB, kB + kDy); vivo();
          const fy = RATE * qy, kE = Math.floor(Math.min(LA.length, LB.length) / fy);   // termina num quadro inteiro de Y
          const [MA, MB] = mixaPCM(LA, RA, LB, RB, Math.round(kE * fy)), nm = MA.length;
          const ent = T(amostras), aB = kB * qy;
          const sx = CONT.segs.get(X.t.id); if (sx) sx.fim = ent;
          marca(nt, { ini: ent - aB, ent, fim: ent - aB + Y.Q.dur });
          await poe(MA, MB);
          X = Y; k = kB + Math.round(nm / fy); continue;
        }
      }
      k = await bloco(X, k, X.Q.offs.length); if (CONT.forca) continue;
      const sx = CONT.segs.get(X.t.id); if (sx) sx.fim = T(amostras);
      if (nt && contPode(nt)) { X = await prep(nt); k = 0; marca(nt, { ini: T(amostras), ent: T(amostras), fim: T(amostras) + X.Q.dur }); continue; }
      // fim da fila: espera a fila crescer (continuação aleatória) ou outra faixa ser pedida
      for (;;) { vivo(); await new Promise(r => setTimeout(r, 1000)); const n2 = tid(P.fila[P.fila.indexOf(X.t.id) + 1]); if (CONT.forca || (n2 && contPode(n2))) break; }
    }
  } catch (e) { if (ger === CONT.ger && !(e && e.message === 'fim')) contDesiste(tid(atual()), e); }
}
function contAnexa(t) { if (CONT.on && contPode(t) && !CONT.segs.has(t.id)) CONT.forca = t.id; }
function contAdianta() {}
function tocaAlbum(slug, id, shuf = false) {
  const base = faixasDe(BY[slug]); if (!base.length) return;
  montaFila(base, id || (shuf ? base[Math.floor(Math.random() * base.length)] : base[0]), shuf);
  P.origem = 'a:' + slug; carrega(atual());
}
function tocaLista(ids, id, origem) { montaFila(ids, id, false); P.origem = origem; carrega(atual()); }
function tocaDia() {
  const d = faixaDoDia(), shuf = P.shuffleManual == null ? true : P.shuffleManual;
  montaFila(PLAY, d, shuf); P.origem = 'dia'; carrega(atual());
}
function alterna() {
  if (!P.iniciou) return tocaDia();
  if (au.paused) { if (reanima('play')) return; const p = au.play(); if (p) p.catch(() => {}); } else pausa();
}
/* Áudio "morto": com o app parado muito tempo (ou sem internet), o iPhone fecha o fluxo e o player fica sem fonte
   (networkState 3). Dar play nele não faz nada. Refaz a fonte da faixa atual no ponto onde parou. */
const POSV = { id: null, x: 0 };
au.addEventListener('timeupdate', () => { const id = atual(), t = tid(id); if (!t || au.paused) return; const x = au.currentTime - OF(t); if (x >= 0 && x < (t.seg || 1e5)) { POSV.id = id; POSV.x = x; } });
function audioMorto() { return au.networkState === 3 || au.networkState === 0 || !!au.error || (CONT.on && CONT.ms && CONT.ms.readyState === 'closed') || (au.readyState === 0 && !!au.getAttribute('src')); }
function reanima(motivo) {
  const id = atual(), t = tid(id); if (!t || !tocavel(t) || !audioMorto()) return false;
  const x = POSV.id === id ? POSV.x : 0;
  diag('reanima', motivo + ' id=' + id + ' x=' + x.toFixed(1) + ' rs' + au.readyState + ' ns' + au.networkState + (au.error ? ' err' + au.error.code : '') + (CONT.on ? ' cont ms=' + (CONT.ms && CONT.ms.readyState) : '') + (navigator.onLine === false ? ' sem-rede' : ''));
  userPause = false; fimGuard = false;
  if (CONT.on || contPode(t)) { EQJ.reset(); contInicia(t, x); }
  else { au.src = AUD(t); au.addEventListener('loadedmetadata', () => { try { au.currentTime = OF(t) + x; } catch (e) {} }, { once: true }); }
  const p = au.play(); if (p) p.catch(() => { pendPlay = true; ui(); });
  return true;
}
function tocaOuAlterna(id) {
  const t = tid(id); if (!tocavel(t)) return;
  if (atual() === id && P.iniciou) return alterna();
  if (P.iniciou && P.origem === 'a:' + t.a.slug && P.fila.includes(id)) { P.i = P.fila.indexOf(id); return carrega(id); }
  tocaAlbum(t.a.slug, id, false);
}
function proxima(auto = false) {
  if (!P.iniciou) return tocaDia();
  if (auto && P.rep === 'um') { fimGuard = false; au.currentTime = OF(tid(atual())); au.play(); return; }
  if (P.i < P.fila.length - 1) P.i++;
  else if (P.rep === 'album' || !auto) { if (P.shuffle) P.fila = embaralha(P.fila); P.i = 0; }
  else {
    // fim do álbum ou da playlist: continua com músicas aleatórias (de preferência faixas completas ainda não tocadas)
    const ja = new Set(P.fila), todas = PLAY.filter(id => { const t = tid(id); return t && tocavel(t); });
    const comp = todas.filter(id => tid(id).completa);
    let pool = comp.filter(id => !ja.has(id)); if (!pool.length) pool = (comp.length ? comp : todas).filter(id => id !== atual());
    if (!pool.length) { pausa(); au.currentTime = OF(tid(atual())); fimGuard = false; ui(); return; }
    const novas = embaralha(pool).slice(0, 20);
    if (P.origem !== 'aleatorio') toast('Continuando com músicas aleatórias');
    P.fila = P.fila.concat(novas); P.base = P.fila.slice(); P.origem = 'aleatorio'; P.i++;
    filaRender(); janRender();
  }
  carrega(atual());
}
function anterior() {
  if (!P.iniciou) return tocaDia();
  if (au.currentTime - OF(tid(atual())) > 3 || P.i === 0) { saltaPara(tid(atual()), 0); return; }
  P.i--; carrega(atual());
}
function setShuffle(on) {
  P.shuffleManual = on; store.set('shuf', on);
  const id = atual(), base = P.base || PLAY;
  if (id == null) { P.shuffle = on; ui(); return; }
  if (on) { P.fila = [id, ...embaralha(base.filter(x => x !== id))]; P.i = 0; }
  else { P.fila = base.slice(); P.i = Math.max(0, P.fila.indexOf(id)); }
  P.shuffle = on; ui(); filaRender(); janRender();
}
function cicloRep() { P.rep = { off: 'album', album: 'um', um: 'off' }[P.rep]; ui(); toast({ off: 'Repetir desligado', album: 'Repetir a lista', um: 'Repetir esta faixa' }[P.rep]); }
au.addEventListener('ended', () => { if (au.getAttribute('src') === SILENCIO) return; if (!fimGuard) { fimGuard = true; proxima(true); } });
['play', 'pause', 'loadedmetadata'].forEach(e => au.addEventListener(e, ui));
/* Mixagem nas playlists: a faixa que termina sai em fade enquanto a próxima entra (6 s).
   Um segundo player toca só a "cauda" da faixa que sai. No iPhone (volume fixo / fluxo contínuo) fica desligada. */
const au2 = new Audio(); au2.preload = 'auto';
const MIX = 6;
const volOk = (() => { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } })();
let mixT = null, mixPrep = '', mixIni = 0;
const mixPode = t => MIXON && volOk && !CONT.on && P.rep !== 'um' && t && PV(t) > 25 && P.i < P.fila.length - 1 && tocavel(tid(P.fila[P.i + 1]));
// ponto de entrada da mixagem: a batida da saída medida na análise, ou 6 s antes do fim
// 6 s finais da que sai sobre os 6 s iniciais da que entra; a primeira batida da que entra cai numa batida da que sai
const mixProx = () => tid(P.fila[P.i + 1]);
// Transição dinâmica de 3 a 15 s, em compassos: andamentos que casam ganham 8 compassos, próximos 4, distantes 2.
// O fim da transição cai no último som da faixa que sai (fs), para não deixar vazio entre as músicas.
function mixPlano(t, n, dur) {
  const o = t.bpf || t.bpm, i = n && (n.bpi || n.bpm), cheia = t.completa && !t.of && t.mb;
  const fimSom = cheia ? Math.min(dur - 0.1, t.fs && t.fs > t.mb ? t.fs : t.mb + MIX) : dur - 0.3;
  let D = MIX;
  if (o && i) {
    const r = [o / i, 2 * o / i, o / (2 * i)].reduce((a, b) => Math.abs(Math.log(b)) < Math.abs(Math.log(a)) ? b : a), d = Math.abs(Math.log(r));
    const bar = 240 / o; let c = d < 0.02 ? 8 : d <= 0.06 ? 4 : 2; D = c * bar;
    while (D > 15 && c > 1) { c /= 2; D = c * bar; }
  }
  D = Math.max(8, Math.min(15, D));   // no mínimo 8 s: a sobreposição precisa ser ouvida
  let ponto = fimSom - D;
  if (cheia && o) { const bp = 60 / o; ponto = t.mb + Math.ceil((ponto - t.mb) / bp - 0.01) * bp; }   // fica na grade de batidas
  const bi = n && n.completa && !n.of ? Math.min(3, n.bi || 0) : 0;
  ponto = Math.max(20, ponto - bi);
  D = Math.max(Math.min(8, dur - ponto - 0.1), Math.min(15, fimSom - ponto, dur - ponto - 0.1));
  return { ponto, D };
}
/* Curvas da transição (no estilo das mixagens automáticas):
   volume em S (a que sai começa a cair devagar, a que entra sobe devagar, as duas se cruzam no meio)
   e troca de graves no meio: até a metade o grave é da que sai; depois, da que entra (evita embolar o baixo). */
const mixS = x => x * x * (3 - 2 * x);
const mixGr = x => mixS(Math.min(1, Math.max(0, (x - 0.42) / 0.16)));   // 0 → 1 entre 42% e 58% da transição
function mixaPCM(LA, RA, LB, RB, nn) {   // mistura B sobre A (no lugar de A)
  const n = Math.min(LA.length, LB.length, nn || 1e12), al = 1 - Math.exp(-2 * Math.PI * 180 / RATE);
  let la = 0, ra = 0, lb = 0, rb = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n, s = mixS(x), ga = Math.cos(s * Math.PI / 2), gb = Math.sin(s * Math.PI / 2), w = mixGr(x);
    la += al * (LA[i] - la); ra += al * (RA[i] - ra); lb += al * (LB[i] - lb); rb += al * (RB[i] - rb);
    // A: agudos com ga, graves com ga até a troca; B: agudos com gb, graves só depois da troca
    LA[i] = (LA[i] - la) * ga + la * ga * (1 - w) + (LB[i] - lb) * gb + lb * Math.max(gb, 0.7) * w;
    RA[i] = (RA[i] - ra) * ga + ra * ga * (1 - w) + (RB[i] - rb) * gb + rb * Math.max(gb, 0.7) * w;
  }
  return [LA.subarray(0, n), RA.subarray(0, n)];
}
const mixPonto = t => mixPlano(t, mixProx(), OF(t) + PV(t)).ponto;
const mixDur = t => mixPlano(t, mixProx(), OF(t) + PV(t)).D;
// casamento de BPM: a próxima entra no andamento da que sai (sem mudar o tom) e volta ao natural depois
function mixTaxa(t, n) {
  const o = t.bpf || t.bpm, i = n.bpi || n.bpm; if (!o || !i) return 1;
  const r = [o / i, 2 * o / i, o / (2 * i)].reduce((a, b) => Math.abs(Math.log(b)) < Math.abs(Math.log(a)) ? b : a);
  return r >= 0.94 && r <= 1.06 ? r : 1;
}
function mixPara() { clearInterval(mixT); mixT = null; try { au2.pause(); } catch (e) {} au.volume = 1; au.playbackRate = 1; }
function mixPrepara(t) {   // deixa a cauda da faixa atual pronta no segundo player
  const k = t.id + '@' + OF(t);
  if (mixPrep === k) return; mixPrep = k;
  if (au2.getAttribute('src') !== au.getAttribute('src')) au2.src = au.getAttribute('src');
  const vai = () => { try { au2.currentTime = mixPonto(t) - 0.2; } catch (e) {} };
  if (au2.readyState >= 1) vai(); else au2.addEventListener('loadedmetadata', vai, { once: true });
}
function mixInicia(t) {
  const n = tid(P.fila[P.i + 1]), D = mixDur(t), taxa = mixTaxa(t, n);
  try { au2.currentTime = au.currentTime; } catch (e) {}
  au2.volume = 1; au2.playbackRate = 1; const pr = au2.play(); if (pr) pr.catch(() => {});
  mixIni = 0;     // a próxima entra desde o começo, em fade in
  fimGuard = true; mixando = true; proxima(true); mixando = false;
  au.volume = 0; try { au.preservesPitch = true; au.webkitPreservesPitch = true; } catch (e) {}
  au.playbackRate = taxa;
  const t0 = Date.now(), fim2 = (t.fs && !t.of ? t.fs : OF(t) + PV(t)) + 0.3;
  clearInterval(mixT);
  mixT = setInterval(() => {
    const s = (Date.now() - t0) / 1000, k = Math.min(1, s / D);
    const sk = mixS(k); au.volume = Math.sin(sk * Math.PI / 2); au2.volume = Math.cos(sk * Math.PI / 2);
    if (k >= 1 || au2.currentTime >= fim2) { try { au2.pause(); } catch (e) {} au2.volume = 0; }
    // depois da mixagem, o andamento volta ao natural em 8 s
    const kr = Math.min(1, Math.max(0, (s - D) / 8)); au.playbackRate = taxa + (1 - taxa) * kr;
    if (k >= 1 && kr >= 1) { clearInterval(mixT); mixT = null; au.volume = 1; au.playbackRate = 1; }
  }, 80);
}
au.addEventListener('timeupdate', () => {
  lyrTempo(); const t = tid(atual());
  if (t && !fimGuard && au.getAttribute('src') !== SILENCIO) {
    if (mixPode(t) && !au.paused) {
      const ponto = mixPonto(t);
      if (au.currentTime >= ponto - 15) mixPrepara(t);
      if (au.currentTime >= ponto && au.currentTime < ponto + 3) return mixInicia(t);
    }
    if (OF(t) + PV(t) - au.currentTime <= 0.12) { fimGuard = true; proxima(true); }
  }
  tempo();
});
au.addEventListener('pause', () => { if (userPause && mixT) mixPara(); });
au.addEventListener('seeking', () => { if (mixT && !mixando && au.currentTime - OF(tid(atual())) > 6) mixPara(); });
// Recuperação de falha de carregamento. Com o app em segundo plano (iPhone e Android) não recarrega nada:
// recarregar o áudio ali faz o sistema bloquear a volta do som. Espera o usuário voltar ao app.
let falhas = 0, ultRec = 0, pendRec = false, pendPlay = false;
const OFFB = { tentou: new Set(), url: null };
async function offBlob(t) {
  try { const u = new URL(t.audio, location.href), r = await caches.match(u.origin + u.pathname, { cacheName: 'lido-off' }); if (!r) return null;
    if (OFFB.url) URL.revokeObjectURL(OFFB.url); OFFB.url = URL.createObjectURL(await r.blob()); return OFFB.url; } catch (e) { return null; }
}
au.addEventListener('playing', () => { OFFB.tentou.clear(); });
function recupera(motivo) {
  const id = atual(), t = tid(id); if (!t || !au.src) return;
  if (document.hidden) { pendRec = true; return; }
  if (CONT.on) { contDesiste(t, 'media error ' + (au.error ? au.error.code + ' ' + (au.error.message || '') : '')); return; }
  if (navigator.onLine === false) diagOff('off-falha', t);
  // sem internet, faixa baixada: o player do iPhone pode não pedir o arquivo ao sw.js; entrega o arquivo guardado direto
  if (OFFS.has(id) && !String(au.src).startsWith('blob:') && !OFFB.tentou.has(id)) { OFFB.tentou.add(id); offBlob(t).then(u => { if (!u || atual() !== id) return; const pos = au.currentTime; au.src = u; au.addEventListener('loadedmetadata', () => { try { au.currentTime = pos; } catch (e) {} }, { once: true }); const pr = au.play(); if (pr) pr.catch(() => {}); }); return; }
  if (Date.now() - ultRec < 4000 || falhas >= 3) { if (motivo === 'error') toast(navigator.onLine === false && !OFFS.has(atual()) ? 'Sem internet: esta faixa não está baixada.' : 'Não foi possível carregar esta faixa.'); return; }
  falhas++; ultRec = Date.now();
  const pos = au.currentTime, src = au.getAttribute('src');
  au.src = src; au.addEventListener('loadedmetadata', () => { try { au.currentTime = pos; } catch (e) {} }, { once: true });
  const pr = au.play(); if (pr) pr.catch(() => {});
}
au.addEventListener('error', () => recupera('error'));
au.addEventListener('playing', () => { falhas = 0; pendPlay = false; });
au.addEventListener('play', () => { userPause = false; });
// Pausa que não veio do ouvinte (ditado por voz, ligação, outro app tocando): retoma quando ele voltar ao app
au.addEventListener('pause', () => { if (!userPause && !au.ended && P.iniciou) { pendPlay = true; intIni('pausa-sistema'); } });
// Trilha de interrupção: do momento em que o sistema pausa/interrompe até a música voltar (ou 3 min), sem dados pessoais
const INT = { on: false, t0: 0, log: [], T: null };
function intReg(ev) { if (!INT.on) return; let s = ''; try { s = ' vis=' + (document.hidden ? 0 : 1) + ' pausado=' + (au.paused ? 1 : 0) + ' t=' + au.currentTime.toFixed(1) + ' rs' + au.readyState + (CONT.on ? ' cont' : '') + (navigator.audioSession ? ' sess=' + navigator.audioSession.state : ''); } catch (e) {} INT.log.push(((Date.now() - INT.t0) / 1000).toFixed(1) + 's ' + ev + s); }
function intIni(ev) { if (INT.on) { intReg(ev); return; } INT.on = true; INT.t0 = Date.now(); INT.log = []; intReg(ev); INT.T = setTimeout(() => intFim('sem-volta-3min'), 180000); }
function intFim(ev) { if (!INT.on) return; intReg(ev); INT.on = false; clearTimeout(INT.T); diag('interrupcao', INT.log.join('\n')); }
['play', 'playing', 'waiting', 'stalled', 'emptied', 'seeking', 'ended', 'error'].forEach(e => au.addEventListener(e, () => { intReg(e); if (e === 'playing' && INT.on) setTimeout(() => { if (!au.paused) intFim('voltou'); }, 1500); }));
['focus', 'blur', 'pageshow', 'pagehide'].forEach(e => window.addEventListener(e, () => intReg(e)));
document.addEventListener('visibilitychange', () => intReg(document.hidden ? 'oculto' : 'visivel'));
const retoma = () => { if (pendPlay && au.paused && !document.hidden) { pendPlay = false; intReg('retoma-tenta'); const pr = au.play(); if (pr) pr.then(() => intReg('retoma-ok')).catch(e => { intReg('retoma-recusada ' + ((e && e.name) || '')); ui(); }); } };
// Ligação pelo app Telefone (iPhone): o sistema interrompe o áudio sem avisar a pausa, e o player fica "tocando" parado.
// 1) a API de sessão de áudio do Safari avisa quando a interrupção começa e termina; 2) ao voltar ao app, confere se o tempo anda.
let interrompido = false, destravaT = null, vigiaT0 = -1, vigiaDesde = 0, vigiaUlt = 0;
function relanca(motivo) {   // o mesmo que o ouvinte apertar pausa e play — só com o app aberto na tela
  if (userPause || !P.iniciou || document.hidden) return;
  vigiaUlt = Date.now();
  let info = motivo;
  try { info += ' rs' + au.readyState + ' ns' + au.networkState + (CONT.on ? ' cont' : '') + (document.hidden ? ' oculto' : '') + (navigator.audioSession ? ' sess-' + navigator.audioSession.state : ''); } catch (e) {}
  diag('volta-travada', info); intReg('vigia-relanca ' + motivo);
  try { au.pause(); } catch (e) {} userPause = false; pendPlay = true;
  const recusou = err => {   // o iPhone só deixa voltar com um toque do ouvinte: o player fica em pausa de verdade, pronto para um toque
    diag('volta-recusada', motivo + ' ' + ((err && err.name) || ''));
    ui(); try { navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
    if (!document.hidden) avisaVolta(); else avisoPend = true;
  };
  const pr = au.play(); if (pr) pr.then(() => { pendPlay = false; diag('volta-ok', motivo); }).catch(recusou);
}
let avisoPend = false;
function avisaVolta() { avisoPend = false; if (au.readyState === 0 || au.error || navigator.onLine === false) return; if (au.paused && !userPause) toast('A música parou com a ligação.', { rot: 'Continuar', fn: alterna }); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && avisoPend) setTimeout(avisaVolta, 600); });
function destrava(motivo) {
  if (userPause || !P.iniciou) return;
  if (au.paused) { if (pendPlay || interrompido) { pendPlay = false; const pr = au.play(); if (pr) pr.catch(() => { pendPlay = true; ui(); }); } return; }
  const t0 = au.currentTime; clearTimeout(destravaT);
  destravaT = setTimeout(() => { if (!userPause && !au.paused && Math.abs(au.currentTime - t0) < 0.05) relanca(motivo); }, 2000);
}
// vigia: tocando para o player, mas o tempo parado há 4 s (ex.: depois de uma ligação pelo app Telefone) -> relança
setInterval(() => {
  // em segundo plano não mexe: numa ligação do WhatsApp o próprio iPhone retoma a música ao desligar
  if (document.hidden || userPause || au.paused || !P.iniciou || au.ended || au.seeking || interrompido) { vigiaT0 = -1; return; }
  const t = au.currentTime;
  if (Math.abs(t - vigiaT0) > 0.05) { vigiaT0 = t; vigiaDesde = Date.now(); return; }
  if (Date.now() - vigiaDesde > 4000 && Date.now() - vigiaUlt > 10000) { if (!contBuraco('vigia', true)) relanca('vigia'); }
}, 1000);
/* Buracos no fluxo contínuo (iPhone): com pouca memória (ex.: ditado ou outro app pesado) o sistema pode apagar
   trechos já preparados à frente; a música para e volta a cada buraco. Ao notar o vão (ou o fluxo seco),
   refaz o fluxo a partir do ponto atual — só com o app na tela, para não cortar o som em segundo plano. */
let buracoUlt = 0;
function contBuraco(ev, parado) {
  if (!CONT.on || au.paused || userPause || document.hidden || au.seeking || Date.now() - buracoUlt < 15000) return false;
  const t = tid(atual()), g = contSeg(t); if (!t || !g) return false;
  const bf = au.buffered, c = au.currentTime; let fimR = c, depois = false, rs = '';
  // (emendas minúsculas entre envios contam como contínuas; só vão de mais de 0,3 s é buraco)
  for (let k = 0; k < bf.length; k++) {
    const a = bf.start(k), b = bf.end(k); rs += a.toFixed(1) + '-' + b.toFixed(1) + ' ';
    if (b < c) continue;
    if (a <= fimR + 0.3) fimR = Math.max(fimR, b); else depois = true;
  }
  const falta = fimR - c;
  // vão à frente com dados depois dele, ou o trecho acabou e o tempo não anda
  if (!((depois && falta < 4) || (parado && falta < 1))) return false;
  if (c - g.ini > PV(t) - 1.5) return false;   // fim da faixa: a troca normal resolve
  buracoUlt = Date.now();
  diag('cont-buraco', ev + ' id=' + t.id + ' t=' + c.toFixed(1) + ' falta=' + falta.toFixed(1) + ' buf=' + rs + ' rs' + au.readyState);
  EQJ.reset(); contInicia(t, Math.max(0, c - g.ini - 0.3));
  const p = au.play(); if (p) p.catch(() => { pendPlay = true; ui(); });
  return true;
}
setInterval(() => contBuraco('intervalo'), 1000);
au.addEventListener('waiting', () => { if (CONT.on) setTimeout(() => { if (au.readyState < 3) contBuraco('waiting', true); }, 2500); });
try {
  const sess = navigator.audioSession;
  if (sess && sess.addEventListener) sess.addEventListener('statechange', () => {
    if (sess.state === 'interrupted') { if (!userPause && P.iniciou) { interrompido = true; pendPlay = true; intIni('sessao-interrompida'); } }
    else { intReg('sessao-' + sess.state); if (interrompido) { interrompido = false; destrava('sessao-' + sess.state); } }
  });
} catch (e) {}
/* Fechar o app com música tocando: o sistema pausa o áudio ao fechar, e a retomada automática (abaixo) não pode
   religar a música num app que já foi fechado — antes, ela voltava a tocar e só parava pelo bloqueio de tela. */
let FECHADO = false;
function fechaTudo(motivo) {
  if (FECHADO) return; FECHADO = true; userPause = true; pendPlay = false;
  try { diag('fechou', motivo + (au.paused ? ' pausado' : ' tocando') + ' t=' + au.currentTime.toFixed(0)); } catch (e) {}
  try { au.pause(); } catch (e) {}
  try { if ('mediaSession' in navigator) { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.metadata = null; } } catch (e) {}
}
addEventListener('pagehide', e => { if (!e.persisted) fechaTudo('pagehide'); });
document.addEventListener('freeze', () => fechaTudo('freeze'));
addEventListener('pageshow', e => { if (e.persisted) FECHADO = false; });
/* Retomada automática fora do app: Bluetooth (carro ligando ou desligando), fim de ligação, fim do ditado.
   Depois de uma pausa que não veio do ouvinte, tenta voltar algumas vezes nos minutos seguintes, mas nunca
   enquanto o sistema ainda segura o áudio (ligação ou ditado em andamento), para não cortar o ditado. */
{
  const sess = navigator.audioSession;
  try { if (sess && sess.type !== 'playback') sess.type = 'playback'; } catch (e) {}
  let ext0 = 0, extTs = [];
  const segura = () => { try { return !!(sess && sess.state === 'interrupted'); } catch (e) { return false; } };
  const tenta = motivo => {
    if (!ext0 || FECHADO || userPause || !au.paused || au.ended || !P.iniciou) return;
    if (Date.now() - ext0 > 20 * 60e3) { ext0 = 0; return; }
    if (segura()) return;
    intReg('auto-tenta ' + motivo);
    const pr = au.play(); if (pr) pr.then(() => { diag('auto-volta-ok', motivo); ext0 = 0; extTs.forEach(clearTimeout); }).catch(e => intReg('auto-recusada ' + ((e && e.name) || '')));
  };
  const agenda = motivo => { ext0 = Date.now(); extTs.forEach(clearTimeout); extTs = [1500, 4000, 8000, 15000, 30000, 60000, 120000, 300000].map(ms => setTimeout(() => tenta(motivo + '+' + ms / 1000 + 's'), ms)); };
  au.addEventListener('pause', () => { if (!userPause && !au.ended && P.iniciou) agenda('pausa-sistema'); });
  au.addEventListener('playing', () => { ext0 = 0; extTs.forEach(clearTimeout); });
  try { if (sess && sess.addEventListener) sess.addEventListener('statechange', () => { if (sess.state !== 'interrupted' && ext0) { setTimeout(() => tenta('sessao-' + sess.state), 700); setTimeout(() => tenta('sessao-' + sess.state + '+3s'), 3000); } }); } catch (e) {}
  // Bluetooth ligou ou desligou (o carro, um fone): com o app aberto, a música começa ou continua
  let devT = null;
  const mudouSaida = () => {
    clearTimeout(devT);
    devT = setTimeout(() => {
      diag('saida-de-audio', 'tocando=' + (au.paused ? 0 : 1) + (document.hidden ? ' oculto' : ''));
      if (!au.paused || au.ended) return;
      const manual = userPause && Date.now() - msPausaEm > 8000 && Date.now() - pausaEm < 60e3;   // pausou com a mão há pouco: respeita
      if (manual || segura()) return;
      userPause = false;
      const recusou = () => { if (!document.hidden) toast('Áudio conectado.', { rot: 'Tocar', fn: alterna }); };
      if (!P.iniciou) { if (!document.hidden) recusou(); return; }
      const pr = au.play(); if (pr) pr.then(() => diag('auto-volta-ok', 'saida-de-audio')).catch(recusou);
    }, 1200);
  };
  try { if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', mudouSaida); } catch (e) {}
}
window.addEventListener('focus', () => { retoma(); destrava('foco'); }); window.addEventListener('pageshow', () => { retoma(); destrava('pageshow'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (pendRec) { pendRec = false; recupera('error'); }
  else { retoma(); destrava('visivel'); setTimeout(() => contBuraco('visivel'), 1500); }
});
// Mantém o controle de mídia do celular (tela bloqueada e notificação) em dia
['play', 'playing', 'pause', 'ended'].forEach(ev => au.addEventListener(ev, () => { try { navigator.mediaSession.playbackState = au.paused ? 'paused' : 'playing'; } catch (e) {} }));
let posT = 0;
au.addEventListener('timeupdate', () => {
  if (Date.now() - posT < 1000 || !('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return; posT = Date.now();
  const t = tid(atual()); if (!t) return;
  const ini = OF(t), dur = CONT.on ? PV(t) : t.completa ? (isFinite(au.duration) ? au.duration - ini : 0) : PV(t), pos = au.currentTime - ini;
  if (dur > 0 && pos >= 0 && pos <= dur) { try { navigator.mediaSession.setPositionState({ duration: dur, position: pos, playbackRate: au.playbackRate || 1 }); } catch (e) {} }
});

/* Arte da tela bloqueada (23/12/2026): o iPhone só mostra a capa grande, com o fundo tingido pela cor da capa,
   quando a arte é JPG — vai primeiro o JPG (1024 px quando há capa em alta), depois o WEBP de reserva. */
function artBloqueio(t) {
  const w = art(t, 540), L = [];
  if (t.imgBase) L.push(t.imgSz ? [`${t.imgBase}-720.jpg`, '720x720'] : [`${t.imgBase}-540.jpg`, '540x540']);
  else { const m = /^(img\/capas\/[\w-]+)-720\.webp$/.exec(w || ''); if (m) { const b = m[1].split('/').pop(); if ((D.galeria.hd || []).includes(b)) L.push([`${m[1]}-1024.jpg`, '1024x1024']); L.push([`${m[1]}-720.jpg`, '720x720']); } }
  if (w) L.push([w, /-720\.webp$/.test(w) ? '720x720' : '540x540']);
  return L;
}
function sessao(t) {
  if (!('mediaSession' in navigator)) return;
  try {
    const abs = u => new URL(u, location.href).href;
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: 'Lidomar', album: nomeA(t.a),
      artwork: artBloqueio(t).map(([src, sz]) => ({ src: abs(src), sizes: sz, type: /\.jpe?g$/.test(src) ? 'image/jpeg' : /^data:image\/svg/.test(src) ? 'image/svg+xml' : 'image/webp' })) });
    const h = { play: () => { intReg('ms-play'); if (reanima('ms-play')) return; const pr = au.play(); if (pr) pr.catch(e => intReg('ms-play-recusado ' + ((e && e.name) || ''))); }, pause: () => { intIni('ms-pause'); pausa(); msPausaEm = Date.now(); }, stop: () => { intIni('ms-stop'); pausa(); }, previoustrack: anterior, nexttrack: () => proxima(), seekto: e => { au.currentTime = OF(t) + e.seekTime; } };
    for (const k in h) { try { navigator.mediaSession.setActionHandler(k, h[k]); } catch (e) {} }
  } catch (e) {}
}

function marcaLike(b, id) { const c = curtidas.has(id); b.setAttribute('aria-pressed', c); b.querySelector('use').setAttribute('href', c ? '#i-heart-on' : '#i-heart'); b.setAttribute('aria-label', c ? 'Descurtir' : 'Curtir'); }
function ui() {
  const id = atual(), t = tid(id || faixaDoDia()), on = tocando();
  document.body.classList.toggle('pausado', !on);
  $$('#musHead,#musBar,#janPP,#plPP,#miniPP').forEach(b => { b.classList.toggle('tocando', on); b.setAttribute('aria-label', on ? 'Pausar' : 'Tocar'); });
  $$('[data-play-id]').forEach(b => { const ok = on && b.dataset.playId === id; b.classList.toggle('tocando', ok); });
  $$('[data-play-album]').forEach(b => b.classList.toggle('tocando', on && P.origem === 'a:' + b.dataset.playAlbum));
  $$('[data-play-col]').forEach(b => b.classList.toggle('tocando', on && P.origem === 'c:' + b.dataset.playCol));
  $$('[data-play-pl]').forEach(b => b.classList.toggle('tocando', on && P.origem === 'p:' + b.dataset.playPl));
  $$('[data-play-off]').forEach(b => b.classList.toggle('tocando', on && P.origem === 'off'));
  $$('[data-play=dia]').forEach(b => b.classList.toggle('tocando', on && id === faixaDoDia()));
  $$('.linha[data-id]').forEach(l => l.classList.toggle('atual', l.dataset.id === id && P.iniciou));
  $$('.aba[data-id]').forEach(l => l.classList.toggle('toca', l.dataset.id === id && P.iniciou));
  $$('[data-like]').forEach(b => marcaLike(b, b.dataset.like));
  $$('[data-cur-pl]').forEach(b => { const pl = plBy(b.dataset.curPl), ids = pl ? plIds(pl) : [], c = ids.length && ids.every(id => curtidas.has(id)); b.setAttribute('aria-pressed', !!c); b.querySelector('use').setAttribute('href', c ? '#i-heart-on' : '#i-heart'); b.setAttribute('aria-label', c ? 'Tirar todas das curtidas' : 'Curtir todas as faixas'); });
  $('#janArt').src = art(t, 540); $('#janNome').textContent = t.title; $('#janAlb').textContent = nomeA(t.a);
  $('#janRot').textContent = !P.iniciou ? 'FAIXA DO DIA' : on ? ('TOCANDO AGORA' + (id === faixaDoDia() ? ' · FAIXA DO DIA' : '')) : 'EM PAUSA';
  $('#plArt').src = art(t, 540); $('#plArt').alt = 'Arte de ' + t.title;
  $('#plTit').textContent = t.title; $('#plAlbum').textContent = nomeA(t.a);
  const lk = $('#plLike'), ml = $('#miniLike'); lk.dataset.like = t.id; ml.dataset.like = t.id; $('#plInfo').dataset.infoT = t.id; $('#miniInfo').dataset.infoT = t.id; marcaLike(lk, t.id); marcaLike(ml, t.id);
  $('#plShuf').setAttribute('aria-pressed', P.shuffle);
  $$('[data-alb-shuf]').forEach(x => x.setAttribute('aria-pressed', !!P.shuffle));
  $$('[data-alb-rep]').forEach(x => { x.dataset.mode = P.rep; x.setAttribute('aria-pressed', P.rep !== 'off'); });
  const r = $('#plRep'); r.dataset.mode = P.rep; r.setAttribute('aria-pressed', P.rep !== 'off'); r.setAttribute('aria-label', 'Repetir: ' + { off: 'desligado', album: 'lista', um: 'esta faixa' }[P.rep]);
  offPl(t);
  $('#plOuvir').href = ouvirEm(t.a);
  $('#plLetra').hidden = true; $('#plPrevia').hidden = !!t.completa; lyrRender(t);
  $('#mini').hidden = !P.iniciou || P.miniOff;
  $('#miniArt').src = art(t, 160); $('#miniTit').textContent = t.title;
  if (id) document.title = (on ? '▶ ' : '') + t.title + ' · Lidomar';
  tempo();
}
function tempo() {
  const t = tid(atual()) || {}, d = PV(t), c = Math.min(d, Math.max(0, (au.currentTime || 0) - OF(t))), p = d ? c / d : 0;
  if (!seeking) { const s = $('#plSeek'); s.value = Math.round(p * 1000); s.style.setProperty('--p', (p * 100) + '%'); }
  $('#plCur').textContent = fmt(c); $('#plDur').textContent = fmt(d);
  $('#miniBar').style.width = (p * 100) + '%';
}
/* Salto no tempo (barra, letra): vai para a fonte que está tocando de fato.
   No iPhone (fluxo contínuo), o trecho pedido pode já ter sido descartado (para trás) ou ainda não
   ter sido gerado (para frente): aí o fluxo é refeito a partir do ponto escolhido. */
function saltaPara(t, x) {
  if (!t) return;
  x = Math.max(0, Math.min(PV(t) - 0.3, x));
  if (mixT) mixPara();
  fimGuard = false;
  const alvo = OF(t) + x;
  if (CONT.on && contSeg(t)) {
    const bf = au.buffered; let tem = false;
    for (let i = 0; i < bf.length; i++) if (alvo >= bf.start(i) + 0.05 && alvo <= bf.end(i) - 1.5) tem = true;
    if (tem) { try { au.currentTime = alvo; } catch (e) {} }
    else {
      const toc = !au.paused; EQJ.reset(); contInicia(t, x);
      if (toc) { const p = au.play(); if (p) p.catch(() => {}); }
    }
  } else { try { au.currentTime = alvo; } catch (e) {} }
  lyrUser = 0; lyrI = -2; try { lyrTempo(); } catch (e) {} tempo();
}
let seeking = false, seekFeito = false;
const seek = $('#plSeek');
const seekAplica = () => {   // aplica uma vez por gesto (change, pointerup e touchend podem chegar juntos)
  if (!seeking || seekFeito) { seeking = false; return; }
  seekFeito = true; const t = tid(atual());
  seeking = false;
  if (!t) return;
  const x = PV(t) * seek.value / 1000, agora = (au.currentTime || 0) - OF(t);
  if (Math.abs(x - agora) < 1.5) return tempo();   // toque sem mudar de lugar: não refaz nada
  saltaPara(t, x);
};
seek.addEventListener('input', () => { seeking = true; seekFeito = false; seek.style.setProperty('--p', seek.value / 10 + '%'); $('#plCur').textContent = fmt(PV(tid(atual())) * seek.value / 1000); });
seek.addEventListener('change', seekAplica);
['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'mouseup', 'blur'].forEach(ev => seek.addEventListener(ev, () => setTimeout(seekAplica, 0), { passive: true }));
['pointerdown', 'touchstart'].forEach(ev => seek.addEventListener(ev, () => { seekFeito = false; }, { passive: true }));
// rolar a tela começando o dedo na barra não é um salto: gesto vertical cancela, e a barra volta ao tempo atual
{
  let sx = 0, sy = 0;
  seek.addEventListener('touchstart', e => { const p = e.touches[0]; sx = p.clientX; sy = p.clientY; }, { passive: true });
  seek.addEventListener('touchmove', e => {
    const p = e.touches[0], dx = Math.abs(p.clientX - sx), dy = Math.abs(p.clientY - sy);
    if (dy > 12 && dy > dx * 1.2) { seekFeito = true; seeking = false; tempo(); }
  }, { passive: true });
}

/* O caderno acompanha a música */
let seguindo = false;
function segueCaderno(antes, id) {
  if (!antes || antes === id) return;
  const a = tid(antes), b = tid(id);
  const ba = a && cadBase(a.a); if (ba && b && a.a === b.a && location.hash === '#' + ba + '-' + nn(a.n)) { seguindo = true; location.hash = ba + '-' + nn(b.n); }
}

/* ---------------- Janela, player, fila ---------------- */
let ultimoFoco = null;
function abre(el, veu) { ultimoFoco = document.activeElement; el.hidden = false; if (veu) veu.hidden = false; const f = el.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
function fecha(el, veu) { el.hidden = true; if (veu) veu.hidden = true; if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true }); }
const jan = $('#janela'), janVeu = $('#janVeu'), pl = $('#player'), folha = $('#folha'), shVeu = $('#shVeu');
const abreJanela = () => { ui(); janRender(); lyrRender(tid(atual() || faixaDoDia())); abre(jan, janVeu); lyrI = -2; lyrTempo(); };
const fechaJanela = () => fecha(jan, janVeu);
const abrePlayer = () => { fechaJanela(); ui(); lyrRender(tid(atual())); abre(pl); lyrI = -2; lyrTempo(); document.documentElement.style.overflow = 'hidden'; filaRender(); };
const fechaPlayer = () => { pl.classList.remove('fila-on'); fecha(pl); document.documentElement.style.overflow = ''; };
const itemFila = (id, i, ativo) => { const t = tid(id); return `<li class="${ativo ? 'atual' : ''}"><button data-fid="${esc(id)}" ${i != null ? `data-fi="${i}"` : ''}><img src="${art(t, 160)}" alt="" loading="lazy"><span><b>${esc(t.title)}</b><small>${esc(nomeA(t.a))}</small></span><small>${t.dur || ''}</small></button></li>`; };
function janRender() {
  const box = $('#janLista'); if (!box) return;
  const t = tid(atual() || faixaDoDia()), ids = faixasDe(t.a);
  $('#janListaTit').textContent = 'Faixas de ' + nomeA(t.a);
  box.innerHTML = ids.map(id => itemFila(id, null, id === atual())).join('');
  const at = box.querySelector('.atual'); if (at) at.scrollIntoView({ block: 'nearest' });
}
function filaRender() {
  const ol = $('#filaLista'); if (pl.hidden || !(mqWide.matches || pl.classList.contains('fila-on'))) return;
  if (!P.fila.length) { const t = tid(faixaDoDia()); ol.innerHTML = faixasDe(t.a).map(id => itemFila(id, null, false)).join(''); return; }
  const ini = Math.max(0, P.i - 2), fim = Math.min(P.fila.length, P.i + 60);
  ol.innerHTML = P.fila.slice(ini, fim).map((id, k) => itemFila(id, ini + k, ini + k === P.i)).join('');
  const at = ol.querySelector('.atual'); if (at) at.scrollIntoView({ block: 'nearest' });
}
mqWide.addEventListener('change', filaRender);
// no álbum, o Ouvir toca o álbum da tela (se ele ainda não é o que está tocando)
const albumDaTela = () => { const b = main.querySelector('.alb-acoes [data-play-album]'); return b && P.origem !== 'a:' + b.dataset.playAlbum ? b.dataset.playAlbum : null; };
$('#musBar').onclick = () => { const s = albumDaTela(); if (s) { tocaAlbum(s); return abrePlayer(); } if (!P.iniciou) tocaDia(); abrePlayer(); };
$('#musHead').onclick = () => { const s = albumDaTela(); if (s) { tocaAlbum(s); if (!mqWide.matches) abrePlayer(); return; } if (!mqWide.matches) { if (!P.iniciou) tocaDia(); return abrePlayer(); } if (P.iniciou) alterna(); else abreJanela(); };
$('#janPP').onclick = alterna;
$('#janPrev').onclick = anterior; $('#janNext').onclick = () => proxima();
$('#janMin').onclick = fechaJanela; $('#janVoltar').onclick = fechaJanela; janVeu.onclick = fechaJanela;
$('#janAbrir').onclick = () => { fechaJanela(); abrePlayer(); };
$('#janFaixa').onclick = abrePlayer;
$('#janLista').addEventListener('click', e => { const b = e.target.closest('[data-fid]'); if (b) tocaOuAlterna(b.dataset.fid); });
$('#plMin').onclick = fechaPlayer;
{ let y0 = null, dy = 0, ok = false;
  pl.addEventListener('touchstart', e => { if (e.touches.length !== 1 || e.target.closest('input,.pl-lyr,.pl-fila,.fila')) { y0 = null; return; } const sc = e.target.closest('.pl-in');   // só fecha arrastando se o player estiver no topo (quem rola é o próprio .player)
    ok = pl.scrollTop <= 0 && (!sc || sc.scrollTop <= 0); y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  pl.addEventListener('touchmove', e => { if (y0 == null || !ok) return; if (pl.scrollTop > 0) { ok = false; dy = 0; pl.style.transform = ''; pl.style.opacity = ''; return; } dy = e.touches[0].clientY - y0; if (dy > 0) { pl.style.transition = 'none'; pl.style.transform = `translateY(${dy}px)`; pl.style.opacity = String(Math.max(.4, 1 - dy / 600)); } }, { passive: true });
  pl.addEventListener('touchend', () => { if (y0 == null) return; pl.style.transition = ''; if (dy > 110) { pl.style.transform = 'translateY(100%)'; setTimeout(() => { fechaPlayer(); pl.style.transform = ''; pl.style.opacity = ''; }, 180); } else { pl.style.transform = ''; pl.style.opacity = ''; } y0 = null; dy = 0; });
}
$('#plPP').onclick = alterna; $('#plPrev').onclick = anterior; $('#plNext').onclick = () => proxima();
$('#plShuf').onclick = () => setShuffle(!P.shuffle);
$('#plRep').onclick = cicloRep;
$('#plLike').onclick = e => curtir(e.currentTarget.dataset.like);
$('#miniLike').onclick = e => curtir(e.currentTarget.dataset.like);
$('#miniPP').onclick = alterna;
$('#plShare').onclick = () => abreShare(atual() || faixaDoDia());
$('#plAlbumBtn').onclick = () => { const t = tid(atual() || faixaDoDia()); fechaPlayer(); location.hash = linkA(t.a).slice(1); };
$('#plLetra').onclick = () => { const t = tid(atual() || faixaDoDia()); if (t.sync) { pl.classList.toggle('lyr-on'); pl.classList.remove('fila-on'); lyrI = -2; lyrTempo(); return; } aba = 'letra'; fechaPlayer(); const cb = cadBase(t.a); const h = cb ? cb + '-' + nn(t.n) : 'a-' + t.a.slug; if (location.hash.slice(1) === h) rota(); else location.hash = h; };
$('#plDl').onclick = () => { const t = tid(atual()); if (t) offAlterna('t:' + t.id); };
$('#plLista').onclick = () => { pl.classList.toggle('fila-on'); filaRender(); };
$('#filaX').onclick = () => pl.classList.remove('fila-on');
$('#filaLista').addEventListener('click', e => {
  const b = e.target.closest('[data-fid]'); if (!b) return;
  if (b.dataset.fi != null && P.fila.length) { P.i = +b.dataset.fi; carrega(atual()); } else tocaOuAlterna(b.dataset.fid);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!folha.hidden) fechaShare(); else if (pl.classList.contains('fila-on') && !mqWide.matches) pl.classList.remove('fila-on'); else if (!pl.hidden) fechaPlayer(); else if (!jan.hidden) fechaJanela();
  else { const c = $('.cad.menu-on'); if (c) c.classList.remove('menu-on'); fechaMenu(); }
});

/* Mini player arrastável (computador) */
{
  const m = $('#mini'); let ini = null, moveu = false;
  const aplica = p => { if (!p) { m.style.left = ''; m.style.top = ''; m.style.bottom = ''; return; } const x = Math.min(Math.max(8, p.x), innerWidth - m.offsetWidth - 8), y = Math.min(Math.max(72, p.y), innerHeight - m.offsetHeight - 8); m.style.left = x + 'px'; m.style.top = y + 'px'; m.style.bottom = 'auto'; };
  requestAnimationFrame(() => aplica(store.get('mini', null)));
  addEventListener('resize', () => aplica(store.get('mini', null)));
  m.addEventListener('pointerdown', e => { if (e.target.closest('.ic-btn')) return; const r = m.getBoundingClientRect(); ini = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY }; moveu = false; });
  addEventListener('pointermove', e => { if (!ini) return; if (!moveu && Math.hypot(e.clientX - ini.x, e.clientY - ini.y) < 5) return; moveu = true; m.classList.add('arrastando'); aplica({ x: e.clientX - ini.dx, y: e.clientY - ini.dy }); });
  addEventListener('pointerup', () => { if (!ini) return; if (moveu) { const r = m.getBoundingClientRect(); store.set('mini', { x: r.left, y: r.top }); } m.classList.remove('arrastando'); ini = null; });
  $('#miniOpen').addEventListener('click', e => { if (moveu) { moveu = false; e.preventDefault(); return; } abreJanela(); });
  m.addEventListener('dblclick', e => { if (e.target !== m) return; store.set('mini', null); aplica(null); });
}

/* ---------------- Informações (meta tag da faixa, descritivo do álbum e da coletânea) ---------------- */
function mostraInfo(tit, sub, txt, link, link2, img, dest) {
  let d = $('#infoDlg');
  if (!d) { d = document.createElement('div'); d.id = 'infoDlg'; d.className = 'info-dlg'; d.innerHTML = '<div class="info-card" role="dialog" aria-modal="true" aria-labelledby="infoTit"><button class="ic-btn info-x" aria-label="Fechar">' + icon('x') + '</button><span class="rot" id="infoSub"></span><h3 id="infoTit"></h3><p id="infoTxt"></p><a class="btn contorno" id="infoLink" hidden></a><a class="info-gemeo" id="infoLink2" hidden><span></span>: <b translate="no"></b></a></div>'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.info-x')) d.hidden = true; }); addEventListener('keydown', e => { if (e.key === 'Escape') d.hidden = true; }); }
  $('#infoTit').textContent = tit; $('#infoSub').textContent = sub; $('#infoTxt').textContent = txt;
  // imagem da faixa acima do descritivo (Eras): img = [base, texto alternativo]
  let im = $('#infoImg');
  if (img) { if (!im) { im = document.createElement('img'); im.id = 'infoImg'; im.className = 'info-img'; im.width = 720; im.height = 720; $('#infoTxt').before(im); }
    im.src = img[0] + '-720.webp'; im.srcset = `${img[0]}-320.webp 320w, ${img[0]}-720.webp 720w`; im.sizes = '(max-width:600px) 86vw, 440px'; im.alt = img[1]; im.hidden = false; }
  else if (im) { im.hidden = true; im.removeAttribute('src'); im.removeAttribute('srcset'); im.alt = ''; }
  if (im) im.style.display = img ? '' : 'none';   // o display:block da .info-img vencia o [hidden] (imagem quebrada de outra faixa)
  // descritivo em destaque abaixo da imagem (Leaving Behind): só quando vem; a ficha segue em #infoTxt
  let ds = $('#infoDest');
  if (dest) { if (!ds) { ds = document.createElement('p'); ds.id = 'infoDest'; ds.className = 'info-dest'; $('#infoTxt').before(ds); } ds.textContent = dest; ds.hidden = false; d.dataset.so = '1'; }
  else { if (ds) ds.hidden = true; delete d.dataset.so; }
  const l = $('#infoLink'); if (link) { l.href = link[0]; l.textContent = link[1]; l.hidden = false; l.onclick = () => { d.hidden = true; try { fechaJanela(); } catch (e) {} }; } else l.hidden = true;
  const l2 = $('#infoLink2'); if (link2) { l2.href = link2[0]; l2.querySelector('span').textContent = link2[1]; l2.querySelector('b').textContent = link2[2]; l2.hidden = false; l2.onclick = () => { d.hidden = true; try { fechaJanela(); } catch (e) {} }; } else l2.hidden = true;
  d.hidden = false; if (dest) d.querySelector('.info-card').scrollTop = 0; d.querySelector('.info-x').focus();
}
// Baixar o Caderno da Obra (PDF), com confirmação
function confirmaCaderno(slug) {
  const a = BY[slug]; if (!a || !a.cadPdf) return;
  let d = $('#cadDlg');
  if (!d) {
    d = document.createElement('div'); d.id = 'cadDlg'; d.className = 'info-dlg';
    d.innerHTML = '<div class="info-card" role="dialog" aria-modal="true" aria-labelledby="cadDlgTit"><button class="ic-btn info-x" aria-label="Fechar">' + icon('x') + '</button><span class="rot">Caderno da Obra</span><h3 id="cadDlgTit">Baixar o Caderno da Obra?</h3><p id="cadDlgTxt"></p><div class="cad-dlg-bts"><button class="btn" id="cadDlgOk">' + icon('doc-dl') + '<span>Baixar</span></button><button class="btn contorno" id="cadDlgVolta">Voltar</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('.info-x') || e.target.closest('#cadDlgVolta')) d.hidden = true; });
    addEventListener('keydown', e => { if (e.key === 'Escape' && d && !d.hidden) d.hidden = true; });
  }
  $('#cadDlgTxt').textContent = 'O PDF do Caderno da Obra de ' + nomeA(a) + ' será salvo no seu aparelho.';
  $('#cadDlgOk').onclick = () => {
    d.hidden = true;
    const l = document.createElement('a'); l.href = a.cadPdf; l.download = a.titulo.replace(/[?\\/:*"<>|]/g, '').replace(/\s+/g, ' ').trim() + ' - Caderno da Obra.pdf';
    document.body.appendChild(l); l.click(); l.remove();
  };
  d.hidden = false; $('#cadDlgOk').focus();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cad-dl]'); if (!b) return; e.preventDefault(); e.stopPropagation(); confirmaCaderno(b.dataset.cadDl); }, true);
// Informação de uma faixa: a ficha do Caderno da Obra, quando existe; senão a meta tag da faixa e o descritivo do álbum
function infoFaixa(t) {
  const a = t.a, b = cadBase(a), C = b && b !== 'parabolas' ? CADS[b] : null;
  // álbuns gêmeos (mesmas faixas em duas línguas): a ficha vem do gêmeo cuja língua é a do site; se nenhum for, do original em português
  const lg = (window.I18N && I18N.lang) || 'pt', gm = a.gemeo && BY[a.gemeo], CG = gm && cadBase(gm) && CADS[cadBase(gm)];
  const usaG = CG && (a.lingua || 'pt') !== lg && ((gm.lingua || 'pt') === lg || (gm.lingua || 'pt') === 'pt');
  const f = usaG ? CG.faixas && CG.faixas[t.n] : C && C.faixas && C.faixas[t.n];
  const partes = [];
  // páginas só das faixas (Leaving Behind): o descritivo vai em destaque logo abaixo da imagem, e a ficha em linhas curtas
  if (f && C && C.soFaixas) {
    const b2 = b + '-' + String(t.n).padStart(2, '0');
    mostraInfo(t.title, nomeA(a) + ' · faixa ' + t.n, trF(f.direcao || ''), ['#' + b2, 'Abrir a página da faixa'], null, f.img ? [f.img, imgAlt(t, t.n, f)] : null, trF(f.info || ''));
    return;
  }
  if (f) {
    if (f.genero) partes.push(trF(f.genero) + (f.ato && f.ato !== f.titulo ? ' · ' + trF(f.ato) : ''));
    if (f.info || f.tema) partes.push(trF(f.info || f.tema));
    if (f.direcao) partes.push(trF(f.direcao));
    if (f.funcao) partes.push(trF(f.funcao));
  }
  if (!partes.length && t.desc) partes.push(trF(trC(t.desc)));
  if (!partes.length) partes.push([a.sub, a.desc].filter(Boolean).map(trC).join('\n\n') || 'Faixa de ' + nomeA(a) + '.');
  const link = b ? ['#' + b + (b === 'parabolas' ? '' : '-' + String(t.n).padStart(2, '0')), C && C.soFaixas ? 'Abrir a página da faixa' : 'Ver no Caderno da Obra'] : [linkA(a), 'Ir para o ' + (a.single != null ? 'single' : 'álbum')];
  const tg = gm && gm.faixas && gm.faixas[t.n - 1];
  const link2 = tg ? [linkT(Object.assign({ a: gm }, tg)), (gm.lingua || 'pt') === 'en' ? 'Faixa gêmea em inglês' : 'Faixa gêmea em português', tg.title] : null;
  mostraInfo(t.title, nomeA(a) + (a.single == null ? ' · faixa ' + t.n : ''), partes.join('\n\n'), link, link2, f && f.img ? [f.img, imgAlt(t, t.n, f)] : null);
}
const infoBtn = id => `<span class="info-btn" role="button" tabindex="0" data-info-t="${esc(id)}" aria-label="Sobre esta faixa">i</span>`;
function abreInfo(el) {
  if (el.dataset.infoT) { const t = tid(el.dataset.infoT); if (t) infoFaixa(t); }
  else if (el.dataset.infoA) { const a = BY[el.dataset.infoA]; if (a) mostraInfo(a.titulo, a.coletanea ? 'Álbum · ' + COL[a.coletanea].titulo : (a.single != null ? 'Single' : 'Álbum'), [a.sub, a.desc].filter(Boolean).map(trC).join('\n\n')); }
  else if (el.dataset.infoC) { const c = COL[el.dataset.infoC]; if (c) mostraInfo(c.titulo, 'Coletânea', [c.sub, c.desc].filter(Boolean).map(trC).join('\n\n')); }
}
document.addEventListener('click', e => { const el = e.target.closest('[data-info-t],[data-info-a],[data-info-c]'); if (!el) return; e.preventDefault(); e.stopPropagation(); abreInfo(el); }, true);
document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = e.target.closest && e.target.closest('[data-info-t],[data-info-a],[data-info-c]'); if (!el) return; e.preventDefault(); e.stopPropagation(); abreInfo(el); }, true);

/* ---------------- Compartilhar ---------------- */
const FUNDOS = [['#E6C089', '#FBF8F2', 0, 'Âmbar'], ['#3A342C', '#6B4A2A', 1, 'Noite'], ['#94561A', '#E2A243', 1, 'Bronze'], ['#E8D5B5', '#F1EBE1', 0, 'Areia']];
let shObj = null, shF = 0;
const baseURL = () => (SITE_URL || location.href.split('#')[0]);
function abreShare(x) {
  if (x === 'site') {
    const dd = DEST();
    shObj = { titulo: trS('Lidomar · Música, arte e livros'), img: dd ? capaX(dd, 720) : D.artista.foto + '-600.webp', link: baseURL(), faixa: null, desc: '', site: true };
  }
  if (x === 'site') { $('#shTxtOp').hidden = true; $('#shArt').src = shObj.img; $('#shNome').textContent = shObj.titulo; $('#shEnd').textContent = baseURL().replace(/^https?:\/\//, '').replace(/\/$/, '').slice(0, 40); atualizaWa(); $('#shPng').hidden = true; $('#shAviso').textContent = ''; limpaMidia(); $('#shVid').hidden = true; pintaFundos(); pintaFmt(); abre(folha, shVeu); return; }
  const pl = x && x.pl ? plBy(x.pl) : null;
  const t = pl ? null : tid(x), a = pl ? null : t ? t.a : BY[x];
  const tt = pl ? (tid(plIds(pl)[0]) || null) : t && tocavel(t) ? t : (a && a.faixas.find(tocavel)) || null;
  if (pl) shObj = { titulo: pl.titulo, img: pl.img || (tt ? art(tt, 540) : ''), link: baseURL() + '?p=' + encodeURIComponent(pl.slug) + '#p-' + encodeURIComponent(pl.slug), faixa: tt, desc: pl.desc || '', pl: true };
  else shObj = { msg: !t && a && a.compartilhar ? trC(a.compartilhar) : '', breve: !t && a && a.status !== 'publicado', titulo: t ? t.title : nomeA(a), img: t ? art(t, 540) : capaX(a, 720), link: baseURL() + '?a=' + (t ? t.a : a).slug + (t ? linkT(t) : linkA(a)), faixa: tt, desc: (t ? t.desc : '') || (t ? (t.a.desc || '') : (a.desc || '')) };
  $('#shTxtOp').hidden = !shObj.desc; $('#shTxtRot').textContent = `Usar a descrição ${shObj.pl ? 'da playlist' : 'da faixa'} como texto do post`; $('#shTxtDesc').checked = !!store.get('shDesc', false);
  $('#shArt').src = shObj.img || ''; $('#shNome').textContent = shObj.titulo;
  $('#shEnd').textContent = baseURL().replace(/^https?:\/\//, '').replace(/\/$/, '').slice(0, 40);
  atualizaWa();
  $('#shPng').hidden = true; $('#shAviso').textContent = ''; limpaMidia();
  pintaFundos(); pintaFmt(); abre(folha, shVeu);
}
const trS = x => (window.I18N && I18N.t) ? I18N.t(x) : x;
const I18N_LOC = () => ({ en: 'en-US', es: 'es-ES', de: 'de-DE' })[window.I18N && I18N.lang] || 'pt-BR';
const textoShare = () => { const base = shObj.msg ? `${shObj.msg} ${shObj.link}` : shObj.site ? `${trS('Te convido a conhecer o meu site: um espaço para ouvir música com calma, apreciar arte gráfica e ler sem pressa.')}\n\n${trS('Cada obra vem inteira: o álbum com faixas completas, as capas e a arte feitas para cada história, o Caderno da Obra, que conta o que inspirou cada canção, e um livro digital ilustrado, para leitura completa ou uma degustação de leitura.')}\n\n${trS('Escolha uma faixa, folheie um livro e fique o tempo que quiser')}: ${shObj.link}` : shObj.breve ? `${trS('Lançamento de Lidomar')}: "${shObj.titulo}". ${trS('Conheça o Caderno da Obra')}: ${shObj.link}` : shObj.pl ? `Ouça a playlist "${shObj.titulo}", com músicas de Lidomar: ${shObj.link}` : `Ouça "${shObj.titulo}", de Lidomar: ${shObj.link}`; return shObj.desc && $('#shTxtDesc').checked ? `${shObj.titulo} · Lidomar\n\n${shObj.desc}\n\n${base}` : base; };
function atualizaWa() { $('#shWa').href = 'https://wa.me/?text=' + encodeURIComponent(textoShare()); }
// WhatsApp: no celular abre o app direto (whatsapp://), sem tirar a página do lugar; o app instalado não fica travado na volta
$('#shWa').setAttribute('target', '_blank'); $('#shWa').setAttribute('rel', 'noopener');
$('#shWa').addEventListener('click', e => {
  const txt = encodeURIComponent(textoShare()), cel = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  fechaShare();
  if (!cel) return;   // computador: abre o WhatsApp Web numa aba nova
  e.preventDefault();
  let saiu = false; const viu = () => { if (document.hidden) saiu = true; };
  document.addEventListener('visibilitychange', viu);
  location.href = 'whatsapp://send?text=' + txt;
  setTimeout(() => { document.removeEventListener('visibilitychange', viu); if (!saiu && !document.hidden) window.open('https://wa.me/?text=' + txt, '_blank', 'noopener'); }, 1600);
});
$('#shTxtDesc').addEventListener('change', () => { store.set('shDesc', $('#shTxtDesc').checked); atualizaWa(); });
function pintaFundos() {
  $('#shFundos').innerHTML = FUNDOS.map((f, i) => `<button role="radio" aria-checked="${i === shF}" aria-label="Fundo ${f[3]}" data-f="${i}" style="background:linear-gradient(180deg,${f[0]},${f[1]})"></button>`).join('');
  const c = $('#shCard'), f = FUNDOS[shF]; c.style.setProperty('--f1', f[0]); c.style.setProperty('--f2', f[1]); c.classList.toggle('escuro', !!f[2]);
}
function fechaShare() { fecha(folha, shVeu); }
$('#shFundos').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; shF = +b.dataset.f; pintaFundos(); $('#shPng').hidden = true; });
$('#shX').onclick = fechaShare; shVeu.onclick = fechaShare;
$('#shCopy').onclick = async () => { try { await navigator.clipboard.writeText(shObj.desc && $('#shTxtDesc').checked ? textoShare() : shObj.link); toast(shObj.desc && $('#shTxtDesc').checked ? 'Texto e link copiados' : 'Link copiado'); } catch (e) { $('#shAviso').textContent = 'Copie o link: ' + shObj.link; } };
/* Compartilhar: o primeiro passo é o DESTINO, que já define formato e tipo de arquivo.
   Stories 1080×1920 (imagem ou vídeo) · Feed 1080×1350 4:5 (só imagem: vídeo no feed vira Reel) · Reels 1080×1920 (só vídeo,
   conteúdo entre y 285 e 1540 para o recorte 4:5 do feed e as áreas seguras).
   Áreas seguras: Stories/Reels sem nada importante nos 250 px de cima nem nos ~380 px de baixo;
   Feed com título e capa dentro do recorte central 3:4 da grade do perfil. */
const FMT = {
  story: { H: 1920, logo: 320, cs: 740, cy: 750, tf: 70, ty: 1225, ly: 1308, wy: 1400, by: 1488, uy: 1532 },
  feed: { H: 1350, logo: 110, cs: 640, cy: 520, tf: 64, ty: 950, ly: 1060, wy: 1150, by: 1225, uy: 1300 }
};
FMT.reels = FMT.story;
let shDest = store.get('shDest', 'story'); if (!FMT[shDest]) shDest = 'story';
function pintaFmt() {
  $('#shFmt').hidden = false;
  $('#shFmt').querySelectorAll('[data-fmt]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fmt === shDest));
  $('#shImg').hidden = shDest === 'reels';
  $('#shVid').hidden = !(shObj && shObj.faixa) || shDest === 'feed';
  // duração só no Reels (Stories ficam no trecho de 15 s)
  $('#shDur').hidden = shDest !== 'reels' || !(shObj && shObj.faixa);
  $('#shDur').querySelectorAll('[data-dur]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.dur === shDur));
}
let shDur = +store.get('shDur', 15); if (![15, 60, 90].includes(shDur)) shDur = 15;
$('#shDur').addEventListener('click', e => { const b = e.target.closest('[data-dur]'); if (!b) return; shDur = +b.dataset.dur; store.set('shDur', shDur); pintaFmt(); limpaMidia(); $('#shAviso').textContent = ''; });
$('#shFmt').addEventListener('click', e => { const b = e.target.closest('[data-fmt]'); if (!b) return; shDest = b.dataset.fmt; store.set('shDest', shDest); pintaFmt(); limpaMidia(); $('#shAviso').textContent = ''; });
/* Cartão em qualquer destino (coordenadas em 1080 de largura): base da imagem e do vídeo */
function carregaImg(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }
function desenhaPost(g, W, H, im, opt = {}) {
  const L = FMT[opt.fmt || shDest], f = FUNDOS[shF], k = W / 1080, tx = f[2] ? '#F5EBDD' : '#3A342C';
  g.save(); g.scale(k, k);
  const gr = g.createLinearGradient(0, 0, 0, L.H); gr.addColorStop(0, f[0]); gr.addColorStop(1, f[1]); g.fillStyle = gr; g.fillRect(0, 0, 1080, L.H);
  const s = L.cs * (opt.zoom || 1), x = 540 - s / 2, y = L.cy - s / 2;
  g.save(); g.shadowColor = 'rgba(40,20,5,.45)'; g.shadowBlur = 60; g.shadowOffsetY = 24; roundRect(g, x, y, s, s, 26); g.fillStyle = '#000'; g.fill(); g.restore();
  g.save(); roundRect(g, x, y, s, s, 26); g.clip(); if (im) g.drawImage(im, x, y, s, s); g.restore();
  g.fillStyle = tx; g.textAlign = 'center';
  g.font = `800 ${L.tf}px Inter, sans-serif`;
  const pal = String(shObj.titulo).split(' '), ls = []; let l = '';
  for (const w of pal) { const t2 = l ? l + ' ' + w : w; if (g.measureText(t2).width > 900 && l) { ls.push(l); l = w; } else l = t2; } ls.push(l);
  const lh = L.tf * 1.15, ln = ls.slice(0, 2); if (ls.length > 2) ln[1] = ln[1].replace(/\s*\S*$/, '') + '…';
  const ty0 = L.ty - (ln.length - 1) * lh / 2; ln.forEach((t2, i) => g.fillText(t2, 540, ty0 + i * lh));
  g.font = `600 ${Math.round(L.tf * .6)}px Inter, sans-serif`; g.globalAlpha = .8; g.fillText('Lidomar', 540, L.ly + (ln.length - 1) * lh / 2);
  g.font = '600 34px Inter, sans-serif'; g.globalAlpha = .7; g.fillText(baseURL().replace(/^https?:\/\//, '').replace(/\/$/, ''), 540, L.uy); g.globalAlpha = 1;
  g.font = '500 40px Cinzel, Georgia, serif'; g.fillText('L I D O M A R', 540, L.logo);
  if (opt.prog == null) {
    const cyp = (L.wy + L.by) / 2 - 10;
    g.beginPath(); g.arc(540, cyp, 46, 0, 7); g.fillStyle = tx; g.fill();
    g.fillStyle = f[2] ? '#3A342C' : '#FFFFFF'; g.beginPath(); g.moveTo(526, cyp - 25); g.lineTo(526, cyp + 25); g.lineTo(565, cyp); g.closePath(); g.fill();
  } else {
    const n = 28, bw = 14, gap = 12, x0 = 540 - (n * (bw + gap) - gap) / 2, hm = 90;
    g.fillStyle = tx;
    for (let i = 0; i < n; i++) { const v = opt.niveis ? opt.niveis[i] : .3; const h = 12 + v * hm; g.globalAlpha = .55 + v * .45; roundRect(g, x0 + i * (bw + gap), L.wy - h / 2, bw, h, 7); g.fill(); }
    g.globalAlpha = .25; roundRect(g, 140, L.by, 800, 8, 4); g.fill();
    g.globalAlpha = 1; roundRect(g, 140, L.by, Math.max(8, 800 * opt.prog), 8, 4); g.fill();
  }
  g.restore();
}
function limpaMidia() { const m = $('#shMidia'); if (m) { m.hidden = true; m.innerHTML = ''; } $('#shPng').hidden = true; }
function mostraMidia(html) { const m = $('#shMidia'); m.innerHTML = html; m.hidden = false; m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
// Só o arquivo: com title/text o Instagram trata o envio de outro jeito (legenda/link já vão copiados)
async function compartilhaArquivo(file) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') $('#shAviso').textContent = trS('Não foi possível abrir o compartilhamento. Use o botão Baixar.'); }
  } else $('#shAviso').textContent = trS('Este navegador não envia arquivos direto. Baixe e poste pelo app.');
}
let shArq = null, shArqInsta = true;
const nomeDest = () => ({ story: 'Stories', feed: 'Feed', reels: 'Reels' }[shDest]);
const blocoEnvio = (u, extra = '') => `${shDest === 'story' ? linkBox() : legendaBox()}<div class="sh-mbtn">${shArqInsta ? `<button class="btn cheio" data-sh-enviar>${icon('share')}${trS('Enviar para o Instagram')} · ${nomeDest()}</button>` : ''}<a class="btn contorno" href="${u}" download="${esc(shArq.name)}">${icon('dl')}${trS('Baixar')}</a></div>${extra}`;
/* Imagem no formato do destino (Stories ou Feed) */
$('#shImg').onclick = async () => {
  limpaMidia(); $('#shAviso').textContent = '';
  if (shDest === 'reels') return;
  const t = shObj.faixa, a = t ? t.a : null;
  let im = null; try { im = await carregaImg(a ? capaX(a, 720) : shObj.img); } catch (e) { try { im = await carregaImg(shObj.img); } catch (e2) {} }
  const H = FMT[shDest].H, cv = document.createElement('canvas'); cv.width = 1080; cv.height = H;
  desenhaPost(cv.getContext('2d'), 1080, H, im);
  const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .92));
  shArq = new File([b], `lidomar-${slugify(shObj.titulo)}-${shDest}.jpg`, { type: 'image/jpeg' }); shArqInsta = true;
  const u = URL.createObjectURL(b);
  mostraMidia(`<img class="sh-post" data-fmt="${shDest}" src="${u}" alt="Post">${blocoEnvio(u)}`);
};
const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'faixa';
function tipoVideo() {
  if (!window.MediaRecorder) return '';
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
}
/* Acha o início de um quadro MP3 válido (o Safari só decodifica a partir de um quadro inteiro) */
function inicioQuadro(u8) {
  const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], SR = [44100, 48000, 32000];
  const tam = i => { const b1 = u8[i + 1], b2 = u8[i + 2]; if (u8[i] !== 0xFF || (b1 & 0xFE) !== 0xFA) return 0; const bi = b2 >> 4, si = (b2 >> 2) & 3; if (!bi || bi > 14 || si > 2) return 0; return Math.floor(144000 * BR[bi] / SR[si]) + ((b2 >> 1) & 1); };
  for (let i = 0; i < u8.length - 4000; i++) { const n = tam(i); if (n && tam(i + n) && tam(i + n + tam(i + n))) return i; }
  return 0;
}
/* Início do Reels: alguns segundos antes do refrão, achado na letra sincronizada (o bloco de versos que se repete).
   Usa a última volta do refrão que ainda cabe na duração escolhida; se nenhuma couber, a primeira. */
const REF_ANTES = 2.5;
function refraoIni(t, dur) {
  const y = t && t.sync; if (!y || y.length < 4) return null;
  const nrm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const cnt = {}; y.forEach(l => { const k = nrm(l[2]); cnt[k] = (cnt[k] || 0) + 1; });
  const ini = {};
  y.forEach((l, i) => { const k = nrm(l[2]); if (!k || cnt[k] < 2) return; const p = y[i - 1]; if (p && cnt[nrm(p[2])] >= 2 && l[0] - p[1] < 4) return; (ini[k] = ini[k] || []).push(l[0]); });
  let best = null; for (const k in ini) { const v = ini[k]; if (v.length >= 2 && (!best || v.length > best.length || (v.length === best.length && v[0] < best[0]))) best = v; }
  if (!best) return null;
  const cabe = best.filter(x => x - REF_ANTES + dur <= (t.seg || 0) + .5);
  return Math.max(0, (cabe.length ? cabe[cabe.length - 1] : best[0]) - REF_ANTES);
}
async function trechoAudio(t, dur, reels) {
  let bps = (/\/(pv2|f64)\//.test(t.audio) ? 64 : 96) * 125;
  const rf = reels && t.completa ? refraoIni(t, dur) : null;
  const ini = rf != null ? rf : t.completa ? Math.min(Math.max(0, (t.seg || 60) * .3), Math.max(0, (t.seg || 0) - dur)) : OF(t);
  // taxa real do arquivo (os álbuns novos estão em 256 kbps): tamanho total ÷ duração
  let tag = 0;   // metatags (ID3) no começo do arquivo ficam fora da conta
  if (t.completa && t.seg) { try { const r0 = await fetch(t.audio, { headers: { Range: 'bytes=0-9' } }); const m = /\/(\d+)\s*$/.exec(r0.headers.get('Content-Range') || '');
    if (m && r0.status === 206) { const h = new Uint8Array(await r0.arrayBuffer()); if (h[0] === 73 && h[1] === 68 && h[2] === 51) tag = 10 + ((h[6] << 21) | (h[7] << 14) | (h[8] << 7) | h[9]); bps = (+m[1] - tag) / t.seg; } } catch (e) {} }
  const a = tag + Math.floor(ini * bps), b = tag + Math.floor((ini + dur + 2) * bps);
  const r = await fetch(t.audio, { headers: { Range: `bytes=${a}-${b}` } });
  let buf = await r.arrayBuffer();
  if (r.status === 200 && buf.byteLength > b) buf = buf.slice(a, b + 1);
  const u8 = new Uint8Array(buf), k = inicioQuadro(u8);
  return { buf: buf.slice(k), ini };
}
/* MP4 comum (H.264 + AAC, 30 fps constantes) com WebCodecs + mp4-muxer, renderizado quadro a quadro.
   É o formato que o Instagram aceita sem recusar; o MediaRecorder fica só como reserva. */
let muxerPronto = null;
function carregaMuxer() { return muxerPronto || (muxerPronto = new Promise((ok, no) => { if (window.Mp4Muxer) return ok(); const s = document.createElement('script'); s.src = 'vendor/mp4-muxer.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); })); }
async function suportaWebCodecs(H, sr, ch) {
  if (!window.VideoEncoder || !window.AudioEncoder || !window.VideoFrame || !window.AudioData) return null;
  let vc = null;
  for (const codec of ['avc1.640028', 'avc1.4D0028', 'avc1.42E028', 'avc1.640032']) {
    const cfg = { codec, width: 1080, height: H, bitrate: 2500000, framerate: 30, avc: { format: 'avc' } };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) { vc = cfg; break; } } catch (e) {}
  }
  if (!vc) return null;
  const ac = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, bitrate: 128000, aac: { format: 'aac' } };
  try { const r = await AudioEncoder.isConfigSupported(ac); if (!r.supported) return null; } catch (e) { return null; }
  return { vc, ac };
}
async function videoMp4(ab, im, DUR, cfg, aviso) {
  await carregaMuxer();
  const H = FMT[shDest].H, FPS = 30, N = Math.round(DUR * FPS), sr = ab.sampleRate, ch = Math.min(2, ab.numberOfChannels);
  const alvo = new Mp4Muxer.ArrayBufferTarget();
  const mux = new Mp4Muxer.Muxer({ target: alvo, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
    video: { codec: 'avc', width: 1080, height: H, frameRate: FPS }, audio: { codec: 'aac', numberOfChannels: ch, sampleRate: sr } });
  let erro = null;
  const ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { erro = e; } }); ve.configure(cfg.vc);
  // O Safari às vezes não entrega a configuração do AAC (AudioSpecificConfig): sem ela o MP4 fica sem som.
  // Garante a descrição no primeiro bloco (AAC-LC, taxa e canais).
  const SRI = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000].indexOf(sr);
  const asc = new Uint8Array([(2 << 3) | (SRI >> 1), ((SRI & 1) << 7) | (ch << 3)]);
  let prim = true;
  const ae = new AudioEncoder({ output: (c, m) => {
    // alguns encoders entregam AAC com cabeçalho ADTS: tira o cabeçalho (o MP4 guarda só o AAC puro)
    const b = new Uint8Array(c.byteLength); c.copyTo(b);
    let ascX = null;
    if (b.length > 9 && b[0] === 0xFF && (b[1] & 0xF6) === 0xF0) {
      const h = (b[1] & 1) ? 7 : 9, pr = (b[2] >> 6) + 1, sf = (b[2] >> 2) & 15, cc = ((b[2] & 1) << 2) | (b[3] >> 6);
      ascX = new Uint8Array([(pr << 3) | (sf >> 1), ((sf & 1) << 7) | (cc << 3)]);
      c = new EncodedAudioChunk({ type: 'key', timestamp: c.timestamp, duration: c.duration || undefined, data: b.subarray(h) });
    }
    if (prim) { prim = false; const d = m && m.decoderConfig && m.decoderConfig.description; const ok = d && d.byteLength >= 2 && d.byteLength <= 5; m = { decoderConfig: { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: ch, description: ascX || (ok ? d : asc) } }; }
    else m = undefined;
    mux.addAudioChunk(c, m);
  }, error: e => { erro = e; } }); ae.configure(cfg.ac);
  // áudio: trecho com fade de entrada (0,6 s) e de saída (1,2 s)
  const tot = Math.min(ab.length, Math.round(DUR * sr)), canais = [];
  for (let c = 0; c < ch; c++) { const src = ab.getChannelData(Math.min(c, ab.numberOfChannels - 1)), d = new Float32Array(tot); for (let i = 0; i < tot; i++) { const s = i / sr; const gn = Math.min(1, s / .6, Math.max(0, (DUR - s) / 1.2)); d[i] = src[i] * gn; } canais.push(d); }
  const BL = 1024;
  for (let i0 = 0; i0 < tot; i0 += BL) {
    const n = Math.min(BL, tot - i0), buf = new Float32Array(n * ch);
    for (let c = 0; c < ch; c++) buf.set(canais[c].subarray(i0, i0 + n), c * n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(i0 / sr * 1e6), data: buf });
    ae.encode(ad); ad.close();
  }
  // vídeo: barras de som a partir do próprio trecho de áudio
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = H; const g = cv.getContext('2d');
  const niv = new Array(28).fill(.2), por = Math.floor(sr / FPS), m0 = canais[0];
  for (let f = 0; f < N; f++) {
    if (erro) throw erro;
    const ini = f * por, sub = Math.max(1, Math.floor(por / 28));
    for (let b = 0; b < 28; b++) { let q = 0; const a0 = ini + b * sub; for (let i = a0; i < a0 + sub && i < tot; i++) q += m0[i] * m0[i]; const v = Math.min(1, Math.sqrt(q / sub) * 3.2); niv[b] = niv[b] * .55 + v * .45; }
    const p = f / (N - 1);
    desenhaPost(g, 1080, H, im, { prog: p, niveis: niv, zoom: 1 + .04 * p });
    const vf = new VideoFrame(cv, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    ve.encode(vf, { keyFrame: f % 60 === 0 }); vf.close();
    while (ve.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 5));
    if (f % 15 === 0) { aviso(`${trS('Preparando o vídeo…')} ${Math.round(f / N * 100)}%`); await new Promise(r => setTimeout(r, 0)); }
  }
  await ve.flush(); await ae.flush(); if (erro) throw erro;
  mux.finalize(); ve.close(); ae.close();
  return new Blob([alvo.buffer], { type: 'video/mp4' });
}
/* Vídeo no formato do destino: capa, título, barras de som e a música (15 s) */
$('#shVid').onclick = async () => {
  const t = shObj.faixa; limpaMidia();
  if (shDest === 'feed') return;
  if (!t) { $('#shAviso').textContent = trS('Escolha uma música para gerar o vídeo.'); return; }
  // o áudio precisa nascer no toque (regra do iPhone)
  const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
  try { ctx.resume(); } catch (e) {}
  const quer = shDest === 'reels' ? shDur : 15;
  let DUR = t.completa ? Math.min(quer, Math.max(5, (t.seg || quer) - .5)) : Math.min(quer, Math.max(5, (PV(t) || 15) - .5));
  const btn = $('#shVid'); btn.disabled = true; pausa();
  const aviso = s => { $('#shAviso').textContent = s; };
  aviso(trS('Preparando o vídeo…'));
  let el = null, blob = null, ext = 'mp4', via = '';
  try {
    const capa = t.a ? capaX(t.a, 720) : shObj.img;
    const im = await carregaImg(capa).catch(() => carregaImg(shObj.img));
    let ab = null;
    try { const { buf } = await trechoAudio(t, DUR, shDest === 'reels'); ab = await new Promise((ok, no) => { const p = ctx.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }); } catch (e) {}
    if (ab && ab.duration < DUR) DUR = Math.max(3, ab.duration - .1);
    const H = FMT[shDest].H;
    const cfg = ab ? await suportaWebCodecs(H, ab.sampleRate, Math.min(2, ab.numberOfChannels)) : null;
    // confere se o MP4 tem som de verdade (o iPhone às vezes grava a trilha muda); se não tiver, usa a gravação
    const temSom = async bl => { try { const a2 = await new Promise((ok, no) => { const pr = ctx.decodeAudioData(bl.slice(0), ok, no); if (pr && pr.catch) pr.catch(no); }); const d = a2.getChannelData(0); let mx = 0; for (let i = 0; i < d.length; i += 64) mx = Math.max(mx, Math.abs(d[i])); return mx > .01; } catch (e) { return false; } };
    if (cfg) {
      try { blob = await videoMp4(ab, im, DUR, cfg, aviso); via = 'MP4 · WebCodecs'; if (!(await temSom(await blob.arrayBuffer()))) { blob = null; via = ''; } } catch (e) { blob = null; }
    }
    if (!blob) {
      // reserva: MediaRecorder em tempo real
      const tipo = tipoVideo();
      if (!tipo || !HTMLCanvasElement.prototype.captureStream) throw new Error('sem gravação');
      let fonte, iniciar;
      if (ab) { const s = ctx.createBufferSource(); s.buffer = ab; fonte = s; iniciar = () => s.start(0, 0, DUR); }
      else {
        el = new Audio(); el.src = AUD(t); el.preload = 'auto'; el.playsInline = true;
        await new Promise((ok, no) => { el.onloadedmetadata = ok; el.onerror = no; });
        el.currentTime = t.completa ? Math.min((t.seg || 60) * .3, Math.max(0, (t.seg || 0) - DUR)) : OF(t); await new Promise(ok => { el.onseeked = ok; setTimeout(ok, 1500); });
        fonte = ctx.createMediaElementSource(el); iniciar = () => el.play();
      }
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = H; const g = cv.getContext('2d');
      const dest = ctx.createMediaStreamDestination(), ganho = ctx.createGain(), an = ctx.createAnalyser(); an.fftSize = 256;
      fonte.connect(ganho); ganho.connect(dest); ganho.connect(ctx.destination); ganho.connect(an);
      const fq = new Uint8Array(an.frequencyBinCount), niv = new Array(28).fill(.2);
      const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 });
      const partes = []; rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
      const fim = new Promise(ok => { rec.onstop = ok; });
      const desenha = p => { an.getByteFrequencyData(fq); for (let i = 0; i < 28; i++) { const v = fq[Math.min(fq.length - 1, 2 + Math.floor(i * 2.2))] / 255; niv[i] = niv[i] * .6 + v * .4; } desenhaPost(g, 1080, H, im, { prog: p, niveis: niv, zoom: 1 + .04 * p }); };
      desenha(0); await ctx.resume();
      const t0c = ctx.currentTime;
      ganho.gain.setValueAtTime(0, t0c); ganho.gain.linearRampToValueAtTime(1, t0c + .6); ganho.gain.setValueAtTime(1, t0c + DUR - 1.2); ganho.gain.linearRampToValueAtTime(0, t0c + DUR);
      rec.start(250); await iniciar();
      const t0 = performance.now(); let rodando = true;
      const quadro = () => { if (!rodando) return; const p = Math.min(1, (performance.now() - t0) / 1000 / DUR); desenha(p); aviso(`${trS('Gravando o vídeo…')} ${Math.ceil(DUR * (1 - p))} s`); requestAnimationFrame(quadro); };
      quadro();
      await new Promise(ok => setTimeout(ok, DUR * 1000 + 200));
      rodando = false; rec.stop(); try { fonte.stop && fonte.stop(); } catch (e) {} if (el) el.pause(); await fim;
      ext = tipo.startsWith('video/mp4') ? 'mp4' : 'webm'; via = (ext === 'mp4' ? 'MP4' : 'WebM') + ' · gravação' + (ab ? '' : ' (áudio do player)');
      blob = new Blob(partes, { type: tipo.split(';')[0] });
      if (ext === 'mp4' && blob.size && !(await temSom(await blob.arrayBuffer()))) via += ' · sem som';
    }
    if (!blob || !blob.size) throw new Error('vazio');
    shArqInsta = ext === 'mp4';
    shArq = new File([blob], `lidomar-${slugify(shObj.titulo)}-${shDest}.${ext}`, { type: blob.type });
    const u = URL.createObjectURL(blob);
    aviso(shArqInsta ? '' : trS('Este navegador não gera vídeo para o Instagram; use o Safari ou poste a imagem.'));
    mostraMidia(`<video class="sh-post" data-fmt="${shDest}" src="${u}" controls playsinline></video>${blocoEnvio(u, `<p class="sh-diag">${via}</p>`)}`);
  } catch (e) {
    aviso(trS('Não foi possível gerar o vídeo neste navegador. Tente pelo Safari ou use a imagem.') + ' (' + (e && (e.name || e.message) || 'erro') + ')');
  } finally { btn.disabled = false; setTimeout(() => { try { ctx.close(); } catch (e) {} }, 500); }
};
// Legenda pronta para o post (o Instagram ignora o texto do compartilhamento: vai copiada)
function legendaPost() {
  const t = shObj.faixa, a = t ? t.a : null;
  const desc = (shObj.desc || (a && a.desc) || '').trim();
  const ori = t && a ? `${trS('Do álbum')} ${nomeA(a)}, ${trS('de Lidomar')}.` : '';
  return [shObj.titulo + ' · Lidomar', [desc, ori].filter(Boolean).join(' '), `${trS('Ouça completo: link na bio')} · lidomar.art`, '#lidomar #musicaautoral #novamusica'].filter(Boolean).join('\n\n');
}
const legendaBox = () => `<div class="sh-legenda"><b>${trS('Legenda para o post')}</b><textarea readonly rows="6">${esc(legendaPost())}</textarea><button class="btn contorno" data-sh-legenda>${trS('Copiar legenda')}</button></div>`;
const linkBox = () => `<div class="sh-legenda"><b>${trS('Link para a figurinha Link do Stories')}</b><textarea readonly rows="2">${esc(shObj.link)}</textarea><button class="btn contorno" data-sh-link>${trS('Copiar link')}</button></div>`;
async function copiaLink(aviso) { try { await navigator.clipboard.writeText(shObj.link); if (aviso) toast(trS('Link copiado: no Instagram, toque em figurinhas → Link e cole')); return true; } catch (e) { return false; } }
async function copiaLegenda(aviso) { try { await navigator.clipboard.writeText(legendaPost()); if (aviso) toast(trS('Legenda copiada: cole no post')); return true; } catch (e) { return false; } }
$('#shMidia').addEventListener('click', async e => {
  if (e.target.closest('[data-sh-legenda]')) { copiaLegenda(true); return; }
  if (e.target.closest('[data-sh-link]')) { copiaLink(true); return; }
  if (e.target.closest('[data-sh-enviar]') && shArq) { if (shDest === 'story') await copiaLink(true); else await copiaLegenda(true); compartilhaArquivo(shArq); }
});
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function quebra(g, s, x, y, max, lh) { const w = s.split(' '); let l = ''; const ls = []; for (const p of w) { const tt = l ? l + ' ' + p : p; if (g.measureText(tt).width > max && l) { ls.push(l); l = p; } else l = tt; } ls.push(l); ls.forEach((L, i) => g.fillText(L, x, y + i * lh)); }
let toastT;
function toast(s, acao) {
  const t = $('#toast'); t.textContent = s; t.classList.toggle('acao', !!acao);
  if (acao) { const b = document.createElement('button'); b.type = 'button'; b.textContent = acao.rot; b.onclick = () => { t.classList.remove('on', 'acao'); clearTimeout(toastT); acao.fn(); }; t.append(' ', b); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on', 'acao'), acao ? 6000 : 2200);
}

/* ---------------- Peças comuns ---------------- */
const LOGO = { instagram: 'i-ig', apple: 'p-apple', spotify: 'p-spotify', youtube: 'p-youtube', amazon: 'p-amazon', deezer: 'p-deezer', suno: 'p-suno' };
const PLOGO = ['amazon', 'apple', 'deezer', 'instagram', 'spotify', 'youtube', 'suno'];
const plat = l => `<a class="rede${PLOGO.includes(l[2]) ? ' logo' : ''}" href="${esc(l[1])}" target="_blank" rel="noopener" aria-label="${esc(l[0])}" data-nome="${esc(l[0])}">${PLOGO.includes(l[2]) ? `<img src="img/plat/${l[2]}-96.webp" srcset="img/plat/${l[2]}-96.webp 1x, img/plat/${l[2]}-192.webp 2x" width="44" height="44" alt="" loading="lazy">` : `<svg><use href="#${LOGO[l[2]] || 'i-ext'}"/></svg>`}</a>`;
const ouvirEm = a => (a && a.links && a.links[0]) ? a.links[0][1] : D.artista.links.find(l => l[2] === 'apple')[1];
const likeBtn = id => `<button class="ic-btn like" data-like="${esc(id)}" aria-pressed="false" aria-label="Curtir">${icon('heart')}</button>`;
const shareBtn = x => `<button class="ic-btn" data-share="${esc(x)}" aria-label="Compartilhar">${icon('share')}</button>`;
const selo = a => a.status === 'em-breve' ? '<span class="selo">Em breve</span>' : '';
function albCard(a, w = '') {
  const meta = a.status === 'em-breve' ? `${a.faixas.length || a.qtd || ''} faixas` : `${a.ano} · ${a.faixas.length} faixas`;
  return `<a class="alb-card ${w}" href="${linkA(a)}">${a.desc || a.sub ? `<span class="info-btn sobre-capa" role="button" tabindex="0" data-info-a="${esc(a.slug)}" aria-label="Sobre ${esc(a.titulo)}">i</span>` : ''}${capaImg(a, 320)}<b>${esc(a.coletanea ? a.titulo : a.titulo)}</b><span>${esc(a.coletanea ? COL[a.coletanea].titulo + ' · ' : '')}${meta}</span>${selo(a)}</a>`;
}
function colCard(c, exp = false) {
  const as = c.albuns.map(s => BY[s]), pub = as.filter(a => a.status === 'publicado').length;
  return `<a class="col-card" href="#c-${c.slug}" style="${cores(as[0])}"${exp ? ` data-col-exp="${c.slug}" aria-expanded="false"` : ''}><span class="mosaico">${as.slice(0, 4).map(a => capaImg(a, 320, 'mos')).join('')}</span>
    <span class="col-txt"><span class="rot">Coletânea <span class="info-btn" role="button" tabindex="0" data-info-c="${esc(c.slug)}" aria-label="Sobre ${esc(c.titulo)}">i</span></span><b>${esc(c.titulo)}</b><span>${esc(c.sub)}</span><small>${as.length} álbuns · ${pub ? pub + ' no ar' : 'em breve'}</small></span></a>`;
}
const tg = (ic, rot, cls = '') => `<i class="tg${cls}" role="img" title="${rot}" aria-label="${rot}"><svg><use href="#i-${ic}"/></svg></i>`;
function linhaT(t, opts = {}) {
  const ok = tocavel(t);
  return `<li class="linha ${ok ? '' : 'off'}" data-id="${esc(t.id)}" ${ok ? `tabindex="0" role="button" aria-label="Tocar ${esc(t.title)}"` : ''}>
    ${opts.num ? `<span class="num">${t.n}</span>` : `<img src="${art(t, 160)}" alt="" loading="lazy">`}
    <span><b>${opts.prefixo && !/^\d+\.\d\d /.test(t.title) ? nn(t.n) + '-' : ''}${esc(trT(t.title))}</b><small>${esc(opts.sub || (ok ? 'Lidomar' : 'Em breve'))}${t.sync ? tg('letra', 'Letra sincronizada') : ''}${OFFS.has(t.id) ? tg('dl-ok', 'Baixada: toca off-line') : ''}${t.completa && ok ? tg('unlock', 'Música completa disponível') : tg('lock', ok ? 'Só a prévia' : 'Ainda indisponível', ' tg-fecha')}</small></span>
    <span class="dur">${ok || t.a.lanca ? (t.dur || '') : ''}</span>
    <span class="lin-acoes">${ok ? infoBtn(t.id) + likeBtn(t.id) + `<button class="ic-btn" data-mais="${esc(t.id)}" aria-label="Mais opções de ${esc(t.title)}">${icon('more')}</button>` : t.desc ? infoBtn(t.id) : ''}</span></li>`;
}

/* ---------------- Início ---------------- */
function home() {
  const pub = ALB.filter(a => a.status === 'publicado'), breve = ALB.filter(a => a.status === 'em-breve');
  // ordem da página inicial (20/12/2026): playlists (destaque e música do dia) · música · literatura · curtidas · em breve · plataformas · artistas
  return `
  <section class="home-sec home-pl"><div class="wrap secao-tit vit-tit"><h2>Playlists</h2><a href="#playlists">Ver tudo</a></div></section>
  <div id="heroBox">${vitrine()}</div>

  <section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Música</h2><a href="#discografia">Ver tudo</a></div>
   <div class="fileira">${pub.map(a => albCard(a)).join('')}</div>
  </div></section>

  <section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Literatura</h2><a href="#literatura">Ver todos</a></div>
   <div class="fileira">${LIVROS.map(livroMini).join('')}</div>
  </div></section>

  ${(() => { const L = artDigitais(); return L.length ? `<section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Artes Digitais</h2><a href="#artes">Ver tudo</a></div>
   <div class="fileira">${L.map((it, k) => artCartao(it, { id: 'digitais' }, k)).join('')}</div>
  </div></section>` : ''; })()}

  <section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Suas curtidas</h2><a href="#curtidas-faixas">Ver todas</a></div>
   <div id="curtidasBox">${curtidasHTML()}</div>
  </div></section>

  ${breve.length ? `<section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Em breve</h2></div>
   <div class="fileira">${breve.map(a => albCard(a)).join('')}</div>
  </div></section>` : ''}

  <section class="band home-sec" id="sec-ouvir"><div class="wrap">
   <div class="secao-tit"><h2>Ouça nas plataformas</h2></div>
   <div class="redes">${D.artista.links.map(plat).join('')}</div>
  </div></section>

  <section class="band home-sec"><div class="wrap">
   <div class="secao-tit"><h2>Artistas</h2></div>
   <div class="artistas"><a class="art-circ" href="#sobre"><img src="${D.artista.foto}-600.webp" alt="">Lidomar</a></div>
  </div></section>`;
}
// livro na página inicial: capa quadrada do tamanho das capas dos álbuns
function livroMini(l) {
  return `<a class="alb-card lit-mini" href="${esc(l.url)}"><img class="capa" src="${esc(l.capa)}" alt="" loading="lazy" width="320" height="320"><b>${esc(l.titulo)}</b><span>${esc(l.sub)}</span>${livroLib(l) ? '' : `<span class="selo">${esc(l.selo || 'Em breve')}</span>`}</a>`;
}
// todas as playlists numa página: o destaque, a música do dia e cada playlist, com os mesmos cartões da página inicial
function playlistsPg() {
  const v = PLS().map(vitPlaylist);
  return `<section class="band"><div class="pls-cab">${pgCab('Lidomar · Playlists', 'Playlists', 'playlists')}</div>
   <div class="vit-grade">${vitDestaque()}${vitDia()}${v.join('')}</div></section>`;
}
function singleCard(s, i) {
  const a = SG[i];
  const t = a.faixas && a.faixas[0], lk = t && tocavel(t) ? infoBtn(t.id) + `<span class="ic-btn like sg-like" role="button" tabindex="0" data-like="${esc(t.id)}" aria-pressed="false" aria-label="Curtir">${icon('heart')}</span>` : '';
  return `<a class="alb-card" href="#a-${a.slug}">${capaImg(a, 320)}${lk}<b>${esc(a.titulo)}</b><span>Single · ${a.status === 'publicado' ? a.ano : 'em breve'}</span>${selo(a)}</a>`;
}
function curN() { const n = $('#curN'); if (n) { n.textContent = curtidas.size || ''; n.hidden = !curtidas.size; } }
/* Curtidas em lista; Músicas baixadas por álbum (capa leva ao álbum), com tocar e aleatório */
const curLista = () => [...curtidas].filter(id => tocavel(tid(id)));
function baixadasHTML() {
  if (!CONTA.on) return '';
  const ids = offLista(), seg = ids.reduce((s, id) => s + (tid(id).seg || 0), 0);
  if (!ids.length) return `<div class="wrap" id="baixadas"><div class="secao-tit"><h2>Músicas baixadas</h2></div><p class="alb-desc">${trS('Toque em baixar numa faixa, álbum, playlist ou nas curtidas para ouvir sem internet. Elas aparecem aqui.')}</p></div>`;
  const por = new Map(); for (const id of ids) { const a = tid(id).a; if (!por.has(a)) por.set(a, 0); por.set(a, por.get(a) + 1); }
  const albs = [...por].map(([a, n]) => { const tot = ((a.faixas || []).filter(t => tocavel(t))).length || n, tudo = n >= tot;
    return `<a class="off-alb" href="#a-${esc(a.slug)}"><img class="capa" src="${capaX(a, 320)}" alt="" loading="lazy"><b>${esc(nomeA(a))}</b><span>${tudo ? trS('álbum completo') : `${n}/${tot} ${trS('faixas')}`}</span></a>`; }).join('');
  return `<div class="wrap" id="baixadas"><div class="secao-tit baixadas-tit"><h2>Músicas baixadas</h2></div>
    <p class="alb-linha baixadas-sub">${ids.length} faixa${ids.length === 1 ? '' : 's'} · ${min(seg)} · ${trS('tocam sem internet')}</p>
    <div class="off-tocar">${metal(56, 'data-play-off', 'Tocar as baixadas')}<button class="btn contorno off-shuf" data-shuf-off><img src="img/shuf-on.webp" alt="" width="28" height="28">${trS('Aleatório')}</button></div>
    <div class="off-albs">${albs}</div>${offBox()}<p class="teste-link"><a href="#teste-offline">Não toca sem internet? Testar este aparelho</a></p></div>`;
}
// Suas músicas: as curtidas recolhidas numa capa (um botão abre a lista) e, abaixo, as baixadas por álbum
// capa das curtidas: arte de até três faixas curtidas (capas diferentes), com o coração no canto
function curCapa() {   // até três capas quadradas (capas diferentes), no mesmo formato das músicas baixadas
  const L = []; for (const id of curLista()) { const t = tid(id), u = art(t, 540); if (u && !L.some(x => x[1] === u)) L.push([t, u]); if (L.length === 3) break; }
  if (!L.length) return `<div class="off-albs cur-albs"><span class="capa capa-tipo cur-capa" aria-hidden="true">${icon('heart-on')}</span></div>`;
  return `<div class="off-albs cur-albs">${L.map(([t, u]) => `<a class="off-alb" href="#curtidas-faixas"><img class="capa" src="${u}" alt="" loading="lazy"><b>${esc(t.title)}</b><span>${esc(nomeA(t.a))}</span></a>`).join('')}</div>`;
}
function curHub() {
  const n = curLista().length, seg = curLista().reduce((s, id) => s + (tid(id).seg || 0), 0);
  return `<div class="wrap cur-hub"><h1 id="albTit" class="sr-only">Suas músicas</h1>${contaBox()}
    <div class="cur-sec"><div class="secao-tit"><h2>Suas curtidas</h2></div><p class="alb-linha baixadas-sub">${n} faixa${n === 1 ? '' : 's'}${n ? ' · ' + min(seg) : ''}</p>
    ${curCapa()}<a class="btn cheio cur-abrir" href="#curtidas-faixas">Abrir</a></div></div>
   ${baixadasHTML()}${maisOuvidasHTML()}`;
}
function curtidasPg() {
  const ids = curLista(), seg = ids.reduce((s, id) => s + (tid(id).seg || 0), 0);
  return `<div class="alb-topo plist-topo"><div class="alb-cab">
    <span class="alb-capa capa capa-tipo cur-capa" aria-hidden="true">${icon('heart-on')}</span>
    <a class="alb-col" href="#curtidas">${CONTA.on ? 'Na sua conta Google' : 'Neste aparelho'}</a><h1 id="albTit">Suas curtidas</h1>
    <p class="alb-linha">${ids.length} faixa${ids.length === 1 ? '' : 's'}${ids.length ? ' · ' + min(seg) : ''}</p>
    ${ids.length ? ctlLinha('cur', metal(68, 'data-play-cur', 'Tocar as curtidas')) : ''}
    ${ids.length ? `<div class="alb-cad-linha dupla"><button class="ic-btn like" data-cur-tudo aria-pressed="true" aria-label="Tirar todas das curtidas">${icon('heart-on')}</button>${offBtn('cur')}</div>` : ''}
   </div></div>
   ${ids.length ? `<div class="compacto" id="compacto"><b>Suas curtidas</b>${metal(44, 'data-play-cur', 'Tocar as curtidas')}</div>` : ''}
   <div class="wrap">${contaBox()}</div>
   <ol class="lista">${ids.map(id => linhaT(tid(id), { sub: nomeA(tid(id).a) })).join('')}</ol>
   ${ids.length ? '' : '<p class="alb-desc" style="text-align:center">Toque no coração de uma faixa para guardá-la aqui.</p>'}
   `;
}
// Músicas baixadas (só com a conta Google): o que está neste aparelho para ouvir sem internet
const offLista = () => [...OFFS].filter(id => tocavel(tid(id)));
function maisOuvidasHTML() {
  if (!CONTA.on || !CONTA.ouvidas) return '';
  const ou = CONTA.ouvidas, top = Object.keys(ou).filter(id => tocavel(tid(id))).sort((a, b) => (ou[b].n - ou[a].n) || (ou[b].seg - ou[a].seg)).slice(0, 10);
  if (!top.length) return '';
  return `<div class="wrap"><div class="secao-tit"><h2>Suas mais ouvidas</h2></div></div><ol class="lista">${top.map(id => linhaT(tid(id), { sub: `${nomeA(tid(id).a)} · ${ou[id].n} ${ou[id].n === 1 ? 'vez' : 'vezes'}` })).join('')}</ol>`;
}
function curtidasHTML() {
  const l = [...curtidas].map(tid).filter(Boolean);
  if (!l.length) return `<p class="vazio">Toque no coração de uma faixa para guardá-la aqui.</p>`;
  return `<div class="fileira">${l.map(t => `<button class="trk-card" data-play-card="${esc(t.id)}"><img class="capa" src="${art(t, 540)}" alt=""><b>${esc(t.title)}</b><span>${esc(nomeA(t.a))}</span></button>`).join('')}</div>`;
}

/* ---------------- Discografia, coletânea, álbum ---------------- */
function discografia() {
  const avulsos = ALB.filter(a => !a.coletanea);
  const linha = (id, tit, itens, extra = '') => `<div class="disco-sec"><div class="secao-tit"><h2>${tit}</h2><button class="lnk-tudo" data-tudo="${id}" aria-expanded="false">Mostrar tudo</button></div><div class="fileira disco-fil" id="${id}">${itens}</div>${extra}</div>`;
  return `<section class="band"><div class="wrap">
   ${pgCab('Lidomar · Discografia', 'Música', 'musica')}
   ${VIVO.adm && CF ? `<div class="adm-barra"><span class="rot">Administração</span><button class="btn contorno" data-api-abre>${icon('link')}Chaves da API</button><button class="btn contorno" data-ord-abre>${icon('edit')}Organizar a ordem</button><a class="btn contorno" href="#novo-single" data-ns-ir>${icon('plus')}Novo single</a><button class="btn contorno" data-na-abre>${icon('plus')}Novo álbum</button>${pendGit().length ? `<button class="btn cheio" data-migra>${icon('plus')}Levar ${pendGit().length} faixas do GitHub para a Cloudflare</button>` : ''}<span class="adm-status" id="admStatus" role="status"></span></div><div id="naPainel"></div><div id="ordPainel"></div><div id="apiPainel"></div>` : ''}
   <label class="busca"><svg><use href="#i-search"/></svg><input id="busca" type="search" placeholder="Buscar faixa ou álbum" autocomplete="off" aria-label="Buscar faixa ou álbum"></label>
   <div id="buscaRes"></div>
   <div id="discoCorpo">
   ${linha('filCol', 'Coletâneas', D.coletaneas.map(c => colCard(c, true)).join(''), '<div class="col-exp" id="colExp" hidden></div>')}
   ${linha('filAlb', 'Álbuns', avulsos.map(a => albCard(a)).join(''))}
   ${linha('filSing', 'Singles', singlesHTML(), VIVO.adm && CF ? `<div class="adm-barra"><button class="btn contorno" data-ord-abre data-ord-foco="sg">${icon('edit')}Organizar os singles</button></div>` + admNovoSingle() : '')}
   </div>
  </div></section>`;
}
function colExpande(slug) {
  const box = $('#colExp'), c = COL[slug]; if (!box || !c) return;
  const aberta = box.dataset.col === slug && !box.hidden;
  $$('[data-col-exp]').forEach(x => x.setAttribute('aria-expanded', !aberta && x.dataset.colExp === slug));
  if (aberta) { box.hidden = true; box.dataset.col = ''; return; }
  box.dataset.col = slug; box.hidden = false;
  box.innerHTML = `<div class="secao-tit"><h3>${esc(c.titulo)} <small>${esc(c.sub)}</small></h3><a href="#c-${c.slug}">Abrir coletânea</a></div><div class="fileira">${c.albuns.map(s => albCard(BY[s])).join('')}</div>`;
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function buscar(q) {
  const box = $('#buscaRes'), corpo = $('#discoCorpo'); if (!box) return;
  const n = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  q = n(q.trim());
  if (q.length < 2) { box.innerHTML = ''; corpo.hidden = false; return; }
  const as = ALB.filter(a => n(nomeA(a)).includes(q)).slice(0, 12);
  const ts = Object.values(TR).filter(t => n(t.title).includes(q)).slice(0, 40);
  corpo.hidden = true;
  box.innerHTML = (as.length ? `<div class="secao-tit"><h2>Álbuns</h2></div><div class="alb-grade">${as.map(a => albCard(a)).join('')}</div>` : '') +
    (ts.length ? `<div class="secao-tit" style="margin-top:22px"><h2>Faixas</h2></div><ol class="lista solta">${ts.map(t => linhaT(t, { sub: nomeA(t.a) })).join('')}</ol>` : '') +
    (!as.length && !ts.length ? '<p class="vazio">Nada encontrado.</p>' : '');
  ui();
}
function colecao(slug) {
  const c = COL[slug]; if (!c) return home();
  const as = c.albuns.map(s => BY[s]), pub = as.filter(a => a.status === 'publicado');
  const ids = pub.flatMap(faixasDe), seg = ids.reduce((s, id) => s + (tid(id).seg || 0), 0);
  return `<section class="col-topo" style="${cores(as[0])}"><div class="col-in">
    <div class="mosaico grande">${as.slice(0, 9).map(a => `<a class="mos-a" href="${linkA(a)}" aria-label="Abrir ${esc(nomeA(a))}">${capaImg(a, 320, 'mos')}</a>`).join('')}</div>
    <div><span class="rot">Coletânea · Lidomar</span><h1>${esc(c.titulo)} <span class="info-btn" role="button" tabindex="0" data-info-c="${esc(c.slug)}" aria-label="Sobre ${esc(c.titulo)}">i</span></h1><p class="col-sub">${esc(c.sub)}</p><p class="col-desc">${esc(c.desc)}</p>
     <p class="alb-linha">${as.length} álbuns · ${pub.length ? `${pub.length} no ar · ${ids.length} faixas · ${Math.round(seg / 3600)} h` : 'em breve'}</p>
     ${ids.length ? ctlLinha('c:' + slug, metal(68, `data-play-col="${slug}"`, 'Tocar a coletânea')) : ''}
    </div></div></section>
   <section class="band"><div class="wrap"><div class="alb-grade grande">${as.map(a => albCard(a)).join('')}</div></div></section>
   ${c.sobre ? `<section class="band col-sobre"><div class="wrap"><div class="secao-tit"><h2>Sobre a coletânea</h2></div><article class="cap">${cxBlocos(c.sobre)}</article></div></section>` : ''}`;
}
/* Linha de controle (aleatório, anterior, tocar, próxima, repetir) de álbum e playlist; orig = 'a:slug' ou 'p:slug' */
const ctlLinha = (orig, play) => `<div class="alb-acoes alb-ctl"><button class="ic-btn alb-img alb-shuf" data-alb-shuf="${esc(orig)}" aria-pressed="${!!P.shuffle}" aria-label="Aleatório"><img class="i-off" src="img/shuf-off.webp" alt="" width="52" height="52"><img class="i-on" src="img/shuf-on.webp" alt="" width="52" height="52"></button><button class="ic-btn alb-pn" data-alb-prev="${esc(orig)}" aria-label="Faixa anterior">${icon('prev')}</button>${play}<button class="ic-btn alb-pn" data-alb-next="${esc(orig)}" aria-label="Próxima faixa">${icon('next')}</button><button class="ic-btn alb-img alb-rep" data-alb-rep data-mode="${P.rep}" aria-pressed="${P.rep !== 'off'}" aria-label="Repetir"><img class="i-off" src="img/rep-off.webp" alt="" width="52" height="52"><img class="i-on" src="img/rep-on.webp" alt="" width="52" height="52"><b class="rep1">1</b></button></div>`;
function iniciaOrig(orig, shuf) {
  const s = orig.slice(2);
  if (shuf) { P.shuffleManual = true; store.set('shuf', true); }
  if (orig[0] === 'a') tocaAlbum(s, null, !!shuf);
  else { let ids = []; if (orig === 'cur') ids = [...curtidas].filter(id => tocavel(tid(id))); else if (orig === 'off') ids = offLista(); else if (orig[0] === 'c') ids = (COL[s] ? COL[s].albuns : []).map(x => BY[x]).filter(a => a && a.status === 'publicado').flatMap(faixasDe); else { const pl = plBy(s); ids = pl ? plIds(pl) : []; } if (!ids.length) return; if (shuf) { montaFila(ids, ids[Math.floor(Math.random() * ids.length)], true); P.origem = orig; carrega(atual()); } else tocaLista(ids, ids[0], orig); }
  if (!mqWide.matches) abrePlayer();
}
function albumPg(slug) {
  const a = BY[slug]; if (!a) return home();
  const ok = a.status === 'publicado', ids = faixasDe(a), tem = ok || ids.length > 0, c = a.coletanea && COL[a.coletanea];
  const irmaos = c ? c.albuns.filter(s => s !== slug).map(s => BY[s]) : a.single != null ? SG.filter(x => x !== a) : ALB.filter(x => !x.coletanea && x.slug !== slug && x.status === 'publicado');
  return `<div class="alb-topo" style="${cores(a)}"><div class="alb-share-top">${shareBtn(slug)}</div><div class="alb-cab">
    ${capaImg(a, 720, 'alb-capa', 'width="236" height="236"')}
    ${c ? `<a class="alb-col" href="#c-${c.slug}">${esc(c.titulo)}${a.num ? ' · ' + esc(a.rotulo.split(' ').pop()) : ''}</a>` : ''}
    <h1 id="albTit">${esc((a.tituloTr && a.tituloTr[(window.I18N && I18N.lang) || 'pt']) || a.titulo)}${a.desc || a.sub ? ` <span class="info-btn" role="button" tabindex="0" data-info-a="${esc(a.slug)}" aria-label="Sobre ${esc(a.titulo)}">i</span>` : ''}</h1>
    ${a.sub ? `<p class="alb-sub">${esc(a.sub)}</p>` : ''}
    <a class="alb-art" href="#sobre"><img src="${D.artista.foto}-600.webp" alt="">Lidomar</a>
    <p class="alb-linha">${a.single != null ? (ok ? `Single · ${a.ano} · ${a.faixas[0].dur}` : 'Single · em breve') : ok ? (a.numObra && a.genero && /^PT(\d+H)?\d+M\d+S$/.test(a.duracao || '') ? `Álbum ${a.numObra} · ${a.ano} · ${a.faixas.length} faixas · ${a.duracao.replace(/^PT(?:(\d+)H)?(\d+)M(\d+)S$/, (x, h, m, s) => (+h ? h + ' h ' + String(m).padStart(2, '0') : m) + ' min ' + (+h ? String(s).padStart(2, '0') : s) + ' s')} · ${a.genero}` : `Álbum · ${a.ano} · ${a.faixas.length} faixas · ${min(totalSeg(a))}`) : `Em breve · ${a.faixas.length || a.qtd} faixas`}</p>

    ${seloLanc(a)}
    ${!ok && ids.length ? `<p class="alb-antes">${ids.length} faixa${ids.length === 1 ? '' : 's'} já para ouvir, antes do lançamento</p>` : ''}
    ${tem ? ctlLinha('a:' + slug, metal(68, `data-play-album="${slug}"`, 'Tocar o álbum')) : ''}
    ${ok || (a.folhear && !temLivro(slug, a)) ? `<div class="alb-cad-linha">${ok ? offBtn('a:' + slug) : ''}${temLivro(slug, a) ? '' : a.folhear ? `<button class="alb-flip" data-folhear="${slug}">${icon('book')}<span>Folhear<i class="fx"> o Caderno da Obra</i></span></button>` : cadBase(a) && !(CADS[cadBase(a)] || {}).soFaixas ? `<a class="alb-flip" href="#${cadBase(a)}">${icon('book')}<span>Caderno da Obra</span></a>` : ''}${cadPdfBtn(a)}</div>` : ''}
    ${livroDe(slug) ? `<a class="alb-livro" href="${esc(livroDe(slug).url)}">${icon('book')}<span>Ler o livro</span></a>` : a.livroDe && livroDe(a.livroDe) ? `<a class="alb-livro" href="${esc(livroDe(a.livroDe).url)}">${icon('book')}<span>Ler o livro (em português)</span></a>` : ''}
   </div></div>
   ${a.single != null && VIVO.adm ? `<div class="wrap adm-zona">${admSingle(a)}</div>` : ''}
   ${a.single == null && VIVO.adm && CF ? `<div class="wrap adm-zona">${admAlbum(a)}${a.faixas.length || a.novo ? admFaixas(a) : ''}</div>` : ''}
   ${ok ? `<div class="compacto" id="compacto"><b>${esc(a.titulo)}</b>${metal(44, `data-play-album="${slug}"`, 'Tocar o álbum')}</div>` : ''}
   ${a.desc ? `<p class="alb-desc">${esc(trC(a.desc)).replace(/\n\s*\n/g, '<br><br>')}</p>` : ''}${notaLanc(a)}${gemeoLinha(a)}
   ${a.retabulo ? `<figure class="alb-ret"><button type="button" data-tela-cheia="${esc(a.retabulo.img)}" data-tela-alt="${esc(a.retabulo.alt)}" aria-label="Ver o retábulo em tela cheia"><img src="${esc(a.retabulo.img)}" alt="${esc(a.retabulo.alt)}" width="4672" height="1408" loading="lazy"></button><figcaption><a class="btn contorno" href="${esc(a.retabulo.url)}">Ver o Retábulo</a></figcaption></figure>` : ''}
   ${cadBase(a) && !ok ? `<p class="alb-desc"><a class="btn contorno cx-link" href="#${cadBase(a)}">${icon('book')}Caderno da Obra</a></p>` : ''}
   ${ok && a.single == null ? avisoPrevia(a) : ''}
   <ol class="lista">${a.faixas.map(t => linhaT(t, { num: true })).join('') || '<li class="vazio">A lista de faixas chega com o lançamento.</li>'}</ol>
   ${a.links && a.links.length ? `<div class="alb-plats"><div class="secao-tit"><h2 style="font-size:20px">Ouça nas plataformas</h2></div><div class="redes">${a.links.map(plat).join('')}</div></div>` : ''}
   ${irmaos.length ? `<section class="band"><div class="wrap"><div class="secao-tit"><h2>${c ? 'Mais de ' + esc(c.titulo) : a.single != null ? 'Outros singles' : 'Outros álbuns'}</h2></div><div class="fileira">${irmaos.map(x => albCard(x)).join('')}</div></div></section>` : ''}`;
}

function avisoPrevia(a) {
  const fx = (a && a.faixas || []).filter(t => t.audio), k = fx.filter(t => t.completa).length;
  if (!fx.length) return '';
  const txt = k >= fx.length ? (a.exclusivo ? 'Álbum completo · exclusivo no site, antes das plataformas' : '') : (k > 1 ? `${k} faixas completas` : '1ª faixa completa') + ' · demais em prévia de 30 s';
  if (!txt) return '';
  const mais = k >= fx.length ? '' : '<span class="pv-mais"> · álbum completo nas plataformas, ao fim da lista</span>';
  return `<p class="alb-desc previa">${icon('play')}<span>${txt}</span>${mais}</p>`;
}
/* ---------------- Caderno de Parábolas ---------------- */
const SECOES = [['apresentacao', 'Apresentação'], ['memorial', 'Memorial Descritivo'], ['jornada', 'A Jornada'], ['sonoridade', 'Sonoridade'], ['simbolos', 'Símbolos'], ['ilustracoes', 'Ilustrações']];
const FINAIS = [['posfacio', 'Posfácio', '07'], ['ficha', 'Ficha técnica', '08']];
const trkLink = n => `#parabolas-${nn(n)}`;
const pid = n => 'parabolas:' + n;
const pImg = (t, s) => art(t, s);
function abas(ativa) {
  const CX = cadDe(ativa); if (CX) return cxAbas(CX, ativa);
  const it = (h, n, s, extra = '') => `<a class="aba" href="#${h}" ${ativa === h ? 'aria-current="page"' : ''} ${extra}>${n ? `<i>${n}</i>` : ''}<span>${esc(s)}</span>${extra ? '<span class="eq"><b></b><b></b><b></b></span>' : ''}</a>`;
  let h = `<span class="rot">Caderno da Obra</span>${it('parabolas', '', 'Faixas e player')}`;
  h += SECOES.map(s => it('parabolas-' + s[0], '', s[1])).join('');
  for (const [nome, ns] of PA.atos) h += `<span class="rot">${esc(nome)}</span>` + ns.map(n => it('parabolas-' + nn(n), nn(n), ptr(n).title, `data-id="${pid(n)}"`)).join('');
  h += `<div class="abas-par">${FINAIS.map(f => it('parabolas-' + f[0], '', f[1])).join('')}</div>`;
  return h;
}
/* Ordem das páginas do Caderno (para anterior/próxima e arrastar para os lados) */
function cadOrdem(ativa) {
  const CX = cadDe(ativa); if (CX) return cxOrdem(CX);
  const L = [['parabolas', 'Faixas e player']].concat(SECOES.map(s => ['parabolas-' + s[0], s[1]]));
  for (const [, ns] of PA.atos) for (const n of ns) L.push(['parabolas-' + nn(n), nn(n) + ' · ' + ptr(n).title]);
  return L.concat(FINAIS.map(f => ['parabolas-' + f[0], f[1]]));
}
function cadVizinhos(ativa) { const L = cadOrdem(ativa), i = L.findIndex(x => x[0] === ativa); return { ant: i > 0 ? L[i - 1] : null, prox: i >= 0 && i < L.length - 1 ? L[i + 1] : null }; }
// fecha o menu do caderno (toque fora, Esc ou ao navegar)
function fechaMenuCad() { const c = document.querySelector('.cad.menu-on'); if (!c) return; c.classList.remove('menu-on'); const b = c.querySelector('[data-menu]'); if (b) b.setAttribute('aria-expanded', 'false'); }
addEventListener('keydown', e => { if (e.key === 'Escape') fechaMenuCad(); });
addEventListener('hashchange', fechaMenuCad);
function cadShell(ativa, rotulo, corpo) {
  const { ant, prox } = cadVizinhos(ativa);
  const nav = `<div class="cad-pag">${ant ? `<a class="cad-pg ant" href="#${ant[0]}" aria-label="Página anterior: ${esc(ant[1])}"><span class="seta">‹</span><span><small>Anterior</small><b>${esc(ant[1])}</b></span></a>` : '<span></span>'}${prox ? `<a class="cad-pg prox" href="#${prox[0]}" aria-label="Próxima página: ${esc(prox[1])}"><span><small>Próxima</small><b>${esc(prox[1])}</b></span><span class="seta">›</span></a>` : '<span></span>'}</div>`;
  const CX = cadDe(ativa);
  return `<div class="cad" style="${cores(CX ? BY[CX.slug] : PA)}" data-ativa="${esc(ativa)}" data-cad="${esc(CX ? CX.base : '')}"><nav class="abas" aria-label="Caderno da Obra">${abas(ativa)}</nav>
   <div class="cad-corpo"><div class="cad-menu"><button class="cad-menu-btn" data-menu aria-expanded="false">${icon('menu')}Caderno</button>
    ${ant ? `<a class="cad-mini" href="#${ant[0]}" aria-label="Página anterior: ${esc(ant[1])}">‹ Anterior</a>` : '<span class="cad-mini off">‹ Anterior</span>'}
    ${prox ? `<a class="cad-mini cheio" href="#${prox[0]}" aria-label="Próxima página: ${esc(prox[1])}">Próxima ›</a>` : '<span class="cad-mini off">Próxima ›</span>'}</div>
   ${corpo}${nav}</div></div>`;
}
{ let x0 = null, y0 = 0;
  document.addEventListener('touchstart', e => { const c = e.target.closest && e.target.closest('.cad-corpo'); if (!c || e.touches.length !== 1 || e.target.closest('.tab,table,.galeria,.trio,.arco,input,textarea,.lista')) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => { if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return; const cad = $('.cad'); if (!cad) return; const { ant, prox } = cadVizinhos(cad.dataset.ativa); const alvo = dx < 0 ? prox : ant; if (alvo) { const corpo = $('.cad-corpo'); if (corpo) corpo.classList.add(dx < 0 ? 'sai-esq' : 'sai-dir'); setTimeout(() => { location.hash = alvo[0]; }, 120); } }, { passive: true });
}
function parabolas() {
  let rows = '';
  for (const [nome, ns] of PA.atos) rows += `<li class="ato">${esc(nome)}</li>` + ns.map(n => { const t = ptr(n); return linhaT(t, { prefixo: true, sub: 'Lidomar · ' + t.parabola }); }).join('');
  return cadShell('parabolas', 'Faixas e player', `
   <div class="compacto" id="compacto"><b>Parábolas</b>${metal(44, 'data-play-album="parabolas"', 'Tocar o álbum')}</div>
   <div class="alb-topo"><div class="alb-share-top">${shareBtn('parabolas')}</div><div class="alb-cab">
    <img class="alb-capa" src="${capaA(PA, 720)}" srcset="${capaA(PA, 320)} 320w, ${capaA(PA, 720)} 720w" sizes="236px" alt="Capa do álbum Parábolas" width="236" height="236">
    <h1 id="albTit">Parábolas</h1>
    <a class="alb-art" href="#sobre"><img src="${D.artista.foto}-600.webp" alt="">Lidomar</a>
    <p class="alb-linha">Álbum · ${PA.ano} · 12 faixas · 49 min · Caderno da Obra</p>
    ${ctlLinha('a:parabolas', metal(68, 'data-play-album="parabolas"', 'Tocar o álbum'))}
    <div class="alb-cad-linha dupla">${offBtn('a:parabolas')}${cadPdfBtn(BY.parabolas)}</div>
    ${livroDe('parabolas') ? `<a class="alb-livro" href="${esc(livroDe('parabolas').url)}">${icon('book')}<span>Ler o livro</span></a>` : ''}
   </div></div>
   ${avisoPrevia(D.albuns.find(x => x.slug === 'parabolas'))}
   <ol class="lista">${rows}</ol>
   <div class="alb-plats"><div class="secao-tit"><h2 style="font-size:20px">Ouça nas plataformas</h2></div><div class="redes">${PA.links.map(plat).join('')}</div></div>`);
}
function capCab(num, tit, sub, iluImg) {
  return `<header class="cap-cab"><span class="cap-num">${num}</span><div><span class="rot">Seção</span><h1>${esc(tit)}</h1><p>${esc(sub)}</p></div>${iluImg ? `<img class="ilu" src="${iluImg}" alt="">` : ''}</header>`;
}
const chip = n => `<a class="chip" href="${trkLink(n)}" aria-label="Faixa ${nn(n)}, ${esc(ptr(n).title)}">${nn(n)}</a>`;
const durS = s => { const [m, x] = s.split(':'); return +m * 60 + +x; };
function capitulo(id) {
  const A = PA, T = PT, ap = A.apresentacao, me = A.memorial, jo = A.jornada, so = A.sonoridade, si = A.simbolos, po = A.posfacio;
  const titulo = (SECOES.concat(FINAIS).find(s => s[0] === id) || [])[1];
  let c = '';
  if (id === 'apresentacao') c = capCab('01', 'Apresentação', ap.sub, capaA(PA, 320)) + `<div class="prosa">${ap.p.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="trio">${ap.trio.map(([n, l]) => `<a href="${trkLink(n)}"><img src="${pImg(ptr(n), 540)}" alt="">${esc(l)}</a>`).join('')}</div>
    <div class="cartao"><h3>Como ler este caderno</h3><p>${esc(ap.comoLer.replace('a Ficha (parábola, contexto, imagens, estrutura e perguntas) e a Letra completa, com o verso-chave', 'a Letra completa, com o verso-chave, e a Ficha (parábola, contexto, imagens, estrutura e perguntas)'))}</p></div>`;
  if (id === 'memorial') c = capCab('02', 'Memorial Descritivo', me.sub) + `<div class="prosa">${me.p1.map(p => `<p>${esc(p)}</p>`).join('')}<ul>${me.lista.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
    <p>O álbum foi organizado como um ciclo completo:</p></div><div class="ciclo">${me.ciclo.map(x => `<span>${esc(x)}</span>`).join('<i>→</i>')}</div>
    <div class="prosa">${me.p2.map(p => `<p>${esc(p)}</p>`).join('')}</div><p class="citacao" style="margin-top:30px">“${esc(me.citacao)}”</p>`;
  if (id === 'jornada') c = capCab('03', 'A Jornada', jo.sub) + `<div class="prosa"><p>${esc(jo.p)}</p></div>
    <div class="arco">${jo.arco.map(([n, fs]) => `<a href="${trkLink(fs[0])}"><b>${esc(n)}</b><small>${fs.map(nn).join(' · ')}</small></a>`).join('')}</div>
    <table class="tab"><thead><tr><th>Nº</th><th>Faixa</th><th>Parábola</th><th class="esconde">Tema</th></tr></thead><tbody>
    ${T.map(t => `<tr data-go="${trkLink(t.n)}"><td class="n">${nn(t.n)}</td><td><a href="${trkLink(t.n)}" style="text-decoration:none;font-weight:700">${esc(t.title)}</a></td><td><em>${esc(t.parabola)}</em></td><td class="esconde">${esc(t.temaCurto)}</td></tr>`).join('')}</tbody></table>
    <div class="grade" style="margin-top:22px"><div class="cartao"><h3>Simetria do disco</h3><p>${esc(jo.simetria)}</p><p style="margin-top:8px;color:var(--texto2)">${esc(jo.simetriaNota)}</p></div><div class="cartao"><h3>Nota</h3><p>${esc(jo.nota)}</p></div></div>`;
  if (id === 'sonoridade') { const mx = Math.max(...T.map(t => durS(t.dur))); c = capCab('04', 'Sonoridade', so.sub) + `<div class="prosa"><p>${esc(so.p)}</p></div>
    <table class="tab"><thead><tr><th>Faixa</th><th>Estilo</th><th class="r">Duração</th></tr></thead><tbody>
    ${T.map(t => `<tr data-go="${trkLink(t.n)}"><td><b>${nn(t.n)}</b> ${esc(t.title)}</td><td><em>${esc(t.estilo)}</em><span class="durbar"><i style="width:${(durS(t.dur) / mx * 100).toFixed(1)}%"></i></span></td><td class="r">${t.dur}</td></tr>`).join('')}
    <tr><td colspan="2"><b>Duração total do álbum</b></td><td class="r"><b>${so.total}</b></td></tr></tbody></table>
    <p class="rot" style="margin-top:10px;text-transform:none;letter-spacing:0;font-weight:600">Durações conforme o Spotify.</p>`; }
  if (id === 'simbolos') c = capCab('05', 'Símbolos que voltam', si.sub) + `<p class="prosa" style="margin-top:-6px"><em>Toque no número de uma faixa para ir até ela.</em></p>
    <div class="simb">${si.itens.map(([n, d, fs]) => `<div class="cartao"><h3>${esc(n)}</h3><p>${esc(d)}</p><div class="chips" aria-label="Aparece em">${fs.map(chip).join('')}</div></div>`).join('')}</div>`;
  if (id === 'ilustracoes') c = capCab('06', 'Ilustrações', A.ilustracoes.sub) + `<div class="galeria">${T.filter(t => t.imgBase).map(t => `<a href="${trkLink(t.n)}"><img src="${pImg(t, 540)}" alt="Ilustração de ${esc(t.title)}" loading="lazy">${nn(t.n)} · ${esc(t.title)}</a>`).join('')}</div>
    <img class="painel-img" src="${A.ilustracoes.painel}-1200.webp" srcset="${A.ilustracoes.painel}-600.webp 600w, ${A.ilustracoes.painel}-1200.webp 1200w" sizes="460px" alt="Painel Ilustrações Cinematográficas das Parábolas" loading="lazy">
    <p class="prosa" style="text-align:center;margin-top:10px"><em>Painel “Ilustrações Cinematográficas das Parábolas”</em></p>`;
  if (id === 'posfacio') c = capCab('07', 'Posfácio', po.sub) + `<div class="prosa">${po.p.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="trio" style="grid-template-columns:1fr 1fr">${[1, 12].map(n => `<a href="${trkLink(n)}"><img src="${pImg(ptr(n), 540)}" alt="">${nn(n)} · ${esc(ptr(n).title)}</a>`).join('')}</div>
    <p class="citacao">“${esc(po.citacao[0])}”<small>${esc(po.citacao[1])}</small></p>`;
  if (id === 'ficha') c = capCab('08', 'Ficha técnica', 'Parábolas · Lidomar') + `<div class="cartao"><h3>Créditos</h3><dl class="creditos">${A.ficha.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <h2 class="rot" style="margin:28px 0 10px">Faixas</h2><table class="tab"><tbody>${T.map(t => `<tr data-go="${trkLink(t.n)}"><td class="n">${nn(t.n)}</td><td><b>${esc(t.title)}</b></td><td class="esconde"><em>${esc(t.estilo)}</em></td><td class="r">${t.dur}</td></tr>`).join('')}</tbody></table>
    <h2 class="rot" style="margin:28px 0 10px">Ouça o álbum</h2><div class="redes">${A.links.map(plat).join('')}</div>`;
  return cadShell('parabolas-' + id, titulo, `<article class="cap">${c}${navCap(id)}</article>`);
}
function navCap(id) {
  const ordem = ['parabolas', ...SECOES.map(s => 'parabolas-' + s[0]), ...PT.map(t => 'parabolas-' + nn(t.n)), ...FINAIS.map(f => 'parabolas-' + f[0])];
  const nome = h => { if (h === 'parabolas') return 'Faixas e player'; const k = h.slice(10); const s = SECOES.concat(FINAIS).find(x => x[0] === k); return s ? s[1] : nn(+k) + ' · ' + ptr(+k).title; };
  const i = ordem.indexOf('parabolas-' + id), a = ordem[i - 1], p = ordem[i + 1];
  return `<nav class="fx-nav" aria-label="Navegar no caderno">${a ? `<a href="#${a}"><small>Anterior</small><b>${esc(nome(a))}</b></a>` : '<span></span>'}${p ? `<a href="#${p}"><small>Próxima</small><b>${esc(nome(p))}</b></a>` : '<span></span>'}</nav>`;
}
let aba = 'letra';
function faixa(n) {
  const t = ptr(n), id = pid(n);
  const cont = {}; t.letra.forEach(s => { const k = s.v[0]; cont[k] = (cont[k] || 0) + 1; });
  const letra = t.letra.map(s => `<p class="estrofe ${cont[s.v[0]] > 1 ? 'refrao' : ''}">${s.tag ? `<span class="tag">${esc(s.tag)}</span>` : ''}${s.v.map(esc).join('<br>')}</p>`).join('');
  const vk = t.versoChave.replace(/^“|”$/g, '');
  return cadShell('parabolas-' + nn(n), nn(n) + ' · ' + t.title, `<article class="cap">
   <header class="fx-cab"><div>
     <span class="rot">Faixa</span><span class="cap-num">${nn(n)}</span>
     <h1>${esc(t.title)}</h1>
     <p class="fx-meta"><b>${esc(t.parabola)}</b> · ${esc(t.estilo)} · ${t.dur}</p>
     <div class="fx-acoes">${metal(58, `data-play-id="${id}"`, 'Tocar ' + esc(t.title))}${infoBtn(id)}${likeBtn(id)}${shareBtn(id)}<button class="ic-btn" data-abre-player aria-label="Abrir o player">${icon('fwd')}</button></div>
    </div>${t.imgBase ? `<img class="fx-ilu" src="${pImg(t, 540)}" alt="Ilustração de ${esc(t.title)}" width="220" height="220">` : `<span class="ph fx-ilu" aria-hidden="true">${WAVE}</span>`}</header>
   <div class="fx-tabs" role="tablist"><button role="tab" id="tb-letra" aria-controls="pn-letra" aria-selected="${aba === 'letra'}" data-tab="letra">Letra</button><button role="tab" id="tb-ficha" aria-controls="pn-ficha" aria-selected="${aba === 'ficha'}" data-tab="ficha">Ficha</button></div>
   <section id="pn-letra" role="tabpanel" aria-labelledby="tb-letra" ${aba === 'letra' ? '' : 'hidden'}>
    <div class="letra">${letra}</div>
    <div class="cartao verso-chave"><h3>Verso-chave</h3><q>${esc(vk)}</q><p>${esc(t.versoNota)}</p></div>
   </section>
   <section id="pn-ficha" role="tabpanel" aria-labelledby="tb-ficha" ${aba === 'ficha' ? '' : 'hidden'}>
    <div class="grade">
     <div class="cartao"><h3>Tema lírico central</h3><p>${esc(t.tema)}</p></div>
     <div class="cartao"><h3>Imagens-chave</h3><ul>${t.imagens.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>
     <div class="cartao larga"><h3>A parábola · ${esc(t.ref)}</h3><p>${esc(t.texto)}</p></div>
     <div class="cartao larga"><h3>Contexto</h3><p>${esc(t.contexto)}</p></div>
     <div class="cartao"><h3>Estrutura de letra</h3><ul>${t.estrutura.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>
     <div style="display:grid;gap:16px"><div class="cartao"><h3>Direção musical</h3><p>${esc(t.direcao)}</p>${t.emocao ? `<p style="color:var(--texto2);margin-top:4px">Emoção: ${esc(t.emocao)}</p>` : ''}</div>
     <div class="cartao"><h3>Para refletir</h3><p>${esc(t.refletir)}</p></div></div>
    </div>
   </section>
   ${navCap(nn(n))}
  </article>`);
}

/* ---------------- Sobre ---------------- */
/* ---------------- Literatura: livros digitais (cada um é uma página própria em /literatura/<slug>/) ---------------- */
const LIVROS = D.livros || [];
const livroDe = slug => LIVROS.find(l => l.album === slug);
async function compLivro(l) {
  const url = new URL(l.url, location.origin).href, tx = l.compartilhar || l.titulo;
  try { if (navigator.share) { await navigator.share({ title: l.titulo + ' · ' + l.sub, text: tx, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const t = tx + ' ' + url; try { await navigator.clipboard.writeText(t); } catch (e) {}
  window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sh-livro]'); if (!b) return; e.preventDefault(); const l = LIVROS.find(x => x.slug === b.dataset.shLivro); if (l) compLivro(l); });
// PDF do livro conforme o idioma do site: pt → original; en, es e de → edição em inglês (quando houver)
function pdfLivro(l) { const p = l.pdf; if (!p || typeof p === 'string') return p || ''; const g = (window.I18N && I18N.lang) || 'pt'; return g === 'pt' ? p.pt : (p[g] || p.en || p.pt); }
document.addEventListener('i18n:muda', () => document.querySelectorAll('[data-pdf-livro]').forEach(a => { const l = LIVROS.find(x => x.slug === a.dataset.pdfLivro); if (l) a.href = pdfLivro(l); }));
/* Literatura · "Ler sem internet" no card (o livro fica guardado no aparelho; ver /literatura/ler-offline.js) */
const LIT_OFF = { pt: ['Ler sem internet', 'Disponível sem internet', 'Remover do aparelho', 'Baixando', 'Livro guardado neste aparelho', 'Livro removido do aparelho', 'Não foi possível guardar o livro agora. Tente de novo com internet.', 'O livro tem %s. Baixar usando dados móveis?', 'Para o livro ficar guardado, adicione o lidomar.art à Tela de Início: Compartilhar → Adicionar à Tela de Início.'],
  en: ['Read offline', 'Available offline', 'Remove from device', 'Downloading', 'Book saved on this device', 'Book removed from device', 'Could not save the book now. Try again with internet.', 'The book is %s. Download using mobile data?', 'To keep the book saved, add lidomar.art to your Home Screen: Share → Add to Home Screen.'],
  es: ['Leer sin conexión', 'Disponible sin conexión', 'Quitar del dispositivo', 'Descargando', 'Libro guardado en este dispositivo', 'Libro quitado del dispositivo', 'No se pudo guardar el libro ahora. Inténtalo de nuevo con internet.', 'El libro ocupa %s. ¿Descargar con datos móviles?', 'Para que el libro quede guardado, agrega lidomar.art a la pantalla de inicio: Compartir → Agregar a inicio.'],
  de: ['Offline lesen', 'Offline verfügbar', 'Vom Gerät entfernen', 'Wird geladen', 'Buch auf diesem Gerät gespeichert', 'Buch vom Gerät entfernt', 'Das Buch konnte gerade nicht gespeichert werden. Bitte mit Internet erneut versuchen.', 'Das Buch hat %s. Mit mobilen Daten herunterladen?', 'Damit das Buch gespeichert bleibt, füge lidomar.art zum Home-Bildschirm hinzu: Teilen → Zum Home-Bildschirm.'] };
const litOffT = k => (LIT_OFF[(window.I18N && I18N.lang) || 'pt'] || LIT_OFF.pt)[k];
const litOffBaixando = new Set();
function litOffMostra(box, estado, pct, tam) {
  const bt = box.querySelector('[data-off-baixar]'), rm = box.querySelector('[data-off-remover]'); if (!bt) return;
  bt.style.setProperty('--p', (pct || 0) + '%'); bt.classList.toggle('baixando', estado === 'baixando'); bt.classList.toggle('ok', estado === 'ok');
  bt.disabled = estado !== 'nao'; rm.hidden = estado !== 'ok'; rm.textContent = litOffT(2);
  bt.firstChild.innerHTML = estado === 'ok' ? `✓ ${litOffT(1)}` : estado === 'baixando' ? `${litOffT(3)} ${pct | 0}%<small>${tam || ''}</small>` : `⤓ ${litOffT(0)}`;
  box.dataset.estado = estado; litExtraAltura();
}
// o card reserva embaixo o espaço exato dos botões (PDF, Ler sem internet, Remover), sem cobrir o Ler o livro
function litExtraAltura() { document.querySelectorAll('.lit-item').forEach(it => { const x = it.querySelector('.lit-extra'); if (x) it.style.setProperty('--extra-h', x.offsetHeight + 'px'); }); }
addEventListener('resize', () => litExtraAltura());
function litOffEstado() {
  if (!window.LerOffline) return;
  document.querySelectorAll('[data-off-livro]').forEach(box => { const s = box.dataset.offLivro;
    if (litOffBaixando.has(s)) { litOffMostra(box, 'baixando', 0); return; }
    LerOffline.guardado(s).then(m => { litOffMostra(box, m ? 'ok' : 'nao'); if (m) LerOffline.atualizar(s); }); });
}
document.addEventListener('i18n:muda', () => document.querySelectorAll('[data-off-livro]').forEach(b => { if (b.dataset.estado && b.dataset.estado !== 'baixando') litOffMostra(b, b.dataset.estado); }));
document.addEventListener('click', async e => {
  const box = e.target.closest('[data-off-livro]'); if (!box || !window.LerOffline) return;
  const s = box.dataset.offLivro, LO = window.LerOffline;
  const caixa = () => document.querySelector(`[data-off-livro="${s}"]`);
  if (e.target.closest('[data-off-remover]')) { await LO.remover(s); litOffMostra(box, 'nao'); toast(litOffT(5)); return; }
  if (!e.target.closest('[data-off-baixar]') || litOffBaixando.has(s)) return;
  let tam = 0; try { tam = await LO.tamanho(s); } catch (er) { toast(litOffT(6)); return; }
  if (LO.movel() && !confirm(litOffT(7).replace('%s', LO.mb(tam)))) return;
  litOffBaixando.add(s); litOffMostra(box, 'baixando', 0, LO.mb(tam));
  try {
    await LO.baixar(s, (f, t) => { const b = caixa(); if (b) litOffMostra(b, 'baixando', t ? f / t * 100 : 100, LO.mb(t || tam)); });
    litOffBaixando.delete(s); const b = caixa(); if (b) litOffMostra(b, 'ok'); toast(litOffT(4));
    if (LO.dicaIOS()) setTimeout(() => toast(litOffT(8)), 3500);
  } catch (er) { litOffBaixando.delete(s); const b = caixa(); if (b) litOffMostra(b, 'nao'); toast(litOffT(6)); }
});
// livro com data (Nove de Dante): libera junto com o álbum
const livroLib = l => !l.lanca || !!(BY[l.album] && BY[l.album].status === 'publicado');
function literatura() {
  setTimeout(() => { litExtraAltura(); litOffEstado(); }, 0);
  return `<section class="band"><div class="wrap">
   ${pgCab('Lidomar · Livros', 'Literatura', 'literatura')}
   <p class="lit-intro">Livros digitais ilustrados das obras de Lidomar, para leitura completa ou uma degustação de leitura, com narração e as músicas dos álbuns.</p>
   <div class="lit-grade">${LIVROS.map(l => `<div class="lit-item"><button class="ic-btn lit-sh" data-sh-livro="${esc(l.slug)}" aria-label="Compartilhar o livro">${icon('share')}</button><a class="lit-card" href="${esc(l.url)}"><img src="${esc(l.capa)}" alt="" loading="lazy" width="400" height="400"><span>${livroLib(l) ? '' : `<small class="alb-selo lit-selo">${esc(l.selo || 'Em breve')}</small>`}<b>${esc(l.titulo)}</b><small>${esc(l.sub)}</small><em>${esc(l.desc)}</em>${l.soPt ? '<small class="lit-nota so-tr">O livro está em português.</small>' : ''}${typeof l.pdf === 'object' && l.pdf.en ? '<small class="lit-nota so-tr">O livro interativo está em português; o PDF, em inglês.</small>' : ''}<i class="lit-ler">${icon('book')}Ler o livro</i></span></a>${livroLib(l) && (l.pdf || l.offline) ? `<div class="lit-extra">${l.pdf ? `<a class="lit-pdf" data-pdf-livro="${esc(l.slug)}" href="${esc(pdfLivro(l))}" target="_blank" rel="noopener">Baixar PDF${typeof l.pdf === 'object' && l.pdf.en ? '<small class="so-tr">Edição em inglês</small>' : ''}</a>` : ''}${l.offline && window.LerOffline && LerOffline.suportado ? `<span class="lit-off" data-off-livro="${esc(l.slug)}"><button class="lit-pdf off-bt" type="button" data-off-baixar><span>⤓ ${litOffT(0)}</span></button><button class="lit-pdf off-rm" type="button" data-off-remover hidden>${litOffT(2)}</button></span>` : ''}</div>` : ''}</div>`).join('')}</div>
  </div></section>`;
}
// bio no idioma escolhido; um lançamento com data (artista.bioLanca) entra na bio sozinho no dia
function bioAtual() {
  const ar = D.artista, lg = (window.I18N && I18N.lang) || 'pt', bio = (((window.I18N_BIO || {})[lg]) || ar.bio).slice();
  for (const x of ar.bioLanca || []) if (lancou(BY[x.album]) && BY[x.album].status === 'publicado') bio.splice(Math.min(x.apos + 1, bio.length), 0, x.p[lg] || x.p.pt);
  return bio;
}
function sobre() {
  const ar = D.artista;
  return `<section class="band"><div class="sobre">
   <img class="sobre-img" src="${ar.foto}-1200.webp" srcset="${ar.foto}-600.webp 600w, ${ar.foto}-1200.webp 1200w" sizes="(max-width:860px) 92vw, 480px" alt="Lidomar">
   <div>
    <span class="rot">Sobre o artista</span>
    <h1>Lidomar</h1>
    <div class="bio">${bioAtual().map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <h2 class="rot" style="margin:26px 0 10px">Contato e perfis</h2>
    <div class="redes">${ar.links.map(plat).join('')}</div>
    <h2 class="rot" style="margin:30px 0 10px">Coletâneas</h2>
    <div class="col-grade mini">${D.coletaneas.map(c => colCard(c)).join('')}</div>
    <p style="margin-top:18px"><a class="btn suave" href="#discografia">${icon('disc')}Ver a discografia completa</a></p>
    <p class="creditos">O painel do site converte MP3 com o <a href="https://lame.sourceforge.io/" target="_blank" rel="noopener">LAME</a> (via lamejs, licença LGPL; <a href="vendor/LAME-LICENSE.txt" target="_blank" rel="noopener">licença</a>).</p>
   </div></div></section>`;
}

/* ---- Letra sincronizada (abaixo do player) ---- */
let lyrI = -2, lyrUser = 0;
const LY = t => t && ((t.sync ? t.sync.map(([b, e, x], i, a) => [b, x, i > 0 && b - a[i - 1][1] > 2.4]) : null) || t.ly);
function lyrHTML(L) { return '<div class="ly-ini" aria-hidden="true">♪</div>' + L.map(([b, x, gap]) => `<p class="ly${gap ? ' gap' : ''}${b == null ? ' sem' : ''}"${b != null ? ` data-lt="${b}"` : ''}>${esc(x)}</p>`).join('') + '<div class="ly-fim"></div>'; }
function lyrRender(t) {
  const box = $('#lyrCorpo'), jb = $('#janLyr'); if (!box) return;
  const L = LY(t);
  pl.classList.toggle('tem-lyr', !!L); jb.hidden = !L;
  if (!L) { box.innerHTML = jb.innerHTML = ''; box.dataset.id = ''; return; }
  if (box.dataset.id === t.id) return;
  box.dataset.id = t.id; lyrI = -2;
  const temTempo = L.some(x => x[0] != null);
  $('#lyrSinc').textContent = !temTempo ? '' : t.completa ? 'sincronizada' : 'sincronizada na prévia';
  $('#plDica').hidden = !temTempo;
  const cad = $('#lyrCad'), cb = cadBase(t.a); cad.hidden = !cb; cad.href = cb ? '#' + cb + '-' + nn(t.n) : '#';
  box.innerHTML = jb.innerHTML = lyrHTML(L);
  box.scrollTop = jb.scrollTop = 0;
}
function lyrTempo() {
  const plOn = !pl.hidden && pl.classList.contains('tem-lyr'), jOn = !jan.hidden && !$('#janLyr').hidden;
  if (!plOn && !jOn) return;
  const t = tid(atual()); const L = LY(t); if (!L) return;
  const c = au.currentTime - OF(t) + 0.2; let i = -1;
  L.forEach((x, k) => { if (x[0] != null && x[0] <= c) i = k; });
  if (i === lyrI) return;
  const lyrSalto = lyrI < -1 || Math.abs(i - lyrI) > 2; lyrI = i;
  [$('#lyrCorpo'), $('#janLyr')].forEach(box => {
    const ps = box.querySelectorAll('.ly');
    ps.forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('ja', k < i && i >= 0); });
    if (Date.now() - lyrUser > 4000 && i >= 0 && ps[i] && box.clientHeight) box.scrollTo({ top: Math.max(0, ps[i].offsetTop - box.clientHeight * 0.36), behavior: lyrSalto || document.hidden ? 'auto' : 'smooth' });
  });
}
['#janLyr'].forEach(sel => {
  $(sel).addEventListener('click', e => { const p = e.target.closest('[data-lt]'); const t = tid(atual()); if (!p || !t) return; saltaPara(t, +p.dataset.lt); if (au.paused) au.play(); });
  ['wheel', 'touchmove'].forEach(ev => $(sel).addEventListener(ev, () => { lyrUser = Date.now(); }, { passive: true }));
});
$('#lyrCorpo').addEventListener('click', e => { const p = e.target.closest('[data-lt]'); const t = tid(atual()); if (!p || !t) return; saltaPara(t, +p.dataset.lt); if (au.paused) au.play(); });
['wheel', 'touchmove'].forEach(ev => $('#lyrCorpo').addEventListener(ev, () => { lyrUser = Date.now(); }, { passive: true }));
// Letra sincronizada sempre no ponto da música: ao voltar a tocar, ao voltar ao app e, se ficar fora de vista, a cada 2 s
const lyrForca = () => { lyrUser = 0; lyrI = -2; try { lyrTempo(); } catch (e) {} };
['play', 'playing', 'seeked', 'loadedmetadata'].forEach(ev => au.addEventListener(ev, () => setTimeout(lyrForca, 120)));
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(lyrForca, 300); });
window.addEventListener('pageshow', () => setTimeout(lyrForca, 300));
setInterval(() => {
  if (document.hidden || Date.now() - lyrUser < 6000) return;
  [$('#lyrCorpo'), $('#janLyr')].forEach(box => {
    const p = box && box.clientHeight && box.querySelector('.ly.on'); if (!p) return;
    const y = p.offsetTop - box.scrollTop; if (y < 0 || y > box.clientHeight - p.offsetHeight) lyrForca();
  });
}, 2000);
$('#plDica').addEventListener('click', () => { $('#plLyr').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => $('#plDica').classList.toggle('some', e.isIntersecting)), { threshold: 0, rootMargin: '0px 0px -58% 0px' })   // some só quando a letra já subiu até a parte de cima da tela.observe($('#plLyr'));
$('#lyrCad').addEventListener('click', e => { e.preventDefault(); const t = tid(atual()); const cb = t && cadBase(t.a); if (!cb) return; aba = 'letra'; fechaPlayer(); location.hash = cb + '-' + nn(t.n); });
pl.addEventListener('click', e => {
  if (e.target.closest('[data-ver-fila]')) { if (mqWide.matches) pl.classList.add('ver-fila'); else pl.classList.add('fila-on'); filaRender(); }
  if (e.target.closest('[data-ver-lyr]')) { pl.classList.remove('ver-fila', 'fila-on'); lyrI = -2; lyrTempo(); }
});

/* ---------------- Rotas ---------------- */
const main = $('#conteudo');
let obs = null;
/* ---------------- Cadernos dos outros álbuns (dados em D.cadernos) ---------------- */
function cadDe(ativa) { const b = String(ativa || '').split('-')[0]; return b !== 'parabolas' && CADS[b] ? Object.assign({ base: b }, CADS[b]) : null; }
const cxT = (C, n) => TR[C.slug + ':' + n];
const cxNome = (C, h) => { if (h === C.base) return 'Faixas e player'; const k = h.slice(C.base.length + 1); const s = C.secoes.concat(C.finais).find(x => x.id === k); return s ? s.tit : nn(+k) + ' · ' + (C.faixas[+k] || {}).titulo; };
function cxOrdem(C) {
  const L = [[C.base, 'Faixas e player']].concat(C.secoes.map(x => [C.base + '-' + x.id, x.tit]));
  for (const [, , ns] of C.atos) for (const n of ns) L.push([C.base + '-' + nn(n), nn(n) + ' · ' + C.faixas[n].titulo]);
  return L.concat(C.finais.map(x => [C.base + '-' + x.id, x.tit]));
}
function cxAbas(C, ativa) {
  const it = (h, n, s, extra = '') => `<a class="aba" href="#${h}" ${ativa === h ? 'aria-current="page"' : ''} ${extra}>${n ? `<i>${n}</i>` : ''}<span>${esc(s)}</span>${extra ? '<span class="eq"><b></b><b></b><b></b></span>' : ''}</a>`;
  let h = `<span class="rot">Caderno da Obra</span>${it(C.base, '', 'Faixas e player')}` + C.secoes.map(x => it(C.base + '-' + x.id, '', x.tit)).join('');
  for (const [nome, , ns] of C.atos) h += `<span class="rot">${esc(nome)}</span>` + ns.map(n => it(C.base + '-' + nn(n), nn(n), C.faixas[n].titulo, `data-id="${C.slug}:${n}"`)).join('');
  return h + `<div class="abas-par">${C.finais.map(x => it(C.base + '-' + x.id, '', x.tit)).join('')}</div>`;
}
function cxBlocos(bl) {
  return (bl || []).map(b => `${b.h ? `<h2 class="cx-h">${esc(trC(b.h))}</h2>` : ''}${b.p ? `<div class="prosa">${b.p.map(p => `<p>${esc(trC(p))}</p>`).join('')}</div>` : ''}${b.l ? `<div class="cartao"><ul>${b.l.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>` : ''}${b.cit ? `<p class="citacao">“${esc(trC(b.cit))}”</p>` : ''}`).join('');
}
function cxCapa(C) {
  const A = BY[C.slug];
  let rows = '';
  for (const [nome, , ns] of C.atos) rows += `<li class="ato">${esc(nome)}</li>` + ns.map(n => cxT(C, n) ? linhaT(cxT(C, n), { prefixo: true, sub: 'Lidomar · ' + C.faixas[n].genero }) : '').join('');
  const ok = A.status === 'publicado';
  return cadShell(C.base, 'Faixas e player', `
   ${ok ? `<div class="compacto" id="compacto"><b>${esc(C.titulo)}</b>${metal(44, `data-play-album="${C.slug}"`, 'Tocar o álbum')}</div>` : ''}
   <div class="alb-topo"><div class="alb-share-top">${shareBtn(C.slug)}</div><div class="alb-cab">
    <img class="alb-capa" src="${capaX(A, 720)}" alt="Capa do álbum ${esc(C.titulo)}" width="236" height="236">
    <h1 id="albTit">${esc((A.tituloTr && A.tituloTr[(window.I18N && I18N.lang) || 'pt']) || C.titulo)}</h1>
    <a class="alb-art" href="#sobre"><img src="${D.artista.foto}-600.webp" alt="">Lidomar</a>
    <p class="alb-linha">${ok ? (A.single != null ? 'Single' : 'Álbum') + ' · ' + (A.ano || '') : 'Em breve'} · ${A.faixas.length} ${A.faixas.length === 1 ? 'faixa' : 'faixas'} · Caderno da Obra</p>${seloLanc(A)}
    ${ok ? ctlLinha('a:' + C.slug, metal(68, `data-play-album="${C.slug}"`, 'Tocar o álbum')) : ''}
    <div class="alb-cad-linha dupla">${ok ? offBtn('a:' + C.slug) : ''}${A.folhear && !temLivro(C.slug, A) ? `<button class="alb-flip" data-folhear="${C.slug}">${icon('book')}<span>Folhear</span></button>` : ''}${cadPdfBtn(A)}</div>
   </div></div>
   ${A.desc ? `<p class="alb-desc">${esc(trC(A.desc)).replace(/\n\s*\n/g, '<br><br>')}</p>` : ''}${notaLanc(A)}${avisoPrevia(A)}
   <ol class="lista">${rows}</ol>
   ${A.links && A.links.length ? `<div class="alb-plats"><div class="secao-tit"><h2 style="font-size:20px">Ouça nas plataformas</h2></div><div class="redes">${A.links.map(plat).join('')}</div></div>` : ''}`);
}
function cxSecao(C, id) {
  const todas = C.secoes.concat(C.finais), x = todas.find(s => s.id === id), num = nn(todas.indexOf(x) + 1);
  let c = capCab(num, x.tit, x.sub || '');
  if (x.atos) c += C.atos.map(([nome, desc, ns]) => `<div class="cartao cx-ato"><h3>${esc(nome)}</h3><p>${esc(desc)}</p><ol>${ns.map(n => `<li><a href="#${C.base}-${nn(n)}" data-cx-id="${C.slug}:${n}"><b>${nn(n)}</b> ${esc(C.faixas[n].titulo)}</a> <small>${esc(C.faixas[n].dur)}</small></li>`).join('')}</ol></div>`).join('');
  c += cxBlocos(x.blocos);
  if (x.galeria) c += `<div class="cx-galeria">${Object.keys(C.faixas).filter(k => C.faixas[k].img).map(k => { const b = C.faixas[k].img, alt = imgAlt(cxT(C, +k), +k, C.faixas[k]); return `<a href="#${C.base}-${nn(+k)}" data-cx-id="${C.slug}:${k}"><img src="${esc(b)}-320.webp" width="320" height="320" alt="${esc(alt)}" loading="lazy"><span>${nn(+k)}</span></a>`; }).join('')}</div>`;
  if (x.creditos) c += `<div class="cartao"><h3>Créditos</h3><dl class="creditos">${x.creditos.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${x.nota ? `<p class="cred-nota">${esc(x.nota)}</p>` : ''}</div>`;
  return cadShell(C.base + '-' + id, x.tit, `<article class="cap">${c}</article>`);
}
// faixa com livro (9 de Dante): miniatura do painel daquela parte, inteira (6:5, contain), e o botão para a noite
function livroNoite(L) {
  return `<div class="fx-livro"><button class="fx-livro-img" type="button" data-tela-cheia="${esc(L.img)}" data-tela-alt="${esc(L.alt)}" aria-label="Ver o painel em tela cheia"><img src="${esc(L.mini)}" alt="${esc(L.alt)}" width="480" height="400" loading="lazy"></button>`
    + `<a class="btn contorno" href="${esc(L.url)}">📖 Ler a noite no livro</a></div>`;
}
/* Imagem própria de cada faixa (Eras, 2ª edição do Caderno, 23/12/2026): quadrada, 320/720/1200 com srcset,
   largura e altura declaradas; toque abre em tela cheia. A letra hebraica já vem desenhada na imagem: nada por cima. */
// com a cena descrita (f.alt, Uruguay Campesino): "nome da faixa: cena", no idioma da página; sem ela, o texto do Eras
const imgAlt = (t, n, f) => { const tt = String(t ? trT(t.title) : '').replace(/^\d+\.\d\d /, '').replace(/\s*\u2068[^\u2069]*\u2069\s*$/, ''); return f && f.alt ? (f.altFixo ? trF(f.alt) : `${tt}: ${trF(f.alt)}`) : `${trS('Imagem da faixa')} 38.${nn(n)}, ${tt}`; };
const fxImg = (b, alt, cls, primeira) => `<button class="${cls}" type="button" data-tela-cheia="${esc(b)}-1200.webp" data-tela-alt="${esc(alt)}" aria-label="${esc(trS('Ver a imagem em tela cheia'))}"><img src="${esc(b)}-720.webp" srcset="${esc(b)}-320.webp 320w, ${esc(b)}-720.webp 720w, ${esc(b)}-1200.webp 1200w" sizes="(max-width:700px) 100vw, 640px" width="1200" height="1200" alt="${esc(alt)}" ${primeira ? 'fetchpriority="high"' : 'loading="lazy"'}></button>`;
function cxFaixa(C, n) {
  const f = C.faixas[n], t = cxT(C, n), id = C.slug + ':' + n, A = BY[C.slug];
  const cont = {}; f.letra.forEach(v => { const k = v[0]; cont[k] = (cont[k] || 0) + 1; });
  const letra = f.letra.length ? f.letra.map(v => `<p class="estrofe ${cont[v[0]] > 1 ? 'refrao' : ''}">${v.map(esc).join('<br>')}</p>`).join('') : `<p class="estrofe"><em>${esc(C.semLetra || 'Faixa instrumental.')}</em></p>`;
  return cadShell(C.base + '-' + nn(n), nn(n) + ' · ' + f.titulo, `<article class="cap">
   ${f.img ? fxImg(f.img, imgAlt(t, n, f), 'fx-img-topo', true) : ''}
   <header class="fx-cab"><div>
     <span class="rot">Faixa</span><span class="cap-num">${nn(n)}</span>
     <h1>${esc(f.titulo)}</h1>
     <p class="fx-meta">${[f.ato && `<b>${esc(f.ato)}</b>`, f.genero && esc(f.genero), f.dur && esc(f.dur)].filter(Boolean).join(' · ')}</p>
     <div class="fx-acoes">${t && tocavel(t) ? metal(58, `data-play-id="${id}"`, 'Tocar ' + esc(f.titulo)) + infoBtn(id) + likeBtn(id) + shareBtn(id) : ''}<button class="ic-btn" data-abre-player aria-label="Abrir o player">${icon('fwd')}</button></div>
    </div>${f.img ? '' : `<img class="fx-ilu" src="${capaX(A, 720)}" alt="" width="220" height="220">`}</header>
   ${f.livro ? livroNoite(f.livro) : ''}
   <div class="fx-tabs" role="tablist"><button role="tab" id="tb-letra" aria-controls="pn-letra" aria-selected="${aba === 'letra'}" data-tab="letra">Letra</button><button role="tab" id="tb-ficha" aria-controls="pn-ficha" aria-selected="${aba === 'ficha'}" data-tab="ficha">Ficha</button></div>
   <section id="pn-letra" role="tabpanel" aria-labelledby="tb-letra" ${aba === 'letra' ? '' : 'hidden'}><div class="letra">${letra}</div></section>
   <section id="pn-ficha" role="tabpanel" aria-labelledby="tb-ficha" ${aba === 'ficha' ? '' : 'hidden'}>
    ${f.tema || f.direcao || f.funcao || (f.imagens || []).length ? `<div class="grade">
     ${f.tema ? `<div class="cartao"><h3>${esc((C.rotulos || {}).tema || 'Tema central')}</h3><p>${esc(f.tema)}</p></div>` : ''}
     ${f.paralelo ? `<div class="cartao"><h3>${esc((C.rotulos || {}).paralelo || 'O paralelo')}</h3><p>${esc(f.paralelo)}</p></div>` : ''}
     ${(f.imagens || []).length ? `<div class="cartao"><h3>Imagens-chave</h3><ul>${f.imagens.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>` : ''}
     ${f.direcao ? `<div class="cartao larga"><h3>${esc((C.rotulos || {}).direcao || 'Direção musical')}</h3><p class="${/\n/.test(f.direcao) ? 'linhas' : ''}">${esc(f.direcao)}</p></div>` : ''}
     ${f.funcao ? `<div class="cartao larga"><h3>${esc((C.rotulos || {}).funcao || 'Função no arco')}</h3><p>${esc(f.funcao)}</p></div>` : ''}
     ${f.fio ? `<div class="cartao larga"><h3>${esc((C.rotulos || {}).fio || 'O fio')}</h3><p>${esc(f.fio)}</p></div>` : ''}
    </div>` : `<p class="adm-nota">${esc(C.semFicha || 'Esta faixa ainda não tem ficha no caderno.')}</p>`}
   </section>
  </article>`);
}
/* Endereços reservados (23/12/2026): álbum ainda não publicado cujos endereços já estão gravados nos MP3 e no PDF.
   #a-<slug>, #<cad> e #<cad>-01…NN abrem uma tela "em breve"; nada aparece em listas, busca ou página inicial.
   Quando o álbum entra em D.albuns (publicado), a reserva deixa de valer sozinha e os mesmos endereços abrem o álbum. */
function reservaDe(h) {
  for (const r of (D.reservas || [])) {
    if (BY[r.slug] || CADS[r.cad]) continue;
    const m = new RegExp('^' + r.cad + '-(\\d{2})$').exec(h);
    if (h === 'a-' + r.slug || h === r.cad || (m && +m[1] >= 1 && +m[1] <= r.faixas)) return r;
  }
  return null;
}
const reservaPg = r => `<section class="band reserva"><div class="wrap">
  <span class="rot">Lidomar · Álbum ${r.num}</span>
  <h1 class="pg-tit">${esc(r.titulo)}</h1>
  <p class="reserva-breve">em breve</p>
  <a class="btn cheio" href="#inicio">${icon('back')}Ir para a página inicial</a>
 </div></section>`;
/* Letras hebraicas nos títulos (Eras, 23/12/2026): o texto guarda a letra entre os isoladores U+2068/U+2069
   (assim ela fica no lugar certo também na tela bloqueada e nos atributos); no HTML, vira <bdi lang="he">. */
(() => {
  const RX = /\u2068([\u0590-\u05FF]+)\u2069/;
  const cad = () => document.querySelector('.cad[data-cad="eras"]');
  function pinta(b) {
    const C = CADS.eras; if (!C || !b.closest('.cad[data-cad="eras"]')) return;
    const n = Object.keys(C.faixas).find(k => C.faixas[k].he === b.textContent); if (!n) return;
    b.classList.toggle('brasa', !!C.faixas[n].brasa);
    if (!C.faixas[n].brasa && C.faixas[n].cor) b.style.color = C.faixas[n].cor;
  }
  function embrulha(raiz) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: n => RX.test(n.nodeValue) && !(n.parentNode && n.parentNode.closest && n.parentNode.closest('bdi,script,style,textarea,title')) ? 1 : 3 });
    const L = []; let n; while ((n = w.nextNode())) L.push(n);
    for (const t of L) {
      let x = t;
      while (x && RX.test(x.nodeValue)) {
        const m = RX.exec(x.nodeValue), r = x.splitText(m.index); x = r.splitText(m[0].length);
        const b = document.createElement('bdi'); b.lang = 'he'; b.textContent = m[1]; r.replaceWith(b); pinta(b);
      }
    }
  }
  const ob = new MutationObserver(ms => { for (const m of ms) for (const a of m.addedNodes) { if (a.nodeType === 1) embrulha(a); else if (a.nodeType === 3 && a.parentNode) embrulha(a.parentNode); } if (ms.some(m => m.type === 'characterData')) embrulha(document.body); });
  const liga = () => { embrulha(document.body); ob.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  document.body ? liga() : addEventListener('DOMContentLoaded', liga);
})();
/* Páginas só das faixas (MOTION: Leaving Behind, 01/01/2027): álbum sem Caderno da Obra cujas faixas têm endereço próprio
   (#leaving-01…30). É a página da faixa do Caderno, sem abas nem menu de Caderno; #leaving sozinho leva ao álbum. */
function soFaixaRota(C, k) {
  if (!(/^\d{2}$/.test(k || '') && C.faixas[+k])) { setTimeout(() => location.replace('#a-' + C.slug)); return [albumPg(C.slug), C.titulo + ' · Lidomar']; }
  const d = document.createElement('div'); d.innerHTML = cxFaixa(C, +k);
  d.querySelectorAll('.abas').forEach(x => x.remove());
  const mb = d.querySelector('.cad-menu-btn'); if (mb) mb.outerHTML = `<a class="cad-mini" href="#a-${esc(C.slug)}">‹ ${esc(trS('Ir para o álbum'))}</a>`;
  d.querySelectorAll('a[href^="#"]').forEach(x => { const h = x.getAttribute('href'); if (h === '#' + C.base) x.setAttribute('href', '#a-' + C.slug); else if (!new RegExp('^#(' + C.base + '-\\d{2}$|a-)').test(h)) x.remove(); });
  return [d.innerHTML, C.faixas[+k].titulo + ' · ' + C.titulo];
}
function cxRota(C, k) {
  if (C.soFaixas) return soFaixaRota(C, k);
  if (!k) return [cxCapa(C), C.titulo + ' · Lidomar'];
  if (/^\d{2}$/.test(k) && C.faixas[+k]) return [cxFaixa(C, +k), C.faixas[+k].titulo + ' · ' + C.titulo];
  const x = C.secoes.concat(C.finais).find(s => s.id === k);
  return x ? [cxSecao(C, k), x.tit + ' · ' + C.titulo] : [cxCapa(C), C.titulo + ' · Lidomar'];
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-tela-cheia]'); if (!b) return; e.preventDefault();
  let tc = document.getElementById('tela-cheia');
  if (!tc) { tc = document.createElement('div'); tc.id = 'tela-cheia'; tc.setAttribute('role', 'dialog'); tc.setAttribute('aria-modal', 'true');
    tc.innerHTML = '<button class="tc-x" type="button" aria-label="Fechar">✕</button><img alt="">'; document.body.appendChild(tc);
    const fecha = () => { tc.hidden = true; tc.querySelector('img').removeAttribute('src'); };
    tc.addEventListener('click', fecha); addEventListener('keydown', ev => { if (ev.key === 'Escape' && !tc.hidden) fecha(); }); }
  const im = tc.querySelector('img'); im.src = b.dataset.telaCheia; im.alt = b.dataset.telaAlt || ''; tc.hidden = false; tc.querySelector('.tc-x').focus();
});
function rota() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'conteudo') { main.focus(); return; }
  // #folhear-<slug>: abre a página do álbum com o Folhear do Caderno da Obra já aberto (link do PDF e do livro)
  const fl = h.match(/^folhear-([\w-]+)$/), fa = fl && BY[fl[1]];
  if (fa && fa.folhear && window.abreFolhear) { history.replaceState(null, '', location.pathname + location.search + linkA(fa)); rota(); window.abreFolhear(fa); return; }
  let html, nav = 'inicio', titulo = 'Lidomar · Música', alvo = null, m;
  if ((m = h.match(/^parabolas(?:-(.+))?$/))) {
    nav = 'discografia'; const k = m[1];
    if (!k) { html = parabolas(); titulo = seoT(BY.parabolas) || 'Parábolas · Lidomar'; }
    else if (/^\d{2}$/.test(k) && ptr(+k)) { html = faixa(+k); titulo = ptr(+k).title + ' · Parábolas · Lidomar'; }
    else if (SECOES.concat(FINAIS).some(s => s[0] === k)) { html = capitulo(k); titulo = (SECOES.concat(FINAIS).find(s => s[0] === k))[1] + ' · Parábolas'; }
    else html = parabolas();
  } else if (reservaDe(h)) { nav = 'inicio'; const r = reservaDe(h); html = reservaPg(r); titulo = r.titulo + ' · em breve · Lidomar';
  } else if ((m = h.match(/^([a-z]+)(?:-(.+))?$/)) && m[1] !== 'parabolas' && CADS[m[1]] && BY[CADS[m[1]].slug]) {
    nav = 'discografia'; [html, titulo] = cxRota(cadDe(m[1]), m[2]);
  } else if ((m = h.match(/^a-(.+)$/)) && !BY[m[1]] && (D.redirA || {})[m[1]]) { location.replace('#a-' + D.redirA[m[1]]); return;   // endereço antigo (MOTION 31 → leaving-behind)
  } else if ((m = h.match(/^a-(.+)$/)) && BY[m[1]]) { if (m[1] === 'parabolas') { location.replace('#parabolas'); return; } nav = 'discografia'; html = albumPg(m[1]); titulo = seoT(BY[m[1]]) || nomeA(BY[m[1]]) + ' · Lidomar'; }
  else if ((m = h.match(/^c-(.+)$/)) && COL[m[1]]) { nav = 'discografia'; html = colecao(m[1]); titulo = COL[m[1]].titulo + ' · Lidomar'; }
  else if (h === 'curtidas' || h === 'baixadas') { nav = 'inicio'; html = curHub(); titulo = 'Suas músicas · Lidomar'; if (h === 'baixadas' && CONTA.on) alvo = 'baixadas'; }
  else if (h === 'teste-offline') { nav = 'inicio'; html = testeOffPg(); titulo = 'Teste do off-line · Lidomar'; }
  else if (h === 'curtidas-faixas') { nav = 'inicio'; html = curtidasPg(); titulo = 'Suas curtidas · Lidomar'; }
  else if (h === 'metricas') { nav = 'inicio'; html = metricasPg(); titulo = 'Métricas de audição · Lidomar'; }
  else if ((m = h.match(/^p-(.+)$/)) && plBy(m[1])) { nav = 'inicio'; html = playlistPg(m[1]); titulo = plBy(m[1]).titulo + ' · Lidomar'; }
  else if (h === 'playlists') { nav = 'inicio'; html = playlistsPg(); titulo = 'Playlists · Lidomar'; }
  else if (h === 'discografia' || h === 'musica') { nav = 'discografia'; html = discografia(); titulo = 'Música · Lidomar'; }
  else if (h === 'artes' || h.startsWith('artes/')) { nav = 'artes'; const [, id, f] = h.split('/'), sc = id && secDe(id); if (!sc) editando = false; html = sc ? artesSec(id, f) : artes(); titulo = (sc ? sc.tit + ' · ' : '') + 'Artes · Lidomar'; }
  else if (h === 'sobre') { nav = 'sobre'; html = sobre(); titulo = 'Sobre · Lidomar'; }
  else if (h === 'literatura' || h === 'livros') { nav = 'literatura'; html = literatura(); titulo = 'Literatura · Lidomar'; }
  else { html = home(); if (h === 'ouvir') alvo = 'sec-ouvir'; }
  if (h && h !== 'inicio' && h !== 'ouvir' && h !== 'curtidas' && h !== 'baixadas' && h !== 'literatura' && h !== 'livros') html = voltarBar(h) + html;
  main.innerHTML = html;
  if (!tocando()) document.title = titulo;
  $$('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (alvo) $('#' + alvo).scrollIntoView(); else if (!seguindo) scrollTo(0, 0);
  seguindo = false;
  if (obs) obs.disconnect();
  const ti = $('#albTit');
  if (ti) { obs = new IntersectionObserver(([e]) => { const c = $('#compacto'); if (c) c.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 100); }, { rootMargin: '-120px 0px 0px 0px' }); obs.observe(ti); }
  const b = $('#busca'); if (b) b.addEventListener('input', () => buscar(b.value));
  if (h === 'curtidas') botaoGoogle();
  ui();
}
addEventListener('hashchange', rota);
// Endereços de compartilhar e do mapa do site (?a=álbum, ?p=playlist) sem # abrem direto o álbum ou a playlist
// (antes abriam a página inicial; o Google via o mesmo conteúdo em todos os álbuns)
(() => { if (location.hash.length > 1) return; const q = new URLSearchParams(location.search), a = q.get('a'), pl = q.get('p');
  if (a && /^[\w-]+$/.test(a)) history.replaceState(null, '', location.pathname + location.search + (a === 'parabolas' ? '#parabolas' : '#a-' + a));
  else if (pl && /^[\w-]+$/.test(pl)) history.replaceState(null, '', location.pathname + location.search + '#p-' + pl);
  else { const sx = q.get('s'); if (sx && /^[\w-]+$/.test(sx)) history.replaceState(null, '', location.pathname + location.search + '#' + (sx === 'musica' ? 'discografia' : sx.startsWith('artes-') ? 'artes/' + sx.slice(6) : sx)); } })();

/* Cliques dentro das páginas */
main.addEventListener('click', e => {
  const q = s => e.target.closest(s);
  let b;
  if ((b = q('[data-play=dia]'))) { const d = faixaDoDia(); return atual() === d && P.iniciou ? alterna() : tocaDia(); }
  if ((b = q('[data-alb-prev],[data-alb-next]'))) { const o = b.dataset.albPrev || b.dataset.albNext; if (P.origem === o && P.iniciou) { if (b.dataset.albPrev) anterior(); else proxima(); } else iniciaOrig(o); return; }
  if ((b = q('[data-alb-rep]'))) { cicloRep(); return; }
  if ((b = q('[data-alb-shuf]'))) { const o = b.dataset.albShuf; if (P.origem === o && P.iniciou) { setShuffle(!P.shuffle); ui(); } else iniciaOrig(o, true); return; }
  if ((b = q('[data-play-album]'))) { const s = b.dataset.playAlbum; if (P.origem === 'a:' + s && P.iniciou) return alterna(); tocaAlbum(s); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-play-cur]')) || (b = q('[data-shuf-cur]'))) { let ids = [...curtidas].filter(id => tocavel(tid(id))); if (!ids.length) return; if (b.dataset.shufCur != null) ids = embaralha(ids); else if (P.origem === 'cur' && P.iniciou) return alterna(); tocaLista(ids, ids[0], 'cur'); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-shuf-off]'))) { const ids = embaralha(offLista()); if (!ids.length) return; P.shuffleManual = true; store.set('shuf', true); tocaLista(ids, ids[0], 'off'); P.shuffle = true; ui(); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-play-off]'))) { const ids = offLista(); if (!ids.length) return; if (P.origem === 'off' && P.iniciou) return alterna(); tocaLista(ids, ids[0], 'off'); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-play-sorte]'))) { const id = b.dataset.playSorte; if (P.origem === 's:' + id && P.iniciou) return alterna(); tocaLista([id], id, 's:' + id); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-sortear]'))) { sorteia(); reHero(); return; }
  if ((b = q('[data-sair-conta]'))) return sairConta();
  if ((b = q('[data-cur-tudo]'))) return tiraTodas();
  if ((b = q('[data-cur-pl]'))) return curtirPl(b.dataset.curPl);
  if ((b = q('[data-share-pl]'))) return abreShare({ pl: b.dataset.sharePl });
  if ((b = q('[data-play-pl]'))) { const s = b.dataset.playPl, pl = plBy(s); if (!pl) return; if (P.origem === 'p:' + s && P.iniciou) return alterna(); const ids = plIds(pl); if (!ids.length) return; tocaLista(ids, ids[0], 'p:' + s); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-shuf-pl]'))) { const pl = plBy(b.dataset.shufPl); if (!pl) return; const ids = embaralha(plIds(pl)); if (!ids.length) return; tocaLista(ids, ids[0], 'p:' + pl.slug); if (!mqWide.matches) abrePlayer(); return; }
  if ((b = q('[data-play-col]'))) { const s = b.dataset.playCol; if (P.origem === 'c:' + s && P.iniciou) return alterna(); const ids = COL[s].albuns.flatMap(x => faixasDe(BY[x])); return tocaLista(ids, ids[0], 'c:' + s); }
  if ((b = q('[data-shuf-col]'))) { const s = b.dataset.shufCol, ids = COL[s].albuns.flatMap(x => faixasDe(BY[x])); P.shuffleManual = true; store.set('shuf', true); montaFila(ids, ids[Math.floor(Math.random() * ids.length)], true); P.origem = 'c:' + s; return carrega(atual()); }
  if ((b = q('a.aba[data-id], a[data-cx-id]'))) { const id = b.dataset.id || b.dataset.cxId; if (tocavel(tid(id))) { if (atual() !== id || !P.iniciou) tocaOuAlterna(id); else if (au.paused) alterna(); } return; }
  if ((b = q('[data-play-id]'))) return tocaOuAlterna(b.dataset.playId);
  if ((b = q('[data-play-card]'))) return tocaOuAlterna(b.dataset.playCard);
  if ((b = q('[data-shuf-album]'))) { P.shuffleManual = true; store.set('shuf', true); return tocaAlbum(b.dataset.shufAlbum, null, true); }
  if ((b = q('[data-like]'))) { e.preventDefault(); return curtir(b.dataset.like); }
  if ((b = q('[data-share]'))) return abreShare(b.dataset.share);
  if ((b = q('[data-abre-player]'))) return abrePlayer();
  if ((b = q('[data-mais]'))) { e.stopPropagation(); return abreMenu(b, b.dataset.mais); }
  if ((b = q('[data-tab]'))) { aba = b.dataset.tab; $$('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b)); $('#pn-ficha').hidden = aba !== 'ficha'; $('#pn-letra').hidden = aba !== 'letra'; return; }
  { const cm = document.querySelector('.cad.menu-on'); if (cm && !e.target.closest('.abas') && !e.target.closest('[data-menu]')) { fechaMenuCad(); e.preventDefault(); return; } }
  if ((b = q('[data-menu]'))) { const c = b.closest('.cad'); const on = c.classList.toggle('menu-on'); b.setAttribute('aria-expanded', on); return; }
  if (q('.aba')) { const c = q('.cad'); if (c) c.classList.remove('menu-on'); }
  if ((b = q('.linha[data-id]')) && !q('button') && !b.classList.contains('off')) { const novo = atual() !== b.dataset.id; tocaOuAlterna(b.dataset.id); if (novo && !mqWide.matches) abrePlayer(); return; }
  if ((b = q('tr[data-go]')) && !q('a')) location.hash = b.dataset.go.slice(1);
});
main.addEventListener('keydown', e => {
  const l = e.target.closest('.linha[data-id]');
  if (l && e.target === l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocaOuAlterna(l.dataset.id); }
  const tb = e.target.closest('[data-tab]');
  if (tb && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const o = $$('[data-tab]').find(x => x !== tb); o.click(); o.focus(); }
});

/* Menu ⋯ das linhas */
let menuEl = null;
function fechaMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
function abreMenu(btn, id) {
  fechaMenu();
  const t = tid(id), li = btn.closest('.linha');
  menuEl = document.createElement('div'); menuEl.className = 'menu-pop'; menuEl.setAttribute('role', 'menu');
  menuEl.innerHTML = (t.a.slug === 'parabolas' ? `<a role="menuitem" href="${linkT(t)}">${icon('book')}Letra e ficha</a>` : `<a role="menuitem" href="${linkA(t.a)}">${icon('disc')}Ir para o álbum</a>`) +
    `<button role="menuitem" data-m-like>${icon(curtidas.has(id) ? 'heart-on' : 'heart')}${curtidas.has(id) ? 'Descurtir' : 'Curtir'}</button><button role="menuitem" data-m-share>${icon('share')}Compartilhar</button>` +
    (tocavel(t) ? `<button role="menuitem" data-m-off>${icon(OFFS.has(id) ? 'dl-ok' : 'dl')}${OFFS.has(id) ? 'Tirar do off-line' : 'Baixar para ouvir off-line'}</button>` : '');
  li.style.position = 'relative'; li.appendChild(menuEl); menuEl.style.top = '56px';
  menuEl.querySelector('[data-m-share]').onclick = ev => { ev.stopPropagation(); fechaMenu(); abreShare(id); };
  menuEl.querySelector('[data-m-like]').onclick = ev => { ev.stopPropagation(); fechaMenu(); curtir(id); };
  const mo = menuEl.querySelector('[data-m-off]'); if (mo) mo.onclick = ev => { ev.stopPropagation(); fechaMenu(); offAlterna('t:' + id); };
  menuEl.querySelector('a,button').focus();
}
document.addEventListener('click', e => { if (menuEl && !e.target.closest('.menu-pop')) fechaMenu(); });

/* Rodapé */
$('#rodNav').innerHTML = [['Início', '#inicio'], ['Artes', '#artes'], ['Música', '#discografia'], ['Literatura', '#literatura'], ...D.coletaneas.map(c => [c.titulo, '#c-' + c.slug]), ['Sobre', '#sobre']].map(([s, h]) => `<a href="${h}">${esc(s)}</a>`).join('');
$('#rodRedes').innerHTML = D.artista.links.map(plat).join('');

/* rota() inicial vai ao fim do arquivo */

/* ================= v3: voltar, destaque, Artes, admin, instalar ================= */
let navHist = 0;
addEventListener('hashchange', () => { navHist++; });
function paiDe(h) {
  if (/^parabolas-/.test(h)) return '#parabolas';
  const m = h.match(/^a-(.+)$/); if (m && BY[m[1]]) return BY[m[1]].coletanea ? '#c-' + BY[m[1]].coletanea : '#discografia';
  if (/^c-/.test(h)) return '#discografia';
  if (/^artes\//.test(h)) return '#artes';
  return '#inicio';
}
function voltarBar(h) {
  return `<a class="voltar-box" href="${paiDe(h)}" data-voltar aria-label="Voltar">${icon('back')}</a><div class="voltar-esp" aria-hidden="true"></div>`;
}
document.addEventListener('click', e => {
  const v = e.target.closest('[data-voltar]'); if (!v) return;
  e.preventDefault();
  if (navHist > 0) { navHist -= 2; history.back(); } else location.hash = v.getAttribute('href').slice(1);
});

/* ---- Mini player: fechar ---- */
$('#plMix').onclick = () => {
  MIXON = !MIXON; store.set('mix', MIXON ? 1 : 0); marcaMix();
  if (!MIXON && mixT) mixPara();
  toast(MIXON ? 'Mixagem ligada: no fim de cada música, a próxima entra por cima' : 'Mixagem desligada: as músicas tocam uma depois da outra');
};
function marcaMix() { const b = $('#plMix'); if (b) b.setAttribute('aria-pressed', MIXON); }
marcaMix();
/* ---- Equalizador: presets de estilo + 5 canais ----
   Computador/Android: filtros do navegador no caminho do áudio.
   iPhone (fluxo contínuo): o mesmo filtro é aplicado no som decodificado antes de virar o fluxo,
   sem passar pelo processador de áudio do navegador (que pararia em segundo plano). */
const EQB = [['lowshelf', 60, '60'], ['peaking', 250, '250'], ['peaking', 1000, '1k'], ['peaking', 4000, '4k'], ['highshelf', 12000, '12k']];
const EQP = { original: ['Original', [0, 0, 0, 0, 0]], graves: ['Graves', [6, 3, 0, 0, 1]], voz: ['Voz', [-2, -1, 3, 4, 1]], acustico: ['Acústico', [2, 0, 1, 3, 3]], noite: ['Noite', [-3, 0, 0, -1, -4]], pers: ['Personalizado', null] };
const EQ = { p: store.get('eqP', 'original'), pers: store.get('eqV', [0, 0, 0, 0, 0]) };
if (!EQP[EQ.p]) EQ.p = 'original';
const eqGanhos = () => (EQ.p === 'pers' ? EQ.pers : EQP[EQ.p][1]).map(Number);
const eqAtivo = () => eqGanhos().some(g => g);
const eqPre = () => Math.pow(10, -Math.max(0, ...eqGanhos()) * 0.8 / 20);   // folga para não distorcer
function eqCoef(tipo, f, g, fs) {   // filtros RBJ (os mesmos do navegador)
  const A = Math.pow(10, g / 40), w = 2 * Math.PI * f / fs, cs = Math.cos(w), sn = Math.sin(w);
  let b0, b1, b2, a0, a1, a2;
  if (tipo === 'peaking') { const al = sn / 2; b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; }
  else {
    const al = sn / 2 * Math.SQRT2, r = 2 * Math.sqrt(A) * al;
    if (tipo === 'lowshelf') { b0 = A * ((A + 1) - (A - 1) * cs + r); b1 = 2 * A * ((A - 1) - (A + 1) * cs); b2 = A * ((A + 1) - (A - 1) * cs - r); a0 = (A + 1) + (A - 1) * cs + r; a1 = -2 * ((A - 1) + (A + 1) * cs); a2 = (A + 1) + (A - 1) * cs - r; }
    else { b0 = A * ((A + 1) + (A - 1) * cs + r); b1 = -2 * A * ((A - 1) + (A + 1) * cs); b2 = A * ((A + 1) + (A - 1) * cs - r); a0 = (A + 1) - (A - 1) * cs + r; a1 = 2 * ((A - 1) - (A + 1) * cs); a2 = (A + 1) - (A - 1) * cs - r; }
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
const EQJ = { st: null, reset() { this.st = null; } };
function eqPCM(L, R) {   // aplica no PCM do fluxo contínuo (estado preservado entre blocos)
  if (!eqAtivo()) { EQJ.st = null; return; }
  const gs = eqGanhos(), pre = eqPre(), cf = EQB.map((b, i) => gs[i] ? eqCoef(b[0], b[1], gs[i], RATE) : null).filter(Boolean);
  if (!EQJ.st || EQJ.st.length !== cf.length * 2) EQJ.st = Array.from({ length: cf.length * 2 }, () => [0, 0]);
  [L, R].forEach((X, c) => {
    for (let i = 0; i < X.length; i++) X[i] *= pre;
    cf.forEach((k, j) => {
      const s = EQJ.st[j * 2 + c], [b0, b1, b2, a1, a2] = k; let z1 = s[0], z2 = s[1];
      for (let i = 0; i < X.length; i++) { const x = X[i], y = b0 * x + z1; z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y; X[i] = y; }
      s[0] = z1; s[1] = z2;
    });
  });
}
let EQG = null;
function eqGrafo() {   // computador/Android: cria o caminho de áudio só quando o ouvinte usa o equalizador
  if (EQG || MSX) return EQG;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try {
    const ctx = new AC(), pre = ctx.createGain();
    const fs = EQB.map(b => { const f = ctx.createBiquadFilter(); f.type = b[0]; f.frequency.value = b[1]; f.Q.value = 1; return f; });
    [pre, ...fs].reduce((a, b) => (a.connect(b), b)).connect(ctx.destination);
    [au, au2].forEach(el => { ctx.createMediaElementSource(el).connect(pre); ['play', 'playing'].forEach(ev => el.addEventListener(ev, () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); })); });
    ctx.resume().catch(() => {});
    EQG = { ctx, pre, fs };
  } catch (e) { diag('eq', e); EQG = null; }
  return EQG;
}
let eqT = null;
function eqAplica(reinicia) {
  const gs = eqGanhos();
  if (EQG) { const t = EQG.ctx.currentTime; EQG.pre.gain.setTargetAtTime(eqPre(), t, 0.05); EQG.fs.forEach((f, i) => f.gain.setTargetAtTime(gs[i], t, 0.05)); }
  else if (eqAtivo() && !MSX) { eqGrafo(); if (EQG) return eqAplica(false); }
  if (reinicia && CONT.on) {   // iPhone: refaz o fluxo a partir do ponto atual para o ajuste valer na hora
    clearTimeout(eqT);
    eqT = setTimeout(() => {
      const t = tid(atual()); if (!CONT.on || !t || !contSeg(t)) return;
      const pos = Math.max(0, au.currentTime - OF(t)), toc = !au.paused;
      EQJ.reset(); contInicia(t, pos);
      if (toc) { const p = au.play(); if (p) p.catch(() => {}); }
    }, 600);
  }
}
function eqRender() {
  const gs = eqGanhos();
  $('#eqPre').innerHTML = Object.entries(EQP).map(([k, v]) => `<button class="eq-chip" data-eqp="${k}" aria-pressed="${EQ.p === k}">${v[0]}</button>`).join('');
  $('#eqBandas').innerHTML = EQB.map((b, i) => `<label class="eq-banda"><span class="eq-db">${gs[i] > 0 ? '+' : ''}${gs[i]}</span><input type="range" min="-12" max="12" step="1" value="${gs[i]}" data-eqb="${i}" aria-label="${b[2]} Hz"><span>${b[2]}</span></label>`).join('');
  $('#eqNome').textContent = EQP[EQ.p][0];
  const b = $('#plEq'); b.setAttribute('aria-pressed', eqAtivo());
}
$('#plEq').onclick = () => {
  const pn = $('#eqPainel'), abre = pn.hidden; pn.hidden = !abre; $('#plEq').setAttribute('aria-expanded', abre);
  if (abre) { eqRender(); pn.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
};
$('#eqPre').addEventListener('click', e => {
  const k = e.target.closest('[data-eqp]'); if (!k) return;
  EQ.p = k.dataset.eqp; store.set('eqP', EQ.p); eqRender(); eqAplica(true);
});
$('#eqBandas').addEventListener('input', e => {
  const s = e.target.closest('[data-eqb]'); if (!s) return;
  if (EQ.p !== 'pers') { EQ.pers = eqGanhos().slice(); EQ.p = 'pers'; store.set('eqP', 'pers'); }
  EQ.pers[+s.dataset.eqb] = +s.value; store.set('eqV', EQ.pers);
  s.previousElementSibling.textContent = (s.value > 0 ? '+' : '') + s.value;
  $('#eqNome').textContent = EQP.pers[0]; $('#eqPre').querySelectorAll('[data-eqp]').forEach(x => x.setAttribute('aria-pressed', x.dataset.eqp === 'pers'));
  $('#plEq').setAttribute('aria-pressed', eqAtivo());
  eqAplica(true);
});
$('#plEq').setAttribute('aria-pressed', eqAtivo());
// preset salvo: o caminho de áudio nasce no primeiro toque (exigência dos navegadores)
if (eqAtivo() && !MSX) document.addEventListener('pointerdown', () => { eqGrafo(); eqAplica(false); }, { once: true, capture: true });
$('#miniX').onclick = () => { pausa(); P.miniOff = true; ui(); };

/* ---- Estado vivo (db do artefato) com retorno estático ---- */
const VIVO = { galeria: null, config: null, adm: false, db: null, assets: null, salvando: Promise.resolve() };
const GAL = () => VIVO.galeria || D.galeria;
const destFixo = () => { const c = VIVO.config; return c && c.modo === 'fixo' ? c : null; };
/* Rodízio diário do destaque: álbuns publicados e singles publicados numa ordem embaralhada fixa;
   cada dia avança uma posição, então tudo passa pelo destaque antes de repetir. */
const rodizio = () => {
  const L = D.albuns.filter(a => a.status === 'publicado' && !a.oculto && !a.novo).map(a => ['a', a.slug, a]);
  SG.forEach((x, i) => { if (x.status === 'publicado' && !x.oculto) L.push(['s', x.titulo, i]); });
  if (!L.length) return null;
  L.sort((x, y) => (x[0] + x[1]) < (y[0] + y[1]) ? -1 : 1);
  const r = rng(20261205), ord = L.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  // separa singles vizinhos para alternar com os álbuns
  for (let k = 1; k < ord.length; k++) if (ord[k][0] === 's' && ord[k - 1][0] === 's') { const j = ord.findIndex((y, n) => n > k && y[0] === 'a'); if (j > 0) { const t = ord[j]; ord.splice(j, 1); ord.splice(k, 0, t); } }
  return ord[((diaIdx() % ord.length) + ord.length) % ord.length];
};
const lancAtivo = () => ALB.filter(a => a.status === 'publicado' && a.lanca && a.destaqueDias && lancou(a) && AGORA < Date.parse(a.lanca) + a.destaqueDias * 864e5).sort((x, y) => Date.parse(y.lanca) - Date.parse(x.lanca))[0];
const DEST = () => {
  const c = destFixo(); if (c && c.tipo === 'album' && BY[c.album] && BY[c.album].status === 'publicado') return BY[c.album];
  // o lançamento recente vira o destaque por alguns dias (a escolha fixa do painel continua valendo)
  const nv = !c && lancAtivo(); if (nv) return nv;
  const x = !c && rodizio(); if (x && x[0] === 'a') return x[2];
  return D.albuns.find(a => a.status === 'publicado' && !a.oculto) || PA;
};
const DEST_SINGLE = () => {
  const c = destFixo();
  if (c) { if (c.tipo !== 'single') return null; const i = D.singles.findIndex(s => s[0] === c.single); return i >= 0 ? [D.singles[i], i] : null; }
  if (lancAtivo()) return null;   // lançamento recente: o álbum fica no destaque
  const x = rodizio(); return x && x[0] === 's' ? [D.singles[x[2]], x[2]] : null;
};
const txt = v => typeof v === 'string' ? v : '';
const srcOk = s => typeof s === 'string' && (/^(img|literatura\/[\w-]+\/img)\//.test(s) || /^\/_blob\/[\w.-]+$/.test(s) || /^https:\/\//.test(s));

function heroSingle([s, i]) {
  const cfg = VIVO.config || {}, h = [32, 18, 205, 140, 350, 260][i % 6];
  return `<section class="hero hero-single" style="--h:${h}"><div class="hero-in">
   <div class="hero-txt">
    <span class="rot">Single · Lidomar</span>
    <h1>${esc(txt(cfg.titulo) || s[0])}</h1>
    <p class="lead">${esc(trC(txt(cfg.texto) || 'Novo single de Lidomar.'))}</p>
    <div class="hero-acoes">${SG[i].status === 'publicado' ? `<span class="metal-lbl">${metal(68, `data-play-album="${SG[i].slug}"`, 'Ouvir o single')}Ouvir o single</span>` : '<span class="selo-grande">Em breve</span>'}<a class="btn contorno" href="#a-${SG[i].slug}">${icon('disc')}Ver o single</a></div>
    ${VIVO.adm ? `<button class="btn adm-btn" data-adm-destaque>${icon('edit')}Trocar destaque</button>` : ''}
   </div>
   <a class="hero-capa" href="#a-${SG[i].slug}" aria-label="Abrir ${esc(s[0])}">${SG[i].capaUrl ? `<img src="${esc(SG[i].capaUrl)}" alt="Capa de ${esc(s[0])}">` : `<span class="capa capa-tipo capa-single hero-single-capa" aria-hidden="true"><span>${esc(s[0])}</span></span>`}</a>
  </div></section>`;
}
function heroHTML() {
  const sg = DEST_SINGLE(); if (sg) return heroSingle(sg);
  const a = DEST(), pub = ALB.filter(x => x.status === 'publicado');
  const horas = Math.round(PLAY.reduce((s, id) => s + (tid(id).seg || 0), 0) / 3600);
  const cfg = VIVO.config || {};
  const ehPA = a.slug === 'parabolas';
  const lead = txt(cfg.texto) || (ehPA ? 'Doze canções inspiradas nas histórias contadas por Jesus: terra, caminho, queda, perdão, vigília e colheita. Ouça e leia o Caderno da Obra, faixa a faixa.' : (a.desc || a.sub || (a.coletanea && COL[a.coletanea] ? COL[a.coletanea].desc : 'Um álbum de Lidomar.')));
  const meta = ehPA ? 'Lidomar · 16 de março de 2026 · 49 min' : `Lidomar · ${a.ano || ''} · ${a.faixas.length} faixas · ${min(totalSeg(a))}`;
  return `<section class="hero" style="${cores(a)}"><div class="hero-in">
   <div class="hero-txt">
    <span class="rot">Lidomar · ${pub.length} álbuns · ${PLAY.length} faixas · ${horas} horas de música</span>
    <h1>${esc(txt(cfg.titulo) || (a.tituloTr && a.tituloTr[(window.I18N && I18N.lang) || 'pt']) || a.titulo)}</h1>
    <p class="lead">${esc(lead)}</p>
    <div class="hero-acoes">
     <span class="metal-lbl">${metal(68, `data-play-album="${a.slug}"`, 'Ouvir o álbum')}Ouvir o álbum</span>
     ${ehPA ? `<a class="btn contorno" href="#parabolas-apresentacao">${icon('book')}Abrir o caderno</a>` : `<a class="btn contorno" href="${linkA(a)}">${icon('disc')}Ver o álbum</a>`}
    </div>
    <p class="hero-meta">${esc(meta)}</p>
    ${VIVO.adm ? `<button class="btn adm-btn" data-adm-destaque>${icon('edit')}Trocar destaque</button>` : ''}
   </div>
   <a class="hero-capa" href="${linkA(a)}" aria-label="Abrir o álbum ${esc(nomeA(a))}"><img src="${capaX(a, 720)}" srcset="${capaX(a, 320)} 320w, ${capaX(a, 720)} 720w" sizes="(max-width:860px) 90vw, 520px" alt="Capa do álbum ${esc(nomeA(a))}, de Lidomar" width="720" height="720"></a>
  </div></section>`;
}
function reHero() { const b = $('#heroBox'); if (b) { const x = b.querySelector('.vit-trilho'), sl = x ? x.scrollLeft : 0; b.innerHTML = vitrine(); ui(); const y = b.querySelector('.vit-trilho'); if (y) y.scrollLeft = sl; vitPontos(); } }
/* ---------------- Vitrine: destaque + faixa do dia + playlists (fileira deslizante) ---------------- */
function vitDestaque() {
  const sg = DEST_SINGLE(), cfg = destFixo() || {};
  if (sg) { const [s0, i] = sg, A = SG[i];
    return `<article class="vit-card vit-dest" style="--h:${[32, 18, 205, 140, 350, 260][i % 6]}"><a class="vit-capa" href="#a-${A.slug}">${A.capaUrl ? `<img src="${esc(A.capaUrl)}" alt="Capa de ${esc(s0[0])}">` : `<span class="capa capa-tipo capa-single" aria-hidden="true"><span>${esc(s0[0])}</span></span>`}</a>
     <div class="vit-txt"><div class="vit-cab"><span class="rot">Destaque · Single</span><h1>${esc(txt(cfg.titulo) || s0[0])}</h1></div><p class="lead">${esc(trC(txt(cfg.texto) || 'Novo single de Lidomar.'))}</p>
     <div class="hero-acoes">${A.status === 'publicado' ? `<span class="metal-lbl">${metal(48, `data-play-album="${A.slug}"`, 'Ouvir o single')}Ouvir</span>` : '<span class="selo-grande">Em breve</span>'}<a class="btn contorno" href="#a-${A.slug}">${icon('disc')}Ver o single</a></div>
     ${VIVO.adm ? `<button class="btn adm-btn" data-adm-destaque>${icon('edit')}Trocar destaque</button>` : ''}</div></article>`; }
  const a = DEST(), ehPA = a.slug === 'parabolas';
  const lead = txt(cfg.texto) || (ehPA ? 'Doze canções inspiradas nas histórias contadas por Jesus. Ouça e leia o Caderno da Obra, faixa a faixa.' : (a.desc || a.sub || (a.coletanea && COL[a.coletanea] ? COL[a.coletanea].desc : 'Um álbum de Lidomar.')));
  return `<article class="vit-card vit-dest" style="${cores(a)}"><a class="vit-capa" href="${linkA(a)}" aria-label="Abrir ${esc(nomeA(a))}"><img src="${capaX(a, 720)}" alt="Capa de ${esc(nomeA(a))}"></a>
   <div class="vit-txt"><div class="vit-cab"><span class="rot">Destaque${a.coletanea ? ' · ' + esc(COL[a.coletanea].titulo) : ''}</span><h1>${esc(txt(cfg.titulo) || (a.tituloTr && a.tituloTr[(window.I18N && I18N.lang) || 'pt']) || a.titulo)}</h1></div><p class="lead">${esc(lead)}</p>
    <div class="hero-acoes"><span class="metal-lbl">${metal(48, `data-play-album="${a.slug}"`, 'Ouvir o álbum')}Ouvir</span>${ehPA ? `<a class="btn contorno" href="#parabolas-apresentacao">${icon('book')}Caderno</a>` : `<a class="btn contorno" href="${linkA(a)}">${icon('disc')}Ver o álbum</a>`}</div>
    <p class="hero-meta">Lidomar · ${a.ano || ''} · ${a.faixas.length} faixas · ${min(totalSeg(a))}</p>
    ${VIVO.adm ? `<button class="btn adm-btn" data-adm-destaque>${icon('edit')}Trocar destaque</button>` : ''}</div></article>`;
}
let SORTE = null;
const sorteia = () => { const L = PLAY.filter(id => tocavel(tid(id))); SORTE = L[Math.floor(Math.random() * L.length)]; return SORTE; };
function vitDia() {
  const d = tid(SORTE || sorteia());
  return `<article class="vit-card vit-dia"><a class="vit-capa" href="${linkT(d)}"><img src="${art(d, 540)}" alt="Arte de ${esc(d.title)}"></a>
   <div class="vit-txt"><div class="vit-cab"><span class="rot">Música sorteada para você</span><h2>${esc(d.title)}</h2></div><p class="orig">do álbum <a href="${linkA(d.a)}">${esc(nomeA(d.a))}</a></p>
    <div class="fdia-acoes">${metal(44, `data-play-sorte="${esc(d.id)}"`, 'Tocar a música sorteada')}${infoBtn(d.id)}${likeBtn(d.id)}<button class="ic-btn" data-sortear aria-label="Sortear outra música">${icon('shuffle')}</button></div><p class="aviso">Uma nova música a cada vez que você abre o site</p></div></article>`;
}
function vitPlaylist(pl) {
  const ids = plIds(pl), seg = ids.reduce((s, id) => s + (tid(id).seg || 0), 0);
  return `<article class="vit-card vit-pl"><a class="vit-capa" href="#p-${esc(pl.slug)}" aria-label="Abrir a playlist ${esc(pl.titulo)}">${pl.img ? `<img src="${esc(pl.img)}" alt="">` : '<span class="capa capa-tipo"></span>'}</a>
   <div class="vit-txt"><div class="vit-cab"><span class="rot">Playlist · ${ids.length} faixas · ${min(seg)}</span><h2><a href="#p-${esc(pl.slug)}">${esc(pl.titulo)}</a></h2></div><p class="pl-desc">${esc(pl.desc || '')}</p>
    <div class="fdia-acoes">${ids.length ? metal(44, `data-play-pl="${esc(pl.slug)}"`, 'Tocar a playlist ' + pl.titulo) : ''}<a class="btn contorno" href="#p-${esc(pl.slug)}">Abrir</a></div></div></article>`;
}
function vitrine() {
  const pls = PLS();
  return `<section class="vitrine"><div class="vit-trilho" tabindex="0" aria-label="Destaques e playlists">${vitDestaque()}${(() => { const v = pls.map(vitPlaylist), m = Math.min(v.length, 2); v.splice(m, 0, vitDia()); return v.join(''); })()}${VIVO.adm && CF ? `<article class="vit-card vit-novo"><button class="btn contorno" data-pl-novo>${icon('plus')}Nova playlist</button></article>` : ''}</div>
   <div class="vit-nav"><button class="ic-btn" data-vit="-1" aria-label="Anterior">‹</button><div class="vit-pontos" id="vitPontos"></div><button class="ic-btn" data-vit="1" aria-label="Próximo">›</button></div></section>`;
}
function vitPontos() {
  const t = $('.vit-trilho'), p = $('#vitPontos'); if (!t || !p) return;
  const cs = [...t.children], i = cs.findIndex(c => c.offsetLeft + c.offsetWidth / 2 >= t.scrollLeft + 10);
  p.innerHTML = cs.map((c, k) => `<span class="${k === Math.max(0, i) ? 'on' : ''}"></span>`).join('');
}
document.addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('vit-trilho')) vitPontos(); }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-vit]'); if (!b) return; const t = $('.vit-trilho'); if (!t) return; const c = t.children[0]; t.scrollBy({ left: (+b.dataset.vit) * (c ? c.offsetWidth + 16 : 300), behavior: 'smooth' }); });
addEventListener('keydown', e => { const t = document.activeElement; if (!t || !t.classList || !t.classList.contains('vit-trilho')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const c = t.children[0]; t.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * (c ? c.offsetWidth + 16 : 300), behavior: 'smooth' }); } });

/* ---------------- Playlists ---------------- */
const PLS = () => (VIVO.playlists || D.playlists || []).filter(p => p && p.slug);
const plIds = pl => (pl.faixas || []).filter(id => tocavel(tid(id)));
const plBy = slug => PLS().find(p => p.slug === slug);
function playlistPg(slug) {
  const pl = plBy(slug); if (!pl) return home();
  const ids = plIds(pl), seg = ids.reduce((s, id) => s + (tid(id).seg || 0), 0), adm = VIVO.adm && CF;
  return `<div class="alb-topo plist-topo">${ids.length ? `<div class="alb-share-top"><button class="ic-btn" data-share-pl="${esc(slug)}" aria-label="Compartilhar a playlist">${icon('share')}</button></div>` : ''}<div class="alb-cab">
    ${pl.img ? `<img class="alb-capa" src="${esc(pl.img)}" alt="" width="236" height="236">` : '<span class="alb-capa capa capa-tipo"></span>'}
    <a class="alb-col" href="#inicio">Playlist</a>
    <h1 id="albTit">${esc(pl.titulo)}</h1>
    <p class="alb-linha">${ids.length} faixas · ${min(seg)}</p>
    ${ids.length ? ctlLinha('p:' + slug, metal(68, `data-play-pl="${esc(slug)}"`, 'Tocar a playlist')) : ''}
    ${ids.length ? `<div class="alb-cad-linha"><button class="ic-btn like" data-cur-pl="${esc(slug)}" aria-pressed="false" aria-label="Curtir todas as faixas">${icon('heart')}</button>${offBtn('p:' + slug)}</div>` : ''}
   </div></div>
   ${ids.length ? `<div class="compacto" id="compacto"><b>${esc(pl.titulo)}</b>${metal(44, `data-play-pl="${esc(slug)}"`, 'Tocar a playlist')}</div>` : ''}
   ${pl.desc ? `<p class="alb-desc">${esc(trC(pl.desc))}</p>` : ''}
   ${adm ? `<div class="wrap adm-zona">${admPlaylist(pl)}</div>` : ''}
   ${(D.plSobre || {})[pl.slug] ? `<details class="pl-sobre"><summary>Sobre a playlist</summary><article class="cap">${cxBlocos(D.plSobre[pl.slug])}</article></details>` : ''}
   <ol class="lista">${(adm ? pl.faixas.map(tid).filter(Boolean) : ids.map(tid)).map((t, k) => linhaT(t, { sub: nomeA(t.a) }).replace('</span></li>', adm ? `<button class="ic-btn" data-pl-mov="${k}:-1" aria-label="Subir">↑</button><button class="ic-btn" data-pl-mov="${k}:1" aria-label="Descer">↓</button><button class="ic-btn" data-pl-tira="${k}" aria-label="Tirar da playlist">${icon('x')}</button></span></li>` : '</span></li>')).join('')}</ol>
   ${!ids.length ? '<p class="fx-info" style="text-align:center">Esta playlist ainda não tem faixas.</p>' : ''}`;
}
function admPlaylist(pl) {
  return `<div class="adm-barra adm-ns"><span class="rot">Editar playlist</span>
   <div class="ns-form"><div class="ns-capa"><img id="plImg" src="${esc(pl.img || '')}" alt=""><label class="btn contorno">${icon('art')}Trocar imagem<input type="file" accept="image/*" hidden data-pl-img></label></div>
    <div class="ns-campos"><label>Título<input id="plTit" type="text" maxlength="80" value="${esc(pl.titulo)}"></label><label>Descrição<textarea id="plDesc" rows="3" maxlength="400">${esc(pl.desc || '')}</textarea></label>
     <label>Adicionar faixas<input id="plBusca" type="search" placeholder="Busque pelo nome da faixa ou do álbum"></label><ol class="fx-lista" id="plRes"></ol>
     <div class="ord-acoes"><button class="btn cheio" data-pl-salva="${esc(pl.slug)}">Salvar playlist</button><button class="btn contorno" data-pl-exclui="${esc(pl.slug)}">${icon('trash')}Excluir playlist</button></div></div></div>
   <span class="adm-status" id="admStatus" role="status"></span></div>`;
}
const copiaPls = () => JSON.parse(JSON.stringify(PLS()));
async function salvaPls(L, msg) { VIVO.playlists = L; await VIVO.db.doc('site/playlists').set({ lista: L }); toast(msg || 'Playlist salva'); }
let plImgNova = null;
main.addEventListener('input', e => {
  if (!e.target.matches('#plBusca')) return;
  const q = normT(e.target.value); if (q.length < 2) { $('#plRes').innerHTML = ''; return; }
  const pl = plBy(decodeURIComponent(location.hash.slice(3))), ja = new Set(pl ? pl.faixas : []), r = [];
  for (const a of ALB) { if (a.status !== 'publicado') continue; const na = normT(a.titulo); for (const t of a.faixas) if (tocavel(t) && !ja.has(t.id) && (normT(t.title).includes(q) || na.includes(q))) { r.push(t); if (r.length >= 30) break; } if (r.length >= 30) break; }
  $('#plRes').innerHTML = r.map(t => `<li><button class="ic-btn" data-pl-add="${esc(t.id)}" aria-label="Adicionar">${icon('plus')}</button> <b>${esc(t.title)}</b> <small>${esc(nomeA(t.a))}</small></li>`).join('') || '<li><small>Nada encontrado.</small></li>';
});
main.addEventListener('change', async e => { const i = e.target.closest('[data-pl-img]'); if (!i || !i.files[0]) return; plImgNova = i.files[0]; $('#plImg').src = URL.createObjectURL(plImgNova); });
document.addEventListener('click', async e => {
  if (!VIVO.adm || !main.contains(e.target)) return;
  const slug = decodeURIComponent(location.hash.slice(3));
  const add = e.target.closest('[data-pl-add]'), mov = e.target.closest('[data-pl-mov]'), tira = e.target.closest('[data-pl-tira]');
  if (add || mov || tira) {
    e.preventDefault(); e.stopPropagation();
    const L = copiaPls(), pl = L.find(p => p.slug === slug); if (!pl) return;
    if (add) { pl.faixas.push(add.dataset.plAdd); add.closest('li').remove(); }
    if (mov) { const [k, d] = mov.dataset.plMov.split(':').map(Number), j = k + d; if (j < 0 || j >= pl.faixas.length) return; [pl.faixas[k], pl.faixas[j]] = [pl.faixas[j], pl.faixas[k]]; }
    if (tira) pl.faixas.splice(+tira.dataset.plTira, 1);
    VIVO.playlists = L; try { await VIVO.db.doc('site/playlists').set({ lista: L }); } catch (err) { status('Não foi possível salvar: ' + err.message); }
    if (!add) { const y = scrollY; rota(); scrollTo(0, y); } else status(`Adicionada. A playlist tem ${pl.faixas.length} faixas.`);
    return;
  }
  const sv = e.target.closest('[data-pl-salva]');
  if (sv) {
    const L = copiaPls(), pl = L.find(p => p.slug === sv.dataset.plSalva); if (!pl) return; sv.disabled = true;
    try {
      if (plImgNova) { status('Enviando a imagem…'); const A = await VIVO.assets.upload(await reduz(plImgNova, 900)); pl.img = '/_blob/' + A.id; plImgNova = null; }
      pl.titulo = $('#plTit').value.trim() || pl.titulo; pl.desc = $('#plDesc').value.trim();
      await salvaPls(L); const y = scrollY; rota(); scrollTo(0, y);
    } catch (err) { status('Não foi possível salvar: ' + err.message); sv.disabled = false; }
    return;
  }
  const ex = e.target.closest('[data-pl-exclui]');
  if (ex) { const L = copiaPls().filter(p => p.slug !== ex.dataset.plExclui); if (!confirm('Excluir esta playlist?')) return; try { await salvaPls(L, 'Playlist excluída'); location.hash = '#inicio'; } catch (err) { status('Não foi possível excluir: ' + err.message); } return; }
  const nv = e.target.closest('[data-pl-novo]');
  if (nv) { const L = copiaPls(), sl = 'pl-' + Date.now().toString(36); L.push({ slug: sl, titulo: 'Nova playlist', desc: '', img: '', faixas: [] }); try { await salvaPls(L, 'Playlist criada'); location.hash = '#p-' + sl; } catch (err) { toast('Não foi possível criar: ' + err.message); } }
});

/* ---- Página Artes (20/12/2026): seções no mesmo desenho de Música e Literatura — carrossel de até 10 miniaturas
   quadradas e "Ver tudo" abrindo a seção (#artes/<id>[/<filtro>]); obras literárias por livro; capas vêm do catálogo.
   Seções sem imagens ficam escondidas do público (aparecem só para o administrador, para receber as imagens). ---- */
let filtroArte = 'Todas', filtroSub = 'Todas', editando = false, artVis = null;
const ART_SEC = [
  { id: 'obras-literarias', tit: 'Artes das Obras Literárias', est: 'Obras Literárias' },
  { id: 'ilustracoes', tit: 'Ilustrações dos Álbuns', est: 'Ilustração' },
  { id: 'capas', tit: 'Capas', capas: true },
  { id: 'texturas', tit: 'Texturas', alt: 'Matéria 3D', est: 'Matéria 3D' },
  { id: 'floripa', tit: 'Floripa', est: 'Floripa' },
  { id: 'objetos-3d', tit: 'Objetos e Esculturas 3D', est: 'Objetos e Esculturas 3D' },
  { id: 'logotipia', tit: 'Logotipia', est: 'Logotipia' },
  { id: 'sagrado', tit: 'Sagrado', est: 'Sagrado' },
  { id: 'evolucoes', tit: 'Evoluções', est: 'Evoluções' },
  { id: 'paineis', tit: 'Painéis e Retábulos', est: 'Painéis e Retábulos' }
];
const slugA = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function artSecs() {
  const fixos = ART_SEC.map(s => s.est).filter(Boolean);
  return [...ART_SEC, ...(GAL().estilos || []).filter(e => e && e !== 'Capa' && !fixos.includes(e)).map(e => ({ id: slugA(e), tit: e, est: e }))];
}
const secDe = id => artSecs().find(s => s.id === id);
const subArte = it => txt(it.sub) || (BY[it.album] ? nomeA(BY[it.album]) : '');
// itens da seção: { src, thumb, titulo, sub, desc, album, livro, gi } — gi = posição na galeria (painel); -1 nas capas
function artLista(sec) {
  if (sec.capas) {
    const hd = new Set(D.galeria.hd || []), L = [];
    ALB.filter(a => capaA(a)).forEach(a => { const b = a.capa ? a.capa.split('/').pop() : ''; L.push({ src: b && hd.has(b) ? a.capa + '-1200.webp' : capaX(a, 720), thumb: capaX(a, 320), titulo: nomeA(a), sub: 'Álbuns', album: a.slug, gi: -1 }); });
    SG.filter(a => a.capaUrl).forEach(a => L.push({ src: a.capaUrl, thumb: a.capaThumb || a.capaUrl, titulo: trT(a.titulo), sub: 'Singles', album: a.slug, gi: -1 }));
    LIVROS.forEach(l => L.push({ src: l.capa, thumb: l.capa, titulo: l.titulo, sub: 'Livros', livro: l.slug, gi: -1 }));
    return L;
  }
  return (GAL().itens || []).map((it, i) => it && it.estilo === sec.est && srcOk(it.src) ? { ...it, titulo: txt(it.titulo), desc: txt(it.desc), sub: subArte(it), thumb: srcOk(it.thumb) ? it.thumb : it.src, gi: i } : null).filter(Boolean);
}
const chaveArte = (sec, it) => sec.id === 'obras-literarias' && it.livro ? it.livro : slugA(it.sub);
const artCartao = (it, sec, k) => `<button class="alb-card art-card" data-art="${sec.id}:${k}" aria-label="Ver ${esc(it.titulo)}"><img class="capa" src="${esc(it.thumb)}" alt="${esc(it.titulo)}" loading="lazy" width="320" height="320"><b>${esc(it.titulo)}</b>${it.sub ? `<span>${esc(it.sub)}</span>` : ''}</button>`;
function obrasLivros(L) {
  const m = new Map(); L.forEach(it => { const k = it.livro || slugA(it.sub); if (!m.has(k)) m.set(k, []); m.get(k).push(it); });
  return [...m].slice(0, 10).map(([k, its]) => { const l = LIVROS.find(x => x.slug === k);
    return `<a class="alb-card" href="#artes/obras-literarias/${esc(k)}"><img class="capa" src="${esc(l ? l.capa : its[0].thumb)}" alt="" loading="lazy" width="320" height="320"><b>${esc(its[0].sub)}</b><span>${its.length} ${trS('ilustrações')}</span></a>`; }).join('');
}
const shBtn = k => `<button class="ic-btn pg-sh" data-sh-sec="${esc(k)}" aria-label="Compartilhar">${icon('share')}</button>`;
const pgCab = (rot, tit, k, extra = '') => `<div class="pg-linha"><div><span class="rot">${rot}</span><h1 class="pg-tit">${tit}</h1>${extra}</div>${shBtn(k)}</div>`;
function artes() {
  artVis = null;
  const blocos = artSecs().map(sec => {
    const L = artLista(sec); if (!L.length && !VIVO.adm) return '';
    const fil = sec.id === 'obras-literarias' ? obrasLivros(L) : L.slice(0, 10).map((it, k) => artCartao(it, sec, k)).join('');
    return `<section class="art-sec"><div class="secao-tit"><h2>${esc(sec.tit)}${sec.alt ? `<small class="art-alt">${esc(sec.alt)}</small>` : ''}</h2><a href="#artes/${sec.id}">Ver tudo</a></div>
     ${L.length ? `<div class="fileira">${fil}</div>` : '<p class="vazio">Seção sem imagens: envie pela página da seção.</p>'}</section>`;
  }).join('');
  return `<section class="band"><div class="wrap">${pgCab('Lidomar · Galeria', 'Artes', 'artes')}
   <p class="lit-intro">Ilustrações dos livros e dos álbuns, capas e artes digitais de Lidomar. Toque numa imagem para ver em tamanho grande e baixar.</p>
   ${blocos}</div></section>`;
}
function artesSec(id, f) {
  const sec = secDe(id); if (!sec) return artes();
  if (sec.est) filtroArte = sec.est;
  const L = artLista(sec), subs = [...new Set(L.map(it => it.sub).filter(Boolean))];
  const ok = f && L.some(it => chaveArte(sec, it) === f) ? f : '';
  const V = L.map((it, k) => [it, k]).filter(([it]) => !ok || chaveArte(sec, it) === ok);
  artVis = { sec: sec.id, ks: V.map(x => x[1]) };
  const chips = subs.length > 1 ? `<div class="chips" role="tablist" aria-label="Filtro">${[['', 'Todas'], ...subs.map(s => [chaveArte(sec, L.find(it => it.sub === s)), s])].map(([k, s]) => `<a class="chip-f" role="tab" aria-selected="${k === ok}" href="#artes/${sec.id}${k ? '/' + k : ''}">${esc(s)}</a>`).join('')}</div>` : '';
  const adm = VIVO.adm && sec.est ? `<div class="adm-barra"><span class="rot">Administração</span>
     <button class="btn ${editando ? 'cheio' : 'contorno'}" data-adm-editar>${icon('edit')}${editando ? 'Concluir edição' : 'Editar galeria'}</button>
     ${editando ? `<label class="btn contorno">${icon('plus')}Adicionar imagens<input type="file" accept="image/*" multiple hidden data-adm-upload></label><button class="btn contorno" data-adm-estilos>Estilos</button>` : ''}
     <span class="adm-status" id="admStatus" role="status"></span></div>` : '';
  const grade = editando && sec.est ? `<div class="galeria" id="galeria">${V.map(([it]) => arteCard(GAL().itens[it.gi], it.gi)).join('')}</div>`
    : `<div class="alb-grade">${V.map(([it, k]) => artCartao(it, sec, k)).join('')}</div>`;
  return `<section class="band"><div class="wrap">${pgCab('Lidomar · Artes', esc(sec.tit), 'artes/' + sec.id, sec.alt ? `<p class="art-alt2">${esc(sec.alt)}</p>` : '')}
   ${chips}${adm}${V.length ? grade : '<p class="vazio">As imagens desta seção chegam em breve.</p>'}</div></section>`;
}
const rotArte = it => esc(txt(it.estilo)) + (txt(it.sub) ? ' · ' + esc(it.sub) : '');
function arteCard(it, i) {
  const th = srcOk(it.thumb) ? it.thumb : it.src;
  return `<figure class="arte" data-arte="${i}">
   <button class="arte-img" data-ver="${i}" aria-label="Editar ${esc(txt(it.titulo))}"><img src="${esc(th)}" alt="${esc(txt(it.titulo))}" loading="lazy"></button>
   <figcaption><b>${esc(txt(it.titulo))}</b><span>${rotArte(it)}</span></figcaption>
   <div class="arte-adm"><button class="ic-btn" data-mover="${i}:-1" aria-label="Mover para trás">${icon('back')}</button><button class="ic-btn" data-editar="${i}" aria-label="Editar">${icon('edit')}</button><button class="ic-btn" data-apagar="${i}" aria-label="Remover">${icon('trash')}</button><button class="ic-btn vira" data-mover="${i}:1" aria-label="Mover para frente">${icon('back')}</button></div>
  </figure>`;
}
function reArtes() { const h = decodeURIComponent(location.hash.slice(1)); if (h === 'artes' || h.startsWith('artes/')) { const y = scrollY, [, id, f] = h.split('/'); main.innerHTML = voltarBar(h) + (id ? artesSec(id, f) : artes()); scrollTo(0, y); ui(); } }

/* Visualizador (lightbox) com botão Baixar */
let lbL = [], lbI = -1;
const arqArte = it => { const m = String(it.src).match(/\.(webp|jpe?g|png)(?:\?|$)/i); return 'lidomar-' + (slugA(it.titulo) || 'arte') + '.' + (m ? m[1].toLowerCase().replace('jpeg', 'jpg') : 'webp'); };
/* Artes Digitais na página inicial (21/12/2026): até 20 artes de Ilustrações dos Álbuns, Texturas (Matéria 3D)
   e Painéis e Retábulos, em ordem aleatória que troca todo dia às 05:00 (horário de Brasília). */
function diaArtes() {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() - 5 * 3600e3)); }
  catch (e) { return new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10); }
}
function artDigitais() {
  const L = ['ilustracoes', 'texturas', 'paineis'].flatMap(id => { const sc = secDe(id); return sc ? artLista(sc) : []; });
  let h = 2166136261; for (const c of 'artes-' + diaArtes()) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  return L.slice(0, 20);
}
function abreArte(secId, k) {
  if (secId === 'digitais') { lbL = artDigitais(); return abreLB(k); }
  const sec = secDe(secId); if (!sec) return;
  const L = artLista(sec), ks = artVis && artVis.sec === secId ? artVis.ks : L.map((_, i) => i);
  lbL = ks.map(i => L[i]).filter(Boolean); const j = ks.indexOf(k); abreLB(j < 0 ? 0 : j);
}
function abreLB(i) {
  const it = lbL[i]; if (!it) return; lbI = i;
  let lb = $('#lb');
  if (!lb) { lb = document.createElement('div'); lb.id = 'lb'; lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); document.body.appendChild(lb);
    lb.addEventListener('click', e => { const dl = e.target.closest('[download]'); if (dl) { e.preventDefault(); return baixaArte(dl); } if (e.target === lb || e.target.closest('[data-lb-x]')) return fechaLB(); const n = e.target.closest('[data-lb-n]'); if (n) navLB(+n.dataset.lbN); }); }
  const a = BY[it.album], l = it.livro ? LIVROS.find(x => x.slug === it.livro) : null;
  const ref = a ? ` · <a href="${linkA(a)}">${esc(nomeA(a))}</a>` : l ? ` · <a href="${esc(l.url)}">${trS('Ler o livro')}</a>` : '';
  const um = lbL.length > 1;
  lb.innerHTML = `<div class="lb-top"><button class="voltar-pill" data-lb-x>${icon('back')}<span>Voltar</span></button><a class="voltar-pill lb-dl" href="${esc(it.src)}" download="${esc(arqArte(it))}">${icon('dl')}<span>Baixar</span></a></div>
   ${um ? `<button class="lb-nav esq" data-lb-n="-1" aria-label="Anterior">${icon('back')}</button>` : ''}
   <figure><img src="${esc(it.src)}" alt="${esc(it.titulo)}"><figcaption><b>${esc(it.titulo)}</b><span>${esc(it.sub || '')}${ref}</span>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}</figcaption></figure>
   ${um ? `<button class="lb-nav dir" data-lb-n="1" aria-label="Próxima">${icon('back')}</button>` : ''}
   <button class="voltar-pill lb-fecha" data-lb-x>${icon('back')}<span>Voltar</span></button>`;
  if (!lb.classList.contains('on')) { lb.classList.add('on'); history.pushState({ lb: 1 }, ''); }
  document.documentElement.classList.add('trava');
}
/* Baixar sem sair do site (20/12/2026): converte para JPG e usa a folha de compartilhar do celular
   ("Salvar Imagem" no iPhone); no computador baixa direto. Se algo falhar, abre a imagem em outra aba. */
async function baixaArte(a) {
  const src = a.getAttribute('href'), nome = (a.getAttribute('download') || 'lidomar-arte').replace(/\.(webp|png|jpe?g)$/i, '') + '.jpg';
  if (a.dataset.ocupado) return; a.dataset.ocupado = 1; a.classList.add('ocupado');
  try {
    const bl = await (await fetch(src)).blob(), bmp = await createImageBitmap(bl);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0);
    const jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)), f = new File([jpg], nome, { type: 'image/jpeg' });
    const toque = matchMedia('(pointer:coarse)').matches;
    if (toque && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: nome }); } catch (e) {} }
    else { const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
  } catch (e) { window.open(src, '_blank', 'noopener'); }
  finally { delete a.dataset.ocupado; a.classList.remove('ocupado'); }
}
function navLB(d) { if (lbL.length < 2) return; abreLB((lbI + d + lbL.length) % lbL.length); }
function fechaLB(viaPop) { const lb = $('#lb'); if (!lb || !lb.classList.contains('on')) return; lb.classList.remove('on'); document.documentElement.classList.remove('trava'); if (!viaPop) history.back(); }
addEventListener('popstate', () => fechaLB(true));
addEventListener('keydown', e => { const lb = $('#lb'); if (!lb || !lb.classList.contains('on')) return; if (e.key === 'Escape') fechaLB(); if (e.key === 'ArrowRight') navLB(1); if (e.key === 'ArrowLeft') navLB(-1); });

/* Compartilhar as seções (Artes, Música, Literatura, Playlists): link com prévia própria (?s=) */
const SEC_SH = { artes: ['Artes · Lidomar', 'Ilustrações dos livros e dos álbuns, capas e artes digitais de Lidomar.'], musica: ['Música · Lidomar', 'Álbuns e singles de Lidomar para ouvir no site.'], literatura: ['Literatura · Lidomar', 'Livros digitais ilustrados de Lidomar, com narração e as músicas dos álbuns.'], playlists: ['Playlists · Lidomar', 'Playlists de Lidomar para ouvir no site, com a música do dia.'] };
async function compSec(k) {
  const sec = k.startsWith('artes/') ? secDe(k.split('/')[1]) : null, base = SEC_SH[k] || SEC_SH.artes;
  const tit = sec ? `${trS(sec.tit)} · Lidomar` : trS(base[0]), tx = sec ? trS(SEC_SH.artes[1]) : trS(base[1]);
  const url = `${location.origin}/?s=${encodeURIComponent(sec ? 'artes-' + sec.id : k)}`;
  try { if (navigator.share) { await navigator.share({ title: tit, text: tx, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const t = `${tit} — ${tx} ${url}`; try { await navigator.clipboard.writeText(t); } catch (e) {}
  window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-sh-sec]'); if (!b) return; e.preventDefault(); compSec(b.dataset.shSec); });

/* Cliques de Artes e admin */
main.addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-col-exp]'))) { e.preventDefault(); return colExpande(b.dataset.colExp); }
  if ((b = q('[data-tudo]'))) { const f = $('#' + b.dataset.tudo), on = f.classList.toggle('tudo'); b.textContent = on ? 'Mostrar menos' : 'Mostrar tudo'; b.setAttribute('aria-expanded', on); return; }
  if ((b = q('[data-estilo]'))) { filtroArte = b.dataset.estilo; filtroSub = 'Todas'; return reArtes(); }
  if ((b = q('[data-sub]'))) { filtroSub = b.dataset.sub; $$('[data-sub]').forEach(x => x.setAttribute('aria-selected', x === b)); $('#galeria').innerHTML = artesGrade(); return; }
  if ((b = q('[data-art]'))) { const [sid, k] = b.dataset.art.split(':'); return abreArte(sid, +k); }
  if ((b = q('[data-ver]')) && editando) return editaItem(+b.dataset.ver);
  if (!VIVO.adm) return;
  if (q('[data-adm-destaque]')) return editaDestaque();
  if (q('[data-adm-editar]')) { editando = !editando; return reArtes(); }
  if (q('[data-adm-estilos]')) return editaEstilos();
  if ((b = q('[data-editar]'))) return editaItem(+b.dataset.editar);
  if ((b = q('[data-apagar]'))) { const g = copiaGal(), it = g.itens[+b.dataset.apagar]; if (!it || !confirm(`Remover "${txt(it.titulo)}" da galeria?`)) return; g.itens.splice(+b.dataset.apagar, 1); return salvaGal(g); }
  if ((b = q('[data-mover]'))) { const [i, d] = b.dataset.mover.split(':').map(Number), g = copiaGal(), j2 = i + d; if (j2 < 0 || j2 >= g.itens.length) return; [g.itens[i], g.itens[j2]] = [g.itens[j2], g.itens[i]]; return salvaGal(g); }
});
main.addEventListener('change', e => { const f = e.target.closest('[data-adm-upload]'); if (f && VIVO.adm) enviaImagens([...f.files]); });

const copiaGal = () => JSON.parse(JSON.stringify(GAL()));
function status(m) { const s = $('#admStatus'); if (s) s.textContent = m; else if (m) toast(m); }
function salvaGal(g) {
  VIVO.galeria = g; reArtes(); status('Salvando…');
  VIVO.salvando = VIVO.salvando.then(() => VIVO.db.doc('site/galeria').set(g)).then(() => status('Salvo'), err => { status(err && err.code === 'quota_exceeded' ? 'Espaço da galeria esgotado.' : 'Não foi possível salvar. Tente de novo.'); });
  return VIVO.salvando;
}
function salvaCfg(c) {
  VIVO.config = c; reHero();
  VIVO.salvando = VIVO.salvando.then(() => VIVO.db.doc('site/config').set(c)).then(() => toast(c._msg || 'Destaque atualizado'), () => toast('Não foi possível salvar.'));
}
async function reduz(file, max = 1800) {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/webp', 0.88));
  } catch (e) { return file; }
}
async function enviaImagens(files) {
  if (!VIVO.assets) { status('Envio de imagens indisponível nesta visualização.'); return; }
  const g = copiaGal(), est = filtroArte !== 'Todas' ? filtroArte : (g.estilos[0] || 'Ilustração');
  if (!g.estilos.includes(est)) g.estilos.push(est);
  let n = 0;
  for (const f of files) {
    if (!/^image\//.test(f.type)) continue;
    status(`Enviando ${++n} de ${files.length}…`);
    try {
      const big = await reduz(f, 1800), small = await reduz(f, 640);
      const A = await VIVO.assets.upload(big), B = await VIVO.assets.upload(small);
      g.itens.unshift({ id: 'u' + Date.now().toString(36) + n, src: '/_blob/' + A.id, thumb: '/_blob/' + B.id, asset: A.id, assetThumb: B.id, titulo: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), estilo: est, album: '', desc: '' });
    } catch (err) { status('Falha ao enviar ' + f.name); }
  }
  await salvaGal(g);
}

/* Diálogos de administração */
function dialogo(titulo, corpo, aoSalvar) {
  let d = $('#admDlg'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'admDlg'; d.className = 'adm-dlg';
  d.innerHTML = `<form method="dialog"><h2>${esc(titulo)}</h2>${corpo}<div class="adm-acoes"><button class="btn contorno" value="cancel">Cancelar</button><button class="btn cheio" value="ok">Salvar</button></div></form>`;
  document.body.appendChild(d);
  d.addEventListener('close', () => { if (d.returnValue === 'ok') aoSalvar(d); d.remove(); });
  d.showModal();
}
const optAlb = sel => `<option value="">Nenhum</option>` + ALB.map(a => `<option value="${a.slug}"${a.slug === sel ? ' selected' : ''}>${esc(nomeA(a))}</option>`).join('');
function editaItem(i) {
  const g = copiaGal(), it = g.itens[i]; if (!it) return;
  dialogo('Editar imagem', `<img class="adm-prev" src="${esc(srcOk(it.thumb) ? it.thumb : it.src)}" alt="">
   <label>Título<input name="titulo" value="${esc(txt(it.titulo))}" maxlength="120"></label>
   <label>Estilo<input name="estilo" list="admEst" value="${esc(txt(it.estilo))}" maxlength="40"><datalist id="admEst">${g.estilos.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
   <label>Álbum relacionado<select name="album">${optAlb(it.album)}</select></label>
   <label>Descrição<textarea name="desc" rows="3" maxlength="600">${esc(txt(it.desc))}</textarea></label>`, d => {
    const f = d.querySelector('form');
    it.titulo = f.titulo.value.trim(); it.estilo = f.estilo.value.trim() || 'Sem estilo'; it.album = f.album.value; it.desc = f.desc.value.trim();
    if (!g.estilos.includes(it.estilo)) g.estilos.push(it.estilo);
    salvaGal(g);
  });
}
function editaEstilos() {
  const g = copiaGal();
  dialogo('Estilos da galeria', `<p class="adm-nota">Um estilo por linha, na ordem em que aparecem. Renomear aqui atualiza as imagens; apagar uma linha move as imagens para o primeiro estilo.</p>
   <textarea name="lista" rows="8">${esc(g.estilos.join('\n'))}</textarea>`, d => {
    const novos = d.querySelector('form').lista.value.split('\n').map(s => s.trim()).filter(Boolean).filter((s, k, a) => a.indexOf(s) === k);
    if (!novos.length) return;
    const ant = g.estilos;
    g.itens.forEach(it => { const k = ant.indexOf(it.estilo); if (novos.includes(it.estilo)) return; it.estilo = (k >= 0 && k < novos.length && novos.length === ant.length) ? novos[k] : novos[0]; });
    g.estilos = novos; salvaGal(g);
  });
}
function editaDestaque() {
  const c = Object.assign({}, VIVO.config || {}), atual = c.modo !== 'fixo' ? 'auto' : c.tipo === 'single' ? 's:' + c.single : 'a:' + DEST().slug;
  const itens = [['auto', 'Aleatório do dia', 'Um álbum diferente a cada dia, às 9h', ''], ...ALB.filter(x => x.status === 'publicado').map(x => ['a:' + x.slug, nomeA(x), x.coletanea ? 'Álbum · ' + COL[x.coletanea].titulo : 'Álbum', capaA(x, 320)]),
    ...D.singles.map(s => ['s:' + s[0], s[0], 'Single', ''])];
  dialogo('Destaque da capa', `<label>Buscar álbum ou single<input type="search" name="busca" placeholder="Digite parte do nome" autocomplete="off" enterkeyhint="search"></label>
   <input type="hidden" name="escolha" value="${esc(atual)}">
   <div class="dest-lista" role="listbox" aria-label="Resultados"></div>
   <label>Título (opcional)<input name="titulo" value="${esc(txt(c.titulo))}" maxlength="80" placeholder="Usa o nome do álbum ou single"></label>
   <label>Texto (opcional)<textarea name="texto" rows="3" maxlength="400" placeholder="Usa a descrição">${esc(txt(c.texto))}</textarea></label>`, d => {
    const f = d.querySelector('form'), v = f.escolha.value;
    const base = { titulo: f.titulo.value.trim(), texto: f.texto.value.trim() };
    salvaCfg(v === 'auto' ? Object.assign(c, { modo: 'auto', titulo: '', texto: '' }) : v.startsWith('s:') ? Object.assign(c, base, { modo: 'fixo', tipo: 'single', single: v.slice(2), album: '' }) : Object.assign(c, base, { modo: 'fixo', tipo: 'album', album: v.slice(2) }));
  });
  const dlg = $('#admDlg'), f = dlg.querySelector('form'), lista = dlg.querySelector('.dest-lista');
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const desenha = () => {
    const q = norm(f.busca.value.trim());
    const r = itens.filter(x => !q || norm(x[1] + ' ' + x[2]).includes(q)).slice(0, 40);
    lista.innerHTML = r.map(x => `<button type="button" role="option" class="dest-it" data-v="${esc(x[0])}" aria-selected="${x[0] === f.escolha.value}">${x[3] ? `<img src="${esc(x[3])}" alt="">` : `<span class="dest-sg">${x[0] === 'auto' ? '⚄' : '♪'}</span>`}<span><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span></button>`).join('') || '<p class="adm-nota">Nada encontrado.</p>';
  };
  lista.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; f.escolha.value = b.dataset.v; lista.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-selected', x === b)); });
  f.busca.addEventListener('input', desenha);
  f.busca.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const b = lista.querySelector('[data-v]'); if (b) b.click(); } });
  desenha();
}

/* Leitura das meta tags ID3 do MP3 (título, ano, comentário e letra) */
async function lerID3(file) {
  const cab = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  if (cab[0] !== 0x49 || cab[1] !== 0x44 || cab[2] !== 0x33) return {};
  const ver = cab[3], tam = (cab[6] << 21) | (cab[7] << 14) | (cab[8] << 7) | cab[9];
  const b = new Uint8Array(await file.slice(10, 10 + Math.min(tam, 12_000_000)).arrayBuffer());
  const dec = (enc, u8) => {
    try {
      if (enc === 0) return new TextDecoder('latin1').decode(u8);
      if (enc === 1) return new TextDecoder(u8[0] === 0xFE ? 'utf-16be' : 'utf-16le').decode(u8[0] === 0xFF || u8[0] === 0xFE ? u8.subarray(2) : u8);
      if (enc === 2) return new TextDecoder('utf-16be').decode(u8);
      return new TextDecoder('utf-8').decode(u8);
    } catch (e) { return ''; }
  };
  const fimTexto = (u8, i, enc) => { if (enc === 1 || enc === 2) { for (; i + 1 < u8.length; i += 2) if (!u8[i] && !u8[i + 1]) return i; return u8.length; } for (; i < u8.length; i++) if (!u8[i]) return i; return u8.length; };
  const r = {}; let p = 0;
  while (p + 10 <= b.length) {
    const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]); if (!/^[A-Z0-9]{4}$/.test(id)) break;
    const n = ver === 4 ? ((b[p + 4] << 21) | (b[p + 5] << 14) | (b[p + 6] << 7) | b[p + 7]) : ((b[p + 4] << 24) | (b[p + 5] << 16) | (b[p + 6] << 8) | b[p + 7]) >>> 0;
    const d = b.subarray(p + 10, p + 10 + n); p += 10 + n; if (!n) continue;
    const enc = d[0];
    if (id === 'TIT2') r.titulo = dec(enc, d.subarray(1)).replace(/\0+$/, '');
    else if (id === 'TALB') r.album = dec(enc, d.subarray(1)).replace(/\0+$/, '');
    else if (id === 'TRCK') r.faixa = parseInt(dec(enc, d.subarray(1)), 10) || 0;
    else if (id === 'APIC' && !r.capa) {
      let i = 1; while (i < d.length && d[i]) i++; const mime = new TextDecoder('latin1').decode(d.subarray(1, i)) || 'image/jpeg';
      const z = fimTexto(d, i + 2, enc), ini = z + (enc === 1 || enc === 2 ? 2 : 1);
      if (ini < d.length) r.capa = new Blob([d.slice(ini)], { type: /png/i.test(mime) ? 'image/png' : 'image/jpeg' });
    }
    else if (id === 'TYER' || id === 'TDRC') r.ano = dec(enc, d.subarray(1)).slice(0, 4);
    else if (id === 'COMM' || id === 'USLT') {
      const z = fimTexto(d, 4, enc), ini = z + (enc === 1 || enc === 2 ? 2 : 1);
      const txt = dec(enc, d.subarray(ini)).replace(/\0+$/, '').trim();
      if (id === 'USLT' && txt) r.letra = r.letra || txt; else if (txt && !r.comentario) r.comentario = txt;
    }
  }
  return r;
}
function limpaComentario(s) {
  // tira a linha "Álbum | Artista | Data" e o aviso de direitos, deixando a descrição
  return String(s).replace(/©[^.\n]*\.?\s*(all rights reserved|todos os direitos reservados)\.?/gi, '').split(/\n\s*\n/).map(x => x.trim()).filter(x => x && !/\|\s*Artista:/i.test(x) && !/todos os direitos|all rights reserved/i.test(x)).join('\n\n').slice(0, 1200);
}

/* Área do dono: o db só liga quando ele entra (o visitante não vê pedido de login) */
/* Hospedagem própria (lidomar.art na Cloudflare; lidomar.me redireciona): dados e arquivos pelo /api, login pelo Cloudflare Access */
const CF = document.documentElement.dataset.backend === 'cf' || /(^|\.)lidomar\.(art|me)$|\.pages\.dev$/.test(location.hostname) || (location.port === '8788');
if (!CF) docsOk = true; else docsT = setTimeout(docsProntos, 6000);
const cfDoc = nome => ({
  set: v => fetch('/api/admin/doc/' + nome, { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) }).then(r => { if (!r.ok) throw new Error(r.status); }),
  onSnapshot: (cb, err) => { fetch('/api/doc/' + nome, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(v => cb({ exists: v != null, data: () => v }), err || (() => {})); return () => {}; }
});
const CFDB = { doc: p => cfDoc(String(p).split('/').pop()) };
const tipoDe = b => b.type && b.type !== 'application/octet-stream' ? (b.type === 'audio/mp3' ? 'audio/mpeg' : b.type) : /\.mp3$/i.test(b.name || '') ? 'audio/mpeg' : /\.png$/i.test(b.name || '') ? 'image/png' : /\.jpe?g$/i.test(b.name || '') ? 'image/jpeg' : /\.webp$/i.test(b.name || '') ? 'image/webp' : 'audio/mpeg';
const CFASSETS = { upload: async b => { const r = await fetch('/api/admin/upload', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': tipoDe(b) }, body: b }); if (!r.ok) { let m = ''; try { m = (await r.json()).erro; } catch (e) {} throw new Error(r.status === 401 ? 'sessão expirada, entre de novo em lidomar.art/admin' : (m || 'erro ' + r.status)); } return r.json(); } };
function aplicaDocs(db) {
  db.doc('site/galeria').onSnapshot(s => { const v = s.exists ? s.data() : null; if (v && Array.isArray(v.itens) && Array.isArray(v.estilos)) { const ids = new Set(v.itens.map(it => it && it.id)), novos = (D.galeria.itens || []).filter(it => it.id && !ids.has(it.id)); if (novos.length) { const e0 = D.galeria.estilos[0]; v.itens = [...novos.filter(it => it.estilo === e0), ...v.itens, ...novos.filter(it => it.estilo !== e0)]; D.galeria.estilos.forEach(e => { if (!v.estilos.includes(e)) v.estilos.push(e); }); if (novos.some(it => it.estilo === e0)) v.estilos = [e0, ...v.estilos.filter(e => e !== e0)]; } VIVO.galeria = v; if (!$('#admDlg')) reArtes(); } }, () => {});
  db.doc('site/config').onSnapshot(s => { VIVO.config = s.exists ? s.data() : null; aplicaOrdem(VIVO.config && VIVO.config.ordem); reHero(); reAlbum(); }, () => {});
  db.doc('site/albuns').onSnapshot(s => { const v = s.exists ? s.data() : null; if (v && typeof v === 'object') { VIVO.albuns = v; aplicaAlbuns(v); reAlbum(); } docsProntos(); }, () => docsProntos());
  db.doc('site/playlists').onSnapshot(s => { const v = s.exists ? s.data() : null; if (v && Array.isArray(v.lista)) { VIVO.playlists = v.lista; reHero(); if (/^p-/.test(location.hash.slice(1))) reAlbum(); } }, () => {});
  db.doc('site/singles').onSnapshot(s => { const v = s.exists ? s.data() : null; VIVO.singles = v && typeof v.lista === 'object' ? v.lista : null; if (VIVO.singles) Object.keys(VIVO.singles).forEach(k => { if (VIVO.singles[k] && VIVO.singles[k].novo) garanteSingle(k); }); const inf = infoSg(); SG.forEach((a, i) => singleSet(i, inf[a.titulo])); reAlbum(); }, () => {});
}
async function ligaAdminCF(pedido) {
  try {
    const r = await fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' });
    const me = r.ok ? await r.json() : null;
    if (!me || !me.admin) { if (pedido) toast('Entre pelo endereço lidomar.art/admin'); return; }
    VIVO.db = CFDB; VIVO.assets = CFASSETS; VIVO.adm = true; store.set('lidoAdm', true);
    reHero(); reArtes(); reAlbum(); admMenu();
    if (pedido) toast('Modo de administração ligado');
  } catch (e) { if (pedido) toast('Não foi possível entrar agora.'); }
}
async function ligaAdmin(pedido) {
  if (CF) return ligaAdminCF(pedido);
  const cl = window.claude; if (!cl || !cl.use) { if (pedido) toast('A administração abre dentro do Claude.'); return; }
  try {
    const user = await cl.use('user');
    const dono = !!(user && (await user.isOwner()));
    if (!dono) { store.set('lidoAdm', false); if (pedido) toast('Área restrita ao dono do site.'); return; }
    const db = await cl.use('db'); VIVO.db = db;
    if (!db) { if (pedido) toast('Entre na sua conta do Claude para administrar.'); return; }
    VIVO.adm = true; store.set('lidoAdm', true);
    VIVO.assets = await cl.use('assets');
    aplicaDocs(db);
    reHero(); reArtes(); reSingle(); admMenu();
    if (pedido) toast('Modo de administração ligado');
  } catch (e) { if (pedido) toast('Não foi possível entrar agora.'); }
}
function reSingle() { const h = decodeURIComponent(location.hash.slice(1)); if (/^a-single-/.test(h) && !$('#admDlg')) { const y = scrollY; rota(); scrollTo(0, y); } }
function admMenu() {
  const b = $('#rodAdm'); if (b) { const r = VIVO.adm ? 'Administração ligada' : 'Entrar (administração)'; b.title = r; b.setAttribute('aria-label', r); b.classList.toggle('on', VIVO.adm); }
  const ins = $('#menuTopo [data-instalar]'); if (ins && VIVO.adm && !$('#mtMetr')) ins.insertAdjacentHTML('afterend', `<a id="mtMetr" href="#metricas">${icon('star')}<span>Métricas de audição</span></a>`);
}
/* ---- Métricas de audição (só o dono): por faixa e por ouvinte anônimo ---- */
let METR = null;
function metricasPg() {
  if (!VIVO.adm) return `<div class="wrap"><p class="alb-desc">Área do dono do site. Entre por lidomar.art/admin.</p></div>`;
  if (!METR) {
    fetch('/api/admin/metricas', { credentials: 'same-origin', cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => { METR = d || { faixas: {} }; if (location.hash === '#metricas') rota(); }).catch(() => {});
    return `<div class="wrap"><h1>Métricas de audição</h1><p class="alb-desc">Carregando…</p></div>`;
  }
  const F = Object.entries(METR.faixas || {}).map(([id, m]) => ({ id, t: tid(id), ...m, ou: Object.keys(m.ouv || {}).length, pct: m.plays && m.dur ? Math.round(100 * m.seg / m.plays / m.dur) : 0 })).filter(x => x.t).sort((a, b) => b.plays - a.plays);
  const tot = F.reduce((s, x) => ({ plays: s.plays + x.plays, min: s.min + x.seg / 60 }), { plays: 0, min: 0 });
  const ouv = {}; F.forEach(x => Object.entries(x.ouv || {}).forEach(([q, v]) => { const o = ouv[q] || (ouv[q] = { n: 0, seg: 0, f: 0, conta: v.conta, ult: 0 }); o.n += v.n; o.seg += v.seg; o.f++; o.ult = Math.max(o.ult, v.ult || 0); }));
  const L = Object.entries(ouv).sort((a, b) => b[1].seg - a[1].seg);
  const dt = ms => ms ? new Date(ms).toLocaleDateString('pt-BR') : '';
  return `<div class="wrap metr"><h1>Métricas de audição</h1>
   <p class="alb-desc">Contadas a partir de 5 s ouvidos. Ouvintes aparecem só por um código anônimo: sem nome nem e-mail.</p>
   <div class="metr-tot"><div><b>${tot.plays}</b><span>audições</span></div><div><b>${Math.round(tot.min)}</b><span>minutos ouvidos</span></div><div><b>${L.length}</b><span>ouvintes</span></div><div><b>${L.filter(x => x[1].conta).length}</b><span>com conta Google</span></div></div>
   <h2>Por faixa</h2>
   <div class="metr-tab"><table><thead><tr><th>Faixa</th><th>Audições</th><th>Ouvintes</th><th>Ouvido em média</th><th>Até o fim</th><th>Min</th></tr></thead><tbody>
   ${F.map(x => `<tr><td><b>${esc(x.t.title)}</b><small>${esc(nomeA(x.t.a))}</small></td><td>${x.plays}</td><td>${x.ou}</td><td>${x.pct}%</td><td>${x.comp}</td><td>${Math.round(x.seg / 60)}</td></tr>`).join('') || '<tr><td colspan="6">Ainda não há audições registradas.</td></tr>'}
   </tbody></table></div>
   <h2>Por ouvinte</h2>
   <div class="metr-tab"><table><thead><tr><th>Ouvinte</th><th>Audições</th><th>Faixas</th><th>Min</th><th>Última vez</th></tr></thead><tbody>
   ${L.slice(0, 200).map(([q, o]) => `<tr><td><b>#${esc(q.slice(2, 8))}</b><small>${o.conta ? 'conta Google' : 'aparelho'}</small></td><td>${o.n}</td><td>${o.f}</td><td>${Math.round(o.seg / 60)}</td><td>${dt(o.ult)}</td></tr>`).join('') || '<tr><td colspan="5">—</td></tr>'}
   </tbody></table></div>
   <button class="btn contorno" data-metr-atual>Atualizar</button></div>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-metr-atual]')) { METR = null; rota(); } });
const MODO_ADMIN = document.documentElement.dataset.admin === '1' || (CF && /^\/admin\/?$/.test(location.pathname));
const ADMIN_URL = CF ? '/admin' : (document.documentElement.dataset.adminUrl || '');
if (CF) aplicaDocs(CFDB);
if (MODO_ADMIN) ligaAdmin(false);
document.addEventListener('click', e => {
  if (!e.target.closest('[data-entrar]')) return;
  e.preventDefault();
  if (MODO_ADMIN) { if (!VIVO.adm) ligaAdmin(true); else toast('Administração já está ligada'); }
  else if (ADMIN_URL) { if (CF) location.href = ADMIN_URL; else window.open(ADMIN_URL, '_blank', 'noopener'); }
});

/* Álbuns novos, edições e exclusões feitos pelo painel (doc site/albuns: { novos: [...], edit: { slug: {...} }, faixas }) */
const okBlob = x => typeof x === 'string' && /^\/_blob\/[\w.-]+$/.test(x);
function montaFaixa(a, f, n) {
  const seg = +f.seg || 0, t = { n, title: String(f.title || 'Faixa ' + n).slice(0, 160), audio: okBlob(f.audio) ? f.audio : '', seg, dur: seg ? fmt(seg) : '', of: 0, pv: seg, completa: okBlob(f.audio) };
  if (typeof f.letra === 'string' && f.letra.trim()) t.ly = letraParaLy(f.letra);
  if (typeof f.desc === 'string' && f.desc.trim()) t.desc = f.desc.slice(0, 1500);
  t.id = a.slug + ':' + n; Object.defineProperty(t, 'a', { value: a }); TR[t.id] = t; return t;
}
function lerMd(txt) {
  const r = { album: {}, faixas: {} }; let alvo = r.album;
  for (const lin of String(txt).replace(/\r/g, '').split('\n')) {
    const h = lin.match(/^\s*##\s*Faixa\s+(\d+)/i); if (h) { alvo = r.faixas[+h[1]] = {}; continue; }
    if (/^\s*#\s*Album/i.test(lin)) { alvo = r.album; continue; }
    const m = lin.match(/^\s*([a-z_]+)\s*:\s*(.*)$/); if (m && m[2].trim()) alvo[m[1]] = m[2].trim();
  }
  return r;
}
function aplicaAlbuns(v) {
  v = v || {};
  for (const x of (Array.isArray(v.novos) ? v.novos : [])) {
    if (!x || !/^n-[\w-]+$/.test(x.slug || '')) continue;
    let a = BY[x.slug];
    if (!a) { a = { slug: x.slug, novo: true, rotulo: 'Álbum', links: [], cores: ['#E6D4B8', '#F3ECE1', '#3A2F24', '#2A221B'], faixas: [] }; BY[a.slug] = a; ALB.push(a); }
    Object.assign(a, { titulo: String(x.titulo || 'Álbum sem título').slice(0, 120), sub: String(x.sub || '').slice(0, 160), desc: String(x.desc || '').slice(0, 1500), ano: +x.ano || 2026, coletanea: x.coletanea && COL[x.coletanea] ? x.coletanea : '' });
    a.capaUrl = okBlob(x.capa) ? x.capa : ''; a.capaThumb = okBlob(x.capaThumb) ? x.capaThumb : a.capaUrl;
    a.faixas = (x.faixas || []).map((f, i) => montaFaixa(a, f, i + 1));
    a.status = a.faixas.some(t => t.audio) ? 'publicado' : 'em-breve'; a.exclusivo = true;
    if (a.coletanea && !COL[a.coletanea].albuns.includes(a.slug)) COL[a.coletanea].albuns.push(a.slug);
  }
  const ed = v.edit || {};
  for (const slug in ed) {
    const a = BY[slug], x = ed[slug]; if (!a || !x) continue;
    if (x.titulo) a.titulo = String(x.titulo).slice(0, 120);
    if (typeof x.sub === 'string') a.sub = x.sub.slice(0, 160);
    if (typeof x.desc === 'string') a.desc = x.desc.slice(0, 1500);
    if (okBlob(x.capa)) { a.capaUrl = x.capa; a.capaThumb = okBlob(x.capaThumb) ? x.capaThumb : x.capa; }
    if (x.faixasDesc) for (const n in x.faixasDesc) { const t = TR[slug + ':' + n]; if (t) t.desc = String(x.faixasDesc[n]).slice(0, 1500); }
    if (x.oculto) { a.oculto = true; const i = ALB.indexOf(a); if (i >= 0) ALB.splice(i, 1); for (const c of D.coletaneas) c.albuns = c.albuns.filter(s => s !== slug); }
  }
  aplicaFaixas(v);
}
/* Faixas completas enviadas pelo painel (doc site/albuns: { faixas: { slug: { n: { audio, seg } } } }) */
function aplicaFaixas(v) {
  const fx = (v && v.faixas) || {};
  for (const slug in fx) for (const n in fx[slug]) {
    const t = TR[slug + ':' + n], x = fx[slug][n];
    if (!t || !x || typeof x.audio !== 'string' || !/^\/_blob\/[\w.-]+$/.test(x.audio)) continue;
    const seg = +x.seg || t.seg || 0;
    Object.assign(t, { audio: x.audio, of: 0, pv: seg, seg, completa: true, dur: seg ? fmt(seg) : t.dur });
  }
}
function reAlbum() { const h = decodeURIComponent(location.hash.slice(1)); if ((/^[ap]-/.test(h) || h === 'discografia' || h === 'inicio' || h === '') && !VIVO.enviando && !$('#admDlg')) { const y = scrollY; rota(); scrollTo(0, y); } }
const normT = x => String(x || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
function casaFaixas(a, files) {
  const plano = [], sobra = [], usadas = new Set();
  const tit = a.faixas.map(t => ({ t, k: normT(t.title), k2: normT(String(t.title).replace(/\s*[(\[].*?[)\]]\s*/g, ' ')) }));
  for (const f of files) {
    const base = f.name.replace(/\.[^.]+$/, ''), semNum = base.replace(/^\s*\d+\s*[-_.)]*\s*/, ''), k = normT(semNum), kb = normT(base);
    let m = tit.find(x => !usadas.has(x.t.n) && (x.k === k || x.k === kb || x.k2 === k));
    if (!m) m = tit.find(x => !usadas.has(x.t.n) && k.length > 5 && (x.k.startsWith(k) || k.startsWith(x.k) || k.startsWith(x.k2)));
    if (!m) { const num = +(base.match(/^\s*(\d+)/) || [])[1]; if (num >= 1 && num <= a.faixas.length && !semNum.trim()) m = tit.find(x => x.t.n === num && !usadas.has(num)); else if (num >= 1 && num <= a.faixas.length) m = tit.find(x => x.t.n === num && !usadas.has(num)); }
    if (m) { usadas.add(m.t.n); plano.push({ t: m.t, f }); } else sobra.push(f);
  }
  plano.sort((x, y) => x.t.n - y.t.n);
  if (a.novo) { let n = a.faixas.length; for (const f of sobra.splice(0)) plano.push({ t: { n: ++n, title: f.name.replace(/\.[^.]+$/, '').replace(/^\s*\d+\s*[-_.)]*\s*/, ''), nova: true }, f }); }
  return { plano, sobra };
}
function admFaixas(a) {
  const tot = a.faixas.length, comp = a.faixas.filter(t => t.completa).length;
  return `<div class="adm-barra adm-faixas"><span class="rot">Subir faixas do álbum · ${comp} de ${tot} completas</span>
   <label class="btn contorno">${icon('plus')}Selecionar MP3<input type="file" accept="audio/mpeg,audio/mp3,.mp3" multiple hidden data-fx-mp3="${esc(a.slug)}"></label>
   <label class="fx-subst"><input type="checkbox" id="fxSubst"> Substituir as que já estão completas</label>
   <span class="adm-status" id="admStatus" role="status">Escolha todos os MP3 da pasta do álbum de uma vez; o painel reconhece cada faixa pelo título ou número.</span>
   <div id="fxPlano" class="fx-plano"></div></div>`;
}
main.addEventListener('change', e => {
  const inp = e.target.closest('[data-fx-mp3]'); if (!inp || !VIVO.adm) return;
  const a = BY[inp.dataset.fxMp3], files = [...inp.files].filter(f => /\.mp3$/i.test(f.name) || /audio\/mp/.test(f.type)); if (!a || !files.length) return;
  const subst = $('#fxSubst') && $('#fxSubst').checked, { plano, sobra } = casaFaixas(a, files);
  const vai = plano.filter(p => subst || !p.t.completa), pula = plano.length - vai.length;
  VIVO.fxPlano = { slug: a.slug, itens: vai };
  $('#fxPlano').innerHTML = `<ol class="fx-lista">${vai.map(p => `<li><b>${nn(p.t.n)}</b> ${esc(p.t.title)} <small>← ${esc(p.f.name)}</small></li>`).join('')}</ol>
    ${pula ? `<p class="fx-info">${pula} faixa(s) já completas foram puladas.</p>` : ''}
    ${sobra.length ? `<p class="fx-info">Não reconheci: ${sobra.map(f => esc(f.name)).join(', ')}</p>` : ''}
    ${vai.length ? `<button class="btn cheio" data-fx-enviar>${icon('plus')}Enviar ${vai.length} faixa${vai.length > 1 ? 's' : ''}</button>` : '<p class="fx-info">Nada novo para enviar.</p>'}`;
  status(`${vai.length} de ${a.faixas.length} faixas prontas para enviar.`);
  inp.value = '';
});
main.addEventListener('click', async e => {
  if (!e.target.closest('[data-fx-enviar]') || !VIVO.adm || !VIVO.fxPlano || VIVO.enviando) return;
  const { slug, itens } = VIVO.fxPlano, bt = e.target.closest('[data-fx-enviar]'); bt.disabled = true;
  VIVO.enviando = true; const sair = ev => { ev.preventDefault(); ev.returnValue = ''; }; addEventListener('beforeunload', sair);
  let ok = 0, falhas = 0;
  for (let i = 0; i < itens.length; i++) {
    const { t, f } = itens[i], pre = `Faixa ${i + 1} de ${itens.length} · ${t.title}: `;
    try {
      status(pre + 'lendo…'); const seg = await duracao(f);
      const leve = await mp3Leve(f, seg, m => status(pre + m.toLowerCase()));
      status(pre + 'enviando…'); const A = await VIVO.assets.upload(leve);
      const doc = JSON.parse(JSON.stringify(VIVO.albuns || {})); doc.faixas = doc.faixas || {}; doc.faixas[slug] = doc.faixas[slug] || {};
      if (t.nova) { const nv = (doc.novos || []).find(x => x.slug === slug); if (nv) { nv.faixas = nv.faixas || []; nv.faixas[t.n - 1] = { title: t.title, audio: '/_blob/' + A.id, seg: Math.round(seg) }; } }
      else doc.faixas[slug][t.n] = { audio: '/_blob/' + A.id, seg: Math.round(seg) };
      await VIVO.db.doc('site/albuns').set(doc); VIVO.albuns = doc; aplicaAlbuns(doc); ok++;
      const li = $('#fxPlano') && $('#fxPlano').querySelectorAll('.fx-lista li')[i]; if (li) li.classList.add('ok');
    } catch (err) { falhas++; const li = $('#fxPlano') && $('#fxPlano').querySelectorAll('.fx-lista li')[i]; if (li) li.classList.add('erro'); }
  }
  removeEventListener('beforeunload', sair); VIVO.enviando = false; VIVO.fxPlano = null;
  reAlbum(); status(`Pronto: ${ok} faixa(s) enviadas${falhas ? `, ${falhas} com erro (tente de novo só essas)` : ''}.`);
});

main.addEventListener('click', e => {
  const b = e.target.closest('[data-sg-novo]'); if (!b || !VIVO.adm) return;
  const tit = ($('#novoSg').value || '').replace(/\s+/g, ' ').trim();
  if (tit.length < 2) { status('Escreva o título do single.'); return; }
  let i = D.singles.findIndex(s => s[0].toLowerCase() === tit.toLowerCase());
  if (i < 0) { const mp = copiaSg(); mp[tit] = Object.assign(mp[tit] || {}, { novo: true }); i = garanteSingle(tit); salvaSg(mp); }
  location.hash = '#a-single-' + i;
});
main.addEventListener('click', e => {
  const b = e.target.closest('[data-sg-excluir]'); if (!b || !VIVO.adm) return;
  const a = SG[+b.dataset.sgExcluir]; if (!a || !confirm(`Excluir o single "${a.titulo}" do site?`)) return;
  const mp = copiaSg(); delete mp[a.titulo]; VIVO.singles = mp; status('Excluindo…');
  VIVO.salvando = VIVO.salvando.then(() => VIVO.db.doc('site/singles').set({ lista: mp })).then(() => { location.hash = '#discografia'; location.reload(); }, () => status('Não foi possível excluir.'));
});

/* Novo single numa tela só: escolhe o MP3, o resto vem das meta tags */
function admNovoSingle() {
  return `<div class="adm-barra adm-ns" id="novo-single"><span class="rot">Novo single</span>
   <label class="btn cheio">${icon('plus')}Escolher o MP3<input type="file" accept="audio/mpeg,audio/mp3,.mp3" hidden data-ns-mp3></label>
   <div class="ns-form" id="nsForm" hidden>
    <div class="ns-capa"><img id="nsCapa" alt=""><label class="btn contorno">${icon('art')}Trocar capa<input type="file" accept="image/*" hidden data-ns-capa></label></div>
    <div class="ns-campos">
     <label>Título<input id="nsTit" type="text" maxlength="120"></label>
     <label>Ano<input id="nsAno" type="number" min="1950" max="2100"></label>
     <label>Descrição<textarea id="nsDesc" rows="3" maxlength="1200"></textarea></label>
     <label>Letra<textarea id="nsLetra" rows="6" maxlength="12000"></textarea></label>
     <button class="btn cheio" data-ns-pub>${icon('plus')}Publicar single</button>
     <progress id="nsProg" max="100" value="0" hidden></progress>
    </div>
   </div>
   <span class="adm-status" id="admStatus" role="status">Escolha o MP3: título, ano, descrição, letra e capa vêm do próprio arquivo. Confira e clique em Publicar.</span></div>`;
}
main.addEventListener('click', e => { if (e.target.closest('[data-ns-ir]')) { e.preventDefault(); const el = $('#novo-single'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
main.addEventListener('change', async e => {
  const m = e.target.closest('[data-ns-mp3]'), c = e.target.closest('[data-ns-capa]'); if ((!m && !c) || !VIVO.adm) return;
  const f = (m || c).files[0]; if (!f) return;
  if (c) { VIVO.ns = VIVO.ns || {}; VIVO.ns.capa = f; $('#nsCapa').src = URL.createObjectURL(f); return; }
  status('Lendo o MP3…');
  const tg = await lerID3(f).catch(() => ({})), seg = await duracao(f);
  VIVO.ns = { mp3: f, seg, capa: tg.capa || null };
  $('#nsForm').hidden = false;
  $('#nsTit').value = (tg.titulo || f.name.replace(/\.[^.]+$/, '')).trim();
  $('#nsAno').value = +tg.ano || new Date().getFullYear();
  $('#nsDesc').value = tg.comentario ? limpaComentario(tg.comentario) : '';
  $('#nsLetra').value = (tg.letra || '').slice(0, 12000);
  $('#nsCapa').src = tg.capa ? URL.createObjectURL(tg.capa) : '';
  status(`${fmt(seg)} de música${tg.capa ? ', capa encontrada no arquivo' : ', sem capa no arquivo (use Trocar capa)'}. Confira e publique.`);
});
main.addEventListener('click', async e => {
  if (!e.target.closest('[data-ns-pub]') || !VIVO.adm || !VIVO.ns || !VIVO.ns.mp3 || VIVO.enviando) return;
  const tit = $('#nsTit').value.replace(/\s+/g, ' ').trim(); if (tit.length < 2) { status('Escreva o título.'); return; }
  const bt = e.target.closest('[data-ns-pub]'), pr = $('#nsProg'), passo = (v, m) => { pr.hidden = false; pr.value = v; status(m); };
  bt.disabled = true; VIVO.enviando = true;
  try {
    const x = { novo: true, ano: +$('#nsAno').value || undefined, desc: $('#nsDesc').value.trim(), letra: $('#nsLetra').value.trim() };
    if (VIVO.ns.capa) { passo(10, 'Preparando a capa…'); const big = await reduz(VIVO.ns.capa, 1200), small = await reduz(VIVO.ns.capa, 400); passo(20, 'Enviando a capa…'); const A = await VIVO.assets.upload(big), B = await VIVO.assets.upload(small); x.capa = '/_blob/' + A.id; x.capaThumb = '/_blob/' + B.id; }
    passo(30, 'Convertendo o MP3…'); const leve = await mp3Leve(VIVO.ns.mp3, VIVO.ns.seg, m => passo(50, m));
    passo(70, 'Enviando o MP3…'); const M = await VIVO.assets.upload(leve); x.audio = '/_blob/' + M.id; x.seg = Math.round(VIVO.ns.seg);
    passo(90, 'Salvando…');
    const mp = copiaSg(); mp[tit] = Object.assign(mp[tit] || {}, x);
    const i = garanteSingle(tit); VIVO.singles = mp; singleSet(i, mp[tit]);
    await VIVO.db.doc('site/singles').set({ lista: mp });
    passo(100, 'Publicado!'); VIVO.enviando = false; VIVO.ns = null; location.hash = '#a-single-' + i;
  } catch (err) { erroPainel('novo single', err); status('Não foi possível publicar: ' + ((err && err.message) || err) + '. Tente de novo.'); bt.disabled = false; VIVO.enviando = false; }
});

/* Organizar a ordem de coletâneas, álbuns e singles */
function ordLista(id, titulo, itens) {
  return `<div class="ord-sec"><h3>${titulo}</h3><ol class="ord-lista" data-ord="${id}">${itens.map(([k, nome]) => `<li data-k="${esc(k)}" draggable="true"><span class="ord-alca" aria-hidden="true">⠿</span><span>${esc(nome)}</span><button class="ic-btn" data-ord-topo aria-label="Mover para o topo">⤒</button><button class="ic-btn" data-ord-sobe aria-label="Subir">↑</button><button class="ic-btn" data-ord-desce aria-label="Descer">↓</button></li>`).join('')}</ol></div>`;
}
main.addEventListener('click', e => {
  if (!VIVO.adm) return;
  if (e.target.closest('[data-ord-abre]')) {
    const box = $('#ordPainel'), foco = e.target.closest('[data-ord-abre]').dataset.ordFoco; if (box.innerHTML && !foco) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="adm-barra ord-painel">
      ${ordLista('col', 'Coletâneas', D.coletaneas.map(c => [c.slug, c.titulo]))}
      ${ordLista('alb', 'Álbuns', ALB.filter(a => !a.coletanea).map(a => [a.slug, nomeA(a)]))}
      ${ordLista('sg', 'Singles', sgIdx().map(i => [D.singles[i][0], D.singles[i][0]]))}
      ${(() => { const oc = Object.keys((VIVO.albuns && VIVO.albuns.edit) || {}).filter(k => VIVO.albuns.edit[k].oculto && BY[k]); return oc.length ? `<div class="ord-sec"><h3>Álbuns excluídos</h3><ol class="ord-lista">${oc.map(k => `<li><span>${esc(BY[k].titulo)}</span><button class="btn contorno" data-restaura="${esc(k)}">Restaurar</button></li>`).join('')}</ol></div>` : ''; })()}
      <div class="ord-acoes"><button class="btn cheio" data-ord-salva>Salvar a ordem</button><button class="btn contorno" data-ord-abre>Fechar</button></div></div>`;
    if (foco) { const l = box.querySelector(`[data-ord="${foco}"]`); if (l) l.closest('.ord-sec').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    return;
  }
  const rs = e.target.closest('[data-restaura]');
  if (rs) { const d = JSON.parse(JSON.stringify(VIVO.albuns || {})); if (d.edit && d.edit[rs.dataset.restaura]) delete d.edit[rs.dataset.restaura].oculto; status('Restaurando…'); VIVO.db.doc('site/albuns').set(d).then(() => location.reload(), () => toast('Não foi possível restaurar.')); return; }
  const tp = e.target.closest('[data-ord-topo]'); if (tp) { const li = tp.closest('li'); li.parentNode.prepend(li); return; }
  const up = e.target.closest('[data-ord-sobe]'), dn = e.target.closest('[data-ord-desce]');
  if (up || dn) { const li = (up || dn).closest('li'); if (up && li.previousElementSibling) li.parentNode.insertBefore(li, li.previousElementSibling); if (dn && li.nextElementSibling) li.parentNode.insertBefore(li.nextElementSibling, li); return; }
  if (e.target.closest('[data-ord-salva]')) {
    const ler = id => [...document.querySelectorAll(`[data-ord="${id}"] li`)].map(li => li.dataset.k);
    const o = { col: ler('col'), alb: ler('alb'), sg: ler('sg') };
    const c = Object.assign({}, VIVO.config || {}, { ordem: o }); if (!c.tipo) Object.assign(c, D.destaque);
    aplicaOrdem(o); c._msg = 'Ordem salva'; salvaCfg(c); delete c._msg; $('#ordPainel').innerHTML = ''; reAlbum();
  }
});

let ordArr = null;
main.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('.ord-lista li'); if (li) { ordArr = li; li.classList.add('arr'); e.dataTransfer.effectAllowed = 'move'; } });
main.addEventListener('dragover', e => { const li = e.target.closest && e.target.closest('.ord-lista li'); if (!ordArr || !li || li === ordArr || li.parentNode !== ordArr.parentNode) return; e.preventDefault(); const r = li.getBoundingClientRect(); li.parentNode.insertBefore(ordArr, e.clientY > r.top + r.height / 2 ? li.nextSibling : li); });
main.addEventListener('dragend', () => { if (ordArr) ordArr.classList.remove('arr'); ordArr = null; });

/* Importar o .md de metadados (mesmo formato do Crítico Musical IA): comentário do álbum e de cada faixa */
main.addEventListener('change', async e => {
  const inp = e.target.closest('[data-md]'); if (!inp || !VIVO.adm || !inp.files[0]) return;
  const a = BY[inp.dataset.md], md = lerMd(await inp.files[0].text()), d = docAlb(), aviso = [];
  const fx = {}; let n = 0;
  for (const k in md.faixas) { const f = md.faixas[k], t = TR[a.slug + ':' + k]; if (!t) { aviso.push(`faixa ${k} não existe no álbum`); continue; } if (f.titulo && normT(f.titulo) !== normT(t.title)) aviso.push(`faixa ${k}: "${f.titulo}" ≠ "${t.title}"`); if (f.comentario) { fx[k] = f.comentario; n++; } }
  if (a.novo) { const nv = d.novos.find(y => y.slug === a.slug); if (nv) { for (const k in fx) if (nv.faixas[k - 1]) nv.faixas[k - 1].desc = fx[k]; if (md.album.comentario) nv.desc = md.album.comentario; } }
  else { const x = d.edit[a.slug] = d.edit[a.slug] || {}; x.faixasDesc = Object.assign(x.faixasDesc || {}, fx); if (md.album.comentario) x.desc = md.album.comentario; }
  inp.value = '';
  try { status('Salvando os metadados…'); await salvaAlb(d); reAlbum(); toast(`${n} faixa(s) com descrição${md.album.comentario ? ' e descrição do álbum' : ''}`); if (aviso.length) setTimeout(() => status('Conferência: ' + aviso.slice(0, 5).join('; ') + (aviso.length > 5 ? '…' : '')), 400); }
  catch (err) { status('Não foi possível salvar: ' + err.message); }
});

/* Migração: faixas inteiras que ainda moram no GitHub vão para a Cloudflare (R2), para liberar espaço no Git */
function pendGit() {
  const fx = ((VIVO.albuns || {}).faixas) || {}, L = [];
  for (const a of D.albuns) for (const t of a.faixas) if (/^audio\/f\//.test(t.audio || '') && !(fx[a.slug] && fx[a.slug][t.n])) L.push({ tipo: 'f', slug: a.slug, n: t.n, url: t.audio, seg: Math.round(t.seg || 0), nome: t.title });
  const inf = D.singlesInfo || {}, doc = VIVO.singles || {};
  for (const k in inf) if (/^audio\//.test(inf[k].audio || '') && !(doc[k] && /^\/_blob\//.test(doc[k].audio || ''))) L.push({ tipo: 's', titulo: k, url: inf[k].audio, seg: inf[k].seg, nome: k });
  return L;
}
main.addEventListener('click', async e => {
  const bt = e.target.closest('[data-migra]'); if (!bt || !VIVO.adm || VIVO.enviando) return;
  bt.disabled = true; VIVO.enviando = true; const sair = ev => { ev.preventDefault(); ev.returnValue = ''; }; addEventListener('beforeunload', sair);
  const L = pendGit(), d = docAlb(); let ok = 0, falhas = 0; const sg = JSON.parse(JSON.stringify(VIVO.singles || {}));
  for (let i = 0; i < L.length; i++) {
    const x = L[i]; status(`Levando ${i + 1} de ${L.length} · ${x.nome}`);
    try {
      const b = await fetch('/' + x.url, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); });
      const A = await VIVO.assets.upload(new Blob([b], { type: 'audio/mpeg' }));
      if (x.tipo === 'f') { d.faixas[x.slug] = d.faixas[x.slug] || {}; d.faixas[x.slug][x.n] = { audio: '/_blob/' + A.id, seg: x.seg }; }
      else { sg[x.titulo] = Object.assign(sg[x.titulo] || {}, { audio: '/_blob/' + A.id, seg: x.seg }); delete sg[x.titulo].novo; }
      ok++; if (ok % 10 === 0) await VIVO.db.doc('site/albuns').set(d);
    } catch (err) { falhas++; erroPainel('migração ' + x.url, err); }
  }
  try { await VIVO.db.doc('site/albuns').set(d); VIVO.albuns = d; if (Object.keys(sg).length) { await VIVO.db.doc('site/singles').set({ lista: sg }); VIVO.singles = sg; } aplicaAlbuns(d); } catch (err) { falhas++; }
  removeEventListener('beforeunload', sair); VIVO.enviando = false;
  status(`Pronto: ${ok} faixas levadas para a Cloudflare${falhas ? `, ${falhas} com erro (clique de novo para tentar só essas)` : '. Pode avisar o Claude para liberar o espaço no GitHub.'}`);
  bt.disabled = false;
});

/* Álbuns: novo, editar, excluir */
const docAlb = () => { const d = JSON.parse(JSON.stringify(VIVO.albuns || {})); d.novos = d.novos || []; d.edit = d.edit || {}; d.faixas = d.faixas || {}; return d; };
async function salvaAlb(d) { await VIVO.db.doc('site/albuns').set(d); VIVO.albuns = d; aplicaAlbuns(d); }
const colOpts = sel => `<option value="">Sem coletânea</option>` + D.coletaneas.map(c => `<option value="${esc(c.slug)}"${c.slug === sel ? ' selected' : ''}>${esc(c.titulo)}</option>`).join('');
function admAlbum(a) {
  return `<div class="adm-barra adm-alb"><span class="rot">Administração do álbum</span>
   <button class="btn contorno" data-ae-abre="${esc(a.slug)}">${icon('edit')}Editar título, textos e capa</button>
   <label class="btn contorno">${icon('plus')}Importar metadados (.md)<input type="file" accept=".md,.txt,text/markdown,text/plain" hidden data-md="${esc(a.slug)}"></label>
   <button class="btn contorno" data-ae-excluir="${esc(a.slug)}">${icon('trash')}Excluir álbum</button>
   <div id="aePainel"></div></div>`;
}
function formAlbum(x, novo) {
  return `<div class="ns-form"><div class="ns-capa"><img id="aeCapa" src="${esc(x.capaPrev || '')}" alt=""><label class="btn contorno">${icon('art')}${novo ? 'Escolher capa' : 'Trocar capa'}<input type="file" accept="image/*" hidden data-ae-capa></label></div>
   <div class="ns-campos">
    <label>Título<input id="aeTit" type="text" maxlength="120" value="${esc(x.titulo || '')}"></label>
    <label>Subtítulo<input id="aeSub" type="text" maxlength="160" value="${esc(x.sub || '')}"></label>
    <label>Descrição<textarea id="aeDesc" rows="4" maxlength="1500">${esc(x.desc || '')}</textarea></label>
    ${novo ? `<label>Coletânea<select id="aeCol">${colOpts(x.coletanea || '')}</select></label>
    <label class="btn contorno">${icon('plus')}Escolher os MP3 do álbum<input type="file" accept="audio/mpeg,audio/mp3,.mp3" multiple hidden data-na-mp3></label>
    <ol class="fx-lista" id="naLista"></ol>` : ''}
    <button class="btn cheio" ${novo ? 'data-na-pub' : `data-ae-salva="${esc(x.slug)}"`}>${icon('plus')}${novo ? 'Publicar álbum' : 'Salvar alterações'}</button>
    <progress id="aeProg" max="100" value="0" hidden></progress>
   </div></div>`;
}
main.addEventListener('click', async e => {
  if (!VIVO.adm) return;
  const ab = e.target.closest('[data-ae-abre]');
  if (ab) { const a = BY[ab.dataset.aeAbre], box = $('#aePainel'); if (box.innerHTML) { box.innerHTML = ''; return; } VIVO.ae = { capa: null }; box.innerHTML = formAlbum({ slug: a.slug, titulo: a.titulo, sub: a.sub, desc: a.desc, capaPrev: capaA(a, 720) }, false); return; }
  const na = e.target.closest('[data-na-abre]');
  if (na) { const box = $('#naPainel'); if (box.innerHTML) { box.innerHTML = ''; return; } VIVO.ae = { capa: null, mp3: [] }; box.innerHTML = `<div class="adm-barra adm-ns">${formAlbum({}, true)}<span class="adm-status" id="admStatus" role="status">Escolha a capa e os MP3. A ordem das faixas segue o número da faixa no arquivo; ajuste com as setas.</span></div>`; box.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const ex = e.target.closest('[data-ae-excluir]');
  if (ex) {
    const a = BY[ex.dataset.aeExcluir]; if (!a || !confirm(`Excluir o álbum "${a.titulo}" do site? As faixas deixam de aparecer para os visitantes.`)) return;
    const d = docAlb();
    if (a.novo) d.novos = d.novos.filter(x => x.slug !== a.slug); else d.edit[a.slug] = Object.assign(d.edit[a.slug] || {}, { oculto: true });
    try { status('Excluindo…'); await salvaAlb(d); location.hash = '#discografia'; location.reload(); } catch (err) { status('Não foi possível excluir: ' + err.message); }
    return;
  }
  const sv = e.target.closest('[data-ae-salva]');
  if (sv) {
    const a = BY[sv.dataset.aeSalva], d = docAlb(), x = d.edit[a.slug] = d.edit[a.slug] || {}, pr = $('#aeProg');
    try {
      sv.disabled = true;
      if (VIVO.ae && VIVO.ae.capa) { pr.hidden = false; pr.value = 30; status('Enviando a capa…'); const big = await reduz(VIVO.ae.capa, 1200), small = await reduz(VIVO.ae.capa, 400); const A = await VIVO.assets.upload(big), B = await VIVO.assets.upload(small); x.capa = '/_blob/' + A.id; x.capaThumb = '/_blob/' + B.id; }
      x.titulo = $('#aeTit').value.trim() || a.titulo; x.sub = $('#aeSub').value.trim(); x.desc = $('#aeDesc').value.trim();
      if (a.novo) { const nv = d.novos.find(y => y.slug === a.slug); if (nv) { Object.assign(nv, { titulo: x.titulo, sub: x.sub, desc: x.desc }); if (x.capa) { nv.capa = x.capa; nv.capaThumb = x.capaThumb; } delete d.edit[a.slug]; } }
      pr.hidden = false; pr.value = 90; status('Salvando…'); await salvaAlb(d); pr.value = 100; toast('Álbum atualizado'); VIVO.ae = null; reAlbum();
    } catch (err) { status('Não foi possível salvar: ' + err.message); sv.disabled = false; }
    return;
  }
  const mv = e.target.closest('[data-na-sobe],[data-na-desce]');
  if (mv) { const i = +(mv.dataset.naSobe ?? mv.dataset.naDesce), j = mv.dataset.naSobe != null ? i - 1 : i + 1, L = VIVO.ae.mp3; if (j >= 0 && j < L.length) { [L[i], L[j]] = [L[j], L[i]]; naLista(); } return; }
  const pub = e.target.closest('[data-na-pub]');
  if (pub) {
    const tit = $('#aeTit').value.trim(), L = VIVO.ae.mp3, pr = $('#aeProg'), passo = (v, m) => { pr.hidden = false; pr.value = v; status(m); };
    if (!tit) { status('Escreva o título do álbum.'); return; }
    if (!L.length) { status('Escolha os MP3 do álbum.'); return; }
    pub.disabled = true; VIVO.enviando = true;
    try {
      const slug = 'n-' + (normT(tit).slice(0, 40) || 'album') + '-' + Date.now().toString(36);
      const nv = { slug, titulo: tit, sub: $('#aeSub').value.trim(), desc: $('#aeDesc').value.trim(), ano: new Date().getFullYear(), coletanea: $('#aeCol').value, faixas: [] };
      const capa = VIVO.ae.capa || (L.find(x => x.capa) || {}).capa;
      if (capa) { passo(3, 'Enviando a capa…'); const big = await reduz(capa, 1200), small = await reduz(capa, 400); const A = await VIVO.assets.upload(big), B = await VIVO.assets.upload(small); nv.capa = '/_blob/' + A.id; nv.capaThumb = '/_blob/' + B.id; }
      for (let i = 0; i < L.length; i++) {
        const x = L[i], base = 5 + Math.round(90 * i / L.length), pre = `Faixa ${i + 1} de ${L.length} · ${x.titulo}: `;
        passo(base, pre + 'convertendo…'); const leve = await mp3Leve(x.f, x.seg, m => passo(base, pre + m.toLowerCase()));
        passo(base, pre + 'enviando…'); const M = await VIVO.assets.upload(leve);
        nv.faixas.push({ title: x.titulo, audio: '/_blob/' + M.id, seg: Math.round(x.seg), letra: x.letra || '' });
      }
      passo(97, 'Salvando o álbum…'); const d = docAlb(); d.novos.push(nv); await salvaAlb(d);
      passo(100, 'Publicado!'); VIVO.enviando = false; VIVO.ae = null; location.hash = '#a-' + slug;
    } catch (err) { status('Não foi possível publicar: ' + err.message); pub.disabled = false; VIVO.enviando = false; }
  }
});
function naLista() {
  const L = VIVO.ae.mp3;
  $('#naLista').innerHTML = L.map((x, i) => `<li><b>${nn(i + 1)}</b> <input class="na-tit" data-na-tit="${i}" value="${esc(x.titulo)}"> <small>${fmt(x.seg)}</small> <button class="ic-btn" data-na-sobe="${i}" aria-label="Subir">↑</button><button class="ic-btn" data-na-desce="${i}" aria-label="Descer">↓</button></li>`).join('');
}
main.addEventListener('input', e => { const t = e.target.closest('[data-na-tit]'); if (t && VIVO.ae) VIVO.ae.mp3[+t.dataset.naTit].titulo = t.value; });
main.addEventListener('change', async e => {
  if (!VIVO.adm) return;
  const c = e.target.closest('[data-ae-capa]');
  if (c && c.files[0]) { VIVO.ae = VIVO.ae || {}; VIVO.ae.capa = c.files[0]; $('#aeCapa').src = URL.createObjectURL(c.files[0]); return; }
  const m = e.target.closest('[data-na-mp3]');
  if (m && m.files.length) {
    status('Lendo os MP3…'); const L = [];
    for (const f of m.files) { const tg = await lerID3(f).catch(() => ({})), seg = await duracao(f); L.push({ f, seg, titulo: (tg.titulo || f.name.replace(/\.[^.]+$/, '').replace(/^\s*\d+\s*[-_.)]*\s*/, '')).trim(), num: tg.faixa || +(f.name.match(/^\s*(\d+)/) || [])[1] || 999, letra: tg.letra || '', capa: tg.capa || null, album: tg.album || '' }); }
    L.sort((a, b) => a.num - b.num || a.titulo.localeCompare(b.titulo));
    VIVO.ae.mp3 = L; naLista();
    if (!$('#aeTit').value && L[0].album) $('#aeTit').value = L[0].album;
    if (!VIVO.ae.capa) { const cp = L.find(x => x.capa); if (cp) $('#aeCapa').src = URL.createObjectURL(cp.capa); }
    status(`${L.length} faixas, ${fmt(L.reduce((s, x) => s + x.seg, 0))} no total. Confira os títulos e a ordem e clique em Publicar álbum.`);
  }
});

main.addEventListener('input', e => { const t = e.target.closest('[data-sg-desc],[data-sg-letra]'); if (!t) return; const i = t.dataset.sgDesc ?? t.dataset.sgLetra, b = main.querySelector(`[data-sg-textos="${i}"]`); if (b) { b.disabled = false; b.textContent = 'Salvar textos'; } });
/* Registro de erros do painel: fica em docs/erros no servidor, para diagnóstico */
function erroPainel(onde, err) {
  try { fetch('/api/admin/erro', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ onde, msg: String((err && (err.stack || err.message)) || err).slice(0, 2000), nav: navigator.userAgent, quando: new Date().toISOString() }) }); } catch (e) {}
}
addEventListener('error', ev => { if (VIVO.adm && CF) erroPainel('janela', ev.error || ev.message); });
addEventListener('unhandledrejection', ev => { if (VIVO.adm && CF) erroPainel('promessa', ev.reason); });

/* Edição dos singles: capa e MP3 */
function admSingle(a) {
  const t = a.faixas[0];
  return `<div class="adm-barra adm-single"><span class="rot">Administração do single</span>
   <label class="btn contorno">${icon('art')}${a.capaUrl ? 'Trocar capa' : 'Enviar capa'}<input type="file" accept="image/*" hidden data-sg-capa="${a.single}"></label>
   <label class="btn contorno">${icon('plus')}${t.audio ? 'Trocar MP3' : 'Enviar MP3'}<input type="file" accept="audio/mpeg,audio/mp3,.mp3" hidden data-sg-mp3="${a.single}"></label>
   ${t.audio ? `<button class="btn contorno" data-sg-tira="${a.single}">${icon('trash')}Tirar o MP3 (volta a "em breve")</button>` : ''}
   ${a.capaUrl ? `<button class="btn contorno" data-sg-tiracapa="${a.single}">${icon('trash')}Tirar a capa</button>` : ''}
   ${(copiaSg()[a.titulo] || {}).novo ? `<button class="btn contorno" data-sg-excluir="${a.single}">${icon('trash')}Excluir este single</button>` : ''}
   <span class="adm-status" id="admStatus" role="status"></span>
   <div class="adm-textos">
    <label>Descrição<textarea rows="3" maxlength="1200" data-sg-desc="${a.single}" placeholder="Vem do comentário das meta tags do MP3; pode editar">${esc(a.desc || '')}</textarea></label>
    <label>Letra<textarea rows="8" maxlength="12000" data-sg-letra="${a.single}" placeholder="Vem da letra (USLT) das meta tags do MP3; pode editar">${esc(((infoSg()[a.titulo] || {}).letra) || '')}</textarea></label>
    <button class="btn cheio" data-sg-textos="${a.single}" disabled>Salvar textos</button>
   </div></div>`;
}
const infoSg = () => { const base = D.singlesInfo || {}, doc = VIVO.singles || {}, m = {}; for (const k in base) m[k] = Object.assign({}, base[k]); for (const k in doc) { const x = doc[k] || {}; if (base[k] && x.novo) continue; m[k] = Object.assign({}, base[k] || {}, x);
    // o áudio publicado no site (pasta audio/) vale mais que um áudio antigo guardado no painel: evita faixa muda por arquivo velho ou apagado
    if (base[k] && base[k].audio) for (const c of ['audio', 'seg', 'bpm', 'bpi', 'bpf', 'bi', 'mb', 'fs', 'sync', 'letra']) if (base[k][c] != null) m[k][c] = base[k][c];
  } return m; };
const copiaSg = () => { const m = JSON.parse(JSON.stringify(VIVO.singles || {})); for (const k in m) if ((D.singlesInfo || {})[k] && m[k].novo) delete m[k]; return m; };
function salvaSg(m, fim) {
  VIVO.singles = m; const inf = infoSg(); SG.forEach((a, i) => singleSet(i, inf[a.titulo])); if (!fim) reSingle(); status('Salvando…');
  VIVO.salvando = VIVO.salvando.then(() => VIVO.db.doc('site/singles').set({ lista: m })).then(() => { status('Salvo'); fim && fim(true); }, err => { erroPainel('salvar single', err); status('Não foi possível salvar: ' + ((err && err.message) || err)); fim && fim(false); });
}
/* MP3 acima de 128 kbps é convertido para 96 kbps antes de subir, para o site continuar leve */
async function mp3Leve(f, seg, aviso) {
  try { return await mp3LeveX(f, seg, aviso); }
  catch (e) { if (f.size <= 25 * 1024 * 1024) { aviso && aviso('A conversão não funcionou neste navegador; enviando o MP3 original…'); return f; } throw new Error('O MP3 passa de 25 MB e não deu para converter (' + ((e && e.message) || e) + ').'); }
}
async function mp3LeveX(f, seg, aviso) {
  const kbps = seg ? f.size * 8 / seg / 1000 : 999;
  if (kbps <= 130 && f.size <= 12 * 1024 * 1024) return f;
  aviso && aviso('Convertendo para 128 kbps…');
  const buf = await f.arrayBuffer(), ctx = new OfflineAudioContext(2, 1, 44100), ab = await ctx.decodeAudioData(buf);
  const L = ab.getChannelData(0), R = ab.numberOfChannels > 1 ? ab.getChannelData(1) : null;
  return await new Promise((ok, falha) => {
    const w = new Worker('mp3w.js?v=202701012315');
    w.onmessage = e => { if (e.data.fim) { w.terminate(); ok(e.data.fim); } else if (aviso) aviso('Convertendo para 128 kbps… ' + Math.round(e.data.p * 100) + '%'); };
    w.onerror = er => { w.terminate(); falha(er); };
    w.postMessage({ L, R, rate: ab.sampleRate, kbps: 128 });
  });
}
const duracao = f => new Promise(r => { const x = new Audio(); x.preload = 'metadata'; x.onloadedmetadata = () => { r(x.duration || 0); URL.revokeObjectURL(x.src); }; x.onerror = () => r(0); x.src = URL.createObjectURL(f); });
main.addEventListener('change', async e => {
  if (!VIVO.adm || !VIVO.assets) return;
  const c = e.target.closest('[data-sg-capa]'), m = e.target.closest('[data-sg-mp3]');
  if (!c && !m) return;
  const i = +(c || m).dataset[c ? 'sgCapa' : 'sgMp3'], a = SG[i], f = (c || m).files[0]; if (!f || !a) return;
  try {
    const mp = copiaSg(), x = mp[a.titulo] = mp[a.titulo] || {};
    if (c) { status('Enviando a capa…'); const big = await reduz(f, 1200), small = await reduz(f, 400); const A = await VIVO.assets.upload(big), B = await VIVO.assets.upload(small); x.capa = '/_blob/' + A.id; x.capaThumb = '/_blob/' + B.id; }
    else {
      if (f.size > 80 * 1024 * 1024) { status('O MP3 passa de 80 MB. Exporte em 320 kbps ou menos.'); return; }
      status('Lendo as meta tags…'); const tg = await lerID3(f).catch(() => ({}));
      if (tg.comentario && !x.desc) x.desc = limpaComentario(tg.comentario);
      if (tg.letra && !x.letra) x.letra = tg.letra.slice(0, 12000);
      if (tg.ano && !x.ano) x.ano = +tg.ano || undefined;
      if (tg.capa && !x.capa) { status('Usando a capa do MP3…'); const big = await reduz(tg.capa, 1200), small = await reduz(tg.capa, 400); const A1 = await VIVO.assets.upload(big), B1 = await VIVO.assets.upload(small); x.capa = '/_blob/' + A1.id; x.capaThumb = '/_blob/' + B1.id; }
      const seg = await duracao(f); const leve = await mp3Leve(f, seg, status); status('Enviando o MP3…'); const A = await VIVO.assets.upload(leve); x.audio = '/_blob/' + A.id; x.seg = Math.round(seg);
    }
    salvaSg(mp);
  } catch (err) { erroPainel('MP3/capa do single', err); status('Falha no envio: ' + ((err && err.message) || err) + '. Tente de novo.'); }
});
main.addEventListener('click', e => {
  if (!VIVO.adm) return;
  const sv = e.target.closest('[data-sg-textos]');
  if (sv) { const i = +sv.dataset.sgTextos, a = SG[i], mp = copiaSg(), x = mp[a.titulo] = mp[a.titulo] || {}; x.desc = main.querySelector(`[data-sg-desc="${i}"]`).value.trim(); x.letra = main.querySelector(`[data-sg-letra="${i}"]`).value.trim(); sv.disabled = true; sv.textContent = 'Salvando…'; salvaSg(mp, ok => { sv.textContent = ok ? 'Textos salvos' : 'Salvar textos'; sv.disabled = ok; }); return; }
  const t = e.target.closest('[data-sg-tira],[data-sg-tiracapa]'); if (!t) return;
  const i = +(t.dataset.sgTira ?? t.dataset.sgTiracapa), a = SG[i], mp = copiaSg(), x = mp[a.titulo] || {};
  if (t.dataset.sgTira != null) { if (!confirm('Tirar o MP3 deste single? Ele volta a aparecer como "em breve".')) return; delete x.audio; delete x.seg; }
  else { delete x.capa; delete x.capaThumb; }
  mp[a.titulo] = x; salvaSg(mp);
});

/* ---- Sugestão de instalar ---- */
let promptInst = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInst = e; });
function sugereInstalar(forcar) {
  if (!forcar && (store.get('instOff', false) || matchMedia('(display-mode: standalone)').matches)) return;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && 'ontouchend' in document), android = /Android/.test(ua), cel = ios || android;
  const montar = async () => {
    let desk = null; try { desk = /Electron/i.test(navigator.userAgent) && window.claude && await window.claude.use('desktop'); } catch (e) {}
    const podeDesk = desk && desk.install && (await desk.install.state()) === 'available';
    let corpo, acao = '';
    if (promptInst) { corpo = 'Tenha o Lidomar na tela inicial e ouça com um toque.'; acao = 'Instalar'; }
    else if (podeDesk) { corpo = 'Instale o Lidomar como app no computador, com janela e ícone próprios.'; acao = 'Instalar'; }
    else if (ios) corpo = 'No Safari, toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.';
    else if (android) corpo = 'No menu ⋮ do navegador, toque em <b>Adicionar à tela inicial</b>.';
    else corpo = 'No navegador, use o ícone de instalar na barra de endereço ou o menu ⋮ e <b>Instalar app</b> / <b>Criar atalho</b>.';
    let c = $('#inst'); if (c) c.remove();
    c = document.createElement('aside'); c.id = 'inst'; c.className = 'inst' + (cel ? ' cel' : '');
    c.innerHTML = `<img src="img/musica-play-192.webp" alt="" width="52" height="52"><div><b>Leve o Lidomar com você</b><p>${corpo}</p></div>${acao ? `<button class="btn cheio" data-inst-ok>${acao}</button>` : ''}<button class="ic-btn" data-inst-x aria-label="Agora não">${icon('x')}</button>`;
    document.body.appendChild(c); requestAnimationFrame(() => c.classList.add('on'));
    c.addEventListener('click', async e => {
      if (e.target.closest('[data-inst-x]')) { store.set('instOff', true); c.remove(); }
      if (e.target.closest('[data-inst-ok]')) {
        if (promptInst) { promptInst.prompt(); try { await promptInst.userChoice; } catch (er) {} promptInst = null; }
        else if (podeDesk) { try { await desk.install.request(); } catch (er) {} }
        store.set('instOff', true); c.remove();
      }
    });
  };
  montar();
}
setTimeout(() => sugereInstalar(false), 25000);
document.addEventListener('click', e => { if (e.target.closest('[data-instalar]')) { e.preventDefault(); sugereInstalar(true); } });
// Menu: login com o Google, liga e desliga
document.addEventListener('click', e => {
  if (!e.target.closest('[data-gconta]')) return; e.preventDefault();
  if (CONTA.on) { sairConta().then(gContaMenu); return; }
  location.hash = 'curtidas';
  setTimeout(() => { const c = document.querySelector('.conta-box, #gBtn, .conta'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); entraSozinho(); }, 400);
});

/* ---- Dica ao passar o mouse: mostra a função de cada botão ---- */
{
  const tip = document.createElement('div'); tip.className = 'dica'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  let alvo = null, tmr = 0;
  const rotulo = el => {
    if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }
    const t = el.dataset.tip || el.getAttribute('aria-label') || '';
    const vis = (el.innerText || '').trim();
    return t && (!vis || el.dataset.tip || vis.length < 3) && t !== vis ? t : '';
  };
  const mostra = el => {
    const t = rotulo(el); if (!t) return;
    tip.textContent = t; tip.classList.add('on');
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
    if (y < 6) y = r.bottom + 8;
    x = Math.max(6, Math.min(innerWidth - w - 6, x));
    tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  };
  const esconde = () => { clearTimeout(tmr); tip.classList.remove('on'); alvo = null; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest('button,a,label,[role=button]');
    if (el === alvo) return; esconde(); if (!el) return;
    alvo = el; tmr = setTimeout(() => mostra(el), 350);
  });
  document.addEventListener('pointerout', e => { if (alvo && !alvo.contains(e.relatedTarget)) esconde(); });
  ['pointerdown', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, esconde, true));
}

/* ---- App de computador: ícone de play na barra de tarefas ---- */
(async () => {
  try {
    if (!/Electron/i.test(navigator.userAgent)) return;
    const desk = window.claude && window.claude.use && await window.claude.use('desktop');
    if (!desk || !desk.app || !desk.app.dock) return;
    const img = new Image(); img.src = 'img/musica-play-384.webp'; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 256;
    c.getContext('2d').drawImage(img, 0, 0, 256, 256);
    await desk.app.dock.setIcon(c.toDataURL('image/png'));
  } catch (e) {}
})();

/* ---- Menu do topo ---- */
{
  const btn = $('#menuTop'), box = $('#menuTopo');
  const it = (h, ic, t) => `<a href="${h}">${icon(ic)}<span>${esc(t)}</span></a>`;
  box.innerHTML = `<div class="mt-grupo">${it('#inicio', 'home', 'Início')}${it('#artes', 'art', 'Artes')}${it('#discografia', 'disc', 'Música')}${it('#literatura', 'book', 'Literatura')}${it('#sobre', 'user', 'Sobre')}</div>
   <p class="rot">Destaques</p><div class="mt-grupo">${it('#parabolas', 'book', 'Parábolas · Caderno da Obra')}${D.coletaneas.map(c => it('#c-' + c.slug, 'disc', 'Coletânea ' + c.titulo)).join('')}</div>
   <div class="mt-grupo"><button data-share="site">${icon('share')}<span>Compartilhar o site</span></button><button data-instalar>${icon('install')}<span>Instalar o app</span></button><button class="mt-gconta" data-gconta role="switch" aria-checked="false"><svg class="g-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-7.9z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg><span>Google</span><i class="sw" aria-hidden="true"></i></button></div>   <p class="rot">Fale com Lidomar</p><div class="mt-contato"><a class="mt-c mail" href="mailto:lidomar@me.com"><span class="mt-ic">${icon('mail')}</span><span><b>E-mail</b><small>lidomar@me.com</small></span></a><a class="mt-c wa" href="https://wa.me/5548999820935" target="_blank" rel="noopener"><span class="mt-ic">${icon('wa')}</span><span><b>WhatsApp</b><small>(48) 99982-0935</small></span></a></div>`;
  const fecha = () => { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', e => { e.stopPropagation(); const on = box.hidden; box.hidden = !on; btn.setAttribute('aria-expanded', on); });
  box.addEventListener('click', e => { if (e.target.closest('[data-share="site"]')) { fecha(); abreShare('site'); return; } if (e.target.closest('a,button')) fecha(); });
  document.addEventListener('click', e => { if (!box.hidden && !e.target.closest('#menuTopo')) fecha(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') fecha(); });
  addEventListener('hashchange', fecha);
  gContaMenu();
}
/* ---- Folhear: o Caderno da Obra como livro, dentro do site ----
   As páginas são imagens geradas do PDF (cadernos/folhear/<slug>/NN.webp) e mapa.json traz os links
   de cada página (para o site, para fora ou para outra página do caderno). Efeito de página: StPageFlip (MIT). */
{
  let PF = null, aberto = null;
  const carregaLib = () => window.St ? Promise.resolve() : new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'vendor/page-flip.browser.js'; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
  function fecha(volta) {
    if (!aberto) return;
    try { PF && PF.destroy(); } catch (e) {} PF = null;
    aberto.remove(); aberto = null; document.documentElement.classList.remove('flp-on');
    if (volta && history.state && history.state.folhear) history.back();
  }
  window.addEventListener('popstate', () => fecha(false));
  window.abreFolhear = a => abre(a);
  async function abre(a) {
    if (aberto) return;
    const base = a.folhear.replace(/\/?$/, '/'); const vq = ((a.cadPdf || '').match(/\?v=\d+/) || [''])[0];   // nova versão do PDF = páginas novas, sem cache velho
    const el = document.createElement('div'); el.className = 'flp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Folhear o Caderno da Obra');
    el.style.setProperty('--flp-bg', (a.cores && a.cores[3]) || '#1d1a16'); el.style.setProperty('--flp-ac', (a.cores && a.cores[0]) || '#d9a75c');
    el.innerHTML = `<div class="flp-cab"><b>${esc(a.titulo)}</b><span class="flp-n">…</span><button class="flp-x" aria-label="Fechar">×</button></div>
      <div class="flp-palco"><div class="flp-caixa"><div class="flp-livro"></div></div><p class="flp-carr">Abrindo o caderno…</p></div>
      <div class="flp-pe"><button class="flp-ant" aria-label="Página anterior">‹</button><span>Arraste o canto da página ou use as setas</span><button class="flp-prox" aria-label="Próxima página">›</button></div>`;
    document.body.appendChild(el); aberto = el; document.documentElement.classList.add('flp-on');
    history.pushState({ folhear: a.slug }, '');
    el.querySelector('.flp-x').onclick = () => fecha(true);
    try {
      const [M] = await Promise.all([fetch(base + 'mapa.json' + vq).then(r => r.json()), carregaLib()]);
      if (aberto !== el) return;
      const livro = el.querySelector('.flp-livro');
      const pags = M.pags.map((p, i) => {
        const d = document.createElement('div'); d.className = 'flp-pg';
        d.innerHTML = `<img alt="Página ${i + 1}" data-src="${base}${String(i + 1).padStart(2, '0')}.webp${vq}" draggable="false">` +
          p.l.map(([x, y, w, h, alvo]) => `<a class="flp-l" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" ${alvo.u ? `href="${esc(alvo.u)}"` : `href="#" data-pg="${alvo.p}"`} aria-label="Link"></a>`).join('');
        livro.appendChild(d); return d;
      });
      const mostra = i => { for (let k = Math.max(0, i - 2); k <= Math.min(pags.length - 1, i + 4); k++) { const im = pags[k].querySelector('img'); if (!im.src) im.src = im.dataset.src; } };
      mostra(0);
      const p0 = M.pags[0];
      el.style.setProperty('--flp-r', (p0.w / p0.h).toFixed(4));
      PF = new St.PageFlip(livro, { width: p0.w, height: p0.h, size: 'stretch', minWidth: 240, maxWidth: p0.w, minHeight: 340, maxHeight: p0.h, showCover: true, usePortrait: true, mobileScrollSupport: false, maxShadowOpacity: 0.45, flippingTime: 700 });
      PF.loadFromHTML(pags);
      const conta = () => { const i = PF.getCurrentPageIndex(); el.querySelector('.flp-n').textContent = (i + 1) + ' / ' + M.n; mostra(i); };
      PF.on('flip', () => { conta(); const pa = el.querySelector('.flp-palco'); if (pa) pa.scrollTo({ top: 0, behavior: 'smooth' }); }); PF.on('changeOrientation', conta); conta();
      el.querySelector('.flp-carr').remove();
      el.querySelector('.flp-ant').onclick = () => PF.flipPrev();
      el.querySelector('.flp-prox').onclick = () => PF.flipNext();
      livro.addEventListener('click', e => {
        const l = e.target.closest('.flp-l'); if (!l) return; e.preventDefault(); e.stopPropagation();
        if (l.dataset.pg != null) { const p = +l.dataset.pg; mostra(p); PF.flip(p); return; }
        const u = l.getAttribute('href'), m = u.match(/^https?:\/\/(www\.)?lidomar\.(?:me|art)\/?(#.*)?$/);
        const fx = m && (m[2] || '').match(/^#([a-z]+)-(\d\d)$/), cx = fx && CADS[fx[1]];
        if (cx && cx.faixas && cx.faixas[+fx[2]]) {   // "▶ Ouvir enquanto lê": toca no player do site e a leitura continua aberta
          const id = cx.slug + ':' + (+fx[2]), t = tid(id);
          if (t && tocavel(t)) { tocaOuAlterna(id); return; }
          const A = BY[cx.slug]; toast(A && A.lanca && !lancou(A) ? `${trS('Esta faixa chega em')} ${new Date(A.lanca).toLocaleDateString(I18N_LOC(), { day: 'numeric', month: 'long' })}.` : trS('Esta faixa ainda não está no site.')); return;
        }
        if (m) { fecha(true); setTimeout(() => { location.hash = m[2] || '#inicio'; }, 60); }
        else window.open(u, '_blank', 'noopener');
      }, true);
    } catch (e) { diag('folhear', e); el.querySelector('.flp-palco').innerHTML = '<p class="flp-carr">Não foi possível abrir o caderno agora.</p>'; }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-folhear]'); if (!b) return; const a = ALB.find(x => x.slug === b.dataset.folhear); if (a) abre(a); });
  document.addEventListener('keydown', e => { if (!aberto || !PF) return; if (e.key === 'ArrowRight') PF.flipNext(); else if (e.key === 'ArrowLeft') PF.flipPrev(); else if (e.key === 'Escape') fecha(true); });
}
ouvLiga();
// nomes das faixas no idioma escolhido (o original fica guardado em t.t0)
function aplicaTitulos() { for (const a of [...ALB, ...SG]) for (const t of a.faixas || []) { if (t.t0 == null) t.t0 = t.title; t.title = trT(t.t0); } }
aplicaTitulos();
/* ---- Ouvir off-line: baixar faixas para o app instalado (só com a conta Google) ----
   As faixas ficam no armazenamento do app (sw.js), não como arquivo solto no aparelho. */
const OFFC = 'lido-off';
const offAbs = t => { const u = new URL(t.audio, location.href); return u.origin + u.pathname; };
const offSalva = () => store.set('off', [...OFFS]);
const offIds = q => (q.startsWith('a:') ? ((BY[q.slice(2)] || {}).faixas || []).map(t => t.id)
  : q.startsWith('p:') ? (plBy(q.slice(2)) ? plIds(plBy(q.slice(2))) : [])
  : q === 'cur' ? [...curtidas] : [q.slice(2)]).filter(id => tocavel(tid(id)));
const offTem = ids => ids.length > 0 && ids.every(id => OFFS.has(id));
function offBtn(q) {
  const ids = offIds(q); if (!ids.length || !('caches' in window)) return '';
  const tem = offTem(ids), rot = tem ? 'Baixado para ouvir off-line (toque para tirar)' : 'Baixar para ouvir off-line';
  return `<button class="ic-btn off-btn${tem ? ' on' : ''}" data-off="${esc(q)}" aria-pressed="${tem}" aria-label="${rot}" title="${rot}">${icon(tem ? 'dl-ok' : 'cloud-dl')}</button>`;
}
function offPl(t) {
  const b = $('#plDl'); if (!b) return;
  const ok = tocavel(t) && 'caches' in window; b.hidden = !ok; if (!ok) return;
  const tem = OFFS.has(t.id), rot = tem ? 'Baixada para ouvir off-line (toque para tirar)' : 'Baixar para ouvir off-line';
  b.classList.toggle('on', tem); b.setAttribute('aria-pressed', tem); b.setAttribute('aria-label', rot); b.title = rot;
  b.querySelector('use').setAttribute('href', tem ? '#i-dl-ok' : '#i-dl');
}
function offBox() {
  if (!OFFS.size) return '';
  setTimeout(offTamanho, 50);
  return `<div class="off-box">${icon('dl-ok')}<span><b>Off-line neste aparelho:</b> ${OFFS.size} faixa${OFFS.size === 1 ? '' : 's'}<span id="offTam"></span></span><button class="btn contorno" data-off-limpa>${icon('trash')}Apagar downloads</button></div>`;
}
async function offTamanho() {
  const el = $('#offTam'); if (!el) return;
  try { const c = await caches.open(OFFC); let b = 0; for (const k of await c.keys()) { const r = await c.match(k); const n = +r.headers.get('content-length'); b += n > 0 ? n : (await r.clone().blob()).size; } el.textContent = ' · ' + (b / 1048576).toFixed(0) + ' MB'; } catch (e) {}
}
function offRedesenha() {
  const t = tid(atual()); if (t) offPl(t);
  const y = scrollY; seguindo = true; rota(); scrollTo(0, y);
}
let offOcupado = false;
function offPede() { toast('Entre com sua conta Google para baixar e ouvir off-line.', { rot: 'Entrar', fn: () => { location.hash = 'curtidas'; } }); }
async function offBaixa(ids, nome) {
  if (!CONTA.on) return offPede();
  if (!('caches' in window) || !('serviceWorker' in navigator)) return toast('Este navegador não permite ouvir off-line.');
  if (offOcupado) return toast('Aguarde: ainda estou baixando.');
  const L = ids.map(tid).filter(t => tocavel(t) && !OFFS.has(t.id)); if (!L.length) return;
  offOcupado = true;
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  const c = await caches.open(OFFC), app = await caches.open('lido-app');
  let k = 0, falhou = 0;
  $$('[data-off]').forEach(b => { if (offIds(b.dataset.off).some(id => L.some(t => t.id === id))) b.classList.add('baixando'); });
  toast(L.length > 1 ? `Baixando ${L.length} faixas…` : 'Baixando a faixa…');
  for (const t of L) {
    try {
      const r = await fetch(t.audio, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status);
      await c.put(offAbs(t), r); OFFS.add(t.id); offSalva();
      for (const u of [art(t, 540), art(t, 160), capaX(t.a, 720), capaX(t.a, 320)]) {
        if (!u || /^data:|^blob:/.test(u)) continue;
        try { const ab = new URL(u, location.href).href; if (!(await app.match(ab))) { const ri = await fetch(ab); if (ri.ok) await app.put(ab, ri); } } catch (e) {}
      }
    } catch (e) { falhou++; }
    k++;
    if (L.length > 3 && k % 3 === 0 && k < L.length) toast(`Baixando: ${k} de ${L.length} faixas…`);
  }
  offOcupado = false;
  toast(falhou ? `Baixei ${k - falhou} de ${L.length} faixas. Toque de novo para completar.` : `${nome} pronto para ouvir off-line.`);
  diag('off-baixou', L.length + ' faixas, falhas ' + falhou);
  offRedesenha();
}
async function offApaga(ids) {
  try { const c = await caches.open(OFFC); for (const id of ids) { const t = tid(id); if (t) await c.delete(offAbs(t)); OFFS.delete(id); } } catch (e) {}
  offSalva(); offRedesenha();
}
async function offApagaTudo() { try { await caches.delete(OFFC); } catch (e) {} OFFS.clear(); offSalva(); try { offRedesenha(); } catch (e) {} }
function offAlterna(q) {
  const ids = offIds(q); if (!ids.length) return;
  if (offTem(ids)) { offApaga(ids); toast(ids.length > 1 ? 'Tirado do off-line.' : 'Faixa tirada do off-line.'); return; }
  const nome = q.startsWith('a:') ? nomeA(BY[q.slice(2)]) : q.startsWith('p:') ? (plBy(q.slice(2)) || {}).titulo || 'Playlist' : q === 'cur' ? 'Suas curtidas' : 'A faixa';
  offBaixa(ids, nome);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-off]'); if (b) { e.preventDefault(); e.stopPropagation(); offAlterna(b.dataset.off); return; }
  if (e.target.closest('[data-off-limpa]')) { offApagaTudo(); toast('Downloads apagados deste aparelho.'); }
}, true);
// o app passa a abrir e tocar o que foi baixado mesmo sem internet
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(reg => {
    // inclui o codificador do fluxo contínuo do iPhone (Worker): sem ele, as baixadas não tocam no modo avião
    const urls = ['/', '/vendor/lame.min.js', ([...document.scripts].find(x => /app\.js/.test(x.src)) || { src: 'mp3s.js?v=202701012315' }).src.replace(/app\.js/, 'mp3s.js?v=202701012315'), ...[...document.querySelectorAll('script[src],link[rel=stylesheet][href],link[rel=manifest],link[rel~=icon],link[rel=apple-touch-icon]')].map(x => x.src || x.href)]
      .filter(u => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } });
    if (reg.active) reg.active.postMessage({ tipo: 'guardaApp', urls });
  }).catch(e => diag('sw', String(e && e.message || e)));
}
/* ---- Idioma: bandeira no cabeçalho ---- */
{
  const BAND = {
    pt: '<svg viewBox="0 0 28 20"><rect width="28" height="20" fill="#009C3B"/><path d="M14 2.6 25.4 10 14 17.4 2.6 10z" fill="#FFDF00"/><circle cx="14" cy="10" r="4.6" fill="#002776"/><path d="M9.6 9.2c3-.9 6.1-.5 8.8 1" stroke="#fff" stroke-width=".9" fill="none"/></svg>',
    en: '<svg viewBox="0 0 28 20"><rect width="28" height="20" fill="#fff"/><g fill="#B22234">' + [0, 3.08, 6.15, 9.23, 12.3, 15.38, 18.46].map(y => `<rect y="${y}" width="28" height="1.54"/>`).join('') + '</g><rect width="12.4" height="10.77" fill="#3C3B6E"/><g fill="#fff">' + [[2, 2], [5, 2], [8, 2], [11, 2], [3.5, 4.6], [6.5, 4.6], [9.5, 4.6], [2, 7.2], [5, 7.2], [8, 7.2], [11, 7.2], [3.5, 9.4], [6.5, 9.4], [9.5, 9.4]].filter(([x, y]) => y < 10.5 && x < 12).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".55"/>`).join('') + '</g></svg>',
    es: '<svg viewBox="0 0 28 20"><rect width="28" height="20" fill="#AA151B"/><rect y="5" width="28" height="10" fill="#F1BF00"/><rect x="6.2" y="8" width="3.2" height="4" rx=".6" fill="#AA151B" opacity=".75"/></svg>',
    de: '<svg viewBox="0 0 28 20"><rect width="28" height="6.67" fill="#000"/><rect y="6.67" width="28" height="6.67" fill="#DD0000"/><rect y="13.33" width="28" height="6.67" fill="#FFCE00"/></svg>'
  };
  const NOME = { pt: 'Português', en: 'English', es: 'Español', de: 'Deutsch' };
  const b = $('#langBtn'), m = $('#langMenu'), atual = () => (window.I18N && I18N.lang) || 'pt';
  if (b && m) {
    const desenha = () => {
      const l = atual();
      b.innerHTML = `<span class="flag">${BAND[l]}</span>`; b.setAttribute('aria-label', 'Idioma: ' + NOME[l]); b.title = NOME[l];
      m.innerHTML = ['pt', 'en', 'es', 'de'].map(x => `<button data-lang="${x}" aria-current="${x === l}"><span class="flag">${BAND[x]}</span><span>${NOME[x]}</span></button>`).join('');
    };
    desenha();
    const fecha = () => { m.hidden = true; b.setAttribute('aria-expanded', 'false'); };
    b.addEventListener('click', e => { e.stopPropagation(); const abre = m.hidden; m.hidden = !abre; b.setAttribute('aria-expanded', abre); });
    m.addEventListener('click', e => { const x = e.target.closest('[data-lang]'); if (!x) return; fecha(); if (x.dataset.lang !== atual() && window.I18N) I18N.muda(x.dataset.lang); });
    document.addEventListener('click', e => { if (!m.hidden && !e.target.closest('.lang-top')) fecha(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecha(); });
    // troca de idioma sem recarregar: redesenha a página atual na mesma posição, o player segue tocando
    document.addEventListener('i18n:fx', () => { aplicaTitulos(); try { ui(); } catch (e) {} const y = scrollY; seguindo = true; rota(); scrollTo(0, y); });
    document.addEventListener('i18n:muda', () => {
      desenha(); aplicaTitulos(); try { ui(); } catch (e) {}
      const y = scrollY; seguindo = true; rota(); scrollTo(0, y);
    });
  }
}
/* ---- Atualização automática: confere se há publicação nova e recarrega sem cortar a música ---- */
{
  const verDe = s => ((s || '').match(/app\.js\?v=(\d+)/) || [])[1] || '';
  const minha = verDe((document.querySelector('script[src*="app.js"]') || {}).src);
  let nova = '', ultima = 0, avisou = false;
  const tocando = () => { try { if (navigator.mediaSession && navigator.mediaSession.playbackState === 'playing') return true; } catch (e) {} return !au.paused; };
  const recarrega = () => { try { sessionStorage.setItem('lidoAtualizou', '1'); } catch (e) {} location.reload(); };
  const aplica = () => {
    if (!nova || nova === minha) return;
    if (!tocando()) return recarrega();
    if (!avisou) { avisou = true; toast('Há uma versão nova do site', { rot: 'Atualizar', fn: recarrega }); }
  };
  async function confere() {
    if (!minha || Date.now() - ultima < 60e3) return aplica();
    ultima = Date.now();
    try { const r = await fetch('/?_v=' + Date.now(), { cache: 'no-store' }); if (r.ok) nova = verDe(await r.text()); } catch (e) {}
    aplica();
  }
  addEventListener('focus', confere);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) confere(); });
  addEventListener('pageshow', e => { if (e.persisted) confere(); });
  au.addEventListener('pause', () => { if (nova && nova !== minha) setTimeout(() => { if (!tocando() && !document.hidden) recarrega(); }, 1500); });
  setInterval(() => { if (!document.hidden) confere(); }, 10 * 60e3);
  // virada do dia: o destaque muda às 9h (horário de Brasília)
  const hoje = () => diaIdx(); let dia = hoje();
  setInterval(() => { if (hoje() !== dia) { dia = hoje(); if (!tocando() && !document.hidden) recarrega(); } }, 5 * 60e3);
}
curN();
rota();
contaInicia();
/* ---- Chaves da API pública (só no modo de administração) ---- */
async function apiPainel() {
  const el = $('#apiPainel'); if (!el) return;
  el.innerHTML = '<p class="adm-status">Carregando as chaves…</p>';
  let d; try { const r = await fetch('/api/admin/chaves', { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) throw new Error(r.status); d = await r.json(); } catch (e) { el.innerHTML = '<p class="adm-status">Não foi possível ler as chaves (' + esc(String(e.message || e)) + ').</p>'; return; }
  const L = (d.chaves || []).slice().reverse();
  el.innerHTML = `<div class="api-pn"><h3>Chaves da API</h3><p class="api-aj">Cada site parceiro recebe uma chave. Ele envia no cabeçalho <code>X-API-Key</code> (ou em <code>?chave=</code>). Documentação: <a href="/api/v1" target="_blank">lidomar.art/api/v1</a></p>
    <form class="api-nova" data-api-nova><input name="nome" placeholder="Nome do site parceiro" maxlength="80" required><button class="btn cheio">${icon('plus')}Criar chave</button></form>
    <ul class="api-lista">${L.map(c => `<li class="${c.ativa === false ? 'off' : ''}"><b>${esc(c.nome)}</b><code>${esc(c.chave)}</code><span>${c.ativa === false ? 'desativada' : 'ativa desde ' + new Date(c.criada).toLocaleDateString('pt-BR')}</span>${c.ativa === false ? '' : `<button class="btn contorno" data-api-copia="${esc(c.chave)}">Copiar</button><button class="btn contorno" data-api-desliga="${esc(c.chave)}">Desativar</button>`}</li>`).join('') || '<li>Nenhuma chave ainda.</li>'}</ul></div>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-api-abre]')) { const el = $('#apiPainel'); if (el && el.innerHTML) { el.innerHTML = ''; return; } apiPainel(); return; }
  const c = e.target.closest('[data-api-copia]'); if (c) { try { await navigator.clipboard.writeText(c.dataset.apiCopia); toast('Chave copiada.'); } catch (er) { toast('Não consegui copiar.'); } return; }
  const d = e.target.closest('[data-api-desliga]'); if (d) { if (!confirm('Desativar esta chave? O site parceiro deixa de receber as músicas.')) return; await fetch('/api/admin/chaves?chave=' + encodeURIComponent(d.dataset.apiDesliga), { method: 'DELETE', credentials: 'same-origin' }); toast('Chave desativada.'); apiPainel(); }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-api-nova]'); if (!f) return; e.preventDefault();
  const r = await fetch('/api/admin/chaves', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nome: f.nome.value }) });
  if (!r.ok) { toast('Não foi possível criar a chave.'); return; }
  const v = await r.json(); try { await navigator.clipboard.writeText(v.chave); toast('Chave criada e copiada.'); } catch (er) { toast('Chave criada.'); } apiPainel();
});
/* ---- Teste do off-line neste aparelho (#teste-offline): mostra na tela o que falta para tocar sem internet ---- */
function testeOffPg() {
  return `<section class="band"><div class="wrap"><span class="rot">Músicas baixadas</span><h1 class="pg-tit">Teste do off-line</h1>
    <p class="lit-intro">Toque em Testar com o modo avião ligado. Depois mande um print do resultado.</p>
    <p><button class="btn cheio" data-teste-off>Testar</button> <button class="btn contorno" data-teste-copia>Copiar</button></p>
    <pre id="testeOut" class="teste-out">—</pre></div></section>`;
}
async function testeOff() {
  const out = $('#testeOut'), L = []; const p = (k, v) => { L.push(k + ': ' + v); out.textContent = L.join('\n'); };
  const passo = async (k, f) => { try { const t0 = Date.now(); const v = await Promise.race([f(), new Promise((_, n) => setTimeout(() => n(new Error('demorou 8 s')), 8000))]); p(k, (v === undefined ? 'ok' : v) + ' (' + (Date.now() - t0) + ' ms)'); return v; } catch (e) { p(k, 'FALHOU ' + (e && (e.name || '') + ' ' + (e.message || e))); return null; } };
  p('versão', ([...document.scripts].find(x => /app\.js/.test(x.src)) || {}).src.split('v=')[1]);
  p('aparelho', /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone/iPad' : /Android/.test(navigator.userAgent) ? 'Android' : 'outro');
  p('app instalado', matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'sim' : 'não');
  p('internet (navegador diz)', navigator.onLine ? 'sim' : 'não');
  p('sw controlando', navigator.serviceWorker && navigator.serviceWorker.controller ? 'sim' : 'NÃO');
  p('conta', CONTA.on ? 'conectada' + (CONTA.semRede ? ' (guardada)' : '') : 'não');
  p('fluxo contínuo', CONT.on ? 'ligado' : (window.__semContinuo ? 'desistiu' : 'desligado') + ' · MSX=' + !!MSX);
  p('dados prontos', docsOk ? 'sim' : 'não');
  const ids = [...OFFS]; p('baixadas (lista)', ids.length);
  await passo('cache lido-off (arquivos)', async () => (await (await caches.open('lido-off')).keys()).length);
  await passo('cache app: página / mp3s / lame', async () => { const c = await caches.open('lido-app'), k = (await c.keys()).map(r => new URL(r.url).pathname); return [k.includes('/'), k.includes('/mp3s.js'), k.includes('/vendor/lame.min.js')].map(x => x ? 'sim' : 'NÃO').join(' / ') + ' · total ' + k.length; });
  const t = tid(ids.find(id => tocavel(tid(id)))); if (!t) { p('faixa de teste', 'nenhuma baixada'); return; }
  p('faixa de teste', t.title + ' (' + t.id + ')');
  await passo('arquivo no cache', async () => { const u = new URL(t.audio, location.href), r = await caches.match(u.origin + u.pathname, { cacheName: 'lido-off' }); if (!r) throw new Error('não está no cache'); return Math.round((await r.clone().blob()).size / 1024) + ' KB'; });
  const ab = await passo('pedir pelo app (?off=1)', async () => { const r = await fetch(AUD(t)); if (!r.ok) throw new Error('status ' + r.status); const b = await r.arrayBuffer(); window.__testeAb = b; return r.status + ' · ' + Math.round(b.byteLength / 1024) + ' KB'; });
  await passo('pedir trecho (Range)', async () => { const r = await fetch(AUD(t), { headers: { Range: 'bytes=0-1023' } }); return r.status + ' · ' + (await r.arrayBuffer()).byteLength + ' B'; });
  await passo('decodificar 300 KB', async () => { const C = new (window.AudioContext || window.webkitAudioContext)(); const b = window.__testeAb.slice(0, 300000); const d = await new Promise((ok, n) => { const pr = C.decodeAudioData(b, ok, n); if (pr && pr.catch) pr.catch(n); }); C.close && C.close(); return d.duration.toFixed(1) + ' s'; });
  await passo('codificador (Worker)', async () => { const L1 = new Float32Array(1152 * 4), R1 = new Float32Array(1152 * 4); const b = await encoda(L1, R1, true); return 'ok ' + (b && (b.byteLength || b.length)); });
  await passo('tocar o arquivo guardado (blob)', async () => { const u = await offBlob(t); if (!u) throw new Error('sem blob'); const a = new Audio(u); a.volume = 0.05; await a.play(); await new Promise(ok => setTimeout(ok, 1500)); const x = a.currentTime; a.pause(); return 'andou ' + x.toFixed(1) + ' s'; });
  await passo('tocar pelo endereço (?off=1)', async () => { const a = new Audio(AUD(t)); a.volume = 0.05; await a.play(); await new Promise(ok => setTimeout(ok, 1500)); const x = a.currentTime; a.pause(); return 'andou ' + x.toFixed(1) + ' s'; });
  await new Promise(ok => {   // o caminho de verdade: o player do site tocando a faixa
    const ev = [], t0 = Date.now(), reg = e => ev.push(((Date.now() - t0) / 1000).toFixed(1) + ' ' + e.type + ' rs' + au.readyState + ' ns' + au.networkState + (au.error ? ' err' + au.error.code : '') + ' t=' + au.currentTime.toFixed(1));
    const tipos = ['loadstart', 'loadedmetadata', 'canplay', 'playing', 'waiting', 'stalled', 'error', 'emptied', 'pause', 'abort', 'suspend'];
    tipos.forEach(x => au.addEventListener(x, reg));
    p('player do site', 'tocando ' + t.title + '…');
    try { tocaLista([t.id], t.id, 'teste'); } catch (e) { ev.push('erro ' + e); }
    setTimeout(() => {
      tipos.forEach(x => au.removeEventListener(x, reg));
      p('player do site', (au.currentTime > 0.8 ? 'TOCOU ' : 'NÃO TOCOU ') + 't=' + au.currentTime.toFixed(1) + ' fluxo=' + (CONT.on ? 'ligado' : 'desligado') + ' src=' + String(au.getAttribute('src') || au.src).slice(0, 45) + ' rs' + au.readyState + ' ns' + au.networkState + (au.error ? ' err' + au.error.code + ' ' + (au.error.message || '') : ''));
      p('eventos', '\n  ' + ev.slice(0, 25).join('\n  '));
      try { pausa(); } catch (e) {}
      ok();
    }, 9000);
  });
  p('registros guardados', (store.get('diagFila', []) || []).map(x => x.onde + ': ' + String(x.msg).slice(0, 140)).join('\n  ') || 'nenhum');
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-teste-off]')) { testeOff(); return; }
  if (e.target.closest('[data-teste-copia]')) { const t = ($('#testeOut') || {}).textContent || ''; try { navigator.clipboard.writeText(t); toast('Resultado copiado.'); } catch (er) {} }
});

/* iPhone: depois que o teclado fecha (ou ao voltar de outro app / ditado), as barras fixas às vezes ficam
   presas na altura do teclado. Um pequeno empurrão de rolagem faz o Safari recalcular o rodapé. */
(function rodapeFixo() {
  const ajusta = () => { const y = window.scrollY; window.scrollTo(window.scrollX, y + 1); window.scrollTo(window.scrollX, y); };
  const vv = window.visualViewport; let h = vv ? vv.height : innerHeight;
  if (vv) vv.addEventListener('resize', () => { if (vv.height > h + 60) setTimeout(ajusta, 80); h = vv.height; });
  document.addEventListener('focusout', e => { if (e.target && e.target.matches && e.target.matches('input,textarea,[contenteditable]')) setTimeout(ajusta, 120); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(ajusta, 150); });
  addEventListener('pageshow', () => setTimeout(ajusta, 150));
})();
}
// LIDOMAR PRESS · link "Imprensa" no menu lateral (no idioma do site)
(function menuImprensa() {
  const T = { pt: 'Imprensa', en: 'Press', es: 'Prensa', de: 'Presse' };
  const poe = () => {
    const g = document.querySelector('#menuTopo .mt-grupo'); if (!g) return;
    const lg = (document.documentElement.lang || 'pt').slice(0, 2), l = T[lg] ? lg : 'pt';
    let a = g.querySelector('a.mt-imprensa');
    if (!a) { a = document.createElement('a'); a.className = 'mt-imprensa'; a.innerHTML = '<svg><use href="#i-mail"></use></svg><span></span>'; g.appendChild(a); }
    const href = '/imprensa/' + (l === 'pt' ? '' : l + '/');
    if (a.getAttribute('href') !== href) a.setAttribute('href', href);
    if (a.lastChild.textContent !== T[l]) a.lastChild.textContent = T[l];
  };
  const m = document.getElementById('menuTopo'); poe();
  if (m) new MutationObserver(poe).observe(m, { childList: true, subtree: true, characterData: true });
  new MutationObserver(poe).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
