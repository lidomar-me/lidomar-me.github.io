#!/usr/bin/env python3
"""MOTION · publica um álbum da coletânea no padrão do Leaving Behind (álbum 40), no lugar do antigo "em breve".

Uso: python3 tools/motion/build.py <módulo> <NN-…-metatags.md> <NN-…-comando-site.md> <pasta com a capa e os 6 relógios>
     ex.: python3 tools/motion/build.py suspended_time 41-suspended-time-metatags.md 41-suspended-time-comando-site.md imagens/
- o <módulo> (tools/motion/<módulo>.py) traz slug, blocos, relógios, letras e as traduções en/es/de;
- metatags: descrição do álbum e descritivos (prevalecem); comando: ficha das faixas (seção 5);
- o álbum entra em D.albuns na posição do antigo "em breve" (VELHO), que deixa de existir; D.redirA leva o endereço antigo ao novo;
- páginas só das faixas (#BASE-NN) em D.cadernos[BASE] com soFaixas; (i) descritivo com ficha em linhas;
- nomes das faixas sem prefixo NN.NN (número simples na lista, como no Leaving Behind).
O áudio já deve estar em audio/f/<slug>-NN.mp3 (256 kbps). Comando de ajuste: corrigir os .md e rodar de novo."""
import importlib, json, os, re, shutil, subprocess, sys
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
RAIZ = os.path.dirname(os.path.dirname(AQUI))
A = importlib.import_module(sys.argv[1])
MT, CM, IMG = open(sys.argv[2], encoding='utf-8').read(), open(sys.argv[3], encoding='utf-8').read(), sys.argv[4]
NUM, SLUG, BASE = A.NUM, A.SLUG, A.BASE
L = ['en', 'es', 'de']
ROT = {'pt': ('Gênero', 'Andamento', 'Instrumentos', 'Voz', 'Bloco', 'Duração', 'Ano', 'Faixa instrumental'),
       'en': ('Genre', 'Tempo', 'Instruments', 'Voice', 'Block', 'Length', 'Year', 'Instrumental track'),
       'es': ('Género', 'Tempo', 'Instrumentos', 'Voz', 'Bloque', 'Duración', 'Año', 'Pista instrumental'),
       'de': ('Genre', 'Tempo', 'Instrumente', 'Stimme', 'Block', 'Dauer', 'Jahr', 'Instrumentaltitel')}
def limpa(s): return re.sub(r'\s+', ' ', s.replace('*', '')).strip()
def mmss(s): s = round(s); return f'{s // 60}:{s % 60:02d}'

# ---------------- textos ----------------
alb = re.search(r'## Álbum\s*```\n(.*?)```', MT, re.S).group(1).strip().split('\n')
assert alb[0].startswith(A.TITULO) and alb[-1].strip() == 'Lidomar', alb[:1]
DESC = '\n\n'.join(limpa(p) for p in re.split(r'\n\s*\n', '\n'.join(alb[1:-1]).strip()) if p.strip())
FX = {}
for n, tit, corpo in re.findall(rf'^## {NUM}\.(\d\d) (.+?)\n(.*?)(?=^## {NUM}\.|^# |\Z)', MT, re.S | re.M):
    com = re.search(r'\*\*Comentário / descrição\*\*\s*```\n(.*?)\n\s*\n', corpo, re.S).group(1)
    FX[int(n)] = {'titulo': tit.strip(), 'info': limpa(com)}
Q = len(FX); assert sorted(FX) == list(range(1, Q + 1)), sorted(FX)
for n, desc, fic in re.findall(rf'### {NUM}\.(\d\d) .+?\n- Descritivo: (.+?)\n- Ficha: (.+?)\n', CM):
    n = int(n); assert limpa(desc) == FX[n]['info'], ('descritivo difere', n)
    m = re.match(r'Gênero (.+?) · Andamento (.+?) · Instrumentos (.+?) · Voz: (.+?) · Bloco (.+?) · Duração .+? · (\d{4})$', fic.strip())
    assert m, (n, fic); FX[n].update(zip(('genero', 'anda', 'inst', 'voz', 'bloco', 'ano'), m.groups()))
for nome, a, b in A.BLOCOS:
    for n in range(a, b + 1): assert FX[n]['bloco'] == nome.split(' · ', 1)[1], (n, FX[n]['bloco'], nome)
    for n in range(a, b + 1): FX[n]['ato'] = nome
for n in FX: assert n in A.DESC and FX[n]['genero'] in A.GEN and FX[n]['voz'] in A.VOZ, n

