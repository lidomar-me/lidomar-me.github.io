#!/usr/bin/env python3
"""Trincheiras e Armistício · o livro do álbum 32 em HTML, nas duas edições (30/12/2026).

  pt → literatura/trincheiras-e-armisticio/       en → literatura/trincheiras-e-armisticio-en/

Lê os textos-fonte (.md de textos-pt/ e textos-en/, que NÃO vão para o site) e escreve o index.html de cada edição
com todo o texto, o SEO e os dados do livro. As duas edições casam pelo número da página (## Página N): a página N
em inglês usa a mesma imagem e a mesma faixa. livro.js e livro.css (fonte única: tools/trincheiras/) são copiados
para as duas pastas. Também grava as duas entradas em D.livros (data.js), no topo da vitrine.

Uso: python3 tools/trincheiras/livro.py [pasta com textos-pt/ e textos-en/] [pasta do pacote (img/, capas, PDFs)]
     padrão: /home/claude/trinch/site/tx  /home/claude/trinch/site
Comando de ajuste: corrija o .md e rode de novo (depois, sh tools/versao.sh).
"""
import glob, hashlib, html, json, os, re, shutil, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/trinch/site/tx'
PAC = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/trinch/site'
AQUI = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://lidomar.art'
ALBUM = 'trincheiras-e-armisticio'
PUBLICADO = '2026-12-30'

s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
ALB = next(a for a in D['albuns'] if a['slug'] == ALBUM)
FX = {f"{t['n']:02d}": t for t in ALB['faixas']}

# tabela capítulo → faixa do comando (item 3): conferida contra as linhas "Faixa:" dos .md
ABERTURAS = [5, 10, 18, 24, 32, 40, 48, 57, 68, 75, 84, 91, 98, 105, 114, 123, 130, 138, 145, 152, 161]
TAB_FX = ['01', '02', '04', '03', '05', '08', '07', '06', '09', '10', '11', '12', '13', '14', '17', '15', '16', '19', '20', '18', '21']
PARTES = [9, 39, 74, 104, 129]
NOTAS, OUCA, FICHA, QUARTA = 162, 167, 168, 169
IDCAP = ['prologo'] + [f'cap-{n}' for n in range(1, 20)] + ['epilogo']

ED = {
 'pt': dict(pasta='trincheiras-e-armisticio', lang='pt-BR', titulo='Trincheiras e Armistício', sub='As correntes que carregamos e a liberdade que se constrói',
            pdf='Trincheiras_e_Armisticio.pdf', capa='trincheiras-e-armisticio-capa-em-pe.webp', card='trincheiras-e-armisticio-capa-card.webp',
            og='trincheiras-e-armisticio-og-600.jpg', ogDest='trincheiras-e-armisticio-livro.jpg', outra='en',   # a prévia do álbum 32 já usa trincheiras-e-armisticio.jpg
            seoT='Trincheiras e Armistício · livro de Lidomar',
            seoD='As correntes que ninguém vê, as guerras que não escolhemos e o armistício que se constrói. Livro do álbum Trincheiras e Armistício, para ler e ouvir.',
            ui={}, baixar='Baixar PDF', compart='Compartilhar o livro', sairRot='Livros em lidomar.art', ouvirAlb='O álbum no site', plat='Nas plataformas, na página do artista:',
            offT=('Ler sem internet', 'Remover do aparelho'), cap='Capítulo', ouvirFx='Ouvir', semJs='Este livro é melhor com JavaScript.'),
 'en': dict(pasta='trincheiras-e-armisticio-en', lang='en', titulo='Trenches and Armistice', sub='The chains we carry and the freedom we build',
            pdf='Trenches_and_Armistice.pdf', capa='trincheiras-e-armisticio-en-capa-em-pe.webp', card='trincheiras-e-armisticio-en-capa-card.webp',
            og='trincheiras-e-armisticio-en-og-600.jpg', ogDest='trincheiras-e-armisticio-en.jpg', outra='pt',
            seoT='Trenches and Armistice · a book by Lidomar',
            seoD='The chains no one sees, the wars we did not choose and the armistice that is built. The book of the album Trincheiras e Armistício, to read and to hear.',
            ui={'sumario': 'Contents', 'notas': 'Notes', 'ouvir': 'Listen', 'tocando': 'Playing', 'ant': 'Previous page', 'pro': 'Next page', 'pausada': 'paused',
                'carregando': 'loading…', 'naoCarregou': 'the track did not load. Tap again.', 'volta': 'Back to reading', 'pagina': 'page', 'cont': 'Continue: %s'},
            baixar='Download PDF', compart='Share the book', sairRot='Books at lidomar.art', ouvirAlb='The album on the site', plat='On the platforms, on the artist page:',
            offT=('Read offline', 'Remove from device'), cap='Chapter', ouvirFx='Listen', semJs='This book works best with JavaScript.'),
}
URL = {k: f'/literatura/{v["pasta"]}/' for k, v in ED.items()}

