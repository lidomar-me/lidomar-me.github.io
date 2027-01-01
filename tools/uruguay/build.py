#!/usr/bin/env python3
"""Uruguay Campesino (álbum 39) · publica o álbum e o Caderno da Obra em páginas.

Uso: python3 tools/uruguay/build.py <uruguay-campesino-textos.md>
Lê (fora do site) o arquivo de textos: descrição, prefácio, inspiração, ordem dramática, considerações, ficha,
nomes por idioma, busca/bio/compartilhar e as 20 faixas (ficha, descritivos pt/es, letra).
Grava em data.js: o álbum uruguay-campesino, o Caderno (D.cadernos.uruguay → #uruguay, #uruguay-NN), a bio.
Grava as traduções (tools/uruguay/trad.py) em i18n-fx-*.js, tools/i18n-fx-extra.json e no bloco "Uruguay" do i18n-extra.js.
O áudio já está em audio/f/uruguay-NN.mp3 (256 kbps); a duração vem do arquivo.
Comando de ajuste: corrigir o .md e rodar de novo."""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trad

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TX = open(sys.argv[1], encoding='utf-8').read()
SLUG, BASE = 'uruguay-campesino', 'uruguay'
TITULO, SUB = 'Uruguay Campesino', 'Entre el campo y la eternidad'
LANCA = '2026-12-31T09:00:00-03:00'
CAB, FAIXAS = TX.split('# FAIXAS', 1)

def secao(num):
    return re.search(rf'^## {num}\. [^\n]*\n(.*?)(?=^## |^---|\Z)', CAB, re.S | re.M).group(1).strip()
def limpa(s):
    return re.sub(r'\s+', ' ', s.replace('*', '')).strip()
def pars(txt):
    return [limpa(p) for p in re.split(r'\n\s*\n', txt) if p.strip()]
def campo(rot):
    return limpa(re.search(rf'\*\*{rot}:\*\*\s*(.+?)(?=\n\s*\n\*\*|\n---|\Z)', secao(9), re.S).group(1))

# ---------------- textos gerais ----------------
d = pars(secao(2))
assert d[0].startswith(TITULO) and d[-1].endswith('\nLidomar') or d[-1].endswith(' Lidomar'), d[-1][-20:]
d = d[1:]; d[-1] = d[-1][:-len(' Lidomar')]
DESC_ALBUM = '\n\n'.join(d)
SEO_T, SEO_D = campo('Título de busca'), campo('Descrição de busca')
GENEROS = [g.strip() for g in campo('Gêneros').split(',')]
BIO_PT = campo('Parágrafo para a bio')
COMP = re.search(r'\*\*Texto de compartilhamento:\*\*\s*(.*?)\n---', secao(9) + '\n---', re.S).group(1).strip()
COMP = '\n\n'.join(pars(COMP))
assert len(SEO_T) <= 60 and len(SEO_D) <= 160, (len(SEO_T), len(SEO_D))

# blocos (atos) da ordem dramática
ATOS, ord_txt = [], secao(5)
for rom, nome, a, b, desc in re.findall(r'^- \*\*([IV]+) · (.+?) \((\d\d) a (\d\d)\)\.\*\* (.+)$', ord_txt, re.M):
    ATOS.append([f'{rom} · {nome}', limpa(desc), list(range(int(a), int(b) + 1))])
assert [n for x in ATOS for n in x[2]] == list(range(1, 21)), ATOS
ord_fim = pars(re.sub(r'^- .*$', '', ord_txt, flags=re.M))

# ---------------- faixas ----------------
FX = {}
pedacos = re.split(r'^## 39\.(\d\d) (.+)$', FAIXAS, flags=re.M)
for i in range(1, len(pedacos), 3):
    n, tit, c = int(pedacos[i]), pedacos[i + 1].strip(), pedacos[i + 2]
    meta = {}
    for linha in re.findall(r'^- (.+)$', c.split('**Descritivo')[0], re.M):
        for par in ([linha] if linha.startswith('Direção musical') else linha.split(' · ')):
            if ': ' in par: k, v = par.split(': ', 1); meta[k.strip()] = v.strip()
    dur = meta['Duração']
    pt = limpa(re.search(r'\*\*Descritivo \(pt\):\*\* (.+)', c).group(1))
    es = limpa(re.search(r'\*\*Descritivo \(es\):\*\* (.+)', c).group(1))
    corpo = c.split('**Letra**', 1)[1].strip()
    letra = [] if corpo.startswith('Faixa instrumental') else \
        [[limpa(l) for l in est.split('\n') if l.strip()] for est in re.split(r'\n\s*\n', corpo) if est.strip()]
    ato = next(x[0] for x in ATOS if n in x[2])
    FX[n] = {'titulo': tit, 'ato': ato, 'genero': meta['Linguagem'], 'dur': dur, 'info': pt, 'tema': pt, 'es': es,
             'direcao': f"Andamento: {meta['Andamento']}\nDireção musical: {meta['Direção musical']}\nVoz: {meta['Voz']}",
             'letra': letra, 'voz': meta['Voz']}
