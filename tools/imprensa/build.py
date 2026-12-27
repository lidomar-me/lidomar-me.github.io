#!/usr/bin/env python3
"""LIDOMAR PRESS · gera a área de imprensa estática em /imprensa/ (24/12/2026).

Uso: python3 tools/imprensa/build.py [<foto em alta resolução>]
Páginas: /imprensa/ (pt), /imprensa/en/, /imprensa/es/, /imprensa/de/ e, para cada obra de tools/imprensa/textos.py,
/imprensa/<obra>/ e /imprensa/<lg>/<obra>/. Cada página tem título, descrição, Open Graph, Twitter Card, canonical,
hreflang e JSON-LD. Gera também os kits em ZIP (imprensa/kit/) e as entradas do sitemap.
Para uma obra nova: acrescente-a em OBRAS (textos.py) e rode de novo."""
import html, io, json, os, re, sys, zipfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textos as T

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(R)
SITE = 'https://lidomar.art'
E = lambda s: html.escape(str(s), quote=True)
s = open('data.js', encoding='utf-8').read(); D = json.loads(s[s.index('=') + 1:s.rstrip().rindex(';')])
BY = {a['slug']: a for a in D['albuns']}; LV = {l['slug']: l for l in D['livros']}
LOC = {'pt': 'pt_BR', 'en': 'en_US', 'es': 'es_ES', 'de': 'de_DE'}
HL = {'pt': 'pt-BR', 'en': 'en', 'es': 'es', 'de': 'de'}
NOME_L = {'pt': 'Português', 'en': 'English', 'es': 'Español', 'de': 'Deutsch'}
EMAIL = 'imprensa@lidomar.art'
import hashlib   # versão pelo conteúdo dos estilos e do script da área
VER = hashlib.md5(b''.join(open(f, 'rb').read() for f in ('site.css', 'imprensa/imprensa.css', 'imprensa/imprensa.js'))).hexdigest()[:10]

def url(lg, obra=None):
    return '/imprensa/' + ('' if lg == 'pt' else lg + '/') + (obra + '/' if obra else '')

# ---------------- imagens e kits ----------------
os.makedirs('imprensa/img', exist_ok=True); os.makedirs('imprensa/kit', exist_ok=True)
FOTO = sys.argv[1] if len(sys.argv) > 1 else None
def jpg(src, dst, lado, q=86):
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src): return dst
    im = Image.open(src).convert('RGB'); w, h = im.size
    if max(w, h) > lado: im = im.resize((round(w * lado / max(w, h)), round(h * lado / max(w, h))), Image.LANCZOS)
    im.save(dst, 'JPEG', quality=q, optimize=True, progressive=True); return dst
