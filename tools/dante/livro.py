#!/usr/bin/env python3
"""Nove de Dante · o romance em HTML (literatura/nove-de-dante/index.html).

Lê os textos-fonte (.md, que NÃO vão para o site) e escreve o index.html com todo o texto, o SEO e os dados do livro.
livro.js e livro.css ficam na pasta do livro. Também grava a entrada do livro em D.livros (data.js).

Uso: python3 tools/dante/livro.py [pasta dos .md]   (padrão: /home/claude/ndd/txt)
Comando de ajuste: corrija o .md e rode de novo. O tools/dante/audios.py roda este gerador quando os MP3 chegam.
"""
import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paineis import ORDINAL, NOITES, RAVENA, MEMORIA, VISAO, EXTRAS, alt, material, faixa, URL

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/ndd/txt'
PASTA = os.path.join(RAIZ, 'literatura', 'nove-de-dante')
SITE = 'https://lidomar.art'
PDF = 'Nove_de_Dante.pdf?v=3'   # v=3 (19/12/2026): pacote consolidado, 37.09 com 5:14
PDF_EN = 'Dantes_Nine.pdf?v=1'   # edição em inglês (27/12/2026): /en/, gerada por livro_en.py
from livro_idioma import BOTAO, SCRIPT, HEAD as IDIOMA
md = lambda n: open(os.path.join(TXT, f'nove-de-dante-{n}.md'), encoding='utf-8').read()

s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
ALB = next(a for a in D['albuns'] if a['slug'] == 'nove-de-dante')
FX = {t['n']: t for t in ALB['faixas']}
PRONTO = all(t.get('audio') for t in ALB['faixas'])          # mesma regra do álbum: libera na data se as 18 faixas têm áudio
PUBLICADO = ALB['status'] == 'publicado'                      # liberado antes da data (audios.py --agora)

# ---------------- markdown simples ----------------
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
    """listas com - e sublistas com dois espaços"""
    out, sub = [], None
    for l in linhas:
        if l.startswith('  - '): sub = sub or []; sub.append(f'<li>{inl(l[4:])}</li>')
        elif l.startswith('- '):
            if sub is not None: out[-1] = out[-1][:-5] + '<ul>' + ''.join(sub) + '</ul></li>'; sub = None
            out.append(f'<li>{inl(l[2:])}</li>')
    if sub is not None: out[-1] = out[-1][:-5] + '<ul>' + ''.join(sub) + '</ul></li>'
    return [f'<ul class="lista">{li}</ul>' for li in out]   # um bloco por item: a página corta entre itens

def blocos_md(txt, h='h3'):
    """parágrafos, listas e subtítulos ### → blocos de página"""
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
    """divide em [(título, corpo)] pelos cabeçalhos do nível pedido"""
    partes = re.split(r'^' + re.escape(nivel) + r'(.+)$', txt, flags=re.M)
    return [(partes[i].strip(), partes[i + 1]) for i in range(1, len(partes), 2)]

def epigrafe(bloco):
    ls = [l for l in bloco.strip().split('\n') if l.strip()]
    it, tr = ls[0].strip().strip('*'), ls[1].strip() if len(ls) > 1 else ''
    return f'<p class="epi kn"><span class="epi-it" lang="{"la" if it in LATIM else "it"}">{html.escape(it)}</span><span class="epi-tr">{html.escape(tr)}</span></p>'
LATIM = {'Nonne solis astrorumque specula ubique conspiciam?', 'Igne comburatur sic quod moriatur', 'In exitu Israel de Aegypto',
         'Quomodo sedet sola civitas', 'Salve', 'Incipit vita nova'}

def velas(n, total=9, cls='velas'):
    v = ''.join(f'<i class="{"on" if k < n else ""}"></i>' for k in range(total))
    return f'<span class="{cls}" role="img" aria-label="{n} de {total} velas acesas">{v}</span>'

VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
def painel(arq, alt_, cls='painel', w=1600, h=1333):
    return (f'<figure class="{cls}"><button type="button" class="tc-bt" data-tc="img/{arq}.webp" aria-label="Ver o painel em tela cheia">'
            f'<img data-src="img/{arq}.webp" src="{VAZIO}" alt="{html.escape(alt_)}" width="{w}" height="{h}" decoding="async"></button></figure>')

