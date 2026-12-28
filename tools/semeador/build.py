"""Gera literatura/o-ano-do-semeador/index.html a partir dos textos do livro.

Os textos (18 arquivos o-ano-do-semeador-*.md) NÃO ficam no site: estão no projeto
(claude/o-ano-do-semeador-*.md) e no PC do autor. Uso:

    python3 tools/semeador/build.py <pasta-dos-textos>

Regras (comando do site, 14/12/2026):
- Cada "## Página N" de um capítulo é uma página lógica; no aparelho, uma página lógica
  pode virar mais de uma tela (o corte é sempre entre parágrafos, feito pelo livro.js).
- As linhas **Imagem:**, **Som:** e **Gesto:** são instruções, não texto do livro.
- "Notas do campo" no fim de cada capítulo e "Notas para o autor"/"Uso interno" não entram.
- Todo o texto vai no HTML como texto, para o Google ler o livro inteiro.
"""
import sys, os, re, html, json, hashlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dante'))
from livro_idioma import SCRIPT, HEAD as IDIOMA   # edição em inglês em /en/ (build_en.py)

SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/semeador/txt'
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEST = os.path.join(RAIZ, 'literatura', 'o-ano-do-semeador')
SITE = 'https://lidomar.art'
URL = SITE + '/literatura/o-ano-do-semeador/'

def ler(nome):
    with open(os.path.join(SRC, f'o-ano-do-semeador-{nome}.md'), encoding='utf-8') as f:
        return f.read().replace('\r\n', '\n')

def esc(s):
    return html.escape(s, quote=True)

def inl(s):
    """Markdown em linha: **negrito** e *itálico*, com o texto escapado."""
    s = esc(s.strip())
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', s)
    return s

def plano(s):
    return re.sub(r'\*+', '', s).strip()

