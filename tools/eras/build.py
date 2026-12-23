#!/usr/bin/env python3
"""Eras · O Que Vai Nascer (álbum 38) · publica o álbum e o Caderno da Obra.

Uso: python3 tools/eras/build.py <pasta dos textos> [<pasta dos MP3>]
Lê (fora do site): eras-caderno-da-obra.md (títulos, durações, fichas, letras) e eras-descritivos.md (álbum e faixas).
Grava em data.js: o álbum eras, o Caderno (D.cadernos.eras → #eras, #eras-NN), a bio; retira a reserva de endereços.
Grava as traduções (tools/eras/trad.py) em i18n-fx-*.js, tools/i18n-fx-extra.json e no bloco "Eras" do i18n-extra.js.
Áudio: com a pasta dos MP3, converte cada faixa (associada pela metatag de número) para audio/f/eras-NN.mp3 a 256 kbps,
mantendo as metatags. Comando de ajuste: corrigir o .md e rodar de novo (preserva áudio, seg e sync).
A letra hebraica faz parte do título e vai entre os isoladores U+2068/U+2069 (no HTML vira <bdi lang="he">)."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trad

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TXT, MP3 = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else None)
CAD = open(os.path.join(TXT, 'eras-caderno-da-obra.md'), encoding='utf-8').read()
DES = open(os.path.join(TXT, 'eras-descritivos.md'), encoding='utf-8').read()
SLUG = BASE = 'eras'
TITULO = 'Eras · O Que Vai Nascer'
LANCA = '2026-12-23T19:00:00-03:00'
ATE = '2026-12-25T00:00:00-03:00'   # destaque até o 9 de Dante, que assume à 00:00 de 25/12
from datetime import datetime
DIAS = round((datetime.fromisoformat(ATE) - datetime.fromisoformat(LANCA)).total_seconds() / 86400, 4)
ISO = lambda h: '\u2068' + h + '\u2069'
VAZIO = '– – – – – – – – – –'

def secao(t):
    return re.search(rf'^## {re.escape(t)}\s*$(.*?)(?=^## |\Z)', CAD, re.S | re.M).group(1).strip()
def limpa(s):
    return re.sub(r'\s+', ' ', s.replace('*', '')).strip()
def blocos(txt):
    out = []
    for par in [p.strip() for p in re.split(r'\n\s*\n', txt) if p.strip()]:
        m = re.match(r'\*\*(.+?)\.\*\*\s*(.+)$', par, re.S)
        if m: out.append({'h': m.group(1), 'p': [limpa(m.group(2))]})
        elif par.startswith('- ') and out: out[-1].setdefault('l', []).extend(limpa(l[2:]) for l in par.split('\n') if l.startswith('- '))
        else:
            assert out, par[:60]; out[-1]['p'].append(limpa(par))
    return out

# ---------------- descritivos ----------------
alb = [l.strip() for l in re.search(r'## Álbum\s*```\s*(.*?)```', DES, re.S).group(1).strip().split('\n')]
assert alb[0] == TITULO and alb[-1] == 'Lidomar', alb[:1]
DESC_ALBUM = '\n\n'.join(p for p in '\n'.join(alb[1:-1]).strip().split('\n\n'))
DESC_ALBUM = re.sub(r'\n{3,}', '\n\n', DESC_ALBUM)
DFX = {}
for n, he, txt in re.findall(r'^### 38\.(\d\d) · (\S+) · [\d:]+\n```\n(.*?)\n```', DES, re.M | re.S):
    tit, corpo = txt.split(': ', 1); DFX[int(n)] = (tit, he, corpo.strip())
assert len(DFX) == 22

# ---------------- caderno ----------------
ATOS, FX = [], {}
for bl in re.split(r'^### ', secao('Faixas'), flags=re.M)[1:]:
    cab, _, resto = bl.partition('\n')
    m = re.match(r'([IV]+) · (.+) \((\d+:\d\d)\)$', cab.strip()); rom, nome = m.group(1), m.group(2)
    desc_ato = resto.split('#### ', 1)[0].strip()
    ns = []
    for fx in re.split(r'^#### ', resto, flags=re.M)[1:]:
        cabf, _, txt = fx.partition('\n')
        m = re.match(r'38\.(\d\d) (.+) (\S) \((\d+:\d\d)\)$', cabf.strip())
        n, tit, he, dur = int(m.group(1)), m.group(2), m.group(3), m.group(4)
        ns.append(n)
        cpo = {}
        for linha in re.findall(r'^- (.+)$', txt.split('**A era.**')[0], re.M):
            for par in linha.split(' · ') if not linha.startswith(('Letra:', 'No som:')) else [linha]:
                if ': ' in par: k, v = par.split(': ', 1); cpo[k.strip()] = v.strip()
        letra_he = cpo['Letra']; assert letra_he.startswith(he), (n, letra_he)
        sentido = letra_he[len(he):].lstrip(' ·').strip()
        branco = lambda v: VAZIO if v == '(em branco)' else v
        ficha_pt = '\n'.join([f"Quando: {cpo['Quando']}", f"Letra: {ISO(he)}" + (f' · {sentido}' if sentido else ''),
                              f"Andamento: {cpo['Andamento']} · Clima: {cpo['Clima']}", f"No som: {cpo['No som']}",
                              f"O que morre: {branco(cpo['O que morre'])}", f"O que nasce: {branco(cpo['O que nasce'])}"])
        era = limpa(re.search(r'\*\*A era\.\*\* (.+)', txt).group(1))
        ensina = limpa(re.search(r'\*\*O que ela ensina\.\*\* (.+)', txt).group(1)) if '**O que ela ensina.**' in txt else ''
        fio = limpa(re.search(r'\*\*O fio\.\*\* (.+)', txt).group(1)) if '**O fio.**' in txt else ''
        letra = []
        for est in re.split(r'\n\s*\n', txt.split('**Letra**', 1)[1].strip()):
            ls = [l.rstrip() for l in est.split('\n') if l.strip()]
            if ls and re.match(r'^\*[^*]+\*$', ls[0].strip()) and len(ls) > 1: ls = ls[1:]   # rótulo (Estrofe, Refrão…) não aparece
            ls = [limpa(l) for l in ls]
            if ls: letra.append(ls)
        dt, dhe, dtx = DFX[n]
        assert dt == tit and dhe == he, (n, dt, tit, dhe, he)
        FX[n] = {'titulo': f'{tit} {ISO(he)}', 'he': he, 'ato': nome, 'genero': cpo['Era'], 'dur': dur, 'info': dtx,
                 'tema': era, 'paralelo': ensina, 'fio': fio, 'direcao': ficha_pt, 'letra': letra, 'brasa': n in (1, 13, 22),
                 'cor': re.search(r'^- Paleta: (.+)$', txt, re.M).group(1).split(', ')[3]}
        im = re.search(r'^- Imagem: (img/faixas/eras-\d\d)-1200\.webp$', txt, re.M)   # 2ª edição: uma imagem por faixa
        if im:
            assert im.group(1).endswith(f'{n:02d}') and os.path.exists(os.path.join(RAIZ, im.group(1) + '-720.webp')), (n, im.group(1))
            FX[n]['img'] = im.group(1)
    ATOS.append([nome, desc_ato, ns])
assert sorted(FX) == list(range(1, 23)), sorted(FX)
seg = sum(int(f['dur'].split(':')[0]) * 60 + int(f['dur'].split(':')[1]) for f in FX.values())
assert seg == 88 * 60 + 58, seg

insp = blocos(secao('Inspiração'))
ident = limpa(secao('Identidade visual'))
cred = [[k, re.sub(r'^https://', '', v)] for k, v in re.findall(r'^- ([^:]+): (.+)$', secao('Ficha técnica'), re.M)]
nota_fatos = limpa(secao('Ficha técnica').split('\n\n')[-1])
C = {'slug': SLUG, 'base': BASE, 'titulo': TITULO, 'sub': 'Caderno da Obra · vinte e duas eras',
     'atos': ATOS,
     'secoes': [{'id': 'vinte-e-duas-eras', 'tit': 'Vinte e duas eras', 'sub': 'Da primeira fogueira ao que está nascendo agora.', 'blocos': [{'h': 'As eras', 'p': [limpa(secao('Vinte e duas eras'))]}]},
                {'id': 'prefacio', 'tit': 'Prefácio', 'sub': 'Édipo, Nínive e o medo diante do que é novo.', 'blocos': blocos(secao('Prefácio'))},
                {'id': 'inspiracao', 'tit': 'Inspiração', 'sub': 'A semente, as letras, o som, a voz e a imagem.', 'blocos': insp + [{'h': 'Identidade visual', 'p': [ident]}]},
                {'id': 'ordem', 'tit': 'Ordem dramática', 'sub': '22 faixas · 88 min 58 s · cinco blocos', 'atos': True}]
               + ([{'id': 'imagens', 'tit': 'As imagens', 'sub': 'Uma imagem para cada era.', 'blocos': blocos(secao('As imagens')), 'galeria': True}] if '## As imagens' in CAD else []),
     'finais': [{'id': 'consideracoes', 'tit': 'Considerações finais', 'sub': 'O percurso, os fios e o convite.', 'blocos': blocos(secao('Considerações finais'))},
                {'id': 'ficha', 'tit': 'Ficha técnica', 'sub': TITULO + ' · Lidomar', 'creditos': cred, 'nota': nota_fatos}],
     'faixas': {str(n): FX[n] for n in sorted(FX)},
     'rotulos': {'tema': 'A era', 'paralelo': 'O que ela ensina', 'direcao': 'A ficha', 'fio': 'O fio'},
     'brasa': {'claro': '#d9761b', 'escuro': '#f2ab4e'}}

# ---------------- áudio ----------------
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
velho = next((a for a in D['albuns'] if a['slug'] == SLUG), None)
au = {t['n']: t for t in (velho or {}).get('faixas', [])}
def probe(p, *a):
    return subprocess.run(['ffprobe', '-v', 'error', *a, '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip()
if MP3:
    for f in sorted(os.listdir(MP3)):
        if not f.lower().endswith('.mp3'): continue
        p = os.path.join(MP3, f); tr = probe(p, '-show_entries', 'format_tags=track').split('/')[0]
        n = int(tr) if tr.isdigit() else None
        if not n or not 1 <= n <= 22: continue
        tit = probe(p, '-show_entries', 'format_tags=title')
        assert tit.split(' ')[0] in FX[n]['titulo'], (n, tit)
        dest = f'audio/f/eras-{n:02d}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-map', '0:a', '-c:a', 'libmp3lame', '-b:a', '256k', '-map_metadata', '0', '-id3v2_version', '3', os.path.join(RAIZ, dest)], check=True)
        sg = round(float(probe(os.path.join(RAIZ, dest), '-show_entries', 'format=duration')), 3)
        au.setdefault(n, {}).update({'audio': dest, 'seg': sg, 'of': 0, 'pv': sg, 'completa': True})

# ---------------- álbum ----------------
LINKS = [['Suno', 'https://suno.com/album/ec1fef02-0b5f-4694-abac-1a459e7e3133', 'suno']] + [l for l in next(a for a in D['albuns'] if a['slug'] == 'nove-de-dante')['links'] if l[2] != 'suno']
COMP = ('Eras · O Que Vai Nascer, o novo álbum de Lidomar, já está no ar.\n\nDo fogo à força de hoje, 22 canções folk sobre o que morre e o que nasce em cada era. '
        'Há uma pergunta nesta obra. A resposta tem o seu rosto.\n\nOuça no site, com o Caderno da Obra aberto:')
fx = []
for n in range(1, 23):
    t = {'n': n, 'title': f"38.{n:02d} {FX[n]['titulo']}", 'dur': FX[n]['dur'], 'desc': FX[n]['info']}
    if FX[n].get('img'): t.update({'imgBase': FX[n]['img'], 'imgSz': [320, 720, 1200]})   # imagem da faixa (player e tela bloqueada)
    for k in ('audio', 'seg', 'of', 'pv', 'completa', 'sync'):
        if k in au.get(n, {}): t[k] = au[n][k]
    fx.append(t)
ALBUM = {'slug': SLUG, 'titulo': TITULO, 'tituloTr': {'en': 'Eras · ' + trad.SUB[0], 'es': 'Eras · ' + trad.SUB[1], 'de': 'Eras · ' + trad.SUB[2]}, 'coletanea': None, 'num': None, 'numObra': 38, 'ano': '2026', 'status': 'publicado', 'lanca': LANCA, 'destaqueDias': DIAS,
         'desc': DESC_ALBUM, 'compartilhar': COMP, 'links': LINKS, 'capa': 'img/capas/eras', 'qtd': 22,
         'cores': ['#B0622E', '#E9DFD0', '#1C363B', '#0F1F23'], 'rotulo': 'Álbum', 'ordem': 22, 'duracao': 'PT88M58S',
         'cadPdf': 'cadernos/eras.pdf?v=2', 'folhear': 'cadernos/folhear/eras/', 'genero': 'Folk acústico',
         'seo': {'t': 'Eras · O Que Vai Nascer · álbum de Lidomar',
                 'd': 'Do fogo à força de hoje, 22 canções folk sobre o que morre e o que nasce em cada era. Álbum de Lidomar, com letras e Caderno da Obra.',
                 'g': ['Folk acústico'], 'og': 'img/og/eras.jpg'},
         'faixas': fx}
assert len(ALBUM['seo']['t']) <= 60 and len(ALBUM['seo']['d']) <= 160, (len(ALBUM['seo']['t']), len(ALBUM['seo']['d']))
if velho: D['albuns'][D['albuns'].index(velho)] = ALBUM
else: D['albuns'].insert(next(i for i, a in enumerate(D['albuns']) if a['slug'] == 'nove-de-dante') + 1, ALBUM)
D['cadernos'][BASE] = C
D['reservas'] = [r for r in D.get('reservas', []) if r.get('slug') != SLUG]
if not D['reservas']: del D['reservas']
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') != SLUG] + [{'album': SLUG, 'apos': 1, 'p': trad.BIO}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------------- traduções ----------------
L = ['en', 'es', 'de']
def ficha_tr(n, i, lg):
    v = trad.FICHA[n][lg]; R = trad.ROT[lg]; he = FX[n]['he']
    b = lambda x: VAZIO if x is None else x
    return '\n'.join([f'{R[1]}: {v[1]}', f'{R[2]}: {ISO(he)}' + (f' · {v[2]}' if v[2] else ''), f'{R[3]}: ' + FX[n]['direcao'].split('\n')[2].split(' · ')[0].split(': ', 1)[1] + f' · {R[4]}: {v[3]}',
                      f'{R[5]}: {v[4]}', f'{R[6]}: {b(v[5])}', f'{R[7]}: {b(v[6])}'])
UPD = {lg: {'t': {}, 's': {}} for lg in L}
for n in range(1, 23):
    for i, lg in enumerate(L):
        UPD[lg]['t'][fx[n - 1]['title']] = f"38.{n:02d} {trad.TIT[n][i]} {ISO(FX[n]['he'])}"
        UPD[lg]['s'][FX[n]['info']] = trad.DESC[n][i]
        UPD[lg]['s'][FX[n]['direcao']] = ficha_tr(n, i, lg)
        UPD[lg]['s'][FX[n]['genero']] = trad.FICHA[n][lg][0]
for nome, tr in trad.BLOCOS.items():
    for i, lg in enumerate(L): UPD[lg]['s'][nome] = tr[i]
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json')
J = json.load(open(pj, encoding='utf-8'))
for lg in L:
    J[lg]['t'].update(UPD[lg]['t']); J[lg]['s'].update(UPD[lg]['s'])
    p = os.path.join(RAIZ, f'i18n-fx-{lg}.js'); t = open(p, encoding='utf-8').read()
    obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1])
    obj['t'].update(UPD[lg]['t']); obj['s'].update(UPD[lg]['s'])
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
CT = [(DESC_ALBUM,) + trad.ALB, (COMP,) + trad.COMP]
UI = [(TITULO,) + tuple('Eras · ' + x for x in trad.SUB), ('A ficha', 'The record', 'La ficha', 'Die Karte')]
p = os.path.join(RAIZ, 'i18n-extra.js'); t = open(p, encoding='utf-8').read()
t = re.sub(r'\n/\* Eras · início \*/.*?/\* Eras · fim \*/\n', '\n', t, flags=re.S)
bloco = ('\n/* Eras · início */\n(() => {\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         '})();\n/* Eras · fim */\n')
open(p, 'w', encoding='utf-8').write(t.rstrip('\n') + '\n' + bloco)
sem = [t['n'] for t in fx if not t.get('audio')]
print(f'ok · {len(fx)} faixas · {sum(len(f["letra"]) for f in FX.values())} estrofes · {len(cred)} créditos · destaque {DIAS} dias · sem áudio: {sem or "nenhuma"}')
for t in fx:
    if t.get('seg'):
        d = int(t['dur'].split(':')[0]) * 60 + int(t['dur'].split(':')[1])
        if abs(t['seg'] - d) > 2.5: print('aviso duração', t['n'], t['dur'], t['seg'])
