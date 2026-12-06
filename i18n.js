/* Idioma da navegação (menus, botões, avisos), bio do artista e descrições de álbuns, coletâneas, playlists e singles.
   Letras, Cadernos da Obra e textos de faixa ficam no original.
   O texto em português é a chave: a tradução é aplicada na tela e o original fica guardado,
   então trocar de idioma não recarrega a página (a música continua tocando). */
(() => {
  const L3 = ['pt', 'en', 'es', 'de'];
  const qs = new URLSearchParams(location.search).get('lang');
  let salvo = null; try { salvo = localStorage.getItem('lido.lang'); } catch (e) {}
  const nav = (navigator.language || 'pt').toLowerCase();
  let LANG = L3.includes(qs) ? qs : L3.includes(salvo) ? salvo : nav.startsWith('pt') ? 'pt' : nav.startsWith('es') ? 'es' : nav.startsWith('de') ? 'de' : 'en';
  if (qs && L3.includes(qs)) try { localStorage.setItem('lido.lang', qs); } catch (e) {}
  let D = {}, P = [], CT = {};
  const prepara = () => {
    document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
    D = (window.I18N_DIC && window.I18N_DIC[LANG]) || {};
    P = (window.I18N_PAD && window.I18N_PAD[LANG]) || [];
    CT = (window.I18N_CONT && window.I18N_CONT[LANG]) || {};
  };
  prepara();
  const tr = s => {
    if (!s || LANG === 'pt') return null;
    const k = s.trim(); if (!k) return null;
    if (D[k] != null) return s.replace(k, D[k]);
    if (CT[k] != null) return s.replace(k, CT[k]);
    for (const [re, f] of P) { if (re.test(k)) return s.replace(k, k.replace(re, f)); }
    if (k.includes(' · ')) {   // rótulos compostos: "Álbum · 2026 · 19 faixas · 73 min"
      let mudou = false;
      const r = k.split(' · ').map(p => { const x = tr(p); if (x != null && x !== p) { mudou = true; return x; } return p; }).join(' · ');
      if (mudou) return s.replace(k, r);
    }
    return null;
  };
  const I = window.I18N = { lang: LANG };
  // Nomes de faixas e descritivos das faixas: um arquivo por idioma (i18n-fx-<idioma>.js), carregado sob demanda
  const VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
  let FX = { t: {}, s: {} };
  const FRASE = /(?<=[.!?:;])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ"“])/;
  I.tt = s => (s && FX.t[s]) || s;
  I.f = s => {
    if (!s) return s; const k = String(s).trim();
    if (FX.s[k]) return FX.s[k]; if (CT[k]) return CT[k];
    let mud = false;
    const tr1 = x => { const y = FX.s[x] || FX.t[x] || CT[x]; if (y) { mud = true; return y; } return x; };
    const r = k.includes(' · ') ? k.split(' · ').map(tr1).join(' · ') : k.split(FRASE).map(tr1).join(' ');
    return mud ? r : k;
  };
  const carregaFx = l => new Promise(ok => {
    const sc = document.createElement('script'); window.I18N_FX = null;
    sc.src = 'i18n-fx-' + l + '.js' + (VER ? '?' + VER : '');
    sc.onload = () => { FX = window.I18N_FX || { t: {}, s: {} }; ok(); };
    sc.onerror = () => { FX = { t: {}, s: {} }; ok(); };
    document.head.appendChild(sc);
  });
  carregaFx(LANG).then(() => document.dispatchEvent(new CustomEvent('i18n:fx', { detail: LANG })));
  I.t = s => tr(s) ?? s;
  I.c = s => { if (LANG === 'pt' || !s) return s; return CT[String(s).trim()] || s; };

  // Originais guardados para poder voltar ou trocar de idioma sem recarregar
  const TXT = new Map();   // nó de texto -> [original, traduzido]
  const ATRS = new Map();  // elemento -> { atributo: [original, traduzido] }
  const PULA = '.lyr-corpo,.jan-lyr,.bio,.alb-desc,#albTit,.cx-txt,.cad-txt,[data-no-tr],script,style,textarea,code';
  const ATR = ['aria-label', 'title', 'placeholder', 'alt'];
  let mexendo = false;
  function texto(n) {
    const g = TXT.get(n), v = n.nodeValue;
    const orig = g && v === g[1] ? g[0] : v;   // se o app trocou o texto, o novo valor vira o original
    const x = tr(orig);
    if (x != null && x !== orig) { if (TXT.size > 4000) for (const k of TXT.keys()) if (!k.isConnected) TXT.delete(k); TXT.set(n, [orig, x]); if (v !== x) n.nodeValue = x; }
    else { if (g) TXT.delete(n); if (v !== orig) n.nodeValue = orig; }
  }
  function noEl(el) {
    if (el.nodeType !== 1 || el.closest(PULA)) return;
    for (const a of ATR) {
      const v = el.getAttribute(a); if (v == null) continue;
      const m = ATRS.get(el), g = m && m[a], orig = g && v === g[1] ? g[0] : v, x = tr(orig);
      if (x != null && x !== orig) { const mm = m || {}; mm[a] = [orig, x]; ATRS.set(el, mm); if (v !== x) el.setAttribute(a, x); }
      else if (g) { delete m[a]; if (v !== orig) el.setAttribute(a, orig); }
    }
  }
  function percorre(raiz) {
    if (!raiz) return;
    mexendo = true;
    try {
      if (raiz.nodeType === 3) { const p = raiz.parentElement; if (p && !p.closest(PULA)) texto(raiz); return; }
      if (raiz.nodeType !== 1 || raiz.closest && raiz.closest(PULA)) return;
      noEl(raiz);
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && n.matches(PULA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      let n; while ((n = w.nextNode())) { if (n.nodeType === 1) noEl(n); else texto(n); }
    } finally { mexendo = false; }
  }
  I.percorre = percorre;
  let tituloOrig = null;
  const titulo = () => {
    const v = document.title;
    if (tituloOrig == null || (v !== tituloOrig[0] && v !== tituloOrig[1])) tituloOrig = [v, v];
    const x = tr(tituloOrig[0]); tituloOrig[1] = x != null ? x : tituloOrig[0];
    if (document.title !== tituloOrig[1]) document.title = tituloOrig[1];
  };
  const obs = new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'childList') m.addedNodes.forEach(percorre);
    else if (m.type === 'characterData') percorre(m.target);
    else if (m.type === 'attributes') noEl(m.target);
  } });
  const liga = () => {
    percorre(document.body); titulo();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
    new MutationObserver(titulo).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) liga(); else document.addEventListener('DOMContentLoaded', liga);

  I.muda = async l => {
    if (!L3.includes(l) || l === LANG) return;
    await carregaFx(l);
    try { localStorage.setItem('lido.lang', l); } catch (e) {}
    LANG = I.lang = l; prepara();
    if (new URLSearchParams(location.search).has('lang')) { const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(history.state, '', u.toString()); }
    // devolve o original de tudo que foi traduzido e aplica o novo idioma
    for (const [n, [o]] of TXT) if (n.isConnected && n.nodeValue !== o) n.nodeValue = o;
    for (const [el, m] of ATRS) if (el.isConnected) for (const a in m) el.setAttribute(a, m[a][0]);
    TXT.clear(); ATRS.clear();
    percorre(document.body); titulo();
    document.dispatchEvent(new CustomEvent('i18n:muda', { detail: l }));
  };
})();
