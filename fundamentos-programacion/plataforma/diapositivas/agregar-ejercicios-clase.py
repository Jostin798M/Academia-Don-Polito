#!/usr/bin/env python3
"""Agrega a cada tema, antes del cierre, el ejercicio de pdf/clase/ marcado «diapositiva». La lámina lleva enunciado y salida esperada;
la solución queda solo en las notas del orador. No repite un ejercicio ya agregado y copia antes en ~/Proyectos/respaldos/.
Uso: python agregar-ejercicios-clase.py   (con numpy y pandas)
"""
import json, re, shutil, subprocess, sys, tempfile, time, zipfile
from html import escape
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ.parent / "DIapositivas"
TEMARIO = RAIZ / "fuente/temario.json"
temario = json.loads(TEMARIO.read_text(encoding="utf8"))
PLANTILLA = zipfile.ZipFile(ORIGEN / "03 - Conversiones entre datos.pptx")
N_PLANTILLA = 11
COLOR_NIVEL = {"Fácil": "3D91D1", "Intermedio": "1154A6", "Avanzado": "092B60"}


def leer(n):
    for bloque in re.split(r"^=== ", (RAIZ / f"pdf/clase/tema-{n:02d}.txt").read_text(encoding="utf8"), flags=re.M)[1:]:
        cabeza, _, resto = bloque.partition("\n")
        nivel, tema, titulo = [x.strip() for x in cabeza.split(" | ")]
        partes = re.split(r"^--- (\w+)\n", resto, flags=re.M)
        s = {partes[i]: partes[i + 1].strip("\n") for i in range(1, len(partes), 2)}
        if "diapositiva" in s.get("flags", ""):
            return {"nivel": nivel, "tema": tema, "titulo": titulo, "enunciado": " ".join(partes[0].split()), "sol": s["sol"], "llamadas": s.get("llamadas", ""), "rev": s["rev"].strip(), "casos": s.get("casos", "")}
    raise SystemExit(f"El Tema {n} no tiene ejercicio de diapositiva")


def salida_de(e):
    codigo = e["sol"] + ("\n\n" + e["llamadas"] if e["llamadas"] else "")
    entradas = e["casos"].split("\n")[0].split(" | ") if e["casos"] else []
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run([sys.executable, "-I", str(RAIZ / "pdf/ejecutar.py")], input=json.dumps({"codigo": codigo, "entradas": entradas, "prohibir": []}), capture_output=True, text=True, cwd=d, timeout=60)
    datos = json.loads(r.stdout)
    if datos["error"]:
        raise SystemExit(f"{e['titulo']}: {datos['error']}")
    return [l for l in datos["salida"].splitlines() if l.strip()]


def reemplazar_parrafos(forma, parrafos):
    """Deja en la forma los párrafos pedidos, con el formato de su primer párrafo."""
    modelo = re.search(r"<a:p>.*?</a:p>", forma, flags=re.S).group(0)
    nuevos = "".join(re.sub(r"(<a:t>)[^<]*(</a:t>)", lambda m: m.group(1) + escape(t, quote=False) + m.group(2), modelo, count=1) for t in parrafos)
    return forma[: forma.index("<a:p>")] + nuevos + forma[forma.rindex("</a:p>") + 6 :]


def texto_mixto(forma, texto):
    """Enunciado con `código` en letra de código, usando las dos clases de trozo que trae la plantilla."""
    corridas = re.findall(r"<a:r>.*?</a:r>", forma, flags=re.S)
    normal = next(c for c in corridas if "Courier" not in c)
    mono = next(c for c in corridas if "Courier" in c)
    trozos = re.split(r"`([^`]*)`", texto)
    nuevo = "".join(re.sub(r"(<a:t>)[^<]*(</a:t>)", lambda m: m.group(1) + escape(t, quote=False) + m.group(2), mono if i % 2 else normal) for i, t in enumerate(trozos) if t)
    return forma[: forma.index(corridas[0])] + nuevo + forma[forma.rindex(corridas[-1]) + len(corridas[-1]) :]


