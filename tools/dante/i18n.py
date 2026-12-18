#!/usr/bin/env python3
"""9 de Dante · traduções para inglês, espanhol e alemão (nomes, descritivos e fichas; textos da página do álbum).
Letras, frases de Dante (italiano e latim) e o Caderno da Obra não se traduzem. Em português, nada muda.

Uso: python3 tools/dante/i18n.py   (depois de tools/dante/dados.py)
Grava: tools/i18n-fx-extra.json, i18n-fx-en.js, i18n-fx-es.js, i18n-fx-de.js e o bloco "9 de Dante" em i18n-extra.js.
"""
import json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
C = D['cadernos']['dante']
A = next(a for a in D['albuns'] if a['slug'] == 'nove-de-dante')
F = {int(k): v for k, v in C['faixas'].items()}

# ---------------- nomes curtos (t): títulos, temas, partes ----------------
T = {
    '9 de Dante': ("Dante's Nine", 'Los nueve de Dante', 'Dantes Neun'),
    'O Primeiro Nove': ('The First Nine', 'El primer nueve', 'Die erste Neun'),
    'A Nona Hora': ('The Ninth Hour', 'La novena hora', 'Die neunte Stunde'),
    'Fogo Mudo': ('Silent Fire', 'Fuego mudo', 'Stummes Feuer'),
    'A Cidade Vazia': ('The Empty City', 'La ciudad vacía', 'Die leere Stadt'),
    'Brancos e Negros': ('Whites and Blacks', 'Blancos y Negros', 'Weiße und Schwarze'),
    'Sentença de Fogo': ('Sentence of Fire', 'Sentencia de fuego', 'Urteil des Feuers'),
    'O Pão Alheio': ("Another's Bread", 'El pan ajeno', 'Fremdes Brot'),
    'Com Honra ou Nunca': ('With Honor or Never', 'Con honra o nunca', 'Mit Ehre oder nie'),
    'A Floresta Escura': ('The Dark Wood', 'La selva oscura', 'Der dunkle Wald'),
    'A Porta do Abismo': ('The Gate of the Abyss', 'La puerta del abismo', 'Das Tor des Abgrunds'),
    'O Vento dos Amantes': ("The Lovers' Wind", 'El viento de los amantes', 'Der Wind der Liebenden'),
    'Rio de Sangue': ('River of Blood', 'Río de sangre', 'Fluss aus Blut'),
    'O Fundo de Gelo': ('The Floor of Ice', 'El fondo de hielo', 'Der Grund aus Eis'),
    'A Praia da Aurora': ('The Shore of Dawn', 'La playa de la aurora', 'Der Strand der Morgenröte'),
    'O Muro de Fogo': ('The Wall of Fire', 'El muro de fuego', 'Die Feuermauer'),
    'A Antiga Chama': ('The Ancient Flame', 'La antigua llama', 'Die alte Flamme'),
    'Os Nove Céus': ('The Nine Heavens', 'Los nueve cielos', 'Die neun Himmel'),
    'O Amor Que Move o Sol': ('The Love That Moves the Sun', 'El amor que mueve el sol', 'Die Liebe, die die Sonne bewegt'),
    'Beatriz aos nove anos': ('Beatrice at nine', 'Beatriz a los nueve años', 'Beatrice mit neun Jahren'),
    'O cumprimento na rua': ('The greeting in the street', 'El saludo en la calle', 'Der Gruß auf der Straße'),
    'A paixão calada e a dama-escudo': ('The silent passion and the screen lady', 'La pasión callada y la dama pantalla', 'Die verschwiegene Leidenschaft und die Schutzdame'),
    'A morte de Beatriz': ('The death of Beatrice', 'La muerte de Beatriz', 'Der Tod Beatrices'),
    'A guerra e a política': ('War and politics', 'La guerra y la política', 'Krieg und Politik'),
    'A condenação de 1302': ('The sentence of 1302', 'La condena de 1302', 'Die Verurteilung von 1302'),
    'A errância no exílio': ('Wandering in exile', 'El vagar del exilio', 'Wanderschaft im Exil'),
    'A recusa de 1315': ('The refusal of 1315', 'El rechazo de 1315', 'Die Weigerung von 1315'),
    'O meio do caminho, as três feras e Virgílio': ('Midway along the road, the three beasts and Virgil', 'La mitad del camino, las tres fieras y Virgilio', 'Die Mitte des Weges, die drei Tiere und Vergil'),
    'A porta do Inferno e Caronte': ('The gate of Hell and Charon', 'La puerta del Infierno y Caronte', 'Das Höllentor und Charon'),
    'Francesca e Paolo': ('Francesca and Paolo', 'Francesca y Paolo', 'Francesca und Paolo'),
    'Os violentos e Brunetto Latini': ('The violent and Brunetto Latini', 'Los violentos y Brunetto Latini', 'Die Gewalttätigen und Brunetto Latini'),
    'O nono círculo, Lúcifer e a saída': ('The ninth circle, Lucifer and the way out', 'El noveno círculo, Lucifer y la salida', 'Der neunte Kreis, Luzifer und der Ausweg'),
    'O Purgatório ao amanhecer': ('Purgatory at dawn', 'El Purgatorio al amanecer', 'Das Fegefeuer im Morgengrauen'),
    'As sete letras, o muro e a coroa': ('The seven letters, the wall and the crown', 'Las siete letras, el muro y la corona', 'Die sieben Buchstaben, die Mauer und die Krone'),
    'O reencontro com Beatriz no Éden': ('Meeting Beatrice again in Eden', 'El reencuentro con Beatriz en el Edén', 'Das Wiedersehen mit Beatrice im Garten Eden'),
    'A subida pelos nove céus': ('The ascent through the nine heavens', 'La subida por los nueve cielos', 'Der Aufstieg durch die neun Himmel'),
    'A rosa e a visão final': ('The rose and the final vision', 'La rosa y la visión final', 'Die Rose und die letzte Vision'),
    'A Vida': ('The Life', 'La vida', 'Das Leben'), 'O Amor': ('Love', 'El amor', 'Die Liebe'),
    'A Guerra e o Exílio': ('War and Exile', 'La guerra y el exilio', 'Krieg und Exil'), 'A Viagem': ('The Journey', 'El viaje', 'Die Reise'),
    'Inferno': ('Inferno', 'Infierno', 'Inferno'), 'Purgatório': ('Purgatory', 'Purgatorio', 'Fegefeuer'), 'Paraíso': ('Paradise', 'Paraíso', 'Paradies'),
}