def lp(id_, parte, corpo, tit='', noite=None, fx=None, cls=''):
    a = f' data-noite="{noite}"' if noite else ''
    a += f' data-faixa="{fx:02d}"' if fx else ''
    return f'<section class="lp{(" " + cls) if cls else ""}" id="{id_}" data-parte="{parte}" data-tit="{html.escape(tit)}"{a}>' + ''.join(corpo) + '</section>'

def bt_faixa(n):
    t = FX[n]['title']
    return (f'<span class="ob"><button class="pill faixa" type="button" data-faixa="{n:02d}"><i class="pi" aria-hidden="true">▶</i><span>37.{n:02d} {html.escape(t)}</span></button>'
            f'<a class="ob-site" href="{SITE}/#dante-{n:02d}">Ouvir no site ↗</a></span>')

LPS = []

# ---------------- capa, folha de rosto, epígrafe ----------------
cap, capalt = EXTRAS['capa']
OFF = ('<span class="off-box" data-off-box><button class="pill mini off-bt" type="button" data-off-baixar><i class="pi" aria-hidden="true">⤓</i><span>Ler sem internet</span></button>'
       '<button class="pill mini off-rm" type="button" data-off-remover hidden>Remover do aparelho</button></span>')
BT_PDF = f'<a class="pill mini pdf" href="{PDF}" download><i class="pi" aria-hidden="true">⤓</i><span>Baixar PDF</span></a>'
LPS.append(lp('capa', 'capa', [f'<figure class="capa-img"><img src="img/{cap}.webp" alt="{html.escape(capalt)}" width="1654" height="2339" fetchpriority="high"></figure>',
                               f'<p class="capa-bt">{BT_PDF}{OFF}</p>']))
LPS.append(lp('rosto', 'rosto', ['<div class="rosto"><h1>Nove de Dante</h1><p class="r-sub">romance</p>', velas(9, cls='velas grandes'),
                                 '<p class="r-autor">Lidomar</p><p class="r-alb">A partir do álbum <em>9 de Dante</em></p></div>'], 'Folha de rosto'))
A2 = secoes(md('paratextos'))
PT = {t.split(' · ')[0]: c for t, c in A2}
ep = PT['A2'].strip().split('\n\n')
LPS.append(lp('epigrafe', 'epigrafe', [f'<blockquote class="epigrafe"><p>{inl(ep[0].lstrip("> "))}</p><footer>{inl(ep[1].strip("*"))}</footer></blockquote>'], 'Epígrafe'))

# ---------------- sumário ----------------
def linha_sum(alvo, rot, n=None, cls=''):
    vel = velas(n) if n else ''
    return f'<div class="sm-w{cls}"><button class="sm-l" type="button" data-ir="{alvo}">{vel}<span class="sm-t">{rot}</span><span class="pn" data-pn="{alvo}"></span></button></div>'
SUM = ['<h2 class="kn">Sumário</h2>', '<p class="sm-s kn">As nove noites</p>']
SUM += [linha_sum(f'noite-{n}', f'<b>{ORDINAL[n - 1]} noite</b> · {NOITES[n]}', n) for n in range(1, 10)]
OUTRAS = [('prefacio', 'Prefácio'), ('epilogo', 'Epílogo · Os cantos escondidos'), ('menino', 'Para o menino de nove anos'),
          ('posfacio', 'O que é história e o que é ficção'), ('cronologia', 'Cronologia'), ('glossario', 'Glossário'),
          ('retabulo', 'O Retábulo'), ('ouca', 'Ouça o álbum'), ('ficha', 'Ficha técnica')]
SUM.append('<p class="sm-s sm-outras kn" aria-hidden="true">✦</p>')
SUM += [linha_sum(a, r, cls=' mini') for a, r in OUTRAS]
LPS.append(lp('sumario', 'sumario', SUM, 'Sumário'))

# ---------------- prefácio ----------------
pre = md('prefacio')
corpo = [painel(*EXTRAS['prefacio']), '<h2 class="kn">Prefácio</h2>']
for t, c in secoes(pre):
    corpo.append(f'<h3 class="kn">{inl(t)}</h3>'); corpo += paragrafos(c)
LPS.append(lp('prefacio', 'texto', corpo, 'Prefácio', cls='com-painel'))

