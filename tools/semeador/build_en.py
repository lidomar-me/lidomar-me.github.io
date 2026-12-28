"""Gera literatura/o-ano-do-semeador/en/index.html: a edição em inglês, "The Year of the Sower".

Mesmo HTML, mesmo visual, mesmas imagens, sons e gestos da edição em português; só os textos mudam.
Os textos em inglês (the-year-of-the-sower-*.md) e os em português (o-ano-do-semeador-*.md) NÃO ficam no site.
Os capítulos em inglês trazem os mesmos títulos de página da edição em português ("## Página N · ..."):
cada página inglesa é casada com a mesma página portuguesa, que dá a imagem, o gesto, o som, a faixa e o caderno.

    python3 tools/semeador/build_en.py <pasta-dos-textos-pt> <pasta-dos-textos-en>

Comando de ajuste: corrija o .md e rode de novo.
"""
import sys, os, re, html, json, hashlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dante'))
from livro_idioma import SCRIPT, HEAD as IDIOMA

SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/semeador/txt'
SRC_EN = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/semeador/txt-en'
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEST = os.path.join(RAIZ, 'literatura', 'o-ano-do-semeador')
SITE = 'https://lidomar.art'
URL_PT = SITE + '/literatura/o-ano-do-semeador/'
URL = URL_PT + 'en/'
PDF = '../The_Year_of_the_Sower.pdf?v=2'