# ---------------- abertura e clima (cada parte da ficha) ----------------
ABERT = {
    'bandolim solo, motivo de nove notas': ('solo mandolin, nine-note motif', 'mandolina sola, motivo de nueve notas', 'Mandoline solo, Neun-Ton-Motiv'),
    'bandolim solo, lento, em trêmulo': ('solo mandolin, slow, in tremolo', 'mandolina sola, lenta, en trémolo', 'Mandoline solo, langsam, im Tremolo'),
    'bandolim solo, prelúdio estendido': ('solo mandolin, extended prelude', 'mandolina sola, preludio extendido', 'Mandoline solo, ausgedehntes Präludium'),
    'bandolim solo, grave e lento': ('solo mandolin, low and slow', 'mandolina sola, grave y lenta', 'Mandoline solo, tief und langsam'),
    'bandolim solo, lento e gelado': ('solo mandolin, slow and icy', 'mandolina sola, lenta y helada', 'Mandoline solo, langsam und eisig'),
    'bandolim solo, brilhante': ('solo mandolin, bright', 'mandolina sola, brillante', 'Mandoline solo, strahlend'),
    'bandolim solo; a harpa entra': ('solo mandolin; the harp comes in', 'mandolina sola; entra el arpa', 'Mandoline solo; die Harfe setzt ein'),
}
CLIMA = {
    'folk-rock medieval, narrativo e místico': ('medieval folk-rock, narrative and mystical', 'folk-rock medieval, narrativo y místico', 'mittelalterlicher Folk-Rock, erzählend und mystisch'),
    'luminoso, tom maior': ('luminous, major key', 'luminoso, tono mayor', 'leuchtend, Dur'),
    'pulso de pizzica, contido e ardente': ('pizzica pulse, restrained and burning', 'pulso de pizzica, contenido y ardiente', 'Pizzica-Puls, verhalten und glühend'),
    'lamento lento e despojado': ('slow, bare lament', 'lamento lento y despojado', 'langsame, schlichte Klage'),
    'marcial, tambores e metais graves': ('martial, drums and low brass', 'marcial, tambores y metales graves', 'martialisch, Trommeln und tiefes Blech'),
    'suspense, sino ao longe': ('suspense, a distant bell', 'suspenso, campana a lo lejos', 'Spannung, eine ferne Glocke'),
    'canção de estrada, com ghironda': ('road song, with hurdy-gurdy', 'canción de camino, con zanfoña', 'Wanderlied, mit Drehleier'),
    'solene, hino firme': ('solemn, a steady hymn', 'solemne, himno firme', 'feierlich, ein fester Hymnus'),
    'épico tenso, de caça': ('tense epic, like a hunt', 'épico tenso, de cacería', 'angespanntes Epos, wie eine Jagd'),
    'lento, cavernoso, coro grave': ('slow, cavernous, low choir', 'lento, cavernoso, coro grave', 'langsam, höhlenartig, tiefer Chor'),
    'redemoinho, fiddle girando': ('whirlwind, spinning fiddle', 'remolino, fiddle girando', 'Wirbelwind, kreisende Fiddle'),
    'pesado, eco da faixa 5': ('heavy, an echo of track 5', 'pesado, eco de la pista 5', 'schwer, Echo von Titel 5'),
    'gelado; vira para tom maior no fim': ('icy; turns to a major key at the end', 'helado; pasa a tono mayor al final', 'eisig; wendet sich am Ende nach Dur'),
    'amanhecer, mar e pássaros': ('dawn, sea and birds', 'amanecer, mar y pájaros', 'Morgengrauen, Meer und Vögel'),
    'subida de peregrino, cor de fogo no meio': ("a pilgrim's climb, the color of fire in the middle", 'subida de peregrino, color de fuego en el medio', 'Aufstieg eines Pilgers, Feuerfarbe in der Mitte'),
    'terno e contido': ('tender and restrained', 'tierno y contenido', 'zärtlich und verhalten'),
    'radiante, êxtase': ('radiant, ecstasy', 'radiante, éxtasis', 'strahlend, Ekstase'),
    'sereno e grandioso': ('serene and grand', 'sereno y grandioso', 'heiter und erhaben'),
}

