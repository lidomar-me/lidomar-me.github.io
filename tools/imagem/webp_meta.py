#!/usr/bin/env python3
"""Grava metadados EXIF e XMP (IPTC) num WebP sem recomprimir a imagem (só acrescenta os blocos do formato RIFF).
Uso como módulo: grava(caminho, artista, copyright, descricao, palavras, credito, fonte, licenca_url, ia=True)
"""
import struct
from PIL import Image
from xml.sax.saxutils import escape as x

def _chunks(b):
    i, out = 12, []
    while i + 8 <= len(b):
        tag, n = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]
        out.append((tag, b[i + 8:i + 8 + n])); i += 8 + n + (n & 1)
    return out

def _asc(t):   # EXIF só aceita ASCII: © vira (c), tira acentos; o texto completo, em UTF-8, vai no XMP
    import unicodedata
    t = t.replace('©', '(c)').replace('℗', '(p)').replace('·', '-').replace('—', '-').replace('“', '"').replace('”', '"')
    return unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()

def _exif(artista, copyright, descricao):
    artista, copyright, descricao = _asc(artista), _asc(copyright), _asc(descricao)
    e = Image.Exif()
    e[0x013B] = artista; e[0x8298] = copyright; e[0x010E] = descricao
    return e.tobytes()

def _xmp(artista, copyright, descricao, palavras, credito, fonte, licenca, ia):
    kw = ''.join(f'<rdf:li>{x(k)}</rdf:li>' for k in palavras)
    dst = '<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType>' if ia else ''
    web = f'<xmpRights:WebStatement>{x(licenca)}</xmpRights:WebStatement><xmpRights:Marked>True</xmpRights:Marked>' if licenca else '<xmpRights:Marked>True</xmpRights:Marked>'
    return ('<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
            '<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" '
            'xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/">'
            f'<dc:creator><rdf:Seq><rdf:li>{x(artista)}</rdf:li></rdf:Seq></dc:creator>'
            f'<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">{x(copyright)}</rdf:li></rdf:Alt></dc:rights>'
            f'<dc:description><rdf:Alt><rdf:li xml:lang="x-default">{x(descricao)}</rdf:li></rdf:Alt></dc:description>'
            f'<dc:subject><rdf:Bag>{kw}</rdf:Bag></dc:subject>'
            f'<photoshop:Credit>{x(credito)}</photoshop:Credit><photoshop:Source>{x(fonte)}</photoshop:Source>{web}{dst}'
            '</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>').encode('utf-8')

def grava(p, artista, copyright, descricao, palavras, credito, fonte, licenca, ia=True):
    b = open(p, 'rb').read()
    assert b[:4] == b'RIFF' and b[8:12] == b'WEBP', p
    cs = [c for c in _chunks(b) if c[0] not in (b'EXIF', b'XMP ')]
    if cs[0][0] != b'VP8X':
        w, h = Image.open(p).size
        alfa = cs[0][0] == b'VP8L' and bool(cs[0][1][4] >> 4 & 1)   # bit alpha_is_used do cabeçalho VP8L
        cs.insert(0, (b'VP8X', bytes([0x10 if alfa else 0, 0, 0, 0]) + (w - 1).to_bytes(3, 'little') + (h - 1).to_bytes(3, 'little')))
    v = bytearray(cs[0][1]); v[0] |= 0x08 | 0x04; cs[0] = (b'VP8X', bytes(v))
    cs += [(b'EXIF', _exif(artista, copyright, descricao)), (b'XMP ', _xmp(artista, copyright, descricao, palavras, credito, fonte, licenca, ia))]
    corpo = b''.join(t + struct.pack('<I', len(d)) + d + (b'\0' if len(d) & 1 else b'') for t, d in cs)
    open(p, 'wb').write(b'RIFF' + struct.pack('<I', len(corpo) + 4) + b'WEBP' + corpo)