def ler(nome):
    with open(os.path.join(SRC, f'o-ano-do-semeador-{nome}.md'), encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')
def ler_en(nome):
    with open(os.path.join(SRC_EN, f'the-year-of-the-sower-{nome}.md'), encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')

esc = lambda s: html.escape(s, quote=True)
def inl(s):
    s = esc(s.strip())
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', s)
    return s
plano = lambda s: re.sub(r'\*+', '', s).strip()
blocos = lambda corpo: [b.strip('\n') for b in re.split(r'\n\s*\n', corpo) if b.strip()]

MESES = ['outubro', 'novembro', 'dezembro', 'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro']
NOME_PT = ['Outubro', 'Novembro', 'Dezembro', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro']
NOME = ['October', 'November', 'December', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September']
EST = ['outono'] * 3 + ['inverno'] * 4 + ['primavera'] * 3 + ['verao'] * 2
CAMPO = {'outono': '00-campo-outono-mestre.webp', 'inverno': '01-campo-inverno.webp', 'primavera': '02-campo-primavera.webp', 'verao': '03-campo-verao.webp'}
ESTACAO = {'outono': 'Autumn · Planting and discovering', 'inverno': 'Winter · Loving, falling and returning',
           'primavera': 'Spring · Forgiving and growing', 'verao': 'Summer · Keeping watch and reaping'}
PARABOLA = ['The Sower', 'The Hidden Treasure', 'The Pearl of Great Price', 'The Good Samaritan', 'The Prodigal Son: the departure',
            'The Prodigal Son: the fall', 'The Prodigal Son: the return', 'The Unforgiving Servant', 'The Mustard Seed', 'The Leaven',
            'The Ten Virgins', 'The Wheat and the Weeds']
FX_EN = ['Seeds on the Wind', 'The Treasure in the Field', 'The Last Pearl', 'By the Side of the Road', 'Far from Home', 'Between Mud and Loneliness',
         'The Embrace', 'Seventy Times Seven', 'Little Seed', 'The Leaven of Life', 'Lamps of the Night', 'Harvest Time']
GESTO = ['Slide your finger across the page to scatter the letters.', 'Tap the mouth of the cave to throw the stone.', 'Run your finger over the fabrics.',
         'Hold your finger on the man lying by the side of the road.', 'Drag your finger to turn the page of the calendar.',
         'The page is dark. Slide your finger along the trench to light the candles, one by one.', 'Drag your finger to open the gates.',
         'Tap the knots of the chain to undo them, one by one.', 'Hold your finger on the seat.', 'Tap the dough several times to knead it.',
         'The lamp grows dimmer as you read.', 'Try to pull up an ear of wheat.']
IMGS = sorted(os.listdir(os.path.join(DEST, 'img')))
ALT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'alt_en.json'), encoding='utf-8'))

def img_de(mes, parte):
    for f in IMGS:
        if f'-{mes}-{parte}-' in f: return f
    raise SystemExit(f'imagem não encontrada: {mes} {parte}')

def alt_pt(desc, padrao):   # o mesmo texto alternativo da edição em português (chave do alt_en.json)
    d = re.sub(r'\s*De 38% a 42%.*$', '', desc.strip()).rstrip('.')
    if re.match(r'(a ilustração existente|nova ilustração)', d) and ':' not in d: return padrao
    d = re.sub(r'^nova ilustração d[aoe]s? ', '', d)
    return 'Aquarela: ' + d[0].lower() + d[1:] + '.' if d else padrao
def alt(desc, padrao):
    a = alt_pt(desc, padrao)
    if a not in ALT: raise SystemExit('falta o texto alternativo em inglês de: ' + a)
    return ALT[a]

def figura(arq, alt_txt, cls='aq', eager=False):
    return f'<figure class="{cls}"><img src="../img/{arq}" alt="{esc(alt_txt)}" width="1374" height="1145" {"" if eager else "loading=\"lazy\" "}decoding="async" draggable="false"></figure>'

def pill(href, txt, ic='▶', ext=False, cls=''):
    alvo = ' target="_blank" rel="noopener"' if ext else ''
    i = f'<i class="pi{" play" if ic == "▶" else ""}" aria-hidden="true">{ic}</i>' if ic else ''
    return f'<a class="pill {cls}" href="{esc(href)}"{alvo}>{i}<span>{txt}</span></a>'

IND = ler('indice')
META = []
for m in re.finditer(r'### ([IVX]+)\. (\S+) · (.+?) · \d+–\d+\n\*Faixa (\d\d) (.+?) · Parábola: (.+?)\*', IND):
    META.append({'rom': m.group(1), 'nn': m.group(4), 'faixa': m.group(5)})
assert len(META) == 12
faixa_url = lambda nn: f'{SITE}/#parabolas-{nn}'
fx_html = lambda k: f'{esc(META[k]["faixa"])} <em>({esc(FX_EN[k])})</em>'

# ---------------- capítulos: estrutura da página portuguesa, texto da inglesa ----------------
NOTAS_SIGNO = '<p class="sig-nota kn-no"><button class="signo" data-nota="{m}" type="button">✎ This month\'s field note</button></p>'

def separa(corpo):
    bl = []
    for b0 in blocos(corpo):
        ls = b0.split('\n')
        if ls[0].startswith(('**Imagem', '**Som', '**Gesto')) or re.match(r'^\*\*[A-ZÇ]+\*\*$', ls[0]):
            cur = []
            for l in ls:
                if cur and (l.startswith(('**Imagem', '**Som', '**Gesto')) or re.match(r'^\*\*[A-ZÇ]+\*\*$', cur[0])):
                    bl.append('\n'.join(cur)); cur = []
                cur.append(l)
            bl.append('\n'.join(cur))
        else:
            bl.append(b0)
    return bl

def tipo_en(b, parte):
    if b.startswith('> **'): return 'parabola'
    if b.startswith('> ') and parte == 'campo': return 'almanaque'
    if b.startswith('> ') and parte == 'verso': return 'verso'
    if b.startswith("**This month's practice**"): return 'pratica'
    if b.startswith('**The question**'): return 'pergunta'
    if re.match(r'^\*[^*]+\*$', b) and parte in ('cena', 'oliveira'): return 'lugar'
    return 'p'

def capitulo(k):
    mes = MESES[k]
    secs = re.findall(r'## Página (\d+) · (.+?)\n(.*?)(?=\n## Página |\Z)', ler(mes).split('## Notas do campo')[0], re.S)
    secs_en = {int(n): (t, c) for n, t, c in re.findall(r'## Página (\d+) · (.+?)\n(.*?)(?=\n## Página |\Z)', ler_en(mes), re.S)}
    assert sorted(secs_en) == [int(n) for n, _, _ in secs], (mes, sorted(secs_en))
    out, cena_vista, refl_vista, gesto_feito = [], False, False, False
    ultima_cena = max(int(n) for n, t, _ in secs if t.startswith('A cena'))
    for n, tit, corpo in secs:
        n = int(n); tit_en, corpo_en = secs_en[n]
        assert tit_en.split(' — ')[0] == tit.split(' — ')[0], (mes, n, tit, tit_en)
        corpo = corpo.replace('\n---', '').strip()
        parte = ('campo' if tit.startswith('O campo') else 'cena' if tit.startswith('A cena') else 'oliveira' if 'oliveira' in tit
                 else 'reflexao' if tit.startswith('A reflexão') else 'parabola' if 'parábola' in tit.lower() and tit.startswith('O fechamento') else 'verso')
        sub = lambda: inl(tit_en.split('—', 1)[1])
        topo, meio, fig = [], [], None
        if parte == 'cena' and not cena_vista: topo.append(f'<h3 class="kn">The scene: {sub()}</h3>'); cena_vista = True
        elif parte == 'reflexao' and not refl_vista: topo.append(f'<h3 class="kn">The reflection: {sub()}</h3>'); refl_vista = True
        elif parte == 'oliveira': topo.append(f'<h3 class="kn">The olive tree: {sub()}</h3>')
        elif parte == 'verso': topo.append('<h3 class="kn rot3">The verse, the practice and the question</h3>')
        # a página portuguesa dá a sequência; cada bloco de texto é trocado pelo bloco inglês correspondente
        en = [b for b in blocos(corpo_en.replace('\n---', ''))]
        for b in separa(corpo):
            if b.startswith('**Imagem'):
                d = b.split(':**', 1)[1]
                if parte == 'campo': fig = figura(CAMPO[EST[k]], alt(d, f'Aquarela: o campo à beira do Mar da Galileia em {NOME_PT[k].lower()}'), eager=(k == 0))
                elif parte == 'cena': fig = figura(img_de(mes, 'cena'), alt(d, 'Aquarela da cena'))
                elif parte == 'oliveira': fig = figura(img_de(mes, 'oliveira'), alt(d, 'Aquarela: a oliveira à beira do Mar da Galileia'))
                elif parte == 'parabola': fig = figura(img_de(mes, 'parabola'), alt(d, f'Aquarela da parábola: {re.search(r"Parábola: (.+?)\*", IND.split("### ")[k + 1]).group(1)}'))
                continue
            if b.startswith('**Som:') or re.match(r'^\*\(No livro digital', b): continue
            if b.startswith('**Gesto:'):
                meio.append(f'<div class="gesto" data-g="{k}"><p class="g-dica"><span aria-hidden="true">✋</span> {esc(GESTO[k])}</p><div class="g-area"></div><p class="g-res" aria-live="polite"></p><button class="pill mini mostrar" type="button">Show</button></div>')
                gesto_feito = True; continue
            if parte == 'campo' and re.match(r'^\*\*[A-ZÇ]+\*\*', b):
                topo.append(f'<p class="rot kn">The field this month</p><h2 class="mes kn" id="{mes}"><span class="mes-n">{NOME[k]}</span><span class="sr"> · {esc(PARABOLA[k])}</span></h2>' + '<p class="lp-off">' + OFF_BT + '</p>')
                meio.append(f'<p class="estacao kn">{esc(ESTACAO[EST[k]])}</p>')
                continue
            if parte == 'campo' and re.match(r'^\*[^*]+ · [^*]+\*$', b) and 'Faixa' not in b: continue   # a estação (já posta em inglês)
            if re.match(r'^\*Faixa (\d\d) · (.+?) ▶\*$', b):
                meio.append('<p class="faixa-p">' + pill(faixa_url(META[k]['nn']), f'Track {META[k]["nn"]} · {fx_html(k)}', cls='faixa') + '</p>'); continue
            if b.startswith('**Caderno do campo:**'):
                meio.append(f'<div class="caderno"><label class="rotulo" for="cad-{k}">Field notebook</label><textarea id="cad-{k}" data-cad="{k}" rows="3" placeholder="It stays only on this device and comes back on the threshing floor, in September."></textarea><p class="cad-bt"><button class="pill mini" type="button" data-guardar="{k}"><i class="pi" aria-hidden="true">✓</i><span>Save</span></button><span class="cad-ok" aria-live="polite"></span></p></div>')
                continue
            # bloco de texto: vem do inglês
            tp_pt = 'lugar' if re.match(r'^\*[^*]+\*$', b) and parte in ('cena', 'oliveira') else 'texto'
            if tp_pt == 'lugar' and (not en or tipo_en(en[0], parte) != 'lugar'): continue   # a edição inglesa não repete esta linha
            assert en, (mes, n, 'faltou texto em inglês para', b[:60])
            e = en.pop(0); tp = tipo_en(e, parte)
            if tp == 'lugar': meio.append(f'<p class="lugar kn">{esc(plano(e))}</p>')
            elif tp == 'almanaque': meio.append(f'<p class="almanaque">{inl(e[2:])}</p>')
            elif tp == 'parabola':
                linhas = [l[1:].strip() for l in e.split('\n')]
                m2 = re.match(r'\*\*(.+?)\*\* · \*(.+)\*', linhas[0])
                topo.append('<h3 class="kn">The parable</h3>')
                meio.append(f'<p class="ref kn"><strong>{esc(m2.group(1))}</strong> · <em>{esc(m2.group(2))}</em></p>')
                meio.append(f'<p class="sintese">{inl(" ".join(l for l in linhas[1:] if l))}</p>')
            elif tp == 'verso':
                linhas = [l[1:].strip() for l in e.split('\n')]
                vs = [l for l in linhas if not l.startswith('—')]
                meio.append('<blockquote class="verso">' + '<br>'.join(inl(v) for v in vs) + '</blockquote>')
                meio.append('<p class="faixa-p">' + pill(faixa_url(META[k]['nn']), fx_html(k), cls='faixa') + '</p>')
            elif tp == 'pratica':
                meio.append('<p class="rotulo kn">This month\'s practice</p>'); meio.append(f'<p>{inl(e.split(chr(10), 1)[1])}</p>')
            elif tp == 'pergunta':
                meio.append('<p class="rotulo kn">The question</p>'); meio.append(f'<p class="pergunta" data-perg="{k}">{inl(e.split(chr(10), 1)[1])}</p>')
            else:
                t = inl(e.replace('\n', ' ')).replace('<em>a word</em>', '<em data-palavra>a word</em>')
                meio.append(f'<p>{t}</p>')
        assert not en, (mes, n, 'sobrou texto em inglês', [x[:50] for x in en])
        if parte == 'cena' and n == ultima_cena: meio.append(NOTAS_SIGNO.format(m=k))
        corpo_html = ''.join(([fig] if fig and parte == 'campo' else []) + topo + ([fig] if fig and parte != 'campo' else []) + meio)
        out.append(f'<section class="lp cap est-{EST[k]} p-{parte}" id="{mes}-{n}" data-mes="{k}" data-parte="{parte}" data-est="{EST[k]}">{corpo_html}</section>')
    assert gesto_feito, mes
    return f'<article class="capitulo" id="cap-{mes}" aria-label="{NOME[k]} · {esc(PARABOLA[k])}">' + ''.join(out) + '</article>'

# ---------------- abertura ----------------
AB = ler_en('abertura').split('## Notas para o autor')[0]
PT = ler_en('paratexts')
def sec(md, chave):
    return re.search(r'## ' + re.escape(chave) + r'[^\n]*\n(.*?)(?=\n## |\Z)', md, re.S).group(1).strip()

def prefacio():
    out = []
    for j, (pid, corpo) in enumerate(re.findall(r'### Página (A4\.\d)\n(.*?)(?=\n### |\n---|\Z)', AB, re.S)):
        h = []
        if j == 0:
            h.append(figura('06-prefacio-semente.webp', 'Watercolour: a single seed falling onto dark earth', cls='aq peq'))
            h.append('<h2 class="kn" id="prefacio">Preface: Before the First Rain</h2>')
        for b in blocos(corpo):
            if b.startswith(('**Imagem', '**Som', '**Image', '**Sound')): continue
            if re.match(r'^\*[^*]+\*\n\*[^*]+\*$', b):
                a1, a2 = b.split('\n'); h.append(f'<p class="assin kp">{esc(plano(a1))}<br>{esc(plano(a2))}</p>'); continue
            h.append(f'<p>{inl(b.replace(chr(10), " "))}</p>')
        out.append(f'<section class="lp p-texto" id="pref-{j + 1}" data-parte="prefacio">{"".join(h)}</section>')
    assert len(out) == 8, len(out)
    return ''.join(out)

def guia():
    out = []
    for j, (pid, corpo) in enumerate(re.findall(r'### Página (A6\.\d)\n(.*?)(?=\n### |\n---|\Z)', AB, re.S)):
        h = ['<h2 class="kn" id="antes-de-semear">Before Sowing</h2>' if j == 0 else '']
        for b in blocos(corpo):
            linhas = b.split('\n')
            if re.match(r'^\*\*[^*]+\*\*( \(on the website\))?$', linhas[0]):
                h.append(f'<p class="rotulo kn">{esc(plano(linhas[0]))}</p>'); linhas = linhas[1:]
            itens = [l for l in linhas if l.startswith('- ')]
            for l in linhas:
                if l.startswith('- '): h.append(f'<p class="item">{inl(l[2:])}</p>')
                elif l.strip(): h.append(f'<p>{inl(l)}</p>')
            if itens and 'One chapter a month' in ''.join(itens):
                h.append('<p class="modos"><button class="pill mini" data-modo="corrido" type="button">From beginning to end</button> <button class="pill mini" data-modo="mes" type="button">One chapter a month</button></p>')
        out.append(f'<section class="lp p-texto p-guia" id="guia-{j + 1}" data-parte="guia">{"".join(h)}</section>')
    assert len(out) == 2
    return ''.join(out)

OFF_BT = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Read offline</span></button>'
          '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remove from device</button></span>')