# ---------------- descritivos (tema) e frases de Dante (funcao), na ordem das faixas ----------------
DESCR = [
    ("In 1274, at a May feast in Florence, Dante, almost nine years old, saw Beatrice dressed in red. There was no word and no touch, only the look. That is where the seed of everything was planted, and nine became the sacred number of his life.",
     "En 1274, en una fiesta de mayo en Florencia, Dante, con casi nueve años, vio a Beatriz vestida de rojo. No hubo palabra ni roce, solo la mirada. Allí se plantó la semilla de todo, y el nueve se volvió el número sagrado de su vida.",
     "1274, bei einem Maifest in Florenz, sah der fast neunjährige Dante Beatrice in einem roten Kleid. Es gab kein Wort und keine Berührung, nur den Blick. Dort wurde der Same von allem gelegt, und die Neun wurde zur heiligen Zahl seines Lebens."),
    ("Nine years later, Beatrice passed by in white on a street in Florence and greeted him. It was the ninth hour of the day. In Italian, greeting and salvation are almost the same word, and Dante called that greeting the height of happiness.",
     "Nueve años después, Beatriz pasó de blanco por una calle de Florencia y lo saludó. Era la novena hora del día. En italiano, saludo y salvación casi se confunden, y Dante llamó a aquel saludo el colmo de la felicidad.",
     "Neun Jahre später ging Beatrice in Weiß durch eine Straße in Florenz und grüßte ihn. Es war die neunte Stunde des Tages. Im Italienischen liegen Gruß und Heil fast beieinander, und Dante nannte diesen Gruß das höchste Glück."),
    ("To hide his love, Dante pretended to love another woman, the screen lady. The city talked, and Beatrice refused him her greeting. Each married someone else, and the passion went on in silence, burning without smoke.",
     "Para esconder su amor, Dante fingió amar a otra mujer, la dama pantalla. La ciudad habló, y Beatriz le negó el saludo. Cada uno se casó con otra persona, y la pasión siguió callada, ardiendo sin hacer humo.",
     "Um seine Liebe zu verbergen, gab Dante vor, eine andere Frau zu lieben, die Schutzdame. Die Stadt redete, und Beatrice verweigerte ihm den Gruß. Jeder heiratete einen anderen Menschen, und die Leidenschaft brannte schweigend weiter, ohne Rauch."),
    ("In 1290, Beatrice died at twenty-four, and Dante saw the number nine even in the day, the month and the year of her death. He wrote the Vita Nuova and promised not to speak of her again until he could say of her what had never been said of any woman.",
     "En 1290, Beatriz murió a los veinticuatro años, y Dante vio el nueve hasta en el día, el mes y el año de su muerte. Escribió la Vida Nueva y prometió no hablar más de ella hasta saber decir lo que nunca se dijo de mujer alguna.",
     "1290 starb Beatrice mit vierundzwanzig Jahren, und Dante sah die Neun sogar im Tag, im Monat und im Jahr ihres Todes. Er schrieb die Vita Nova und versprach, nicht mehr von ihr zu sprechen, bis er über sie sagen könne, was noch nie über eine Frau gesagt worden war."),
    ("Dante fought on horseback at Campaldino and became a prior of Florence, a city split between White and Black Guelphs. As prior, he signed the exile of his best friend, the poet Guido Cavalcanti. Two years later, the blade turned against him.",
     "Dante luchó a caballo en Campaldino y llegó a prior de Florencia, dividida entre güelfos Blancos y Negros. Como prior, firmó el exilio de su mejor amigo, el poeta Guido Cavalcanti. Dos años después, la espada se volvió contra él.",
     "Dante kämpfte zu Pferd bei Campaldino und wurde Prior von Florenz, das zwischen weißen und schwarzen Guelfen gespalten war. Als Prior unterzeichnete er die Verbannung seines besten Freundes, des Dichters Guido Cavalcanti. Zwei Jahre später wandte sich die Klinge gegen ihn."),
    ("In 1302, while Dante was on a mission in Rome, his rivals took Florence. He was condemned without a defense and, if he returned, would be burned alive. But one born in embers does not fear the stake: he only loses his home.",
     "En 1302, mientras Dante estaba en misión en Roma, sus rivales tomaron Florencia. Fue condenado sin defensa y, si volvía, sería quemado vivo. Pero quien ya nació en brasa no teme a la hoguera: solo pierde la casa.",
     "1302, während Dante in Rom auf Gesandtschaft war, übernahmen seine Gegner Florenz. Er wurde ohne Verteidigung verurteilt und sollte, falls er zurückkehrte, lebendig verbrannt werden. Doch wer schon in Glut geboren ist, fürchtet den Scheiterhaufen nicht: Er verliert nur sein Zuhause."),
    ("In exile, Dante went from court to court across northern Italy. In the Paradiso he would write that other people's bread tastes of salt and that the stairs of another's house are hard to climb. On the road, the seed sprouted in Florentine: the Comedy had begun.",
     "En el exilio, Dante fue de corte en corte por el norte de Italia. En el Paraíso escribiría que el pan ajeno sabe a sal y que es dura la escalera de la casa ajena. En el camino, la semilla brotó en florentino: comenzaba la Comedia.",
     "Im Exil zog Dante von Hof zu Hof durch Norditalien. Im Paradies schrieb er später, dass fremdes Brot nach Salz schmeckt und die Treppe eines fremden Hauses schwer zu steigen ist. Unterwegs keimte der Same auf Florentinisch: Die Komödie begann."),
    ("In 1315, Florence offered Dante a pardon in exchange for a fine and public penance, with a candle and a paper mitre. He refused: he would not return without honor, because the sun and the stars shine everywhere. He never saw the city again.",
     "En 1315, Florencia le ofreció el perdón a Dante a cambio de una multa y penitencia pública, con vela y mitra de papel. Él se negó: sin honra no volvería, porque el sol y las estrellas brillan en todas partes. Nunca más vio la ciudad.",
     "1315 bot Florenz Dante die Begnadigung gegen eine Geldbuße und öffentliche Buße an, mit Kerze und Papiermitra. Er lehnte ab: Ohne Ehre würde er nicht zurückkehren, denn Sonne und Sterne leuchten überall. Er sah die Stadt nie wieder."),
    ("Midway along the road of life, Dante gets lost in a dark wood. Three beasts drive him back, until Virgil appears, sent by Beatrice. The track closes the first half, and the ninth note of the motif finally sounds in the distance.",
     "A mitad del camino de la vida, Dante se pierde en una selva oscura. Tres fieras lo empujan hacia atrás, hasta que surge Virgilio, enviado por Beatriz. La pista cierra la primera mitad, y la novena nota del motivo, por fin, suena a lo lejos.",
     "In der Mitte des Lebensweges verirrt sich Dante in einem dunklen Wald. Drei Tiere treiben ihn zurück, bis Vergil erscheint, von Beatrice gesandt. Der Titel schließt die erste Hälfte, und die neunte Note des Motivs erklingt endlich in der Ferne."),
    ("Above the gate of Hell, the dark letters order all hope to be abandoned. At the entrance run those who never chose a side, rejected by heaven and by fire. Dante chose a side, and paid for it with exile.",
     "Sobre la puerta del Infierno, las letras oscuras mandan abandonar toda esperanza. En la entrada corren los que nunca eligieron un bando, rechazados por el cielo y por el fuego. Dante eligió un bando, y lo pagó con el exilio.",
     "Über dem Tor der Hölle befehlen die dunklen Buchstaben, alle Hoffnung fahren zu lassen. Am Eingang laufen jene, die nie Partei ergriffen haben, vom Himmel und vom Feuer verstoßen. Dante ergriff Partei und bezahlte dafür mit dem Exil."),
    ("In the second circle, Francesca and Paolo whirl in an endless wind, condemned for a kiss born from reading about Lancelot. Dante, who kept his love silent, faints from pity. The same fire, another wind: she became a storm, Beatrice became a path.",
     "En el segundo círculo, Francesca y Paolo giran en un viento sin fin, condenados por un beso nacido de la lectura de Lanzarote. Dante, que calló su amor, se desmaya de pena. El mismo fuego, otro viento: ella se volvió tempestad, Beatriz se volvió camino.",
     "Im zweiten Kreis kreisen Francesca und Paolo in einem endlosen Wind, verdammt für einen Kuss, der beim Lesen von Lancelot entstand. Dante, der seine Liebe verschwieg, fällt vor Mitleid in Ohnmacht. Dasselbe Feuer, ein anderer Wind: Sie wurde Sturm, Beatrice wurde Weg."),
    ("In the seventh circle, the violent boil in a river of blood, and Dante remembers that he too was a horseman. Under the rain of fire, he meets his teacher Brunetto Latini again, who tells him to follow his own star to a glorious port.",
     "En el séptimo círculo, los violentos hierven en un río de sangre, y Dante recuerda que él también fue caballero. Bajo la lluvia de fuego, reencuentra a su maestro Brunetto Latini, que le dice que siga su propia estrella hasta un puerto glorioso.",
     "Im siebten Kreis kochen die Gewalttätigen in einem Fluss aus Blut, und Dante erinnert sich, dass auch er ein Reiter war. Unter dem Feuerregen trifft er seinen Lehrer Brunetto Latini wieder, der ihm rät, seinem eigenen Stern bis zu einem ruhmreichen Hafen zu folgen."),
    ("The bottom of Hell is not fire, it is ice: the ninth circle, of the traitors, the place farthest from love. Dante climbs down holding on to Lucifer, the world turns upside down, and he comes out to see the stars again.",
     "El fondo del Infierno no es fuego, es hielo: el noveno círculo, de los traidores, el lugar más lejano del amor. Dante desciende agarrado a Lucifer, el mundo se pone de cabeza, y él sale a volver a ver las estrellas.",
     "Der Grund der Hölle ist kein Feuer, sondern Eis: der neunte Kreis, der Verräter, der Ort, der am weitesten von der Liebe entfernt ist. Dante steigt an Luzifer geklammert hinab, die Welt kehrt sich um, und er tritt hinaus, um die Sterne wiederzusehen."),
    ("At dawn, on the shore of Purgatory, Virgil washes Dante's face with dew and girds him with a reed that grows back when pulled out. An angel brings souls singing, and a musician friend sings a verse by the poet himself.",
     "Al amanecer, en la playa del Purgatorio, Virgilio le lava a Dante el rostro con rocío y lo ciñe con un junco que vuelve a brotar cuando lo arrancan. Un ángel trae almas cantando, y un amigo músico canta un verso del propio poeta.",
     "Im Morgengrauen, am Strand des Fegefeuers, wäscht Vergil Dantes Gesicht mit Tau und gürtet ihn mit einer Binse, die nachwächst, wenn man sie ausreißt. Ein Engel bringt singende Seelen, und ein befreundeter Musiker singt einen Vers des Dichters selbst."),
    ("Seven letters on the forehead, one for each sin, erased at each terrace of the mountain. At the top, a wall of fire: Dante only crosses it when he hears Beatrice's name. Virgil says goodbye and declares him free, and the mitre of shame becomes a crown.",
     "Siete letras en la frente, una por pecado, borradas en cada cornisa de la montaña. En lo alto, un muro de fuego: Dante solo lo atraviesa al oír el nombre de Beatriz. Virgilio se despide y lo declara libre, y la mitra de la vergüenza se vuelve corona.",
     "Sieben Buchstaben auf der Stirn, einer für jede Sünde, auf jeder Stufe des Berges getilgt. Oben eine Mauer aus Feuer: Dante durchschreitet sie erst, als er Beatrices Namen hört. Vergil verabschiedet sich und erklärt ihn für frei, und die Mitra der Schande wird zur Krone."),
    ("In Eden, Beatrice returns in a white veil, a green mantle and a dress the color of flame. Dante recognizes the signs of the ancient flame and turns to Virgil, who is already gone. It is the only time in the whole poem that she says his name.",
     "En el Edén, Beatriz vuelve con velo blanco, manto verde y vestido color de llama. Dante reconoce las señales de la antigua llama y se vuelve hacia Virgilio, que ya se fue. Es la única vez en todo el poema que ella dice su nombre.",
     "Im Garten Eden kehrt Beatrice zurück, mit weißem Schleier, grünem Mantel und einem Kleid in der Farbe der Flamme. Dante erkennt die Zeichen der alten Flamme und wendet sich zu Vergil, der schon gegangen ist. Es ist das einzige Mal im ganzen Gedicht, dass sie seinen Namen sagt."),
    ("Guided by Beatrice's eyes, Dante climbs the nine heavens: the cross of Mars, the eagle of Jupiter, the golden ladder of Saturn. From up there, Florence is a speck of dust. The promise of the first track is kept, step by step.",
     "Guiado por los ojos de Beatriz, Dante sube los nueve cielos: la cruz de Marte, el águila de Júpiter, la escalera de oro de Saturno. Desde allá arriba, Florencia es un grano de polvo. La promesa de la primera pista se cumple, peldaño a peldaño.",
     "Von Beatrices Augen geführt, steigt Dante durch die neun Himmel: das Kreuz des Mars, der Adler des Jupiter, die goldene Leiter des Saturn. Von dort oben ist Florenz ein Staubkorn. Das Versprechen des ersten Titels erfüllt sich, Stufe um Stufe."),
    ("In the white rose of the blessed, Beatrice smiles one last time and returns to her place. Dante sees three circles of light, three times three, and words fail him. What remains is the love that moves the sun and the other stars, and the ninth note fades into silence.",
     "En la rosa blanca de los bienaventurados, Beatriz sonríe por última vez y vuelve a su lugar. Dante ve tres círculos de luz, tres veces tres, y las palabras le faltan. Queda el amor que mueve el sol y las demás estrellas, y la novena nota se apaga en silencio.",
     "In der weißen Rose der Seligen lächelt Beatrice ein letztes Mal und kehrt an ihren Platz zurück. Dante sieht drei Lichtkreise, dreimal drei, und die Worte versagen ihm. Es bleibt die Liebe, die die Sonne und die anderen Sterne bewegt, und die neunte Note verklingt in Stille."),
]
# (tradução da frase, fonte) por faixa; a frase original fica em italiano ou latim
FRASES = [
    (('Thus begins the new life', 'Vita Nova'), ('Comienza la vida nueva', 'Vida Nueva'), ('Es beginnt das neue Leben', 'Vita Nova')),
    (('Hello; to be saved (Beatrice’s voice)', 'Latin greeting'), ('Hola; estar salvo (voz de Beatriz)', 'saludo latino'), ('Hallo; gerettet sein (Beatrices Stimme)', 'lateinischer Gruß')),
    (('Love, which absolves no one beloved from loving', 'Inferno V'), ('El amor, que a ningún amado amar perdona', 'Infierno V'), ('Die Liebe, die keinen Geliebten vom Lieben freispricht', 'Inferno V')),
    (('How lonely sits the city', 'Lamentations 1:1, quoted in the Vita Nova'), ('Cómo está sola la ciudad', 'Lamentaciones 1:1, citada en la Vida Nueva'), ('Wie einsam liegt die Stadt', 'Klagelieder 1,1, zitiert in der Vita Nova')),
    (('Ah, enslaved Italy, inn of sorrow', 'Purgatorio VI'), ('Ay, Italia esclava, albergue de dolor', 'Purgatorio VI'), ('Ach, versklavtes Italien, Herberge des Schmerzes', 'Purgatorio VI')),
    (('Let him be burned by fire until he dies', 'Sentence of March 1302'), ('Que sea quemado por el fuego hasta morir', 'Sentencia de marzo de 1302'), ('Er werde mit Feuer verbrannt, bis er stirbt', 'Urteil vom März 1302')),
    (("How salty another's bread tastes", 'Paradiso XVII'), ('Cómo sabe a sal el pan ajeno', 'Paraíso XVII'), ('Wie salzig fremdes Brot schmeckt', 'Paradiso XVII')),
    (('Can I not gaze upon the sun and the stars anywhere?', 'Letter of refusal, 1315'), ('¿No podré contemplar el sol y las estrellas en cualquier lugar?', 'Carta del rechazo, 1315'), ('Kann ich nicht überall die Sonne und die Sterne betrachten?', 'Brief der Weigerung, 1315')),
    (('Midway along the road of our life · Love moved me, and it is love that makes me speak', 'Inferno I and II'), ('En medio del camino de nuestra vida · El amor me movió, y es él quien me hace hablar', 'Infierno I y II'), ('In der Mitte des Weges unseres Lebens · Die Liebe hat mich bewegt, und sie lässt mich sprechen', 'Inferno I und II')),
    (('Abandon all hope, you who enter', 'Inferno III'), ('Abandonad toda esperanza, vosotros que entráis', 'Infierno III'), ('Lasst alle Hoffnung fahren, die ihr eintretet', 'Inferno III')),
    (('There is no greater sorrow than to recall the happy time', 'Inferno V'), ('No hay mayor dolor que recordar el tiempo feliz', 'Infierno V'), ('Es gibt keinen größeren Schmerz, als sich der glücklichen Zeit zu erinnern', 'Inferno V')),
    (('If you follow your star, you cannot fail to reach a glorious port', 'Inferno XV'), ('Si sigues tu estrella, no puedes dejar de llegar a un puerto glorioso', 'Infierno XV'), ('Wenn du deinem Stern folgst, kannst du den ruhmreichen Hafen nicht verfehlen', 'Inferno XV')),
    (('And from there we came out to see the stars again', 'Inferno XXXIV'), ('Y de allí salimos a volver a ver las estrellas', 'Infierno XXXIV'), ('Und von dort traten wir hinaus, die Sterne wiederzusehen', 'Inferno XXXIV')),
    (('When Israel went out of Egypt', 'Psalm 114, sung in Purgatorio II'), ('Cuando Israel salió de Egipto', 'Salmo 114, cantado en el Purgatorio II'), ('Als Israel aus Ägypten zog', 'Psalm 114, gesungen in Purgatorio II')),
    (('Between Beatrice and you stands this wall', 'Purgatorio XXVII'), ('Entre Beatriz y tú está este muro', 'Purgatorio XXVII'), ('Zwischen Beatrice und dir steht diese Mauer', 'Purgatorio XXVII')),
    (('Look well! I am, I am indeed Beatrice.', 'Purgatorio XXX'), ('¡Mira bien! Soy yo, soy yo misma, Beatriz.', 'Purgatorio XXX'), ('Sieh genau hin! Ich bin es, ich bin es wirklich, Beatrice.', 'Purgatorio XXX')),
    (('The little threshing floor that makes us so fierce', 'Paradiso XXII'), ('La pequeña era que nos hace tan feroces', 'Paraíso XXII'), ('Die kleine Tenne, die uns so grimmig macht', 'Paradiso XXII')),
    (('The love that moves the sun and the other stars', 'Paradiso XXXIII, last line'), ('El amor que mueve el sol y las demás estrellas', 'Paraíso XXXIII, último verso'), ('Die Liebe, die die Sonne und die anderen Sterne bewegt', 'Paradiso XXXIII, letzter Vers')),
]
ROT_FRASE = ('Dante’s words', 'La frase de Dante', 'Dantes Worte')

