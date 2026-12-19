#!/usr/bin/env python3
"""Liga os áudios de um álbum às faixas, no padrão do site desde 19/12/2026: MP3 256 kbps, 44,1 kHz, com metadados.

Uso: python3 tools/audio/faixas.py <slug> <metadados.md> <arquivo ou pasta> [...]
- Acha a faixa de cada arquivo pelo título (do metadados .md ou do data.js) ou pelo número no começo do nome (35.03, 35_03, 03 …).
- Aceita WAV, FLAC, MP3, M4A. Converte para MP3 256 kbps CBR (se a origem for MP3 de 256 kbps ou menos, só copia, para não perder mais).
- Grava título, artista, álbum, gênero, número da faixa e o comentário do .md (formato do Crítico Musical IA).
- Não muda o status do álbum: faixas novas ficam bloqueadas até o lançamento (as antecipadas continuam tocando).
"""
import json, os, re, shutil, subprocess, sys, tempfile, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
slug, meta_md, entradas = sys.argv[1], sys.argv[2], sys.argv[3:]
norm = lambda t: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', t.lower()).encode('ascii', 'ignore').decode())

# metadados .md (# Album / ## Faixa N, campos chave: valor)
META, ALB_META = {}, {}
TXT_MD = open(meta_md, encoding='utf-8').read() if meta_md and os.path.exists(meta_md) else ''
if re.search(r'^## \d+\.\d{2} ', TXT_MD, re.M):
    # formato em tabelas (9 de Dante): "## 37.01 Título", tabela | Campo | Valor | e o comentário num bloco ```
    comum = TXT_MD.split('\n## ')[1] if '\n## ' in TXT_MD else ''
    tab = dict(re.findall(r'^\| ([^|]+?) \| ([^|]+?) \|$', comum, re.M))
    ALB_META.update({'album': tab.get('Álbum'), 'artista': tab.get('Artista'), 'artista_album': tab.get('Artista do álbum'), 'genero': tab.get('Gênero'),
                     'compositor': tab.get('Compositor'), 'copyright': tab.get('Direitos autorais'), 'editora': tab.get('Editora / Gravadora'), 'url': tab.get('URL')})
    for bloco in re.split(r'^## (?=\d+\.\d{2} )', TXT_MD, flags=re.M)[1:]:
        n = int(bloco.split()[0].split('.')[1])
        t = dict(re.findall(r'^\| ([^|]+?) \| ([^|]+?) \|$', bloco, re.M))
        com = re.search(r'```\n(.*?)\n```', bloco, re.S)
        META[n] = {'titulo': t.get('Título'), 'genero': t.get('Gênero'), 'comentario': com.group(1).strip() if com else '', 'nome': bloco.split('\n')[0].split(' ', 1)[1].strip()}
    TXT_MD = ''
if TXT_MD:
    atual = ALB_META
    for l in TXT_MD.split('\n'):
        m = re.match(r'## Faixa (\d+)', l)
        if m: atual = META.setdefault(int(m.group(1)), {}); continue
        m = re.match(r'(\w+):\s*(.*)', l.strip())
        if m: atual[m.group(1)] = m.group(2)

s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
A = next(a for a in D['albuns'] if a['slug'] == slug)
FX = {t['n']: t for t in A['faixas']}
# o upload troca letras acentuadas por "_" ou as apaga: compara o título com e sem as letras acentuadas
sem_acento = lambda t: re.sub(r'[^a-z0-9]', '', re.sub(r'[^\x00-\x7f]', '', t.lower()))
por_titulo = {}
for n, t in FX.items():
    tit = META.get(n, {}).get('nome') or META.get(n, {}).get('titulo') or t['title']
    por_titulo[norm(tit)] = n; por_titulo[sem_acento(tit)] = n
arqs = []
for e in entradas:
    arqs += [os.path.join(e, f) for f in sorted(os.listdir(e))] if os.path.isdir(e) else [e]
def faixa_de(p):
    nome = re.sub(r'^[0-9a-f]{8}-', '', os.path.splitext(os.path.basename(p))[0])   # tira o prefixo do upload
    m = re.match(r'(?:\d{2}[._ -])?(\d{1,2})[._ -]', nome)
    base = re.sub(r'^[\d._ -]+', '', nome)
    for k in (norm(base), sem_acento(base)):
        if k in por_titulo: return por_titulo[k]
    if m and int(m.group(1)) in FX: return int(m.group(1))
    return None

def info(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,bit_rate,format_name:stream=sample_rate', '-of', 'json', p], capture_output=True, text=True)
    j = json.loads(r.stdout); f = j['format']
    return float(f['duration']), int(f.get('bit_rate') or 0), f['format_name'], int(j['streams'][0].get('sample_rate') or 0)

feitas = []
for p in arqs:
    if not re.search(r'\.(wav|flac|mp3|m4a|aiff?)$', p, re.I): continue
    n = faixa_de(p)
    if n is None: print('não reconheci:', os.path.basename(p)); continue
    mt = META.get(n, {})
    dest = f'audio/f/{slug}-{n:02d}.mp3'
    dur, br, fmt, sr = info(p)
    tags = ['-metadata', f'title={mt.get("titulo") or FX[n]["title"]}', '-metadata', f'artist={ALB_META.get("artista", "Lidomar")}',
            '-metadata', f'album_artist={ALB_META.get("artista_album", "Lidomar")}', '-metadata', f'album={ALB_META.get("album") or A["titulo"]}',
            '-metadata', f'track={n}/{len(FX)}', '-metadata', f'date={A.get("ano", "")}']
    if mt.get('genero') or ALB_META.get('genero'): tags += ['-metadata', f'genre={mt.get("genero") or ALB_META["genero"]}']
    for k, tag in (('compositor', 'composer'), ('copyright', 'copyright'), ('editora', 'publisher')):
        if ALB_META.get(k): tags += ['-metadata', f'{tag}={ALB_META[k]}']
    if mt.get('comentario'): tags += ['-metadata', f'comment={mt["comentario"]}']
    tmp = tempfile.mktemp(suffix='.mp3')
    if fmt == 'mp3' and br and br <= 260000 and sr in (44100, 48000):
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', p, '-map', '0:a', '-c', 'copy', '-map_metadata', '-1'] + tags + ['-id3v2_version', '3', tmp]
    else:
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', p, '-map', '0:a', '-map_metadata', '-1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '256k'] + tags + ['-id3v2_version', '3', tmp]
    subprocess.run(cmd, check=True)
    shutil.move(tmp, os.path.join(RAIZ, dest))
    sg = round(info(os.path.join(RAIZ, dest))[0], 3)
    t = FX[n]; t.update({'audio': dest, 'seg': sg, 'of': 0, 'pv': sg, 'completa': True})
    real = f'{int(sg // 60)}:{int(sg % 60):02d}'
    feitas.append((n, real, t.get('dur')))
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
for n, real, lista in sorted(feitas):
    print(f'{n:02d} {FX[n]["title"]}: {real}' + (f'  (lista: {lista})' if lista and lista != real else ''))
falta = [n for n in sorted(FX) if not FX[n].get('audio')]
print(f'{len(FX) - len(falta)} de {len(FX)} faixas com áudio' + (f'; faltam {falta}' if falta else ''))
