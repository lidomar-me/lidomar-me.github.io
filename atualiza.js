/* Site instalado (PC e celular): avisa quando há versão nova publicada.
   Confere ao voltar para a janela e a cada 15 minutos. Se a janela estiver escondida e nada estiver tocando,
   recarrega sozinha; com a janela aberta, mostra um aviso com o botão "Atualizar" (a música não é cortada). */
(() => {
  const atual = (document.querySelector('script[src^="data.js?v="]') || {}).getAttribute?.('src') || '';
  let aviso = null, ult = 0;
  const tocando = () => (navigator.mediaSession && navigator.mediaSession.playbackState === 'playing') ||
    [...document.querySelectorAll('audio,video')].some(m => !m.paused);
  function mostra() {
    if (aviso) return;
    aviso = document.createElement('div');
    aviso.setAttribute('role', 'status');
    aviso.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:9999;display:flex;gap:12px;align-items:center;background:#2a1d12;color:#f6ead6;border:1px solid #b8873f;border-radius:12px;padding:10px 14px;font:600 14px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
    aviso.innerHTML = '<span>Há uma versão nova do site.</span><button type="button" style="font:inherit;background:#b8873f;color:#1b120a;border:0;border-radius:8px;padding:7px 12px;cursor:pointer">Atualizar</button>';
    aviso.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(aviso);
  }
  async function confere() {
    const agora = Date.now(); if (agora - ult < 60000) return; ult = agora;
    try {
      const r = await fetch('/', { cache: 'no-store' }); if (!r.ok) return;
      const m = (await r.text()).match(/src="(data\.js\?v=[^"]+)"/);
      if (!m || !atual || m[1] === atual) return;
      if (document.visibilityState === 'hidden' && !tocando()) location.reload(); else mostra();
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', confere);
  addEventListener('focus', confere);
  setInterval(confere, 15 * 60 * 1000);
})();
