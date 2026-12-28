/* Literatura · padrão comum dos livros (28/12/2026): topo com o player do capítulo e rodapé "Sumário · ‹ n › · Notas".
   O livro chama LP.topo({ ouvir }) uma vez e LP.faixa({...}) sempre que a página ou o som mudam;
   LP.rodape(textos) devolve o HTML do rodapé de cada página; LP.flutua(html) mostra o aviso acima do rodapé. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const LP = {
  topo(op) {
    const b = $('#lp-ouvir'); if (b && op.ouvir) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); op.ouvir(); });
    // as ações do livro (se houver) vão para o centro do topo, como ícones
    const ac = $('.lp-acoes'); if (ac && op.acoes) op.acoes.forEach(el => el && ac.appendChild(el));
  },
  // { rotulo: 'Ouvir' | 'Tocando', titulo, tocando, prog (0–100) }
  faixa(f) {
    const b = $('#lp-ouvir'); if (!b) return;
    b.setAttribute('aria-pressed', !!f.tocando);
    b.querySelector('.lp-ic').textContent = f.tocando ? '❚❚' : '▶';
    b.querySelector('small').textContent = f.rotulo || '';
    b.querySelector('b').textContent = f.titulo || '';
    $('.lp-topo').style.setProperty('--p', (f.tocando && f.prog ? f.prog : 0) + '%');
  },
  rodape(t) {   // t: { sumario, notas, ant, pro } (textos); notas vazio = sem botão à direita
    return `<nav class="lp-rod"><button type="button" class="lp-e" data-ir="${t.irSumario || 'sumario'}">${t.sumario}</button>`
      + `<span class="lp-c"><button type="button" class="lp-vp lp-ant" aria-label="${t.ant}">‹</button><span class="lp-n"></span><button type="button" class="lp-vp lp-pro" aria-label="${t.pro}">›</button></span>`
      + (t.notas ? `<button type="button" class="lp-d" data-ir="${t.irNotas || 'notas'}">${t.notas}</button>` : '<span class="lp-d"></span>') + '</nav>';
  },
  capa(on) { document.body.classList.toggle('lp-na-capa', !!on); LP.posiciona(); },
  flutua(html, liga) {
    let f = $('.lp-flutua'); if (!f) { f = document.createElement('div'); f.className = 'lp-flutua'; document.body.appendChild(f); }
    html = html || ''; LP.posiciona(); if (f._h === html) return; f._h = html; f.innerHTML = html; if (liga) liga(f);
  }
};
// o aviso fica logo acima do rodapé da página aberta (a página nem sempre encosta no fim da tela)
LP.posiciona = () => {
  const f = $('.lp-flutua'); if (!f) return;
  if (document.body.classList.contains('lp-na-capa')) { f.style.bottom = ''; return; }   // na capa, o aviso fica no alto, no lugar do player
  const r = [...document.querySelectorAll('.lp-rod')].map(e => e.getBoundingClientRect()).find(r => r.width && r.left >= -2 && r.right <= innerWidth + 2 && r.top > 0 && r.bottom <= innerHeight + 2);
  f.style.bottom = r ? (innerHeight - r.top + 10) + 'px' : 'calc(14px + env(safe-area-inset-bottom))';   // sem rodapé (capa): rente ao pé da tela
};
addEventListener('resize', () => setTimeout(LP.posiciona, 400));
window.LP = LP;
})();
