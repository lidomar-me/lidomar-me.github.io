"""Imagens de prévia (1200×630) das seções compartilháveis: img/og/s-<chave>.jpg — mosaico de 8 miniaturas."""
import json, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(R)
s = open('data.js', encoding='utf-8').read(); D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
G = D['galeria']['itens']
def est(e, sub=None, n=8): return [i.get('thumb') or i['src'] for i in G if i['estilo'] == e and (sub is None or i.get('sub') == sub)][:n]
alb = [a for a in D['albuns'] if a.get('capa') and a['status'] == 'publicado' and not a.get('coletanea')]
capas = [a['capa'] + '-320.webp' for a in alb]
livros = [l['capa'].lstrip('/') for l in D['livros'] if l['slug'] != 'banquet-of-answers']
obras = []
for sub in ['O Banquete das Respostas', 'Nove de Dante', 'O Ano do Semeador', 'Tem Tampo? Tem Pé?']: obras += est('Obras Literárias', sub, 2)
S = {
 'artes': obras[:3] + est('Ilustração', n=2) + est('Matéria 3D', n=2) + capas[:1],
 'artes-obras-literarias': obras, 'artes-ilustracoes': est('Ilustração'), 'artes-capas': capas[:6] + livros[:2],
 'artes-texturas': est('Matéria 3D', 'Logo', 4) + est('Matéria 3D', 'Ondas', 4), 'artes-paineis': est('Painéis e Retábulos'),
 'musica': capas[:8], 'literatura': livros + obras[:8 - len(livros)],
 'playlists': [f'img/og/p-{p}.jpg' for p in ['refletir', 'relaxar', 'viajar', 'surf', 'dance', 'tensao', 'nativista']] + capas[:1],
}
def sq(p, t):
    im = Image.open(p).convert('RGB'); w, h = im.size; k = min(w, h)
    return im.crop(((w - k) // 2, (h - k) // 2, (w - k) // 2 + k, (h - k) // 2 + k)).resize((t, t), Image.LANCZOS)
for k, L in S.items():
    L = [p for p in L if os.path.exists(p)]
    c = Image.new('RGB', (1200, 630), '#FBF8F2')
    if len(L) <= 2:
        t = 570
        for j, p in enumerate(L): c.paste(sq(p, t), (600 - len(L) * 300 + 15 + j * 600 if len(L) == 2 else 315, 30))
    else:
        L = (L * 8)[:8]; t = 288
        for j, p in enumerate(L): c.paste(sq(p, t), (12 + (j % 4) * 297, 21 + (j // 4) * 300))
    c.save(f'img/og/s-{k}.jpg', quality=84, optimize=True); print(k, len(L))
