#!/usr/bin/env python3
"""The Banquet of Answers · gerador da edição em inglês (20/12/2026), copiado do gerador de O Banquete das Respostas.

Lê banquet-of-answers-manuscript.md e banquet-of-answers-paratexts.md (fora do site) e escreve
literatura/banquet-of-answers/index.html. Só mudam o texto (inglês), a capa e o álbum (36 em vez de 35);
gestos, sons, padrões gráficos e chave de estilo são os do livro em português. O livro.js e o livro.css ficam na pasta do livro.

Uso:  python3 tools/banquet/build.py <pasta-dos-textos>

Fontes (ordem de prevalência do comando do autor):
  manuscrito (texto) > lista de sons (sons) > tabelas de gestos das cenas > ficha > padrões dos livros.
Imagens: tools/banquete/imagens.json (cada pintura na página em que está no PDF do livro).
Faixas do álbum 35: títulos e áudios vêm do data.js do site.
Mudanças depois de publicado: corrigir o .md e rodar de novo (comando de ajuste), nunca montagem nova.
"""
import hashlib, html, json, os, re, sys

TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/banquet/txt'
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SLUG = 'banquet-of-answers'
PT_URL = 'https://lidomar.art/literatura/banquete-das-respostas/'
DEST = os.path.join(RAIZ, 'literatura', SLUG)
SITE = 'https://lidomar.art'
URL = f'{SITE}/literatura/{SLUG}/'
ALBUM = f'{SITE}/#a-brilliant-answers'


def ler(nome):
    with open(os.path.join(TXT, f'{nome}.md'), encoding='utf-8') as f:
        return f.read()


def esc(s):
    return html.escape(s, quote=True)


