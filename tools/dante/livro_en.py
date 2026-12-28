#!/usr/bin/env python3
"""Dante's Nine · a edição em inglês de "Nove de Dante" (literatura/nove-de-dante/en/index.html).

Mesmo HTML, mesmo visual, mesmas imagens e mesmo livro.js da edição em português; só os textos mudam.
Lê os textos-fonte em inglês (.md, que NÃO vão para o site) e escreve en/index.html.
Os caminhos relativos sobem um nível (../img, ../livro.css): as imagens são as da edição em português.

Uso: python3 tools/dante/livro_en.py [pasta dos .md]   (padrão: /home/claude/ndd/txt-en)
Comando de ajuste: corrija o .md e rode de novo.
"""
import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paineis import RAVENA, MEMORIA, VISAO, faixa, URL

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/ndd/txt-en'
PASTA = os.path.join(RAIZ, 'literatura', 'nove-de-dante')
SITE = 'https://lidomar.art'
URL_EN = URL + 'en/'
PDF = '../Dantes_Nine.pdf?v=1'
md = lambda n: open(os.path.join(TXT, f'dantes-nine-{n}.md'), encoding='utf-8').read()

s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
ALB = next(a for a in D['albuns'] if a['slug'] == 'nove-de-dante')
FX = {t['n']: t for t in ALB['faixas']}

ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth']
NOITES = {1: 'The dark forest', 2: 'With honour or never', 3: "Other men's bread", 4: 'Sentence of fire', 5: 'Whites and Blacks',
          6: 'The empty city', 7: 'Silent fire', 8: 'The ninth hour', 9: 'The first nine'}
# faixas: título original em português e a tradução
FX_EN = {1: 'The First Nine', 2: 'The Ninth Hour', 3: 'Silent Fire', 4: 'The Empty City', 5: 'Whites and Blacks', 6: 'Sentence of Fire',
         7: "Other Men's Bread", 8: 'With Honour or Never', 9: 'The Dark Forest', 10: 'The Gate of the Abyss', 11: "The Lovers' Wind",
         12: 'River of Blood', 13: 'The Floor of Ice', 14: 'The Shore of Dawn', 15: 'The Wall of Fire', 16: 'The Ancient Flame',
         17: 'The Nine Heavens', 18: 'The Love That Moves the Sun'}
ft_html = lambda n: f'{html.escape(FX[n]["title"])} <em>({html.escape(FX_EN[n])})</em>'
ft_txt = lambda n: f'{FX[n]["title"]} ({FX_EN[n]})'

# objeto vermelho e cena de cada painel, em inglês (mesmos arquivos de paineis.py)
VERM = {'ravena': {1: 'the ember', 2: 'the embroidery thread', 3: 'the basin', 4: "the prior's cloak", 5: 'the pomegranate', 6: 'the sunset',
                   7: 'the rose on the pillow', 8: 'the bow', 9: 'the bow'},
        'memoria': {1: 'the sun between the pines', 2: 'the wax seal', 3: 'the banner', 4: 'the torch', 5: 'the lily on the standard',
                    6: 'the rose on the bier', 7: 'the sash', 8: 'the burning heart', 9: 'the dress'},
        'visao': {1: "Charon's eyes", 2: 'the scarf in the wind', 3: 'the river', 4: "Lucifer's central face", 5: 'the rising sun',
                  6: 'the wall of flames', 7: "Beatrice's dress", 8: 'the point of light', 9: "Beatrice's mantle"}}
