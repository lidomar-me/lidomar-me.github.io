#!/usr/bin/env python3
"""MOTION: Leaving Behind (álbum 40) · publica o álbum, no lugar do antigo "em breve" MOTION 31.

Uso: python3 tools/leaving/build.py <40-leaving-behind-metatags.md> <pasta com a capa e os 6 relógios>
- álbum leaving-behind em D.albuns, na posição do motion-31-leavingbehind (que deixa de existir);
  D.redirA leva o endereço antigo (#a-motion-31-leavingbehind, ?a=…) ao novo;
- renumera os outros álbuns "em breve" da MOTION de 32–40 para 41–49 (só num e rótulo);
- páginas das faixas sem Caderno: D.cadernos.leaving com soFaixas (#leaving-01…30; #leaving leva ao álbum);
- imagens: capa (img/capas), og (img/og), os seis relógios alternando R1…R6 nas faixas (img/faixas/leaving-behind);
- traduções (tools/leaving/trad.py) em i18n-fx-*.js, tools/i18n-fx-extra.json e no bloco "Leaving" do i18n-extra.js.
O áudio já está em audio/f/leaving-behind-NN.mp3 (256 kbps). Comando de ajuste: corrigir o .md e rodar de novo."""
import json, os, re, shutil, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trad, ficha

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TX, IMG = open(sys.argv[1], encoding='utf-8').read(), sys.argv[2]
SLUG, BASE, VELHO = 'leaving-behind', 'leaving', 'motion-31-leavingbehind'
TITULO, SUB = 'MOTION: Leaving Behind', 'Deixando Para Trás'
LANCA = '2027-01-01T20:00:00-03:00'
BLOCOS = [('I · Last Look', 1, 8), ('II · Open Gate', 9, 15), ('III · First Mile', 16, 22), ('IV · No Turning Back', 23, 30)]
RELOGIOS = [('1 Leaving Behind BULOVA.jpeg', 'ouro'), ('1 Leaving Behind em Black e Jade.png', 'ouro'), ('1 Leaving Behind ROLEX Jade.png', 'ouro'),
            ('1 Leaving Behind ROLEX pista molhada.png', 'aco'), ('Relógio Dourado no Veludo Verde.png', 'ouro'), ('Relógio GMT de luxo em destaque.png', 'aco')]
def limpa(s): return re.sub(r'\s+', ' ', s.replace('*', '')).strip()
def mmss(s): s = round(s); return f'{s // 60}:{s % 60:02d}'

# ---------------- textos ----------------
alb = re.search(r'## Álbum\s*```\n(.*?)```', TX, re.S).group(1).strip().split('\n')
assert alb[0].startswith(TITULO) and alb[-1].strip() == 'Lidomar', alb[:1]
DESC = '\n\n'.join(limpa(p) for p in re.split(r'\n\s*\n', '\n'.join(alb[1:-1]).strip()) if p.strip())
FX = {}
for n, tit, corpo in re.findall(r'^## 40\.(\d\d) (.+?)\n(.*?)(?=^## 40\.|^# |\Z)', TX, re.S | re.M):
    n = int(n); gen = re.search(r'^\| Gênero \| (.+?) \|$', corpo, re.M).group(1).strip()
    com = re.search(r'\*\*Comentário / descrição\*\*\s*```\n(.*?)\n\s*\n', corpo, re.S).group(1)
    bloco = re.search(r'Bloco ([IV]+ · [^.]+)\.', corpo).group(1)
    FX[n] = {'titulo': tit.strip(), 'genero': gen, 'info': limpa(com), 'bloco': bloco}
assert sorted(FX) == list(range(1, 31)), sorted(FX)
for nome, a, b in BLOCOS:
    for n in range(a, b + 1): assert FX[n]['bloco'] == nome, (n, FX[n]['bloco'], nome)
for n in FX: assert FX[n]['info'] in FX[n]['info'] and n in trad.DESC and FX[n]['genero'] in trad.GEN, n

# ---------------- imagens ----------------
def webps(src, base, tam=(320, 720, 1200), jpg=True):
    im = Image.open(src).convert('RGB'); assert im.width == im.height, (src, im.size)
    for z in tam: im.resize((z, z), Image.LANCZOS).save(f'{base}-{z}.webp', quality=82, method=6)
    if jpg: im.resize((720, 720), Image.LANCZOS).save(f'{base}-720.jpg', quality=85, optimize=True, progressive=True)
    return im
