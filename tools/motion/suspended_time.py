"""MOTION: Suspended Time (álbum 41) · dados e traduções (en, es, de) para tools/motion/build.py.
Nomes das faixas, instrumentos e gêneros (saz, darbuka, sitar, tablas, ethio-jazz, krautrock, motorik) ficam no original."""

SLUG, BASE, VELHO, NUM = 'suspended-time', 'suspended', 'motion-32-suspendedtime', 41
TITULO, SUB = 'MOTION: Suspended Time', 'Tempo Suspenso'
SUB_TR = ('Time Suspended', 'Tiempo suspendido', 'Aufgehobene Zeit')
LANCA = '2027-01-01T22:45:00-03:00'
GENERO = 'Instrumental / World Psychedelic'
GENERO_TR = ('Instrumental / World psychedelic', 'Instrumental / World psychedelic', 'Instrumental / World Psychedelic')
CORES = ['#B9C2C8', '#E4E7EA', '#3B4A56', '#1E2830']
SUNO = 'https://suno.com/playlist/f8b67e4a-5b5f-43d1-a847-d6d62f12751d'
BLOCOS = [('I · Gentle Drift', 1, 7), ('II · Borrowed Time', 8, 14), ('III · Weightless Hours', 15, 21), ('IV · Endless Present', 22, 28)]
CAPA = 'Capa 41 Suspended Time.png'
RELOGIOS = [('2 Suspended Time  em mármore esmeralda.png', 'ouro'), ('2 Suspended Time em ouro e esmeralda(1).png', 'ouro'),
            ('2 Suspended Time Luxuoso às 10_10_15.png', 'ouro'), ('ChatGPT Image 11 de set. de 2026, 11_23_57.png', 'aco'),
            ('Relógio Motion em Almofada Luxuosa.png', 'aco'), ('Relógio Motion em Aço Escovado.png', 'aco')]
RECORTE = {6: 0.365}   # R6 vem em 1024 × 1536: quadrado 1024 centrado no mostrador (o nome e "II-Suspended Time" ficam inteiros)
LETRAS = {11: [['Hold time, stay awake']], 14: [['Hold time, stay awake']]}   # letra = só a frase do mantra (decisão de 01/01/2027)
SEO_T = 'MOTION: Suspended Time · World psychedelic · Lidomar'
SEO_D = 'Suspended Time: 28 faixas sobre a perda agradável da noção do tempo, do folk psicodélico anatólio ao krautrock motorik. Álbum 41 da MOTION.'
COMP = 'Acabou de sair MOTION: Suspended Time, de Lidomar: 28 faixas para perder a noção do tempo sem perder a atenção. Ouça em lidomar.art.'
BIO = ('MOTION: Suspended Time é o segundo álbum da coletânea MOTION, música de companhia para viagem. São 28 faixas sobre a perda agradável da noção do tempo, '
       'que atravessam o folk psicodélico da Anatólia, o downtempo de Goa, o ethio-jazz e o krautrock motorik, cada linguagem contaminando a seguinte.')

ALT = {
 'ouro': ('Relógio de luxo em ouro rosa com mostrador verde e o nome Lidomar no mostrador, MOTION, II-Suspended Time',
          'Luxury rose-gold watch with a green dial bearing the name Lidomar, MOTION, II-Suspended Time',
          'Reloj de lujo en oro rosa con esfera verde y el nombre Lidomar en la esfera, MOTION, II-Suspended Time',
          'Luxusuhr in Roségold mit grünem Zifferblatt und dem Namen Lidomar darauf, MOTION, II-Suspended Time'),
 'aco': ('Relógio de luxo em aço com mostrador prateado e o nome Lidomar no mostrador, MOTION, II-Suspended Time',
         'Luxury steel watch with a silver dial bearing the name Lidomar, MOTION, II-Suspended Time',
         'Reloj de lujo de acero con esfera plateada y el nombre Lidomar en la esfera, MOTION, II-Suspended Time',
         'Luxusuhr aus Stahl mit silbernem Zifferblatt und dem Namen Lidomar darauf, MOTION, II-Suspended Time'),
}

VOZ = {'instrumental, sem letra': ('instrumental, no lyrics', 'instrumental, sin letra', 'instrumental, ohne Text'),
       'mantra cantado em inglês': ('mantra sung in English', 'mantra cantado en inglés', 'auf Englisch gesungenes Mantra')}