# ---------------- textos da página do álbum (CT, chave = português) ----------------
ALB_DESC = (
    "At nine years old, at a feast in Florence, a boy saw a girl dressed in red. Nine years later, she greeted him in the street, and he called it salvation. She died young. He was a soldier, governed the city, was condemned to the stake and spent the rest of his life in exile. Far from home, he wrote the Divine Comedy to say of her what had never been said of any woman.\n\n"
    "These are 18 songs of Italian medieval folk, with mandolin, tamburello and hurdy-gurdy. The first half tells the life of Dante Alighieri, from childhood to exile. The second makes the journey of the poem, from the icy Inferno to the Paradise of the nine heavens, up to the reunion with Beatrice. Nine notes run through the album: they stop at the eighth during the exile and are only completed when she returns.\n\n"
    "The thesis: fire does not burn one who is already flame. The love that wounds is the same one that moves the sun and the other stars.",
    "A los nueve años, en una fiesta en Florencia, un niño vio a una niña vestida de rojo. Nueve años después, ella lo saludó en la calle, y él lo llamó salvación. Ella murió joven. Él fue soldado, gobernó la ciudad, fue condenado a la hoguera y pasó el resto de su vida en el exilio. Lejos de casa, escribió la Divina Comedia para decir de ella lo que nunca se dijo de mujer alguna.\n\n"
    "Son 18 canciones de folk medieval italiano, con mandolina, tamburello y zanfoña. La primera mitad cuenta la vida de Dante Alighieri, de la infancia al exilio. La segunda hace el viaje del poema, del Infierno de hielo al Paraíso de los nueve cielos, hasta el reencuentro con Beatriz. Nueve notas atraviesan el disco: se detienen en la octava durante el exilio y solo se completan cuando ella vuelve.\n\n"
    "La tesis: a quien ya es llama, el fuego no lo quema. El amor que hiere es el mismo que mueve el sol y las demás estrellas.",
    "Mit neun Jahren sah ein Junge bei einem Fest in Florenz ein Mädchen in einem roten Kleid. Neun Jahre später grüßte sie ihn auf der Straße, und er nannte das Heil. Sie starb jung. Er war Soldat, regierte die Stadt, wurde zum Scheiterhaufen verurteilt und verbrachte den Rest seines Lebens im Exil. Fern der Heimat schrieb er die Göttliche Komödie, um über sie zu sagen, was noch nie über eine Frau gesagt worden war.\n\n"
    "Es sind 18 Lieder italienischen Mittelalter-Folks, mit Mandoline, Tamburello und Drehleier. Die erste Hälfte erzählt das Leben Dante Alighieris, von der Kindheit bis zum Exil. Die zweite unternimmt die Reise des Gedichts, vom eisigen Inferno bis zum Paradies der neun Himmel, bis zum Wiedersehen mit Beatrice. Neun Töne ziehen sich durch das Album: Im Exil brechen sie beim achten ab und werden erst vollständig, als sie zurückkehrt.\n\n"
    "Die These: Wer schon Flamme ist, den verbrennt das Feuer nicht. Die Liebe, die verletzt, ist dieselbe, die die Sonne und die anderen Sterne bewegt.")