os.makedirs(os.path.join(RAIZ, 'img/capas/orig'), exist_ok=True)
capa = webps(os.path.join(IMG, 'MOTION Capa.png'), os.path.join(RAIZ, 'img/capas', SLUG), jpg=False)
shutil.copy(os.path.join(IMG, 'MOTION Capa.png'), os.path.join(RAIZ, 'img/capas/orig', SLUG + '-capa.png'))
capa.resize((600, 600), Image.LANCZOS).save(os.path.join(RAIZ, 'img/og', SLUG + '.jpg'), quality=86, optimize=True, progressive=True)
PF = os.path.join(RAIZ, 'img/faixas', SLUG); os.makedirs(PF, exist_ok=True); os.makedirs(os.path.join(RAIZ, 'img/faixas/orig'), exist_ok=True)
for i, (arq, _) in enumerate(RELOGIOS, 1):
    webps(os.path.join(IMG, arq), os.path.join(PF, f'r{i}'))
    shutil.copy(os.path.join(IMG, arq), os.path.join(RAIZ, 'img/faixas/orig', f'{SLUG}-r{i}' + os.path.splitext(arq)[1].lower()))

# ---------------- álbum ----------------
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
idx = next((i for i, a in enumerate(D['albuns']) if a['slug'] in (VELHO, SLUG)), None)
assert idx is not None
antigo = D['albuns'][idx]
ur = next(a for a in D['albuns'] if a['slug'] == 'uruguay-campesino')
LINKS = [l for l in ur['links'] if l[2] != 'suno']
fx, tot = [], 0
for n in range(1, 31):
    au = f'audio/f/{SLUG}-{n:02d}.mp3'; p = os.path.join(RAIZ, au); assert os.path.exists(p), au
    sg = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout), 3)
    tot += sg; FX[n]['dur'] = mmss(sg)
    r = (n - 1) % 6 + 1
    # título sem o prefixo 40.NN: o número simples (1 a 30) já aparece na lista
    fx.append({'n': n, 'title': FX[n]['titulo'], 'dur': FX[n]['dur'], 'desc': FX[n]['info'], 'audio': au, 'seg': sg, 'of': 0, 'pv': sg,
               'completa': True, 'imgBase': f'img/faixas/{SLUG}/r{r}', 'imgSz': [320, 720, 1200]})
    vt = next((x for x in antigo.get('faixas', []) if x.get('n') == n and antigo['slug'] == SLUG), {})
    if vt.get('sync'): fx[-1]['sync'] = vt['sync']
t = round(tot); DUR = f'PT{t // 3600}H{t % 3600 // 60}M{t % 60}S'
ALBUM = {'slug': SLUG, 'titulo': TITULO, 'sub': SUB, 'coletanea': 'motion', 'num': 40, 'numObra': 40, 'ano': '2026', 'status': 'publicado',
         'lanca': LANCA, 'destaqueDias': 7, 'desc': DESC,
         'compartilhar': 'Acabou de sair MOTION: Leaving Behind, de Lidomar: 30 faixas instrumentais para o momento de partir. Ouça em lidomar.art.',
         'links': LINKS, 'capa': 'img/capas/' + SLUG, 'qtd': 30, 'cores': ['#C9A24A', '#E6DEC8', '#1F4A35', '#132C20'], 'rotulo': 'MOTION 40',
         'ordem': antigo.get('ordem', 131), 'duracao': DUR, 'genero': 'Instrumental / World Folk',
         'seo': {'t': 'MOTION: Leaving Behind · World folk instrumental · Lidomar',
                 'd': 'Leaving Behind: 30 faixas instrumentais sobre o momento de partir, de viola nordestina e folk celta a roots rock e metais dos Bálcãs. Álbum 40 da MOTION.',
                 'g': ['Instrumental / World Folk'], 'og': f'img/og/{SLUG}.jpg'},
         'faixas': fx}
assert len(ALBUM['seo']['t']) <= 60 and len(ALBUM['seo']['d']) <= 160
D['albuns'][idx] = ALBUM
for c in D['coletaneas']:
    if c['slug'] == 'motion': c['albuns'] = [SLUG if x == VELHO else x for x in c['albuns']]
D['redirA'] = {**D.get('redirA', {}), VELHO: SLUG}
# renumeração da MOTION (41–49), só os álbuns ainda "em breve"
for a in D['albuns']:
    m = re.match(r'^motion-(\d\d)-', a['slug'])
    if a.get('coletanea') == 'motion' and a['status'] == 'em-breve' and m and 32 <= int(m.group(1)) <= 40:
        a['num'] = int(m.group(1)) + 9; a['rotulo'] = f"MOTION {a['num']}"

