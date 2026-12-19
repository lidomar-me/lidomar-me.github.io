#!/usr/bin/env python3
"""9 de Dante (álbum 37) · monta o álbum e o Caderno da Obra no data.js a partir dos textos do autor.

Uso:  python3 tools/dante/dados.py <pasta-dos-textos>
Fontes: nove-de-dante-caderno-da-obra.md (títulos, durações, fichas, frases de Dante, letras)
        nove-de-dante-descritivos.md (texto do álbum e de cada faixa)
Os .md não vão para o site. Mudanças depois de publicado: corrigir o .md e rodar de novo (comando de ajuste).
Áudios: quando os MP3 chegarem, cada faixa ganha audio/seg/pv (ver tools/dante/audios.py).
"""
import json, os, re, sys

TXT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/dante/txt'
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SLUG, BASE = 'nove-de-dante', 'dante'
CAD = open(os.path.join(TXT, 'nove-de-dante-caderno-da-obra.md'), encoding='utf-8').read()
DESC = open(os.path.join(TXT, 'nove-de-dante-descritivos.md'), encoding='utf-8').read()


def secao(md, titulo):
    m = re.search(rf'^## {re.escape(titulo)}\s*$(.*?)(?=^## |\Z)', md, re.S | re.M)
    return m.group(1).strip()


def limpa(s):
    return re.sub(r'\s+', ' ', s.replace('*', '')).strip()


def blocos_negrito(txt):
    """**Título.** texto  →  {"h": "Título", "p": [texto]}"""
    out = []
    for par in re.split(r'\n\s*\n', txt):
        par = par.strip()
        m = re.match(r'\*\*(.+?)\.\*\*\s*(.+)$', par, re.S)
        if m:
            out.append({'h': m.group(1), 'p': [limpa(m.group(2))]})
        elif par.startswith('*Sobre as histórias:*'):
            out.append({'h': 'Sobre as histórias', 'p': [limpa(par.split(':*', 1)[1])]})
    return out


# ---------------- textos do álbum (descritivos) ----------------
alb = re.search(r'## Álbum\s*```\s*(.*?)```', DESC, re.S).group(1).strip().split('\n')
alb = [l.strip() for l in alb if l.strip()]
assert alb[0] == 'Nove de Dante' and alb[-1] == 'Lidomar', alb   # título e assinatura ficam fora da descrição
DESC_ALBUM = '\n\n'.join(alb[1:-1])
DESC_FX = {}
for nn, txt in re.findall(r'### 37\.(\d\d)\s*```\s*(.*?)```', DESC, re.S):
    titulo, corpo = txt.strip().split(': ', 1)
    DESC_FX[int(nn)] = (titulo, corpo.strip())
assert len(DESC_FX) == 18

# ---------------- faixas (caderno) ----------------
FAIXAS, ATOS, ato_atual = {}, [], None
ordem = secao(CAD, 'Ordem dramática')
for nome, desc in re.findall(r'^\*\*Parte [IV]+ · (.+?)\*\* — (.+)$', ordem, re.M):
    ATOS.append([nome, desc.strip(), []])
corpo_fx = secao(CAD, 'Faixas')
for parte in re.split(r'^### ', corpo_fx, flags=re.M)[1:]:
    cab, _, resto = parte.partition('\n')
    ato_nome = re.sub(r'^Parte [IV]+ · ', '', cab.strip())
    ato = next(a for a in ATOS if a[0] == ato_nome)
    for fx in re.split(r'^#### ', resto, flags=re.M)[1:]:
        cabf, _, txt = fx.partition('\n')
        m = re.match(r'37\.(\d\d) (.+) \((\d+:\d\d)\)$', cabf.strip())
        n, titulo, dur = int(m.group(1)), m.group(2), m.group(3)
        ato[2].append(n)
        campo = dict(re.findall(r'^- ([^:]+): (.+)$', txt, re.M))
        hist = limpa(re.search(r'\*\*A história\.\*\* (.+)', txt).group(1))
        paralelo = limpa(re.search(r'\*\*O paralelo\.\*\* (.+)', txt).group(1))
        fr = re.search(r'\*\*A frase de Dante\.\*\* \*(.+?)\* — (.+?) \((.+?)\)\.?$', txt, re.M)
        orig, trad, fonte = fr.group(1), fr.group(2), fr.group(3)
        if ' · ' in orig:   # duas frases (faixa 9)
            frase = ' · '.join(f'“{o}” — {t}' for o, t in zip(orig.split(' · '), trad.split(' · ')))
        else:
            frase = f'“{orig}” — {trad}'
        frase = f'Frase de Dante: {frase} ({fonte}).'
        letra = []
        ltxt = txt.split('**Letra**', 1)[1]
        for est in re.split(r'\n\s*\n', ltxt.strip()):
            linhas = [l.rstrip() for l in est.split('\n') if l.strip()]
            if linhas and re.match(r'^\*[^*]+\*$', linhas[0]) and len(linhas) > 1:
                linhas = linhas[1:]          # o rótulo (Estrofe, Refrão…) não aparece no site
            linhas = [limpa(l) for l in linhas]
            if linhas:
                letra.append(linhas)
        dt, td = DESC_FX[n]
        assert dt == titulo, (n, dt, titulo)
        if td != hist:
            print(f'aviso: o descritivo da faixa {n:02d} difere da história do caderno (vale o descritivo para o botão i)')
        FAIXAS[n] = {'titulo': titulo, 'ato': ato_nome, 'genero': campo['Tema'], 'dur': dur, 'tema': td,
                     'paralelo': paralelo,
                     'direcao': f"{campo['Andamento']} · Abertura: {campo['Abertura']} · Clima: {campo['Clima']}",
                     'funcao': frase, 'letra': letra}