def inl(s):
    """markdown de linha: **negrito**, *itálico*"""
    s = esc(s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', s)
    return s


IMG = json.load(open(os.path.join(os.path.dirname(__file__), 'imagens.json'), encoding='utf-8'))
PAG_IMG, ALT = IMG['paginas'], IMG['alt']

# ---------------- o álbum 35 (data.js do site) ----------------
_d = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
_d = json.loads(_d[_d.index('=') + 1:_d.rstrip().rindex(';')])
_alb = [a for a in _d['albuns'] if a['slug'] == 'brilliant-answers'][0]
# cor de cada faixa: a mesma do Caderno da Obra (o número de cada faixa no PDF do livro)
COR = ['#8a7e6f', '#6f8695', '#9c3c2e', '#a74229', '#8b7b62', '#2e4a79', '#b3251d', '#b08a3d', '#8b592a', '#791f2a', '#1f4e8b', '#5e8f83',
       '#996a32', '#bf622e', '#5b3b79', '#9d1b25', '#b05379', '#c8812a', '#7d5933', '#c34f1b', '#3f795c', '#792b59', '#c8a35c', '#c8a35c']
FAIXAS = {f'{f["n"]:02d}': {'t': f['title'], 'cor': COR[f['n'] - 1], 'audio': bool(f.get('audio')) and (f.get('antecipada') or _alb['status'] == 'publicado')} for f in _alb['faixas']}
LANCA = _alb.get('lanca')   # na data, as faixas com áudio passam a tocar no livro sozinhas
SONS = set(os.path.splitext(x)[0] for x in os.listdir(os.path.join(DEST, 'sons'))) if os.path.isdir(os.path.join(DEST, 'sons')) else set()


def fx(nn):
    return FAIXAS[nn]['t']


def play_faixa(nn, rot=None, cls=''):
    """botão de play como no Caderno: círculo dourado com triângulo azul. Toca a faixa dentro do livro."""
    f = FAIXAS[nn]
    return (f'<a class="fx {cls}" href="{SITE}/#brilliant-{nn}" data-faixa="{nn}" aria-label="Listen to {esc(f["t"])}">'
            f'<i class="play" aria-hidden="true"></i><b class="nn" style="--c:{f["cor"]}">{nn}</b>'
            f'<span>{esc(rot or f["t"])}</span></a>')


# ---------------- cenas ----------------
CENAS = [
    # id, letra, rótulo (prato), título, cardápio (o que se serve), faixas da abertura, faixas do "Ouça" (refrões), luz
    ('chegada', 'c', 'The question at the door', 'Arrival', '', ['01', '02'], ['01', '02'], 'crepusculo'),
    ('cena1', 'a', 'Appetizer', 'Why art?', 'hard bread, chestnuts and dark wine', ['02', '03', '04'], ['02', '03', '04'], 'anoitecer'),
    ('cena2', 'e', 'Starter', 'Cutting the excess', 'served with marble dust', ['05', '06', '07'], ['05', '06', '07'], 'ambar'),
    ('cena3', 'p', 'Main course', 'The invisible time', 'a roast a whole day long', ['08', '09', '10', '11'], ['08', '09', '10', '11'], 'ambar-fundo'),
    ('cena4', 'v', 'Second course', 'Learning to see', 'silver fish on green leaves', ['12', '13', '14'], ['12', '13', '14'], 'noite'),
    ('cena5', 'q', 'Cheese and wine', 'The truth of the maker', '', ['15', '16', '17'], ['15', '16', '17'], 'meia-noite'),
    ('cena6', 's', 'Dessert', 'The work that passes on', 'figs, honey and walnuts', ['18', '19', '20', '21'], ['18', '19', '20', '21'], 'madrugada-funda'),
    ('cena7', 'b', 'The toast', 'Escape or strength?', '', ['22', '23'], ['22', '23'], 'velas'),
    ('madrugada', 'm', 'Dawn', 'What remains', '', ['24'], ['24'], 'amanhecer'),
]
CENA_DE = {c[1]: c for c in CENAS}

# ---------------- personagens e fichas ⓘ ----------------
PAR = ler('banquet-of-answers-paratexts')


def sec(md, n):
    m = re.search(rf'^# {n}\. .*?$(.*?)(?=^# \d+\. |\Z)', md, re.S | re.M)
    return m.group(1).strip()


# chave = como o manuscrito escreve o nome nas falas (versalete)
CHAVES = [('HOST', 'The host'), ('APPRENTICE', 'The Apprentice'), ('SCHOPENHAUER', 'Arthur Schopenhauer'), ('NIETZSCHE', 'Friedrich Nietzsche'),
          ('PAINTER', 'The painter of Sulawesi'), ('MICHELANGELO', 'Michelangelo Buonarroti'), ('MILES', 'Miles Davis'), ('DEBUSSY', 'Claude Debussy'),
          ('HITCHCOCK', 'Alfred Hitchcock'), ('WHISTLER', 'James McNeill Whistler'), ('LEONARDO', 'Leonardo da Vinci'), ('MOZART', 'Wolfgang Amadeus Mozart'),
          ('HOKUSAI', 'Katsushika Hokusai'), ('MONET', 'Claude Monet'), ('RODIN', 'Auguste Rodin'), ('KLEE', 'Paul Klee'), ('BEETHOVEN', 'Ludwig van Beethoven'),
          ('OLIVIER', 'Laurence Olivier'), ('HOFFMAN', 'Dustin Hoffman'), ('LYNNE', 'Gillian Lynne'), ('STRAUSS', 'Richard Strauss'), ('KUBRICK', 'Stanley Kubrick'),
          ('TCHAIKOVSKY', 'Pyotr Ilyich Tchaikovsky'), ('TOLSTOY', 'Leo Tolstoy'), ('STRAVINSKY', 'Igor Stravinsky'), ('NISE', 'Nise da Silveira'),
          ('BOAL', 'Augusto Boal'), ('MATISSE', 'Henri Matisse'), ('SMAILOVIĆ', 'Vedran Smailović'), ('CASALS', 'Pablo Casals')]
NOME = dict(CHAVES)
# como o nome aparece em versalete nas rubricas (para a ficha das páginas sem fala)
RUB_CAPS = {'THE PAINTER OF SULAWESI': 'PAINTER', 'MILES DAVIS': 'MILES', 'CLAUDE DEBUSSY': 'DEBUSSY',
            'ALFRED HITCHCOCK': 'HITCHCOCK', 'DUSTIN HOFFMAN': 'HOFFMAN', 'LAURENCE OLIVIER': 'OLIVIER', 'GILLIAN LYNNE': 'LYNNE', 'RICHARD STRAUSS': 'STRAUSS',
            'STANLEY KUBRICK': 'KUBRICK', 'NISE DA SILVEIRA': 'NISE', 'VEDRAN SMAILOVIĆ': 'SMAILOVIĆ', 'PABLO CASALS': 'CASALS'}
for k, _ in CHAVES:
    RUB_CAPS.setdefault(k, k)

FICHA, FICHA_FX = {}, {}
for bloco in re.split(r'\n\n(?=\*\*[^*]+\*\* · )', sec(PAR, 6)):
    m = re.match(r'\*\*([^*]+)\*\* · (.+)', bloco)
    if not m:
        continue
    nome = m.group(1).strip()
    k = next((c for c, n in CHAVES if n == nome or n.split()[-1] == nome.split()[-1]), None)
    if not k:
        continue
    linhas = bloco.split('\n')
    fxs = re.findall(r'\((36\.(\d\d))\)', bloco)
    corpo = ''.join(f'<p>{inl(l)}</p>' for l in linhas[1:] if not l.startswith('▶'))
    bts = ''.join(play_faixa(nn) for _, nn in fxs)
    FICHA[k] = f'<h3>{esc(nome)} <small>· {esc(m.group(2))}</small></h3>{corpo}' + (f'<p class="f-fx">{bts}</p>' if bts else '')
    FICHA_FX[k] = [nn for _, nn in fxs]
assert len(FICHA) == 30, sorted(set(NOME) - set(FICHA))

APRENDIZ_COR = '#a24f1f'   # o ocre da mão rupestre
VOZ = {k: (FAIXAS[FICHA_FX[k][0]]['cor'] if FICHA_FX.get(k) else APRENDIZ_COR) for k in NOME}
VOZ['APPRENTICE'] = APRENDIZ_COR
VOZ['HOST'] = '#55707f'
VOZ['CASALS'] = '#8a6a2a'

# tocar no nome: 2 a 3 notas do instrumento (o prelúdio da faixa do mestre; lote 2 traz os que faltam)
NOME_SOM = {'HOST': ('flauta-re', 0, 1.6, 'bone flute'), 'SCHOPENHAUER': ('flauta-sol', 0, 1.6, 'flute'),
            'NIETZSCHE': ('motivo-3501', 0, 2.2, 'piano'), 'PAINTER': ('g04-violoncelo-3504', 0, 2.2, 'cello'),
            'MICHELANGELO': ('g01-violao-3505', 0, 2.2, 'steel-string guitar'), 'MILES': ('g02-nota-3506', 0, 2.2, 'muted trumpet'),
            'DEBUSSY': ('motivo-3501', 1.6, 2.2, 'piano'), 'HITCHCOCK': ('g03-pizzicato-3507', 0, 2, 'pizzicato strings'),
            'WHISTLER': ('g05-piano-3508', 0, 2.2, 'piano'), 'LEONARDO': ('g06-violoncelo-3509', 0, 2.2, 'cello'),
            'MOZART': ('g07-floreio-1', 0, 1.2, 'fast piano'), 'HOKUSAI': ('g08-harmonico-1', 0, 1.6, 'guitar in harmonics'),
            'MONET': ('g09-nota-1', 0, 1.6, 'piano'), 'RODIN': ('g10-contrabaixo-3513', 0, 2.2, 'double bass'),
            'KLEE': ('g11-feltro-1', 0, 1.6, 'felt piano'), 'BEETHOVEN': ('g12-violino-3515', 0, 2.2, 'violin'),
            'OLIVIER': ('g13-vaudeville-3516', 0, 2, 'vaudeville piano'), 'HOFFMAN': ('g13-vaudeville-3516', 0, 2, 'vaudeville piano'),
            'LYNNE': ('g14-harpa-3517', 0, 2.2, 'harp'), 'STRAUSS': ('g15-subida-3518', 0, 2.2, 'low cello'),
            'KUBRICK': ('g15-subida-3518', 0, 2.2, 'low cello'), 'TCHAIKOVSKY': ('g16-violino-1', 0, 1.6, 'violin'),
            'TOLSTOY': ('g16-violino-1', 0, 1.6, 'violin'), 'STRAVINSKY': ('g17-fagote-3520', 0, 2.2, 'bassoon'),
            'NISE': ('g18-viola-1', 0, 1.6, 'viola'), 'BOAL': ('g19-violao-3522', 0, 2, 'steel-string guitar'),
            'MATISSE': ('g04-violoncelo-3504', 0, 2.2, 'cello'), 'SMAILOVIĆ': ('g04-violoncelo-3504', 0, 2.2, 'cello'),
            'CASALS': ('g21-piano-3524', 0, 2.4, 'piano')}

# ---------------- gestos: rótulo e dica (como no PDF), quantos blocos seguintes o gesto revela ----------------
GESTO = {
    0: ('tocar', 'Touch · The flute', 'Touch the holes of the flute: four notes sound, and the fifth hole stays silent.', 3),
    1: ('raspar', 'Scrape · The marble', 'Scrape the stone with your finger to free the line.', 0),
    2: ('esperar', 'Wait · The pause', "Stop moving the page, and Miles's line appears.", 0),
    3: ('cortar', 'Cut · The scissors', 'Cut the dull strips. The ones that stay come back at Dawn.', 0),
    4: ('segurar', 'Hold · The hand on the wall', 'Hold your finger on the wall and leave your hand marked in ochre.', 1),
    5: ('segurar', 'Hold · The painting', 'Hold the frame, and the painting paints itself in two seconds.', 1),
    6: ('esperar', "Wait · Don't touch", "Don't touch: only then do Leonardo's lines draw themselves.", 1),
    7: ('tocar', 'Touch · The crossings-out', 'Touch the crossings-out to see what lay underneath.', 0),
    8: ('tocar', 'Touch · The signature', 'Touch the signature and watch Hokusai change his name.', 0),
    9: ('tocar', 'Touch · The names', 'Touch the names of things until the table turns to colour.', 2),
    10: ('girar', 'Turn · The bronze', 'Drag your finger to turn the statue.', 2),
    11: ('tocar', 'Touch · The line', "Touch the tablecloth and take Klee's line for a walk.", 0),
    12: ('tocar', 'Touch · The impossible passage', 'Try to play the notes that run away. Then let go.', 0),
    13: ('tocar', 'Touch · The mask', "Put on and take off the actor's mask.", 1),
    14: ('girar', 'Turn · The radio', 'Turn the radio dial and watch the page dance.', 1),
    15: ('arrastar', 'Drag · The bone', 'Throw the bone into the air.', 1),
    16: ('tocar', 'Touch · The candles', 'Light a candle and watch the flame pass from one to the next.', 0),
    17: ('arrastar', 'Drag · Time', 'Drag time from 1913 to today: the booing turns into applause.', 1),
    18: ('pintar', 'Paint · The mandala', 'Paint the segments. The mandala stays on the cave wall.', 0),
    19: ('escolher', 'Choose · The stage', 'Choose how the scene ends.', 0),
    20: ('tocar', 'Touch · The toast', 'Touch the glass: with each clink, a master gives their answer.', 3),
    21: ('tocar', 'Touch · The piano', 'Touch the keyboard, and Casals plays Bach.', 0),
    22: ('tocar', 'Touch · The fifth hole', 'Touch the fifth hole: now it sounds.', 4),
    23: ('escrever', 'Write · The name', 'Write here the name of whoever stayed.', 0),
}

# ícones próprios do livro, em traço dourado (nada de emojis)
ICONE = {
    'raspar': '<path d="M5 17c3-1 5-4 7-7s4-5 7-6"/><path d="M4 20h7"/><path d="M14 4l6 6"/>',
    'esperar': '<path d="M9 6v12M15 6v12"/>',
    'cortar': '<circle cx="6" cy="17" r="2.6"/><circle cx="18" cy="17" r="2.6"/><path d="M8 15L18 4M16 15L6 4"/>',
    'segurar': '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
    'tocar': '<path d="M10 20v-9a1.6 1.6 0 013.2 0v5"/><path d="M13.2 13.5a1.6 1.6 0 013.2 0V17c0 2-1.5 3.5-3.5 3.5H11"/><path d="M8 5a4 4 0 017 2.6"/>',
    'pintar': '<path d="M14 4l6 6-8 8-6-6z"/><path d="M6 12c-2 1-2 4-3 6 3 0 6-1 6-3"/>',
    'escolher': '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    'girar': '<path d="M19 12a7 7 0 11-3-5.7"/><path d="M17 3v4h-4"/>',
    'arrastar': '<path d="M12 20V5M6 10l6-6 6 6"/>',
    'escrever': '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
}


def icone(k):
    return f'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">{ICONE[k]}</svg>'


# ---------------- a pauta (♪): notas numa pauta pequena, sem texto ----------------
ALTURA = {'ré': 0, 'fá': 2, 'fá#': 2, 'sol': 3, 'lá': 4, 'ré2': 7}


def pauta(linha, cls=''):
    notas = [n.strip() for n in linha.replace('♪', '').split('·')]
    if notas and notas[-1] == 'ré' and len(notas) == 5:
        notas[-1] = 'ré2'
    w = 40 + len(notas) * 34
    s = [f'<svg viewBox="0 0 {w} 64" width="{w}" height="64" aria-hidden="true">']
    for i in range(5):
        y = 14 + i * 8
        s.append(f'<line x1="2" x2="{w - 2}" y1="{y}" y2="{y}"/>')
    s.append('<path class="clave" d="M16 52c-4-2-4-8 1-9 5 0 6 7 0 8-7 1-9-9-3-15 6-6 9-11 6-20-4 3-6 9-3 18l5 24c1 4-3 6-5 4"/>')
    for i, n in enumerate(notas):
        y = 50 - ALTURA[n] * 4 + 4
        x = 44 + i * 34
        if n == 'fá#':
            s.append(f'<text x="{x - 15}" y="{y + 4}" class="sust">♯</text>')
        cls_n = ' ultima' if i == len(notas) - 1 else ''
        s.append(f'<g class="nota{cls_n}" data-i="{i}"><ellipse cx="{x}" cy="{y}" rx="5.4" ry="4" transform="rotate(-20 {x} {y})"/><line x1="{x + 5}" x2="{x + 5}" y1="{y}" y2="{y - 24}"/></g>')
        if n == 'ré':
            s.append(f'<line x1="{x - 8}" x2="{x + 8}" y1="{y}" y2="{y}"/>')
    s.append('</svg>')
    seq = ','.join(notas)
    EN = {'ré': 'D', 'fá': 'F', 'fá#': 'F sharp', 'sol': 'G', 'lá': 'A', 'ré2': 'D'}
    return f'<button class="pauta {cls}" type="button" data-pauta="{esc(seq)}" aria-label="Play the notes: {esc(", ".join(EN[n] for n in notas))}">{"".join(s)}</button>'


# ---------------- osso escondido (camada de descoberta) ----------------
OSSOS = {  # página: trecho do texto que vira o esconderijo
    'c2': 'a thin white bone', 'a6': 'gnawed wild-boar bone', 'e2': 'bone-handled chisel', 'p4': 'bone-handled knife',
    'v5': 'bone-handled modelling tool', 'q5': 'with a cane', 's3': 'the bone the painter of Sulawesi left there', 'b7': 'taps the bone of the flute against his glass',
    'm4': 'leaves the bone flute on the plate',
}


def esconde_osso(htm, lp):
    t = OSSOS.get(lp)
    if not t or esc(t) not in htm:
        return htm
    return htm.replace(esc(t), f'<span class="osso" data-osso="{lp}" role="button" tabindex="0">{esc(t)}</span>', 1)


# ---------------- texto das páginas ----------------
def chave_de(nome):
    nome = nome.strip()
    return (next((c for c, n in CHAVES if n == nome or n.split()[-1] == nome.split()[-1]), None)
            or next((c for c, n in CHAVES if n.split()[0] == nome.split()[0] != 'The'), None))


def versalete(htm):
    """nomes em versalete nas rubricas: A APRENDIZ → a Aprendiz em versalete"""
    for cap in sorted(RUB_CAPS, key=len, reverse=True):
        htm = re.sub(rf'(?<![\w>]){re.escape(cap)}(?![\w<])', lambda m: '<span class="vs">' + ' '.join(w if w.lower() in ('de', 'da', 'van', 'of', 'the') else w.capitalize() for w in m.group(0).lower().split()) + '</span>', htm)
    return htm


def fala(par, lp):
    m = re.match(r'\*\*([^*]+)\*\*\s*(\*\([^)]*\)\*)?\s*—\s*(.+)$', par, re.S)
    if not m:
        return None
    k = m.group(1).strip()
    assert k in NOME, ('voz desconhecida', k, lp)
    aside = f' <em class="rub-in">{inl(m.group(2)[1:-1])}</em>' if m.group(2) else ''
    return k, (f'<p class="fala" data-voz="{k}"><button class="nome" type="button" data-nome="{k}" style="--v:{VOZ[k]}">{esc(k.capitalize())}</button>'
               f'{aside} — {esconde_osso(inl(m.group(3)), lp)}</p>')


def cartao(nomes, instr, dica, nn):
    # o nome do convidado: tocar faz soar o instrumento dele
    ks = []
    for n in re.split(r',\s*| and ', nomes):
        k = chave_de(n)
        if k:
            ks.append(k)
    k0 = ks[0] if ks else 'HOST'
    return (f'<div class="cartao" style="--v:{VOZ[k0]}"><button class="c-nome nome" type="button" data-nome="{k0}">{esc(nomes)}</button>'
            f'<p class="c-instr">{esc(instr)}</p><p class="c-dica">{inl(dica)}</p>{play_faixa(nn, "", "c-fx")}</div>')


def ouca(cena):
    # os refrões gravados para o livro em português são cantados em português: aqui o botão toca a faixa 36.NN
    # (só 01 e 24, instrumentais e iguais nos dois álbuns, usam refrao-3501/3524)
    linhas = ''.join(
        f'<li><button class="pill refrao" type="button" data-refrao="{nn}"><i class="play" aria-hidden="true"></i><span><b class="nn" style="--c:{FAIXAS[nn]["cor"]}">{nn}</b> {esc(fx(nn))}<small>{"chorus" if nn in ("01", "24") else "the track"}</small></span></button>'
        f'<a class="inteira" href="{SITE}/#brilliant-{nn}" data-faixa="{nn}">Listen to the whole track</a></li>' for nn in cena[6])
    return f'<div class="ouca kp"><p class="rotulo-c">Listen on the album</p><ul>{linhas}</ul></div>'


def caderninho(txt, extra=''):
    return f'<div class="cad-nota kp"><p class="rotulo-c">In the Apprentice’s notebook</p><p class="cad-txt">{txt}</p>{extra}</div>'


def gesto_html(n, lp, extra=''):
    tipo, rot, dica, _ = GESTO[n]
    return (f'<div class="gesto kp" data-g="{n}" id="g{n}"><p class="g-rot">{icone(tipo)}<span>{esc(rot)}</span></p>'
            f'<p class="g-dica">{esc(dica)}</p><div class="g-area"></div>{extra}<p class="g-res" aria-live="polite"></p>'
            f'<button class="pill mini mostrar" type="button"><span>Show</span></button></div>')


TIRAS = ['invitation', 'desire', 'boredom', 'pages', 'nothing', 'silence', 'music', 'soup']


def paginas_do_manuscrito():
    md = ler('banquet-of-answers-manuscript')
    partes = re.split(r'^# ', md, flags=re.M)[2:]   # sem o cabeçalho
    out = []   # (lp_id, cena, html, falantes, emcena)
    intros = {}
    for parte in partes:
        cab, _, resto = parte.partition('\n')
        cena = None
        for c in CENAS:
            if (c[0] == 'chegada' and cab.startswith('ARRIVAL')) or (c[0].startswith('cena') and cab.startswith('SCENE ' + c[0][-1] + ' ')) or (c[0] == 'madrugada' and cab.startswith('DAWN')):
                cena = c
                break
        assert cena, cab
        antes, *pgs = re.split(r'^## ', resto, flags=re.M)
        intros[cena[0]] = [l.strip('*') for l in antes.strip().split('\n') if l.strip().startswith('*') and not l.startswith('**')]
        for pg in pgs:
            cabp, _, corpo = pg.partition('\n')
            m = re.search(r'\b([CAEPVQSBM]\d{1,2})\b', cabp)
            lp = m.group(1).lower()
            out.append((lp, cena, cabp, corpo.strip().strip('-').strip()))
    return out, intros


def render_pagina(lp, cena, cabp, corpo):
    blocos = [b.strip() for b in re.split(r'\n\s*\n', corpo) if b.strip() and b.strip() != '---']
    h, falantes, emcena = [], [], []
    revela, g_atual = 0, None
    t6 = False
    for b in blocos:
        cls_rev = f' vela" data-rev="{g_atual}' if revela > 0 else ''
        # nomes em versalete nas rubricas: quem está em cena
        for cap, k in RUB_CAPS.items():
            if re.search(rf'\b{re.escape(cap)}\b', b) and k not in emcena:
                emcena.append(k)
        if 'Place card' in cabp:
            if b.startswith('>'):
                linhas = [l[1:].strip() for l in b.split('\n')]
                if '·' in linhas[0]:
                    for l in linhas:
                        m = re.match(r'\*\*(.+?)\*\* · (.+?) · \*(.+)\*$', l)
                        nn = CENAS_FX_CARTAO[lp].pop(0)
                        h.append(cartao(m.group(1), m.group(2), m.group(3), nn))
                else:   # o anfitrião: nome, instrumento e dica em linhas separadas
                    h.append(cartao(linhas[0].strip('*'), linhas[1], linhas[2].strip('*'), CENAS_FX_CARTAO[lp].pop(0)))
            continue
        m = re.match(r'\*\*\[G(\d+)\]\*\*$', b)
        if m:
            n = int(m.group(1)); g_atual = n; revela = GESTO[n][3]
            if n == 3:
                tiras = ''.join(f'<button class="tira" type="button" data-t="{i + 1}" aria-pressed="false"><b>{i + 1}</b> {inl(re.sub(r"^\d+\. ", "", t))}</button>'
                                for i, t in enumerate(TIRAS_TXT))
                h.append(gesto_html(3, lp, f'<div class="tiras">{tiras}</div><p class="g3-bt"><button class="pill mini" type="button" data-projetar><span>Projetar</span></button></p>'))
            elif n in (1, 2):
                h.append(('G', n))   # o próximo bloco (a fala) vai para dentro do gesto
            else:
                h.append(gesto_html(n, lp))
            continue
        if re.match(r'^1\. ', b):   # as tiras da tesoura (já estão no gesto)
            continue
        if b.startswith('♪'):
            h.append(f'<div class="pauta-p{cls_rev}">{pauta(b, "fl")}</div>')
            revela -= 1
            continue
        if b.startswith("> **In the Apprentice's notebook"):
            linhas = [l[1:].strip() for l in b.split('\n')]
            m = re.match(r"\*\*In the Apprentice's notebook[:,]?\*\*:?\s*(.*)$", linhas[0])
            if lp == 'm5':
                itens = ''.join(f'<li>{inl(l)}</li>' for l in linhas[1:] if l)
                h.append(f'<div class="cad-nota kp completo"><p class="rotulo-c">In the Apprentice’s notebook, now complete</p><ul class="cad-lista">{itens}</ul></div>')
            else:
                extra = ''.join(f'<p class="cad-obs">{inl(l)}</p>' for l in linhas[1:] if l)
                h.append(caderninho(inl(m.group(1)), extra))
            continue
        if b.startswith('> **Listen'):
            h.append(ouca(cena))
            continue
        if lp == 'm5' and b.startswith('> *Of the whole banquet'):
            h.append('<div class="frase-sobra" id="frase-sobra"><p class="fs-1">Of the whole banquet, this is what remained: <span data-fs="palavras">silence</span>. And <span data-fs="palco">your sharing</span>.</p>'
                     '<p class="fs-2">The rest was excess.</p><p class="fs-3"><span data-fs="nome"></span><span data-fs="pedra">The stone is yours.</span></p></div>')
            continue
        if lp == 'm5' and b.startswith('> **What remains'):
            h.append('<p class="sobra-calma">What remains is calm.</p>')
            continue
        if b.startswith('>'):   # bilhete (Q2) ou canção (B8)
            linhas = [inl(l[1:].strip()) for l in b.split('\n')]
            cls = 'cancao' if len(linhas) > 2 else 'bilhete'
            h.append(f'<blockquote class="{cls}{cls_rev}">' + ''.join(f'<p>{l}</p>' for l in linhas) + '</blockquote>')
            continue
        if b.startswith('- **If you chose'):
            for item in b.split('\n'):
                m = re.match(r'- \*\*If you chose "(.+?)":\*\*\s*(.+)$', item)
                op = {'Sit and listen to both': 'descanso', 'Put the stone on the table': 'firmeza', 'Show the stone to everyone': 'partilha'}[m.group(1)]
                h.append(f'<p class="rub escolha" data-op="{op}"><span class="esc-se">If you chose “{esc(m.group(1))}”: </span>{inl(m.group(2).strip("*"))}</p>')
            continue
        f = fala(b, lp)
        if f:
            k, p = f
            if k not in falantes:
                falantes.append(k)
            if t6:
                p = p.replace('<p class="fala"', '<p class="fala se-t6"')
            if revela > 0:
                p = p.replace('<p class="fala"', f'<p class="fala vela" data-rev="{g_atual}"', 1)
                revela -= 1
            if h and isinstance(h[-1], tuple):
                n = h.pop()[1]
                h.append(gesto_html(n, lp, f'<div class="g-fala">{p}</div>'))
            else:
                h.append(p)
            continue
        if b.startswith('*') and b.endswith('*'):
            txt = b.strip('*')
            if txt.startswith('If the reader cuts strip 6'):
                t6 = True
            cls = ' se-t6' if t6 else ''
            if txt.startswith('Strip 6 goes back'):
                t6 = False
            p = f'<p class="rub{cls}{cls_rev}">{versalete(esconde_osso(inl(txt), lp))}</p>'
            if revela > 0:
                revela -= 1
            h.append(p)
            continue
        h.append(f'<p>{esconde_osso(inl(b), lp)}</p>')
    assert not any(isinstance(x, tuple) for x in h), lp
    return ''.join(h), falantes, emcena


# faixas de cada cartão de mesa (como no PDF do livro)
CENAS_FX_CARTAO = {'c1': ['02'], 'a1': ['03', '03', '04'], 'e1': ['05', '06', '07'], 'p1': ['08', '09', '10', '11'], 'v1': ['12', '13', '14'],
                   'q1': ['15', '16', '17'], 's1': ['18', '19', '20', '21'], 'b1': ['22', '23', '23']}
TIRAS_TXT = re.findall(r'^\d+\. (.+)$', ler('banquet-of-answers-manuscript'), re.M)[:8]
assert len(TIRAS_TXT) == 8


def figura(lp, cls='il'):
    nome = PAG_IMG.get(lp)
    if not nome:
        return ''
    alt = ALT.get(nome, '')
    return (f'<figure class="{cls}"><img data-src="img/{nome}.webp" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" '
            f'alt="{esc(alt)}" width="1100" height="917" decoding="async"></figure>')


def lp_sec(lp, parte, conteudo, cena=None, falantes=(), emcena=(), titulo='', cls=''):
    attrs = f' data-parte="{parte}"'
    if cena:
        attrs += f' data-cena="{cena[0]}" data-luz="{cena[7]}"'
    fichas = list(falantes) or [k for k in emcena if k in FICHA]
    if fichas:
        attrs += f' data-fichas="{",".join(fichas)}"'
    if titulo:
        attrs += f' data-tit="{esc(titulo)}"'
    return f'<section class="lp {cls}" id="{lp}"{attrs}>{conteudo}</section>'


# ---------------- paratextos ----------------
def capa():
    # a capa nova já traz o título e "Lidomar" desenhados: imagem inteira, quadrada, sem texto por cima; embaixo, no azul da base (#19223f)
    return lp_sec('capa', 'capa', '<figure class="capa-img capa-quadrada"><img src="capa-card.webp" alt="The Banquet of Answers, by Lidomar: the long stone table in the cave, the masters seated on both sides and the host at the far end" width="1200" height="1200" fetchpriority="high"></figure>'
                  '<div class="capa-txt"><h1 class="vh">The Banquet of Answers</h1><p class="capa-sobre">A book to read, touch and hear</p>'
                  '<p class="capa-sub">The book of the album <em>Brilliant Answers — Art That Calms</em></p>'
                  '<p class="capa-cred">Answers by the masters · Table set by Lidomar vs AI</p>'
                  '<p class="capa-bt"><button class="pill mini" type="button" data-ir="convite"><span>Read the book</span></button><button class="pill mini" type="button" data-album><i class="play" aria-hidden="true"></i><span>Listen to the album</span></button></p>'
                  f'<p class="capa-gemeo"><a href="{PT_URL}" hreflang="pt-BR" lang="pt-BR">Também em português: O Banquete das Respostas</a></p></div>')


OFF_BT = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Read offline</span></button>'
          '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remove from device</button></span>')