def capa():
    return ('<section class="lp p-capa" id="capa" data-parte="capa">'
            '<figure class="capa-img"><img src="../img/04-capa-terra-seca.webp" alt="Watercolour: the dry, cracked earth of a field on the shore of the Sea of Galilee, with an ancient olive tree and a single seed on the ground" width="1374" height="1145" fetchpriority="high" draggable="false"></figure>'
            '<h1 class="capa-tit"><span>The Year</span> <span>of the</span> <span>Sower</span> <small>an almanac of the Parables</small></h1>'
            '<p class="capa-autor">Lidomar</p>'
            '<p class="capa-bt">' + pill(PDF, 'Download PDF', ic='↓', cls='pdf') + '<button class="pill mini continuar" type="button" hidden>Continue</button></p>'
            '</section>')

def epigrafe():
    s = sec(PT, 'A2')
    linhas = [plano(l[1:]).strip() for l in s.split('\n') if l.startswith('>')]
    cap = re.search(r'\n\*(The Gezer Calendar[^*]+)\*', s).group(1)
    fim = s.strip().split('\n')[-1].strip()
    return ('<section class="lp p-epigrafe" id="epigrafe" data-parte="epigrafe"><p class="gz-ed"><a class="lp-idioma" href="../" data-ed="pt" hreflang="pt-BR" lang="pt-BR">Ler em português ›</a></p>'
            + figura('05-epigrafe-gezer.webp', 'Watercolour: a small limestone tablet with engraved lines, the Gezer Calendar', cls='aq peq')
            + '<div class="gezer">' + ''.join(f'<p class="gz">{esc(l)}</p>' for l in linhas) + '</div>'
            + f'<p class="gz-cap">{esc(cap)}</p><p class="gz-fim">{esc(fim)}</p></section>')