# ---------------- as nove noites ----------------
for n in range(1, 10):
    txt = md(f'noite-{n}')
    cab, epi = txt.split('\n---\n')[0], txt.split('\n---\n')[1]
    m = re.match(r'# Nove de Dante · (.+?) · (.+)', cab)
    assert m and m.group(1) == f'{ORDINAL[n - 1]} noite' and m.group(2) == NOITES[n], (n, cab[:80])
    corpo_noite = txt.split('\n---\n', 2)[2].split('\n## Notas para a revisão')[0]
    S = dict(secoes(corpo_noite))
    assert list(S) == ['Ravena', 'A memória', 'A visão', 'O amanhecer'], (n, list(S))
    amanhecer = S['O amanhecer'].rsplit('\n▶', 1)
    assert len(amanhecer) == 2, n
    linha_fx = re.findall(r'37\.(\d\d)', amanhecer[1])
    fm, fv = faixa('memoria', n), faixa('visao', n)
    assert [int(x) for x in linha_fx] == [fm, fv], (n, linha_fx)
    h2 = f'<h2 class="ab-t"><span class="ab-rot">{ORDINAL[n - 1]} noite</span><span class="ab-sep"> · </span><span class="ab-tit">{NOITES[n]}</span></h2>'
    LPS.append(lp(f'noite-{n}', 'abertura', [h2, velas(n), painel(RAVENA[n][0], alt('ravena', n), 'painel ab-p'), epigrafe(epi)],
                  f'{ORDINAL[n - 1]} noite', n, fm))
    LPS.append(lp(f'noite-{n}-ravena', 'texto', ['<h3 class="kn">Ravena</h3>'] + paragrafos(S['Ravena']), f'{ORDINAL[n - 1]} noite · Ravena', n, fm))
    LPS.append(lp(f'noite-{n}-memoria', 'texto', [painel(MEMORIA[n][0], alt('memoria', n)), '<h3 class="kn">A memória</h3>'] + paragrafos(S['A memória']),
                  f'{ORDINAL[n - 1]} noite · A memória', n, fm, 'com-painel'))
    vis = S['A visão'].strip().split('\n\n', 1)
    ouvir = f'<div class="ouvir"><h4>Ouvir enquanto lê</h4><p class="ouvir-bt">{bt_faixa(fm)}{bt_faixa(fv)}</p></div>'
    LPS.append(lp(f'noite-{n}-visao', 'texto', [painel(VISAO[n][0], alt('visao', n)), '<h3 class="kn">A visão</h3>', epigrafe(vis[0])] + paragrafos(vis[1])
                  + ['<p class="estrela kn" aria-hidden="true">✦</p>', '<h3 class="kn">O amanhecer</h3>'] + paragrafos(amanhecer[0]) + [ouvir],
                  f'{ORDINAL[n - 1]} noite · A visão', n, fv, 'com-painel'))

# ---------------- epílogo, para o menino ----------------
epi_txt = dict(secoes(md('epilogo')))['Epílogo'].split('\n---\n')[0]
LPS.append(lp('epilogo', 'texto', [painel(*EXTRAS['epilogo']), '<h2 class="kn">Os cantos escondidos<small>Epílogo</small></h2>'] + paragrafos(epi_txt), 'Epílogo', cls='com-painel'))
ded = dict(secoes(md('dedicatoria')))['Para o menino de nove anos']
ded = ded.split('*Lidomar*')[0] + '*Lidomar*'
foto = f'<figure class="foto"><img data-src="img/{EXTRAS["foto"][0]}.webp" src="{VAZIO}" alt="{html.escape(EXTRAS["foto"][1])}" width="1536" height="1024" decoding="async"></figure>'
dp = paragrafos(ded)
i = next(k for k, p in enumerate(dp) if 'O menino era eu.' in p)
dp.insert(i + 1, foto)
dp[-1] = dp[-1].replace('<p>', '<p class="assin">', 1)
LPS.append(lp('menino', 'texto', [painel(*EXTRAS['menino']), '<h2 class="kn">Para o menino de nove anos</h2>'] + dp, 'Para o menino de nove anos', cls='com-painel'))

# ---------------- posfácio, cronologia, glossário ----------------
F1 = PT['F1'].split('\n---')[0]
LPS.append(lp('posfacio', 'texto', [painel(*EXTRAS['posfacio']), '<h2 class="kn">O que é história e o que é ficção<small>Posfácio</small></h2>'] + blocos_md(F1),
              'O que é história e o que é ficção', cls='com-painel'))
