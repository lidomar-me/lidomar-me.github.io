"""Capas em JPG para a tela bloqueada (23/12/2026).
O iPhone só mostra a capa grande na tela bloqueada (com o fundo tingido pela cor da capa) quando a arte do
Media Session é JPG/PNG. Gera, ao lado de cada capa .webp, a versão .jpg:
  img/capas/<x>-1200.webp → <x>-1024.jpg · img/capas/<x>-720.webp → <x>-720.jpg · <imgBase>-540.webp → <imgBase>-540.jpg
Só cria o que falta; roda sozinho pelo tools/versao.sh."""
import glob, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(R)
n = 0
def jpg(src, dst, lado=None):
    global n
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src): return
    im = Image.open(src).convert('RGB')
    if lado and max(im.size) > lado: im = im.resize((lado, round(im.size[1] * lado / im.size[0])), Image.LANCZOS)
    im.save(dst, 'JPEG', quality=86, optimize=True, progressive=True); n += 1
for f in glob.glob('img/capas/*-1200.webp'): jpg(f, f[:-10] + '-1024.jpg', 1024)
for f in glob.glob('img/capas/*-720.webp'): jpg(f, f[:-5] + '.jpg')
for f in glob.glob('img/faixas/*-720.webp'): jpg(f, f[:-5] + '.jpg')   # imagens de faixa em 320/720/1200 (Eras)
for f in glob.glob('img/**/*-540.webp', recursive=True):
    if not f.startswith('img/capas/'): jpg(f, f[:-5] + '.jpg')
print(f'capas jpg: {n} novas')