def convite():
    t = sec(PAR, 1)
    q = [l[1:].strip() for l in t.split('\n') if l.startswith('>')]
    corpo = ''.join(f'<p>{inl(l)}</p>' if l else '<p class="esp"></p>' for l in q)
    return lp_sec('convite', 'convite', '<button class="selo" type="button" data-selo aria-label="The hand seal: touch to open the book">'
                  '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M24 50c-6-6-9-12-8-16 1-3 4-2 5 1l2 4V18c0-3 4-3 4 0v12-16c0-3 4-3 4 0v16-14c0-3 4-3 4 0v15-11c0-3 4-3 4 0v19c0 6-2 9-5 11z"/></svg></button>'
                  f'<div class="convite-txt">{corpo}</div>', titulo='Invitation')


def epigrafe():
    return lp_sec('epigrafe', 'epigrafe', figura('epigrafe') + '<div class="epi">' + pauta('♪ ré · fá · sol · lá', 'epi-p') + '</div>', titulo='Epigraph')


def cardapio():
    linhas = []
    for c in CENAS:
        sub = f' · <em>{esc(c[4])}</em>' if c[4] else ''
        tema = '' if c[0] == 'chegada' else f' · {esc(c[3])}'
        nome = c[3] if c[0] == 'chegada' else c[2]
        if c[0] == 'chegada':
            tema = ' · the question at the door'
        if c[0] == 'madrugada':
            nome, tema = 'Dawn', ' · What remains'
        linhas.append(f'<div class="cd-w"><button class="cd-l" type="button" data-ir="abre-{c[0]}"><span><b>{esc(nome)}</b>{tema}{sub}</span><span class="pn" data-pn="abre-{c[0]}"></span></button></div>')
    fim = ''.join(f'<div class="cd-w"><button class="cd-l mini" type="button" data-ir="{a}"><span>{t}</span><span class="pn" data-pn="{a}"></span></button></div>' for a, t in (('notas-1', 'Kitchen notes'), ('glossario', 'Glossary'), ('ficha', 'Credits')))
    return lp_sec('cardapio', 'cardapio', '<h2 class="cd-t kn">Menu</h2><p class="cd-s kn">The Banquet of Answers · <em>served from dusk to dawn</em></p>'
                  + ''.join(linhas) + fim, titulo='Menu')