F2 = PT['F2']
linhas = [l for l in F2.split('\n') if l.startswith('|') and not l.startswith('|---')][1:]
CRON = ['<h2 class="kn">Cronologia</h2>'] + [f'<div class="cr-l"><span class="cr-a">{inl(a)}</span><span class="cr-f">{inl(f)}</span></div>'
                                              for a, f in (map(str.strip, l.strip('|').split('|', 1)) for l in linhas)]
CRON.append(f'<p class="nota">{inl(F2.strip().split(chr(10))[-1].strip("*"))}</p>')
LPS.append(lp('cronologia', 'texto', [painel(*EXTRAS['cronologia'])] + CRON, 'Cronologia', cls='com-painel'))
GL = ['<h2 class="kn">Glossário</h2>'] + [f'<p class="gl">{inl(l[2:])}</p>' for l in PT['F3'].strip().split('\n') if l.startswith('- ')]
LPS.append(lp('glossario', 'texto', GL, 'Glossário'))

# ---------------- o retábulo ----------------
grade = []
for parte, nome, tab in (('visao', 'A visão', VISAO), ('memoria', 'A memória', MEMORIA), ('ravena', 'Ravena', RAVENA)):
    for n in range(1, 10):
        grade.append(f'<button type="button" class="rt-c" data-painel="{parte}-{n}" aria-label="{ORDINAL[n - 1]} noite · {nome}">'
                     f'<img data-src="img/mini/{tab[n][0]}.webp" src="{VAZIO}" alt="" width="480" height="400" decoding="async"></button>')
RET_TXT = ['Os 27 painéis do livro, reunidos como um retábulo. Cada coluna é uma noite, da primeira à nona. Embaixo, o quarto de Ravena, com uma vela a mais a cada noite. No meio, as memórias, em madeira cor de mel, até o primeiro olhar. No alto, as visões: a madeira carbonizada do Inferno, a madeira cinza do Purgatório e o ouro do Paraíso.',
           'Em cada painel, um único elemento é vermelho: o vermelho do vestido de uma menina numa festa de maio.']
ra, rl = EXTRAS['retabulo']
# no site, o retábulo é a própria grade 9 × 3, tocável; a imagem inteira abre em tela cheia
LPS.append(lp('retabulo', 'texto', ['<h2 class="kn">O Retábulo</h2>', '<p class="rt-dica kn">Toque num painel para vê-lo inteiro.</p>',
              f'<div class="rt-g" role="group" aria-label="{html.escape(rl)}">' + ''.join(grade) + '</div>',
              f'<p class="rt-todo"><button type="button" data-tc="img/{ra}.webp" aria-label="{html.escape(rl)}">Ver o retábulo inteiro</button></p>'] + [f'<p>{t}</p>' for t in RET_TXT], 'O Retábulo'))

# ---------------- ouça o álbum ----------------
F4 = PT['F4'].strip().split('\n\n')[0]
OUCA = ['<h2 class="kn">Ouça o álbum</h2>'] + paragrafos(F4)
for n in range(1, 19):
    parte, noite = ('memoria', 10 - n) if n <= 9 else ('visao', n - 9)
    OUCA.append(f'<div class="oa-w"><a class="oa-l" href="{SITE}/#dante-{n:02d}"><span class="oa-n">37.{n:02d}</span><span class="oa-t">{html.escape(FX[n]["title"])}</span>'
                f'<span class="oa-d">{FX[n]["dur"]} · {ORDINAL[noite - 1].lower()} noite</span></a></div>')
plat = [l for l in ALB['links'] if l[2] != 'suno']
OUCA.append(f'<p class="oa-bt"><a class="pill" href="{SITE}/#a-nove-de-dante"><i class="pi" aria-hidden="true">♪</i><span>O álbum no site</span></a>'
            f'<a class="pill" href="{SITE}/#dante"><i class="pi" aria-hidden="true">✎</i><span>Caderno da Obra</span></a>'
            f'<a class="pill" href="https://suno.com/album/1d83b86a-7103-4b40-9cb6-22578e83af42" target="_blank" rel="noopener"><i class="pi" aria-hidden="true">▶</i><span>Suno</span></a></p>')
