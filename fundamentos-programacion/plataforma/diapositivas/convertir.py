# Dibuja un PPTX como HTML, una página por diapositiva, para imprimirlo a PDF. Uso: python convertir.py entrada.pptx salida.html
# Solo lee las formas que usan estas presentaciones: rectángulos, elipses, líneas, flechas, texto, imágenes y tablas.
import base64, html, posixpath, re, sys, zipfile
import xml.etree.ElementTree as ET

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
EMU = 914400
pul = lambda v: f"{int(v) / EMU:.4f}in"
z = zipfile.ZipFile(sys.argv[1])
TIPOS = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif", "svg": "image/svg+xml"}
tema = {}
for e in ET.fromstring(z.read("ppt/theme/theme1.xml")).find(f"{A}themeElements/{A}clrScheme"):
    c = e[0]
    tema[e.tag.split("}")[1]] = c.get("val") or c.get("lastClr")
tema.update(tx1=tema.get("dk1"), bg1=tema.get("lt1"), tx2=tema.get("dk2"), bg2=tema.get("lt2"))


def color(n):
    """Color CSS de un nodo con srgbClr o schemeClr."""
    if n is None:
        return None
    c = n.find(f"{A}srgbClr")
    v = c.get("val") if c is not None else None
    if c is None:
        c = n.find(f"{A}schemeClr")
        if c is None:
            return None
        v = tema.get(c.get("val"), "000000")
    a = c.find(f"{A}alpha")
    o = int(a.get("val")) / 100000 if a is not None else 1
    return f"rgba({int(v[:2], 16)},{int(v[2:4], 16)},{int(v[4:6], 16)},{o:.3f})"


def relaciones(ruta):
    d, b = posixpath.split(ruta)
    r = f"{d}/_rels/{b}.rels"
    if r not in z.namelist():
        return {}
    return {x.get("Id"): posixpath.normpath(posixpath.join(d, x.get("Target"))) for x in ET.fromstring(z.read(r))}


def imagen(ruta):
    tipo = TIPOS.get(ruta.rsplit(".", 1)[-1].lower(), "application/octet-stream")
    return f"data:{tipo};base64,{base64.b64encode(z.read(ruta)).decode()}"


def texto(tx):
    cuerpo = tx.find(f"{A}bodyPr")
    bp = cuerpo.attrib if cuerpo is not None else {}
    est = [f"padding:{int(bp.get('tIns', 45720)) / EMU:.4f}in {int(bp.get('rIns', 91440)) / EMU:.4f}in {int(bp.get('bIns', 45720)) / EMU:.4f}in {int(bp.get('lIns', 91440)) / EMU:.4f}in"]
    ancla = {"t": "flex-start", "ctr": "center", "b": "flex-end"}.get(bp.get("anchor", "t"), "flex-start")
    sale = []
    for p in tx.findall(f"{A}p"):
        pp = p.find(f"{A}pPr")
        ep = []
        if pp is not None:
            ep.append({"ctr": "text-align:center", "r": "text-align:right", "just": "text-align:justify"}.get(pp.get("algn"), "text-align:left"))
            lin = pp.find(f"{A}lnSpc/{A}spcPct")
            if lin is not None: ep.append(f"line-height:{int(lin.get('val')) / 100000:.3f}")
            lin = pp.find(f"{A}lnSpc/{A}spcPts")
            if lin is not None: ep.append(f"line-height:{int(lin.get('val')) / 100:.2f}pt")
            for tag, css in [("spcBef", "margin-top"), ("spcAft", "margin-bottom")]:
                s = pp.find(f"{A}{tag}/{A}spcPts")
                if s is not None: ep.append(f"{css}:{int(s.get('val')) / 100:.2f}pt")
            if pp.get("marL"): ep.append(f"margin-left:{int(pp.get('marL')) / EMU:.4f}in")
            if pp.get("indent"): ep.append(f"text-indent:{int(pp.get('indent')) / EMU:.4f}in")
        vinetas = pp.find(f"{A}buChar") if pp is not None else None
        runs = ""
        tam = None
        for r in p:
            if r.tag == f"{A}br":
                runs += "<br>"
            elif r.tag in (f"{A}r", f"{A}fld"):
                rp = r.find(f"{A}rPr")
                er = []
                if rp is not None:
                    if rp.get("sz"):
                        tam = int(rp.get("sz")) / 100
                        er.append(f"font-size:{tam:.2f}pt")
                    if rp.get("b") == "1": er.append("font-weight:700")
                    if rp.get("i") == "1": er.append("font-style:italic")
                    if rp.get("u") and rp.get("u") != "none": er.append("text-decoration:underline")
                    if rp.get("spc"): er.append(f"letter-spacing:{int(rp.get('spc')) / 100:.2f}pt")
                    c = color(rp.find(f"{A}solidFill"))
                    if c: er.append(f"color:{c}")
                    f = rp.find(f"{A}latin")
                    if f is not None: er.append(f"font-family:'{f.get('typeface')}'")
                t = r.find(f"{A}t")
                runs += f'<span style="{";".join(er)}">{html.escape(t.text or "") if t is not None else ""}</span>'
        if not runs:
            fin = p.find(f"{A}endParaRPr")
            alto = int(fin.get("sz")) / 100 if fin is not None and fin.get("sz") else 12
            runs = f'<span style="font-size:{alto:.2f}pt">&nbsp;</span>'
        if vinetas is not None:
            runs = f'{html.escape(vinetas.get("char"))} ' + runs
        sale.append(f'<p style="{";".join(ep)}">{runs}</p>')
    sinajuste = "white-space:pre;" if bp.get("wrap") == "none" else ""
    return f'<div class="tx" style="justify-content:{ancla};{sinajuste}{";".join(est)}">{"".join(sale)}</div>'