def convidados():
    rows = [r for r in re.findall(r'^\| (.+?) \| (.+?) \| (.+?) \|$', sec(PAR, 4), re.M) if r[0] != 'Guest']
    itens = []
    for nome, instr, linha in rows:
        k = next((c for c, n in CHAVES if n == nome or n.split()[-1] == nome.split()[-1]), None) or next((c for c, n in CHAVES if n.split()[0] == nome.split()[0] != 'The'), None)
        if nome.startswith('*('):
            itens.append(f'<div class="cv-w vazio"><span class="cv-n">one extra place</span><span class="cv-i">—</span><span class="cv-l">—</span></div>')
            continue
        itens.append(f'<div class="cv-w"><button type="button" class="cv" data-ficha="{k}" style="--v:{VOZ[k]}"><span class="cv-n">{esc(nome)}</span><span class="cv-i">{esc(instr) if instr != "—" else ""}</span><span class="cv-l">{inl(linha)}</span></button></div>')
    return lp_sec('convidados-1', 'convidados', '<h2 class="cd-t kn">Guests</h2><p class="cd-s kn"><em>in order of arrival · touch a name to read their card</em></p>'
                  + ''.join(itens), titulo='Guests')


def guia():
    t = sec(PAR, 5)
    p1 = re.search(r'### Page 1(.*?)###', t, re.S).group(1)
    p2 = re.search(r'### Page 2(.*?)\*The guide', t, re.S).group(1)
    sinais = ['raspar', 'esperar', 'cortar', 'segurar', 'tocar', 'pintar', 'escolher']

    def q(bloco):
        out = []
        for l in bloco.split('\n'):
            if not l.startswith('>'):
                continue
            l = l[1:].strip()
            if not l:
                continue
            if '**Scrape**' in l or '**Touch**' in l:
                continue
            out.append(f'<p>{inl(l).replace("ⓘ", "<b class=\"i-ic\">i</b>").replace("⚙", "<b class=\"cfg-ic\">⚙</b>")}</p>')
        return out
    a = q(p1)
    NOME_S = {'raspar': 'Scrape', 'esperar': 'Wait', 'cortar': 'Cut', 'segurar': 'Hold', 'tocar': 'Touch', 'pintar': 'Paint', 'escolher': 'Choose'}
    ic = '<ul class="sinais">' + ''.join(f'<li>{icone(s)}<span>{NOME_S[s]}</span></li>' for s in sinais) + '</ul>'
    a.insert(3, ic)
    return (lp_sec('guia-1', 'guia', figura('guia-1') + '<h2 class="cd-t">How to sit at this banquet</h2>' + ''.join(a), titulo='Guide')
            + lp_sec('guia-2', 'guia', '<h2 class="cd-t">How to sit at this banquet <small>(2)</small></h2>' + ''.join(q(p2)), titulo='Guide'))