CT = [
    (A['desc'],) + ALB_DESC,
    (A['nota'], 'This album is my Christmas gift to those who listen calmly. Thank you for being here. — Lidomar',
     'Este álbum es mi regalo de Navidad para quienes escuchan con calma. Gracias por estar aquí. — Lidomar',
     'Dieses Album ist mein Weihnachtsgeschenk für alle, die in Ruhe zuhören. Danke, dass du hier bist. — Lidomar'),
    (A['selo']['antes'], 'Christmas gift · December 25', 'Regalo de Navidad · 25 de diciembre', 'Weihnachtsgeschenk · 25. Dezember'),
    (A['selo']['depois'], 'A Christmas gift to the listeners', 'Regalo de Navidad para quienes escuchan', 'Ein Weihnachtsgeschenk an die Hörer'),
    (A['compartilhar'],
     "9 de Dante (Dante's Nine), Lidomar's new album, is my Christmas gift to you.\n\nThe life of Dante and the journey of the Divine Comedy in 18 songs of Italian medieval folk: from the first glance at Beatrice, at nine years old, to the love that moves the sun and the other stars.\n\nListen on the site, with the Work Notebook open:",
     "9 de Dante (Los nueve de Dante), el nuevo álbum de Lidomar, es mi regalo de Navidad para ti.\n\nLa vida de Dante y el viaje de la Divina Comedia en 18 canciones de folk medieval italiano: de la primera mirada a Beatriz, a los nueve años, al amor que mueve el sol y las demás estrellas.\n\nEscúchalo en el sitio, con el Cuaderno de la Obra abierto:",
     "9 de Dante (Dantes Neun), das neue Album von Lidomar, ist mein Weihnachtsgeschenk für dich.\n\nDas Leben Dantes und die Reise der Göttlichen Komödie in 18 Liedern italienischen Mittelalter-Folks: vom ersten Blick auf Beatrice, mit neun Jahren, bis zur Liebe, die die Sonne und die anderen Sterne bewegt.\n\nHör es auf der Website, mit dem Werkheft aufgeschlagen:"),
]
UI = [   # textos de interface (dicionário geral)
    # o romance "Nove de Dante" (card da Literatura, faixas do Caderno, página do álbum). O livro em si é só em português.
    ('Nove de Dante', "Dante's Nine", 'Los nueve de Dante', 'Dantes Neun'),
    ('romance', 'a novel', 'novela', 'Roman'),
    ('Ravena, 1321. Nas nove últimas noites de Dante, a memória desce pela vida e a febre sobe pelo poema, até o primeiro olhar. Romance ilustrado e sonoro.',
     "Ravenna, 1321. In Dante's last nine nights, memory goes down through his life and fever climbs up through the poem, all the way to the first glance. An illustrated novel with music.",
     'Rávena, 1321. En las nueve últimas noches de Dante, la memoria baja por la vida y la fiebre sube por el poema, hasta la primera mirada. Novela ilustrada y sonora.',
     'Ravenna, 1321. In Dantes letzten neun Nächten steigt die Erinnerung durch sein Leben hinab und das Fieber durch das Gedicht hinauf, bis zum ersten Blick. Ein illustrierter Roman mit Musik.'),
    ('Presente de Natal · 25/12', 'Christmas gift · 12/25', 'Regalo de Navidad · 25/12', 'Weihnachtsgeschenk · 25.12.'),
    ('O livro está em português.', 'The book is in Portuguese.', 'El libro está en portugués.', 'Das Buch ist auf Portugiesisch.'),
    ('📖 Ler a noite no livro', '📖 Read the night in the book', '📖 Leer la noche en el libro', '📖 Die Nacht im Buch lesen'),
    ('Ver o Retábulo', 'See the Altarpiece', 'Ver el Retablo', 'Das Retabel ansehen'),
    ('Nove de Dante, o romance do álbum 9 de Dante.\n\nRavena, setembro de 1321: nas nove últimas noites de Dante, a memória desce pela vida e a febre sobe pelo poema, até uma festa de maio em Florença e uma menina de vestido vermelho.\n\nLeia no site, com as canções, ou baixe o PDF:',
     "Nove de Dante (Dante's Nine), the novel of the album 9 de Dante.\n\nRavenna, September 1321: in Dante's last nine nights, memory goes down through his life and fever climbs up through the poem, all the way to a May feast in Florence and a girl in a red dress.\n\nRead it on the site, with the songs (the book is in Portuguese), or download the PDF:",
     'Nove de Dante (Los nueve de Dante), la novela del álbum 9 de Dante.\n\nRávena, septiembre de 1321: en las nueve últimas noches de Dante, la memoria baja por la vida y la fiebre sube por el poema, hasta una fiesta de mayo en Florencia y una niña de vestido rojo.\n\nLéela en el sitio, con las canciones (el libro está en portugués), o descarga el PDF:',
     'Nove de Dante (Dantes Neun), der Roman zum Album 9 de Dante.\n\nRavenna, September 1321: In Dantes letzten neun Nächten steigt die Erinnerung durch sein Leben hinab und das Fieber durch das Gedicht hinauf, bis zu einem Maifest in Florenz und einem Mädchen im roten Kleid.\n\nLies es auf der Website, mit den Liedern (das Buch ist auf Portugiesisch), oder lade das PDF herunter:'),
    ('Esta faixa chega em', 'This track arrives on', 'Esta pista llega el', 'Dieser Titel erscheint am'),
    ('Esta faixa ainda não está no site.', 'This track is not on the site yet.', 'Esta pista todavía no está en el sitio.', 'Dieser Titel ist noch nicht auf der Website.'),
]
BIO = {
    'pt': 'No Natal de 2026, lançou 9 de Dante, um presente aos ouvintes: a vida de Dante Alighieri e a viagem da Divina Comédia em 18 canções de folk medieval italiano, do primeiro olhar a Beatriz ao amor que move o sol e as outras estrelas.',
    'en': "For Christmas 2026, he released 9 de Dante (Dante's Nine), a gift to his listeners: the life of Dante Alighieri and the journey of the Divine Comedy in 18 songs of Italian medieval folk, from the first glance at Beatrice to the love that moves the sun and the other stars.",
    'es': 'En la Navidad de 2026 lanzó 9 de Dante (Los nueve de Dante), un regalo para quienes lo escuchan: la vida de Dante Alighieri y el viaje de la Divina Comedia en 18 canciones de folk medieval italiano, de la primera mirada a Beatriz al amor que mueve el sol y las demás estrellas.',
    'de': 'Zu Weihnachten 2026 veröffentlichte er 9 de Dante (Dantes Neun), ein Geschenk an seine Hörer: das Leben Dante Alighieris und die Reise der Göttlichen Komödie in 18 Liedern italienischen Mittelalter-Folks, vom ersten Blick auf Beatrice bis zur Liebe, die die Sonne und die anderen Sterne bewegt.',
}