assert sorted(FAIXAS) == list(range(1, 19))
seg = sum(int(f['dur'].split(':')[0]) * 60 + int(f['dur'].split(':')[1]) for f in FAIXAS.values())
assert seg == 77 * 60 + 11, seg

# ---------------- seções ----------------
insp = []
for nome, txt in re.findall(r'^- \*\*(.+?):\*\* (.+)$', secao(CAD, 'Inspiração'), re.M):
    insp.append({'h': nome, 'p': [limpa(txt)]})
insp.append({'h': 'A Europa de Dante', 'p': [limpa(secao(CAD, 'A Europa de Dante'))]})
ident = [limpa(l[2:]) for l in secao(CAD, 'Identidade visual').split('\n') if l.startswith('- ')]
insp.append({'h': 'Identidade visual', 'p': ident})
ficha = [[k, v] for k, v in re.findall(r'^- ([^:]+): (.+)$', secao(CAD, 'Ficha técnica'), re.M)]
ficha = [[k, re.sub(r'^https://', '', v)] for k, v in ficha]

# o romance "Nove de Dante": cada faixa leva à noite do livro, com o painel daquela parte (tools/dante/paineis.py)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paineis import MEMORIA, VISAO, EXTRAS, alt as alt_painel, da_faixa, URL as URL_LIVRO
def livro_da_faixa(n):
    parte, noite = da_faixa(n)
    arq = (MEMORIA if parte == 'memoria' else VISAO)[noite][0]
    return {'url': f'{URL_LIVRO}#noite-{noite}', 'noite': noite, 'img': f'{URL_LIVRO}img/{arq}.webp', 'mini': f'{URL_LIVRO}img/mini/{arq}.webp', 'alt': alt_painel(parte, noite)}

CADERNO = {
    'slug': SLUG, 'base': BASE, 'titulo': '9 de Dante', 'sub': 'Caderno da Obra · a vida e a viagem',
    'atos': ATOS,
    'secoes': [
        {'id': 'prefacio', 'tit': 'Prefácio', 'sub': 'Um menino, uma menina de vermelho e o poema que ela fez nascer.', 'blocos': blocos_negrito(secao(CAD, 'Prefácio'))},
        {'id': 'inspiracao', 'tit': 'Inspiração', 'sub': 'A semente, as fontes, a língua, o som e o nove.', 'blocos': insp},
        {'id': 'ordem', 'tit': 'Ordem dramática', 'sub': '18 faixas · 77 min · duas partes em cinco blocos', 'atos': True},
    ],
    'finais': [
        {'id': 'consideracoes', 'tit': 'Considerações finais', 'sub': 'Do primeiro olhar ao amor que move o sol.', 'blocos': blocos_negrito(secao(CAD, 'Considerações finais'))},
        {'id': 'ficha', 'tit': 'Ficha técnica', 'sub': '9 de Dante · Lidomar', 'creditos': ficha},
    ],
    'faixas': {str(n): dict(FAIXAS[n], livro=livro_da_faixa(n)) for n in sorted(FAIXAS)},
    # títulos dos cartões da ficha neste caderno
    'rotulos': {'tema': 'A história', 'paralelo': 'O paralelo', 'direcao': 'Andamento, abertura e clima', 'funcao': 'A frase de Dante'},
}