MESES = ['outubro', 'novembro', 'dezembro', 'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro']
NOME = ['Outubro', 'Novembro', 'Dezembro', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro']
EST = ['outono'] * 3 + ['inverno'] * 4 + ['primavera'] * 3 + ['verao'] * 2
CAMPO = {'outono': '00-campo-outono-mestre.webp', 'inverno': '01-campo-inverno.webp', 'primavera': '02-campo-primavera.webp', 'verao': '03-campo-verao.webp'}
IMGS = sorted(os.listdir(os.path.join(DEST, 'img')))

def img_de(mes, parte):
    for f in IMGS:
        if f'-{mes}-{parte}-' in f:
            return f
    raise SystemExit(f'imagem não encontrada: {mes} {parte}')

# ---------------- índice: tema, faixa e parábola de cada mês ----------------
IND = ler('indice')
META = []
for k, m in enumerate(re.finditer(r'### ([IVX]+)\. (\S+) · (.+?) · \d+–\d+\n\*Faixa (\d\d) (.+?) · Parábola: (.+?)\*', IND)):
    META.append({'rom': m.group(1), 'tema': m.group(3), 'nn': m.group(4), 'faixa': m.group(5), 'parabola': m.group(6)})
assert len(META) == 12, len(META)

def faixa_url(nn):
    return f'{SITE}/#parabolas-{nn}'

def alt(desc, padrao):
    d = re.sub(r'\s*De 38% a 42%.*$', '', desc.strip()).rstrip('.')
    if re.match(r'(a ilustração existente|nova ilustração)', d) and not ':' in d:
        return padrao
    d = re.sub(r'^nova ilustração d[aoe]s? ', '', d)
    return 'Aquarela: ' + d[0].lower() + d[1:] + '.' if d else padrao

def figura(arq, alt_txt, cls='aq', eager=False):
    return f'<figure class="{cls}"><img src="img/{arq}" alt="{esc(alt_txt)}" width="1374" height="1145" {"" if eager else "loading=\"lazy\" "}decoding="async" draggable="false"></figure>'

def pill(href, txt, ic='▶', ext=False, cls=''):
    alvo = ' target="_blank" rel="noopener"' if ext else ''
    i = f'<i class="pi{" play" if ic == "▶" else ""}" aria-hidden="true">{ic}</i>' if ic else ''
    return f'<a class="pill {cls}" href="{esc(href)}"{alvo}>{i}<span>{txt}</span></a>'

def blocos(corpo):
    return [b.strip('\n') for b in re.split(r'\n\s*\n', corpo) if b.strip()]

# ---------------- capítulos ----------------
NOTAS_SIGNO = '<p class="sig-nota kn-no"><button class="signo" data-nota="{m}" type="button">✎ nota do campo</button></p>'

def capitulo(k):
    mes, md = MESES[k], ler(MESES[k])
    meta = META[k]
    md = md.split('## Notas do campo')[0]
    secs = re.findall(r'## Página (\d+) · (.+?)\n(.*?)(?=\n## Página |\Z)', md, re.S)
    out = []
    cena_vista = refl_vista = False
    ultima_cena = max(int(n) for n, t, _ in secs if t.startswith('A cena'))
    gesto_feito = False
    for n, tit, corpo in secs:
        corpo = corpo.replace('\n---', '').strip()
        n = int(n)
        parte = ('campo' if tit.startswith('O campo') else 'cena' if tit.startswith('A cena') else 'oliveira' if 'oliveira' in tit
                 else 'reflexao' if tit.startswith('A reflexão') else 'parabola' if 'parábola' in tit.lower() and tit.startswith('O fechamento') else 'verso')
        topo, meio, fig = [], [], None
        if parte == 'cena' and not cena_vista:
            topo.append(f'<h3 class="kn">A cena: {inl(tit.split("—", 1)[1])}</h3>'); cena_vista = True
        elif parte == 'reflexao' and not refl_vista:
            topo.append(f'<h3 class="kn">A reflexão: {inl(tit.split("—", 1)[1])}</h3>'); refl_vista = True
        elif parte == 'oliveira':
            topo.append(f'<h3 class="kn">A oliveira: {inl(tit.split("—", 1)[1])}</h3>')
        elif parte == 'verso':
            topo.append('<h3 class="kn rot3">O verso, a prática e a pergunta</h3>')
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
        i = 0
        while i < len(bl):
            b = bl[i]; i += 1
            if b.startswith('**Imagem'):
                d = b.split(':**', 1)[1]
                if parte == 'campo':
                    fig = figura(CAMPO[EST[k]], alt(d, f'Aquarela: o campo à beira do Mar da Galileia em {NOME[k].lower()}'), eager=(k == 0))
                elif parte == 'cena':
                    fig = figura(img_de(mes, 'cena'), alt(d, 'Aquarela da cena'))
                elif parte == 'oliveira':
                    fig = figura(img_de(mes, 'oliveira'), alt(d, 'Aquarela: a oliveira à beira do Mar da Galileia'))
                elif parte == 'parabola':
                    fig = figura(img_de(mes, 'parabola'), alt(d, f'Aquarela da parábola: {meta["parabola"]}'))
                continue
            if b.startswith('**Som:'):
                continue
            if b.startswith('**Gesto:'):
                instr = re.match(r'\*\*Gesto:\*\* \*(.+?)\*', b).group(1)
                meio.append(f'<div class="gesto" data-g="{k}"><p class="g-dica"><span aria-hidden="true">✋</span> {inl(instr)}</p><div class="g-area"></div><p class="g-res" aria-live="polite"></p><button class="pill mini mostrar" type="button">Mostrar</button></div>')
                gesto_feito = True
                continue
            if re.match(r'^\*\(No livro digital', b):
                continue
            if parte == 'campo' and re.match(r'^\*\*[A-ZÇ]+\*\*$', b):
                topo.append(f'<p class="rot kn">O campo neste mês</p><h2 class="mes kn" id="{mes}"><span class="mes-n">{NOME[k]}</span><span class="sr"> · {esc(meta["parabola"])}</span></h2>' + '<p class="lp-off">' + OFF_BT + '</p>')
                continue
            if parte == 'campo' and re.match(r'^\*[^*]+ · [^*]+\*$', b) and 'Faixa' not in b:
                meio.append(f'<p class="estacao kn">{esc(plano(b))}</p>'); continue
            if b.startswith('> ') and parte == 'campo':
                meio.append(f'<p class="almanaque">{inl(b[2:])}</p>'); continue
            m = re.match(r'^\*Faixa (\d\d) · (.+?) ▶\*$', b)
            if m:
                meio.append('<p class="faixa-p">' + pill(faixa_url(m.group(1)), f'Faixa {m.group(1)} · {esc(m.group(2))}', cls='faixa') + '</p>'); continue
            if b.startswith('> **A parábola'):
                linhas = [l[1:].strip() for l in b.split('\n')]
                cab = linhas[0]
                m2 = re.match(r'\*\*(.+?)\*\* · \*(.+)\*', cab)
                topo.append('<h3 class="kn">A parábola</h3>')
                meio.append(f'<p class="ref kn"><strong>{esc(m2.group(1))}</strong> · <em>{esc(m2.group(2))}</em></p>')
                txt = ' '.join(l for l in linhas[1:] if l)
                meio.append(f'<p class="sintese">{inl(txt)}</p>')
                continue
            if b.startswith('> ') and parte == 'verso':
                linhas = [l[1:].strip() for l in b.split('\n')]
                vs = [l for l in linhas if not l.startswith('—')]
                meio.append('<blockquote class="verso">' + '<br>'.join(inl(v) for v in vs) + '</blockquote>')
                meio.append('<p class="faixa-p">' + pill(faixa_url(meta['nn']), f'{esc(meta["faixa"])}', cls='faixa') + '</p>')
                continue
            if b.startswith('**A prática do mês**'):
                meio.append('<p class="rotulo kn">A prática do mês</p>')
                meio.append(f'<p>{inl(b.split(chr(10), 1)[1])}</p>'); continue
            if b.startswith('**A pergunta**'):
                meio.append('<p class="rotulo kn">A pergunta</p>')
                meio.append(f'<p class="pergunta" data-perg="{k}">{inl(b.split(chr(10), 1)[1])}</p>'); continue
            if b.startswith('**Caderno do campo:**'):
                nota = plano(b.split(':**', 1)[1]).replace('espaço para escrever. ', '')
                meio.append(f'<div class="caderno"><label class="rotulo" for="cad-{k}">Caderno do campo</label><textarea id="cad-{k}" data-cad="{k}" rows="3" placeholder="{esc(nota)}"></textarea><p class="cad-bt"><button class="pill mini" type="button" data-guardar="{k}"><i class="pi" aria-hidden="true">✓</i><span>Guardar</span></button><span class="cad-ok" aria-live="polite"></span></p></div>')
                continue
            if re.match(r'^\*[^*]+\*$', b) and parte in ('cena', 'oliveira'):
                meio.append(f'<p class="lugar kn">{esc(plano(b))}</p>'); continue
            # parágrafo comum (a palavra plantada entra em outubro)
            t = inl(b.replace('\n', ' '))
            t = t.replace('<em>uma palavra</em>', '<em data-palavra>uma palavra</em>')
            meio.append(f'<p>{t}</p>')
        if parte == 'cena' and n == ultima_cena:
            meio.append(NOTAS_SIGNO.format(m=k))
        cls = f'lp cap est-{EST[k]} p-{parte}'
        corpo_html = ''.join(([fig] if fig and parte == 'campo' else []) + topo + ([fig] if fig and parte != 'campo' else []) + meio)
        out.append(f'<section class="{cls}" id="{mes}-{n}" data-mes="{k}" data-parte="{parte}" data-est="{EST[k]}">{corpo_html}</section>')
    assert gesto_feito, mes
    return f'<article class="capitulo" id="cap-{mes}" aria-label="{NOME[k]} · {esc(meta["parabola"])}">' + ''.join(out) + '</article>'

# ---------------- abertura ----------------
AB = ler('abertura').split('## Notas para o autor')[0]
PT = ler('paratextos')

def sec(md, chave):
    m = re.search(r'## ' + re.escape(chave) + r'[^\n]*\n(.*?)(?=\n## |\Z)', md, re.S)
    return m.group(1).strip()

def prefacio():
    pags = re.findall(r'### Página (A4\.\d)\n(.*?)(?=\n### |\n---|\Z)', AB, re.S)
    out = []
    for j, (pid, corpo) in enumerate(pags):
        h = []
        if j == 0:
            h.append(figura('06-prefacio-semente.webp', 'Aquarela: uma única semente caindo sobre a terra escura', cls='aq peq'))
            h.append('<h2 class="kn" id="prefacio">Prefácio: Antes da primeira chuva</h2>')
        bl = blocos(corpo)
        k = 0
        while k < len(bl):
            b = bl[k]; k += 1
            if b.startswith('**Imagem') or b.startswith('**Som'):
                continue
            if re.match(r'^\*[^*]+\*\n\*[^*]+\*$', b):
                a1, a2 = b.split('\n')
                h.append(f'<p class="assin kp">{esc(plano(a1))}<br>{esc(plano(a2))}</p>'); continue
            h.append(f'<p>{inl(b.replace(chr(10), " "))}</p>')
        out.append(f'<section class="lp p-texto" id="pref-{j + 1}" data-parte="prefacio">{"".join(h)}</section>')
    return ''.join(out)

def guia():
    pags = re.findall(r'### Página (A6\.\d)\n(.*?)(?=\n### |\n---|\Z)', AB, re.S)
    out = []
    for j, (pid, corpo) in enumerate(pags):
        h = ['<h2 class="kn" id="antes-de-semear">Antes de semear</h2>' if j == 0 else '']
        for b in blocos(corpo):
            linhas = b.split('\n')
            if re.match(r'^\*\*[^*]+\*\*( \(no site\))?$', linhas[0]):
                h.append(f'<p class="rotulo kn">{esc(plano(linhas[0]))}</p>')
                linhas = linhas[1:]
            itens = [l for l in linhas if l.startswith('- ')]
            for l in linhas:
                if l.startswith('- '):
                    h.append(f'<p class="item">{inl(l[2:])}</p>')
                elif l.strip():
                    h.append(f'<p>{inl(l)}</p>')
            if itens and 'Um capítulo por mês' in ''.join(itens):
                h.append('<p class="modos"><button class="pill mini" data-modo="corrido" type="button">Do começo ao fim</button> <button class="pill mini" data-modo="mes" type="button">Um capítulo por mês</button></p>')
        out.append(f'<section class="lp p-texto p-guia" id="guia-{j + 1}" data-parte="guia">{"".join(h)}</section>')
    return ''.join(out)

OFF_BT = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Ler sem internet</span></button>'
          '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remover do aparelho</button></span>')