# ---------------- monta os dicionários ----------------
L = ['en', 'es', 'de']
novo = {l: {'t': {}, 's': {}} for l in L}
for pt, tr in T.items():
    for i, l in enumerate(L):
        novo[l]['t'][pt] = tr[i]
for d in (ABERT, CLIMA):
    for pt, tr in d.items():
        rot = 'Abertura: ' if d is ABERT else 'Clima: '
        for i, l in enumerate(L):
            novo[l]['s'][rot + pt] = ({'en': 'Opening: ', 'es': 'Apertura: ', 'de': 'Eröffnung: '} if d is ABERT else {'en': 'Mood: ', 'es': 'Clima: ', 'de': 'Stimmung: '})[l] + tr[i]
for n in range(1, 19):
    f = F[n]
    for i, l in enumerate(L):
        novo[l]['s'][f['tema']] = DESCR[n - 1][i]
        orig = re.findall(r'“(.+?)”', f['funcao'])
        tr, fonte = FRASES[n - 1][i]
        partes = ' · '.join(f'“{o}” — {t}' for o, t in zip(orig, tr.split(' · '))) if len(orig) > 1 else f'“{orig[0]}” — {tr}'
        novo[l]['s'][f['funcao']] = f'{ROT_FRASE[i]}: {partes} ({fonte}).'
    for p in f['direcao'].split(' · ')[1:]:
        assert p in novo['en']['s'], ('falta tradução', p)
    assert f['genero'] in T and f['titulo'] in T, n
