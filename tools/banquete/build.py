#!/usr/bin/env python3
"""O Banquete das Respostas · gerador do livro digital (v2, 15/12/2026).

Lê os textos do livro (os .md, que NÃO vão para o site) e escreve
literatura/banquete-das-respostas/index.html. O livro.js e o livro.css ficam na pasta do livro.

Uso:  python3 tools/banquete/build.py <pasta-dos-textos>

Fontes (ordem de prevalência do comando do autor):
  manuscrito (texto) > lista de sons (sons) > tabelas de gestos das cenas > ficha > padrões dos livros.
Imagens: tools/banquete/imagens.json (cada pintura na página em que está no PDF do livro).
Faixas do álbum 35: títulos e áudios vêm do data.js do site.
Mudanças depois de publicado: corrigir o .md e rodar de novo (comando de ajuste), nunca montagem nova.
"""
import hashlib, html, json, os, re, sys

TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/banquete/txt'
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SLUG = 'banquete-das-respostas'
DEST = os.path.join(RAIZ, 'literatura', SLUG)
SITE = 'https://lidomar.art'
URL = f'{SITE}/literatura/{SLUG}/'
ALBUM = f'{SITE}/#a-respostas-geniais'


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
_alb = [a for a in _d['albuns'] if a['slug'] == 'respostas-geniais'][0]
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
    return (f'<a class="fx {cls}" href="{SITE}/#respostas-{nn}" data-faixa="{nn}" aria-label="Ouvir {esc(f["t"])}">'
            f'<i class="play" aria-hidden="true"></i><b class="nn" style="--c:{f["cor"]}">{nn}</b>'
            f'<span>{esc(rot or f["t"])}</span></a>')


# ---------------- cenas ----------------
CENAS = [
    # id, letra, rótulo (prato), título, cardápio (o que se serve), faixas da abertura, faixas do "Ouça" (refrões), luz
    ('chegada', 'c', 'A pergunta à porta', 'Chegada', '', ['01', '02'], ['01', '02'], 'crepusculo'),
    ('cena1', 'a', 'Aperitivo', 'Por que a arte?', 'pão duro, castanhas e vinho escuro', ['02', '03', '04'], ['02', '03', '04'], 'anoitecer'),
    ('cena2', 'e', 'Entrada', 'Tirar o excesso', 'servida com pó de mármore', ['05', '06', '07'], ['05', '06', '07'], 'ambar'),
    ('cena3', 'p', 'Prato principal', 'O tempo invisível', 'assado de um dia inteiro', ['08', '09', '10', '11'], ['08', '09', '10', '11'], 'ambar-fundo'),
    ('cena4', 'v', 'Segundo prato', 'Aprender a ver', 'peixe prateado sobre folhas verdes', ['12', '13', '14'], ['12', '13', '14'], 'noite'),
    ('cena5', 'q', 'Queijos e vinho', 'A verdade de quem faz', '', ['15', '16', '17'], ['15', '16', '17'], 'meia-noite'),
    ('cena6', 's', 'Sobremesa', 'A obra que passa adiante', 'figos, mel e nozes', ['18', '19', '20', '21'], ['18', '19', '20', '21'], 'madrugada-funda'),
    ('cena7', 'b', 'O brinde', 'Fuga ou força?', '', ['22', '23'], ['22', '23'], 'velas'),
    ('madrugada', 'm', 'Madrugada', 'O que sobra', '', ['24'], ['24'], 'amanhecer'),
]
CENA_DE = {c[1]: c for c in CENAS}

# ---------------- personagens e fichas ⓘ ----------------
PAR = ler('banquete-das-respostas-paratextos')


def sec(md, n):
    m = re.search(rf'^# {n}\. .*?$(.*?)(?=^# \d+\. |\Z)', md, re.S | re.M)
    return m.group(1).strip()


# chave = como o manuscrito escreve o nome nas falas (versalete)
CHAVES = [('ANFITRIÃO', 'O anfitrião'), ('APRENDIZ', 'A Aprendiz'), ('SCHOPENHAUER', 'Arthur Schopenhauer'), ('NIETZSCHE', 'Friedrich Nietzsche'),
          ('PINTOR', 'O pintor de Sulawesi'), ('MICHELANGELO', 'Michelangelo Buonarroti'), ('MILES', 'Miles Davis'), ('DEBUSSY', 'Claude Debussy'),
          ('HITCHCOCK', 'Alfred Hitchcock'), ('WHISTLER', 'James McNeill Whistler'), ('LEONARDO', 'Leonardo da Vinci'), ('MOZART', 'Wolfgang Amadeus Mozart'),
          ('HOKUSAI', 'Katsushika Hokusai'), ('MONET', 'Claude Monet'), ('RODIN', 'Auguste Rodin'), ('KLEE', 'Paul Klee'), ('BEETHOVEN', 'Ludwig van Beethoven'),
          ('OLIVIER', 'Laurence Olivier'), ('HOFFMAN', 'Dustin Hoffman'), ('LYNNE', 'Gillian Lynne'), ('STRAUSS', 'Richard Strauss'), ('KUBRICK', 'Stanley Kubrick'),
          ('TCHAIKÓVSKI', 'Piotr Ilitch Tchaikóvski'), ('TOLSTÓI', 'Liev Tolstói'), ('STRAVINSKY', 'Igor Stravinsky'), ('NISE', 'Nise da Silveira'),
          ('BOAL', 'Augusto Boal'), ('MATISSE', 'Henri Matisse'), ('SMAILOVIĆ', 'Vedran Smailović'), ('CASALS', 'Pablo Casals')]