def abertura(c, intro):
    num = {'cena1': 'Scene 1', 'cena2': 'Scene 2', 'cena3': 'Scene 3', 'cena4': 'Scene 4', 'cena5': 'Scene 5', 'cena6': 'Scene 6', 'cena7': 'Scene 7'}.get(c[0], '')
    rot = c[2] if c[0] != 'chegada' else 'The question at the door'
    tit = c[3]
    if c[0] == 'madrugada':
        rot, tit = 'Dawn', 'What remains'
    if c[0] == 'chegada':
        tit = 'Arrival'
    intro_h = ''.join(f'<p class="ab-intro">{inl(i)}</p>' for i in intro)
    fxs = ''.join(f'<li>{play_faixa(nn)}</li>' for nn in c[5])
    return lp_sec('abre-' + c[0], 'abertura', f'<p class="ab-rot">{esc(rot)}</p><h2 class="ab-t">{esc(tit)}</h2>' + (f'<p class="ab-num">{num}</p>' if num else '')
                  + intro_h + f'<ul class="ab-fx">{fxs}</ul>', cena=c, titulo=tit, cls='escura')


def notas():
    t = sec(PAR, 7)
    rows = [r for r in re.findall(r'^\| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$', t, re.M) if r[0] != 'Scene']
    itens = []
    for cena, reg, lenda, cria in rows:
        nome = {'2': 'Scene 2', '3': 'Scene 3', '4': 'Scene 4', '5': 'Scene 5', '6': 'Scene 6', '7': 'Scene 7'}.get(cena, cena if cena != 'Arrival and 1' else 'Arrival and Scene 1')
        partes = f'<p><b>On record:</b> {inl(reg)}</p>'
        if lenda.strip() != '—':
            partes += f'<p><b>Legend or uncertain:</b> {inl(lenda)}</p>'
        partes += f'<p><b>Created for the book:</b> {inl(cria)}</p>'
        itens.append(f'<div class="nota-c"><h3>{esc(nome)}</h3>{partes}</div>')
    abre = re.search(r'> (.+)', t).group(1)
    fecha = re.findall(r'> (.+)', t)[1]
    fontes = re.search(r'\*\*Main sources:\*\* (.+)', t).group(1)
    return (lp_sec('notas-1', 'notas', f'<h2 class="cd-t">Kitchen notes</h2><p class="nota-intro">{inl(abre)}</p>' + ''.join(itens) + f'<p class="nota-fim">{inl(fecha)}</p>', titulo='Kitchen notes', cls='notas')
            + lp_sec('notas-2', 'notas', f'<h2 class="cd-t">Sources</h2><p>{inl(fontes)}</p><p class="nota-intro">The dialogue is the book’s own creation. Lines the masters actually said or wrote appear in italics; uncertain attributions appear as “they say” or “the story goes”.</p>', titulo='Kitchen notes', cls='notas'))


