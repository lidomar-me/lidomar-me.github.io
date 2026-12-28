"""Manifesto de "Ler sem internet" de cada livro da Literatura.

Para cada livro de D.livros (data.js) com "offline": true, escreve literatura/<slug>/manifesto.json com
todos os arquivos que o livro usa (HTML, CSS e JS com a versão ?v= exata que a página pede, StPageFlip,
fontes, imagens, sons e capas). O PDF não entra. Cada arquivo leva o seu resumo (h) e tamanho (b): o
aparelho, ao abrir com internet, baixa só o que mudou.

Uso: python3 tools/livros/manifesto.py      (o tools/versao.sh já chama)
"""
import os, re, json, hashlib

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def resumo(caminho):
    with open(caminho, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()[:12]

def livros():
    s = open(os.path.join(RAIZ, 'data.js'), encoding='utf-8').read()
    d = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
    return [l for l in d.get('livros', []) if l.get('offline')]

def manifesto(slug):
    pasta = os.path.join(RAIZ, 'literatura', slug)
    base = f'/literatura/{slug}/'
    html = open(os.path.join(pasta, 'index.html'), encoding='utf-8').read()
    arq = []
    def poe(url, caminho):
        arq.append({'u': url, 'h': resumo(caminho), 'b': os.path.getsize(caminho)})
    # a página (pelo endereço da pasta) e o que ela pede com ?v=; a edição em inglês (en/), se houver, vai junto
    paginas = [(base, os.path.join(pasta, 'index.html'))]
    if os.path.isfile(os.path.join(pasta, 'en', 'index.html')): paginas.append((base + 'en/', os.path.join(pasta, 'en', 'index.html')))
    for pag, cam_pag in paginas:
        html = open(cam_pag, encoding='utf-8').read()
        poe(pag, cam_pag)
        for ref in re.findall(r'(?:src|href)="([^"#]+\?v=[^"]+)"', html):
            u = ref if ref.startswith('/') else os.path.normpath(pag + ref.split('?')[0]) + '?' + ref.split('?', 1)[1]
            caminho = os.path.join(RAIZ, u.split('?')[0].lstrip('/'))
            if os.path.isfile(caminho) and not caminho.lower().endswith('.pdf') and u not in {a['u'] for a in arq}:
                poe(u, caminho)
        for ref in re.findall(r'<script src="(/vendor/[^"?]+)"', html):
            if ref not in {a['u'] for a in arq}: poe(ref, os.path.join(RAIZ, ref.lstrip('/')))
    # fontes, imagens, sons e capas da pasta do livro (sem PDF, sem o próprio manifesto)
    vistos = {a['u'].split('?')[0] for a in arq}
    for raiz, _, nomes in os.walk(pasta):
        for n in sorted(nomes):
            if n.lower().endswith(('.pdf', '.md')) or n in ('manifesto.json', 'index.html', 'livro.css', 'livro.js'):
                continue
            cam = os.path.join(raiz, n)
            u = '/' + os.path.relpath(cam, RAIZ).replace(os.sep, '/')
            if u not in vistos:
                poe(u, cam)
    arq.sort(key=lambda a: a['u'])
    versao = hashlib.sha1(json.dumps(arq, sort_keys=True).encode()).hexdigest()[:12]
    m = {'livro': slug, 'versao': versao, 'bytes': sum(a['b'] for a in arq), 'arquivos': arq}
    with open(os.path.join(pasta, 'manifesto.json'), 'w', encoding='utf-8') as f:
        json.dump(m, f, ensure_ascii=False, separators=(',', ':'))
    return m

if __name__ == '__main__':
    for l in livros():
        m = manifesto(l['slug'])
        print(f"manifesto {l['slug']}: {len(m['arquivos'])} arquivos, {m['bytes'] / 1e6:.1f} MB, versão {m['versao']}")