OUCA.append('<p class="oa-plat">Nas outras plataformas, na página do artista: ' + ' · '.join(f'<a href="{html.escape(u)}" target="_blank" rel="noopener">{html.escape(t)} ↗</a>' for t, u, _ in plat) + '</p>')
LPS.append(lp('ouca', 'texto', OUCA, 'Ouça o álbum'))

# ---------------- ficha técnica e quarta capa ----------------
FICHA = ['<em>Nove de Dante</em>, romance.',
         'Concepção, direção e texto: Lidomar, com a colaboração de inteligência artificial.',
         'Painéis entalhados: criados com inteligência artificial (Midjourney e ChatGPT), sob direção do autor, com retoques e composição finais de Claude.',
         'Obra baseada no álbum <em>9 de Dante</em> (Lidomar, 2026).',
         'Tipografia: Cinzel e EB Garamond.',
         'A edição digital completa, com a música dentro do livro, está em lidomar.art/literatura/nove-de-dante. O PDF é a edição para baixar, sem os recursos digitais.',
         # direitos: linha completa do nove-de-dante-metatags.md (19/12/2026), que prevalece
         '<em>Nove de Dante</em> © 2026 Lidomar. Texto e imagens sob a licença <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" rel="license noopener" target="_blank">Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional (CC BY-SA 4.0)</a>. Qualquer pessoa pode copiar, adaptar e redistribuir, desde que cite a origem (Lidomar, lidomar.art) e mantenha a mesma licença.',
         '℗ 2026 Lidomar · <em>9 de Dante</em>. A música segue os termos de distribuição do álbum, e não a licença CC do livro.',
         'Fotografia do autor: acervo pessoal, todos os direitos reservados.',
         'As obras de Dante estão em domínio público, e as traduções deste livro são do autor. As datas e os fatos foram conferidos em fontes de referência. O que é tradição ou ficção está indicado no posfácio.',
         'Natal de 2026']
LPS.append(lp('ficha', 'texto', ['<h2 class="kn">Ficha técnica</h2>'] + [f'<p class="fi">{t}</p>' for t in FICHA] + [f'<p class="fi-bt">{BT_PDF}</p>'], 'Ficha técnica'))
F6 = [b for b in PT['F6'].strip().split('\n\n') if not b.startswith('A imagem pequena')]
LPS.append(lp('quarta', 'quarta', ['<div class="quarta">'] + paragrafos('\n\n'.join(F6)) + ['<p class="q-site">l i d o m a r . a r t</p>', '<p class="q-lic">© 2026 Lidomar · Texto e imagens sob CC BY-SA 4.0</p>',
              f'<p class="q-bt"><button class="pill" type="button" data-compartilhar><i class="pi" aria-hidden="true">↗</i><span>Compartilhar</span></button>{BT_PDF}</p></div>'], 'Quarta capa'))

# ---------------- dados do livro (para o livro.js) ----------------
RET = {}
for parte, tab in (('ravena', RAVENA), ('memoria', MEMORIA), ('visao', VISAO)):
    for n in range(1, 10):
        f = faixa('memoria' if parte == 'ravena' else parte, n)
        RET[f'{parte}-{n}'] = {'img': tab[n][0], 'alt': alt(parte, n), 'verm': tab[n][1], 'mat': material(parte, n), 'n': n, 'f': f'{f:02d}',
                               'parte': {'ravena': 'Ravena', 'memoria': 'A memória', 'visao': 'A visão'}[parte]}
LIVRO = {'lanca': ALB['lanca'], 'pronto': PRONTO, 'publicado': PUBLICADO, 'ordinal': ORDINAL, 'noites': NOITES, 'ret': RET,
         'faixas': {f'{n:02d}': {'t': FX[n]['title'], 'dur': FX[n]['dur'], 'audio': bool(FX[n].get('audio'))} for n in FX},
         'compartilhar': 'Nove de Dante, o romance do álbum 9 de Dante.\n\nRavena, setembro de 1321: nas nove últimas noites de Dante, a memória desce pela vida e a febre sobe pelo poema, até uma festa de maio em Florença e uma menina de vestido vermelho.\n\nLeia no site, com as canções, ou baixe o PDF:'}