CENA = {'ravena': {1: 'one candle in the window; the only ember still alight in the brazier',
                   2: 'two candles in the window; the nun embroiders, and the embroidery thread is red',
                   3: 'three candles in the window; the physician at the foot of the bed and, on a stool, the basin with the red blood',
                   4: "four candles in the window; the open chest with the red prior's cloak, and Dante looking at the mat on the wall",
                   5: 'five candles in the window; the physician, on the edge of the bed, holds an open pomegranate with red seeds',
                   6: 'six candles in the window, one being relit by the nun; the red sunset in the window',
                   7: 'seven candles in the window; the nun gives Dante something to drink, and a red drop shaped like a rose stains the pillow',
                   8: 'eight candles and the window open to the stars; the nun holds a small box, with the red bow on her wrist',
                   9: "nine candles and the first light of day; the nun holds Dante's hand, with the red bow on her wrist"},
        'memoria': {1: 'Dante leads his horse by the reins through a dark pine forest by the lagoon, followed by a thin dog; the red sun between the pines',
                    2: 'Dante at his desk, before a window over the river and the bridge of Verona; the folded letter, with the red wax seal',
                    3: 'Dante, grey-bearded, climbs the stone stairs of a palace with a loaf of bread in his hand; at the top, the court and the jester laugh; the red banner hangs from the wall',
                    4: 'a misty morning at the door of the house: Dante, on horseback, looks back; Gemma, two boys and a girl who points; the red flame of the torch',
                    5: 'the plain of Campaldino before the battle: horsemen with raised lances and a frightened young man in the front line; the red lily on the standard',
                    6: 'an empty street in Florence at dawn; in the distance, a funeral procession; a young man hides his face against the wall; the red rose on the bier',
                    7: "a wedding feast: ladies around the table and, in the middle, a young woman laughing; Dante trembles, leaning against a column; her red sash",
                    8: 'a street in Florence in the afternoon: Beatrice, in white, between two ladies, greets Dante, who stops and bows; in the sky, the red burning heart',
                    9: 'the May feast: the boy Dante and the girl Beatrice, both nine years old, face to face among musicians and flowers; her red dress'},
        'visao': {1: "Dante and Virgil, seen from behind, before a colossal gate in the rock; beyond it, the river and Charon's boat, with red eyes",
                  2: 'a dark wind carries the souls like a flock of starlings; in the middle, the two lovers hand in hand; Dante falls in a faint; the red scarf in the wind',
                  3: 'a river between steep banks, centaurs with bows and a slow rain of fire; Dante bows before the old master; the river is red',
                  4: 'a frozen lake and, in the middle, the winged figure with three faces trapped in the ice; the two travellers climb down its flank; the middle face is red',
                  5: "a beach at dawn beneath the mountain: four stars, the white-bearded old man and the angel's boat full of souls; the rising sun, red",
                  6: 'at the top of the mountain, a wall of red flames blocks the way; Dante hesitates and Virgil points through the fire; below, the gate with three steps',
                  7: 'the divine forest and the procession with candlesticks, elders and the griffin pulling the chariot; on the chariot, Beatrice in a white veil and a red dress; across the stream, Dante',
                  8: 'the nine circles of angels around a red point of light, and Dante and Beatrice looking at it',
                  9: "the white rose of the blessed, rows of souls like an amphitheatre and angels like bees; at the top, Beatrice on her throne, in a red mantle; below, Dante"}}
TAB = {'ravena': RAVENA, 'memoria': MEMORIA, 'visao': VISAO}
PARTE = {'ravena': 'Ravenna', 'memoria': 'The memory', 'visao': 'The vision'}

def material(parte, n):
    if parte == 'ravena': return 'dark walnut'
    if parte == 'memoria': return 'honey-coloured wood'
    if n <= 4: return 'charred wood (Hell)'
    if n <= 7: return 'grey wood (Purgatory)'
    return 'gold (Paradise)'

def alt(parte, n):
    mat = material(parte, n).split(' (')[0]
    if parte == 'ravena':
        return f'Carved wooden panel in {mat}: the room in Ravenna, Dante lying in bed and his daughter, a nun, beside him; {CENA[parte][n]}'
    return f'Carved wooden panel in {mat}: {CENA[parte][n]}'

EXTRAS = {
    'capa': ('capa-com-titulo-en', "Cover: carved panel in honey-coloured wood with the title Dante's Nine; the boy Dante and the girl Beatrice, in a red dress, at a May feast; below, LIDOMAR and a novel"),
    'prefacio': ('28-prefacio-batisterio', 'Carved wooden panel in honey-coloured wood: the Baptistery of San Giovanni, in Florence, 1265; a father presents the baby Dante to the priest, beside the marble font'),
    'epilogo': ('25-epilogo-cantos', 'Carved wooden panel in dark walnut: the empty room, with nine candle stubs in the window; Jacopo pulls the mat aside and reveals the niche with the manuscripts; the nun holds the last sheet, tied with the red bow'),
    'menino': ('26-final-menino', 'Carved wooden panel in honey-coloured wood: a small town at night, with houses, a church and fields; on a hill, a nine-year-old boy, seen from behind, looks at the starry sky, where a single star is red'),
    'foto': ('menino-1977', "Old photograph: the author, a nine-year-old boy, standing before the altar of a chapel"),
    'posfacio': ('29-posfacio-boccaccio', 'Carved wooden panel in honey-coloured wood: Boccaccio reads the Comedy aloud in a church in Florence, in 1373, to an attentive audience'),
    'cronologia': ('30-cronologia-escrivaninha', 'Carved wooden panel in dark walnut: the desk by a window open to the stars, with a candle, the inkwell, the sheets and the red quill'),
    'retabulo': ('retabulo-nove-de-dante', "The Altarpiece: the book's 27 panels in three rows of nine; the visions at the top, the memories in the middle and the room in Ravenna at the bottom, one column for each night"),
}

