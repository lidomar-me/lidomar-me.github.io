#!/usr/bin/env python3
"""Trincheiras e Armistício (álbum 32) · imagem de cada faixa (padrão do Eras e do Uruguay Campesino).

Uso: python3 tools/trincheiras/imagens.py <pasta com trincheiras-01.png … trincheiras-21.png>
- guarda os originais em img/faixas/orig/ e gera img/faixas/trincheiras-NN-{320,720,1200}.webp + -720.jpg (tela bloqueada);
- liga a imagem na faixa do álbum (imgBase/imgSz: player, tela bloqueada) e na faixa do Caderno (img + alt: (i) e página);
- texto alternativo "nome da faixa: cena", com a cena traduzida em i18n-fx-*.js e tools/i18n-fx-extra.json.
Nada mais muda. Rodar de novo é seguro."""
import json, os, shutil, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SLUG, BASE = 'trincheiras-e-armisticio', 'trincheiras'

CENA = {  # pt, en, es, de
 1: ('homem com uma caneca na janela, praça vazia e acordeão no banco', 'a man with a mug at the window, an empty square and an accordion on the bench', 'hombre con una taza en la ventana, plaza vacía y acordeón en el banco', 'ein Mann mit einem Becher am Fenster, ein leerer Platz und ein Akkordeon auf der Bank'),
 2: ('família no sofá diante do mapa vermelho na TV, mochila militar na porta', 'a family on the sofa facing a red map on the TV, a military backpack by the door', 'familia en el sofá frente al mapa rojo en la tele, mochila militar junto a la puerta', 'eine Familie auf dem Sofa vor der roten Landkarte im Fernsehen, ein Militärrucksack an der Tür'),
 3: ('dois homens frente a frente, separados por cerca de arame farpado no trigal', 'two men face to face, separated by a barbed-wire fence in a wheat field', 'dos hombres frente a frente, separados por un alambre de púas en el trigal', 'zwei Männer von Angesicht zu Angesicht, getrennt durch einen Stacheldrahtzaun im Weizenfeld'),
 4: ('homem assinando um papel numa mesa, rapazes esperando atrás', 'a man signing a paper at a desk, young men waiting behind him', 'hombre firmando un papel en una mesa, muchachos esperando detrás', 'ein Mann unterschreibt an einem Tisch ein Papier, junge Männer warten hinter ihm'),
 5: ('soldado apoiado na pá, na trincheira de lama, sob chuva', 'a soldier leaning on his shovel in a muddy trench, in the rain', 'soldado apoyado en la pala, en la trinchera de barro, bajo la lluvia', 'ein Soldat, auf seine Schaufel gestützt, im schlammigen Graben, im Regen'),
 6: ('duas crianças separadas por uma faixa no chão do quarto, a mãe na porta', 'two children separated by a line on the bedroom floor, their mother at the door', 'dos niños separados por una franja en el piso del cuarto, la madre en la puerta', 'zwei Kinder, getrennt durch einen Streifen auf dem Zimmerboden, die Mutter in der Tür'),
 7: ('três irmãos em volta de papéis na mesa, espingarda e retratos na parede', 'three siblings around papers on a table, a shotgun and portraits on the wall', 'tres hermanos alrededor de papeles en la mesa, escopeta y retratos en la pared', 'drei Geschwister um Papiere auf dem Tisch, eine Flinte und Porträts an der Wand'),
 8: ('família grande à mesa do almoço, olhares tensos', 'a large family at the lunch table, tense glances', 'familia numerosa en la mesa del almuerzo, miradas tensas', 'eine große Familie am Mittagstisch, angespannte Blicke'),
 9: ('mulher segurando as mãos de dois homens que discutem no quintal', 'a woman holding the hands of two men arguing in the yard', 'mujer sosteniendo las manos de dos hombres que discuten en el patio', 'eine Frau hält die Hände zweier Männer, die im Hof streiten'),
 10: ('homem de crachá com um café no meio do escritório agitado', 'a man with a badge and a coffee in the middle of a busy office', 'hombre con credencial y un café en medio de la oficina agitada', 'ein Mann mit Ausweis und einem Kaffee mitten im hektischen Büro'),
 11: ('homem olhando pelo vidro a cadeira vazia iluminada de outra sala', 'a man looking through the glass at the empty, lit chair in another room', 'hombre mirando a través del vidrio la silla vacía iluminada de otra sala', 'ein Mann blickt durch das Glas auf den leeren, beleuchteten Stuhl in einem anderen Raum'),
 12: ('escritório de paredes de vidro, câmeras no teto, todos se vigiando', 'a glass-walled office, cameras on the ceiling, everyone watching one another', 'oficina de paredes de vidrio, cámaras en el techo, todos vigilándose', 'ein Büro mit Glaswänden, Kameras an der Decke, alle beobachten einander'),
 13: ('homem sozinho à noite no escritório, olhando um quadro em branco', 'a man alone at night in the office, looking at a blank frame', 'hombre solo de noche en la oficina, mirando un cuadro en blanco', 'ein Mann allein nachts im Büro, der auf einen leeren Rahmen blickt'),
 14: ('homem encarando o próprio reflexo no espelho do banheiro', 'a man staring at his own reflection in the bathroom mirror', 'hombre mirando fijamente su propio reflejo en el espejo del baño', 'ein Mann starrt sein eigenes Spiegelbild im Badezimmerspiegel an'),
 15: ('homem rasgando um desenho à luz de uma luminária, papéis amassados no chão', 'a man tearing up a drawing by lamplight, crumpled papers on the floor', 'hombre rompiendo un dibujo a la luz de una lámpara, papeles arrugados en el piso', 'ein Mann zerreißt im Licht einer Lampe eine Zeichnung, zerknüllte Papiere am Boden'),
 16: ('homem dirigindo à noite na chuva, placa de retorno na estrada', 'a man driving at night in the rain, a U-turn sign on the road', 'hombre manejando de noche bajo la lluvia, cartel de retorno en la ruta', 'ein Mann fährt nachts im Regen, ein Wendeschild an der Straße'),
 17: ('homem sentado no chão, segurando a foto de quando era menino', 'a man sitting on the floor, holding a photo of himself as a boy', 'hombre sentado en el piso, sosteniendo la foto de cuando era niño', 'ein Mann sitzt am Boden und hält ein Foto von sich als Junge'),
 18: ('dois homens no portão, um estende a mão ao outro, luz dourada', 'two men at the gate, one holding out his hand to the other, golden light', 'dos hombres en el portón, uno le tiende la mano al otro, luz dorada', 'zwei Männer am Tor, einer reicht dem anderen die Hand, goldenes Licht'),
 19: ('homem ajoelhado na grama abre os braços a uma criança que corre, capacete largado no banco', 'a man kneeling on the grass opens his arms to a running child, a helmet left on the bench', 'hombre arrodillado en el pasto abre los brazos a un niño que corre, casco abandonado en el banco', 'ein Mann kniet im Gras und öffnet die Arme für ein laufendes Kind, ein Helm liegt auf der Bank'),
 20: ('casal caminhando num campo florido, famílias ao fundo, cerca de arame caída', 'a couple walking through a field in bloom, families in the background, a fallen wire fence', 'pareja caminando por un campo florido, familias al fondo, alambrado caído', 'ein Paar spaziert über ein blühendes Feld, Familien im Hintergrund, ein umgestürzter Drahtzaun'),
 21: ('o homem abraça a família no portão ao pôr do sol, com a flor da capa no jardim', 'the man hugs his family at the gate at sunset, with the flower from the cover in the garden', 'el hombre abraza a su familia en el portón al atardecer, con la flor de la portada en el jardín', 'der Mann umarmt seine Familie am Tor bei Sonnenuntergang, mit der Blume vom Cover im Garten'),
}