GEN = {  # gêneros da ficha; nomes de estilo ficam, só a ligação e o adjetivo de lugar se traduzem
 'Folk Psicodélico Anatólio': ('Anatolian psychedelic folk', 'Folk psicodélico anatolio', 'Anatolischer Psychedelic-Folk'),
 'Folk Psicodélico Anatólio e Downtempo de Goa': ('Anatolian psychedelic folk and Goa downtempo', 'Folk psicodélico anatolio y downtempo de Goa', 'Anatolischer Psychedelic-Folk und Goa-Downtempo'),
 'Downtempo Psicodélico de Goa': ('Goa psychedelic downtempo', 'Downtempo psicodélico de Goa', 'Psychedelischer Goa-Downtempo'),
 'Downtempo Psicodélico de Goa, com mantra': ('Goa psychedelic downtempo, with mantra', 'Downtempo psicodélico de Goa, con mantra', 'Psychedelischer Goa-Downtempo, mit Mantra'),
 'Downtempo Psicodélico de Goa e Ethio-jazz': ('Goa psychedelic downtempo and ethio-jazz', 'Downtempo psicodélico de Goa y ethio-jazz', 'Psychedelischer Goa-Downtempo und Ethio-Jazz'),
 'Downtempo de Goa e Ethio-jazz, com mantra': ('Goa downtempo and ethio-jazz, with mantra', 'Downtempo de Goa y ethio-jazz, con mantra', 'Goa-Downtempo und Ethio-Jazz, mit Mantra'),
 'Ethio-jazz Psicodélico': ('Psychedelic ethio-jazz', 'Ethio-jazz psicodélico', 'Psychedelischer Ethio-Jazz'),
 'Ethio-jazz Psicodélico e Krautrock': ('Psychedelic ethio-jazz and krautrock', 'Ethio-jazz psicodélico y krautrock', 'Psychedelischer Ethio-Jazz und Krautrock'),
 'Ethio-jazz e Krautrock': ('Ethio-jazz and krautrock', 'Ethio-jazz y krautrock', 'Ethio-Jazz und Krautrock'),
 'Krautrock Motorik': ('Motorik krautrock', 'Krautrock motorik', 'Motorik-Krautrock'),
 'Síntese MOTION': ('MOTION synthesis', 'Síntesis MOTION', 'MOTION-Synthese'),
}