# ---------------- markdown simples (igual ao livro.py) ----------------
def inl(t):
    t = html.escape(t.strip(), quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', t)
    return t

def paragrafos(txt, cls=''):
    out = []
    for b in re.split(r'\n\s*\n', txt.strip()):
        b = b.strip()
        if not b: continue
        if b == '---': out.append('<p class="estrela kn" aria-hidden="true">✦</p>'); continue
        out.append(f'<p{cls}>' + '<br>'.join(inl(l) for l in b.split('\n')) + '</p>')
    return out

def lista(linhas):
    out, sub = [], None
    for l in linhas:
        if l.startswith('  - '): sub = sub or []; sub.append(f'<li>{inl(l[4:])}</li>')
        elif l.startswith('- '):
            if sub is not None: out[-1] = out[-1][:-5] + '<ul>' + ''.join(sub) + '</ul></li>'; sub = None
            out.append(f'<li>{inl(l[2:])}</li>')
    if sub is not None: out[-1] = out[-1][:-5] + '<ul>' + ''.join(sub) + '</ul></li>'
    return [f'<ul class="lista">{li}</ul>' for li in out]

def blocos_md(txt, h='h3'):
    out = []
    for b in re.split(r'\n\s*\n', txt.strip()):
        b = b.rstrip()
        if not b.strip(): continue
        if b.startswith('### ') or b.startswith('## '):
            out.append(f'<{h} class="kn">{inl(b.split(" ", 1)[1])}</{h}>'); continue
        ls = b.split('\n')
        if ls[0].startswith('**') and len(ls) > 1 and ls[1].startswith('- '):
            out.append(f'<p class="kn">{inl(ls[0])}</p>'); ls = ls[1:]
        if ls[0].startswith('- '): out.extend(lista(ls)); continue
        out.extend(paragrafos(b))
    return out

def secoes(txt, nivel='## '):
    partes = re.split(r'^' + re.escape(nivel) + r'(.+)$', txt, flags=re.M)
    return [(partes[i].strip(), partes[i + 1]) for i in range(1, len(partes), 2)]

LATIM = {'Nonne solis astrorumque specula ubique conspiciam?', 'Igne comburatur sic quod moriatur', 'In exitu Israel de Aegypto',
         'Quomodo sedet sola civitas', 'Salve', 'Incipit vita nova'}
def epigrafe(bloco):
    ls = [l for l in bloco.strip().split('\n') if l.strip()]
    it, tr = ls[0].strip().strip('*'), ls[1].strip() if len(ls) > 1 else ''
    return f'<p class="epi kn"><span class="epi-it" lang="{"la" if it in LATIM else "it"}">{html.escape(it)}</span><span class="epi-tr">{html.escape(tr)}</span></p>'

def velas(n, total=9, cls='velas'):
    v = ''.join(f'<i class="{"on" if k < n else ""}"></i>' for k in range(total))
    return f'<span class="{cls}" role="img" aria-label="{n} of {total} candles lit">{v}</span>'

VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
def painel(arq, alt_, cls='painel', w=1600, h=1333):
    return (f'<figure class="{cls}"><button type="button" class="tc-bt" data-tc="../img/{arq}.webp" aria-label="View the panel full screen">'
            f'<img data-src="../img/{arq}.webp" src="{VAZIO}" alt="{html.escape(alt_)}" width="{w}" height="{h}" decoding="async"></button></figure>')

def lp(id_, parte, corpo, tit='', noite=None, fx=None, cls=''):
    a = f' data-noite="{noite}"' if noite else ''
    a += f' data-faixa="{fx:02d}"' if fx else ''
    return f'<section class="lp{(" " + cls) if cls else ""}" id="{id_}" data-parte="{parte}" data-tit="{html.escape(tit)}"{a}>' + ''.join(corpo) + '</section>'

def bt_faixa(n):
    return (f'<span class="ob"><button class="pill faixa" type="button" data-faixa="{n:02d}"><i class="pi" aria-hidden="true">▶</i><span>37.{n:02d} {ft_html(n)}</span></button>'
            f'<a class="ob-site" href="{SITE}/#dante-{n:02d}">Listen on the site ↗</a></span>')

LPS = []
noite_de = lambda n: f'{ORDINAL[n - 1]} night'

# ---------------- capa, folha de rosto, epígrafe ----------------
cap, capalt = EXTRAS['capa']
OFF = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Read offline</span></button>'
       '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remove from device</button></span>')
BT_PDF = f'<a class="pill mini pdf" href="{PDF}" download><i class="pi" aria-hidden="true">⤓</i><span>Download PDF</span></a>'
LPS.append(lp('capa', 'capa', [f'<figure class="capa-img"><img src="../img/{cap}.webp" alt="{html.escape(capalt)}" width="1654" height="2339" fetchpriority="high"></figure>',
                               f'<p class="capa-bt">{BT_PDF}</p>']))
LPS.append(lp('rosto', 'rosto', ["<div class=\"rosto\"><h1>Dante's Nine</h1><p class=\"r-sub\">a novel</p>", velas(9, cls='velas grandes'),
                                 '<p class="r-autor">Lidomar</p><p class="r-alb">From the album <em>9 de Dante</em></p><a class="lp-idioma" href="../" data-ed="pt" lang="pt-BR" hreflang="pt-BR">Ler em português ›</a></div>'], 'Title page'))
