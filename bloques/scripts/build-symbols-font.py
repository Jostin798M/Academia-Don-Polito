#!/usr/bin/env python3
"""Genera public/pdf/fonts/BloquesSymbols-Regular.ttf: las flechas y símbolos de Inter (OFL)
que usan las ligaduras al escribir, más tres glifos que Inter no trae y que se componen con
sus propios trazos para que todo tenga el mismo estilo:

    ≡ (U+2261)  dos «=» desplazados: tres barras con la misma separación que «=»
    ≢ (U+2262)  ≡ atravesado por la barra «/»
    ⩵ (U+2A75)  «==» unido: un igual largo (como la ligadura de «==» en las fuentes de código)

La página solo la usa para esos caracteres (unicode-range en styles.css); el PDF la tiene
detrás de Inter en la lista de fuentes. Uso: python3 scripts/build-symbols-font.py
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/pdf/fonts/Inter-Regular.ttf"
OUT = ROOT / "public/pdf/fonts/BloquesSymbols-Regular.ttf"

# Flechas, flechas largas, comparaciones y tipografía de las ligaduras (y sus componentes = y /).
UNICODES = [
    *range(0x2190, 0x2200),  # flechas
    *range(0x27F0, 0x2800),  # flechas largas
    0x2248, 0x2260, 0x2264, 0x2265, 0x00B1, 0x00D7,  # ≈ ≠ ≤ ≥ ± ×
    0x2014, 0x00A9, 0x00AE, 0x2122,  # — © ® ™
    0x003D, 0x002F,  # = y / (componentes)
]

font = TTFont(SRC)
opts = Options()
opts.layout_features = []
opts.name_IDs = ["*"]
opts.notdef_outline = True
opts.glyph_names = True
sub = Subsetter(opts)
sub.populate(unicodes=UNICODES)
sub.subset(font)

cmap = font.getBestCmap()
gs = font.getGlyphSet()
glyf = font["glyf"]
hmtx = font["hmtx"]


def bounds(name):
    pen = BoundsPen(gs)
    gs[name].draw(pen)
    return pen.bounds


eq = cmap[ord("=")]
sl = cmap[ord("/")]
eq_adv, eq_lsb = hmtx[eq]
x0, y0, x1, y1 = bounds(eq)
# Grosor de cada barra del «=» (de la mitad inferior del contorno) y distancia entre barras.
pen_glyph = glyf[eq]
coords = pen_glyph.getCoordinates(glyf)[0]
ys = sorted({y for _, y in coords})
bar = ys[1] - ys[0] if len(ys) >= 4 else (y1 - y0) / 4
step = (y1 - y0) - bar  # de una barra a la siguiente


def composite(parts, advance):
    g = Glyph()
    g.numberOfContours = -1
    g.components = []
    for name, dx, dy in parts:
        c = GlyphComponent()
        c.glyphName = name
        c.x, c.y = round(dx), round(dy)
        c.flags = 0x4  # ROUND_XY_TO_GRID
        g.components.append(c)
    return g, advance


def add(name, code, glyph_adv):
    glyph, adv = glyph_adv
    font.getGlyphOrder().append(name)
    glyf[name] = glyph
    glyf[name].recalcBounds(glyf)
    hmtx[name] = (adv, glyf[name].xMin)
    for t in font["cmap"].tables:
        if t.isUnicode():
            t.cmap[code] = name


# ≡: un «=» bajado media separación y otro subido media separación → tres barras.
add("uni2261", 0x2261, composite([(eq, 0, -step / 2), (eq, 0, step / 2)], eq_adv))
# ≢: ≡ con la barra «/» centrada encima.
sx0, sy0, sx1, sy1 = bounds(sl)
cx = (x0 + x1) / 2 - (sx0 + sx1) / 2
cy = (y0 + y1) / 2 - (sy0 + sy1) / 2
add("uni2262", 0x2262, composite([(eq, 0, -step / 2), (eq, 0, step / 2), (sl, cx, cy)], eq_adv))
# ⩵: «==» unido (el segundo «=» empieza donde acaba el primero).
width = x1 - x0
add("uni2A75", 0x2A75, composite([(eq, 0, 0), (eq, width, 0)], round(eq_adv + width)))

font["maxp"].numGlyphs = len(font.getGlyphOrder())

# Nombre propio: es una fuente derivada (OFL): no usa el nombre de la original.
name = font["name"]
for rec in list(name.names):
    if rec.nameID in (1, 3, 4, 6, 16, 17):
        name.removeNames(nameID=rec.nameID)
for nid, value in ((1, "Bloques Symbols"), (2, "Regular"), (3, "Bloques Symbols Regular"), (4, "Bloques Symbols Regular"), (6, "BloquesSymbols-Regular")):
    name.setName(value, nid, 3, 1, 0x409)
    name.setName(value, nid, 1, 0, 0)

font.save(OUT)
print(f"{OUT.relative_to(ROOT)}: {len(font.getGlyphOrder())} glifos, {OUT.stat().st_size // 1024} KB")