assert sorted(FX) == list(range(1, 21)), sorted(FX)
assert [n for n in FX if not FX[n]['letra']] == [6, 10, 14, 17], [n for n in FX if not FX[n]['letra']]
seg = sum(int(f['dur'].split(':')[0]) * 60 + int(f['dur'].split(':')[1]) for f in FX.values())
assert abs(seg - (80 * 60 + 44)) <= 2, seg   # soma das durações arredondadas: 80:43; o total real é 80:44

# nomes por idioma (seção 8)
NOMES = {}
for k, orig, en, de in re.findall(r'^\| (\d\d|Álbum|Subtítulo) \| (.+?) \| (.+?) \| (.+?) \|$', secao(8), re.M):
    NOMES[k] = (orig.strip(), en.strip(), de.strip())
for n in FX: assert NOMES[f'{n:02d}'][0] == FX[n]['titulo'], (n, NOMES[f'{n:02d}'], FX[n]['titulo'])
assert NOMES['Álbum'][1:] == (trad.TITULO[0], trad.TITULO[2]) and NOMES['Subtítulo'][1:] == (trad.SUB[0], trad.SUB[2])

# ---------------- caderno ----------------
cred = [[k, v] for k, v in (l.split(': ', 1) for l in re.findall(r'^- (.+)$', secao(7), re.M) if ': ' in l)]
cred_extra = [l for l in re.findall(r'^- (.+)$', secao(7), re.M) if ': ' not in l]
C = {'slug': SLUG, 'base': BASE, 'titulo': TITULO, 'sub': 'Caderno da Obra · ' + SUB,
     'atos': ATOS,
     'secoes': [{'id': 'prefacio', 'tit': 'Prefácio', 'sub': 'O campo como maneira de olhar a vida.', 'blocos': [{'p': pars(secao(3))}]},
                {'id': 'inspiracao', 'tit': 'Inspiração', 'sub': 'A raiz musical e o pensamento.', 'blocos': [{'p': pars(secao(4))}]},
                {'id': 'ordem', 'tit': 'Ordem dramática', 'sub': '20 faixas · 80 min 44 s · cinco blocos', 'atos': True, 'blocos': [{'p': ord_fim}]}],
     'finais': [{'id': 'consideracoes', 'tit': 'Considerações finais', 'sub': 'O que se guarda e o que se reparte.', 'blocos': [{'p': pars(secao(6))}]},
                {'id': 'ficha', 'tit': 'Ficha técnica', 'sub': TITULO + ' · ' + SUB, 'creditos': cred, 'nota': ' · '.join(cred_extra)}],
     'faixas': {str(n): {k: v for k, v in FX[n].items() if k not in ('es', 'voz')} for n in sorted(FX)},
     'rotulos': {'tema': 'Descritivo', 'direcao': 'A ficha'},
     'semLetra': 'Faixa instrumental.'}