PT = {t.split(' · ')[0]: c for t, c in secoes(md('paratexts'))}
ep = PT['A2'].strip().split('\n\n')
LPS.append(lp('epigrafe', 'epigrafe', [f'<blockquote class="epigrafe"><p>{inl(ep[0].lstrip("> "))}</p><footer>{inl(ep[1].strip("*"))}</footer></blockquote>'], 'Epigraph'))

# ---------------- sumário ----------------
def linha_sum(alvo, rot, n=None, cls=''):
    vel = velas(n) if n else ''
    return f'<div class="sm-w{cls}"><button class="sm-l" type="button" data-ir="{alvo}">{vel}<span class="sm-t">{rot}</span><span class="pn" data-pn="{alvo}"></span></button></div>'
SUM = ['<h2 class="kn">Contents</h2>', '<p class="sm-s kn">The nine nights</p>']
SUM += [linha_sum(f'noite-{n}', f'<b>{noite_de(n)}</b> · {html.escape(NOITES[n])}', n) for n in range(1, 10)]
OUTRAS = [('prefacio', 'Preface'), ('epilogo', 'Epilogue · The hidden cantos'), ('menino', 'For the boy who was nine'),
          ('posfacio', 'What is history and what is fiction'), ('cronologia', 'Chronology'), ('glossario', 'Glossary'),
          ('retabulo', 'The Altarpiece'), ('ouca', 'Listen to the album'), ('ficha', 'Credits')]
SUM.append('<p class="sm-s sm-outras kn" aria-hidden="true">✦</p>')
SUM += [linha_sum(a, r, cls=' mini') for a, r in OUTRAS]
LPS.append(lp('sumario', 'sumario', SUM, 'Contents'))

# ---------------- prefácio ----------------
corpo = [painel(*EXTRAS['prefacio']), '<h2 class="kn">Preface</h2>']
for t, c in secoes(md('preface')):
    corpo.append(f'<h3 class="kn">{inl(t)}</h3>'); corpo += paragrafos(c)
LPS.append(lp('prefacio', 'texto', corpo, 'Preface', cls='com-painel'))

# ---------------- as nove noites ----------------
for n in range(1, 10):
    txt = md(f'night-{n}')
    cab, epi, corpo_noite = txt.split('\n---\n', 2)
    m = re.match(r"# Dante's Nine · (.+?) · (.+)", cab.strip())
    assert m and m.group(1) == noite_de(n) and m.group(2) == NOITES[n], (n, cab[:80])
    S = dict(secoes(corpo_noite))
    assert list(S) == ['Ravenna', 'The memory', 'The vision', 'The dawn'], (n, list(S))
    fm, fv = faixa('memoria', n), faixa('visao', n)
    h2 = f'<h2 class="ab-t"><span class="ab-rot">{noite_de(n)}</span><span class="ab-sep"> · </span><span class="ab-tit">{html.escape(NOITES[n])}</span></h2>'
    LPS.append(lp(f'noite-{n}', 'abertura', [h2, velas(n), painel(RAVENA[n][0], alt('ravena', n), 'painel ab-p'), epigrafe(epi), f'<p class="lp-off">{OFF}</p>'], noite_de(n), n, fm))
    LPS.append(lp(f'noite-{n}-ravena', 'texto', ['<h3 class="kn">Ravenna</h3>'] + paragrafos(S['Ravenna']), f'{noite_de(n)} · Ravenna', n, fm))
    LPS.append(lp(f'noite-{n}-memoria', 'texto', [painel(MEMORIA[n][0], alt('memoria', n)), '<h3 class="kn">The memory</h3>'] + paragrafos(S['The memory']),
                  f'{noite_de(n)} · The memory', n, fm, 'com-painel'))
    vis = S['The vision'].strip().split('\n\n', 1)
    ouvir = f'<div class="ouvir"><h4>Listen while you read</h4><p class="ouvir-bt">{bt_faixa(fm)}{bt_faixa(fv)}</p></div>'
    LPS.append(lp(f'noite-{n}-visao', 'texto', [painel(VISAO[n][0], alt('visao', n)), '<h3 class="kn">The vision</h3>', epigrafe(vis[0])] + paragrafos(vis[1])
                  + ['<p class="estrela kn" aria-hidden="true">✦</p>', '<h3 class="kn">The dawn</h3>'] + paragrafos(S['The dawn']) + [ouvir],
                  f'{noite_de(n)} · The vision', n, fv, 'com-painel'))