def dedicatoria():
    return f'<section class="lp p-dedic" id="dedicatoria" data-parte="dedicatoria"><p class="dedic">{inl(sec(PT, "A3"))}</p></section>'

GRUPOS = [('Autumn · Planting and discovering', 0, 3), ('Winter · Loving, falling and returning', 3, 7), ('Spring · Forgiving and growing', 7, 10), ('Summer · Keeping watch and reaping', 10, 12)]
def linha(alvo, txt, sub=''):
    s = f'<small>{sub}</small>' if sub else ''
    return f'<p class="lin"><button class="pill linha" data-ir="{alvo}" type="button"><span>{txt}{s}</span><b class="pn" data-pn="{alvo}"></b></button></p>'

def sumario():
    h = ['<h2 class="kn" id="sumario">Contents</h2>', '<p class="sub kn">The wheel of the year</p>', '<div class="roda" aria-label="The wheel of the year: the twelve months"></div>',
         '<p class="dica-s kn">Tap any line to go straight to the page.</p>',
         linha('pref-1', 'Preface'), linha('guia-1', 'Before Sowing'), linha('semente', "The Reader's Seed")]
    for g, a, b in GRUPOS:
        h.append(f'<p class="grupo kn">{esc(g)}</p>')
        for k in range(a, b):
            h.append(linha(f'{MESES[k]}-1', f'{META[k]["rom"]}. {NOME[k]} · {esc(PARABOLA[k])}', f'Track {META[k]["nn"]} {fx_html(k)}'))
    h.append('<p class="grupo kn">After the year</p>')
    for alvo, t in [('eira', 'The Threshing Floor'), ('colheita', 'The Harvest of the Word'), ('chuva', 'The First Rain, Again'), ('notas-1', 'Field Notes'),
                    ('ano-agricola', 'The Farming Year in Galilee'), ('interlocutores', 'The Companions'), ('ouca', 'Listen to the Album'), ('ficha', 'Credits')]:
        h.append(linha(alvo, esc(t)))
    return f'<section class="lp p-sumario" id="sumario-p" data-parte="sumario">{"".join(h)}</section>'

