#!/usr/bin/env python3
"""9 de Dante · liga os MP3 às faixas.

Uso: python3 tools/dante/audios.py <pasta com os MP3>
Aceita nomes que comecem com o número da faixa (37.01, 37-01, 01 …). Copia para audio/f/nove-de-dante-NN.mp3
e grava audio/seg/pv no data.js. Não muda o status: o álbum se libera sozinho em 25/12/2026 00:00 (Brasília)
quando as 18 faixas tiverem áudio. Para liberar antes, rode com --agora.
"""
import json, os, re, shutil, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
pasta = sys.argv[1]
agora = '--agora' in sys.argv
arqs = {}
for f in sorted(os.listdir(pasta)):
    m = re.match(r'(?:37[.\-_ ])?(\d{1,2})\b', f)
    if f.lower().endswith('.mp3') and m and 1 <= int(m.group(1)) <= 18:
        arqs[int(m.group(1))] = os.path.join(pasta, f)

def dur(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True)
    return round(float(r.stdout.strip()), 3)

s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
A = next(a for a in D['albuns'] if a['slug'] == 'nove-de-dante')
for t in A['faixas']:
    p = arqs.get(t['n'])
    if not p:
        continue
    dest = f'audio/f/nove-de-dante-{t["n"]:02d}.mp3'
    shutil.copyfile(p, os.path.join(RAIZ, dest))
    sg = dur(p)
    t.update({'audio': dest, 'seg': sg, 'of': 0, 'pv': sg, 'completa': True})
    lista = f'{int(sg // 60)}:{int(sg % 60):02d}'
    if lista != t['dur']:
        print(f'aviso: faixa {t["n"]:02d} tem {lista} no MP3 e {t["dur"]} no caderno')
if agora:
    A['status'] = 'publicado'
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
falta = [t['n'] for t in A['faixas'] if not t.get('audio')]
# o livro "Nove de Dante" segue a mesma regra: abre na data quando as 18 faixas têm áudio (ou já, com --agora)
subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'dante', 'livro.py')] + ([sys.argv[2]] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else []), check=True)
print(f'{18 - len(falta)} de 18 faixas com áudio' + (f'; faltam {falta}' if falta else '; pronto para 25/12'))
