#!/usr/bin/env python3
"""Carimba nas páginas dos livros (literatura/*/index.html) a versão de livro.js, livro.css e ler-offline.js,
pelo conteúdo de cada arquivo (md5, 10 letras). Esses arquivos ficam guardados no aparelho por um ano:
sem um carimbo novo, as correções não chegam ao leitor. Rodado por tools/versao.sh."""
import glob, hashlib, os, re
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(R)
h = lambda p: hashlib.md5(open(p, 'rb').read()).hexdigest()[:10]
for pag in sorted(glob.glob('literatura/*/index.html') + glob.glob('literatura/*/en/index.html')):   # en/: edição em inglês na mesma pasta
    d = os.path.dirname(pag); d = os.path.dirname(d) if d.endswith('/en') else d; s = open(pag, encoding='utf-8').read(); novo = s
    for nome in ('livro.js', 'livro.css'):
        if os.path.exists(f'{d}/{nome}'):
            novo = re.sub(r'(["/]' + re.escape(nome) + r')\?v=[0-9a-f]+', r'\g<1>?v=' + h(f'{d}/{nome}'), novo)
    for comum in ('ler-offline.js', 'padrao.js', 'padrao.css'):   # arquivos comuns a todos os livros
        novo = re.sub(r'(/literatura/' + re.escape(comum) + r')\?v=\w+', r'\g<1>?v=' + h('literatura/' + comum), novo)
    if novo != s: open(pag, 'w', encoding='utf-8').write(novo); print('carimbo:', pag)
