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
# destinos com nome (/Dest "capa", como nos PDFs do Eras): nome → página
NOMES = {}
for k, v in (r.named_destinations or {}).items():
    try: NOMES[str(k)] = r.get_destination_page_number(v) + 1
    except Exception: pass
def destino(d):
    d = d.get_object() if hasattr(d, 'get_object') else d
    if isinstance(d, list) and d and hasattr(d[0], 'idnum') and d[0].idnum in ids: return {'p': ids[d[0].idnum]}
    if isinstance(d, str) and str(d) in NOMES: return {'p': NOMES[str(d)]}
    return None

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
            r4 = [float(v) for v in o['/Rect']]   # alguns PDFs gravam o retângulo de cima para baixo: normaliza
            x0, x1, y0, y1 = min(r4[0], r4[2]), max(r4[0], r4[2]), min(r4[1], r4[3]), max(r4[1], r4[3])
            alvo = None
            A = o.get('/A')
            if A is not None:
                A = A.get_object()
                if A.get('/URI'):
                    alvo = {'u': str(A['/URI'])}
                elif A.get('/S') == '/GoTo':
                    alvo = destino(A['/D'])
            elif o.get('/Dest') is not None:
                alvo = destino(o['/Dest'])
            if alvo:
                links.append([round(x0 / W * 100, 2), round((H - y1) / H * 100, 2), round((x1 - x0) / W * 100, 2), round((y1 - y0) / H * 100, 2), alvo])
        pags.append({'w': L, 'h': h, 'l': links})

json.dump({'n': len(pags), 'pags': pags}, open(f'{dest}/mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(pags), 'páginas,', sum(len(p['l']) for p in pags), 'clicáveis')