def glossario():
    itens = re.findall(r'^- \*\*(.+?):\*\* (.+)$', sec(PAR, 8), re.M)
    return lp_sec('glossario', 'glossario', '<h2 class="cd-t">Glossary</h2><dl class="gloss">' + ''.join(f'<dt>{esc(a)}</dt><dd>{inl(b)}</dd>' for a, b in itens) + '</dl>', titulo='Glossary', cls='notas')


def ficha_tecnica():
    q = [l[1:].strip() for l in sec(PAR, 9).split('\n') if l.startswith('>')]
    corpo = []
    for l in q:
        if not l:
            continue
        if l.startswith('https://'):
            corpo.append(f'<p><a href="{l}" rel="license noopener" target="_blank">{esc(l)}</a></p>')
        else:
            corpo.append(f'<p>{inl(l)}</p>')
    return lp_sec('ficha', 'ficha', '<h2 class="cd-t">Credits</h2>' + ''.join(corpo).replace('<p><strong>The Banquet of Answers</strong></p>', '<p class="ft-tit">The Banquet of Answers</p>')
                  + f'<p class="ft-gemeo"><a href="{PT_URL}" hreflang="pt-BR" lang="pt-BR">Também em português: O Banquete das Respostas</a></p>', titulo='Credits', cls='notas')