# ---------------- epílogo, para o menino ----------------
epi_txt = dict(secoes(md('epilogue')))['Epilogue'].split('\n---\n')[0]
LPS.append(lp('epilogo', 'texto', [painel(*EXTRAS['epilogo']), '<h2 class="kn">The hidden cantos<small>Epilogue</small></h2>'] + paragrafos(epi_txt), 'Epilogue', cls='com-painel'))
ded = dict(secoes(md('dedication')))['For the boy who was nine']
assert '*Lidomar*' in ded
ded = ded.split('*Lidomar*')[0] + '*Lidomar*'
foto = f'<figure class="foto"><img data-src="../img/{EXTRAS["foto"][0]}.webp" src="{VAZIO}" alt="{html.escape(EXTRAS["foto"][1])}" width="1536" height="1024" decoding="async"></figure>'
dp = paragrafos(ded)
i = next(k for k, p in enumerate(dp) if 'The boy was me.' in p)
dp.insert(i + 1, foto)
dp[-1] = dp[-1].replace('<p>', '<p class="assin">', 1)
LPS.append(lp('menino', 'texto', [painel(*EXTRAS['menino']), '<h2 class="kn">For the boy who was nine</h2>'] + dp, 'For the boy who was nine', cls='com-painel'))

# ---------------- posfácio, cronologia, glossário ----------------
F1 = PT['F1'].split('\n---')[0]
assert 'About this edition' in F1
LPS.append(lp('posfacio', 'texto', [painel(*EXTRAS['posfacio']), '<h2 class="kn">What is history and what is fiction<small>Afterword</small></h2>'] + blocos_md(F1),
              'What is history and what is fiction', cls='com-painel'))
F2 = PT['F2']
linhas = [l for l in F2.split('\n') if l.startswith('|') and not l.startswith('|---')][1:]
CRON = ['<h2 class="kn">Chronology</h2>'] + [f'<div class="cr-l"><span class="cr-a">{inl(a)}</span><span class="cr-f">{inl(f)}</span></div>'
                                              for a, f in (map(str.strip, l.strip('|').split('|', 1)) for l in linhas)]
CRON.append(f'<p class="nota">{inl(F2.strip().split(chr(10))[-1].strip("*"))}</p>')
LPS.append(lp('cronologia', 'texto', [painel(*EXTRAS['cronologia'])] + CRON, 'Chronology', cls='com-painel'))
GL = ['<h2 class="kn">Glossary</h2>'] + [f'<p class="gl">{inl(l[2:])}</p>' for l in PT['F3'].strip().split('\n') if l.startswith('- ')]
LPS.append(lp('glossario', 'texto', GL, 'Glossary'))

# ---------------- o retábulo ----------------
grade = []
for parte in ('visao', 'memoria', 'ravena'):
    for n in range(1, 10):
        grade.append(f'<button type="button" class="rt-c" data-painel="{parte}-{n}" aria-label="{noite_de(n)} · {PARTE[parte]}">'
                     f'<img data-src="../img/mini/{TAB[parte][n][0]}.webp" src="{VAZIO}" alt="" width="480" height="400" decoding="async"></button>')
# texto da página "The Altarpiece" do PDF inglês
RET_TXT = ["The 27 panels of the book, gathered as an altarpiece. Each column is a night, from the first to the ninth. At the bottom, the room in Ravenna, with one more candle each night. In the middle, the memories, in honey-coloured wood, up to the first gaze. At the top, the visions: the charred wood of Hell, the grey wood of Purgatory and the gold of Paradise.",
           "In every panel, a single element is red: the red of a little girl’s dress at a May feast."]
ra, rl = EXTRAS['retabulo']
LPS.append(lp('retabulo', 'texto', ['<h2 class="kn">The Altarpiece</h2>', '<p class="rt-dica kn">Tap a panel to see it whole.</p>',
              f'<div class="rt-g" role="group" aria-label="{html.escape(rl)}">' + ''.join(grade) + '</div>',
              f'<p class="rt-todo"><button type="button" data-tc="../img/{ra}.webp" aria-label="{html.escape(rl)}">See the whole altarpiece</button></p>'] + [f'<p>{html.escape(t)}</p>' for t in RET_TXT], 'The Altarpiece'))

# ---------------- ouça o álbum ----------------
F4 = PT['F4'].strip().split('\n\n')[0]
OUCA = ['<h2 class="kn">Listen to the album</h2>'] + paragrafos(F4)
for n in range(1, 19):
    noite = 10 - n if n <= 9 else n - 9
    OUCA.append(f'<div class="oa-w"><a class="oa-l" href="{SITE}/#dante-{n:02d}"><span class="oa-n">37.{n:02d}</span><span class="oa-t">{ft_html(n)}</span>'
                f'<span class="oa-d">{FX[n]["dur"]} · {ORDINAL[noite - 1].lower()} night</span></a></div>')