def semente():
    corpo = re.search(r"\*\*The Reader's Seed\*\*\n\n(.+?)\n\n\*\(", sec(PT, 'A7'), re.S).group(1).replace('  \n', '<br>')
    return ('<section class="lp p-semente" id="semente" data-parte="semente"><h2 class="kn">The Reader\'s Seed</h2>'
            f'<p class="sem-txt">{corpo}</p>'
            '<div class="plantar"><input id="palavra" maxlength="24" autocomplete="off" aria-label="Your word"><button class="pill" id="bt-plantar" type="button">Plant</button></div>'
            '<div class="terra" aria-hidden="true"><span class="cai"></span></div>'
            '<p class="sem-nota">The word stays only on this device.</p></section>')

# ---------------- final (como no site em português: o que é só do PDF não entra) ----------------
def eira():
    txt = [b for b in blocos(sec(PT, 'F1')) if not b.startswith(('Image', '*(PDF only'))][0]
    return ('<section class="lp p-eira" id="eira" data-parte="eira"><h2 class="kn" id="a-eira">The Threshing Floor</h2>'
            + figura('33-final-eira.webp', 'Watercolour: the threshing floor at the end of the year, with the grain separated from the chaff and the olive tree at the edge of the field')
            + f'<p>{inl(txt)}</p>'
            '<div class="graos" aria-live="polite"></div>'
            '<p class="g-dica"><span aria-hidden="true">✋</span> Tap the grain you want to keep. Then winnow: slide your finger across the threshing floor, or blow.</p>'
            '<p class="eira-bt"><button class="pill mini" data-joeirar type="button">Winnow</button> <button class="pill mini" data-soprar type="button">Blow into the microphone</button></p></section>')

def colheita():
    bl = blocos(sec(PT, 'F2'))
    cit = next(b for b in bl if b.startswith('"'))
    return ('<section class="lp p-colheita" id="colheita" data-parte="colheita"><h2 class="kn">The Harvest of the Word</h2>'
            f'<p>{inl(bl[0])}</p><div class="multi" aria-hidden="true"></div>'
            f'<p class="cit">{inl(cit)}</p></section>')

def chuva():
    txt = [b for b in blocos(sec(PT, 'F3')) if not b.startswith(('Image', 'Button'))][0]
    return ('<section class="lp p-chuva" id="chuva" data-parte="chuva"><h2 class="kn">The First Rain, Again</h2>'
            + figura('34-final-primeira-chuva.webp', 'Watercolour: the harvested field by the lake, the first rain falling and a bag of seed on the path')
            + f'<p>{inl(txt)}</p>'
            '<p class="chuva-bt"><button class="pill" data-ir="capa" type="button"><i class="pi" aria-hidden="true">↺</i><span>Sow again</span></button> '
            '<button class="pill" data-levar type="button"><i class="pi" aria-hidden="true">↓</i><span>Take the harvest with you</span></button></p></section>')

def notas():
    md = ler_en('notas-do-campo').split('## Uso interno')[0]
    out = []
    for j, (n, corpo) in enumerate(re.findall(r'## Página (\d+)\n(.*?)(?=\n---|\n## |\Z)', md, re.S)):
        h = []
        for b in blocos(corpo):
            if b.startswith('**Field Notes**'):
                h.append('<h2 class="kn" id="notas-do-campo">Field Notes</h2>')
                resto = b.split('\n', 1)[1:]
                if resto: h.append(f'<p class="nota-intro">{esc(plano(resto[0]))}</p>')
                continue
            if re.match(r'^\*[^*].+\*$', b): h.append(f'<p class="nota-intro">{esc(plano(b))}</p>'); continue
            m = re.match(r'^\*\*(.+?)\*\* \(cena, p\. \d+\)\n(.+?) ↩ Back to the chapter$', b, re.S)
            if m:
                tit = m.group(1); k = NOME.index(tit.split(' · ')[0])
                h.append(f'<div class="nota" data-nota-mes="{k}"><h3>{esc(tit)} <small>(scene, p. <b data-pn="{MESES[k]}-2"></b>)</small></h3>'
                         f'<p>{inl(m.group(2).replace(chr(10), " "))}</p>'
                         f'<p class="voltar"><button class="pill mini" data-ir="{MESES[k]}-2" type="button"><i class="pi" aria-hidden="true">↩</i><span>Back to the chapter</span></button></p></div>')
                continue
            raise SystemExit('bloco de nota não reconhecido: ' + b[:60])
        out.append(f'<section class="lp p-notas" id="notas-{j + 1}" data-parte="notas">{"".join(h)}</section>')
    assert len(out) == 4
    return ''.join(out)

