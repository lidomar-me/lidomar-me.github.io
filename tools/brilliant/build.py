#!/usr/bin/env python3
"""Brilliant Answers — Art That Calms (álbum 36, gêmeo em inglês de Respostas Geniais).

Uso: python3 tools/brilliant/build.py <pasta dos .md>
Lê (fora do site): brilliant-answers-caderno-da-obra.md e brilliant-answers-descritivos.md.
Grava em data.js: o álbum brilliant-answers (preserva áudio, seg, sync…), o Caderno da Obra em inglês (D.cadernos.brilliant,
base dos endereços #brilliant-NN), o par de gêmeos (campo gemeo nos dois álbuns) e a frase da bio.
Grava as traduções: i18n-fx-en.js / tools/i18n-fx-extra.json (descritivos oficiais em inglês para as faixas do 35 e do 36)
e o bloco "Brilliant Answers" em i18n-extra.js (texto do álbum, compartilhar, textos novos da página).
Nomes de álbum e faixas ficam em inglês em todos os idiomas; letras e Caderno da Obra não se traduzem.
"""
import json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[1]
CAD = open(os.path.join(SRC, 'brilliant-answers-caderno-da-obra.md'), encoding='utf-8').read()
DES = open(os.path.join(SRC, 'brilliant-answers-descritivos.md'), encoding='utf-8').read()
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
RG = next(a for a in D['albuns'] if a['slug'] == 'respostas-geniais')

LANCA = '2026-12-19T22:30:00-03:00'
ATE = '2026-12-25T00:00:00-03:00'          # destaque da página inicial até o 9 de Dante
from datetime import datetime
dias = round((datetime.fromisoformat(ATE) - datetime.fromisoformat(LANCA)).total_seconds() / 86400, 4)

# ---------------- descritivos ----------------
alb_en = re.search(r'## Album\n```\n(.*?)```', DES, re.S).group(1).strip().split('\n')
assert alb_en[0] == 'Brilliant Answers — Art That Calms' and alb_en[-1] == 'Lidomar'
ALB_EN = '\n'.join(alb_en[1:-1]).strip()
DESC = {}
for n, t in re.findall(r'^### 36\.(\d\d)\n```\n(.*?)\n```', DES, re.M | re.S):
    tit, txt = t.split(': ', 1)
    DESC[int(n)] = (tit, txt.strip())
assert len(DESC) == 24

# ---------------- caderno ----------------
def blocos(txt):
    out, cur = [], None
    for par in [p.strip() for p in txt.strip().split('\n\n') if p.strip()]:
        m = re.match(r'\*\*(.+?)\.\*\* (.*)', par, re.S)
        if m:
            cur = {'h': m.group(1), 'p': [m.group(2).strip()]}; out.append(cur); continue
        m = re.match(r'\*\*(.+?)\*\*\n((?:- .*\n?)+)', par)
        if m:
            out.append({'h': m.group(1), 'p': [], 'l': [l[2:].strip() for l in m.group(2).strip().split('\n')]}); cur = None; continue
        if par.startswith('- ') and out:
            out[-1].setdefault('l', []).extend(l[2:].strip() for l in par.split('\n')); continue
        assert cur, par[:80]
        cur['p'].append(par)
    return out

sec = {t: b for t, b in re.findall(r'^## (.+?)\n(.*?)(?=^## |\Z)', CAD, re.M | re.S)}
ATOS = []
for nome, txt, fx in re.findall(r'^\*\*(Block \d · [^*]+|Closing · [^*]+)\*\* — (.+?)\n((?:- 36\..*\n?)+)', sec['Dramatic order'], re.M):
    ns = [int(x) for x in re.findall(r'^- 36\.(\d\d)', fx, re.M)]
    ATOS.append([nome.replace('Closing · ', ''), txt.strip(), ns])
assert sum(len(a[2]) for a in ATOS) == 24, ATOS

