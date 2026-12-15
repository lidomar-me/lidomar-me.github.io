"""Acrescenta no topo de cada página do PDF uma faixa com o botão '‹ Voltar ao site' (link para o álbum em lidomar.art)."""
import sys, io, os
from pypdf import PdfReader, PdfWriter, Transformation
from pypdf.annotations import Link
from pypdf.generic import RectangleObject, NameObject, TextStringObject
from reportlab.pdfgen import canvas
from reportlab.lib.colors import Color, white, HexColor

def faixa(w, H, bandh, titulo, rotulo='‹  Voltar ao site'):
    b = io.BytesIO(); c = canvas.Canvas(b, pagesize=(w, bandh))
    c.setFillColor(HexColor('#221a14')); c.rect(0, 0, w, bandh, fill=1, stroke=0)
    bh = bandh * 0.62; bw = bh * 5.6; x0 = w - bw - bandh * 0.32; y0 = (bandh - bh) / 2
    c.setFillColor(HexColor('#c79a45')); c.roundRect(x0, y0, bw, bh, bh / 2, fill=1, stroke=0)
    c.setFillColor(HexColor('#221a14')); c.setFont('Helvetica-Bold', bh * 0.44)
    c.drawCentredString(x0 + bw / 2, y0 + bh * 0.32, rotulo)
    c.setFillColor(Color(1, 1, 1, alpha=0.75)); c.setFont('Helvetica', bh * 0.36)
    c.drawString(bandh * 0.4, y0 + bh * 0.36, (titulo + ' · lidomar.art')[:60])
    c.save(); b.seek(0)
    return PdfReader(b).pages[0], (x0, y0, x0 + bw, y0 + bh)

def carimba(arq, url, titulo, rotulo='‹  Voltar ao site'):
    r = PdfReader(arq); w = PdfWriter(clone_from=r)
    for i, p in enumerate(w.pages):
        for an in p.get('/Annots') or []:
            A = an.get_object().get('/A')
            if A is not None:
                A = A.get_object(); u = A.get('/URI')
                if u and 'lidomar.me' in u: A[NameObject('/URI')] = TextStringObject(u.replace('lidomar.me', 'lidomar.art'))
        mb = p.mediabox; L, B, R, T = float(mb.left), float(mb.bottom), float(mb.right), float(mb.top)
        pw, ph = R - L, T - B; bandh = ph * 0.05
        ov, ret = faixa(pw, ph, bandh, titulo, rotulo)
        p.merge_transformed_page(ov, Transformation().translate(L, T))
        nova = RectangleObject([L, B, R, T + bandh]); p.mediabox = nova; p.cropbox = nova
        if '/TrimBox' in p: p.trimbox = nova
        if '/BleedBox' in p: p.bleedbox = nova
        w.add_annotation(page_number=i, annotation=Link(rect=(L + ret[0], T + ret[1], L + ret[2], T + ret[3]), url=url))
    tmp = arq + '.tmp'; w.write(tmp); os.replace(tmp, arq)

if __name__ == '__main__':
    arq, slug, titulo = sys.argv[1], sys.argv[2], sys.argv[3]
    carimba(arq, f'https://lidomar.art/#a-{slug}', titulo)