# ---------------- SEO ----------------
TIT = 'Nove de Dante · romance de Lidomar · Dante e Beatriz'
DESC = 'As nove últimas noites de Dante em Ravena: memória, febre e a viagem da Divina Comédia até o primeiro olhar a Beatriz. Romance ilustrado do álbum 9 de Dante.'
assert len(TIT) <= 60 and len(DESC) <= 160, (len(TIT), len(DESC))
U = SITE + URL
# JSON-LD do livro: seção 4 do nove-de-dante-metatags.md (prevalece)
LIC = 'https://creativecommons.org/licenses/by-sa/4.0/'
LD = {'@context': 'https://schema.org', '@type': 'Book', '@id': U + '#livro', 'name': 'Nove de Dante', 'alternativeHeadline': 'romance',
      'author': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE}, 'publisher': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE},
      'inLanguage': 'pt-BR', 'datePublished': '2026-12-25', 'copyrightYear': 2026, 'copyrightHolder': {'@type': 'Person', 'name': 'Lidomar'},
      'copyrightNotice': '© 2026 Lidomar · CC BY-SA 4.0', 'license': LIC, 'isAccessibleForFree': True,
      'genre': ['Romance histórico', 'Ficção literária'],
      'about': [{'@type': 'Person', 'name': 'Dante Alighieri'}, {'@type': 'Person', 'name': 'Beatrice Portinari'}, {'@type': 'CreativeWork', 'name': 'Divina Comédia'},
                {'@type': 'Place', 'name': 'Ravena'}, {'@type': 'Place', 'name': 'Florença'}],
      'keywords': 'Dante, Beatriz, Divina Comédia, Vida Nova, Ravena, Florença, retábulo, nove noites',
      'description': 'Ravena, setembro de 1321. Nas nove últimas noites de Dante, a filha acende uma vela a mais a cada noite; a memória desce pela vida e a febre sobe pelo poema, até uma festa de maio em Florença.',
      'numberOfPages': 94, 'image': U + 'img/capa-com-titulo.webp', 'url': U,
      'isBasedOn': {'@type': 'MusicAlbum', 'name': '9 de Dante', 'byArtist': {'@type': 'Person', 'name': 'Lidomar'}, 'url': SITE + '/?a=nove-de-dante'},
      'workExample': {'@type': 'Book', 'bookFormat': 'https://schema.org/EBook', 'encodingFormat': 'application/pdf', 'inLanguage': 'pt-BR', 'url': U + 'Nove_de_Dante.pdf'},
      'workTranslation': {'@type': 'Book', 'name': "Dante's Nine", 'inLanguage': 'en', 'url': U + 'en/'},
      'hasPart': [{'@type': 'Chapter', 'position': n, 'name': f'{ORDINAL[n - 1]} noite · {NOITES[n]}', 'url': f'{U}#noite-{n}'} for n in range(1, 10)]}
# retábulo: galeria com os 27 painéis (selo "Licenciável" na busca de imagens)
GAL = {'@context': 'https://schema.org', '@type': 'ImageGallery', '@id': U + '#retabulo', 'name': 'O Retábulo · Nove de Dante', 'url': U + '#retabulo',
       'creator': {'@type': 'Person', 'name': 'Lidomar'}, 'license': LIC, 'associatedMedia': []}
for parte, tab in (('visao', VISAO), ('memoria', MEMORIA), ('ravena', RAVENA)):
    for n in range(1, 10):
        nome = 'O quarto de Ravena' if parte == 'ravena' else FX[faixa(parte, n)]['title']
        GAL['associatedMedia'].append({'@type': 'ImageObject', 'name': f'{ORDINAL[n - 1]} noite · {nome}', 'contentUrl': f'{U}img/{tab[n][0]}.webp',
            'description': alt(parte, n), 'creator': {'@type': 'Person', 'name': 'Lidomar'}, 'copyrightNotice': '© 2026 Lidomar · CC BY-SA 4.0',
            'license': LIC, 'creditText': 'Lidomar · lidomar.art', 'acquireLicensePage': U + '#ficha'})

