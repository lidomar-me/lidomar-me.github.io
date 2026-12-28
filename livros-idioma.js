/* Literatura · um livro por idioma.
   Em português, só a edição em português. Em inglês, espanhol ou alemão, a edição em inglês, quando existe.
   Par: no livro em português, "en": "<slug da edição em inglês>"; a edição em inglês tem "lingua": "en".
   Livro sem edição em inglês aparece em todos os idiomas. Vale para a vitrine e para o botão "Ler o livro" do álbum.
   Edição em inglês dentro da mesma pasta (ex.: Nove de Dante → /en/): "edicoes": {"en": {"url", "capa"}} no livro.
   Fora do português, todo link para o livro (vitrine, álbum, faixas, retábulo) vai para a edição em inglês, com a
   mesma âncora; a capa do card troca; e o PDF passa a ser o "pdf.en". */
(() => {
  const livros = () => (window.LIDO && window.LIDO.livros) || [];
  const url = b => '/' + String(b.url || '').replace(/^\//, '');
  const pt = () => (document.documentElement.lang || 'pt').toLowerCase().startsWith('pt');
  function aplica() {
    const L = livros(), porSlug = {}; L.forEach(b => porSlug[b.slug] = b);
    const esconde = new Set(), troca = {};
    L.forEach(b => {
      const en = b.en && porSlug[b.en]; if (!en) return;
      const [fica, sai] = pt() ? [b, en] : [en, b];
      esconde.add(url(sai)); troca[url(sai)] = url(fica);
    });
    document.querySelectorAll('a.lit-card').forEach(a => {
      const it = a.closest('.lit-item'); if (!it) return;
      const h = '/' + (a.getAttribute('href') || '').replace(/^\//, '');
      it.style.display = esconde.has(h) ? 'none' : '';
    });
    document.querySelectorAll('a.lit-mini').forEach(a => {
      const h = '/' + (a.getAttribute('href') || '').replace(/^\//, '');
      a.style.display = esconde.has(h) ? 'none' : '';
    });
    document.querySelectorAll('a.alb-livro, a[href*="literatura/"]:not(.lit-card):not(.lit-mini)').forEach(a => {   // botão do álbum, "Ler o livro" das artes e outros links para o livro
      const h = '/' + (a.getAttribute('href') || '').replace(/^\//, '');
      if (!a.dataset.orig) a.dataset.orig = h;
      const o = a.dataset.orig, par = Object.entries(troca).find(([k, v]) => k === o || v === o);
      if (par) a.setAttribute('href', par[1]);
    });
  }
  // edições na mesma pasta: troca endereço (com a âncora), capa e PDF; guarda o original para voltar ao português
  function edicoes() {
    const ehPt = pt();
    livros().forEach(b => {
      const en = b.edicoes && b.edicoes.en; if (!en) return;
      const base = url(b), alvo = '/' + String(en.url).replace(/^\//, ''), pdfPt = b.pdf && b.pdf.pt, pdfEn = b.pdf && b.pdf.en;
      document.querySelectorAll('a[href]').forEach(a => {
        if (!a.dataset.edOrig) {
          let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
          if (u.origin !== location.origin && u.hostname !== 'lidomar.art') return;
          const ok = (u.pathname === base || u.pathname === base + 'index.html') || (pdfPt && u.pathname + u.search === pdfPt.split('#')[0]);
          if (!ok) return;
          a.dataset.edOrig = a.getAttribute('href'); a.dataset.edLivro = b.slug;
        }
        if (a.dataset.edLivro !== b.slug) return;   // link de outro livro
        const o = a.dataset.edOrig;
        if (ehPt) { if (a.getAttribute('href') !== o) a.setAttribute('href', o); return; }
        let u = new URL(o, location.href), novo;
        if (pdfPt && pdfEn && u.pathname + u.search === pdfPt) novo = pdfEn;
        else novo = alvo + u.search + u.hash;
        if (a.getAttribute('href') !== novo) a.setAttribute('href', novo);
      });
      // o card não precisa mais avisar "o livro interativo é em português; o PDF é em inglês": as duas edições existem
      document.querySelectorAll('a.lit-card').forEach(a => { if (a.dataset.edLivro !== b.slug) return; const it = a.closest('.lit-item');
        if (it) it.querySelectorAll('.lit-nota').forEach(n => { if (n.style.display !== 'none') n.style.display = 'none'; }); });
      if (en.capa) document.querySelectorAll('a.lit-card img, a.lit-mini img').forEach(im => {
        const a = im.closest('a'); if (!a || a.dataset.edLivro !== b.slug) return;
        if (!im.dataset.edOrig) im.dataset.edOrig = im.getAttribute('src') || '';
        const quer = ehPt ? im.dataset.edOrig : en.capa;
        if (im.getAttribute('src') !== quer) { im.setAttribute('src', quer); im.removeAttribute('srcset'); }
      });
    });
  }
  const tudo = () => { aplica(); edicoes(); };
  let t = 0; const agenda = () => { clearTimeout(t); t = setTimeout(tudo, 30); };
  const liga = () => { tudo(); new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true }); };
  document.addEventListener('i18n:muda', agenda);
  if (document.body) liga(); else document.addEventListener('DOMContentLoaded', liga);
})();