NOME = dict(CHAVES)
# como o nome aparece em versalete nas rubricas (para a ficha das páginas sem fala)
RUB_CAPS = {'O ANFITRIÃO': 'ANFITRIÃO', 'A APRENDIZ': 'APRENDIZ', 'O PINTOR DE SULAWESI': 'PINTOR', 'MILES DAVIS': 'MILES', 'CLAUDE DEBUSSY': 'DEBUSSY',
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
    fxs = re.findall(r'\((35\.(\d\d))\)', bloco)
    corpo = ''.join(f'<p>{inl(l)}</p>' for l in linhas[1:] if not l.startswith('▶'))
    bts = ''.join(play_faixa(nn) for _, nn in fxs)
    FICHA[k] = f'<h3>{esc(nome)} <small>· {esc(m.group(2))}</small></h3>{corpo}' + (f'<p class="f-fx">{bts}</p>' if bts else '')
    FICHA_FX[k] = [nn for _, nn in fxs]
assert len(FICHA) == 30, sorted(set(NOME) - set(FICHA))

APRENDIZ_COR = '#a24f1f'   # o ocre da mão rupestre
VOZ = {k: (FAIXAS[FICHA_FX[k][0]]['cor'] if FICHA_FX.get(k) else APRENDIZ_COR) for k in NOME}
VOZ['APRENDIZ'] = APRENDIZ_COR
VOZ['ANFITRIÃO'] = '#55707f'
VOZ['CASALS'] = '#8a6a2a'

# tocar no nome: 2 a 3 notas do instrumento (o prelúdio da faixa do mestre; lote 2 traz os que faltam)
NOME_SOM = {'ANFITRIÃO': ('flauta-re', 0, 1.6, 'flauta de osso'), 'SCHOPENHAUER': ('flauta-sol', 0, 1.6, 'flauta'),
            'NIETZSCHE': ('motivo-3501', 0, 2.2, 'piano'), 'PINTOR': ('g04-violoncelo-3504', 0, 2.2, 'violoncelo'),
            'MICHELANGELO': ('g01-violao-3505', 0, 2.2, 'violão de aço'), 'MILES': ('g02-nota-3506', 0, 2.2, 'trompete com surdina'),
            'DEBUSSY': ('motivo-3501', 1.6, 2.2, 'piano'), 'HITCHCOCK': ('g03-pizzicato-3507', 0, 2, 'cordas em pizzicato'),
            'WHISTLER': ('g05-piano-3508', 0, 2.2, 'piano'), 'LEONARDO': ('g06-violoncelo-3509', 0, 2.2, 'violoncelo'),
            'MOZART': ('g07-floreio-1', 0, 1.2, 'piano rápido'), 'HOKUSAI': ('g08-harmonico-1', 0, 1.6, 'violão em harmônicos'),
            'MONET': ('g09-nota-1', 0, 1.6, 'piano'), 'RODIN': ('g10-contrabaixo-3513', 0, 2.2, 'contrabaixo'),
            'KLEE': ('g11-feltro-1', 0, 1.6, 'piano de feltro'), 'BEETHOVEN': ('g12-violino-3515', 0, 2.2, 'violino'),
            'OLIVIER': ('g13-vaudeville-3516', 0, 2, 'piano de vaudeville'), 'HOFFMAN': ('g13-vaudeville-3516', 0, 2, 'piano de vaudeville'),
            'LYNNE': ('g14-harpa-3517', 0, 2.2, 'harpa'), 'STRAUSS': ('g15-subida-3518', 0, 2.2, 'violoncelo grave'),
            'KUBRICK': ('g15-subida-3518', 0, 2.2, 'violoncelo grave'), 'TCHAIKÓVSKI': ('g16-violino-1', 0, 1.6, 'violino'),
            'TOLSTÓI': ('g16-violino-1', 0, 1.6, 'violino'), 'STRAVINSKY': ('g17-fagote-3520', 0, 2.2, 'fagote'),
            'NISE': ('g18-viola-1', 0, 1.6, 'viola'), 'BOAL': ('g19-violao-3522', 0, 2, 'violão de aço'),
            'MATISSE': ('refrao-3523', 1, 2.2, 'violoncelo'), 'SMAILOVIĆ': ('refrao-3523', 1, 2.2, 'violoncelo'),
            'CASALS': ('g21-piano-3524', 0, 2.4, 'piano')}

# ---------------- gestos: rótulo e dica (como no PDF), quantos blocos seguintes o gesto revela ----------------
GESTO = {
    0: ('tocar', 'Tocar · a flauta', 'Toque os furos da flauta: quatro notas soam, e o quinto furo fica mudo.', 3),
    1: ('raspar', 'Raspar · o mármore', 'Raspe a pedra com o dedo para liberar a fala.', 0),
    2: ('esperar', 'Esperar · a pausa', 'Pare de mexer na página, e a fala de Miles aparece.', 0),
    3: ('cortar', 'Cortar · a tesoura', 'Toque nas tiras chatas para cortá-las. As que ficarem voltam na Madrugada.', 0),
    4: ('segurar', 'Segurar · a mão na parede', 'Segure o dedo na parede e deixe a sua mão marcada em ocre.', 1),
    5: ('segurar', 'Segurar · o quadro', 'Segure a moldura, e o quadro se pinta em dois segundos.', 1),
    6: ('esperar', 'Esperar · não tocar', 'Não toque: só assim as linhas de Leonardo se desenham.', 1),
    7: ('tocar', 'Tocar · as rasuras', 'Toque nas rasuras para ver o que havia por baixo.', 0),
    8: ('tocar', 'Tocar · a assinatura', 'Toque na assinatura e veja Hokusai trocar de nome.', 0),
    9: ('tocar', 'Tocar · os nomes', 'Toque nos nomes das coisas até a mesa virar cor.', 2),
    10: ('girar', 'Girar · o bronze', 'Arraste o dedo para girar a estátua.', 2),
    11: ('tocar', 'Tocar · a linha', 'Toque na toalha e leve a linha de Klee para passear.', 0),
    12: ('tocar', 'Tocar · a passagem impossível', 'Tente tocar as notas que fogem. Depois, solte.', 0),
    13: ('tocar', 'Tocar · a máscara', 'Vista e tire a máscara do ator.', 1),
    14: ('girar', 'Girar · o rádio', 'Gire o botão do rádio e veja a página dançar.', 1),
    15: ('arrastar', 'Arrastar · o osso', 'Jogue o osso para o alto.', 1),
    16: ('tocar', 'Tocar · as velas', 'Acenda uma vela e veja o fogo passar de uma a outra.', 0),
    17: ('arrastar', 'Arrastar · o tempo', 'Arraste o tempo de 1913 até hoje: a vaia vira aplauso.', 1),
    18: ('pintar', 'Pintar · a mandala', 'Pinte os gomos. A mandala fica na parede da caverna.', 0),
    19: ('escolher', 'Escolher · o palco', 'Escolha como a cena termina.', 0),
    20: ('tocar', 'Tocar · o brinde', 'Toque na taça: a cada tim-tim, um mestre diz a sua resposta.', 3),
    21: ('tocar', 'Tocar · o piano', 'Toque no teclado, e Casals toca Bach.', 0),
    22: ('tocar', 'Tocar · o quinto furo', 'Toque os furos da flauta. Agora o quinto soa.', 4),
    23: ('escrever', 'Escrever · o nome', 'Escreva aqui o nome de quem ficou.', 0),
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
    return f'<button class="pauta {cls}" type="button" data-pauta="{esc(seq)}" aria-label="Tocar as notas: {esc(", ".join(n.replace("ré2", "ré") for n in notas))}">{"".join(s)}</button>'


# ---------------- osso escondido (camada de descoberta) ----------------
OSSOS = {  # página: trecho do texto que vira o esconderijo
    'c2': 'um osso fino e branco', 'a6': 'osso de porco-selvagem', 'e2': 'cinzel de cabo de osso', 'p4': 'faca com cabo de osso',
    'v5': 'espátula de modelar com cabo de osso', 'q5': 'de bengala', 's3': 'o osso que o pintor de Sulawesi deixou ali', 'b7': 'bate o osso da flauta na taça',
    'm4': 'deixa a flauta de osso no prato',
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
            or next((c for c, n in CHAVES if n.split()[0] == nome.split()[0] != 'O'), None))


def versalete(htm):
    """nomes em versalete nas rubricas: A APRENDIZ → a Aprendiz em versalete"""
    for cap in sorted(RUB_CAPS, key=len, reverse=True):
        htm = re.sub(rf'(?<![\w>]){re.escape(cap)}(?![\w<])', lambda m: '<span class="vs">' + ' '.join(w if w.lower() in ('de', 'da', 'van') else w.capitalize() for w in m.group(0).lower().split()) + '</span>', htm)
    return htm


def fala(par, lp):
    m = re.match(r'\*\*([^*]+)\*\*\s*(\*\([^)]*\)\*)?\s*—\s*(.+)$', par, re.S)
    if not m:
        return None
    k = m.group(1).strip()
    k = {'PINTOR': 'PINTOR'}.get(k, k)
    assert k in NOME, ('voz desconhecida', k, lp)
    aside = f' <em class="rub-in">{inl(m.group(2)[1:-1])}</em>' if m.group(2) else ''
    return k, (f'<p class="fala" data-voz="{k}"><button class="nome" type="button" data-nome="{k}" style="--v:{VOZ[k]}">{esc(k.capitalize())}</button>'
               f'{aside} — {esconde_osso(inl(m.group(3)), lp)}</p>')


def cartao(nomes, instr, dica, nn):
    # o nome do convidado: tocar faz soar o instrumento dele
    ks = []
    for n in re.split(r',\s*| e ', nomes):
        k = chave_de(n)
        if k:
            ks.append(k)
    k0 = ks[0] if ks else 'ANFITRIÃO'
    return (f'<div class="cartao" style="--v:{VOZ[k0]}"><button class="c-nome nome" type="button" data-nome="{k0}">{esc(nomes)}</button>'
            f'<p class="c-instr">{esc(instr)}</p><p class="c-dica">{inl(dica)}</p>{play_faixa(nn, "", "c-fx")}</div>')


def ouca(cena):
    linhas = ''.join(
        f'<li><button class="pill refrao" type="button" data-refrao="{nn}"><i class="play" aria-hidden="true"></i><span><b class="nn" style="--c:{FAIXAS[nn]["cor"]}">{nn}</b> {esc(fx(nn))}<small>refrão</small></span></button>'
        f'<a class="inteira" href="{SITE}/#respostas-{nn}" data-faixa="{nn}">Ouvir a faixa inteira</a></li>' for nn in cena[6])
    return f'<div class="ouca kp"><p class="rotulo-c">Ouça no álbum</p><ul>{linhas}</ul></div>'


def caderninho(txt, extra=''):
    return f'<div class="cad-nota kp"><p class="rotulo-c">No caderninho da Aprendiz</p><p class="cad-txt">{txt}</p>{extra}</div>'


def gesto_html(n, lp, extra=''):
    tipo, rot, dica, _ = GESTO[n]
    return (f'<div class="gesto kp" data-g="{n}" id="g{n}"><p class="g-rot">{icone(tipo)}<span>{esc(rot)}</span></p>'
            f'<p class="g-dica">{esc(dica)}</p><div class="g-area"></div>{extra}<p class="g-res" aria-live="polite"></p>'
            f'<button class="pill mini mostrar" type="button"><span>Mostrar</span></button></div>')


TIRAS = ['convite', 'desejo', 'tédio', 'páginas', 'nada', 'silêncio', 'música', 'sopa']


def paginas_do_manuscrito():
    md = ler('banquete-das-respostas-manuscrito')
    partes = re.split(r'^# ', md, flags=re.M)[2:]   # sem o cabeçalho
    out = []   # (lp_id, cena, html, falantes, emcena)
    intros = {}
    for parte in partes:
        cab, _, resto = parte.partition('\n')
        cena = None
        for c in CENAS:
            if cab.upper().startswith(c[3].upper()) or (c[0].startswith('cena') and cab.startswith('CENA ' + c[0][-1] + ' ')) or (c[0] == 'madrugada' and cab.startswith('MADRUGADA')):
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
        if 'Cartão de mesa' in cabp or 'Cartões de mesa' in cabp:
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
        if b.startswith('> **No caderninho da Aprendiz'):
            linhas = [l[1:].strip() for l in b.split('\n')]
            m = re.match(r'\*\*No caderninho da Aprendiz[:,]?\*\*:?\s*(.*)$', linhas[0])
            if lp == 'm5':
                itens = ''.join(f'<li>{inl(l)}</li>' for l in linhas[1:] if l)
                h.append(f'<div class="cad-nota kp completo"><p class="rotulo-c">No caderninho da Aprendiz, agora completo</p><ul class="cad-lista">{itens}</ul></div>')
            else:
                extra = ''.join(f'<p class="cad-obs">{inl(l)}</p>' for l in linhas[1:] if l)
                h.append(caderninho(inl(m.group(1)), extra))
            continue
        if b.startswith('> **Ouça'):
            h.append(ouca(cena))
            continue
        if lp == 'm5' and b.startswith('> *Do banquete'):
            h.append('<div class="frase-sobra" id="frase-sobra"><p class="fs-1">Do banquete inteiro, sobrou isto: <span data-fs="palavras">silêncio</span>. E <span data-fs="palco">a sua partilha</span>.</p>'
                     '<p class="fs-2">O resto era excesso.</p><p class="fs-3"><span data-fs="nome"></span><span data-fs="pedra">A pedra é sua.</span></p></div>')
            continue
        if lp == 'm5' and b.startswith('> **O que sobra'):
            h.append('<p class="sobra-calma">O que sobra é a calma.</p>')
            continue
        if b.startswith('>'):   # bilhete (Q2) ou canção (B8)
            linhas = [inl(l[1:].strip()) for l in b.split('\n')]
            cls = 'cancao' if len(linhas) > 2 else 'bilhete'
            h.append(f'<blockquote class="{cls}{cls_rev}">' + ''.join(f'<p>{l}</p>' for l in linhas) + '</blockquote>')
            continue
        if b.startswith('- **Se escolheu'):
            for item in b.split('\n'):
                m = re.match(r'- \*\*Se escolheu "(.+?)":\*\*\s*(.+)$', item)
                op = {'Sentar e ouvir os dois': 'descanso', 'Pôr a pedra na mesa': 'firmeza', 'Mostrar a pedra a todos': 'partilha'}[m.group(1)]
                h.append(f'<p class="rub escolha" data-op="{op}"><span class="esc-se">Se escolheu “{esc(m.group(1))}”: </span>{inl(m.group(2).strip("*"))}</p>')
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
            if txt.startswith('Se o leitor cortar a tira 6'):
                t6 = True
            cls = ' se-t6' if t6 else ''
            if txt.startswith('A tira 6 volta'):
                t6 = False
            p = f'<p class="rub{cls}{cls_rev}">{versalete(esconde_osso(inl(txt), lp))}</p>'
            if revela > 0:
                revela -= 1
            if 'É ele' not in p and lp == 'q5' and 'Com a máscara' in txt:
                p = p.replace('</p>', '</p>')
            h.append(p)
            continue
        h.append(f'<p>{esconde_osso(inl(b), lp)}</p>')
    assert not any(isinstance(x, tuple) for x in h), lp
    return ''.join(h), falantes, emcena


# faixas de cada cartão de mesa (como no PDF do livro)
CENAS_FX_CARTAO = {'c1': ['02'], 'a1': ['03', '03', '04'], 'e1': ['05', '06', '07'], 'p1': ['08', '09', '10', '11'], 'v1': ['12', '13', '14'],
                   'q1': ['15', '16', '17'], 's1': ['18', '19', '20', '21'], 'b1': ['22', '23', '23']}
TIRAS_TXT = re.findall(r'^\d+\. (.+)$', ler('banquete-das-respostas-manuscrito'), re.M)[:8]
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
    return lp_sec('capa', 'capa', f'<figure class="capa-img"><img src="img/imagem-mestre.webp" alt="{esc(ALT["imagem-mestre"])}: a mesa comprida de pedra na caverna, os mestres sentados dos dois lados e o anfitrião ao fundo" width="1100" height="909" fetchpriority="high"></figure>'
                  '<div class="capa-txt"><p class="capa-sobre">Um livro para ler, tocar e ouvir</p><h1>O Banquete das Respostas</h1><p class="capa-autor">Lidomar</p>'
                  '<p class="capa-sub">Livro do álbum <em>Respostas Geniais — Arte que Acalma</em></p>'
                  f'<p class="capa-bt"><a class="pill mini pdf" href="O_Banquete_das_Respostas.pdf?v=2" download><span>Baixar PDF</span></a>{OFF_BT}</p></div>')


OFF_BT = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Ler sem internet</span></button>'
          '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remover do aparelho</button></span>')


def convite():
    t = sec(PAR, 1)
    q = [l[1:].strip() for l in t.split('\n') if l.startswith('>')]
    corpo = ''.join(f'<p>{inl(l)}</p>' if l else '<p class="esp"></p>' for l in q)
    return lp_sec('convite', 'convite', '<button class="selo" type="button" data-selo aria-label="O selo da mão: tocar abre o livro">'
                  '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M24 50c-6-6-9-12-8-16 1-3 4-2 5 1l2 4V18c0-3 4-3 4 0v12-16c0-3 4-3 4 0v16-14c0-3 4-3 4 0v15-11c0-3 4-3 4 0v19c0 6-2 9-5 11z"/></svg></button>'
                  f'<div class="convite-txt">{corpo}</div>', titulo='Convite')


def epigrafe():
    return lp_sec('epigrafe', 'epigrafe', figura('epigrafe') + '<div class="epi">' + pauta('♪ ré · fá · sol · lá', 'epi-p') + '</div>', titulo='Epígrafe')


def cardapio():
    linhas = []
    for c in CENAS:
        sub = f' · <em>{esc(c[4])}</em>' if c[4] else ''
        tema = '' if c[0] == 'chegada' else f' · {esc(c[3])}'
        nome = c[3] if c[0] == 'chegada' else c[2]
        if c[0] == 'chegada':
            tema = ' · a pergunta à porta'
        if c[0] == 'madrugada':
            nome, tema = 'Madrugada', ' · O que sobra'
        linhas.append(f'<div class="cd-w"><button class="cd-l" type="button" data-ir="abre-{c[0]}"><span><b>{esc(nome)}</b>{tema}{sub}</span><span class="pn" data-pn="abre-{c[0]}"></span></button></div>')
    fim = ''.join(f'<div class="cd-w"><button class="cd-l mini" type="button" data-ir="{a}"><span>{t}</span><span class="pn" data-pn="{a}"></span></button></div>' for a, t in (('notas-1', 'Notas da cozinha'), ('glossario', 'Glossário'), ('ficha', 'Ficha técnica')))
    return lp_sec('cardapio', 'cardapio', '<h2 class="cd-t kn">Cardápio</h2><p class="cd-s kn">Banquete das Respostas · <em>servido do crepúsculo ao amanhecer</em></p>'
                  + ''.join(linhas) + fim, titulo='Cardápio')


def convidados():
    rows = [r for r in re.findall(r'^\| (.+?) \| (.+?) \| (.+?) \|$', sec(PAR, 4), re.M) if r[0] != 'Convidado']
    itens = []
    for nome, instr, linha in rows:
        k = next((c for c, n in CHAVES if n == nome or n.split()[-1] == nome.split()[-1]), None) or next((c for c, n in CHAVES if n.split()[0] == nome.split()[0] != 'O'), None)
        if nome.startswith('*('):
            itens.append(f'<div class="cv-w vazio"><span class="cv-n">um lugar a mais</span><span class="cv-i">—</span><span class="cv-l">—</span></div>')
            continue
        itens.append(f'<div class="cv-w"><button type="button" class="cv" data-ficha="{k}" style="--v:{VOZ[k]}"><span class="cv-n">{esc(nome)}</span><span class="cv-i">{esc(instr) if instr != "—" else ""}</span><span class="cv-l">{inl(linha)}</span></button></div>')
    return lp_sec('convidados-1', 'convidados', '<h2 class="cd-t kn">Convidados</h2><p class="cd-s kn"><em>por ordem de chegada · toque num nome para ler a ficha</em></p>'
                  + ''.join(itens), titulo='Convidados')


def guia():
    t = sec(PAR, 5)
    p1 = re.search(r'### Página 1(.*?)###', t, re.S).group(1)
    p2 = re.search(r'### Página 2(.*?)\*O guia', t, re.S).group(1)
    sinais = ['raspar', 'esperar', 'cortar', 'segurar', 'tocar', 'pintar', 'escolher']

    def q(bloco):
        out = []
        for l in bloco.split('\n'):
            if not l.startswith('>'):
                continue
            l = l[1:].strip()
            if not l:
                continue
            if '**Raspar**' in l or '**Tocar**' in l:
                continue
            out.append(f'<p>{inl(l).replace("ⓘ", "<b class=\"i-ic\">i</b>").replace("⚙", "<b class=\"cfg-ic\">⚙</b>")}</p>')
        return out
    a = q(p1)
    ic = '<ul class="sinais">' + ''.join(f'<li>{icone(s)}<span>{s.capitalize()}</span></li>' for s in sinais) + '</ul>'
    a.insert(3, ic)
    return (lp_sec('guia-1', 'guia', figura('guia-1') + '<h2 class="cd-t">Como sentar-se a este banquete</h2>' + ''.join(a), titulo='Guia')
            + lp_sec('guia-2', 'guia', '<h2 class="cd-t">Como sentar-se a este banquete <small>(2)</small></h2>' + ''.join(q(p2)), titulo='Guia'))


def abertura(c, intro):
    num = {'cena1': 'Cena 1', 'cena2': 'Cena 2', 'cena3': 'Cena 3', 'cena4': 'Cena 4', 'cena5': 'Cena 5', 'cena6': 'Cena 6', 'cena7': 'Cena 7'}.get(c[0], '')
    rot = c[2] if c[0] != 'chegada' else 'A pergunta à porta'
    tit = c[3]
    if c[0] == 'madrugada':
        rot, tit = 'Madrugada', 'O que sobra'
    if c[0] == 'chegada':
        tit = 'Chegada'
    intro_h = ''.join(f'<p class="ab-intro">{inl(i)}</p>' for i in intro)
    fxs = ''.join(f'<li>{play_faixa(nn)}</li>' for nn in c[5])
    return lp_sec('abre-' + c[0], 'abertura', f'<p class="ab-rot">{esc(rot)}</p><h2 class="ab-t">{esc(tit)}</h2>' + (f'<p class="ab-num">{num}</p>' if num else '')
                  + intro_h + f'<ul class="ab-fx">{fxs}</ul>', cena=c, titulo=tit, cls='escura')


def notas():
    t = sec(PAR, 7)
    rows = [r for r in re.findall(r'^\| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$', t, re.M) if r[0] != 'Cena']
    itens = []
    for cena, reg, lenda, cria in rows:
        nome = {'2': 'Cena 2', '3': 'Cena 3', '4': 'Cena 4', '5': 'Cena 5', '6': 'Cena 6', '7': 'Cena 7'}.get(cena, cena if cena != 'Chegada e 1' else 'Chegada e Cena 1')
        partes = f'<p><b>Registrado:</b> {inl(reg)}</p>'
        if lenda.strip() != '—':
            partes += f'<p><b>Lenda ou incerto:</b> {inl(lenda)}</p>'
        partes += f'<p><b>Criação do livro:</b> {inl(cria)}</p>'
        itens.append(f'<div class="nota-c"><h3>{esc(nome)}</h3>{partes}</div>')
    abre = re.search(r'> (.+)', t).group(1)
    fecha = re.findall(r'> (.+)', t)[1]
    fontes = re.search(r'\*\*Fontes principais:\*\* (.+)', t).group(1)
    cuid = ler('banquete-das-respostas-ficha')
    return (lp_sec('notas-1', 'notas', f'<h2 class="cd-t">Notas da cozinha</h2><p class="nota-intro">{inl(abre)}</p>' + ''.join(itens) + f'<p class="nota-fim">{inl(fecha)}</p>', titulo='Notas da cozinha', cls='notas')
            + lp_sec('notas-2', 'notas', f'<h2 class="cd-t">Fontes</h2><p>{inl(fontes)}</p><p class="nota-intro">As falas são criação do livro. As frases que os mestres de fato disseram ou escreveram aparecem em itálico; as atribuições incertas aparecem como “dizem que” ou “conta-se”.</p>', titulo='Notas da cozinha', cls='notas'))


def glossario():
    itens = re.findall(r'^- \*\*(.+?):\*\* (.+)$', sec(PAR, 8), re.M)
    return lp_sec('glossario', 'glossario', '<h2 class="cd-t">Glossário</h2><dl class="gloss">' + ''.join(f'<dt>{esc(a)}</dt><dd>{inl(b)}</dd>' for a, b in itens) + '</dl>', titulo='Glossário', cls='notas')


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
    return lp_sec('ficha', 'ficha', '<h2 class="cd-t">Ficha técnica</h2>' + ''.join(corpo).replace('<p><strong>O Banquete das Respostas</strong></p>', '<p class="ft-tit">O Banquete das Respostas</p>')
                  + '<p class="ft-gemeo"><a href="https://lidomar.art/literatura/banquet-of-answers/" hreflang="en" lang="en">Also in English: The Banquet of Answers</a></p>', titulo='Ficha técnica', cls='notas')


def ouca_album():
    lis = ''.join(f'<li>{play_faixa(nn)}</li>' for nn in sorted(FAIXAS))
    return lp_sec('ouca', 'ouca', '<h2 class="cd-t">Ouça</h2><p class="cd-s"><em>Respostas Geniais — Arte que Acalma</em> · 24 faixas</p>'
                  '<p class="ouca-bt"><button class="pill mini" type="button" data-album><i class="play" aria-hidden="true"></i><span>Ouvir o álbum inteiro</span></button></p>'
                  f'<ul class="ab-fx album">{lis}</ul>', titulo='Ouça')


QUARTA = [l[1:].strip() for l in sec(PAR, 10).split('\n') if l.startswith('>') and l[1:].strip()]


def quarta():
    corpo = ''.join(f'<p>{inl(l)}</p>' for l in QUARTA)
    return lp_sec('quarta', 'quarta', figura('quarta') + f'<div class="q-txt">{corpo}</div>'
                  '<p class="q-bt"><button class="pill" data-compartilhar type="button"><i class="pi" aria-hidden="true">↗</i><span>Compartilhar o livro</span></button></p>'
                  f'<p class="q-bt"><a class="pill mini pdf" href="O_Banquete_das_Respostas.pdf?v=2" download><span>Baixar PDF</span></a>{OFF_BT}</p>', titulo='Quarta capa')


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
    tit = cena[3] if cena[0] != 'chegada' else 'Chegada'
    if lp == 'm3':   # as marcas da noite na parede, à luz da manhã
        fig = fig.replace('</figure>', '<div class="marcas" aria-hidden="true"></div></figure>')
    extra = ' escondida' if lp == 'm6' else ''
    if lp in ('c1', 'a1', 'e1', 'p1', 'v1', 'q1', 's1', 'b1'):
        extra += ' cartoes'
    corpo.append(lp_sec(lp, 'cena', fig + f'<p class="cod" aria-hidden="true">{lp.upper()}</p>' + h, cena, falantes, emcena, tit, extra.strip()))
corpo += [notas(), glossario(), ficha_tecnica(), ouca_album(), quarta()]
corpo = ''.join(corpo)

LINHAS = {   # G20: a cada tim-tim, um mestre diz a sua resposta (tabela da Cena 7)
    'brinde': [('MICHELANGELO', 'Tire o que sobra'), ('MILES', 'Guarde a nota que não tocou'), ('MONET', 'Esqueça o nome, veja a cor'), ('LEONARDO', 'Pense antes'),
               ('HOKUSAI', 'Nunca é tarde'), ('BEETHOVEN', 'O espírito vai na frente'), ('LYNNE', 'O defeito é dom'), ('TOLSTÓI', 'Passe adiante'), ('NISE', 'Dê forma à dor')]}
CADERNO = []   # as respostas da noite, na ordem das cenas
for lp, cena, cabp, txt in pags:
    m = re.search(r'\*\*No caderninho da Aprendiz:\*\* \*(.+?)\*', txt)
    if m:
        CADERNO.append({'lp': lp, 'cena': cena[0], 't': m.group(1)})

DADOS = {
    'cenas': [{'id': c[0], 'rot': c[2], 'tit': c[3], 'luz': c[7], 'fx': c[6]} for c in CENAS],
    'faixas': FAIXAS, 'lanca': LANCA, 'fichas': FICHA, 'voz': VOZ, 'nomeSom': NOME_SOM, 'nomes': {k: n for k, n in CHAVES},
    'tiras': TIRAS, 'brinde': [{'k': k, 'n': k.capitalize(), 't': t, 'cor': VOZ[k]} for k, t in LINHAS['brinde']],
    'ossos': list(OSSOS), 'caderno': CADERNO, 'sons': sorted(SONS),
    'compartilhar': 'O Banquete das Respostas, de Lidomar.\n\nUma jovem escultora está prestes a desistir. Na noite em que pensa largar tudo, recebe um convite sem remetente: traga a sua pergunta. À mesa estão Michelangelo, Monet, Beethoven, Hokusai, Nise da Silveira e outros mestres que nunca se encontraram.\n\nUm livro para ler, tocar e ouvir, com a música do álbum Respostas Geniais. E há um lugar posto para você.\n\nLeia aqui:',
}

TITULO = 'O Banquete das Respostas · Lidomar'
DESC = re.sub(r'\*', '', QUARTA[0])
assert len(TITULO) <= 60 and len(DESC) <= 160, (len(TITULO), len(DESC))
LD = {"@context": "https://schema.org", "@type": "Book", "@id": URL + '#livro', "name": "O Banquete das Respostas",
      "alternativeHeadline": "Uma noite à mesa com os mestres da arte",
      "author": {"@type": "Person", "name": "Lidomar", "url": SITE}, "inLanguage": "pt-BR", "datePublished": "2026-12-15",
      "genre": ["Ficção", "Livro ilustrado", "Arte"], "typicalAgeRange": "14-",
      "about": [{"@type": "Thing", "name": "Para que serve a arte"}, {"@type": "Thing", "name": "História da arte"}, {"@type": "Thing", "name": "Processo criativo"}],
      "description": re.sub(r'\*', '', ' '.join(QUARTA)), "image": URL + 'capa-card.webp', "url": URL,
      "license": "https://creativecommons.org/licenses/by-sa/4.0/", "isAccessibleForFree": True,
      "character": [{"@type": "Person", "name": n} for k, n in CHAVES if k not in ('ANFITRIÃO', 'APRENDIZ', 'PINTOR')],
      "workExample": [{"@type": "Book", "name": "O Banquete das Respostas", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": URL + 'O_Banquete_das_Respostas.pdf', "inLanguage": "pt-BR"}],
      "workTranslation": {"@type": "Book", "@id": "https://lidomar.art/literatura/banquet-of-answers/#livro", "name": "The Banquet of Answers", "inLanguage": "en", "url": "https://lidomar.art/literatura/banquet-of-answers/"},
      "isBasedOn": {"@type": "MusicAlbum", "name": "Respostas Geniais — Arte que Acalma", "byArtist": {"@type": "MusicGroup", "name": "Lidomar"}, "url": SITE + '/?a=respostas-geniais', "numTracks": 24}}


def v(arq):
    with open(os.path.join(DEST, arq), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]


pagina = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{TITULO}</title>
<meta name="description" content="{esc(DESC)}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{URL}">
<link rel="alternate" hreflang="en" href="https://lidomar.art/literatura/banquet-of-answers/">
<link rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">
<meta property="og:type" content="book">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="{TITULO}">
<meta property="og:description" content="{esc(DESC)}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{SITE}/img/og/{SLUG}.jpg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#1a2240">
<link rel="preload" href="fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/cinzel-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="livro.css?v={v('livro.css')}">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header class="topo">
 <a class="chip sair" id="sair" href="/#literatura" aria-label="Voltar para a Literatura">‹ Literatura</a>
 <span class="topo-d">
  <button class="chip ic-bt" id="bt-info" type="button" aria-label="Quem está falando nesta página"><b class="i-ic">i</b></button>
  <button class="chip ic-bt" id="bt-cad" type="button" aria-label="O caderninho da Aprendiz"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h11a1 1 0 011 1v16a1 1 0 01-1 1H6z"/><path d="M9 3v18M12 8h4M12 11h4"/></svg><i class="cad-n" id="cad-n" hidden></i></button>
  <button class="chip" id="bt-som" type="button" aria-pressed="false" aria-label="Som">♪ <span>Som</span></button>
  <button class="chip ic-bt" id="bt-cfg" type="button" aria-label="Ajustes: som, movimento e gestos" aria-expanded="false">⚙</button>
 </span>
</header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">{corpo}</main>
<footer class="pe">
 <button class="nav" id="ant" type="button" aria-label="Página anterior">‹</button>
 <div class="barra" id="barra"></div>
 <button class="nav" id="prox" type="button" aria-label="Próxima página">›</button>
 <p class="lic" aria-hidden="true">Texto e imagens sob CC BY-SA 4.0 · Lidomar vs IA</p>
</footer>
<div class="legenda" id="legenda" aria-live="polite"></div>
<div id="gaveta" hidden role="dialog" aria-modal="true" aria-label="Fichas"><div class="gv-in"><button class="gv-x" type="button" aria-label="Fechar">✕</button><div class="gv-c"></div><p class="gv-dica">Toque fora ou deslize para baixo para fechar</p></div></div>
<div id="cfg" hidden role="dialog" aria-label="Ajustes"><div class="cfg-in"><p class="cfg-t">Ajustes</p>
 <label><input type="checkbox" data-cfg="som"> Som</label>
 <label><input type="checkbox" data-cfg="mov"> Movimento</label>
 <label><input type="checkbox" data-cfg="gestos"> Gestos</label>
 <p class="cfg-n">Com os efeitos desligados, todo o texto aparece e as escolhas usam os padrões.</p><button class="pill mini" id="cfg-ok" type="button"><span>Fechar</span></button></div></div>
<script>window.BANQUETE={json.dumps(DADOS, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v={v('../ler-offline.js')}"></script>
<script src="livro.js?v={v('livro.js')}"></script>
</body>
</html>
'''
with open(os.path.join(DEST, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(pagina)
print('ok', len(pagina), 'bytes;', corpo.count('class="lp'), 'páginas lógicas;', len(FICHA), 'fichas;', len(CADERNO), 'notas do caderninho')