def capa():
    return ('<section class="lp p-capa" id="capa" data-parte="capa">'
            '<figure class="capa-img"><img src="img/04-capa-terra-seca.webp" alt="Aquarela: a terra seca e rachada de um campo à beira do Mar da Galileia, com uma oliveira antiga e uma única semente no chão" width="1374" height="1145" fetchpriority="high" draggable="false"></figure>'
            '<h1 class="capa-tit"><span>O Ano do</span> <span>Semeador</span> <small>um almanaque das Parábolas</small></h1>'
            '<p class="capa-autor">Lidomar</p>'
            '<p class="capa-bt">' + pill('O_Ano_do_Semeador.pdf?v=2', 'Baixar PDF', ic='↓', cls='pdf') + '<button class="pill mini continuar" type="button" hidden>Continuar</button></p>'
            '</section>')

def epigrafe():
    s = sec(PT, 'A2')
    linhas = [plano(l[1:]).strip() for l in s.split('\n') if l.startswith('>')]
    cap = re.search(r'\n\*(Calendário de Gezer[^*]+)\*', s).group(1)
    fim = s.strip().split('\n')[-1].strip()
    return ('<section class="lp p-epigrafe" id="epigrafe" data-parte="epigrafe"><p class="gz-ed"><a class="lp-idioma" href="en/" data-ed="en" hreflang="en" lang="en">Read in English ›</a></p>'
            + figura('05-epigrafe-gezer.webp', 'Aquarela: uma pequena placa de calcário com linhas gravadas, o Calendário de Gezer', cls='aq peq')
            + '<div class="gezer">' + ''.join(f'<p class="gz">{esc(l)}</p>' for l in linhas) + '</div>'
            + f'<p class="gz-cap">{esc(cap)}</p><p class="gz-fim">{esc(fim)}</p></section>')