ARTISTA = [['Apple Music', 'https://music.apple.com/br/artist/lidomar/1875302492', 'apple'], ['Spotify', 'https://open.spotify.com/artist/1Uvem2nkLJbZAORie70Q4T', 'spotify'],
           ['YouTube Music', 'https://music.youtube.com/channel/UCr_tAOrdTyja2NcWUMZmMWg', 'youtube'], ['Amazon Music', 'https://music.amazon.com.br/artists/B07MBDJWNL/lidomar', 'amazon'],
           ['Deezer', 'https://www.deezer.com/artist/56773902', 'deezer']]
ALBUM = {
    'slug': SLUG, 'titulo': '9 de Dante', 'coletanea': None, 'num': None, 'ano': '2026', 'status': 'em-breve',
    'desc': DESC_ALBUM,
    'links': [['Suno', 'https://suno.com/album/1d83b86a-7103-4b40-9cb6-22578e83af42', 'suno']] + ARTISTA,
    'capa': 'img/capas/nove-de-dante', 'qtd': 18, 'cores': ['#C9A24A', '#E8DDC4', '#1B2A4A', '#0E1630'], 'rotulo': 'Álbum', 'ordem': 21,
    'cadPdf': 'cadernos/nove-de-dante.pdf?v=2', 'folhear': 'cadernos/folhear/nove-de-dante/',
    'seo': {'t': '9 de Dante · álbum de Lidomar sobre Dante e Beatriz',
            'd': 'A vida de Dante e a viagem da Divina Comédia em 18 canções de folk medieval italiano, com o Caderno da Obra e o romance. Presente de Natal de Lidomar.',
            'g': ['Folk medieval italiano'], 'og': 'img/og/9-de-dante.jpg'},
    # lançamento de Natal: o site libera sozinho na data (status passa a publicado se as faixas já tiverem áudio)
    'lanca': '2026-12-25T00:00:00-03:00', 'destaqueDias': 30, 'duracao': 'PT77M11S',   # total oficial (soma da lista de faixas: 77 min 11 s)
    'selo': {'antes': 'Presente de Natal · 25 de dezembro', 'depois': 'Presente de Natal aos ouvintes'},
    'nota': 'Este álbum é o meu presente de Natal para quem ouve com calma. Obrigado por estar aqui. — Lidomar',
    'compartilhar': '9 de Dante, o novo álbum de Lidomar, é o meu presente de Natal para você.\n\nA vida de Dante e a viagem da Divina Comédia em 18 canções de folk medieval italiano: do primeiro olhar a Beatriz, aos nove anos, ao amor que move o sol e as outras estrelas.\n\nOuça no site, com o Caderno da Obra aberto:',
    'retabulo': {'img': URL_LIVRO + 'img/' + EXTRAS['retabulo'][0] + '.webp', 'alt': EXTRAS['retabulo'][1], 'url': URL_LIVRO + '#retabulo'},
    'faixas': [{'n': n, 'title': FAIXAS[n]['titulo'], 'dur': FAIXAS[n]['dur'], 'seg': int(FAIXAS[n]['dur'].split(':')[0]) * 60 + int(FAIXAS[n]['dur'].split(':')[1]), 'desc': DESC_FX[n][1]} for n in sorted(FAIXAS)],
}
assert len(ALBUM['seo']['t']) <= 60 and len(ALBUM['seo']['d']) <= 160

p = os.path.join(RAIZ, 'data.js')
s = open(p, encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
velho = next((a for a in D['albuns'] if a['slug'] == SLUG), None)
if velho:   # comando de ajuste: preserva os áudios já ligados e o status
    au = {t['n']: t for t in velho['faixas']}
    for t in ALBUM['faixas']:
        for k in ('audio', 'seg', 'of', 'pv', 'completa', 'antecipada', 'sync'):
            if k in au.get(t['n'], {}) and (k != 'seg' or 'audio' in au[t['n']]):
                t[k] = au[t['n']][k]
    ALBUM['status'] = velho['status']
    D['albuns'][D['albuns'].index(velho)] = ALBUM
else:
    i = next(k for k, a in enumerate(D['albuns']) if a['slug'] == 'respostas-geniais')
    D['albuns'].insert(i + 1, ALBUM)
D['cadernos'][BASE] = CADERNO
open(p, 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('ok:', len(ALBUM['faixas']), 'faixas,', sum(len(f['letra']) for f in FAIXAS.values()), 'estrofes,', len(ficha), 'créditos')