DESC = {
 1: ('The melody keeps returning to the same imagined bazaar scene: the comfortable feeling of a familiar place instead of time passing.',
     'La melodía vuelve siempre a la misma escena imaginada de un bazar: la sensación cómoda de un lugar conocido en lugar del tiempo que pasa.',
     'Die Melodie kehrt immer wieder zur selben erträumten Basarszene zurück: das behagliche Gefühl eines vertrauten Ortes statt verrinnender Zeit.'),
 2: ('Even the oldest way of measuring time loses its meaning: the traveler floats happily, out of reach of any clock.',
     'Hasta la forma más antigua de medir el tiempo pierde sentido: el viajero flota feliz, fuera del alcance de cualquier reloj.',
     'Selbst die älteste Art, die Zeit zu messen, verliert ihren Sinn: Der Reisende schwebt glücklich, außer Reichweite jeder Uhr.'),
 3: ('A single note seems to last much longer than it should, pulling the listener into an instant that refuses to move on.',
     'Una sola nota parece durar mucho más de lo que debería, y arrastra al oyente a un instante que se niega a seguir.',
     'Ein einziger Ton scheint viel länger zu dauern, als er sollte, und zieht den Hörer in einen Augenblick, der nicht weiterziehen will.'),
 4: ('The noise and rhythm of a crowded market begin to feel like time running backward, playfully and without confusion.',
     'El ruido y el ritmo de un mercado lleno empiezan a parecer el tiempo andando hacia atrás, de forma juguetona y sin confusión.',
     'Lärm und Rhythmus eines vollen Marktes fühlen sich allmählich an, als liefe die Zeit rückwärts, verspielt und ohne Verwirrung.'),
 5: ('A slow spin under a shelter makes the passing of time feel soft and circular, instead of a straight line.',
     'Un giro lento bajo un refugio hace que el paso del tiempo se sienta suave y circular, en lugar de una línea recta.',
     'Eine langsame Drehung unter einem Dach lässt das Vergehen der Zeit weich und kreisförmig wirken statt wie eine gerade Linie.'),
 6: ('Hours that should be separate begin to fold into a single continuous feeling, comfortable and without disorientation.',
     'Horas que deberían estar separadas empiezan a plegarse en un solo sentimiento continuo, cómodo y sin desorientación.',
     'Stunden, die getrennt sein sollten, falten sich zu einem einzigen durchgehenden Gefühl, behaglich und ohne Orientierungslosigkeit.'),
 7: ('A phrase returns like a heartbeat and assures the listener that getting lost in time, here, is safe and pleasant.',
     'Una frase vuelve como un latido y le asegura al oyente que perderse en el tiempo, aquí, es seguro y agradable.',
     'Eine Phrase kehrt wie ein Herzschlag zurück und versichert dem Hörer, dass es hier sicher und angenehm ist, sich in der Zeit zu verlieren.'),
 8: ('A circling melody makes one particular hour seem never to pass, borrowed and repeated endlessly.',
     'Una melodía que gira hace que una hora concreta parezca no pasar nunca, prestada y repetida sin fin.',
     'Eine kreisende Melodie lässt eine bestimmte Stunde scheinbar nie vergehen, geliehen und endlos wiederholt.'),
 9: ('A steady rhythm makes checking the time unnecessary: the body simply trusts the beat to carry it forward.',
     'Un ritmo constante hace innecesario mirar la hora: el cuerpo simplemente confía en el pulso para seguir adelante.',
     'Ein gleichmäßiger Rhythmus macht den Blick auf die Uhr überflüssig: Der Körper vertraut einfach darauf, dass der Beat ihn weiterträgt.'),
 10: ('Minutes lived far from home feel borrowed, not owned: they are meant to be enjoyed without counting.',
      'Los minutos vividos lejos de casa parecen prestados, no propios: son para disfrutarlos sin contar.',
      'Minuten fern von zu Hause fühlen sich geliehen an, nicht besessen: Man soll sie genießen, ohne zu zählen.'),
 11: ('A deep, absorbing groove makes it hard to remember what day it is, and the repeated mantra turns that forgetting into relief. The sung mantra is "Hold time, stay awake".',
      'Un groove profundo y envolvente hace difícil recordar qué día es hoy, y el mantra repetido convierte ese olvido en alivio. El mantra cantado es "Hold time, stay awake".',
      'Ein tiefer, fesselnder Groove lässt vergessen, welcher Tag heute ist, und das wiederholte Mantra macht dieses Vergessen zur Erleichterung. Das gesungene Mantra lautet "Hold time, stay awake".'),
 12: ('A repeating loop gives the feeling of standing still while the journey keeps moving underneath.',
      'Un loop que se repite da la sensación de estar quieto mientras el viaje sigue andando por debajo.',
      'Eine sich wiederholende Schleife gibt das Gefühl, stillzustehen, während die Reise darunter weiterläuft.'),
 13: ('Waves of sound level out the difference between one hour and the next, flattening time into one long, easy stretch.',
      'Olas de sonido nivelan la diferencia entre una hora y otra, aplanando el tiempo en un tramo largo y fácil.',
      'Klangwellen gleichen den Unterschied zwischen einer Stunde und der nächsten aus und ebnen die Zeit zu einer langen, leichten Strecke.'),
 14: ('Nobody around cares about the time, and a simple, repeated mantra makes that shared indifference the most relaxing part of the journey. The sung mantra is "Hold time, stay awake".',
      'A nadie alrededor le importa la hora, y un mantra simple y repetido hace de esa indiferencia compartida la parte más relajante del viaje. El mantra cantado es "Hold time, stay awake".',
      'Niemandem ringsum ist die Uhrzeit wichtig, und ein einfaches, wiederholtes Mantra macht diese geteilte Gleichgültigkeit zum entspanntesten Teil der Reise. Das gesungene Mantra lautet "Hold time, stay awake".'),
 15: ('A suspended keyboard note seems to hold the clock in place, letting the hour linger long past its end.',
      'Una nota de teclado suspendida parece sostener el reloj en su sitio y deja que la hora se demore mucho más allá de su fin.',
      'Ein schwebender Keyboard-Ton scheint die Uhr festzuhalten und lässt die Stunde weit über ihr Ende hinaus verweilen.'),
 16: ('A melody that never resolves keeps the listener suspended, waiting without impatience for an ending it does not need.',
      'Una melodía que no resuelve mantiene al oyente suspendido, esperando sin impaciencia un final que no necesita.',
      'Eine Melodie, die sich nie auflöst, hält den Hörer in der Schwebe, wartend ohne Ungeduld auf ein Ende, das er nicht braucht.'),
 17: ('The hours float instead of passing, and no moment seems more important than the one before.',
      'Las horas flotan en lugar de pasar, y ningún momento parece más importante que el anterior.',
      'Die Stunden schweben, statt zu vergehen, und kein Moment scheint wichtiger als der vorige.'),
 18: ('The bassline settles fully into the groove and finds a comfortable fit: less drifting, more belonging.',
      'La línea de bajo se acomoda por completo en el groove y encuentra un encaje cómodo: menos deriva y más pertenencia.',
      'Die Basslinie findet ganz in den Groove hinein und einen bequemen Platz: weniger Treiben, mehr Zugehörigkeit.'),
 19: ('An unfamiliar scale gently erases today’s date and replaces it with a floating, ageless present.',
      'Una escala desconocida borra con delicadeza la fecha de hoy y la cambia por un presente flotante y sin edad.',
      'Eine unbekannte Tonleiter löscht sanft das heutige Datum und ersetzt es durch eine schwebende, alterslose Gegenwart.'),
 20: ('Nothing in this moment is in a hurry, and that patience becomes a quiet pleasure of the journey.',
      'Nada en este momento tiene prisa, y esa paciencia se vuelve un placer silencioso del viaje.',
      'Nichts in diesem Moment hat es eilig, und diese Geduld wird zu einem stillen Vergnügen der Reise.'),
 21: ('A relaxed groove goes on far beyond where an ending was expected, and nobody seems to mind that it does not stop.',
      'Un groove relajado sigue mucho más allá de donde se esperaba un final, y a nadie parece importarle que no pare.',
      'Ein entspannter Groove läuft weit über das erwartete Ende hinaus, und niemanden scheint es zu stören, dass er nicht aufhört.'),
 22: ('A steady, mechanical rhythm keeps its own time, indifferent to hurry, and the traveler happily gives in to its pace.',
      'Un ritmo mecánico y constante lleva su propio tiempo, indiferente a la prisa, y el viajero se entrega feliz a su paso.',
      'Ein gleichmäßiger, mechanischer Rhythmus hält seine eigene Zeit, gleichgültig gegenüber der Eile, und der Reisende überlässt sich glücklich seinem Takt.'),
 23: ('A relentless rhythm keeps the whole mind in the present, with yesterday and tomorrow fading from view.',
      'Un ritmo implacable mantiene la mente entera en el presente, con el ayer y el mañana desapareciendo de la vista.',
      'Ein unerbittlicher Rhythmus hält den ganzen Geist in der Gegenwart, während Gestern und Morgen aus dem Blick verschwinden.'),
 24: ('The music holds the listener in a permanent now, with no story moving toward an ending.',
      'La música retiene al oyente en un ahora permanente, sin ninguna historia que avance hacia un desenlace.',
      'Die Musik hält den Hörer in einem dauerhaften Jetzt, ohne eine Geschichte, die auf ein Ende zuläuft.'),
 25: ('A short, repeated figure becomes the only clock that matters, each cycle the same as the one before, comfortably.',
      'Una figura corta y repetida se vuelve el único reloj que importa, cada ciclo igual al anterior, con comodidad.',
      'Eine kurze, wiederholte Figur wird zur einzigen Uhr, die zählt, jeder Zyklus wie der vorige, ganz behaglich.'),
 26: ('What should be monotonous becomes deep rest: repetition works like a lullaby that keeps the mind awake.',
      'Lo que debería ser monótono se vuelve descanso profundo: la repetición funciona como una canción de cuna que mantiene la mente despierta.',
      'Was eintönig sein sollte, wird zu tiefer Ruhe: Die Wiederholung wirkt wie ein Wiegenlied, das den Geist wach hält.'),
 27: ('Each second feels almost the same as the last and, instead of anxiety, that sameness brings an unexpected calm.',
      'Cada segundo parece casi igual al anterior y, en lugar de ansiedad, esa semejanza trae una calma inesperada.',
      'Jede Sekunde fühlt sich fast wie die vorige an, und statt Unruhe bringt diese Gleichheit eine unerwartete Ruhe.'),
 28: ('The title track brings every loop and rhythm of the journey together in a single shared groove, comfortably outside time.',
      'La pista que da título al álbum reúne todos los loops y ritmos del viaje en un solo groove compartido, cómodamente fuera del tiempo.',
      'Das Titelstück vereint alle Schleifen und Rhythmen der Reise in einem gemeinsamen Groove, behaglich außerhalb der Zeit.'),
}