def forma(sp):
    pr = sp.find(f"{P}spPr")
    xf = pr.find(f"{A}xfrm") if pr is not None else None
    if xf is None:
        return ""
    of, ex = xf.find(f"{A}off"), xf.find(f"{A}ext")
    w, h = int(ex.get("cx")), int(ex.get("cy"))
    est = [f"left:{pul(of.get('x'))};top:{pul(of.get('y'))};width:{pul(w)};height:{pul(h)}"]
    g = pr.find(f"{A}prstGeom")
    tipo = g.get("prst") if g is not None else "rect"
    if pr.find(f"{A}solidFill") is not None: fondo = color(pr.find(f"{A}solidFill"))
    else: fondo = None
    ln = pr.find(f"{A}ln")
    borde = color(ln.find(f"{A}solidFill")) if ln is not None else None
    grosor = int(ln.get("w", 9525)) / 12700 if ln is not None else 0
    extra = ""
    if tipo == "line":
        est = [f"left:{pul(of.get('x'))};top:{pul(of.get('y'))};width:{pul(w)};height:{pul(h)}"]
        extra = f'<svg style="position:absolute;inset:0;overflow:visible" width="100%" height="100%"><line x1="0" y1="0" x2="100%" y2="100%" stroke="{borde or "#000"}" stroke-width="{grosor}pt"/></svg>'
        return f'<div class="s" style="{";".join(est)}">{extra}</div>'
    if fondo: est.append(f"background:{fondo}")
    if borde: est.append(f"border:{grosor:.2f}pt solid {borde};box-sizing:border-box")
    if tipo == "roundRect":
        ajuste = g.find(f"{A}avLst/{A}gd")
        v = int(re.search(r"\d+", ajuste.get("fmla")).group()) if ajuste is not None else 16667
        est.append(f"border-radius:{min(w, h) * v / 100000 / EMU:.4f}in")
    elif tipo == "ellipse":
        est.append("border-radius:50%")
    elif tipo == "rightArrow":
        est.append("clip-path:polygon(0 25%,50% 25%,50% 0,100% 50%,50% 100%,50% 75%,0 75%)")
    tx = sp.find(f"{P}txBody")
    return f'<div class="s" style="{";".join(est)}">{texto(tx) if tx is not None else ""}</div>'


def foto(pic, rel):
    pr = pic.find(f"{P}spPr")
    xf = pr.find(f"{A}xfrm")
    of, ex = xf.find(f"{A}off"), xf.find(f"{A}ext")
    bf = pic.find(f"{P}blipFill")
    b = bf.find(f"{A}blip")
    ruta = rel.get(b.get(f"{R}embed"))
    if not ruta:
        return ""
    est = [f"left:{pul(of.get('x'))};top:{pul(of.get('y'))};width:{pul(ex.get('cx'))};height:{pul(ex.get('cy'))}"]
    g = pr.find(f"{A}prstGeom")
    if g is not None and g.get("prst") == "roundRect":
        est.append("border-radius:.12in;overflow:hidden")
    if g is not None and g.get("prst") == "ellipse":
        est.append("border-radius:50%;overflow:hidden")
    rec = bf.find(f"{A}srcRect")
    if rec is not None and rec.attrib:
        l, t, r_, bo = [int(rec.get(k, 0)) / 1000 for k in ("l", "t", "r", "b")]
        anc, alt = 10000 / (100 - l - r_), 10000 / (100 - t - bo)
        return f'<div class="s" style="{";".join(est)};overflow:hidden"><img src="{imagen(ruta)}" style="position:absolute;width:{anc:.3f}%;height:{alt:.3f}%;left:{-l * anc / 100:.3f}%;top:{-t * alt / 100:.3f}%"></div>'
    return f'<img class="s" src="{imagen(ruta)}" style="{";".join(est)}">'