def lamina(e, salida, numero):
    x = PLANTILLA.read(f"ppt/slides/slide{N_PLANTILLA}.xml").decode("utf8")
    formas = re.findall(r"<p:sp>.*?</p:sp>", x, flags=re.S)
    busca = lambda t: next(f for f in formas if t in f)
    cambios = {}
    cambios[busca("Recibo en texto")] = reemplazar_parrafos(busca("Recibo en texto"), [e["titulo"]])
    cambios[busca(">Intermedio<")] = reemplazar_parrafos(busca(">Intermedio<"), [e["nivel"]])
    enunciado = e["enunciado"] + (" Prueba con: `" + " ; ".join(e["llamadas"].splitlines()) + "`" if e["llamadas"] else "")
    cambios[busca("Tienes ")] = texto_mixto(busca("Tienes "), enunciado)
    cambios[busca("no está en la plataforma")] = reemplazar_parrafos(busca("no está en la plataforma"), ["Ejercicio de clase: no está en la plataforma. Resuélvelo sin mirar la salida; compáralo al final."])
    caja = next(f for f in formas if '<a:off x="6144768" y="2194560"/>' in f)
    alto = 300000 * max(len(salida), 2)
    nueva = reemplazar_parrafos(caja, salida)
    nueva = re.sub(r'(<a:ext cx="\d+" cy=")\d+', lambda m: m.group(1) + str(alto), nueva, count=1)
    cambios[caja] = nueva
    tarjeta = next(f for f in formas if '<a:off x="5943600" y="1783080"/>' in f)
    cambios[tarjeta] = re.sub(r'(<a:ext cx="\d+" cy=")\d+', lambda m: m.group(1) + str(alto + 503000), tarjeta, count=1)
    numero_forma = next(f for f in formas if '<a:off x="6400800" y="6400800"/>' in f)
    cambios[numero_forma] = reemplazar_parrafos(numero_forma, [str(numero)])
    for a, b in cambios.items():
        x = x.replace(a, b)
    # El color de la etiqueta acompaña al nivel.
    previa = next(f for f in formas if '<a:off x="822960" y="2057400"/>' in f and "roundRect" in f)
    x = x.replace(previa, re.sub(r'srgbClr val="[0-9A-Fa-f]{6}"', f'srgbClr val="{COLOR_NIVEL[e["nivel"]]}"', previa, count=1))
    return x


def notas(e, numero, n_lamina):
    x = PLANTILLA.read(f"ppt/notesSlides/notesSlide{N_PLANTILLA}.xml").decode("utf8")
    codigo = e["sol"] + ("\n\n" + e["llamadas"] if e["llamadas"] else "")
    texto = f"Ejercicio de clase. {e['rev']}\n\nSolución propuesta (ejercicio de clase, no está en la plataforma):\n{codigo}"
    x = re.sub(r"<a:t>Ejercicio de clase\..*?</a:t>", lambda m: "<a:t>" + escape(texto, quote=False) + "</a:t>", x, flags=re.S)
    return re.sub(r"<a:t>11</a:t>", f"<a:t>{numero}</a:t>", x)