def dedicatoria():
    s = sec(PT, 'A3')
    return f'<section class="lp p-dedic" id="dedicatoria" data-parte="dedicatoria"><p class="dedic">{inl(s)}</p></section>'

GRUPOS = [('Outono · Plantar e descobrir', 0, 3), ('Inverno · Amar, cair e voltar', 3, 7), ('Primavera · Perdoar e crescer', 7, 10), ('Verão · Vigiar e colher', 10, 12)]

def linha(alvo, txt, sub=''):
    s = f'<small>{sub}</small>' if sub else ''
    return f'<p class="lin"><button class="pill linha" data-ir="{alvo}" type="button"><span>{txt}{s}</span><b class="pn" data-pn="{alvo}"></b></button></p>'

def sumario():
    s = sec(PT, 'A5')
    dica = re.search(r'com a dica "([^"]+)"', s).group(1)
    h = ['<h2 class="kn" id="sumario">Sumário</h2>', '<p class="sub kn">A roda do ano</p>', '<div class="roda" aria-label="A roda do ano: os doze meses"></div>',
         f'<p class="dica-s kn">{esc(dica[0].upper() + dica[1:])}.</p>',
         linha('pref-1', 'Prefácio'), linha('guia-1', 'Antes de semear'), linha('semente', 'A semente do leitor')]
    for g, a, b in GRUPOS:
        h.append(f'<p class="grupo kn">{esc(g)}</p>')
        for k in range(a, b):
            m = META[k]
            h.append(linha(f'{MESES[k]}-1', f'{m["rom"]}. {NOME[k]} · {esc(m["tema"])}', f'Faixa {m["nn"]} {esc(m["faixa"])}'))
    h.append('<p class="grupo kn">Depois do ano</p>')
    for alvo, t in [('eira', 'A eira'), ('colheita', 'A colheita da palavra'), ('chuva', 'A primeira chuva, de novo'), ('notas-1', 'Notas do campo'),
                    ('ano-agricola', 'O ano agrícola da Galileia'), ('interlocutores', 'Os interlocutores'), ('ouca', 'Ouça o álbum'), ('ficha', 'Ficha técnica')]:
        h.append(linha(alvo, t))
    return f'<section class="lp p-sumario" id="sumario-p" data-parte="sumario">{"".join(h)}</section>'