# ---------------- leitura dos .md ----------------
def le(ed):
    P = {}
    for f in sorted(glob.glob(os.path.join(TXT, f'textos-{ed}', '*.md'))):
        t = open(f, encoding='utf-8').read()
        partes = re.split(r'^## Página (\d+) · (.+)$', t, flags=re.M)
        for i in range(1, len(partes), 3):
            n, tit, corpo = int(partes[i]), partes[i + 1].strip(), partes[i + 2]
            img = re.search(r'^Imagem: (\S+) · (?:Texto alternativo|Alt text): (.+)$', corpo, re.M)
            fx = re.search(r'^Faixa: 32\.(\d\d) (.+)$', corpo, re.M)
            corpo = re.sub(r'^(Imagem|Faixa): .*$\n?', '', corpo, flags=re.M)
            assert n not in P, (ed, n)
            P[n] = dict(tit=tit, corpo=corpo.strip(), img=img and img.group(1), alt=img and img.group(2).strip(), fx=fx and fx.group(1), fxNome=fx and fx.group(2).strip())
    assert sorted(P) == list(range(1, 170)), (ed, sorted(set(range(1, 170)) - set(P)))
    return P
PG = {ed: le(ed) for ed in ED}
for k, n in enumerate(ABERTURAS):   # a mesma faixa e a mesma imagem nas duas edições, e a tabela do comando
    for ed in ED:
        assert PG[ed][n]['fx'] == TAB_FX[k], (ed, n, PG[ed][n]['fx'], TAB_FX[k])
        assert PG[ed][n]['img'] == PG['pt'][n]['img'], (ed, n)
        assert FX[TAB_FX[k]]['title'] == re.sub(r'\s*\(.*\)$', '', PG[ed][n]['fxNome']), (ed, n)
def faixa_da(n):
    if n <= 4: return '01'
    if n >= NOTAS: return '21'
    return TAB_FX[max(k for k, a in enumerate(ABERTURAS) if a <= n)]
def cap_da(n):
    if n < ABERTURAS[0] or n >= NOTAS: return 0
    return max(k for k, a in enumerate(ABERTURAS) if a <= n) + 1

# ---------------- markdown simples ----------------
def inl(t):
    t = html.escape(html.unescape(t.strip()), quote=False)   # o .md pode trazer entidades (&amp;)
    t = re.sub(r'&lt;(/?(?:i|b|em|strong)|br)&gt;', r'<\1>', t)
    t = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2">\1</a>', t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', t)
    return t

def blocos(txt, h3='h3', h3cls='kn'):
    out = []
    for b in re.split(r'\n\s*\n', txt.strip()):
        b = b.strip('\n')
        if not b.strip(): continue
        if b.startswith('#### '):
            out.append(f'<{h3} class="{h3cls}">{inl(b[5:])}</{h3}>'); continue
        ls = b.split('\n')
        if all(l.startswith('>') for l in ls):
            q = '\n'.join(l[1:].lstrip() for l in ls)
            out.append('<blockquote>' + ''.join(f'<p>{inl(p)}</p>' for p in re.split(r'\n\s*\n', q) if p.strip()) + '</blockquote>'); continue
        if all(l.startswith('- ') for l in ls):
            out += [f'<ul class="lista"><li>{inl(l[2:])}</li></ul>' for l in ls]; continue   # um bloco por item: a tela corta entre itens
        out.append('<p>' + '<br>'.join(inl(l) for l in ls) + '</p>')
    return out