FX = {}
ato_de = {n: a[0] for a in ATOS for n in a[2]}
for bloco in re.split(r'^#### ', sec['Tracks'], flags=re.M)[1:]:
    cab, corpo = bloco.split('\n', 1)
    m = re.match(r'36\.(\d\d) (.+) \((\d+:\d\d)\)$', cab.strip()); n, tit, dur = int(m.group(1)), m.group(2), m.group(3)
    ficha = dict(re.findall(r'^- ([A-Za-z ]+): (.+)$', corpo, re.M))
    hist = re.search(r'\*\*The story\.\*\* (.+)', corpo).group(1).strip()
    perg = re.search(r'\*\*The question\.\*\* (.+)', corpo).group(1).strip()
    resp = re.search(r'\*\*The answer\.\*\* (.+)', corpo).group(1).strip()
    lic = re.search(r'\*\*The lesson\.\*\* (.+)', corpo).group(1).strip()
    instr = 'Instrumental track, no lyrics.' in corpo
    estrofes = []
    if not instr:
        for parte in re.split(r'^\*[A-Za-z0-9 -]+\*\n', corpo, flags=re.M)[1:]:
            ls = [l.rstrip() for l in parte.strip().split('\n') if l.strip() and not l.startswith('####')]
            if ls: estrofes.append([l.strip() for l in ls])
    tempo = ficha['Tempo'] if ficha['Tempo'].endswith('BPM') else 'Tempo ' + ficha['Tempo']
    assert DESC[n][0] == tit, (n, tit, DESC[n][0])
    f = {'titulo': tit, 'ato': ato_de[n], 'genero': ficha['Art form'], 'dur': dur, 'tema': hist, 'info': DESC[n][1],
         'imagens': ([] if ficha['Artist'] == 'Instrumental' else ['Artist: ' + ficha['Artist']]) + ['Question: ' + perg, 'Answer: ' + resp],
         'direcao': f"{tempo} · {ficha['Key']}. Prelude: {ficha['Prelude']}.",
         'funcao': 'Lesson: ' + lic}
    if estrofes: f['letra'] = estrofes
    FX[n] = f
assert sorted(FX) == list(range(1, 25))

def secao(id_, tit, sub, nome):
    return {'id': id_, 'tit': tit, 'sub': sub, 'blocos': blocos(sec[nome])}
cred = [l[2:].split(': ', 1) for l in sec['Credits'].strip().split('\n') if l.startswith('- ')]
C = {'slug': 'brilliant-answers', 'base': 'brilliant', 'titulo': 'Brilliant Answers', 'sub': 'Notebook of the Work · art that calms',
     'atos': ATOS,
     'secoes': [secao('preface', 'Preface', 'An old question, asked of everyone who makes things: why art?', 'Preface'),
                secao('inspiration', 'Inspiration', 'Listening to the masters, crossing the arts and turning the answer into a chorus.', 'Inspiration'),
                {'id': 'order', 'tit': 'Dramatic order', 'sub': '24 tracks · 94 min · six blocks, the synthesis and the closing', 'atos': True}],
     'finais': [secao('closing', 'Closing thoughts', 'From the bone flute to Bach in the morning: what remains is calm.', 'Closing thoughts'),
                {'id': 'credits', 'tit': 'Credits', 'sub': 'Brilliant Answers · Art That Calms · Lidomar', 'creditos': cred}],
     'faixas': {str(n): FX[n] for n in range(1, 25)}, 'semLetra': 'Instrumental track, no lyrics.', 'lingua': 'en'}
D['cadernos']['brilliant'] = C

# ---------------- álbum ----------------
ALB_PT = ('Por que a música, por que a pintura, por que a escultura? Este álbum pergunta aos grandes artistas e escuta o que eles responderam. '
          'Michelangelo diz que o gigante já estava na pedra. Monet diz para esquecer o nome das coisas e ver a cor. Beethoven não pensa no violino '
          'quando o espírito fala. Hitchcock corta as partes chatas. Hokusai, aos setenta e cinco, ainda se sente um aprendiz. Nise da Silveira troca o choque pela tinta.\n\n'
          'São 24 canções de folk acústico, cantadas em inglês, com violão, piano e cordas. Em cada canção, a história vira pergunta e a pergunta vira resposta. '
          'Quatro notas atravessam o álbum sem resolver até o amanhecer final.\n\n'
          'A ideia: a arte nos acalma porque ensina a tirar o excesso, a dar tempo ao tempo, a ver de verdade, a ser sincero e a passar adiante. '
          'E essa calma não é anestesia: é a paz de quem viu.')
COMP_EN = ("Brilliant Answers — Art That Calms, Lidomar's new album, is out.\n\nWhy art? Michelangelo, Monet, Beethoven, Hokusai and other masters answer "
           "the oldest question in 24 acoustic folk songs, from the raw stone to the last dawn.\n\nListen on the site, with the Notebook of the Work open:")