def semente():
    s = sec(PT, 'A7')
    corpo = re.search(r'\*\*A semente do leitor\*\*\n\n(.+?)\n\n\*\(', s, re.S).group(1)
    corpo = corpo.replace('  \n', '<br>')
    return ('<section class="lp p-semente" id="semente" data-parte="semente"><h2 class="kn">A semente do leitor</h2>'
            f'<p class="sem-txt">{corpo}</p>'
            '<div class="plantar"><input id="palavra" maxlength="24" autocomplete="off" aria-label="A sua palavra"><button class="pill" id="bt-plantar" type="button">Plantar</button></div>'
            '<div class="terra" aria-hidden="true"><span class="cai"></span></div>'
            '<p class="sem-nota">A palavra fica só neste aparelho.</p></section>')

# ---------------- final ----------------
def eira():
    s = sec(PT, 'F1')
    txt = [b for b in blocos(s) if not b.startswith(('Imagem', 'No site', 'Só no PDF'))][0]
    return ('<section class="lp p-eira" id="eira" data-parte="eira"><h2 class="kn" id="a-eira">A eira</h2>'
            + figura('33-final-eira.webp', 'Aquarela: a eira ao fim do ano, com o grão separado da palha e a oliveira na borda do campo')
            + f'<p>{inl(txt)}</p>'
            '<div class="graos" aria-live="polite"></div>'
            '<p class="g-dica"><span aria-hidden="true">✋</span> Toque no grão que você quer guardar. Depois, joeire: deslize o dedo pela eira ou sopre.</p>'
            '<p class="eira-bt"><button class="pill mini" data-joeirar type="button">Joeirar</button> <button class="pill mini" data-soprar type="button">Soprar no microfone</button></p></section>')

def colheita():
    s = sec(PT, 'F2')
    bl = [b for b in blocos(s) if not b.startswith('*(')]
    return ('<section class="lp p-colheita" id="colheita" data-parte="colheita"><h2 class="kn">A colheita da palavra</h2>'
            f'<p>{inl(bl[0])}</p><div class="multi" aria-hidden="true"></div>'
            f'<p class="cit">{inl(bl[1])}</p></section>')