ALB = (
 'Every journey has a stretch where the hours stop counting. This album is that stretch: a pleasant loss of the sense of time, without losing attention.\n\n'
 'These are 28 tracks that cross four musical languages of the world, each one contaminating the next: the psychedelic folk of Anatolia, on saz and bağlama; the psychedelic downtempo of Goa, with sitar and electronic tablas; psychedelic ethio-jazz, on Wurlitzer and saxophone; and motorik krautrock, with its mechanical, continuous pulse. A hypnotic pulse runs through it all and only changes its cultural clothing, never dropping. Two tracks have a sung mantra, and the rest is instrumental.\n\n'
 'One thread runs through the work: holding time and staying awake.',
 'Todo viaje tiene un tramo en el que las horas dejan de contar. Este álbum es ese tramo: una pérdida agradable de la noción del tiempo, sin perder la atención.\n\n'
 'Son 28 pistas que atraviesan cuatro lenguajes musicales del mundo, cada uno contagiando al siguiente: el folk psicodélico de Anatolia, en saz y bağlama; el downtempo psicodélico de Goa, con sitar y tablas electrónicas; el ethio-jazz psicodélico, en Wurlitzer y saxofón; y el krautrock motorik, de pulso mecánico y continuo. Un pulso hipnótico lo atraviesa todo y solo cambia de ropa cultural, sin caer nunca. Dos pistas tienen un mantra cantado, y el resto es instrumental.\n\n'
 'Un hilo atraviesa la obra: sostener el tiempo y mantenerse despierto.',
 'Jede Reise hat eine Strecke, auf der die Stunden nicht mehr zählen. Dieses Album ist diese Strecke: ein angenehmer Verlust des Zeitgefühls, ohne die Aufmerksamkeit zu verlieren.\n\n'
 'Es sind 28 Stücke, die vier musikalische Sprachen der Welt durchqueren, jede steckt die nächste an: der psychedelische Folk Anatoliens, auf Saz und Bağlama; der psychedelische Downtempo aus Goa, mit Sitar und elektronischen Tablas; psychedelischer Ethio-Jazz, auf Wurlitzer und Saxofon; und Motorik-Krautrock mit seinem mechanischen, durchgehenden Puls. Ein hypnotischer Puls zieht sich durch alles und wechselt nur sein kulturelles Gewand, ohne je abzufallen. Zwei Stücke haben ein gesungenes Mantra, der Rest ist instrumental.\n\n'
 'Ein Faden zieht sich durch das Werk: die Zeit festhalten und wach bleiben.')