HEAD = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{IDIOMA("pt")}
<title>{TIT}</title>
<meta name="description" content="{DESC}">
<meta name="author" content="Lidomar">
<meta name="creator" content="Lidomar">
<meta name="publisher" content="Lidomar · lidomar.art">
<meta name="copyright" content="© 2026 Lidomar · CC BY-SA 4.0">
<meta name="keywords" content="Nove de Dante, Lidomar, Dante Alighieri, Beatriz, Divina Comédia, Vida Nova, Ravena, Florença, romance histórico, livro ilustrado, retábulo, 9 de Dante">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="alternate" type="application/pdf" href="{U}Nove_de_Dante.pdf" title="Nove de Dante (PDF)">
<link rel="canonical" href="{U}">
<link rel="alternate" hreflang="pt-BR" href="{U}">
<link rel="alternate" hreflang="en" href="{U}en/">
<link rel="alternate" hreflang="x-default" href="{U}en/">
<link rel="license" href="https://creativecommons.org/licenses/by-sa/4.0/">
<meta property="og:type" content="book">
<meta property="og:locale" content="pt_BR">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:site_name" content="Lidomar">
<meta property="og:title" content="Nove de Dante · romance de Lidomar">
<meta property="og:description" content="Ravena, 1321. Nas nove últimas noites de Dante, a memória desce pela vida e a febre sobe pelo poema, até uma menina de vestido vermelho.">
<meta property="og:url" content="{U}">
<meta property="og:image" content="{SITE}/img/og/nove-de-dante.jpg">
<meta property="og:image:width" content="600">
<meta property="og:image:height" content="600">
<meta property="book:release_date" content="2026-12-25">
<meta property="og:image:alt" content="Painel de madeira entalhada com o título Nove de Dante: um menino e uma menina de vestido vermelho numa festa de maio">
<meta property="book:author" content="https://lidomar.art">
<meta property="book:tag" content="Dante Alighieri">
<meta property="book:tag" content="Beatriz">
<meta property="book:tag" content="Divina Comédia">
<meta property="book:tag" content="romance histórico">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="Nove de Dante · romance de Lidomar">
<meta name="twitter:description" content="As nove últimas noites de Dante em Ravena, até o primeiro olhar a Beatriz. Romance ilustrado e sonoro.">
<meta name="twitter:image" content="https://lidomar.art/img/og/nove-de-dante.jpg">
<meta name="twitter:image:alt" content="Capa entalhada em madeira de Nove de Dante">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/favicon.ico">
<link rel="preload" href="fonts/eb-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/cinzel-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="livro.css?v=VCSS">
<script type="application/ld+json">{json.dumps(LD, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(GAL, ensure_ascii=False)}</script>
</head>
<body class="sem-js">
<header id="topo">
 <a class="chip sair" id="sair" href="/#literatura" aria-label="Voltar para a Literatura">‹ Literatura</a>
 <span class="topo-t">Nove de Dante</span>
 {BOTAO("pt")}
 <a class="chip" id="bt-site" href="/#a-nove-de-dante" aria-label="Ler no site: o álbum 9 de Dante">↗ lidomar.art</a>
</header>
<div id="palco"><div id="livro"></div></div>
<nav id="navs" aria-label="Virar a página"><button class="nav" type="button" id="ant" aria-label="Página anterior">‹</button><div id="barra" aria-live="polite"></div><button class="nav" type="button" id="prox" aria-label="Próxima página">›</button></nav>
<main id="fonte">'''

TAIL = f'''</main>
<div id="tc" hidden role="dialog" aria-modal="true" aria-label="Painel em tela cheia"><button class="tc-x" type="button" aria-label="Fechar">✕</button><img alt=""><div class="tc-f"></div></div>
<div id="embreve" hidden><div class="eb-in"><img src="img/{cap}.webp" alt="{html.escape(capalt)}" width="1654" height="2339"><p class="eb-sel">Presente de Natal · 25/12</p>
<p class="eb-t">Chega em 25 de dezembro, junto com o álbum <em>9 de Dante</em></p><p class="eb-bt"><a class="pill" href="/#a-nove-de-dante"><i class="pi" aria-hidden="true">♪</i><span>Ver o álbum</span></a><a class="pill suave" href="/#literatura"><span>‹ Literatura</span></a></p></div></div>
<p id="legenda" aria-live="polite"></p>
<footer class="lic">© 2026 Lidomar · Texto e imagens sob <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" rel="license noopener" target="_blank">CC BY-SA 4.0</a></footer>
<script>window.NOVE={json.dumps(LIVRO, ensure_ascii=False)};</script>
<script src="/vendor/page-flip.browser.js"></script>
<script src="/literatura/ler-offline.js?v=VOFF"></script>
<script src="livro.js?v=VJS"></script>
{SCRIPT("pt")}
</body>
</html>
'''

def versao(nome):
    import hashlib
    try: return hashlib.sha1(open(os.path.join(PASTA, nome), 'rb').read()).hexdigest()[:10]
    except FileNotFoundError: return '0'
page = HEAD + ''.join(LPS) + TAIL
page = page.replace('VCSS', versao('livro.css')).replace('VJS', versao('livro.js'))
off = re.search(r'ler-offline\.js\?v=(\w+)', open(os.path.join(RAIZ, 'literatura', 'banquete-das-respostas', 'index.html'), encoding='utf-8').read())
page = page.replace('VOFF', off.group(1) if off else '1')
open(os.path.join(PASTA, 'index.html'), 'w', encoding='utf-8').write(page)

# ---------------- vitrine (D.livros, no topo) ----------------
LIV = {'slug': 'nove-de-dante', 'album': 'nove-de-dante', 'titulo': 'Nove de Dante', 'sub': 'romance', 'url': URL, 'capa': URL + 'capa-card.webp',
       'desc': 'Ravena, 1321. Nas nove últimas noites de Dante, a memória desce pela vida e a febre sobe pelo poema, até o primeiro olhar. Romance ilustrado e sonoro.',
       'compartilhar': LIVRO['compartilhar'], 'pdf': {'pt': URL + PDF, 'en': URL + PDF_EN}, 'offline': True,
       'edicoes': {'en': {'url': URL + 'en/', 'capa': URL + 'capa-card-en.webp'}},
       'lanca': ALB['lanca'], 'selo': 'Presente de Natal · 25/12'}
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
pos = next((k for k, l in enumerate(D['livros']) if l['slug'] == 'nove-de-dante'), 0)   # mantém o lugar na vitrine
D['livros'] = [l for l in D['livros'] if l['slug'] != 'nove-de-dante']; D['livros'].insert(pos, LIV)
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'ok: {len(LPS)} páginas lógicas, {len(page) // 1024} KB de HTML; áudio pronto: {PRONTO}; publicado: {PUBLICADO}')

# ---------------- metadados das imagens (EXIF/XMP, seção 6 do nove-de-dante-metatags.md) ----------------
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'imagem'))
from webp_meta import grava
CC, FONTE = '© 2026 Lidomar · CC BY-SA 4.0', 'https://lidomar.art/literatura/nove-de-dante/'
DESCR = {}
for parte, tab in (('ravena', RAVENA), ('memoria', MEMORIA), ('visao', VISAO)):
    for n in range(1, 10):
        nome = {'ravena': 'Ravena', 'memoria': 'a memória', 'visao': 'a visão'}[parte]
        DESCR[tab[n][0]] = (alt(parte, n), [f'{ORDINAL[n - 1]} noite', nome])
for k, (arq, a) in EXTRAS.items():
    DESCR.setdefault(arq, (a, [k]))
DESCR['27-capa-primeiro-olhar'] = ('Painel entalhado em madeira cor de mel: o menino Dante e a menina Beatriz, de vestido vermelho, numa festa de maio (sem título)', ['capa'])
DESCR['27-capa-titulo-entalhado'] = (EXTRAS['capa'][1], ['capa'])
feitas = 0
for pasta in ('img', 'img/mini'):
    for f in sorted(os.listdir(os.path.join(PASTA, pasta))):
        base = f[:-5]
        if not f.endswith('.webp') or base not in DESCR: continue
        desc, kw = DESCR[base]
        foto = base == 'menino-1977'
        grava(os.path.join(PASTA, pasta, f), 'Lidomar', '© Lidomar · acervo pessoal · todos os direitos reservados' if foto else CC, desc,
              ['Nove de Dante', 'Lidomar'] + ([] if foto else ['Dante Alighieri', 'retábulo', 'madeira entalhada'] + kw), 'Lidomar · lidomar.art', FONTE,
              None if foto else 'https://creativecommons.org/licenses/by-sa/4.0/', ia=not foto)
        feitas += 1
grava(os.path.join(PASTA, 'capa-card.webp'), 'Lidomar', CC, EXTRAS['capa'][1], ['Nove de Dante', 'Lidomar', 'Dante Alighieri', 'capa'], 'Lidomar · lidomar.art', FONTE,
      'https://creativecommons.org/licenses/by-sa/4.0/')
print(f'metadados gravados em {feitas + 1} imagens')