plat = [l for l in ALB['links'] if l[2] != 'suno']
OUCA.append(f'<p class="oa-bt"><a class="pill" href="{SITE}/#a-nove-de-dante"><i class="pi" aria-hidden="true">♪</i><span>The album on the site</span></a>'
            f'<a class="pill" href="{SITE}/#dante"><i class="pi" aria-hidden="true">✎</i><span>The Work’s Notebook</span></a>'
            f'<a class="pill" href="https://suno.com/album/1d83b86a-7103-4b40-9cb6-22578e83af42" target="_blank" rel="noopener"><i class="pi" aria-hidden="true">▶</i><span>Suno</span></a></p>')
OUCA.append("<p class=\"oa-plat\">On the other platforms, on the artist's page: " + ' · '.join(f'<a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(t)} ↗</a>' for t, u, _ in plat) + '</p>')
LPS.append(lp('ouca', 'texto', OUCA, 'Listen to the album'))

# ---------------- ficha técnica (texto da página "Credits" do PDF inglês) e quarta capa ----------------
FICHA = ["<em>Dante's Nine</em>, a novel.",
         'Conception, direction and text: Lidomar, with the collaboration of artificial intelligence.',
         'Carved panels: created with artificial intelligence (Midjourney and ChatGPT), under the author’s direction, with final retouching and composition by Claude.',
         'Author’s photograph (dedication): personal archive, all rights reserved.',
         'Based on the album <em>9 de Dante</em> (Lidomar, 2026).',
         'Translated from the Portuguese original, <em>Nove de Dante</em>, by the author.',
         'Typefaces: Cinzel and EB Garamond.',
         'The complete digital edition, with the music inside the book, is at lidomar.art/literatura/nove-de-dante. The PDF is the downloadable edition, without the digital features.',
         'Text and images are licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener" target="_blank">Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)</a>: anyone may copy, adapt and redistribute them, provided they credit the source (Lidomar, lidomar.art) and keep the same licence. The author’s photograph is not covered by this licence. The music follows the terms of the album.',
         'Dante’s works are in the public domain, and the translations in this book are the author’s. Dates and facts were checked against reference sources. What is tradition or fiction is marked in the afterword.',
         'Christmas 2026']
LPS.append(lp('ficha', 'texto', ['<h2 class="kn">Credits</h2>'] + [f'<p class="fi">{t}</p>' for t in FICHA] + [f'<p class="fi-bt">{BT_PDF}</p>'], 'Credits'))
F6 = [b for b in PT['F6'].strip().split('\n\n')]
LPS.append(lp('quarta', 'quarta', ['<div class="quarta">'] + paragrafos('\n\n'.join(F6)) + ['<p class="q-site">l i d o m a r . a r t</p>', '<p class="q-lic">© 2026 Lidomar · Text and images under CC BY-SA 4.0</p>',
              f'<p class="q-bt"><button class="pill" type="button" data-compartilhar><i class="pi" aria-hidden="true">↗</i><span>Share</span></button>{BT_PDF}</p></div>'], 'Back cover'))

# ---------------- dados do livro (para o livro.js) ----------------
RET = {}
for parte in ('ravena', 'memoria', 'visao'):
    for n in range(1, 10):
        f = faixa('memoria' if parte == 'ravena' else parte, n)
        RET[f'{parte}-{n}'] = {'img': TAB[parte][n][0], 'alt': alt(parte, n), 'verm': VERM[parte][n], 'mat': material(parte, n), 'n': n, 'f': f'{f:02d}', 'parte': PARTE[parte]}
pt_html = open(os.path.join(PASTA, 'index.html'), encoding='utf-8').read()
NOVE_PT = json.loads(re.search(r'<script>window\.NOVE=(.*?);</script>', pt_html, re.S).group(1))
COMPARTILHAR = ("Dante's Nine, the novel of the album 9 de Dante.\n\nRavenna, September 1321: over Dante's last nine nights, memory goes down through his life "
                "and fever climbs through his poem, to a May feast in Florence and a little girl in a red dress.\n\nRead it on the site, with the songs, or download the PDF:")
LIVRO = {'lanca': NOVE_PT['lanca'], 'pronto': NOVE_PT['pronto'], 'publicado': NOVE_PT['publicado'], 'ordinal': ORDINAL, 'ordinalCont': [o.lower() for o in ORDINAL],
         'noites': NOITES, 'ret': RET, 'k': 'nove-de-dante-en-', 'base': '../', 'lang': 'en',
         'faixas': {f'{n:02d}': {'t': ft_txt(n), 'dur': FX[n]['dur'], 'audio': bool(FX[n].get('audio'))} for n in FX},
         'compartilhar': COMPARTILHAR,
         'ui': {'sumario': 'Contents', 'ouvir': 'Listen', 'tocando': 'Playing', 'ant': 'Previous page', 'pro': 'Next page', 'fxPagina': 'Play the track for this part of the night', 'naoSite': 'This track is not on the site yet.', 'pausada': 'paused', 'carregando': 'loading…',
                'naoCarregou': 'the track did not load. Tap again.', 'fechaFx': 'Close the track', 'volta': 'Back to reading', 'pagina': 'page',
                'cont': 'Continue on the %s night', 'noite': '%s night', 'material': 'Material', 'vermelho': 'The red', 'lerNoite': 'Read the night ›',
                'tit': "Dante's Nine · Lidomar", 'url': SITE + URL_EN}}