def ano_agricola():
    s = sec(PT, 'F7')
    rows = [r for r in re.findall(r'^\| (\S+) \| (.+?) \|$', s, re.M) if r[0] not in ('Month', '---')]
    nota = re.search(r'\n\*(Dates vary[^*]+)\*', s).group(1)
    return ('<section class="lp p-ano" id="ano-agricola" data-parte="ano"><h2 class="kn">The Farming Year in Galilee</h2>'
            '<table class="ano"><thead><tr><th scope="col">Month</th><th scope="col">In the field</th></tr></thead><tbody>'
            + ''.join(f'<tr><th scope="row">{esc(a)}</th><td>{esc(b)}</td></tr>' for a, b in rows)
            + f'</tbody></table><p class="nota-intro">{esc(nota)}</p></section>')

def interlocutores():
    h = ['<h2 class="kn">The Companions</h2>']
    for parte in re.split(r'\n### ', '\n' + sec(PT, 'F8 '))[1:]:
        tit, corpo = parte.split('\n', 1)
        h.append(f'<p class="grupo kn">{esc(tit)}</p>')
        h += [f'<p class="item int">{inl(l[2:])}</p>' for l in corpo.strip().split('\n') if l.startswith('- ')]
    return f'<section class="lp p-int" id="interlocutores" data-parte="interlocutores">{"".join(h)}</section>'

def ouca():
    s = sec(PT, 'F8b')
    rows = re.findall(r'^\| (\d\d) (.+?) \| (\S+) \| (https://\S+) \|$', s, re.M)
    assert len(rows) == 12
    links = re.findall(r'^- (.+?): (https://\S+)$', sec(ler('paratextos'), 'F8b'), re.M)   # os mesmos links do álbum da edição em português
    h = ['<h2 class="kn">Listen to the Album</h2>', f'<p>{inl(blocos(s)[0])}</p>']
    for nn, nome, mes, u in rows:
        h.append('<p class="lin">' + pill(u, f'{nn} {inl(nome)} <small>{esc(mes)}</small>', cls='linha') + '</p>')
    h.append('<p class="grupo kn">The album</p>')
    h.append('<p class="plataformas">' + ' '.join(pill(u, esc(n.replace('Álbum no site', 'On the site')), ic='↗', ext=not u.startswith(SITE), cls='mini') for n, u in links) + '</p>')
    return f'<section class="lp p-ouca" id="ouca" data-parte="ouca">{"".join(h)}</section>'

def ficha():
    h = ['<h2 class="kn">Credits</h2>']
    for b in blocos(sec(PT, 'F9')):
        if b.startswith('**The Year of the Sower**'): h.append(f'<p class="ft-tit">{inl(b)}</p>'); continue
        h.append('<p>' + '<br>'.join(inl(l) for l in b.split('  \n')) + '</p>')
    h.append('<p class="ft-bt">' + pill(PDF, 'Download PDF', ic='↓', cls='pdf') + ' ' + pill('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0', ic='↗', ext=True, cls='mini') + '</p>')
    return f'<section class="lp p-ficha" id="ficha" data-parte="ficha">{"".join(h)}</section>'

def quarta():
    bl = [b for b in blocos(sec(PT, 'F10')) if not b.startswith('Small image')]
    return ('<section class="lp p-quarta" id="quarta" data-parte="quarta">'
            + f'<p class="q-lead">{inl(bl[0])}</p>' + ''.join(f'<p>{inl(b)}</p>' for b in bl[1:])
            + figura('00-campo-outono-mestre.webp', "Watercolour: the book's field on the shore of the Sea of Galilee, with the olive tree at the edge", cls='aq peq')
            + '<p class="assin">Lidomar</p><p class="q-bt"><button class="pill" data-compartilhar type="button"><i class="pi" aria-hidden="true">↗</i><span>Share the book</span></button></p>'
            + '</section>')

corpo = (capa() + epigrafe() + dedicatoria() + prefacio() + sumario() + guia() + semente()
         + ''.join(capitulo(k) for k in range(12))
         + eira() + colheita() + chuva() + notas() + ano_agricola() + interlocutores() + ouca() + ficha() + quarta())