# ---------------- imagens ----------------
def webps(src, base, tam=(320, 720, 1200), jpg=True, centro=None):
    im = Image.open(src).convert('RGB')
    if im.width != im.height:   # arte em retrato/paisagem: recorte quadrado em volta do mostrador (centro = fração da altura/largura), sem tocar no nome
        assert centro is not None, ('imagem não quadrada sem centro de recorte', src, im.size)
        z = min(im.size)
        if im.height > im.width: y = max(0, min(im.height - z, round(centro * im.height - z / 2))); im = im.crop((0, y, z, y + z))
        else: x = max(0, min(im.width - z, round(centro * im.width - z / 2))); im = im.crop((x, 0, x + z, z))
    for z in tam: im.resize((z, z), Image.LANCZOS).save(f'{base}-{z}.webp', quality=82, method=6)
    if jpg: im.resize((720, 720), Image.LANCZOS).save(f'{base}-720.jpg', quality=85, optimize=True, progressive=True)
    return im
os.makedirs(os.path.join(RAIZ, 'img/capas/orig'), exist_ok=True)
capa = webps(os.path.join(IMG, A.CAPA), os.path.join(RAIZ, 'img/capas', SLUG), jpg=False)
shutil.copy(os.path.join(IMG, A.CAPA), os.path.join(RAIZ, 'img/capas/orig', SLUG + '-capa' + os.path.splitext(A.CAPA)[1].lower()))
capa.resize((600, 600), Image.LANCZOS).save(os.path.join(RAIZ, 'img/og', SLUG + '.jpg'), quality=86, optimize=True, progressive=True)
PF = os.path.join(RAIZ, 'img/faixas', SLUG); os.makedirs(PF, exist_ok=True); os.makedirs(os.path.join(RAIZ, 'img/faixas/orig'), exist_ok=True)
for i, (arq, _) in enumerate(A.RELOGIOS, 1):
    webps(os.path.join(IMG, arq), os.path.join(PF, f'r{i}'), centro=getattr(A, 'RECORTE', {}).get(i))
    shutil.copy(os.path.join(IMG, arq), os.path.join(RAIZ, 'img/faixas/orig', f'{SLUG}-r{i}' + os.path.splitext(arq)[1].lower()))

# ---------------- álbum ----------------
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
idx = next(i for i, a in enumerate(D['albuns']) if a['slug'] in (A.VELHO, SLUG))
antigo = D['albuns'][idx]
LINKS = [['Suno', A.SUNO, 'suno']] + [l for l in next(a for a in D['albuns'] if a['slug'] == 'leaving-behind')['links'] if l[2] != 'suno']
fx, tot = [], 0
for n in range(1, Q + 1):
    au = f'audio/f/{SLUG}-{n:02d}.mp3'; p = os.path.join(RAIZ, au); assert os.path.exists(p), au
    sg = round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout), 3)
    tot += sg; FX[n]['dur'] = mmss(sg)
    r = (n - 1) % 6 + 1
    fx.append({'n': n, 'title': FX[n]['titulo'], 'dur': FX[n]['dur'], 'desc': FX[n]['info'], 'audio': au, 'seg': sg, 'of': 0, 'pv': sg,
               'completa': True, 'imgBase': f'img/faixas/{SLUG}/r{r}', 'imgSz': [320, 720, 1200]})
    vt = next((x for x in antigo.get('faixas', []) if x.get('n') == n and antigo['slug'] == SLUG), {})
    if vt.get('sync'): fx[-1]['sync'] = vt['sync']
t = round(tot); DUR = f'PT{t // 3600}H{t % 3600 // 60}M{t % 60}S'
ALBUM = {'slug': SLUG, 'titulo': A.TITULO, 'sub': A.SUB, 'coletanea': 'motion', 'num': NUM, 'numObra': NUM, 'ano': '2026', 'status': 'publicado',
         'lanca': A.LANCA, 'destaqueDias': 7, 'desc': DESC, 'compartilhar': A.COMP, 'links': LINKS, 'capa': 'img/capas/' + SLUG, 'qtd': Q,
         'cores': A.CORES, 'rotulo': f'MOTION {NUM}', 'ordem': antigo.get('ordem'), 'duracao': DUR, 'genero': A.GENERO,
         'seo': {'t': A.SEO_T, 'd': A.SEO_D, 'g': [A.GENERO], 'og': f'img/og/{SLUG}.jpg'}, 'faixas': fx}
assert len(A.SEO_T) <= 60 and len(A.SEO_D) <= 160, (len(A.SEO_T), len(A.SEO_D))
D['albuns'][idx] = ALBUM
for c in D['coletaneas']:
    if c['slug'] == 'motion': c['albuns'] = [SLUG if x == A.VELHO else x for x in c['albuns']]
