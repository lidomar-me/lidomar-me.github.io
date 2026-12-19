#!/usr/bin/env python3
"""Letra sincronizada (t.sync = [[início, fim, verso], ...]) a partir da letra do Caderno da Obra e do áudio da faixa.

Passo 1 (reconhecimento, uma vez por faixa, ~0,5× o tempo da música em CPU):
  pip install faster-whisper   ·   python3 tools/letras/asr.py small audio/f/<slug>-NN.mp3 <pasta>/NN.json
Passo 2 (este script): alinha os versos do caderno às palavras reconhecidas e grava em data.js.
  python3 tools/letras/sincroniza.py <slug do álbum> <base do caderno> <pasta com NN.json>
A letra exibida é sempre a do caderno; o áudio só dá os tempos. Linhas de crédito ("Letra e música: …") ficam de fora.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alinha import alinha
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
slug, base, pasta = sys.argv[1:4]
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
A = next(a for a in D['albuns'] if a['slug'] == slug)
C = D['cadernos'][base]['faixas']
for t in A['faixas']:
    n = t['n']; js = os.path.join(pasta, f'{n:02d}.json')
    letra = [[l for l in e if not re.match(r'\s*Letra e música', l)] for e in C.get(str(n), {}).get('letra', [])]
    letra = [e for e in letra if e]
    if not letra or not os.path.exists(js): continue
    out, cob = alinha('\n\n'.join('\n'.join(e) for e in letra), json.load(open(js)), t['seg'])
    t['sync'] = out
    print(f'{n:02d} {t["title"]}: {len(out)} versos, {round(cob * 100)}% reconhecidos' + ('  ← conferir' if cob < .7 else ''))
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