def ouca_album():
    lis = ''.join(f'<li>{play_faixa(nn)}</li>' for nn in sorted(FAIXAS))
    return lp_sec('ouca', 'ouca', '<h2 class="cd-t">Listen</h2><p class="cd-s"><em>Brilliant Answers — Art That Calms</em> · 24 tracks</p>'
                  '<p class="ouca-bt"><button class="pill mini" type="button" data-album><i class="play" aria-hidden="true"></i><span>Listen to the whole album</span></button></p>'
                  f'<ul class="ab-fx album">{lis}</ul>', titulo='Listen')


QUARTA = [l[1:].strip() for l in sec(PAR, 10).split('\n') if l.startswith('>') and l[1:].strip()]


def quarta():
    corpo = ''.join(f'<p>{inl(l)}</p>' for l in QUARTA)
    return lp_sec('quarta', 'quarta', figura('quarta') + f'<div class="q-txt">{corpo}</div>'
                  '<p class="q-bt"><button class="pill" data-compartilhar type="button"><i class="pi" aria-hidden="true">↗</i><span>Share the book</span></button></p>'
                  f'<p class="q-bt"><a class="pill mini pdf" href="The_Banquet_of_Answers.pdf?v=1" download><span>Download PDF</span></a>{OFF_BT}</p>', titulo='Back cover')


# ---------------- montagem ----------------
pags, intros = paginas_do_manuscrito()
corpo = [capa(), convite(), epigrafe(), cardapio(), convidados(), guia()]
cena_atual = None
TIT_PG = {}
for lp, cena, cabp, txt in pags:
    if cena is not cena_atual:
        corpo.append(abertura(cena, intros[cena[0]]))
        cena_atual = cena
    h, falantes, emcena = render_pagina(lp, cena, cabp, txt)
    if 'Cart' in cabp:   # cartões de mesa: a ficha de cada convidado do cartão
        falantes = []
        for m in re.finditer(r'class="c-nome nome" type="button" data-nome="[^"]+">([^<]+)<', h):
            for n in re.split(r',\s*| e ', html.unescape(m.group(1))):
                k = chave_de(n)
                if k and k not in falantes:
                    falantes.append(k)
    fig = '' if ('Cart' in cabp) else figura(lp)
    tit = cena[3] if cena[0] != 'chegada' else 'Arrival'
    if lp == 'm3':   # as marcas da noite na parede, à luz da manhã
        fig = fig.replace('</figure>', '<div class="marcas" aria-hidden="true"></div></figure>')
    extra = ' escondida' if lp == 'm6' else ''
    if lp in ('c1', 'a1', 'e1', 'p1', 'v1', 'q1', 's1', 'b1'):
        extra += ' cartoes'
    corpo.append(lp_sec(lp, 'cena', fig + f'<p class="cod" aria-hidden="true">{lp.upper()}</p>' + h, cena, falantes, emcena, tit, extra.strip()))
corpo += [notas(), glossario(), ficha_tecnica(), ouca_album(), quarta()]
corpo = ''.join(corpo)

LINHAS = {   # G20: a cada tim-tim, um mestre diz a sua resposta (tabela da Cena 7)
    # frases tiradas do manuscrito em inglês (falas, caderninho e o canto de B8)
    'brinde': [('MICHELANGELO', 'Take away what is left over'), ('MILES', "Keep the note you didn't play"), ('MONET', 'Forget the name, see the colour'), ('LEONARDO', 'The work is born first, here'),
               ('HOKUSAI', 'It is never too late'), ('BEETHOVEN', 'The spirit goes ahead'), ('LYNNE', 'A flaw may be a gift'), ('TOLSTOY', 'Pass it on'), ('NISE', 'Give pain a form')]}