COMP_TR = ('MOTION: Suspended Time by Lidomar is out now: 28 tracks to lose track of time without losing attention. Listen at lidomar.art.',
           'Acaba de salir MOTION: Suspended Time, de Lidomar: 28 pistas para perder la noción del tiempo sin perder la atención. Escúchalo en lidomar.art.',
           'Gerade erschienen: MOTION: Suspended Time von Lidomar, 28 Stücke, um das Zeitgefühl zu verlieren, ohne die Aufmerksamkeit zu verlieren. Hör es auf lidomar.art.')

BIO_TR = {
 'en': 'MOTION: Suspended Time is the second album in the MOTION collection, companion music for travel. It has 28 tracks about the pleasant loss of the sense of time, crossing Anatolian psychedelic folk, Goa downtempo, ethio-jazz and motorik krautrock, each musical language contaminating the next.',
 'es': 'MOTION: Suspended Time es el segundo álbum de la colección MOTION, música de compañía para viajar. Son 28 pistas sobre la pérdida agradable de la noción del tiempo, que atraviesan el folk psicodélico de Anatolia, el downtempo de Goa, el ethio-jazz y el krautrock motorik, cada lenguaje contagiando al siguiente.',
 'de': 'MOTION: Suspended Time ist das zweite Album der Sammlung MOTION, Begleitmusik für Reisen. Es sind 28 Stücke über den angenehmen Verlust des Zeitgefühls, die anatolischen Psychedelic-Folk, Goa-Downtempo, Ethio-Jazz und Motorik-Krautrock durchqueren, jede Sprache steckt die nächste an.',
}