# ---------------- o que o livro.js precisa (textos da interface em inglês) ----------------
TR = {'Ouvir': 'Listen', 'Tocando': 'Playing', 'Página anterior': 'Previous page', 'Próxima página': 'Next page', 'Sumário': 'Contents', 'Notas do campo': 'Field Notes', 'Som': 'Sound', 'Sem som': 'Sound off', 'Refrão': 'Refrain', 'Ouvir a faixa inteira': 'Listen to the whole track',
      'pausada': 'paused', 'carregando…': 'loading…', 'Guardado neste aparelho ✓': 'Saved on this device ✓', 'Nada escrito ainda.': 'Nothing written yet.',
      'Resposta guardada. Ela volta na eira, em setembro.': 'Answer saved. It comes back on the threshing floor, in September.',
      'Escreva algo antes de guardar.': 'Write something before saving.', 'A roda do ano': 'The wheel of the year', 'faixa': 'track',
      'Outono': 'Autumn', 'Inverno': 'Winter', 'Primavera': 'Spring', 'Verão': 'Summer', 'a roda': 'the wheel', 'do ano': 'of the year',
      'O Ano do Semeador': 'The Year of the Sower', 'a minha colheita': 'my harvest', 'Que estas páginas sejam semente.': 'May these pages be seed.',
      'lidomar.art · O Ano do Semeador': 'lidomar.art · The Year of the Sower', 'A minha colheita': 'My harvest', 'O Ano do Semeador · Lidomar': 'The Year of the Sower · Lidomar',
      'semente': 'seed', 'uma palavra': 'a word',
      'A palavra desceu para a terra. Ela vai crescer no canto da tela.': 'The word has gone down into the earth. It will grow in the corner of the screen.',
      'Toque primeiro no grão que você quer guardar.': 'First tap the grain you want to keep.', 'O vento levou a palha. A sua frase ficou.': 'The wind carried off the chaff. Your sentence stayed.',
      'Sem microfone: deslize o dedo pela eira.': 'No microphone: slide your finger across the threshing floor.', 'Sopre agora… (o som fica só neste aparelho)': 'Blow now… (the sound stays only on this device)',
      'Não ouvi o sopro. Deslize o dedo pela eira.': "I didn't hear you blow. Slide your finger across the threshing floor.",
      # sons (legendas)
      '(o vento)': '(the wind)', '(chuva fina sobre a terra)': '(light rain on the earth)', '(uma moeda)': '(a coin)', '(o rangido dos portões)': '(the creak of the gates)',
      '(a multidão, ao longe)': '(the crowd, in the distance)', '(a massa)': '(the dough)', '(a pedra no escuro e o barro se quebrando)': '(the stone in the dark and clay breaking)',
      '(a folha do calendário)': '(the calendar page)', '(o vento leva as letras)': '(the wind carries the letters)', '(o sopro na eira)': '(breath on the threshing floor)',
      '(o acorde final de Tempo de Colheita)': '(the final chord of Tempo de Colheita)',
      # gestos
      'As letras caem em fileiras, como sementes.': 'The letters fall in rows, like seeds.', 'E ouviu barro se quebrar.': 'And heard clay breaking.',
      'A carruagem parou.': 'The carriage stopped.', 'Os meses antigos caem. Aparecem os novos nomes.': 'The old months fall. The new names appear.',
      'Uma pequena árvore iluminada.': 'A small tree, lit up.', 'Os portões se abrem.': 'The gates open.', 'A corrente virou uma fileira de mãos dadas.': 'The chain became a row of joined hands.',
      'Ela fica sentada.': 'She stays seated.', 'O ônibus segue.': 'The bus moves on.', 'Agora é esperar. Volte a esta página mais tarde.': 'Now you wait. Come back to this page later.',
      'A chama está baixa.': 'The flame is low.', 'A lâmpada volta a brilhar.': 'The lamp shines again.', '“Ainda não é hora.” A espiga fica.': '“It is not time yet.” The ear of wheat stays.',
      'A boca da caverna': 'The mouth of the cave', 'O homem caído': 'The fallen man', 'A massa': 'The dough', 'veludo': 'velvet', 'lã azul': 'blue wool', 'seda': 'silk',
      'lã verde': 'green wool', 'lã crua': 'raw wool'}
# frases do livro.js que podem não ter equivalente exato acima ficam em português; as com nomes ou números:
TRP = [[r'^Continuar na página (\d+)$', r'Continue on page $1'], [r'^\(refrão de (.+)\)$', r'(refrain of $1)'], [r'^\(abertura de (.+)\)$', r'(opening of $1)'],
       [r'^A sua palavra virou espiga: (.+)$', r'Your word has become an ear of wheat: $1'], [r'^A sua semente: (.+) · (\d+) de 12 meses$', r'Your seed: $1 · $2 of 12 months'],
       [r'^Em outubro, eu plantei: (.+)$', r'In October, I planted: $1'], [r'^Nó (\d+)$', r'Knot $1']]