# ---------------- SEO ----------------
TIT = "Dante's Nine · a novel by Lidomar · Dante and Beatrice"
DESC = "Dante's last nine nights in Ravenna: memory, fever and the journey of the Divine Comedy back to his first sight of Beatrice. An illustrated novel."
assert len(TIT) <= 60 and len(DESC) <= 160, (len(TIT), len(DESC))
U, UPT = SITE + URL_EN, SITE + URL
LIC = 'https://creativecommons.org/licenses/by-sa/4.0/'
LD = {'@context': 'https://schema.org', '@type': 'Book', '@id': U + '#book', 'name': "Dante's Nine", 'alternativeHeadline': 'a novel',
      'author': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE}, 'translator': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE},
      'publisher': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE},
      'inLanguage': 'en', 'datePublished': '2026-12-27', 'copyrightYear': 2026, 'copyrightHolder': {'@type': 'Person', 'name': 'Lidomar'},
      'copyrightNotice': '© 2026 Lidomar · CC BY-SA 4.0', 'license': LIC, 'isAccessibleForFree': True,
      'genre': ['Historical fiction', 'Literary fiction'],
      'about': [{'@type': 'Person', 'name': 'Dante Alighieri'}, {'@type': 'Person', 'name': 'Beatrice Portinari'}, {'@type': 'CreativeWork', 'name': 'Divine Comedy'}],
      'keywords': "Dante, Beatrice, Divine Comedy, Vita Nuova, Ravenna, Florence, altarpiece, nine nights",
      'description': "Ravenna, September 1321. Over Dante's last nine nights, his daughter lights one more candle each night; memory goes down through his life and fever climbs through his poem, to a May feast in Florence.",
      'numberOfPages': 95, 'image': U.replace('en/', '') + 'img/capa-com-titulo-en.webp', 'url': U,
      'translationOfWork': {'@type': 'Book', 'name': 'Nove de Dante', 'inLanguage': 'pt-BR', 'url': UPT},
      'isBasedOn': {'@type': 'MusicAlbum', 'name': '9 de Dante', 'byArtist': {'@type': 'Person', 'name': 'Lidomar'}, 'url': SITE + '/?a=nove-de-dante'},
      'workExample': {'@type': 'Book', 'bookFormat': 'https://schema.org/EBook', 'encodingFormat': 'application/pdf', 'inLanguage': 'en', 'url': UPT + 'Dantes_Nine.pdf'},
      'hasPart': [{'@type': 'Chapter', 'position': n, 'name': f'{noite_de(n)} · {NOITES[n]}', 'url': f'{U}#noite-{n}'} for n in range(1, 10)]}
GAL = {'@context': 'https://schema.org', '@type': 'ImageGallery', '@id': U + '#retabulo', 'name': "The Altarpiece · Dante's Nine", 'url': U + '#retabulo',
       'inLanguage': 'en', 'creator': {'@type': 'Person', 'name': 'Lidomar'}, 'license': LIC, 'associatedMedia': []}
for parte in ('visao', 'memoria', 'ravena'):
    for n in range(1, 10):
        nome = 'The room in Ravenna' if parte == 'ravena' else ft_txt(faixa(parte, n))
        GAL['associatedMedia'].append({'@type': 'ImageObject', 'name': f'{noite_de(n)} · {nome}', 'contentUrl': f'{UPT}img/{TAB[parte][n][0]}.webp',
            'description': alt(parte, n), 'creator': {'@type': 'Person', 'name': 'Lidomar'}, 'copyrightNotice': '© 2026 Lidomar · CC BY-SA 4.0',
            'license': LIC, 'creditText': 'Lidomar · lidomar.art', 'acquireLicensePage': U + '#ficha'})

# idioma: só segue a escolha gravada no seletor do site; sem escolha, o endereço abre direto (o Google e os links completos não são redirecionados)
from livro_idioma import SCRIPT, HEAD as IDIOMA
IDIOMA_HEAD = IDIOMA('en')