CADERNO = []   # as respostas da noite, na ordem das cenas
for lp, cena, cabp, txt in pags:
    m = re.search(r"\*\*In the Apprentice's notebook:\*\* \*(.+?)\*", txt)
    if m:
        CADERNO.append({'lp': lp, 'cena': cena[0], 't': m.group(1)})

COMPARTILHAR = ("The Banquet of Answers, by Lidomar.\n\nA young sculptor is about to give up. On the night she thinks of quitting everything, she receives an invitation with no sender: bring your question. "
                "At the table sit Michelangelo, Monet, Beethoven, Hokusai, Nise da Silveira and other masters who never met.\n\n"
                "A book to read, touch and hear, with the music of the album Brilliant Answers. And there is a place set for you.\n\nRead it here:")
DADOS = {
    'cenas': [{'id': c[0], 'rot': c[2], 'tit': c[3], 'luz': c[7], 'fx': c[6]} for c in CENAS],
    'faixas': FAIXAS, 'lanca': LANCA, 'fichas': FICHA, 'voz': VOZ, 'nomeSom': NOME_SOM, 'nomes': {k: n for k, n in CHAVES},
    'tiras': TIRAS, 'brinde': [{'k': k, 'n': k.capitalize(), 't': t, 'cor': VOZ[k]} for k, t in LINHAS['brinde']],
    'ossos': list(OSSOS), 'caderno': CADERNO, 'sons': sorted(SONS),
    'compartilhar': COMPARTILHAR,
}

TITULO = 'The Banquet of Answers · Lidomar'
DESC = re.sub(r'\*', '', QUARTA[0])
assert len(TITULO) <= 60 and len(DESC) <= 160, (len(TITULO), len(DESC))
LD = {"@context": "https://schema.org", "@type": "Book", "@id": URL + '#livro', "name": "The Banquet of Answers",
      "alternativeHeadline": "A night at the table with the masters of art",
      "author": {"@type": "Person", "name": "Lidomar", "url": SITE}, "inLanguage": "en", "datePublished": "2026-12-20",
      "genre": ["Fiction", "Illustrated book", "Art"], "typicalAgeRange": "14-",
      "about": [{"@type": "Thing", "name": "What art is for"}, {"@type": "Thing", "name": "Art history"}, {"@type": "Thing", "name": "Creative process"}],
      "description": re.sub(r'\*', '', ' '.join(QUARTA)), "image": URL + 'capa-card.webp', "url": URL,
      "license": "https://creativecommons.org/licenses/by-sa/4.0/", "isAccessibleForFree": True,
      "character": [{"@type": "Person", "name": n} for k, n in CHAVES if k not in ('HOST', 'APPRENTICE', 'PAINTER')],
      "translationOfWork": {"@type": "Book", "@id": PT_URL + '#livro', "name": "O Banquete das Respostas", "inLanguage": "pt-BR", "url": PT_URL},
      "workExample": [{"@type": "Book", "name": "The Banquet of Answers", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": URL + 'The_Banquet_of_Answers.pdf', "inLanguage": "en"}],
      "isBasedOn": {"@type": "MusicAlbum", "name": "Brilliant Answers — Art That Calms", "byArtist": {"@type": "MusicGroup", "name": "Lidomar"}, "url": SITE + '/?a=brilliant-answers', "numTracks": 24}}


def v(arq):
    with open(os.path.join(DEST, arq), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]


pagina = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITULO}</title>
<meta name="description" content="{esc(DESC)}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="en" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{PT_URL}">
<link rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">
<meta property="og:type" content="book">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="pt_BR">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="{TITULO}">
<meta property="og:description" content="{esc(DESC)}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}capa-card.webp">
<meta property="og:image:type" content="image/webp">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="1200">
<meta property="og:image:alt" content="The Banquet of Answers, by Lidomar">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}/img/og/{SLUG}.jpg">
<meta name="theme-color" content="#1a2240">
<link rel="preload" href="fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/cinzel-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="livro.css?v={v('livro.css')}">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header class="topo">
 <a class="chip sair" id="sair" href="/#literatura" aria-label="Back to Literature">‹ Literature</a>
 <span class="topo-d">
  <button class="chip ic-bt" id="bt-info" type="button" aria-label="Who is speaking on this page"><b class="i-ic">i</b></button>
  <button class="chip ic-bt" id="bt-cad" type="button" aria-label="The Apprentice's notebook"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h11a1 1 0 011 1v16a1 1 0 01-1 1H6z"/><path d="M9 3v18M12 8h4M12 11h4"/></svg><i class="cad-n" id="cad-n" hidden></i></button>
  <button class="chip" id="bt-som" type="button" aria-pressed="false" aria-label="Sound">♪ <span>Sound</span></button>
  <button class="chip ic-bt" id="bt-cfg" type="button" aria-label="Effects on / off: sound, motion and gestures" aria-expanded="false">⚙</button>
 </span>
</header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">{corpo}</main>
<footer class="pe">
 <button class="nav" id="ant" type="button" aria-label="Previous page">‹</button>
 <div class="barra" id="barra"></div>
 <button class="nav" id="prox" type="button" aria-label="Next page">›</button>
 <p class="lic" aria-hidden="true">Text and images under CC BY-SA 4.0 · Lidomar vs AI</p>
</footer>
<div class="legenda" id="legenda" aria-live="polite"></div>
<div id="gaveta" hidden role="dialog" aria-modal="true" aria-label="Cards"><div class="gv-in"><button class="gv-x" type="button" aria-label="Close">✕</button><div class="gv-c"></div><p class="gv-dica">Touch outside or swipe down to close</p></div></div>
<div id="cfg" hidden role="dialog" aria-label="Effects on / off"><div class="cfg-in"><p class="cfg-t">Effects on / off</p>
 <label><input type="checkbox" data-cfg="som"> Sound</label>
 <label><input type="checkbox" data-cfg="mov"> Motion</label>
 <label><input type="checkbox" data-cfg="gestos"> Gestures</label>
 <p class="cfg-n">With the effects off, all the text appears and the choices use the defaults.</p><button class="pill mini" id="cfg-ok" type="button"><span>Close</span></button></div></div>
<script>window.BANQUETE={json.dumps(DADOS, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v={v('../ler-offline.js')}"></script>
<script src="livro.js?v={v('livro.js')}"></script>
</body>
</html>
'''
with open(os.path.join(DEST, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(pagina)
print('ok', len(pagina), 'bytes;', corpo.count('class="lp'), 'logical pages;', len(FICHA), 'cards;', len(CADERNO), 'notebook entries')
