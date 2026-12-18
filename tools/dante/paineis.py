"""9 de Dante · os 27 painéis do retábulo e as imagens do livro "Nove de Dante".
Usado pelo gerador do livro (tools/dante/livro.py) e pelo data.js do álbum (tools/dante/dados.py).
"""
ORDINAL = ['Primeira', 'Segunda', 'Terceira', 'Quarta', 'Quinta', 'Sexta', 'Sétima', 'Oitava', 'Nona']
NOITES = {1: 'A floresta escura', 2: 'Com honra ou nunca', 3: 'O pão alheio', 4: 'Sentença de fogo', 5: 'Brancos e negros',
          6: 'A cidade vazia', 7: 'Fogo mudo', 8: 'A nona hora', 9: 'O primeiro nove'}
URL = '/literatura/nove-de-dante/'

# parte → (arquivo, objeto vermelho, alt); material por parte/noite
RAVENA = {1: ('mestre-ravena', 'a brasa', 'uma vela na janela; a única brasa ainda acesa no braseiro'),
          2: ('01-n2-ravena', 'o fio do bordado', 'duas velas na janela; a freira borda, e o fio do bordado é vermelho'),
          3: ('02-n3-ravena', 'a bacia', 'três velas na janela; o médico ao pé da cama e, num banquinho, a bacia com o sangue vermelho'),
          4: ('03-n4-ravena', 'o manto de prior', 'quatro velas na janela; a arca aberta com o manto vermelho de prior, e Dante olhando a esteira na parede'),
          5: ('04-n5-ravena', 'a romã', 'cinco velas na janela; o médico, na beira da cama, segura uma romã aberta de grãos vermelhos'),
          6: ('05-n6-ravena', 'o pôr do sol', 'seis velas na janela, uma sendo reacesa pela freira; o pôr do sol vermelho na janela'),
          7: ('06-n7-ravena', 'a rosa no travesseiro', 'sete velas na janela; a freira dá de beber a Dante, e uma gota vermelha em forma de rosa mancha o travesseiro'),
          8: ('07-n8-ravena', 'o laço', 'oito velas e a janela aberta para as estrelas; a freira segura uma caixinha, com o laço vermelho no pulso'),
          9: ('08-n9-ravena', 'o laço', 'nove velas e a primeira luz do dia; a freira segura a mão de Dante, com o laço vermelho no pulso')}
MEMORIA = {1: ('09-n1-memoria-floresta', 'o sol entre os pinheiros', 'Dante leva o cavalo pela rédea numa pineta escura à beira da lagoa, seguido por um cão magro; o sol vermelho entre os pinheiros'),
           2: ('10-n2-memoria-honra', 'o selo de cera', 'Dante à escrivaninha, diante de uma janela sobre o rio e a ponte de Verona; a carta dobrada, com o selo de cera vermelho'),
           3: ('11-n3-memoria-pao', 'o estandarte', 'Dante, de barba grisalha, sobe a escada de pedra de um palácio com um pão na mão; no alto, a corte e o bufão riem; o estandarte vermelho pende do muro'),
           4: ('12-n4-memoria-sentenca', 'a tocha', 'manhã de neblina na porta de casa: Dante, a cavalo, olha para trás; Gemma, dois meninos e uma menina que aponta; a chama vermelha da tocha'),
           5: ('13-n5-memoria-campaldino', 'o lírio do estandarte', 'a planície de Campaldino antes da batalha: cavaleiros de lança erguida e um jovem com medo na primeira fila; o lírio vermelho do estandarte'),
           6: ('14-n6-memoria-cidade-vazia', 'a rosa no esquife', 'uma rua de Florença vazia ao amanhecer; ao longe, um cortejo fúnebre; um rapaz esconde o rosto contra o muro; a rosa vermelha sobre o esquife'),
           7: ('15-n7-memoria-fogo-mudo', 'a faixa da cintura', 'uma festa de casamento: damas em volta da mesa e, ao centro, uma moça que ri; Dante treme encostado numa coluna; a faixa vermelha da cintura dela'),
           8: ('16-n8-memoria-nona-hora', 'o coração em chamas', 'uma rua de Florença à tarde: Beatriz, de branco, entre duas damas, cumprimenta Dante, que para e se curva; no céu, o coração em chamas vermelho'),
           9: ('mestre-primeiro-olhar', 'o vestido', 'a festa de maio: o menino Dante e a menina Beatriz, aos nove anos, frente a frente entre músicos e flores; o vestido vermelho dela')}