D['redirA'] = {**D.get('redirA', {}), A.VELHO: SLUG}
ren = []   # confere a numeração 40–49: os "em breve" motion-NN-… com NN antigo 31–40 ficam em NN+9
for a in D['albuns']:
    m = re.match(r'^motion-(\d\d)-', a['slug'])
    if a.get('coletanea') == 'motion' and a['status'] == 'em-breve' and m and a.get('num') != int(m.group(1)) + 9:
        a['num'] = int(m.group(1)) + 9; a['rotulo'] = f"MOTION {a['num']}"; ren.append(a['slug'])

def fichaTxt(n, lg):
    f = FX[n]; R = ROT[lg]; i = L.index(lg) if lg != 'pt' else None
    gen = f['genero'] if lg == 'pt' else A.GEN[f['genero']][i]
    voz = f['voz'] if lg == 'pt' else A.VOZ[f['voz']][i]
    ln = [f'{R[0]}: {gen}', f"{R[1]}: {f['anda']}", f"{R[2]}: {f['inst']}", f'{R[3]}: {voz}', f"{R[4]}: {f['bloco']}", f"{R[5]}: {f['dur']}", f"{R[6]}: {f['ano']}"]
    if n not in A.LETRAS: ln.append(R[7])
    return '\n'.join(ln)
D['cadernos'][BASE] = {'slug': SLUG, 'base': BASE, 'titulo': A.TITULO, 'sub': A.SUB, 'soFaixas': True,
    'atos': [[nome, '', list(range(a, b + 1))] for nome, a, b in A.BLOCOS], 'secoes': [], 'finais': [],
    'faixas': {str(n): {'titulo': FX[n]['titulo'], 'ato': FX[n]['ato'], 'genero': FX[n]['genero'], 'dur': FX[n]['dur'], 'info': FX[n]['info'], 'tema': FX[n]['info'],
                        'direcao': fichaTxt(n, 'pt'), 'letra': A.LETRAS.get(n, []),
                        'img': f'img/faixas/{SLUG}/r{(n - 1) % 6 + 1}', 'alt': A.ALT[A.RELOGIOS[(n - 1) % 6][1]][0], 'altFixo': True} for n in range(1, Q + 1)},
    'rotulos': {'tema': 'Descritivo', 'direcao': 'Ficha'}, 'semLetra': 'Faixa instrumental.'}
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') not in (SLUG, A.VELHO)] + [{'album': SLUG, 'apos': 1, 'p': {'pt': A.BIO, **A.BIO_TR}}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------------- traduções ----------------
UPD = {lg: {} for lg in L}
for i, lg in enumerate(L):
    U = UPD[lg]
    for k, v in A.GEN.items(): U[k] = v[i]
    for n in range(1, Q + 1): U[FX[n]['info']] = A.DESC[n][i]; U[fichaTxt(n, 'pt')] = fichaTxt(n, lg)
    for k, v in A.ALT.items(): U[v[0]] = v[i + 1]
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json'); J = json.load(open(pj, encoding='utf-8'))
for lg in L:
    J[lg]['s'].update(UPD[lg])
    p = os.path.join(RAIZ, f'i18n-fx-{lg}.js'); tx = open(p, encoding='utf-8').read()
    obj = json.loads(tx[tx.index('=') + 1:tx.rstrip().rstrip(';').rindex('}') + 1]); obj['s'].update(UPD[lg])
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
CT = [(DESC,) + A.ALB, (A.COMP,) + A.COMP_TR]
UI = [(A.SUB,) + A.SUB_TR, (A.GENERO,) + A.GENERO_TR]
TAG = f'MOTION {NUM}'
p = os.path.join(RAIZ, 'i18n-extra.js'); tx = open(p, encoding='utf-8').read()
tx = re.sub(rf'\n/\* {TAG} · início \*/.*?/\* {TAG} · fim \*/\n', '\n', tx, flags=re.S)
bloco = (f'\n/* {TAG} · início */\n(() => {{\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         f'}})();\n/* {TAG} · fim */\n')
open(p, 'w', encoding='utf-8').write(tx.rstrip('\n') + '\n' + bloco)

p = os.path.join(RAIZ, 'sitemap.xml'); tx = open(p, encoding='utf-8').read()
tx = re.sub(rf'<loc>https://lidomar.art/\?a=({re.escape(A.VELHO)}|{re.escape(SLUG)})</loc>\s*<lastmod>[^<]*</lastmod>',
            f'<loc>https://lidomar.art/?a={SLUG}</loc>\n    <lastmod>2027-01-01</lastmod>', tx)
open(p, 'w', encoding='utf-8').write(tx)
print(f'ok · {Q} faixas · {DUR} · sitemap {tx.count("?a=" + SLUG)} · renumerados: {ren or "nenhum"}')