def lp(id_, parte, corpo, tit='', n=0, cls=''):
    cap, fx = cap_da(n), faixa_da(n) if n else '01'
    a = (f' data-noite="{cap}"' if cap else '') + f' data-faixa="{fx}"'
    return f'<section class="lp{(" " + cls) if cls else ""}" id="{id_}" data-parte="{parte}" data-tit="{html.escape(tit)}"{a}>' + ''.join(corpo) + '</section>'

VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
def idioma(ed):
    """troca de edição (página 2) e redirecionamento pela escolha gravada no seletor do site (como no Nove de Dante)"""
    alvo = URL[ED[ed]['outra']]
    cond = 'l&&l!=="pt"' if ed == 'pt' else 'l==="pt"'
    head = f'<script>(function(){{try{{var l=localStorage.getItem("lido.lang");if({cond})location.replace("{alvo}"+location.search+location.hash)}}catch(e){{}}}})();</script>'
    scr = ('<script>(function(){var ED="' + ed + '";document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ed]");if(!a)return;'
           'e.preventDefault();var q=a.getAttribute("data-ed");if(q===ED)return;try{var l=localStorage.getItem("lido.lang");if(q==="pt"||!l||l==="pt")localStorage.setItem("lido.lang",q)}catch(x){}'
           'location.href=a.getAttribute("href")+location.hash});})();</script>')
    return head, scr