VISAO = {1: ('17-n1-visao-porta', 'os olhos de Caronte', 'Dante e Virgílio, de costas, diante de uma porta colossal na rocha; além dela, o rio e o barco de Caronte, de olhos vermelhos'),
         2: ('18-n2-visao-vento', 'o lenço ao vento', 'um vento escuro carrega as almas como um bando de estorninhos; ao centro, os dois amantes de mãos dadas; Dante cai desmaiado; o lenço vermelho ao vento'),
         3: ('19-n3-visao-rio', 'o rio', 'um rio entre margens íngremes, centauros com arcos e uma chuva lenta de fogo; Dante se curva diante do velho mestre; o rio é vermelho'),
         4: ('20-n4-visao-gelo', 'o rosto central de Lúcifer', 'um lago gelado e, ao centro, a figura alada de três rostos presa no gelo; os dois viajantes descem pelo flanco; o rosto do meio é vermelho'),
         5: ('21-n5-visao-praia', 'o sol nascendo', 'uma praia ao amanhecer sob a montanha: quatro estrelas, o velho de barba branca e o barco do anjo cheio de almas; o sol nascendo, vermelho'),
         6: ('22-n6-visao-muro', 'o muro de chamas', 'no alto da montanha, um muro de chamas vermelhas fecha o caminho; Dante hesita e Virgílio aponta através do fogo; embaixo, a porta de três degraus'),
         7: ('23-n7-visao-chama', 'o vestido de Beatriz', 'a floresta divina e a procissão com candelabros, anciãos e o grifo que puxa o carro; no carro, Beatriz de véu branco e vestido vermelho; do outro lado do riacho, Dante'),
         8: ('mestre-visao-ouro', 'o ponto de luz', 'os nove círculos de anjos em volta de um ponto de luz vermelho, e Dante e Beatriz olhando para ele'),
         9: ('24-n9-visao-rosa', 'o manto de Beatriz', 'a rosa branca dos bem-aventurados, fileiras de almas como um anfiteatro e anjos como abelhas; no alto, Beatriz no trono, de manto vermelho; embaixo, Dante')}

def material(parte, n):
    if parte == 'ravena': return 'nogueira escura'
    if parte == 'memoria': return 'madeira cor de mel'
    if n <= 4: return 'madeira carbonizada (Inferno)'
    if n <= 7: return 'madeira cinza (Purgatório)'
    return 'ouro (Paraíso)'

def alt(parte, n):
    arq, verm, cena = {'ravena': RAVENA, 'memoria': MEMORIA, 'visao': VISAO}[parte][n]
    mat = material(parte, n).split(' (')[0]
    if parte == 'ravena':
        return f'Painel entalhado em {mat}: o quarto de Ravena, Dante deitado e a filha freira ao lado; {cena}'
    return f'Painel entalhado em {mat}: {cena}'

# faixas: a memória da noite N é a faixa 10 − N; a visão, a faixa 9 + N
def faixa(parte, n): return 10 - n if parte == 'memoria' else 9 + n
def da_faixa(f):    # faixa → (parte, noite)
    return ('memoria', 10 - f) if f <= 9 else ('visao', f - 9)

EXTRAS = {
    'capa': ('capa-com-titulo', 'Capa: painel entalhado em madeira cor de mel com o título Nove de Dante; o menino Dante e a menina Beatriz, de vestido vermelho, numa festa de maio; embaixo, LIDOMAR e romance'),
    'prefacio': ('28-prefacio-batisterio', 'Painel entalhado em madeira cor de mel: o batistério de São João, em Florença, 1265; um pai apresenta o bebê Dante ao padre, junto à pia de mármore'),
    'epilogo': ('25-epilogo-cantos', 'Painel entalhado em nogueira escura: o quarto vazio, com nove tocos de vela na janela; Jacopo afasta a esteira e revela o nicho dos manuscritos; a freira segura a última folha, amarrada com o laço vermelho'),
    'menino': ('26-final-menino', 'Painel entalhado em madeira cor de mel: uma cidade pequena à noite, com casas, igreja e roças; num morro, um menino de nove anos, de costas, olha o céu estrelado, onde uma única estrela é vermelha'),
    'foto': ('menino-1977', 'Fotografia antiga: o autor, menino de nove anos, em pé diante do altar de uma capela'),
    'posfacio': ('29-posfacio-boccaccio', 'Painel entalhado em madeira cor de mel: Boccaccio lê a Comédia em voz alta numa igreja de Florença, em 1373, para uma plateia atenta'),
    'cronologia': ('30-cronologia-escrivaninha', 'Painel entalhado em nogueira escura: a escrivaninha junto a uma janela aberta para as estrelas, com uma vela, o tinteiro, as folhas e a pena vermelha'),
    'retabulo': ('retabulo-nove-de-dante', 'O Retábulo: os 27 painéis do livro em três fileiras de nove; no alto as visões, no meio as memórias e embaixo o quarto de Ravena, uma coluna para cada noite'),
}