HEAD = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{IDIOMA_HEAD}
<title>{html.escape(TIT)}</title>
<meta name="description" content="{html.escape(DESC)}">
<meta name="author" content="Lidomar">
<meta name="creator" content="Lidomar">
<meta name="publisher" content="Lidomar · lidomar.art">
<meta name="copyright" content="© 2026 Lidomar · CC BY-SA 4.0">
<meta name="keywords" content="Dante's Nine, Lidomar, Dante Alighieri, Beatrice, Divine Comedy, Vita Nuova, Ravenna, Florence, historical fiction, illustrated novel, altarpiece, 9 de Dante">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="alternate" type="application/pdf" href="{UPT}Dantes_Nine.pdf" title="Dante's Nine (PDF)">
<link rel="canonical" href="{U}">
<link rel="alternate" hreflang="pt-BR" href="{UPT}">
<link rel="alternate" hreflang="en" href="{U}">
<link rel="alternate" hreflang="x-default" href="{U}">
<link rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">
<meta property="og:type" content="book">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="pt_BR">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="Dante's Nine">
<meta property="og:description" content="{html.escape(DESC)}">
<meta property="og:url" content="{U}">
<meta property="og:image" content="{SITE}/img/og/dantes-nine.jpg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta property="og:image:alt" content="Carved wooden panel with the title Dante's Nine: a boy and a girl in a red dress at a May feast">
<meta property="book:release_date" content="2026-12-27">
<meta property="book:author" content="https://lidomar.art">
<meta property="book:tag" content="Dante Alighieri">
<meta property="book:tag" content="Beatrice">
<meta property="book:tag" content="Divine Comedy">
<meta property="book:tag" content="historical fiction">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="Dante's Nine">
<meta name="twitter:description" content="{html.escape(DESC)}">
<meta name="twitter:image" content="{SITE}/img/og/dantes-nine.jpg">
<meta name="twitter:image:alt" content="Carved wooden cover of Dante's Nine">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.ico">
<link rel="preload" href="../fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/cinzel-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../livro.css?v=VCSS">
<link rel="stylesheet" href="/literatura/padrao.css?v=VPAD">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(GAL, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header id="topo" class="lp-topo"><button class="lp-ouvir" id="lp-ouvir" type="button" aria-pressed="false"><i class="lp-ic" aria-hidden="true">▶</i><span><small>Listen</small><b>9 de Dante</b></span></button><span class="lp-acoes"></span><a class="lp-site" href="/#literatura" aria-label="Books at lidomar.art">lidomar.art ↗︎</a></header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">'''

TAIL = f'''</main>
<div id="tc" hidden role="dialog" aria-modal="true" aria-label="Panel full screen"><button class="tc-x" type="button" aria-label="Close">✕</button><img alt=""><div class="tc-f"></div></div>
<div id="embreve" hidden><div class="eb-in"><img src="../img/{cap}.webp" alt="{html.escape(capalt)}" width="1654" height="2339"><p class="eb-sel">Christmas gift · 12/25</p>
<p class="eb-t">Arrives on 25 December, together with the album <em>9 de Dante</em></p><p class="eb-bt"><a class="pill" href="/#a-nove-de-dante"><i class="pi" aria-hidden="true">♪</i><span>See the album</span></a><a class="pill suave" href="/#literatura"><span>‹ Literature</span></a></p></div></div>
<p id="legenda" aria-live="polite"></p>
<footer class="lic">Text and images under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener" target="_blank">CC BY-SA 4.0</a> · Lidomar</footer>
<script>window.NOVE={json.dumps(LIVRO, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v=VOFF"></script>
<script src="/literatura/padrao.js?v=VPAD"></script>
<script src="../livro.js?v=VJS"></script>
{SCRIPT('en')}
</body>
</html>
'''
page = HEAD + ''.join(LPS) + TAIL
for k, arq in (('VCSS', 'livro.css'), ('VJS', 'livro.js')):
    page = page.replace(k, re.search(re.escape(arq) + r'\?v=(\w+)', pt_html).group(1))
page = page.replace('VOFF', re.search(r'ler-offline\.js\?v=(\w+)', pt_html).group(1))
os.makedirs(os.path.join(PASTA, 'en'), exist_ok=True)
open(os.path.join(PASTA, 'en', 'index.html'), 'w', encoding='utf-8').write(page)
print(f'ok: {len(LPS)} páginas lógicas, {len(page) // 1024} KB de HTML (en)')

# ---------------- metadados das imagens novas (EXIF/XMP) ----------------
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'imagem'))
from webp_meta import grava
CC = '© 2026 Lidomar · CC BY-SA 4.0'
for cam, d in ((os.path.join(PASTA, 'img', 'capa-com-titulo-en.webp'), EXTRAS['capa'][1]),
               (os.path.join(PASTA, 'img', '27-capa-titulo-entalhado-en.webp'), EXTRAS['capa'][1]),
               (os.path.join(PASTA, 'capa-card-en.webp'), EXTRAS['capa'][1])):
    grava(cam, 'Lidomar', CC, d, ["Dante's Nine", 'Lidomar', 'Dante Alighieri', 'cover'], 'Lidomar · lidomar.art', SITE + URL_EN, LIC)
print('metadados gravados nas 3 imagens em inglês')