# ---------------- álbum ----------------
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
velho = next((a for a in D['albuns'] if a['slug'] == SLUG), None)
def probe(p, *a):
    return subprocess.run(['ffprobe', '-v', 'error', *a, '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip()
LINKS = [['Suno', 'https://suno.com/album/ac57eb48-9954-4c2c-813e-da46bed4a673', 'suno']] + [l for l in next(a for a in D['albuns'] if a['slug'] == 'eras')['links'] if l[2] != 'suno']
fx = []
for n in range(1, 21):
    au = f'audio/f/uruguay-{n:02d}.mp3'; p = os.path.join(RAIZ, au)
    assert os.path.exists(p), au
    sg = round(float(probe(p, '-show_entries', 'format=duration')), 3)
    d = int(FX[n]['dur'].split(':')[0]) * 60 + int(FX[n]['dur'].split(':')[1])
    assert abs(sg - d) <= 2.5, (n, FX[n]['dur'], sg)
    fx.append({'n': n, 'title': f"39.{n:02d} {FX[n]['titulo']}", 'dur': FX[n]['dur'], 'desc': FX[n]['info'],
               'audio': au, 'seg': sg, 'of': 0, 'pv': sg, 'completa': True})
    if os.path.exists(os.path.join(RAIZ, f'img/faixas/uruguay-{n:02d}-1200.webp')):   # imagem da faixa (padrão do Eras)
        fx[-1].update({'imgBase': f'img/faixas/uruguay-{n:02d}', 'imgSz': [320, 720, 1200]})
        C['faixas'][str(n)].update({'img': f'img/faixas/uruguay-{n:02d}', 'alt': trad.CENA[n][0]})
    vt = next((x for x in (velho or {}).get('faixas', []) if x['n'] == n), {})
    if vt.get('sync'): fx[-1]['sync'] = vt['sync']   # letra sincronizada (tools/letras/sincroniza.py) se mantém
pdf_v = (velho or {}).get('cadPdf', 'cadernos/uruguay-campesino.pdf?v=1')
ALBUM = {'slug': SLUG, 'titulo': TITULO, 'sub': SUB,
         'tituloTr': {'en': trad.TITULO[0], 'es': TITULO, 'de': trad.TITULO[2]},
         'coletanea': None, 'num': None, 'numObra': 39, 'ano': '2026', 'status': 'publicado', 'lanca': LANCA, 'destaqueDias': 7,
         'desc': DESC_ALBUM, 'compartilhar': COMP, 'links': LINKS, 'capa': 'img/capas/uruguay-campesino', 'qtd': 20,
         'cores': ['#B98A57', '#E8DCC8', '#3E4A50', '#232A2E'], 'rotulo': 'Álbum', 'ordem': 23, 'duracao': 'PT80M44S',
         'cadPdf': pdf_v, 'genero': 'Folk rioplatense', 'lingua': 'es-UY',
         'seo': {'t': SEO_T, 'd': SEO_D, 'g': ['Folk rioplatense'] + GENEROS[1:], 'og': 'img/og/uruguay-campesino.jpg'},
         'faixas': fx}
if os.path.exists(os.path.join(RAIZ, 'cadernos/folhear', SLUG, 'mapa.json')): ALBUM['folhear'] = f'cadernos/folhear/{SLUG}/'   # gerado por tools/cadgen/gen.py
if velho: D['albuns'][D['albuns'].index(velho)] = ALBUM
else: D['albuns'].insert(next(i for i, a in enumerate(D['albuns']) if a['slug'] == 'eras'), ALBUM)
D['cadernos'][BASE] = C
bio = {'pt': BIO_PT, **trad.BIO}
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') != SLUG] + [{'album': SLUG, 'apos': 1, 'p': bio}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------------- traduções ----------------
L = ['en', 'es', 'de']
UPD = {lg: {'t': {}, 's': {}} for lg in L}
for n in range(1, 21):
    nome = {'en': NOMES[f'{n:02d}'][1], 'es': FX[n]['titulo'], 'de': NOMES[f'{n:02d}'][2]}
    for lg in L:
        if nome[lg] != FX[n]['titulo']: UPD[lg]['t'][fx[n - 1]['title']] = f'39.{n:02d} {nome[lg]}'
        UPD[lg]['s'][FX[n]['info']] = FX[n]['es'] if lg == 'es' else trad.DESC[n][0 if lg == 'en' else 1]
        lin, anda, dire, voz = trad.F[n][lg]; R = trad.ROT[lg]
        UPD[lg]['s'][FX[n]['direcao']] = f'{R[1]}: {anda}\n{R[2]}: {dire}\n{R[3]}: {voz}'
        UPD[lg]['s'][FX[n]['genero']] = lin
for n in trad.CENA:
    for i, lg in enumerate(L): UPD[lg]['s'][trad.CENA[n][0]] = trad.CENA[n][i + 1]
for lg, g in zip(L, ('Río de la Plata folk', 'Folk rioplatense', 'Folk vom Río de la Plata')): UPD[lg]['s']['Folk rioplatense'] = g
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json')
J = json.load(open(pj, encoding='utf-8'))
for lg in L:
    J[lg]['t'].update(UPD[lg]['t']); J[lg]['s'].update(UPD[lg]['s'])
    p = os.path.join(RAIZ, f'i18n-fx-{lg}.js'); t = open(p, encoding='utf-8').read()
    obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1])
    obj['t'].update(UPD[lg]['t']); obj['s'].update(UPD[lg]['s'])
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
CT = [(DESC_ALBUM,) + (trad.ALB[0], trad.ALB[1], trad.ALB[2]), (COMP,) + trad.COMP]
UI = [(SUB,) + trad.SUB]
p = os.path.join(RAIZ, 'i18n-extra.js'); t = open(p, encoding='utf-8').read()
t = re.sub(r'\n/\* Uruguay · início \*/.*?/\* Uruguay · fim \*/\n', '\n', t, flags=re.S)
bloco = ('\n/* Uruguay · início */\n(() => {\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         '})();\n/* Uruguay · fim */\n')
open(p, 'w', encoding='utf-8').write(t.rstrip('\n') + '\n' + bloco)
print(f'ok · {len(fx)} faixas · {sum(len(f["letra"]) for f in FX.values())} estrofes · {len(cred)} créditos · seo {len(SEO_T)}/{len(SEO_D)}')