DADOS = {'meses': [{'nome': NOME[k], 'slug': MESES[k], 'est': EST[k], 'nn': META[k]['nn'], 'faixa': f'{META[k]["faixa"]} ({FX_EN[k]})', 'fx': FX_EN[k], 'parabola': PARABOLA[k], 'tema': PARABOLA[k]} for k in range(12)],
         'perguntas': [], 'compartilhar': None, 'k': 'semeador-en-', 'base': '../', 'lang': 'en', 'url': URL,
         'ab': ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'], 'tr': TR, 'trp': TRP}
for k in range(12):
    DADOS['perguntas'].append(re.search(r'\*\*The question\*\*\n\*(.+?)\*', ler_en(MESES[k])).group(1))
DADOS['compartilhar'] = "The Year of the Sower, the book of the album Parábolas.\n\nA whole year in a field on the shore of the Sea of Galilee: each month, a parable of Jesus meets a moment of human history, from Gutenberg to Rosa Parks.\n\nRead it on the site, with the songs, or download the PDF:"

TITULO = 'The Year of the Sower · an almanac of the Parables · Lidomar'
DESC = 'An illustrated, musical book: a year in a field in Galilee, one parable of Jesus a month beside a moment of human history. Read online or download.'
assert len(TITULO) <= 60 and len(DESC) <= 160, (len(TITULO), len(DESC))
LIC = 'https://creativecommons.org/licenses/by-sa/4.0/'
LD = {"@context": "https://schema.org", "@type": "Book", "@id": URL + '#book', "name": "The Year of the Sower", "alternativeHeadline": "an almanac of the Parables",
      "author": {"@type": "Person", "name": "Lidomar", "url": SITE}, "inLanguage": "en", "datePublished": "2026-12-27",
      "translationOfWork": {"@type": "Book", "@id": URL_PT + '#livro', "name": "O Ano do Semeador", "inLanguage": "pt-BR", "url": URL_PT},
      "genre": ["Contemplative literature", "Almanac", "Spirituality"],
      "about": [{"@type": "Thing", "name": "Parables of Jesus"}, {"@type": "Thing", "name": "Agricultural calendar of Galilee"}],
      "description": DESC, "image": URL_PT + 'img/capa-com-titulo-en.webp', "url": URL, "license": LIC, "isAccessibleForFree": True, "numberOfPages": 118,
      "workExample": {"@type": "Book", "name": "The Year of the Sower", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "inLanguage": "en", "url": URL_PT + 'The_Year_of_the_Sower.pdf'},
      "isBasedOn": {"@type": "MusicAlbum", "name": "Parábolas", "byArtist": {"@type": "MusicGroup", "name": "Lidomar"}, "url": SITE + '/?a=parabolas'}}

pt_html = open(os.path.join(DEST, 'index.html'), encoding='utf-8').read()
ver = lambda arq: re.search(re.escape(arq) + r'\?v=(\w+)', pt_html).group(1)

pagina = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{IDIOMA('en')}
<title>{esc(TITULO)}</title>
<meta name="description" content="{esc(DESC)}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{URL_PT}">
<link rel="alternate" hreflang="en" href="{URL}">
<link rel="alternate" hreflang="x-default" href="{URL}">
<link rel="license" href="{LIC}">
<meta property="og:type" content="book">
<meta property="og:locale" content="en_US">
<meta property="og:locale:alternate" content="pt_BR">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="The Year of the Sower">
<meta property="og:description" content="{esc(DESC)}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{SITE}/img/og/the-year-of-the-sower.jpg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#eed6b8">
<link rel="preload" href="../fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/im-fell-english-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/literatura/padrao.css?v=VPAD">
<link rel="stylesheet" href="../livro.css?v={ver('livro.css')}">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header id="topo" class="lp-topo"><button class="lp-ouvir" id="lp-ouvir" type="button" aria-pressed="false"><i class="lp-ic" aria-hidden="true">▶</i><span><small>Listen</small><b>The Year of the Sower</b></span></button><span class="lp-acoes"><button id="bt-som" type="button" aria-pressed="false" aria-label="Sound">♪<span class="sr">Sound</span></button><button id="bt-cfg" type="button" aria-label="Settings: sound, movement and gestures" aria-expanded="false">⚙</button></span><a class="lp-site" id="sair" href="/#literatura" aria-label="Books at lidomar.art">lidomar.art ↗︎</a></header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">{corpo}</main>
<button id="semente-canto" type="button" hidden aria-label="Your seed"></button>
<div class="legenda" id="legenda" aria-live="polite"></div>
<div id="gaveta" hidden role="dialog" aria-modal="true" aria-label="Field note"><div class="gv-in"><button class="gv-x" type="button" aria-label="Close the note">✕</button><div class="gv-c"></div><p class="gv-dica">Tap to close</p></div></div>
<div id="cfg" hidden role="dialog" aria-label="Settings"><div class="cfg-in"><p class="cfg-t">Settings</p>
 <label><input type="checkbox" data-cfg="som"> Sound</label>
 <label><input type="checkbox" data-cfg="mov"> Movement</label>
 <label><input type="checkbox" data-cfg="gestos"> Gestures</label>
 <p class="cfg-n">With everything off, the book is still whole.</p><button class="pill mini" id="cfg-ok" type="button">Close</button></div></div>
<script>window.SEMEADOR={json.dumps(DADOS, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v={ver('ler-offline.js')}"></script>
<script src="/literatura/padrao.js?v=VPAD"></script>
<script src="../livro.js?v={ver('livro.js')}"></script>
{SCRIPT('en')}
</body>
</html>
'''
os.makedirs(os.path.join(DEST, 'en'), exist_ok=True)
with open(os.path.join(DEST, 'en', 'index.html'), 'w', encoding='utf-8') as f:
    f.write(pagina)
print('ok (en)', len(pagina), 'bytes;', corpo.count('class="lp'), 'páginas lógicas')
