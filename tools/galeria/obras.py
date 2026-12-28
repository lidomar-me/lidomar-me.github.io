"""Galeria · Artes das Obras Literárias (20/12/2026).
Lê as ilustrações de cada livro em literatura/<slug>/img, tira o título do próprio livro
(JSON-LD, alt das imagens), gera miniaturas quadradas 480 px em img/artes/obras/ e grava
os itens em data.js (estilo "Obras Literárias", sub = título do livro, livro = slug).
Rodar de novo é seguro: substitui os itens ol-* e mantém o resto da galeria."""
import json, os, re, glob, html, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(R)
LIVROS = [('banquete-das-respostas', 'O Banquete das Respostas'), ('nove-de-dante', 'Nove de Dante'),
          ('o-ano-do-semeador', 'O Ano do Semeador'), ('tem-tampo-tem-pe', 'Tem Tampo? Tem Pé?')]
FORA = re.compile(r'^(capa|27-capa|icone|mesinha|retabulo|menino-1977)')
PAINEIS = [('nove-de-dante', 'retabulo-nove-de-dante.webp', 'Retábulo de Nove de Dante')]
MANUAIS = {'imagem-mestre': 'A mesa comprida de pedra na caverna', 'salao-cavernoso-vazio-a-luz-de-velas-cardapio': 'Salão cavernoso vazio à luz de velas'}
ESTILOS = ['Obras Literárias', 'Ilustração', 'Matéria 3D', 'Floripa', 'Objetos e Esculturas 3D', 'Logotipia', 'Sagrado', 'Evoluções', 'Painéis e Retábulos']

def fonte(slug):
    fs = glob.glob(f'literatura/{slug}/*.js') + glob.glob(f'literatura/{slug}/js/*.js') + glob.glob(f'literatura/{slug}/index.html')
    return '\n'.join(open(f, encoding='utf-8', errors='ignore').read() for f in fs)

def curto(t, n=64):
    t = re.sub(r'^(Aquarela( da parábola)?|Painel entalhado[^:]*)\s*:\s*', '', t.strip())
    t = re.split(r'[,.;]', t)[0].strip()
    if len(t) > n: t = t[:n].rsplit(' ', 1)[0] + '…'
    return t[:1].upper() + t[1:]

def titulo(slug, base, src):
    b = re.escape(base)
    if slug == 'nove-de-dante':
        m = re.search(r'"name":\s*"([^"]+)",\s*"contentUrl":\s*"[^"]*/' + b + r'\.webp",\s*"description":\s*"([^"]*)"', src)
        if m: return m.group(1), m.group(2)
    if slug == 'tem-tampo-tem-pe':
        m = re.search(r"n:(\d+)[^}]*?img:'" + b + r"',alt:'([^']*)'", src)
        if m: return f'Página {m.group(1)}', m.group(2)
    m = re.search(r'src="img/' + b + r'\.webp"[^>]*alt="([^"]*)"', src)
    alt = html.unescape(m.group(1)) if m else ''
    if slug == 'banquete-das-respostas':
        alt = MANUAIS.get(base) or re.sub(r'^IMAGEM MESTRE:\s*', '', alt)
        return alt[:1].upper() + alt[1:], ''
    if slug == 'o-ano-do-semeador':
        i = src.find('img/' + base + '.webp'); h = src.rfind('<h3', 0, i); h3 = re.search(r'<h3[^>]*>([^<]*)</h3>', src[h:i]) if h > i - 400 and h >= 0 else None
        if h3 and h3.group(1).startswith('A cena:'): return h3.group(1).split(':', 1)[1].strip(), alt
        if alt.startswith('Aquarela da parábola:'): return 'Parábola: ' + alt.split(':', 1)[1].strip(), alt
        mm = re.search(r'o campo de (\w+)', alt)
        if mm and 'campo' in base: return f'O campo de {mm.group(1)}', alt
    return (curto(alt) if alt else base.replace('-', ' ').capitalize()), (alt if alt and len(alt) > len(curto(alt)) + 3 else '')

def miniatura(slug, f):
    os.makedirs(f'img/artes/obras/{slug}', exist_ok=True)
    out = f'img/artes/obras/{slug}/{f.rsplit(".", 1)[0]}-480.webp'
    if not os.path.exists(out):
        im = Image.open(f'literatura/{slug}/img/{f}').convert('RGB'); w, h = im.size; s = min(w, h)
        im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s)).resize((480, 480), Image.LANCZOS).save(out, 'WEBP', quality=80, method=6)
    return out

s = open('data.js', encoding='utf-8').read(); D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
g = D['galeria']
eras = [it for it in g['itens'] if it['id'].startswith('ol-eras-')]   # Eras (27/12/2026): itens dados pelo autor, imagens em img/faixas/; ficam em primeiro
itens = [it for it in g['itens'] if not it['id'].startswith(('ol-', 'pr-')) and it.get('estilo') != 'Capa']
for it in itens:
    if it['titulo'] == 'Painel das ilustrações': it['estilo'] = 'Painéis e Retábulos'
novos = []
for slug, nome in LIVROS:
    src = fonte(slug)
    fs = [f for f in os.listdir(f'literatura/{slug}/img') if f.endswith('.webp') and not FORA.match(f)]
    fs.sort(key=lambda f: (src.find('img/' + f) if src.find('img/' + f) >= 0 else src.find(f.rsplit('.', 1)[0])) % 10**9)
    for f in fs:
        base = f.rsplit('.', 1)[0]; t, d = titulo(slug, base, src)
        novos.append({'id': f'ol-{slug}-{base}'[:90], 'src': f'literatura/{slug}/img/{f}', 'thumb': miniatura(slug, f), 'titulo': t, 'estilo': 'Obras Literárias', 'sub': nome, 'livro': slug, 'album': '', 'desc': d})
for slug, f, t in PAINEIS:
    novos.append({'id': 'pr-' + f.rsplit('.', 1)[0], 'src': f'literatura/{slug}/img/{f}', 'thumb': miniatura(slug, f), 'titulo': t, 'estilo': 'Painéis e Retábulos', 'sub': '', 'livro': slug, 'album': '', 'desc': ''})
g['itens'] = eras + novos + itens
g['estilos'] = ESTILOS
g['hd'] = sorted(os.path.basename(p)[:-10] for p in glob.glob('img/capas/*-1200.webp'))
open('data.js', 'w', encoding='utf-8').write('window.LIDO=' + json.dumps(D, separators=(',', ':'), ensure_ascii=False) + ';\n')
from collections import Counter
print(len(g['itens']), Counter((i['estilo'], i.get('sub') or '') for i in g['itens']))
if '-v' in sys.argv:
    for n in novos: print(n['sub'][:10], '|', n['titulo'], '|', n['desc'][:50])