def tabla(gf):
    xf = gf.find(f"{P}xfrm")
    of, ex = xf.find(f"{A}off"), xf.find(f"{A}ext")
    tb = gf.find(f".//{A}tbl")
    cols = [int(c.get("w")) for c in tb.findall(f"{A}tblGrid/{A}gridCol")]
    h = f'<table style="width:{pul(sum(cols))};border-collapse:collapse;table-layout:fixed"><colgroup>{"".join(f"<col style=width:{pul(c)}>" for c in cols)}</colgroup>'
    for tr in tb.findall(f"{A}tr"):
        h += f'<tr style="height:{pul(tr.get("h"))}">'
        for tc in tr.findall(f"{A}tc"):
            pr = tc.find(f"{A}tcPr")
            e = []
            if pr is not None:
                e.append(f"background:{color(pr.find(f'{A}solidFill')) or 'transparent'}")
                e.append(f"padding:{int(pr.get('marT', 45720)) / EMU:.3f}in {int(pr.get('marR', 91440)) / EMU:.3f}in {int(pr.get('marB', 45720)) / EMU:.3f}in {int(pr.get('marL', 91440)) / EMU:.3f}in")
                for lado, css in [("lnT", "top"), ("lnB", "bottom"), ("lnL", "left"), ("lnR", "right")]:
                    b = pr.find(f"{A}{lado}")
                    c = color(b.find(f"{A}solidFill")) if b is not None else None
                    if c: e.append(f"border-{css}:{int(b.get('w', 9525)) / 12700:.2f}pt solid {c}")
            cuerpo = tc.find(f"{A}txBody")
            interior = texto(cuerpo).replace('class="tx"', 'class="tc"') if cuerpo is not None else ""
            interior = re.sub(r'padding:[^;"]*;?', "", interior)
            h += f'<td style="{";".join(e)}">{interior}</td>'
        h += "</tr>"
    return f'<div class="s" style="left:{pul(of.get("x"))};top:{pul(of.get("y"))};width:{pul(ex.get("cx"))}">{h}</table></div>'


def elementos(raiz, rel, incluir_ph=True):
    sale = ""
    for e in raiz:
        if e.tag == f"{P}sp":
            ph = e.find(f"{P}nvSpPr/{P}nvPr/{P}ph")
            if ph is None or incluir_ph: sale += forma(e)
        elif e.tag == f"{P}pic": sale += foto(e, rel)
        elif e.tag == f"{P}graphicFrame" and e.find(f".//{A}tbl") is not None: sale += tabla(e)
    return sale


def fondo(raiz, rel):
    bg = raiz.find(f"{P}cSld/{P}bg/{P}bgPr")
    if bg is None:
        return None
    c = color(bg.find(f"{A}solidFill"))
    if c: return f"background:{c}"
    b = bg.find(f"{A}blipFill/{A}blip")
    return f"background:url({imagen(rel[b.get(f'{R}embed')])}) center/100% 100%" if b is not None else None


pres = ET.fromstring(z.read("ppt/presentation.xml"))
rp = relaciones("ppt/presentation.xml")
paginas = []
for s in pres.find(f"{P}sldIdLst"):
    ruta = rp[s.get(f"{R}id")]
    x = ET.fromstring(z.read(ruta)); rel = relaciones(ruta)
    capas, est = "", None
    lay = next((v for v in rel.values() if "slideLayout" in v), None)
    if lay:
        xl = ET.fromstring(z.read(lay)); rl = relaciones(lay)
        mas = next((v for v in rl.values() if "slideMaster" in v), None)
        if mas:
            xm = ET.fromstring(z.read(mas)); rm = relaciones(mas)
            est = fondo(xm, rm)
            capas += elementos(xm.find(f"{P}cSld/{P}spTree"), rm, False)
        est = fondo(xl, rl) or est
        capas += elementos(xl.find(f"{P}cSld/{P}spTree"), rl, False)
    est = fondo(x, rel) or est or "background:#fff"
    capas += elementos(x.find(f"{P}cSld/{P}spTree"), rel)
    paginas.append(f'<section style="{est}">{capas}</section>')
tam = pres.find(f"{P}sldSz")
css = f"""@page{{size:{pul(tam.get('cx'))} {pul(tam.get('cy'))};margin:0}}*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}html,body{{margin:0}}
section{{position:relative;width:{pul(tam.get('cx'))};height:{pul(tam.get('cy'))};overflow:hidden;break-after:page;font-family:Arial,'Liberation Sans',sans-serif}}
.s{{position:absolute}}.tx{{position:absolute;inset:0;display:flex;flex-direction:column;box-sizing:border-box}}.tc{{display:flex;flex-direction:column}}p{{margin:0;white-space:pre-wrap}}"""
open(sys.argv[2], "w", encoding="utf8").write(f'<!doctype html><meta charset="utf-8"><style>{css}</style>{"".join(paginas)}')
print(len(paginas), "diapositivas")
