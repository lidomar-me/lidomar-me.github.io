import json, re, sys, unicodedata, difflib
def norm(w): return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', w.lower()).encode('ascii','ignore').decode())
def alinha(letra_txt, ws, dur):
    linhas = [l.strip() for l in letra_txt.split('\n') if l.strip()]
    estrofe_ini = set(); k = 0
    for bloco in letra_txt.strip().split('\n\n'):
        estrofe_ini.add(k); k += len([l for l in bloco.split('\n') if l.strip()])
    L = [(i, norm(w)) for i, l in enumerate(linhas) for w in l.split() if norm(w)]
    R = [(w[0], w[1], norm(w[2])) for w in ws if norm(w[2])]
    # alinhamento global palavra a palavra (programação dinâmica): segue a ordem da letra, aceita palavras parecidas
    m, k = len(L), len(R)
    sim = lambda a, b: 1.0 if a == b else (difflib.SequenceMatcher(None, a, b).ratio() if min(len(a), len(b)) > 2 else 0.0)
    NEG = -1e9
    S = [[0.0] * (k + 1) for _ in range(m + 1)]; B = [[0] * (k + 1) for _ in range(m + 1)]
    for i in range(1, m + 1): S[i][0] = -0.8 * i; B[i][0] = 1
    for j in range(1, k + 1): S[0][j] = -0.3 * j; B[0][j] = 2
    for i in range(1, m + 1):
        a = L[i - 1][1]; Si, Sp = S[i], S[i - 1]
        for j in range(1, k + 1):
            r = sim(a, R[j - 1][2]); d = Sp[j - 1] + (2.0 * r if r >= 0.6 else -1.0)
            u = Sp[j] - 0.8; l = Si[j - 1] - 0.3
            if d >= u and d >= l: Si[j] = d; B[i][j] = 0 if r >= 0.6 else 3
            elif u >= l: Si[j] = u; B[i][j] = 1
            else: Si[j] = l; B[i][j] = 2
    ini = {}; fim = {}; hits = {}; i, j = m, k; pares = []
    while i > 0 and j > 0:
        b = B[i][j]
        if b == 0: pares.append((i - 1, j - 1)); i -= 1; j -= 1
        elif b == 3: i -= 1; j -= 1
        elif b == 1: i -= 1
        else: j -= 1
    for a, b in reversed(pares):
        li = L[a][0]; t0, t1 = R[b][0], R[b][1]
        ini.setdefault(li, t0); fim[li] = t1; hits[li] = hits.get(li, 0) + 1
    # linhas sem acerto: interpola entre vizinhas
    n = len(linhas); st = [ini.get(i) for i in range(n)]
    # linhas não reconhecidas: encostam na próxima linha reconhecida (~4 s por verso), sem passar da anterior
    for i in range(n - 1, -1, -1):
        if st[i] is None:
            prox = st[i + 1] if i + 1 < n else dur
            ant = max([fim.get(j, st[j] or 0) for j in range(i) if st[j] is not None], default=0)
            st[i] = max(ant + 0.3, prox - 4.0)
    for i in range(1, n): st[i] = max(st[i], st[i - 1] + 0.3)   # sempre em ordem
    out = []
    for i in range(n):
        prox = st[i + 1] if i + 1 < n else min(dur, (fim.get(i) or st[i]) + 4)
        e = fim.get(i, min(prox, st[i] + 4.0))
        e = min(max(e + 0.4, st[i] + 1.0), prox) if i + 1 < n else max(e + 0.6, st[i] + 1.5)
        out.append([round(st[i], 2), round(min(e, dur), 2), linhas[i]])
    cob = sum(1 for i in range(n) if hits.get(i, 0)) / max(n, 1)
    return out, cob
if __name__ == '__main__':
    letra = open(sys.argv[1]).read(); ws = json.load(open(sys.argv[2])); dur = float(sys.argv[3])
    out, cob = alinha(letra, ws, dur)
    print('cobertura', round(cob * 100), '%')
    for x in out: print(x)
