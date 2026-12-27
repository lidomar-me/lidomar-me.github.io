/* Literatura · um livro por idioma.
   Em português, só a edição em português. Em inglês, espanhol ou alemão, a edição em inglês, quando existe.
   Par: no livro em português, "en": "<slug da edição em inglês>"; a edição em inglês tem "lingua": "en".
   Livro sem edição em inglês aparece em todos os idiomas. Vale para a vitrine e para o botão "Ler o livro" do álbum. */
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
    document.querySelectorAll('a.alb-livro').forEach(a => {
      const h = '/' + (a.getAttribute('href') || '').replace(/^\//, '');
      if (!a.dataset.orig) a.dataset.orig = h;
      const o = a.dataset.orig, par = Object.entries(troca).find(([k, v]) => k === o || v === o);
      if (par) a.setAttribute('href', par[1]);
    });
  }
  let t = 0; const agenda = () => { clearTimeout(t); t = setTimeout(aplica, 30); };
  const liga = () => { aplica(); new MutationObserver(agenda).observe(document.body, { childList: true, subtree: true }); };
  document.addEventListener('i18n:muda', agenda);
  if (document.body) liga(); else document.addEventListener('DOMContentLoaded', liga);
})();