def agregar(t, e, respaldo):
    ruta = ORIGEN / f"{t['archivo']}.pptx"
    z = zipfile.ZipFile(ruta)
    total = len([x for x in z.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", x)])
    for i in range(1, total + 1):
        if f"<a:t>{escape(e['titulo'], quote=False)}</a:t>" in z.read(f"ppt/slides/slide{i}.xml").decode("utf8"):
            return None
    shutil.copy(ruta, respaldo)
    salida = salida_de(e)
    archivos = {n: z.read(n) for n in z.namelist()}
    z.close()
    nuevo = total + 1
    S, R, N = "ppt/slides/slide{}.xml", "ppt/slides/_rels/slide{}.xml.rels", "ppt/notesSlides/notesSlide{}.xml"
    NR = "ppt/notesSlides/_rels/notesSlide{}.xml.rels"
    # El cierre pasa a ser la última lámina; su número de página aumenta.
    cierre = archivos[S.format(total)].decode("utf8")
    cierre = re.sub(rf"<a:t>{total}</a:t>(?!.*<a:t>{total}</a:t>)", f"<a:t>{nuevo}</a:t>", cierre, flags=re.S)
    archivos[S.format(nuevo)] = cierre.encode("utf8")
    archivos[R.format(nuevo)] = archivos[R.format(total)]
    m = re.search(r"notesSlide(\d+)\.xml", archivos[R.format(total)].decode("utf8"))
    if m:
        k = NR.format(m.group(1))
        archivos[k] = archivos[k].decode("utf8").replace(f"slides/slide{total}.xml", f"slides/slide{nuevo}.xml").encode("utf8")
    # La plantilla ocupa el lugar que deja el cierre, con su propio fondo y sus notas.
    archivos[S.format(total)] = lamina(e, salida, total).encode("utf8")
    fondo = f"ppt/media/ejercicio-clase-{t['n']}.png"
    rel = PLANTILLA.read(R.format(N_PLANTILLA)).decode("utf8")
    imagen = re.search(r'Target="\.\./media/([^"]+)"', rel).group(1)
    archivos[fondo] = PLANTILLA.read(f"ppt/media/{imagen}")
    n_nota = 1 + max(int(x) for x in re.findall(r"notesSlide(\d+)\.xml", " ".join(archivos)))
    rel = rel.replace(f"../media/{imagen}", f"../media/{Path(fondo).name}")
    rel = re.sub(r"notesSlide\d+\.xml", f"notesSlide{n_nota}.xml", rel)
    capa = re.search(r"slideLayout\d+\.xml", rel).group(0)
    if f"ppt/slideLayouts/{capa}" not in archivos:
        raise SystemExit(f"Tema {t['n']}: falta {capa}")
    archivos[R.format(total)] = rel.encode("utf8")
    archivos[N.format(n_nota)] = notas(e, total, total).encode("utf8")
    archivos[NR.format(n_nota)] = PLANTILLA.read(NR.format(N_PLANTILLA)).decode("utf8").replace(f"slides/slide{N_PLANTILLA}.xml", f"slides/slide{total}.xml").encode("utf8")
    # Registrar lo nuevo en el paquete.
    tipos = archivos["[Content_Types].xml"].decode("utf8")
    extra = f'<Override PartName="/{S.format(nuevo)}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/><Override PartName="/{N.format(n_nota)}" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>'
    archivos["[Content_Types].xml"] = tipos.replace("</Types>", extra + "</Types>").encode("utf8")
    prel = archivos["ppt/_rels/presentation.xml.rels"].decode("utf8")
    rid = 1 + max(int(x) for x in re.findall(r'Id="rId(\d+)"', prel))
    archivos["ppt/_rels/presentation.xml.rels"] = prel.replace("</Relationships>", f'<Relationship Id="rId{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{nuevo}.xml"/></Relationships>').encode("utf8")
    pres = archivos["ppt/presentation.xml"].decode("utf8")
    sid = 1 + max(int(x) for x in re.findall(r'<p:sldId id="(\d+)"', pres))
    archivos["ppt/presentation.xml"] = pres.replace("</p:sldIdLst>", f'<p:sldId id="{sid}" r:id="rId{rid}"/></p:sldIdLst>').encode("utf8")
    if "docProps/app.xml" in archivos:
        archivos["docProps/app.xml"] = re.sub(r"<Slides>\d+</Slides>", f"<Slides>{nuevo}</Slides>", archivos["docProps/app.xml"].decode("utf8")).encode("utf8")
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pptx", dir=ORIGEN.parent / "respaldos") as tmp:
        destino = Path(tmp.name)
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as out:
        for nombre, datos in archivos.items():
            out.writestr(nombre, datos)
    destino.replace(ruta)
    return total


respaldo = RAIZ.parent / "respaldos" / f"diapositivas-{time.strftime('%Y%m%d-%H%M%S')}"
respaldo.mkdir(parents=True)
for t in temario["temas"]:
    e = leer(t["n"])
    n = agregar(t, e, respaldo)
    if n is None:
        print(f"Tema {t['n']}: ya tenía «{e['titulo']}»")
        continue
    apartado = next(a for a in t["apartados"] if a["id"] == e["tema"])
    apartado["diapositivas"].append(n)
    print(f"Tema {t['n']}: «{e['titulo']}» en la diapositiva {n}, apartado {e['tema']}")
filas = ",\n".join("    " + json.dumps(t, ensure_ascii=False) for t in temario["temas"])
def fila(t):
    cabeza = {k: v for k, v in t.items() if k != "apartados"}
    apartados = ",\n".join("      " + json.dumps(a, ensure_ascii=False) for a in t["apartados"])
    return "    " + json.dumps(cabeza, ensure_ascii=False)[:-1] + ', "apartados": [\n' + apartados + "\n    ]}"


TEMARIO.write_text('{\n  "temas": [\n' + ",\n".join(fila(t) for t in temario["temas"]) + "\n  ]\n}\n", encoding="utf8")
print("Respaldo:", respaldo)
