/* Idioma da navegação (menus, botões, avisos) e bio do artista.
   Títulos, letras, descrições e Cadernos da Obra ficam no original.
   O texto em português é a chave: a tradução é aplicada na tela, sem mexer no resto do site. */
(() => {
  const qs = new URLSearchParams(location.search).get('lang');
  let salvo = null; try { salvo = localStorage.getItem('lido.lang'); } catch (e) {}
  const nav = (navigator.language || 'pt').toLowerCase();
  const LANG = ['pt', 'en', 'es'].includes(qs) ? qs : ['pt', 'en', 'es'].includes(salvo) ? salvo : nav.startsWith('pt') ? 'pt' : nav.startsWith('es') ? 'es' : 'en';
  if (qs && ['pt', 'en', 'es'].includes(qs)) try { localStorage.setItem('lido.lang', qs); } catch (e) {}
  document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
  const I = window.I18N = { lang: LANG, t: s => s, muda(l) { try { localStorage.setItem('lido.lang', l); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString()); } };
  I.c = s => { if (LANG === 'pt' || !s) return s; const m = window.I18N_CONT && window.I18N_CONT[LANG]; return (m && m[String(s).trim()]) || s; };   // descrições com tradução (singles, álbuns, coletâneas, playlists)
  if (LANG === 'pt') return;

  const D = window.I18N_DIC && window.I18N_DIC[LANG] || {};
  const CT = (window.I18N_CONT && window.I18N_CONT[LANG]) || {};
  const P = (window.I18N_PAD && window.I18N_PAD[LANG]) || [];
  const tr = s => {
    if (!s) return null;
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
  I.t = s => tr(s) ?? s;
  const PULA = '.lyr-corpo,.jan-lyr,.bio,.alb-desc,#albTit,.cx-txt,.cad-txt,[data-no-tr],script,style,textarea,code';
  const ATR = ['aria-label', 'title', 'placeholder', 'alt'];
  function noEl(el) {
    if (el.nodeType !== 1 || el.closest(PULA)) return;
    for (const a of ATR) { const v = el.getAttribute(a); if (v) { const x = tr(v); if (x != null && x !== v) el.setAttribute(a, x); } }
  }
  function percorre(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { const p = raiz.parentElement; if (p && !p.closest(PULA)) { const x = tr(raiz.nodeValue); if (x != null && x !== raiz.nodeValue) raiz.nodeValue = x; } return; }
    if (raiz.nodeType !== 1 || raiz.closest && raiz.closest(PULA)) return;
    noEl(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && n.matches(PULA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) {
      if (n.nodeType === 1) noEl(n);
      else { const x = tr(n.nodeValue); if (x != null && x !== n.nodeValue) n.nodeValue = x; }
    }
  }
  I.percorre = percorre;
  const obs = new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'childList') m.addedNodes.forEach(percorre);
    else if (m.type === 'characterData') percorre(m.target);
    else if (m.type === 'attributes') noEl(m.target);
  } });
  const liga = () => { percorre(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR }); const t = tr(document.title); if (t) document.title = t; };
  if (document.body) liga(); else document.addEventListener('DOMContentLoaded', liga);
  // título da aba
  new MutationObserver(() => { const t = tr(document.title); if (t != null && t !== document.title) document.title = t; }).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true });
})();
