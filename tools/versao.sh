#!/bin/sh
# Carimba uma versão nova nos arquivos do site, para o navegador sempre buscar a publicação mais recente.
V=$(date +%Y%m%d%H%M)
sed -i -E "s#href=\"site\.css(\?v=[0-9]+)?\"#href=\"site.css?v=$V\"#; s#src=\"data\.js(\?v=[0-9]+)?\"#src=\"data.js?v=$V\"#; s#src=\"app\.js(\?v=[0-9]+)?\"#src=\"app.js?v=$V\"#; s#src=\"i18n(-[a-z]+)?\.js(\?v=[0-9]+)?\"#src=\"i18n\1.js?v=$V\"#g; s#src=\"/literatura/ler-offline\.js(\?v=[0-9]+)?\"#src=\"/literatura/ler-offline.js?v=$V\"#" index.html
sed -i -E "s#new Worker\('mp3w\.js(\?v=[0-9]+)?'\)#new Worker('mp3w.js?v=$V')#; s#'mp3s\.js(\?v=[0-9]+)?'#'mp3s.js?v=$V'#g" app.js
# Literatura: manifesto de "Ler sem internet" de cada livro com offline (o aparelho baixa só o que mudou)
python3 tools/livros/carimbo.py
python3 tools/livros/manifesto.py
# Capas em JPG para a tela bloqueada do iPhone (só cria as que faltam)
python3 tools/capas/jpg_bloqueio.py
echo "versão $V"