if FOTO:
    jpg(FOTO, 'imprensa/img/lidomar-foto-alta.jpg', 4000, 90)
    jpg(FOTO, 'imprensa/img/lidomar-foto-1600.jpg', 1600)
    im = Image.open(FOTO).convert('RGB'); w, h = im.size; k = min(w, h)
    cx = min(max(int(w * 0.62) - k // 2, 0), w - k)  # rosto um pouco à direita
    sq = im.crop((cx, 0, cx + k, k)).resize((1200, 1200), Image.LANCZOS); sq.save('imprensa/img/lidomar-foto-quadrada.jpg', 'JPEG', quality=86, optimize=True)
    Image.open('imprensa/img/lidomar-foto-1600.jpg').resize((800, round(800 * h / w)), Image.LANCZOS).save('imprensa/img/lidomar-foto-800.webp', 'WEBP', quality=82)
assert os.path.exists('imprensa/img/lidomar-foto-alta.jpg'), 'rode com a foto em alta resolução na primeira vez'

def nome_arq(p):
    b = os.path.basename(p).rsplit('.', 1)[0]
    return re.sub(r'-(\d{3,4})$', '', b) if 'capa-card' not in p else p.split('/')[-2] + '-capa'

def thumb(p, obra):
    os.makedirs(f'imprensa/img/{obra}', exist_ok=True)
    b = nome_arq(p); t = f'imprensa/img/{obra}/{b}-480.webp'; g = f'imprensa/img/{obra}/{b}.jpg'
    if not os.path.exists(t) or os.path.getmtime(t) < os.path.getmtime(p):
        im = Image.open(p).convert('RGB'); im.thumbnail((480, 480), Image.LANCZOS); im.save(t, 'WEBP', quality=80)
    jpg(p, g, 2000, 88)
    return t, g

def txt_release(o, lg):
    r = o['release'][lg]; U = T.UI[lg]
    return '\n\n'.join([r[0].upper()] + r[1:] + [f"{U['ouvir']}: {SITE}{url(lg, o['slug'])}", f"{U['contato']}: {EMAIL}"])

def zip_obra(o, imgs):
    z = f"imprensa/kit/lidomar-{o['slug']}-imprensa.zip"
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as Z:
        for lg in T.L:
            Z.writestr(f'release-{lg}.txt', txt_release(o, lg) + '\n')
        Z.write(jpg(o['capa'], f"imprensa/img/{o['slug']}/capa.jpg", 2000, 90), 'capa.jpg')
        for t, g in imgs: Z.write(g, 'imagens/' + os.path.basename(g))
        Z.write('imprensa/img/lidomar-foto-alta.jpg', 'autor/lidomar-foto.jpg')
        Z.writestr('LEIA-ME.txt', '\n\n'.join(T.UI[lg]['direitos_txt'] for lg in T.L) + '\n')
    return z

def zip_autor():
    z = 'imprensa/kit/lidomar-autor-imprensa.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as Z:
        Z.write('imprensa/img/lidomar-foto-alta.jpg', 'lidomar-foto-alta.jpg')
        Z.write('imprensa/img/lidomar-foto-quadrada.jpg', 'lidomar-foto-quadrada.jpg')
        for lg in T.L:
            U = T.UI[lg]
            Z.writestr(f'bio-{lg}.txt', '\n\n'.join([U['bio_curta'].upper(), T.BIO_CURTA[lg], U['bio_completa'].upper(), *T.BIO_COMPLETA[lg],
                                                      U['processo'].upper(), *T.PROCESSO[lg], f'{SITE}{url(lg)}', f"{U['contato']}: {EMAIL}"]) + '\n')
        Z.writestr('LEIA-ME.txt', '\n\n'.join(T.UI[lg]['direitos_txt'] for lg in T.L) + '\n')
    return z

# ---------------- HTML ----------------
def cabeca(lg, titulo, desc, img, caminho, alts, ld):
    alt = ''.join(f'<link rel="alternate" hreflang="{HL[l]}" href="{SITE}{u}">' for l, u in alts.items()) + f'<link rel="alternate" hreflang="x-default" href="{SITE}{alts["pt"]}">'
    return f'''<!DOCTYPE html>
<html lang="{HL[lg]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(titulo)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}{caminho}">
{alt}
<meta property="og:type" content="website"><meta property="og:site_name" content="Lidomar"><meta property="og:locale" content="{LOC[lg]}">
<meta property="og:title" content="{E(titulo)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{SITE}{caminho}">
<meta property="og:image" content="{SITE}/{img}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(titulo)}"><meta name="twitter:description" content="{E(desc)}"><meta name="twitter:image" content="{SITE}/{img}">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caladea:ital@0;1&family=Cinzel:wght@500;600&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css?v={VER}"><link rel="stylesheet" href="/imprensa/imprensa.css?v={VER}">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body class="pr">'''

def topo(lg, alts):
    U = T.UI[lg]
    langs = ''.join(f'<a href="{alts[l]}" hreflang="{HL[l]}"{" aria-current=\"true\"" if l == lg else ""} data-lg="{l}">{l.upper()}</a>' for l in T.L)
    return f'''<header class="pr-topo"><a class="assin" href="/" aria-label="Lidomar"><span class="orn"></span>LIDOMAR<span class="orn"></span></a>
<nav class="pr-lg" aria-label="{E(U['idioma'])}">{langs}</nav><a class="btn contorno pr-volta" href="/">{E(U['voltar'])}</a></header>
<main class="pr-main" id="conteudo">'''

def rodape(lg):
    U = T.UI[lg]
    return f'''</main>
<footer class="pr-rod"><p class="assin small"><span class="orn"></span>LIDOMAR<span class="orn"></span></p><p>{E(U['assinatura'])}</p>
<p><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="{url(lg)}#contato">{E(U['contato'])}</a> · <a href="/privacidade.html">{E(U['privacidade'])}</a></p></footer>
<script src="/imprensa/imprensa.js?v={VER}"></script>
</body></html>
'''

def form(lg, obra=''):
    U = T.UI[lg]; M = T.MOTIVOS[lg]
    obras = [('', U['f_geral'])] + [(o['slug'], o['titulo'][lg]) for o in T.OBRAS]
    return f'''<section class="pr-sec pr-contato" id="contato"><h2>{E(U['contato'])}</h2><p>{E(U['contato_txt'])}</p>
<p class="pr-mail">{E(U['ou_email'])} <a href="mailto:{EMAIL}">{EMAIL}</a></p>
<form class="pr-form" data-pr-form data-lg="{lg}" novalidate>
 <label>{E(U['f_nome'])}<input name="nome" required maxlength="120" autocomplete="name"></label>
 <label>{E(U['f_veiculo'])}<input name="veiculo" required maxlength="160" autocomplete="organization"></label>
 <label>{E(U['f_pais'])}<input name="pais" required maxlength="80" autocomplete="country-name"></label>
 <label>{E(U['f_email'])}<input name="email" type="email" required maxlength="160" autocomplete="email"></label>
 <label>{E(U['f_tel'])}<input name="tel" maxlength="40" autocomplete="tel"></label>
 <label>{E(U['f_obra'])}<select name="obra">{''.join(f'<option value="{E(v)}"{" selected" if v == obra else ""}>{E(t)}</option>' for v, t in obras)}</select></label>
 <label>{E(U['f_motivo'])}<select name="motivo" required>{''.join(f'<option value="{i}">{E(m)}</option>' for i, m in enumerate(M))}</select></label>
 <label class="larga">{E(U['f_assunto'])}<input name="assunto" required maxlength="160"></label>
 <label class="larga">{E(U['f_msg'])}<textarea name="msg" required maxlength="5000" rows="6"></textarea></label>
 <label class="pr-hp" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label>
 <div class="pr-ts larga" data-turnstile></div>
 <p class="pr-lgpd larga">{E(U['f_lgpd'])} <a href="/privacidade.html">{E(U['privacidade'])}</a>.</p>
 <div class="larga pr-env"><button class="btn cheio" type="submit">{E(U['f_enviar'])}</button><span class="pr-st" role="status" data-ok="{E(U['f_ok'])}" data-erro="{E(U['f_erro'])} {EMAIL}."></span></div>
</form></section>'''

def secao(t, corpo, id_=''):
    return f'<section class="pr-sec"{f" id=\"{id_}\"" if id_ else ""}><h2>{E(t)}</h2>{corpo}</section>'
P = lambda ps: ''.join(f'<p>{E(p)}</p>' for p in ps)

def capa_obra(o):
    return '/' + o['capa']

def pagina_inicial(lg):
    U = T.UI[lg]; alts = {l: url(l) for l in T.L}
    pessoa = {'@context': 'https://schema.org', '@type': 'Person', 'name': 'Lidomar', 'alternateName': 'Lidomar Antonio Bison', 'url': SITE, 'image': f'{SITE}/imprensa/img/lidomar-foto-1600.jpg',
              'description': T.BIO_CURTA[lg], 'jobTitle': {'pt': 'Criador de conteúdo digital, compositor e autor', 'en': 'Digital content creator, composer and author', 'es': 'Creador de contenido digital, compositor y autor', 'de': 'Digitaler Content Creator, Komponist und Autor'}[lg],
              'sameAs': [l[1] for l in D['artista']['links']], 'email': EMAIL,
              'subjectOf': [{'@type': 'WebPage', 'url': SITE + url(lg, o['slug']), 'name': o['titulo'][lg]} for o in T.OBRAS]}
    tit = f"{U['press_title']} · {U['assinatura']}"
    h = cabeca(lg, tit, T.BIO_CURTA[lg][:155].rsplit(' ', 1)[0] + '…', 'imprensa/img/lidomar-foto-1600.jpg', url(lg), alts, pessoa) + topo(lg, alts)
    kits = ''.join(f'''<a class="pr-obra" href="{url(lg, o['slug'])}"><img src="{capa_obra(o)}" alt="" width="320" height="320" loading="lazy"><span><small>{E(o['tipo'][lg])}</small><b>{E(o['titulo'][lg])}</b><em>{E(o['curta'][lg])}</em></span></a>''' for o in T.OBRAS)
    pub = [a for a in D['albuns'] if a['status'] == 'publicado' and not a.get('coletanea') and a.get('capa')]
    cat = ''.join(f'<li><a href="/?a={E(a["slug"])}"><img src="/{E(a["capa"])}-320.webp" alt="" width="160" height="160" loading="lazy"><span>{E((a.get("tituloTr") or {}).get(lg) or a["titulo"])}</span></a></li>' for a in pub)
    livs = ''.join(f'<li><a href="{E(l["url"] if l["url"].startswith("/") else "/" + l["url"])}"><img src="{E(l["capa"] if l["capa"].startswith("/") else "/" + l["capa"])}" alt="" width="160" height="160" loading="lazy"><span>{E(l["titulo"])}</span></a></li>' for l in D['livros'])
    # Cadernos da Obra em PDF: no site ficam só aqui, na área de imprensa
    nomeArq = lambda a: re.sub(r'[?\\/:*"<>|]', '', a['titulo']).strip() + ' - Caderno da Obra.pdf'
    cads = ''.join(f'<li><a href="/{E(a["cadPdf"])}" download="{E(nomeArq(a))}"><img src="/{E(a["capa"])}-320.webp" alt="" width="64" height="64" loading="lazy"><span>{E((a.get("tituloTr") or {}).get(lg) or a["titulo"])}</span><small>PDF</small></a></li>'
                   for a in D['albuns'] if a.get('cadPdf') and a['status'] == 'publicado')
    hist = sorted([(a['lanca'][:10], (a.get('tituloTr') or {}).get(lg) or a['titulo'], '/?a=' + a['slug']) for a in D['albuns'] if a.get('lanca')], reverse=True)
    fmt = lambda d: f'{d[8:10]}/{d[5:7]}/{d[:4]}'
    h += f'''<section class="pr-hero"><div><span class="rot">LIDOMAR PRESS</span><h1 class="pg-tit">{E(U['imprensa'])}</h1><p class="pr-ass">{E(U['assinatura'])}</p><p>{E(U['intro'])}</p>
<p class="pr-acoes"><a class="btn cheio" href="#contato">{E(U['contato'])}</a><a class="btn contorno" href="/imprensa/kit/lidomar-autor-imprensa.zip" download>{E(U['kit_geral'])}</a></p></div>
<figure class="pr-foto"><img src="/imprensa/img/lidomar-foto-800.webp" alt="Lidomar" width="800" height="580"><figcaption><a href="/imprensa/img/lidomar-foto-alta.jpg" download>{E(U['baixar_foto'])}</a> · <a href="/imprensa/img/lidomar-foto-quadrada.jpg" download>1200 × 1200</a></figcaption></figure></section>
{secao(U['bio_curta'], f'<p class="pr-lead">{E(T.BIO_CURTA[lg])}</p><button class="btn contorno" data-copia="bio-curta">{E(U["copiar"])}</button><textarea hidden id="bio-curta">{E(T.BIO_CURTA[lg])}</textarea>')}
{secao(U['obras_kit'], f'<div class="pr-obras">{kits}</div>')}
{secao(U['projeto'], P(T.PROJETO[lg]))}
{secao(U['livros_interativos'], P([T.LIVROS_INT[lg]]))}
{secao(U['processo'], P(T.PROCESSO[lg]))}
{secao(U['bio_completa'], P(T.BIO_COMPLETA[lg]))}
{secao(U['catalogo'], f'<ul class="pr-cat">{cat}</ul><ul class="pr-cat">{livs}</ul>')}
{secao(U['cadernos'], f'<p>{E(U["cadernos_txt"])}</p><ul class="pr-cad">{cads}</ul>', 'cadernos')}
{secao(U['historico'], '<ul class="pr-hist">' + ''.join(f'<li><time datetime="{d}">{fmt(d)}</time><a href="{E(u)}">{E(t)}</a></li>' for d, t, u in hist) + '</ul>')}
{secao(U['materias'], f'<p class="pr-vazio">{E(U["materias_vazio"])}</p>')}
{form(lg)}'''
    return h + rodape(lg)

def pagina_obra(o, lg, imgs):
    U = T.UI[lg]; alts = {l: url(l, o['slug']) for l in T.L}; slug = o['slug']; A = BY[o['album']]
    r = o['release'][lg]; tit = f"{o['titulo'][lg]} · {U['imprensa']} · Lidomar"
    ld = [{'@context': 'https://schema.org', '@type': 'MusicAlbum', 'name': o['titulo'][lg], 'byArtist': {'@type': 'Person', 'name': 'Lidomar', 'url': SITE},
           'url': f"{SITE}/?a={o['album']}", 'image': f"{SITE}/{o['og']}", 'genre': o['genero'][lg], 'numTracks': len(A['faixas']), 'datePublished': (A.get('lanca') or '2026')[:10]},
          {'@context': 'https://schema.org', '@type': 'NewsArticle', 'headline': r[0], 'inLanguage': HL[lg], 'author': {'@type': 'Person', 'name': 'Lidomar'}, 'image': f"{SITE}/{o['og']}",
           'datePublished': (A.get('lanca') or '2026-12-24')[:10], 'mainEntityOfPage': SITE + url(lg, slug), 'about': {'@type': 'MusicAlbum', 'name': o['titulo'][lg]}}]
    for ls in o['livros']:
        l = LV[ls]; ld.append({'@context': 'https://schema.org', '@type': 'Book', 'name': l['titulo'], 'author': {'@type': 'Person', 'name': 'Lidomar'}, 'url': SITE + (l['url'] if l['url'].startswith('/') else '/' + l['url']), 'inLanguage': 'en' if l.get('lingua') == 'en' else 'pt-BR'})
    h = cabeca(lg, tit, o['curta'][lg], o['og'], url(lg, slug), alts, ld) + topo(lg, alts)
    rel = txt_release(o, lg)
    links = ''.join(f'<a class="btn contorno" href="{E(u)}">{E(U[k])}{" · " + E((BY.get(u.split("=")[-1]) or {}).get("titulo", "")) if k == "ouvir_site" and o.get("album2") else ""}{" · " + E(LV[u.strip("/").split("/")[-1]]["titulo"]) if k == "livro" and len(o["livros"]) > 1 else ""}</a>' for k, u in o['links'])
    cadl = ''.join(f'<a class="btn contorno" href="/{E(BY[s]["cadPdf"])}" download>{E(U["cad_pdf"])}{" · " + E(BY[s]["titulo"]) if o.get("album2") else ""}</a>' for s in [o['album'], o.get('album2')] if s and BY.get(s, {}).get('cadPdf'))
    links += cadl
    plat = ''.join(f'<a href="{E(l[1])}" target="_blank" rel="noopener">{E(l[0])}</a>' for l in A['links'])
    fic = {**o['ficha'], 'genero': o['genero'][lg], 'idioma': o['idioma'][lg]}
    ficha = '<dl class="pr-ficha">' + ''.join(f'<dt>{E(U[k])}</dt><dd>{E(v)}</dd>' for k, v in fic.items()) + '</dl>'
    gal = ''.join(f'<li><a href="/{E(g)}" download><img src="/{E(t)}" alt="" width="240" height="240" loading="lazy"></a></li>' for t, g in imgs)
    h += f'''<p class="pr-migalha"><a href="{url(lg)}">{E(U['imprensa'])}</a> › {E(o['titulo'][lg])}</p>
<section class="pr-hero obra"><div><span class="rot">{E(o['tipo'][lg])} · Lidomar</span><h1 class="pg-tit">{E(o['titulo'][lg])}</h1><p class="pr-lead">{E(o['curta'][lg])}</p>
<p class="pr-acoes"><a class="btn cheio" href="/imprensa/kit/lidomar-{slug}-imprensa.zip" download>{E(U['kit'])}</a><button class="btn contorno" data-copia="release">{E(U['copiar'])}</button></p></div>
<figure class="pr-capa"><img src="{capa_obra(o)}" alt="{E(o['titulo'][lg])}" width="720" height="720"><figcaption><a href="/imprensa/img/{slug}/capa.jpg" download>{E(U['baixar_foto'])}</a></figcaption></figure></section>
<section class="pr-sec pr-release"><h2>{E(U['release'])}</h2><h3>{E(r[0])}</h3>{P(r[1:])}<textarea hidden id="release">{E(rel)}</textarea></section>
{secao(U['diferenciais'], '<ul class="pr-lista">' + ''.join(f'<li>{E(x)}</li>' for x in o['difer'][lg]) + '</ul>')}
{secao(U['ouvir'], f'<p class="pr-acoes">{links}</p><p class="pr-plat"><b>{E(U["plataformas"])}:</b> {plat}</p>')}
{secao(U['ficha'], ficha)}
{secao(U['imagens'], f'<ul class="pr-gal">{gal}</ul>')}
{secao(U['pautas'], '<ul class="pr-lista">' + ''.join(f'<li>{E(x)}</li>' for x in o['pautas'][lg]) + '</ul>')}
{secao(U['direitos'], f'<p>{E(U["direitos_txt"])}</p>')}
{form(lg, slug)}
<p class="pr-migalha"><a href="{url(lg)}">‹ {E(U['todas'])}</a></p>'''
    return h + rodape(lg)

# ---------------- gravação ----------------
paginas = []
def grava(caminho, conteudo):
    p = caminho.lstrip('/') + 'index.html'; os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(conteudo); paginas.append(caminho)
zip_autor()
for o in T.OBRAS:
    imgs = [thumb(p, o['slug']) for p in o['imgs']]
    zip_obra(o, imgs)
    for lg in T.L: grava(url(lg, o['slug']), pagina_obra(o, lg, imgs))
for lg in T.L: grava(url(lg), pagina_inicial(lg))
# sitemap
sm = open('sitemap.xml', encoding='utf-8').read()
sm = re.sub(r'\s*<url>\s*<loc>https://lidomar\.art/imprensa/[^<]*</loc>.*?</url>', '', sm, flags=re.S)
novas = ''.join(f'\n  <url>\n    <loc>{SITE}{p}</loc>\n    <lastmod>2026-12-24</lastmod>\n  </url>' for p in sorted(paginas))
sm = sm.replace('</urlset>', novas.lstrip('\n') + '\n</urlset>') if novas else sm
open('sitemap.xml', 'w', encoding='utf-8').write(sm)
tam = {f: os.path.getsize('imprensa/kit/' + f) // 1024 for f in os.listdir('imprensa/kit')}
print(f'ok · {len(paginas)} páginas · kits (KB): {tam}')
