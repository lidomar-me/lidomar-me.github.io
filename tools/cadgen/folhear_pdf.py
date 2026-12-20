#!/usr/bin/env python3
"""Monta o Folhear de um Caderno da Obra que já vem pronto em PDF (sem passar pelo gen.py).

Uso: python3 tools/cadgen/folhear_pdf.py <caderno.pdf sem a faixa "Voltar ao site"> <pasta de destino>
- Cada página vira NN.webp com 975 px de largura (renderizada a 2x e reduzida, como as demais).
- mapa.json traz os clicáveis de cada página em % ({"u": endereço} ou {"p": página, contando de 1}).
"""
import json, os, subprocess, sys, tempfile, glob
from PIL import Image
from pypdf import PdfReader

pdf, dest = sys.argv[1], sys.argv[2].rstrip('/')
os.makedirs(dest, exist_ok=True)
L = 975
r = PdfReader(pdf)
ids = {p.indirect_reference.idnum: i + 1 for i, p in enumerate(r.pages)}

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(['pdftoppm', '-scale-to-x', str(L * 2), '-scale-to-y', '-1', '-png', pdf, f'{tmp}/p'], check=True)
    fs = sorted(glob.glob(f'{tmp}/p-*.png'))
    assert len(fs) == len(r.pages), (len(fs), len(r.pages))
    pags = []
    for i, (f, pg) in enumerate(zip(fs, r.pages), 1):
        im = Image.open(f).convert('RGB')
        h = round(im.height * L / im.width)
        im.resize((L, h), Image.LANCZOS).save(f'{dest}/{i:02d}.webp', 'WEBP', quality=80, method=6)
        W, H = float(pg.mediabox.width), float(pg.mediabox.height)
        links = []
        for an in pg.get('/Annots') or []:
            o = an.get_object()
            if o.get('/Subtype') != '/Link':
                continue
            x0, y0, x1, y1 = [float(v) for v in o['/Rect']]
            alvo = None
            A = o.get('/A')
            if A is not None:
                A = A.get_object()
                if A.get('/URI'):
                    alvo = {'u': str(A['/URI'])}
                elif A.get('/S') == '/GoTo':
                    d = A['/D']
                    d = d.get_object() if hasattr(d, 'get_object') else d
                    if isinstance(d, list) and hasattr(d[0], 'idnum') and d[0].idnum in ids:
                        alvo = {'p': ids[d[0].idnum]}
            elif o.get('/Dest') is not None:
                d = o['/Dest']
                if isinstance(d, list) and hasattr(d[0], 'idnum') and d[0].idnum in ids:
                    alvo = {'p': ids[d[0].idnum]}
            if alvo:
                links.append([round(x0 / W * 100, 2), round((H - y1) / H * 100, 2), round((x1 - x0) / W * 100, 2), round((y1 - y0) / H * 100, 2), alvo])
        pags.append({'w': L, 'h': h, 'l': links})

json.dump({'n': len(pags), 'pags': pags}, open(f'{dest}/mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(pags), 'páginas,', sum(len(p['l']) for p in pags), 'clicáveis')