for a in C['atos']:
    for p in a[0].split(' · '):
        assert p in T, p

# tools/i18n-fx-extra.json e os três i18n-fx-<l>.js
pj = os.path.join(RAIZ, 'tools', 'i18n-fx-extra.json')
J = json.load(open(pj, encoding='utf-8'))
for l in L:
    for k in ('t', 's'):
        J[l][k].update(novo[l][k])
json.dump(J, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for l in L:
    p = os.path.join(RAIZ, f'i18n-fx-{l}.js')
    t = open(p, encoding='utf-8').read()
    obj = json.loads(t[t.index('=') + 1:t.rstrip().rstrip(';').rindex('}') + 1])
    for k in ('t', 's'):
        obj[k].update(novo[l][k])
    open(p, 'w', encoding='utf-8').write('window.I18N_FX=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')

# i18n-extra.js: bloco próprio (substituído a cada execução)
p = os.path.join(RAIZ, 'i18n-extra.js')
t = open(p, encoding='utf-8').read()
t = re.sub(r'\n/\* 9 de Dante · início \*/.*?/\* 9 de Dante · fim \*/\n', '\n', t, flags=re.S)
bloco = ('\n/* 9 de Dante · início */\n(() => {\n  const W = window, L = [\'en\', \'es\', \'de\'];\n'
         f'  const CT = {json.dumps(CT, ensure_ascii=False)};\n'
         f'  const UI = {json.dumps(UI, ensure_ascii=False)};\n'
         '  W.I18N_CONT = W.I18N_CONT || {}; W.I18N_DIC = W.I18N_DIC || {};\n'
         '  L.forEach((l, i) => { const c = W.I18N_CONT[l] = W.I18N_CONT[l] || {}, d = W.I18N_DIC[l] = W.I18N_DIC[l] || {};\n'
         '    CT.forEach(r => { c[r[0]] = r[i + 1]; }); UI.forEach(r => { d[r[0]] = r[i + 1]; }); });\n'
         '})();\n/* 9 de Dante · fim */\n')
open(p, 'w', encoding='utf-8').write(t.rstrip('\n') + '\n' + bloco)

# bio: entra sozinha no dia do lançamento (depois do parágrafo dos álbuns)
s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
apos = next(i for i, p in enumerate(D['artista']['bio']) if 'Respostas Geniais' in p)
D['artista']['bioLanca'] = [x for x in D['artista'].get('bioLanca', []) if x.get('album') != 'nove-de-dante'] + [{'album': 'nove-de-dante', 'apos': apos, 'p': BIO}]
open(os.path.join(RAIZ, 'data.js'), 'w', encoding='utf-8').write(s[:s.index('=') + 1] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('ok:', {l: (len(novo[l]['t']), len(novo[l]['s'])) for l in L}, 'bio depois do parágrafo', apos)
