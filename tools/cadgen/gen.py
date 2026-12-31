import json, sys, os, io, shutil
from PIL import Image
from playwright.sync_api import sync_playwright

REPO = '/home/claude/lidomar-me.github.io'
AQUI = os.path.dirname(os.path.abspath(__file__))
s = open(f'{REPO}/data.js').read(); D = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
CAD = {c['slug']: c for c in D['cadernos'].values()}

def hx(c): c = c.lstrip('#'); return [int(c[i:i + 2], 16) for i in (0, 2, 4)]
def mix(a, b, t):  # t = peso de a
    a, b = hx(a), hx(b); return '#' + ''.join(f'{round(x * t + y * (1 - t)):02x}' for x, y in zip(a, b))

def paleta(c):
    c0, c1, c2, c3 = c
    return {
        'papel': mix(c1, '#ffffff', .18), 'lateral': mix(c1, '#ffffff', .45), 'cartao': mix(c1, '#ffffff', .07),
        'aba': mix(c0, '#ffffff', .45), 'linha': mix(c0, '#ffffff', .55), 'acento': mix(c0, c2, .45),
        'escuro': mix(c3, '#000000', .85), 'suave': mix(c3, '#ffffff', .62), 'link': mix(c2, '#1d5f8a', .5)}

def dados(a):
    c = CAD[a['slug']]
    return {'titulo': a['titulo'], 'sub': c.get('sub') or a.get('desc') or '', 'ano': a.get('ano', ''),
            'capa': 'file://' + REPO + '/' + a['capa'] + '-720.webp', 'links': [l for l in (a.get('links') or []) if l[1].startswith('http')],
            'nf': len(c['faixas']), 'secoes': c['secoes'], 'finais': c['finais'], 'atos': c['atos'],
            'faixas': c['faixas'], 'rotulos': c.get('rotulos') or {}, 'semLetra': c.get('semLetra'), 'pal': paleta(a.get('cores') or ['#C3A78D', '#DFD0C2', '#433222', '#2B2016'])}

def gera(pw, a, saida_tmp):
    tpl = open(f'{AQUI}/tpl.html').read().replace('url(F/', f'url(file://{AQUI}/node_modules/@fontsource/')
    html = tpl.replace('__DADOS__', json.dumps(dados(a), ensure_ascii=False))
    f = f'{saida_tmp}/{a["slug"]}.html'; open(f, 'w').write(html)
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 975, 'height': 1734})
    pg.goto('file://' + f); pg.wait_for_function('window.PRONTO'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(400)
    mapa = pg.evaluate('MAPA()')
    dest = f'{REPO}/cadernos/folhear/{a["slug"]}'; shutil.rmtree(dest, ignore_errors=True); os.makedirs(dest)
    for i in range(mapa['n']):
        png = pg.locator(f'#p{i}').screenshot()
        Image.open(io.BytesIO(png)).convert('RGB').save(f'{dest}/{i + 1:02d}.webp', 'WEBP', quality=80, method=6)
    json.dump(mapa, open(f'{dest}/mapa.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    pg.emulate_media(media='print')
    pg.pdf(path=f'{REPO}/cadernos/{a["slug"]}.pdf', width='975px', height='1734px', print_background=True, margin={'top': '0', 'bottom': '0', 'left': '0', 'right': '0'})
    b.close()
    import voltar; voltar.carimba(f'{REPO}/cadernos/{a["slug"]}.pdf', f'https://lidomar.art/#a-{a["slug"]}', a['titulo'])
    return mapa['n']

if __name__ == '__main__':
    alvo = sys.argv[1:]
    lista = [a for a in D['albuns'] if a['status'] == 'publicado' and not a.get('folhear') and a['slug'] in CAD and (not alvo or a['slug'] in alvo)]
    os.makedirs('/tmp/cadgen', exist_ok=True)
    with sync_playwright() as pw:
        for a in lista: print(a['slug'], gera(pw, a, '/tmp/cadgen'), flush=True)