def gera(ed):
    E, P = ED[ed], PG[ed]
    pasta = os.path.join(RAIZ, 'literatura', E['pasta'])
    os.makedirs(os.path.join(pasta, 'img'), exist_ok=True)
    U = SITE + URL[ed]
    pdf = E['pdf'] + '?v=1'
    OFF = (f'<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>{E["offT"][0]}</span></button>'
           f'<button class="pill mini off-rm" type="button" data-off-remover hidden>{E["offT"][1]}</button></span>')
    BT_PDF = f'<a class="pill mini pdf" href="{pdf}" download><i class="pi" aria-hidden="true">⤓</i><span>{E["baixar"]}</span></a>'
    nome_fx = lambda nn: next((P[a]['fxNome'] for k, a in enumerate(ABERTURAS) if TAB_FX[k] == nn), FX[nn]['title'])
    ID = {a: IDCAP[k] for k, a in enumerate(ABERTURAS)}
    ID.update({p: f'parte-{k + 1}' for k, p in enumerate(PARTES)}); ID.update({1: 'capa', 2: 'rosto', 3: 'dedicatoria', 4: 'sumario', NOTAS: 'notas', OUCA: 'ouca', FICHA: 'ficha', QUARTA: 'quarta'})
    LPS, caps = [], []
    for n in range(1, 170):
        p = P[n]; c = p['corpo']; tit = p['tit']; id_ = ID.get(n, f'p-{n}')
        h3s = re.findall(r'^### (.+)$', c, re.M)
        if n == 1:
            LPS.append(lp('capa', 'capa', [f'<figure class="capa-img"><img src="capa.webp" alt="{html.escape(p["alt"])}" width="1440" height="2560" fetchpriority="high"></figure>',
                                           f'<p class="capa-bt">{BT_PDF}</p>'], tit, n))
        elif n == 2:
            outra = ED[E['outra']]
            rot = re.search(r'\[([^\]]+)\]', c).group(1)
            LPS.append(lp('rosto', 'rosto', [f'<div class="rosto"><h1>{inl(h3s[0])}</h1><p class="r-sub">{inl(E["sub"])}</p><div class="r-traco"></div><p class="r-autor">Lidomar</p>'
                       f'<a class="lp-idioma" href="{URL[E["outra"]]}" data-ed="{E["outra"]}" lang="{outra["lang"]}" hreflang="{outra["lang"]}">{html.escape(rot)}</a></div>'], tit, n))
        elif n == 3:
            LPS.append(lp('dedicatoria', 'dedicatoria', ['<div class="dedic">'] + blocos(c) + ['</div>'], tit, n))
        elif n == 4:
            S = [f'<h2 class="kn">{inl(h3s[0])}</h2>']
            for l in c.split('\n'):
                m = re.match(r'^(?:- )?(\*\*)?(.+?)(?:\*\*)? · (\d+)$', l.strip())
                if not m: continue
                alvo = ID[int(m.group(3))]
                if m.group(1): S.append(f'<button class="sm-l sm-pt" type="button" data-ir="{alvo}"><span class="sm-t">{inl(m.group(2))}</span><span class="pn" data-pn="{alvo}"></span></button>')
                else: S.append(f'<div class="sm-w"><button class="sm-l" type="button" data-ir="{alvo}"><span class="sm-t">{inl(m.group(2))}</span><span class="pn" data-pn="{alvo}"></span></button></div>')
            LPS.append(lp('sumario', 'sumario', S, tit, n))
        elif n in PARTES:
            LPS.append(lp(id_, 'parte', [f'<div class="parte"><h2 class="kn"><span class="pa-n">{inl(h3s[0])}</span><span class="pa-t">{inl(h3s[1])}</span></h2></div>'], tit, n))
        elif n in ABERTURAS:
            k = ABERTURAS.index(n)
            resto = re.sub(r'^### .+$\n?', '', c, flags=re.M).strip()
            epi = ''
            m = re.match(r'^((?:>.*\n?)+)', resto)
            if m: epi = ' '.join(l[1:].strip() for l in m.group(1).split('\n') if l.strip()); resto = resto[m.end():].strip()
            caps.append([id_, f'{h3s[0]} · {h3s[1]}'])
            nn = p['fx']
            corpo = [f'<figure class="ab-fig"><img data-src="{p["img"]}" src="{VAZIO}" alt="{html.escape(p["alt"])}" width="1024" height="1536" decoding="async"></figure>',
                     f'<div class="ab-tx"><h2 class="ab-t"><span class="ab-rot">{inl(h3s[0])}</span><span class="ab-sep"> · </span><span class="ab-tit">{inl(h3s[1])}</span></h2>',
                     f'<p class="ab-epi">{inl(epi)}</p>' if epi else '',
                     f'<button class="ab-fx" type="button" data-faixa="{nn}"><i class="pi" aria-hidden="true">▶</i><span>32.{nn} {html.escape(nome_fx(nn))}</span></button>',
                     f'<p class="lp-off">{OFF}</p></div>']
            LPS.append(lp(id_, 'abertura', corpo, tit, n))
            if resto: LPS.append(lp(f'{id_}-texto', 'texto', blocos(resto), tit, n))
        elif n in range(NOTAS, OUCA):
            corpo = [f'<h2 class="kn">{inl(h3s[0])}</h2>'] if h3s else []
            txt = re.sub(r'^### .+$\n?', '', c, flags=re.M)
            corpo += [b.replace('<p><em>', '<p class="notas-int"><em>', 1) if b.startswith('<p><em>') else b for b in blocos(txt, h3cls='kn nt-h')]
            LPS.append(lp(id_, 'texto', corpo, tit, n, 'nt'))
        elif n == OUCA:
            corpo = [f'<h2 class="kn">{inl(h3s[0])}</h2>']
            for b in re.split(r'\n\s*\n', re.sub(r'^### .+$\n?', '', c, flags=re.M).strip()):
                if b.startswith('- '):
                    for l in b.split('\n'):
                        m = re.match(r'^- \*\*(.+?)\*\* — 32\.(\d\d) (.+)$', l.strip()); assert m, l
                        corpo.append(f'<div class="oa-w"><button class="oa-l" type="button" data-faixa="{m.group(2)}"><i class="oa-pi" aria-hidden="true">▶</i><span class="oa-n">32.{m.group(2)}</span>'
                                     f'<span class="oa-t">{inl(m.group(3))}</span><span class="oa-d">{FX[m.group(2)]["dur"]}</span><span class="oa-c">{inl(m.group(1))}</span></button></div>')
                else: corpo += blocos(b)
            plat = [l for l in ALB['links'] if l[2] != 'suno']
            corpo.append(f'<p class="oa-bt"><a class="pill" href="{SITE}/#a-{ALBUM}"><i class="pi" aria-hidden="true">♪</i><span>{E["ouvirAlb"]}</span></a></p>')
            corpo.append(f'<p class="oa-plat">{E["plat"]} ' + ' · '.join(f'<a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(t)} ↗</a>' for t, u, _ in plat) + '</p>')
            LPS.append(lp('ouca', 'texto', corpo, tit, n))
        elif n == FICHA:
            corpo = [f'<h2 class="kn">{inl(h3s[0])}</h2>'] + [b.replace('<p>', '<p class="fi">', 1) for b in blocos(re.sub(r'^### .+$\n?', '', c, flags=re.M))]
            LPS.append(lp('ficha', 'texto', corpo + [f'<p class="fi-bt">{BT_PDF}</p>'], tit, n))
        elif n == QUARTA:
            txt, sh = re.split(r'^(?:Botão|Button): .+$', c, flags=re.M)
            compartilhar = '\n'.join(l[1:].strip() for l in sh.split('\n') if l.startswith('>')).strip()
            compartilhar = re.sub(r'\n{3,}', '\n\n', compartilhar)
            LPS.append(lp('quarta', 'quarta', ['<div class="quarta">'] + blocos(txt) + ['<p class="q-site">l i d o m a r . a r t</p>', '<p class="q-lic">© 2026 Lidomar</p>',
                       f'<p class="q-bt"><button class="pill" type="button" data-compartilhar><i class="pi" aria-hidden="true">↗</i><span>{E["compart"]}</span></button>{BT_PDF}</p></div>'], tit, n))
        else:
            LPS.append(lp(id_, 'texto', blocos(c), tit, n))
    assert len(caps) == 21

    ancoras = ['capa', 'sumario', 'dedicatoria', 'notas', 'ouca', 'ficha'] + IDCAP + [f'parte-{k}' for k in range(1, 6)]
    LIVRO = {'slug': E['pasta'], 'k': E['pasta'] + '-', 'album': ALBUM, 'albumNome': 'Trincheiras e Armistício', 'num': '32', 'arte': f'/{ALB["capa"]}-720.webp',
             'lang': 'pt' if ed == 'pt' else 'en', 'caps': caps, 'ancoras': ancoras, 'compartilhar': compartilhar,
             'faixas': {nn: {'t': nome_fx(nn), 'dur': FX[nn]['dur']} for nn in FX},
             'ui': dict(E['ui'], tit=f'{E["titulo"]} · Lidomar', url=U)}

    # ---------------- SEO ----------------
    outraU = SITE + URL[E['outra']]
    pdfU = U + E['pdf']
    LD = {'@context': 'https://schema.org', '@type': 'Book', '@id': U + '#livro', 'name': E['titulo'], 'alternativeHeadline': E['sub'],
          'author': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE}, 'inLanguage': E['lang'], 'datePublished': PUBLICADO, 'genre': 'Ensaio' if ed == 'pt' else 'Essay',
          'copyrightYear': 2026, 'copyrightHolder': {'@type': 'Person', 'name': 'Lidomar'}, 'copyrightNotice': '© 2026 Lidomar. ' + ('Todos os direitos reservados.' if ed == 'pt' else 'All rights reserved.'),
          'isAccessibleForFree': True, 'image': f'{SITE}/img/og/{E["ogDest"]}', 'url': U, 'description': E['seoD'],
          'isBasedOn': {'@type': 'MusicAlbum', 'name': 'Trincheiras e Armistício', 'byArtist': {'@type': 'Person', 'name': 'Lidomar'}, 'url': f'{SITE}/?a={ALBUM}'},
          'workExample': {'@type': 'Book', 'bookFormat': 'https://schema.org/EBook', 'encodingFormat': 'application/pdf', 'inLanguage': E['lang'], 'url': pdfU},
          'hasPart': [{'@type': 'Chapter', 'position': k + 1, 'name': c[1], 'url': f'{U}#{c[0]}'} for k, c in enumerate(caps)]}
    LD['workTranslation' if ed == 'pt' else 'translationOfWork'] = {'@type': 'Book', 'name': ED[E['outra']]['titulo'], 'inLanguage': ED[E['outra']]['lang'], 'url': outraU}
    hpt, hen = SITE + URL['pt'], SITE + URL['en']
    ihead, iscr = idioma(ed)
    og_alt = PG[ed][1]['alt']
    HEAD = f'''<!doctype html>
<html lang="{E['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{ihead}
<title>{html.escape(E['seoT'])}</title>
<meta name="description" content="{html.escape(E['seoD'])}">
<meta name="author" content="Lidomar">
<meta name="copyright" content="© 2026 Lidomar">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{U}">
<link rel="alternate" hreflang="pt-BR" href="{hpt}">
<link rel="alternate" hreflang="en" href="{hen}">
<link rel="alternate" hreflang="x-default" href="{hen}">
<link rel="alternate" type="application/pdf" href="{pdfU}" title="{html.escape(E['titulo'])} (PDF)">
<meta property="og:type" content="book">
<meta property="og:locale" content="{'pt_BR' if ed == 'pt' else 'en_US'}">
<meta property="og:locale:alternate" content="{'en_US' if ed == 'pt' else 'pt_BR'}">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="{html.escape(E['seoT'])}">
<meta property="og:description" content="{html.escape(E['seoD'])}">
<meta property="og:url" content="{U}">
<meta property="og:image" content="{SITE}/img/og/{E['ogDest']}">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta property="og:image:alt" content="{html.escape(og_alt)}">
<meta property="book:author" content="{SITE}">
<meta property="book:release_date" content="{PUBLICADO}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{html.escape(E['seoT'])}">
<meta name="twitter:description" content="{html.escape(E['seoD'])}">
<meta name="twitter:image" content="{SITE}/img/og/{E['ogDest']}">
<meta name="theme-color" content="#08131d">
<link rel="icon" href="/favicon.ico">
<link rel="preload" href="fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/cinzel-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="livro.css?v=VCSS">
<link rel="stylesheet" href="/literatura/padrao.css?v=VPAD">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header id="topo" class="lp-topo"><button class="lp-ouvir" id="lp-ouvir" type="button" aria-pressed="false"><i class="lp-ic" aria-hidden="true">▶</i><span><small>{E['ouvirFx']}</small><b>{html.escape(E['titulo'])}</b></span></button><span class="lp-acoes"></span><a class="lp-site" href="/#literatura" aria-label="{E['sairRot']}">lidomar.art ↗︎</a></header>
<div id="palco"><div id="livro"></div></div>
<main id="fonte">'''
    TAIL = f'''</main>
<div id="tc" hidden role="dialog" aria-modal="true"><button class="tc-x" type="button" aria-label="✕">✕</button><img alt=""><div class="tc-f"></div></div>
<p id="legenda" aria-live="polite"></p>
<script>window.LIVRO={json.dumps(LIVRO, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v=VOFF"></script>
<script src="/literatura/padrao.js?v=VPAD"></script>
<script src="livro.js?v=VJS"></script>
{iscr}
</body>
</html>
'''
    # arquivos da edição: livro.js/css (fonte única), fontes, ilustrações, capa, card, PDF, prévia de link
    for f in ('livro.js', 'livro.css'): shutil.copyfile(os.path.join(AQUI, f), os.path.join(pasta, f))
    shutil.copytree(os.path.join(RAIZ, 'literatura', 'nove-de-dante', 'fonts'), os.path.join(pasta, 'fonts'), dirs_exist_ok=True)
    for f in glob.glob(os.path.join(PAC, 'img', '*.webp')) or glob.glob(os.path.join(PAC, 'im', 'img', '*.webp')):
        shutil.copyfile(f, os.path.join(pasta, 'img', os.path.basename(f)))
    shutil.copyfile(os.path.join(PAC, E['capa']), os.path.join(pasta, 'capa.webp'))
    shutil.copyfile(os.path.join(PAC, E['card']), os.path.join(pasta, 'capa-card.webp'))
    shutil.copyfile(os.path.join(PAC, E['pdf']), os.path.join(pasta, E['pdf']))
    shutil.copyfile(os.path.join(PAC, E['og']), os.path.join(RAIZ, 'img', 'og', E['ogDest']))
    for p in LPS:
        for im in re.findall(r'data-src="(img/[^"]+)"', p): assert os.path.isfile(os.path.join(pasta, im)), im
    def versao(nome): return hashlib.sha1(open(os.path.join(pasta, nome), 'rb').read()).hexdigest()[:10]
    page = HEAD + ''.join(LPS) + TAIL
    page = page.replace('VCSS', versao('livro.css')).replace('VJS', versao('livro.js'))
    off = re.search(r'ler-offline\.js\?v=(\w+)', open(os.path.join(RAIZ, 'literatura', 'banquete-das-respostas', 'index.html'), encoding='utf-8').read())
    page = page.replace('VOFF', off.group(1) if off else '1')
    open(os.path.join(pasta, 'index.html'), 'w', encoding='utf-8').write(page)
    print(f'{ed}: {len(LPS)} páginas lógicas, {len(page) // 1024} KB de HTML → {URL[ed]}')
    return compartilhar