def chuva():
    s = sec(PT, 'F3')
    txt = [b for b in blocos(s) if not b.startswith(('Imagem', 'Botão'))][0]
    return ('<section class="lp p-chuva" id="chuva" data-parte="chuva"><h2 class="kn">A primeira chuva, de novo</h2>'
            + figura('34-final-primeira-chuva.webp', 'Aquarela: o campo colhido à beira do lago, a primeira chuva caindo e um saco de sementes na trilha')
            + f'<p>{inl(txt)}</p>'
            '<p class="chuva-bt"><button class="pill" data-ir="capa" type="button"><i class="pi" aria-hidden="true">↺</i><span>Semear de novo</span></button> '
            '<button class="pill" data-levar type="button"><i class="pi" aria-hidden="true">↓</i><span>Levar a colheita</span></button></p></section>')

def notas():
    md = ler('notas-do-campo').split('## Uso interno')[0]
    pags = re.findall(r'## Página (\d+)\n(.*?)(?=\n---|\n## |\Z)', md, re.S)
    out = []
    for j, (n, corpo) in enumerate(pags):
        h = []
        for b in blocos(corpo):
            if b.startswith('**Notas do campo**'):
                h.append('<h2 class="kn" id="notas-do-campo">Notas do campo</h2>'); continue
            if re.match(r'^\*[^*].+\*$', b) and not b.startswith('**'):
                h.append(f'<p class="nota-intro">{esc(plano(b))}</p>'); continue
            m = re.match(r'^\*\*(.+?)\*\* \(cena, p\. \d+\)\n(.+?) ↩ Voltar ao capítulo$', b, re.S)
            if m:
                tit = m.group(1)
                k = NOME.index(tit.split(' · ')[0])
                h.append(f'<div class="nota" data-nota-mes="{k}"><h3>{esc(tit)} <small>(cena, p. <b data-pn="{MESES[k]}-2"></b>)</small></h3>'
                         f'<p>{inl(m.group(2).replace(chr(10), " "))}</p>'
                         f'<p class="voltar"><button class="pill mini" data-ir="{MESES[k]}-2" type="button"><i class="pi" aria-hidden="true">↩</i><span>Voltar ao capítulo</span></button></p></div>')
                continue
            raise SystemExit('bloco de nota não reconhecido: ' + b[:60])
        out.append(f'<section class="lp p-notas" id="notas-{j + 1}" data-parte="notas">{"".join(h)}</section>')
    assert len(out) == 4
    return ''.join(out)

def ano_agricola():
    s = sec(PT, 'F7')
    rows = re.findall(r'^\| (\S+) \| (.+?) \|$', s, re.M)
    rows = [r for r in rows if r[0] not in ('Mês', '---')]
    nota = re.search(r'\n\*(As datas[^*]+)\*', s).group(1)
    return ('<section class="lp p-ano" id="ano-agricola" data-parte="ano"><h2 class="kn">O ano agrícola da Galileia</h2>'
            '<table class="ano"><thead><tr><th scope="col">Mês</th><th scope="col">No campo</th></tr></thead><tbody>'
            + ''.join(f'<tr><th scope="row">{esc(a)}</th><td>{esc(b)}</td></tr>' for a, b in rows)
            + f'</tbody></table><p class="nota-intro">{esc(nota)}</p></section>')

def interlocutores():
    s = sec(PT, 'F8 ')
    h = ['<h2 class="kn">Os interlocutores</h2>']
    for parte in re.split(r'\n### ', '\n' + s)[1:]:
        tit, corpo = parte.split('\n', 1)
        h.append(f'<p class="grupo kn">{esc(tit)}</p>')
        for l in corpo.strip().split('\n'):
            if l.startswith('- '):
                h.append(f'<p class="item int">{inl(l[2:])}</p>')
    return f'<section class="lp p-int" id="interlocutores" data-parte="interlocutores">{"".join(h)}</section>'

def ouca():
    s = sec(PT, 'F8b')
    intro = blocos(s)[0]
    rows = re.findall(r'^\| (\d\d) (.+?) \| (\S+) \| (https://\S+) \|$', s, re.M)
    links = re.findall(r'^- (.+?): (https://\S+)$', s, re.M)
    h = ['<h2 class="kn">Ouça o álbum</h2>', f'<p>{inl(intro)}</p>']
    for nn, nome, mes, u in rows:
        h.append('<p class="lin">' + pill(u, f'{nn} {esc(nome)} <small>{esc(mes)}</small>', cls='linha') + '</p>')
    h.append('<p class="grupo kn">O álbum</p>')
    h.append('<p class="plataformas">' + ' '.join(pill(u, esc(n.replace('Álbum no site', 'No site')), ic='↗', ext=not u.startswith(SITE), cls='mini') for n, u in links) + '</p>')
    return f'<section class="lp p-ouca" id="ouca" data-parte="ouca">{"".join(h)}</section>'

