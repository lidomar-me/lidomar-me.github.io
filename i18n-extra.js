/* Textos de navegação e citações que faltavam traduzir (chave = texto em português). */
(() => {
  const W = window;
  const S = [
    ['Tensão e perigo', 'Tension and Danger', 'Tensión y peligro', 'Spannung und Gefahr'],
    ['Música para viajar', 'Music for Traveling', 'Música para viajar', 'Musik zum Reisen'],
    ['Música para refletir', 'Music for Reflecting', 'Música para reflexionar', 'Musik zum Nachdenken'],
    ['Música para relaxar', 'Music for Relaxing', 'Música para relajarse', 'Musik zum Entspannen'],
    ['Música nativista', 'Gaucho Roots Music', 'Música nativista', 'Musik aus dem Süden Brasiliens'],
    ['O imaginário do oeste revisitado em diferentes climas, ritmos e paisagens instrumentais.', 'The imagery of the West revisited through different moods, rhythms and instrumental landscapes.', 'El imaginario del Oeste revisitado en distintos climas, ritmos y paisajes instrumentales.', 'Die Bildwelt des Westens, neu besucht in verschiedenen Stimmungen, Rhythmen und instrumentalen Landschaften.'],
    ['Uma viagem que começa no deslocamento pelo mundo e termina nas fronteiras da razão, da psique e do sentir.', 'A journey that begins with moving through the world and ends at the frontiers of reason, the psyche and feeling.', 'Un viaje que empieza en el desplazamiento por el mundo y termina en las fronteras de la razón, la psique y el sentir.', 'Eine Reise, die mit der Bewegung durch die Welt beginnt und an den Grenzen der Vernunft, der Psyche und des Fühlens endet.'],
    ['A viagem não termina no destino; ela muda quem viaja.', 'The journey doesn’t end at the destination; it changes the one who travels.', 'El viaje no termina en el destino; cambia a quien viaja.', 'Die Reise endet nicht am Ziel; sie verändert den, der reist.'],
    ['Desacelerar também é uma forma de chegar.', 'Slowing down is also a way of arriving.', 'Desacelerar también es una forma de llegar.', 'Langsamer werden ist auch eine Art anzukommen.'],
    ['Algumas músicas pedem mais do que ouvidos: pedem uma pausa.', 'Some songs ask for more than ears: they ask for a pause.', 'Algunas canciones piden más que oídos: piden una pausa.', 'Manche Lieder verlangen mehr als Ohren: sie verlangen eine Pause.'],
    ['Sol, sal e uma estrada que termina no mar.', 'Sun, salt and a road that ends at the sea.', 'Sol, sal y una carretera que termina en el mar.', 'Sonne, Salz und eine Straße, die am Meer endet.'],
    ['O campo, o rio e o salão em uma só noite.', 'The countryside, the river and the dance hall in a single night.', 'El campo, el río y el salón en una sola noche.', 'Das Land, der Fluss und der Tanzsaal in einer einzigen Nacht.'],
    ['O oeste também sabe dançar.', 'The West knows how to dance, too.', 'El Oeste también sabe bailar.', 'Auch der Westen kann tanzen.'],
    ['O perigo também tem ritmo.', 'Danger has a rhythm, too.', 'El peligro también tiene ritmo.', 'Auch die Gefahr hat Rhythmus.'],
    ['Doze canções. Doze parábolas. Uma jornada da semente à colheita.', 'Twelve songs. Twelve parables. A journey from seed to harvest.', 'Doce canciones. Doce parábolas. Un viaje de la semilla a la cosecha.', 'Zwölf Lieder. Zwölf Gleichnisse. Eine Reise vom Samen zur Ernte.'],
    ['Memorial descritivo de Parábolas', 'Notes on the making of Parábolas', 'Memoria descriptiva de Parábolas', 'Werkbeschreibung von Parábolas'],
    ['Doze canções inspiradas nas histórias contadas por Jesus: terra, caminho, queda, perdão, vigília e colheita. Ouça e leia o Caderno da Obra, faixa a faixa.', 'Twelve songs inspired by the stories Jesus told: soil, road, fall, forgiveness, vigil and harvest. Listen and read the Work Notebook, track by track.', 'Doce canciones inspiradas en las historias que contó Jesús: tierra, camino, caída, perdón, vigilia y cosecha. Escucha y lee el Cuaderno de la Obra, canción por canción.', 'Zwölf Lieder nach den Geschichten, die Jesus erzählte: Erde, Weg, Fall, Vergebung, Wachen und Ernte. Hör zu und lies das Werkheft, Titel für Titel.'],
    ['Doze canções inspiradas nas histórias contadas por Jesus. Ouça e leia o Caderno da Obra, faixa a faixa.', 'Twelve songs inspired by the stories Jesus told. Listen and read the Work Notebook, track by track.', 'Doce canciones inspiradas en las historias que contó Jesús. Escucha y lee el Cuaderno de la Obra, canción por canción.', 'Zwölf Lieder nach den Geschichten, die Jesus erzählte. Hör zu und lies das Werkheft, Titel für Titel.'],
    ['Álbum completo', 'Full album', 'Álbum completo', 'Ganzes Album'],
    ['exclusivo no site, antes das plataformas', 'exclusive to the site, before the streaming platforms', 'exclusivo en el sitio, antes de las plataformas', 'exklusiv auf der Seite, vor den Streaming-Plattformen'],
    ['Álbum completo para ouvir aqui', 'Full album to listen to here', 'Álbum completo para escuchar aquí', 'Das ganze Album hier anhören'],
    ['1ª faixa completa', '1st track in full', '1.ª canción completa', '1. Titel ganz'],
    ['demais em prévia de 30 s', 'others as 30 s previews', 'las demás en adelanto de 30 s', 'die übrigen als 30-s-Vorschau'],
    ['· álbum completo nas plataformas, ao fim da lista', '· full album on the streaming platforms, at the end of the list', '· álbum completo en las plataformas, al final de la lista', '· ganzes Album auf den Streaming-Plattformen, am Ende der Liste'],
    ['Painel das ilustrações', 'Illustrations panel', 'Panel de ilustraciones', 'Übersicht der Illustrationen'],
    ['Baixar o Caderno da Obra', 'Download the Work Notebook', 'Descargar el Cuaderno de la Obra', 'Das Werkheft herunterladen'],
    ['Baixar o Caderno da Obra?', 'Download the Work Notebook?', '¿Descargar el Cuaderno de la Obra?', 'Das Werkheft herunterladen?'],
    ['Baixar', 'Download', 'Descargar', 'Herunterladen'],
    ['Voltar', 'Back', 'Volver', 'Zurück'],
    ['Caderno da Obra', 'Work Notebook', 'Cuaderno de la Obra', 'Werkheft'],
    ['Baixar o Caderno da Obra (PDF)', 'Download the Work Notebook (PDF)', 'Descargar el Cuaderno de la Obra (PDF)', 'Das Werkheft herunterladen (PDF)'],
    ['Repetir', 'Repeat', 'Repetir', 'Wiederholen'],
    ['Aleatório', 'Shuffle', 'Aleatorio', 'Zufall'],
    ['Login com o Google', 'Sign in with Google', 'Iniciar sesión con Google', 'Mit Google anmelden'], ['Google', 'Google', 'Google', 'Google'],
    ['álbum completo', 'full album', 'álbum completo', 'ganzes Album'], ['faixas', 'tracks', 'pistas', 'Titel'],
    ['Músicas baixadas','Downloaded songs', 'Canciones descargadas', 'Heruntergeladene Songs'], ['Tocar as baixadas', 'Play downloads', 'Reproducir descargadas', 'Downloads abspielen'], ['tocam sem internet', 'play without internet', 'suenan sin internet', 'laufen ohne Internet'],
    ['Toque em baixar numa faixa, álbum, playlist ou nas curtidas para ouvir sem internet. Elas aparecem aqui.', 'Tap download on a track, album, playlist or your likes to listen without internet. They show up here.', 'Toca descargar en una pista, álbum, playlist o en tus favoritas para escuchar sin internet. Aparecen aquí.', 'Tippe bei einem Titel, Album, einer Playlist oder deinen Favoriten auf Herunterladen, um ohne Internet zu hören. Sie erscheinen hier.'],
    ['Duração do vídeo','Video length', 'Duración del video', 'Videolänge'], ['Duração do Reels', 'Reels length', 'Duración del Reels', 'Reels-Länge'],
    ['imagem 1080 × 1350', 'image 1080 × 1350', 'imagen 1080 × 1350', 'Bild 1080 × 1350'], ['vídeo 1080 × 1920', 'video 1080 × 1920', 'video 1080 × 1920', 'Video 1080 × 1920'],
    ['Postar em', 'Post to', 'Publicar en', 'Posten in'], ['Imagem', 'Image', 'Imagen', 'Bild'], ['Vídeo', 'Video', 'Vídeo', 'Video'],
    ['Enviar para o Instagram', 'Send to Instagram', 'Enviar a Instagram', 'An Instagram senden'], ['Baixar', 'Download', 'Descargar', 'Herunterladen'],
    ['Link para a figurinha Link do Stories', 'Link for the Stories Link sticker', 'Enlace para el sticker Enlace de las historias', 'Link für den Link-Sticker der Story'],
    ['Link copiado: no Instagram, toque em figurinhas → Link e cole', 'Link copied: in Instagram, tap stickers → Link and paste', 'Enlace copiado: en Instagram, toca stickers → Enlace y pega', 'Link kopiert: in Instagram auf Sticker → Link tippen und einfügen'],
    ['Ouça completo: link na bio', 'Listen in full: link in bio', 'Escúchala completa: enlace en la bio', 'Ganz anhören: Link in der Bio'],
    ['Preparando o vídeo…', 'Preparing the video…', 'Preparando el video…', 'Video wird vorbereitet…'], ['Gravando o vídeo…', 'Recording the video…', 'Grabando el video…', 'Video wird aufgenommen…'],
    ['Escolha uma música para gerar o vídeo.', 'Choose a song to make the video.', 'Elige una canción para crear el video.', 'Wähle ein Lied für das Video.'],
    ['Este navegador não gera vídeo para o Instagram; use o Safari ou poste a imagem.', "This browser can't make video for Instagram; use Safari or post the image.", 'Este navegador no genera video para Instagram; usa Safari o publica la imagen.', 'Dieser Browser erzeugt kein Video für Instagram; nutze Safari oder poste das Bild.'],
    ['Não foi possível gerar o vídeo neste navegador. Tente pelo Safari ou use a imagem.', "Couldn't make the video in this browser. Try Safari or use the image.", 'No se pudo crear el video en este navegador. Prueba con Safari o usa la imagen.', 'Das Video konnte in diesem Browser nicht erstellt werden. Versuche Safari oder nutze das Bild.'],
    ['Não foi possível abrir o compartilhamento. Use o botão Baixar.', "Couldn't open sharing. Use the Download button.", 'No se pudo abrir el compartir. Usa el botón Descargar.', 'Teilen konnte nicht geöffnet werden. Nutze Herunterladen.'],
    ['Este navegador não envia arquivos direto. Baixe e poste pelo app.', "This browser can't send files directly. Download and post from the app.", 'Este navegador no envía archivos directo. Descarga y publica desde la app.', 'Dieser Browser sendet keine Dateien direkt. Herunterladen und in der App posten.'],
    ['Reels / Stories', 'Reels / Stories', 'Reels / Stories', 'Reels / Stories'], ['Feed', 'Feed', 'Feed', 'Feed'], ['Quadrado', 'Square', 'Cuadrado', 'Quadrat'],
    ['Legenda para o post', 'Caption for the post', 'Texto para la publicación', 'Text für den Beitrag'],
    ['Copiar legenda', 'Copy caption', 'Copiar texto', 'Text kopieren'],
    ['Legenda copiada: cole no post', 'Caption copied: paste it in the post', 'Texto copiado: pégalo en la publicación', 'Text kopiert: im Beitrag einfügen'],
    ['Ouça completo em', 'Listen in full at', 'Escúchala completa en', 'Ganz anhören auf'],
    ['Do álbum', 'From the album', 'Del álbum', 'Aus dem Album'],
    ['de Lidomar', 'by Lidomar', 'de Lidomar', 'von Lidomar'],
    ['Compartilhar o livro', 'Share the book', 'Compartir el libro', 'Das Buch teilen'],
    ["Literatura", "Literature", "Literatura", "Literatur"],
    ["Lidomar · Livros", "Lidomar · Books", "Lidomar · Libros", "Lidomar · Bücher"],
    ["Ler o livro", "Read the book", "Leer el libro", "Das Buch lesen"],
    ["Livros digitais ilustrados das obras de Lidomar, para leitura completa ou uma degustação de leitura, com narração e as músicas dos álbuns.", "Illustrated digital books from Lidomar's works, to read in full or to sample, with narration and the music of the albums.", "Libros digitales ilustrados de las obras de Lidomar, para leerlos completos o probar un fragmento, con narración y la música de los álbumes.", "Illustrierte digitale Bücher zu den Werken von Lidomar, ganz zu lesen oder als Leseprobe, mit Erzählstimme und der Musik der Alben."],
    ["Livro ilustrado e sonoro para crianças e adultos que têm vontade de ser criança: o Zuzu chegou de outro planeta e não sabe o que é nada. Com narração em cada página e os refrões do álbum.", "An illustrated book with sound for children and for grown-ups who feel like being children: Zuzu has arrived from another planet and doesn't know what anything is. With narration on every page and the album's choruses (in Portuguese).", "Libro ilustrado y sonoro para niños y para adultos con ganas de ser niños: Zuzu llegó de otro planeta y no sabe qué es nada. Con narración en cada página y los estribillos del álbum (en portugués).", "Illustriertes Buch mit Ton für Kinder und für Erwachsene, die Lust haben, Kind zu sein: Zuzu ist von einem anderen Planeten gekommen und weiß nicht, was irgendetwas ist. Mit Erzählstimme auf jeder Seite und den Refrains des Albums (auf Portugiesisch)."],
    ["A Fábrica de Ideias do Zuzu", "Zuzu's Idea Factory", "La Fábrica de Ideas de Zuzu", "Zuzus Ideenfabrik"],
    ['Te convido a conhecer o meu site: um espaço para ouvir música com calma, apreciar arte gráfica e ler sem pressa.', 'I invite you to visit my site: a place to listen to music calmly, enjoy graphic art and read without hurry.', 'Te invito a conocer mi sitio: un espacio para escuchar música con calma, apreciar arte gráfico y leer sin prisa.', 'Ich lade dich ein, meine Website zu entdecken: ein Ort, um in Ruhe Musik zu hören, Grafikkunst zu genießen und ohne Eile zu lesen.'],
    ['Cada obra vem inteira: o álbum com faixas completas, as capas e a arte feitas para cada história, o Caderno da Obra, que conta o que inspirou cada canção, e um livro digital ilustrado, para leitura completa ou uma degustação de leitura.', 'Each work comes whole: the album with full tracks, the covers and art made for each story, the Caderno da Obra, which tells what inspired each song, and an illustrated digital book, to read in full or to sample.', 'Cada obra viene entera: el álbum con pistas completas, las portadas y el arte hechos para cada historia, el Caderno da Obra, que cuenta lo que inspiró cada canción, y un libro digital ilustrado, para leerlo completo o probar un fragmento.', 'Jedes Werk kommt vollständig: das Album mit ganzen Titeln, die Cover und die Kunst zu jeder Geschichte, das Caderno da Obra, das erzählt, was jedes Lied inspiriert hat, und ein illustriertes digitales Buch, ganz zu lesen oder als Leseprobe.'],
    ['Escolha uma faixa, folheie um livro e fique o tempo que quiser', 'Pick a track, leaf through a book and stay as long as you like', 'Elige una pista, hojea un libro y quédate el tiempo que quieras', 'Wähle einen Titel, blättere in einem Buch und bleib, so lange du magst'],
    ['Lidomar · Música, arte e livros', 'Lidomar · Music, art and books', 'Lidomar · Música, arte y libros', 'Lidomar · Musik, Kunst und Bücher'],
    ['Compartilhar o site', 'Share the site', 'Compartir el sitio', 'Website teilen'], ['Conheça o site de Lidomar: músicas, álbuns e Cadernos da Obra', 'Discover the Lidomar site: music, albums and Cadernos da Obra', 'Conoce el sitio de Lidomar: música, álbumes y Cadernos da Obra', 'Entdecke die Website von Lidomar: Musik, Alben und Cadernos da Obra'], ['Lançamento de Lidomar', 'New release by Lidomar', 'Lanzamiento de Lidomar', 'Neuerscheinung von Lidomar'], ['Conheça o Caderno da Obra', 'Discover the Caderno da Obra', 'Conoce el Caderno da Obra', 'Entdecke das Caderno da Obra'], ['Lidomar · música e Cadernos da Obra', 'Lidomar · music and Cadernos da Obra', 'Lidomar · música y Cadernos da Obra', 'Lidomar · Musik und Cadernos da Obra'],
    ['Conectado: toque para sair da conta', 'Signed in: tap to sign out', 'Conectado: toca para cerrar sesión', 'Angemeldet: tippen zum Abmelden'],
    ['Desconectado: toque para entrar com o Google', 'Signed out: tap to sign in with Google', 'Desconectado: toca para entrar con Google', 'Abgemeldet: tippen, um dich mit Google anzumelden'],
    ['Tocar em ordem aleatória', 'Shuffle play', 'Reproducción aleatoria', 'Zufällig abspielen']
  ];
  const L = ['en', 'es', 'de'];
  W.I18N_DIC = W.I18N_DIC || {};
  L.forEach((l, i) => {
    const D = W.I18N_DIC[l] = W.I18N_DIC[l] || {};
    S.forEach(r => { D[r[0]] = r[i + 1]; D['“' + r[0] + '”'] = '“' + r[i + 1] + '”'; });
  });
  const P = {
    en: [[/^faixa (\d+)$/i, (m, n) => `track ${n}`], [/^(\d+) faixas completas$/, (m, n) => `${n} tracks in full`], [/^Mais de (.+)$/, (m, x) => `More from ${x}`],
      [/^O PDF do Caderno da Obra de (.+) será salvo no seu aparelho\.$/, (m, x) => `The PDF of the ${x} Work Notebook will be saved to your device.`]],
    es: [[/^faixa (\d+)$/i, (m, n) => `canción ${n}`], [/^(\d+) faixas completas$/, (m, n) => `${n} canciones completas`], [/^Mais de (.+)$/, (m, x) => `Más de ${x}`],
      [/^O PDF do Caderno da Obra de (.+) será salvo no seu aparelho\.$/, (m, x) => `El PDF del Cuaderno de la Obra de ${x} se guardará en tu dispositivo.`]],
    de: [[/^faixa (\d+)$/i, (m, n) => `Titel ${n}`], [/^(\d+) faixas completas$/, (m, n) => `${n} Titel ganz`], [/^Mais de (.+)$/, (m, x) => `Mehr von ${x}`],
      [/^O PDF do Caderno da Obra de (.+) será salvo no seu aparelho\.$/, (m, x) => `Das PDF des Werkhefts von ${x} wird auf deinem Gerät gespeichert.`]]
  };
  W.I18N_PAD = W.I18N_PAD || {};
  L.forEach(l => { W.I18N_PAD[l] = (P[l] || []).concat(W.I18N_PAD[l] || []); });
})();