COMP_PT = ('Brilliant Answers — Art That Calms, o novo álbum de Lidomar, já saiu.\n\nPor que a arte? Michelangelo, Monet, Beethoven, Hokusai e outros mestres '
           'respondem à pergunta mais antiga em 24 canções de folk acústico, cantadas em inglês, da pedra bruta ao último amanhecer.\n\nOuça no site, com o Caderno da Obra aberto:')
COMP_ES = ('Ya salió Brilliant Answers — Art That Calms, el nuevo álbum de Lidomar.\n\n¿Por qué el arte? Michelangelo, Monet, Beethoven, Hokusai y otros maestros '
           'responden la pregunta más antigua en 24 canciones de folk acústico, cantadas en inglés, de la piedra en bruto al último amanecer.\n\nEscúchalo en el sitio, con el Cuaderno de la Obra abierto:')
COMP_DE = ('Brilliant Answers — Art That Calms, das neue Album von Lidomar, ist da.\n\nWarum Kunst? Michelangelo, Monet, Beethoven, Hokusai und andere Meister '
           'beantworten die älteste Frage in 24 Akustik-Folk-Liedern, auf Englisch gesungen, vom rohen Stein bis zum letzten Morgengrauen.\n\nHör es auf der Website, mit dem Werkheft offen:')
ALB_ES = ('¿Por qué la música, por qué la pintura, por qué la escultura? Este álbum pregunta a los grandes artistas y escucha lo que respondieron. '
          'Michelangelo dice que el gigante ya estaba en la piedra. Monet dice que olvidemos el nombre de las cosas y veamos el color. Beethoven no piensa en el violín '
          'cuando habla el espíritu. Hitchcock corta las partes aburridas. Hokusai, a los setenta y cinco, todavía se siente un aprendiz. Nise da Silveira cambia el electrochoque por la pintura.\n\n'
          'Son 24 canciones de folk acústico, cantadas en inglés, con guitarra, piano y cuerdas. En cada canción, la historia se vuelve pregunta y la pregunta se vuelve respuesta. '
          'Cuatro notas atraviesan el álbum sin resolver hasta el amanecer final.\n\n'
          'La idea: el arte nos calma porque enseña a quitar lo que sobra, a darle tiempo al tiempo, a ver de verdad, a ser sincero y a pasarlo adelante. '
          'Y esa calma no es anestesia: es la paz de quien ha visto.')
ALB_DE = ('Warum Musik, warum Malerei, warum Bildhauerei? Dieses Album fragt die großen Künstler und hört zu, was sie geantwortet haben. '
          'Michelangelo sagt, der Riese war schon im Stein. Monet sagt, man solle die Namen der Dinge vergessen und die Farbe sehen. Beethoven denkt nicht an die Geige, '
          'wenn der Geist spricht. Hitchcock schneidet die langweiligen Stellen heraus. Hokusai fühlt sich mit fünfundsiebzig noch als Schüler. Nise da Silveira ersetzt den Elektroschock durch Farbe.\n\n'
          '24 Akustik-Folk-Lieder, auf Englisch gesungen, mit Gitarre, Klavier und Streichern. In jedem Lied wird die Geschichte zur Frage und die Frage zur Antwort. '
          'Vier Töne durchziehen das Album ungelöst bis zum letzten Morgengrauen.\n\n'
          'Die Idee: Kunst beruhigt uns, weil sie lehrt, das Überflüssige wegzunehmen, der Zeit ihre Zeit zu geben, wirklich zu sehen, aufrichtig zu sein und weiterzugeben. '
          'Und diese Ruhe ist keine Betäubung: Es ist der Frieden derer, die gesehen haben.')

alb = next((a for a in D['albuns'] if a['slug'] == 'brilliant-answers'), None)
velho = {int(f['n']): f for f in (alb or {}).get('faixas', [])}
fx = []
for n in range(1, 25):
    f = {'n': n, 'title': FX[n]['titulo'], 'dur': FX[n]['dur'], 'desc': RG['faixas'][n - 1]['desc']}
    for k in ('audio', 'seg', 'of', 'pv', 'completa', 'antecipada', 'sync'):
        if k in velho.get(n, {}): f[k] = velho[n][k]
    fx.append(f)