SH = {ed: gera(ed) for ed in ED}

# ---------------- vitrine (D.livros, no topo) ----------------
VIT = [
 {'slug': ED['pt']['pasta'], 'album': ALBUM, 'titulo': 'Trincheiras e Armistício', 'sub': 'As correntes que carregamos e a liberdade que se constrói', 'url': URL['pt'],
  'capa': URL['pt'] + 'capa-card.webp', 'desc': 'Dezenove capítulos sobre as correntes que ninguém vê, as guerras que não escolhemos e o armistício que se constrói. Para ler e ouvir.',
  'compartilhar': 'Trincheiras e Armistício, o livro de Lidomar.\n\nDezenove capítulos sobre as correntes que carregamos e a liberdade que se constrói: da mesa de domingo ao trabalho, e ao que mora dentro de nós.\n\nLeia no site, com as canções do álbum, ou baixe o PDF:',
  'pdf': {'pt': URL['pt'] + ED['pt']['pdf'] + '?v=1'}, 'soPt': True, 'en': ED['en']['pasta'], 'offline': True},
 {'slug': ED['en']['pasta'], 'album': ALBUM, 'titulo': 'Trenches and Armistice', 'sub': 'The chains we carry and the freedom we build', 'url': URL['en'],
  'capa': URL['en'] + 'capa-card.webp', 'desc': 'Nineteen chapters on the chains no one sees, the wars we did not choose and the armistice that is built. To read and to hear.',
  'compartilhar': 'Trenches and Armistice, a book by Lidomar.\n\nNineteen chapters on the chains we carry and the freedom we build: from the Sunday table to work, and to what lives inside us.\n\nRead it on the site, with the songs of the album, or download the PDF:',
  'pdf': URL['en'] + ED['en']['pdf'] + '?v=1', 'lingua': 'en', 'offline': True}]
assert VIT[0]['compartilhar'] == SH['pt'], (VIT[0]['compartilhar'], SH['pt'])
assert VIT[1]['compartilhar'] == SH['en'], (VIT[1]['compartilhar'], SH['en'])
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
novos = {v['slug'] for v in VIT}
ja = [k for k, l in enumerate(D['livros']) if l['slug'] in novos]
pos = ja[0] if ja else 0   # primeira publicação: no topo; depois, mantém o lugar
D['livros'] = [l for l in D['livros'] if l['slug'] not in novos]
D['livros'][pos:pos] = VIT
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('vitrine: as duas edições em D.livros (posição', pos, ')')