def ficha():
    s = sec(PT, 'F9')
    bl = blocos(s)
    h = ['<h2 class="kn">Ficha técnica</h2>']
    for b in bl:
        if b.startswith('**O Ano do Semeador**'):
            h.append(f'<p class="ft-tit">{inl(b)}</p>'); continue
        h.append('<p>' + '<br>'.join(inl(l) for l in b.split('  \n')) + '</p>')
    h.append('<p class="ft-bt">' + pill('O_Ano_do_Semeador.pdf?v=2', 'Baixar PDF', ic='↓', cls='pdf') + ' ' + pill('https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR', 'CC BY-SA 4.0', ic='↗', ext=True, cls='mini') + '</p>')
    return f'<section class="lp p-ficha" id="ficha" data-parte="ficha">{"".join(h)}</section>'

def quarta():
    s = sec(PT, 'F10')
    bl = [b for b in blocos(s) if not b.startswith('Imagem')]
    return ('<section class="lp p-quarta" id="quarta" data-parte="quarta">'
            + f'<p class="q-lead">{inl(bl[0])}</p>' + ''.join(f'<p>{inl(b)}</p>' for b in bl[1:])
            + figura('00-campo-outono-mestre.webp', 'Aquarela: o campo do livro à beira do Mar da Galileia, com a oliveira na borda', cls='aq peq')
            + '<p class="assin">Lidomar</p><p class="q-bt"><button class="pill" data-compartilhar type="button"><i class="pi" aria-hidden="true">↗</i><span>Compartilhar o livro</span></button></p>'
            + '</section>')

# ---------------- página ----------------
corpo = (capa() + epigrafe() + dedicatoria() + prefacio() + sumario() + guia() + semente()
         + ''.join(capitulo(k) for k in range(12))
         + eira() + colheita() + chuva() + notas() + ano_agricola() + interlocutores() + ouca() + ficha() + quarta())

# o que o livro.js precisa saber (vem dos textos)
DADOS = {'meses': [{'nome': NOME[k], 'slug': MESES[k], 'est': EST[k], 'nn': META[k]['nn'], 'faixa': META[k]['faixa'], 'parabola': META[k]['parabola'], 'tema': META[k]['tema']} for k in range(12)],
         'perguntas': [], 'compartilhar': None}
for k in range(12):
    m = re.search(r'\*\*A pergunta\*\*\n\*(.+?)\*', ler(MESES[k]))
    DADOS['perguntas'].append(m.group(1))
DADOS['compartilhar'] = "O Ano do Semeador, o livro do álbum Parábolas.\n\nUm ano inteiro num campo à beira do Mar da Galileia: a cada mês, uma parábola de Jesus encontra um momento da história humana, de Gutenberg a Rosa Parks.\n\nLeia no site, com as canções, ou baixe o PDF:"