novo = {'slug': 'brilliant-answers', 'titulo': 'Brilliant Answers', 'sub': 'Art That Calms', 'coletanea': None, 'num': None, 'ano': '2026',
        'status': 'publicado', 'lanca': LANCA, 'destaqueDias': dias, 'lingua': 'en', 'gemeo': 'respostas-geniais', 'duracao': 'PT94M36S',
        'desc': ALB_PT, 'compartilhar': COMP_PT,
        'links': [['Suno', 'https://suno.com/s/Cw8NgQXOZbMCw5lk', 'suno']] + RG['links'],
        'capa': 'img/capas/brilliant-answers', 'faixas': fx, 'qtd': 24, 'cores': RG['cores'], 'rotulo': 'Álbum', 'ordem': 20.5,
        'cadPdf': 'cadernos/brilliant-answers.pdf?v=1', 'folhear': 'cadernos/folhear/brilliant-answers/',
        'livroDe': 'respostas-geniais',
        'seo': {'t': 'Brilliant Answers — Art That Calms · an album by Lidomar',
                'd': 'Why art? Michelangelo, Monet, Beethoven, Hokusai and other masters answer in 24 acoustic folk songs sung in English. With the Notebook of the Work.',
                'g': ['Acoustic folk'], 'og': 'img/og/brilliant-answers.jpg'}}
if alb:
    D['albuns'][D['albuns'].index(alb)] = novo
else:
    D['albuns'].insert(D['albuns'].index(RG) + 1, novo)
RG['gemeo'] = 'brilliant-answers'

# bio (4 idiomas), logo depois do parágrafo que cita Respostas Geniais
BIO = {'pt': 'No mesmo dezembro de 2026, Respostas Geniais ganhou um gêmeo em inglês, Brilliant Answers — Art That Calms: as mesmas 24 canções, com as letras recriadas em inglês.',
       'en': 'That same December 2026, Respostas Geniais gained an English twin, Brilliant Answers — Art That Calms: the same 24 songs, with the lyrics written anew in English.',
       'es': 'En ese mismo diciembre de 2026, Respostas Geniais ganó un gemelo en inglés, Brilliant Answers — Art That Calms: las mismas 24 canciones, con las letras recreadas en inglés.',
       'de': 'Im selben Dezember 2026 bekam Respostas Geniais einen englischen Zwilling, Brilliant Answers — Art That Calms: dieselben 24 Lieder, mit neu auf Englisch geschriebenen Texten.'}
apos = next(i for i, p in enumerate(D['artista']['bio']) if 'Respostas Geniais' in p)
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') != 'brilliant-answers'] + [{'album': 'brilliant-answers', 'apos': apos, 'p': BIO}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

# ---------------- traduções ----------------
# descritivos oficiais em inglês, pela chave em português das faixas do 35 (valem para o 35 e o 36 em inglês)
L = ['en', 'es', 'de']
upd = {'en': {'s': {RG['faixas'][n - 1]['desc']: DESC[n][1] for n in range(1, 25)}}}
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json')
J = json.load(open(pj, encoding='utf-8'))
J['en']['s'].update(upd['en']['s'])
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
p = os.path.join(RAIZ, 'i18n-fx-en.js')
t = open(p, encoding='utf-8').read()
obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1])
obj['s'].update(upd['en']['s'])
open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')

CT = [(ALB_PT, ALB_EN, ALB_ES, ALB_DE), (COMP_PT, COMP_EN, COMP_ES, COMP_DE)]
UI = [('Ler o livro (em português)', 'Read the book (in Portuguese)', 'Leer el libro (en portugués)', 'Das Buch lesen (auf Portugiesisch)'),
      ('Faixa gêmea em inglês', 'Twin track in English', 'Pista gemela en inglés', 'Zwillingstitel auf Englisch'),
      ('Faixa gêmea em português', 'Twin track in Portuguese', 'Pista gemela en portugués', 'Zwillingstitel auf Portugiesisch')]
p = os.path.join(RAIZ, 'i18n-extra.js')
t = open(p, encoding='utf-8').read()
t = re.sub(r'\n/\* Brilliant Answers · início \*/.*?/\* Brilliant Answers · fim \*/\n', '\n', t, flags=re.S)
bloco = ('\n/* Brilliant Answers · início */\n(() => {\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n'
         f'  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         '})();\n/* Brilliant Answers · fim */\n')
open(p, 'w', encoding='utf-8').write(t.rstrip('\n') + '\n' + bloco)
tot = sum(int(f['dur'].split(':')[0]) * 60 + int(f['dur'].split(':')[1]) for f in fx)
print('ok · destaque', dias, 'dias · total da lista', tot // 60, 'min', tot % 60, 's · atos', [a[0] for a in ATOS])
