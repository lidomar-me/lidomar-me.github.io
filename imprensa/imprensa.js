// LIDOMAR PRESS · copiar textos e enviar o formulário de imprensa
(function () {
  try { var t = localStorage.getItem('tema'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}
  document.querySelectorAll('[data-copia]').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = document.getElementById(b.dataset.copia); if (!el) return;
      var txt = el.value, orig = b.textContent;
      var fim = function () { b.textContent = '✓'; setTimeout(function () { b.textContent = orig; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(fim, function () { el.hidden = false; el.select(); });
      else { el.hidden = false; el.select(); document.execCommand('copy'); el.hidden = true; fim(); }
    });
  });
  var t0 = Date.now();
  document.querySelectorAll('[data-pr-form]').forEach(function (f) {
    var st = f.querySelector('.pr-st'), ts = f.querySelector('[data-turnstile]'), chave = null;
    fetch('/api/imprensa').then(function (r) { return r.json(); }).then(function (j) {
      chave = j.turnstile; if (!chave || !ts) return;
      var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true;
      s.onload = function () { window.turnstile && turnstile.render(ts, { sitekey: chave }); }; document.head.appendChild(s);
    }).catch(function () {});
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!f.reportValidity()) return;
      var d = {}; new FormData(f).forEach(function (v, k) { d[k] = String(v); });
      d.lg = f.dataset.lg; d.t = Date.now() - t0; d.pagina = location.pathname;
      var bt = f.querySelector('button[type=submit]'); bt.disabled = true; st.className = 'pr-st'; st.textContent = '…';
      fetch('/api/imprensa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function () { f.reset(); st.className = 'pr-st ok'; st.textContent = st.dataset.ok; window.turnstile && turnstile.reset(); })
        .catch(function () { st.textContent = st.dataset.erro; bt.disabled = false; });
    });
  });
})();