SRC = sys.argv[1]
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
A = next(a for a in D['albuns'] if a['slug'] == SLUG); C = D['cadernos'][BASE]
os.makedirs(os.path.join(RAIZ, 'img/faixas/orig'), exist_ok=True)
falta = []
for t in A['faixas']:
    n = t['n']; src = os.path.join(SRC, f'trincheiras-{n:02d}.png')
    if not os.path.exists(src): falta.append(n); continue
    im = Image.open(src); assert im.width == im.height, (n, im.size)
    shutil.copy(src, os.path.join(RAIZ, f'img/faixas/orig/trincheiras-{n:02d}.png'))
    im = im.convert('RGB'); base = f'img/faixas/trincheiras-{n:02d}'
    for z in (320, 720, 1200):
        (im if im.width == z else im.resize((min(z, im.width),) * 2, Image.LANCZOS)).save(os.path.join(RAIZ, f'{base}-{z}.webp'), quality=82, method=6)
    im.resize((720, 720), Image.LANCZOS).save(os.path.join(RAIZ, f'{base}-720.jpg'), quality=85, optimize=True, progressive=True)
    t.update({'imgBase': base, 'imgSz': [320, 720, 1200]})
    C['faixas'][str(n)].update({'img': base, 'alt': CENA[n][0]})
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')

pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json'); J = json.load(open(pj, encoding='utf-8'))
for i, lg in enumerate(['en', 'es', 'de']):
    novos = {CENA[n][0]: CENA[n][i + 1] for n in CENA}
    J[lg]['s'].update(novos)
    p = os.path.join(RAIZ, f'i18n-fx-{lg}.js'); t = open(p, encoding='utf-8').read()
    obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1]); obj['s'].update(novos)
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok ·', 21 - len(falta), 'imagens', '· faltam: ' + str(falta) if falta else '')