# ficha em linhas curtas: Gênero · Andamento · Instrumentos · Voz · Bloco · Duração · Ano (+ "Faixa instrumental")
def fichaTxt(n, lg):
    d, gen, anda, inst, voz, bloco, ano = ficha.FICHA[n]
    assert d == FX[n]['info'], n
    assert bloco == FX[n]['bloco'].split(' · ', 1)[1], (n, bloco)
    Rl = trad.FROT[lg]
    if lg != 'pt': anda = anda.replace(' a ', trad.ATE[lg]); voz = trad.VOZ[lg]
    return '\n'.join([f'{Rl[0]}: {gen}', f'{Rl[1]}: {anda}', f'{Rl[2]}: {inst}', f'{Rl[3]}: {voz}', f'{Rl[4]}: {bloco}', f"{Rl[5]}: {FX[n]['dur']}", f'{Rl[6]}: {ano}', Rl[7]])
# páginas das faixas, sem Caderno da Obra
R = trad.ROT['pt']
D['cadernos'][BASE] = {'slug': SLUG, 'base': BASE, 'titulo': TITULO, 'sub': SUB, 'soFaixas': True,
    'atos': [[nome, '', list(range(a, b + 1))] for nome, a, b in BLOCOS], 'secoes': [], 'finais': [],
    'faixas': {str(n): {'titulo': FX[n]['titulo'], 'ato': FX[n]['bloco'], 'genero': FX[n]['genero'], 'dur': FX[n]['dur'], 'info': FX[n]['info'], 'tema': FX[n]['info'],
                        'direcao': fichaTxt(n, 'pt'), 'letra': [],
                        'img': f'img/faixas/{SLUG}/r{(n - 1) % 6 + 1}', 'alt': trad.ALT[RELOGIOS[(n - 1) % 6][1]][0], 'altFixo': True} for n in range(1, 31)},
    'rotulos': {'tema': 'Descritivo', 'direcao': 'Ficha'}, 'semLetra': 'Faixa instrumental.'}
BIO_PT = ('MOTION: Leaving Behind é o primeiro álbum da coletânea MOTION, música de companhia para viagem. São 30 faixas instrumentais sobre o momento de partir, '
          'que atravessam a viola nordestina, o folk-rock celta, o roots rock americano e os metais dos Bálcãs, cada linguagem contaminando a seguinte.')
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') not in (SLUG, VELHO)] + [{'album': SLUG, 'apos': 1, 'p': {'pt': BIO_PT, **trad.BIO}}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------------- traduções ----------------
L = ['en', 'es', 'de']; UPD = {lg: {} for lg in L}
for i, lg in enumerate(L):
    U = UPD[lg]; Rl = trad.ROT[lg]
    for k, v in trad.GEN.items(): U[k] = v[i]
    for n in range(1, 31):
        U[FX[n]['info']] = trad.DESC[n][i]
        U[fichaTxt(n, 'pt')] = fichaTxt(n, lg)
    for k, v in trad.ALT.items(): U[v[0]] = v[i + 1]
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json'); J = json.load(open(pj, encoding='utf-8'))
for lg in L:
    J[lg]['s'].update(UPD[lg])
    p = os.path.join(RAIZ, f'i18n-fx-{lg}.js'); t = open(p, encoding='utf-8').read()
    obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1]); obj['s'].update(UPD[lg])
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
CT = [(DESC,) + trad.ALB, (ALBUM['compartilhar'],) + trad.COMP]
UI = [(SUB,) + trad.SUB, ('Instrumental / World Folk',) + trad.GEN['Instrumental / World Folk'],
      ('Abrir a página da faixa', 'Open the track page', 'Abrir la página de la pista', 'Seite des Titels öffnen'),
      ('Ir para o álbum', 'Go to the album', 'Ir al álbum', 'Zum Album')]
p = os.path.join(RAIZ, 'i18n-extra.js'); t = open(p, encoding='utf-8').read()
t = re.sub(r'\n/\* Leaving · início \*/.*?/\* Leaving · fim \*/\n', '\n', t, flags=re.S)
bloco = ('\n/* Leaving · início */\n(() => {\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         '})();\n/* Leaving · fim */\n')
open(p, 'w', encoding='utf-8').write(t.rstrip('\n') + '\n' + bloco)

# sitemap: o endereço antigo sai, o novo entra no mesmo lugar
p = os.path.join(RAIZ, 'sitemap.xml'); t = open(p, encoding='utf-8').read()
t = t.replace(f'https://lidomar.art/?a={VELHO}</loc>', f'https://lidomar.art/?a={SLUG}</loc>')
open(p, 'w', encoding='utf-8').write(t)
print(f'ok · 30 faixas · {DUR} · {t.count(SLUG)} no sitemap')