TITULO = 'O Ano do Semeador · almanaque das Parábolas · Lidomar'
DESC = 'Livro ilustrado e sonoro do álbum Parábolas: um ano num campo da Galileia, uma parábola de Jesus por mês ao lado de um momento da história. Leia ou baixe.'
assert len(TITULO) <= 60 and len(DESC) <= 160, (len(TITULO), len(DESC))
LD = {"@context": "https://schema.org", "@type": "Book", "name": "O Ano do Semeador", "alternativeHeadline": "um almanaque das Parábolas",
      "author": {"@type": "Person", "name": "Lidomar", "url": SITE}, "inLanguage": "pt-BR", "datePublished": "2026-12-14",
      "genre": ["Literatura de meditação", "Almanaque", "Espiritualidade"],
      "about": [{"@type": "Thing", "name": "Parábolas de Jesus"}, {"@type": "Thing", "name": "Calendário agrícola da Galileia"}],
      "description": DESC, "image": URL + 'capa-card.webp', "url": URL, "license": "https://creativecommons.org/licenses/by-sa/4.0/",
      "isAccessibleForFree": True, "numberOfPages": 118,
      "@id": URL + '#livro',
      "workExample": [{"@type": "Book", "name": "O Ano do Semeador", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": URL + 'O_Ano_do_Semeador.pdf', "inLanguage": "pt-BR"},
                      {"@type": "Book", "name": "The Year of the Sower", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": URL + 'The_Year_of_the_Sower.pdf', "inLanguage": "en", "translationOfWork": {"@id": URL + '#livro'}}],
      "workTranslation": {"@type": "Book", "@id": URL + 'en/#book', "url": URL + 'en/', "name": "The Year of the Sower", "alternativeHeadline": "an almanac of the Parables", "inLanguage": "en",
                          "author": {"@type": "Person", "name": "Lidomar", "url": SITE}, "translationOfWork": {"@id": URL + '#livro'},
                          "workExample": {"@type": "Book", "bookFormat": "https://schema.org/EBook", "encodingFormat": "application/pdf", "url": URL + 'The_Year_of_the_Sower.pdf', "inLanguage": "en"}},
      "isBasedOn": {"@type": "MusicAlbum", "name": "Parábolas", "byArtist": {"@type": "MusicGroup", "name": "Lidomar"}, "url": SITE + '/?a=parabolas'}}

def v(arq):
    with open(os.path.join(DEST, arq), 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]

pagina = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{IDIOMA("pt")}
<title>{TITULO}</title>
<meta name="description" content="{esc(DESC)}">
<link rel="canonical" href="{URL}">
<link rel="alternate" hreflang="pt-BR" href="{URL}">
<link rel="alternate" hreflang="en" href="{URL}en/">
<link rel="alternate" hreflang="x-default" href="{URL}en/">
<link rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">
<meta property="og:type" content="book">
<meta property="og:locale" content="pt_BR">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="O Ano do Semeador · um almanaque das Parábolas">
<meta property="og:description" content="{esc(DESC)}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{SITE}/img/og/o-ano-do-semeador.jpg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#eed6b8">
<link rel="preload" href="fonts/eb-garamond-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/im-fell-english-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/literatura/padrao.css?v=VPAD">
<link rel="stylesheet" href="livro.css?v={v('livro.css')}">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header id="topo" class="lp-topo"><button class="lp-ouvir" id="lp-ouvir" type="button" aria-pressed="false"><i class="lp-ic" aria-hidden="true">▶</i><span><small>Ouvir</small><b>O Ano do Semeador</b></span></button><span class="lp-acoes"><button id="bt-som" type="button" aria-pressed="false" aria-label="Som">♪<span class="sr">Som</span></button><button id="bt-cfg" type="button" aria-label="Ajustes: som, movimento e gestos" aria-expanded="false">⚙</button></span><a class="lp-site" id="sair" href="/#literatura" aria-label="Livros em lidomar.art">lidomar.art ↗︎</a></header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">{corpo}</main>
<button id="semente-canto" type="button" hidden aria-label="A sua semente"></button>
<div class="legenda" id="legenda" aria-live="polite"></div>
<div id="gaveta" hidden role="dialog" aria-modal="true" aria-label="Nota do campo"><div class="gv-in"><button class="gv-x" type="button" aria-label="Fechar a nota">✕</button><div class="gv-c"></div><p class="gv-dica">Toque para fechar</p></div></div>
<div id="cfg" hidden role="dialog" aria-label="Ajustes"><div class="cfg-in"><p class="cfg-t">Ajustes</p>
 <label><input type="checkbox" data-cfg="som"> Som</label>
 <label><input type="checkbox" data-cfg="mov"> Movimento</label>
 <label><input type="checkbox" data-cfg="gestos"> Gestos</label>
 <p class="cfg-n">Com tudo desligado, o livro continua inteiro.</p><button class="pill mini" id="cfg-ok" type="button">Fechar</button></div></div>
<script>window.SEMEADOR={json.dumps(DADOS, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v={v('../ler-offline.js')}"></script>
<script src="/literatura/padrao.js?v=VPAD"></script>
<script src="livro.js?v={v('livro.js')}"></script>
{SCRIPT("pt")}
</body>
</html>
'''
with open(os.path.join(DEST, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(pagina)
print('ok', len(pagina), 'bytes;', corpo.count('class="lp'), 'páginas lógicas')
