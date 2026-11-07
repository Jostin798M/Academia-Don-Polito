#!/usr/bin/env python3
"""Convierte las diapositivas de ~/Proyectos/DIapositivas en los apuntes fuente/NN Tema N - *.md, según fuente/temario.json.

No publica las notas del orador (traen soluciones). Ejecuta el código de cada diapositiva y avisa si su salida
no coincide con la que muestra la diapositiva. Uso: python temas-a-apuntes.py   (con numpy y pandas)
"""
import ast, json, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ.parent / "DIapositivas"
FUENTE = RAIZ / "fuente"
A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
temario = json.loads((FUENTE / "temario.json").read_text(encoding="utf8"))
titulos_banco = {e["id"]: e for u in json.loads((RAIZ / "plataforma/publico/ejercicios.json").read_text(encoding="utf8"))["temas"] for e in u["ejercicios"]}
PRACTICAS = json.loads((FUENTE / "extras" / "practicas.json").read_text(encoding="utf8"))
avisos = []


def explicaciones(n):
    """Explicación a fondo de cada apartado: fuente/extras/profundo/NN.md, con secciones «@@ N.k»."""
    archivo = FUENTE / "extras" / "profundo" / f"{n:02d}.md"
    if not archivo.exists():
        return {}
    partes = re.split(r"^@@ (\d+\.\d+)\n", archivo.read_text(encoding="utf8"), flags=re.M)
    return {partes[i]: partes[i + 1].strip() for i in range(1, len(partes), 2)}


def correr(codigo):
    with tempfile.TemporaryDirectory() as d:
        for csv in (FUENTE / "extras" / "datos").glob("*.csv"):
            shutil.copy(csv, d)
        return subprocess.run([sys.executable, "-c", codigo], cwd=d, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=15, env={"PYTHONIOENCODING": "utf8", "PYTHONHASHSEED": "0", "PATH": ""})


def corridas(p):
    """Trozos de un párrafo: (texto, es_código, es_negrita)."""
    salida = []
    for n in p:
        if n.tag == A + "br":
            salida.append(("\n", False, False))
        elif n.tag in (A + "r", A + "fld"):
            rp = n.find(A + "rPr")
            lat = rp.find(A + "latin") if rp is not None else None
            t = n.find(A + "t")
            salida.append((t.text or "" if t is not None else "", lat is not None and "Courier" in (lat.get("typeface") or ""), rp is not None and rp.get("b") == "1"))
    return salida


def en_linea(trozos):
    # Una línea toda en negrita se marca entera más arriba: aquí no deja marcas sueltas alrededor del código.
    if all(b or c or not t.strip() for t, c, b in trozos):
        trozos = [(t, c, False) for t, c, b in trozos]
    grupos = []
    for t, c, b in trozos:
        if grupos and grupos[-1][1] == c and grupos[-1][2] == b:
            grupos[-1][0] += t
        else:
            grupos.append([t, c, b])
    fuera = ""
    for t, c, b in grupos:
        if not t:
            continue
        if c:
            nucleo = t.strip()
            fuera += t[: len(t) - len(t.lstrip())] + (f"`{nucleo}`" if nucleo else "") + t[len(t.rstrip()) :]
        elif b:
            nucleo = t.strip()
            fuera += t[: len(t) - len(t.lstrip())] + (f"**{nucleo}**" if nucleo else "") + t[len(t.rstrip()) :]
        else:
            fuera += t
    return re.sub(r"\*\*\s*\*\*", " ", fuera).replace("\n", " ").strip()


def forma_de(sp):
    off = sp.find(f".//{A}off")
    return (int(off.get("y")) // 9144, int(off.get("x")) // 9144) if off is not None else (0, 0)


def leer_diapositiva(z, n):
    raiz = ET.fromstring(z.read(f"ppt/slides/slide{n}.xml"))
    formas = []
    for sp in raiz.find(f"{P}cSld/{P}spTree"):
        tag = sp.tag.split("}")[1]
        y, x = forma_de(sp)
        if tag == "graphicFrame":
            filas = [[" ".join(en_linea(corridas(p)) for p in c.iter(A + "p")).strip() for c in f.findall(A + "tc")] for f in sp.iter(A + "tr")]
            formas.append({"y": y, "x": x, "tipo": "tabla", "filas": filas})
        elif tag == "sp":
            parrafos = [corridas(p) for p in sp.iter(A + "p")]
            parrafos = [p for p in parrafos if "".join(t for t, _, _ in p).strip()]
            if not parrafos:
                continue
            todo = [r for p in parrafos for r in p if r[0].strip()]
            codigo = bool(todo) and all(r[1] for r in todo)
            formas.append({"y": y, "x": x, "tipo": "codigo" if codigo else "texto", "parrafos": parrafos, "lineas": ["".join(t for t, _, _ in p).replace(" ", " ").rstrip() for p in parrafos]})
    formas.sort(key=lambda f: (f["y"], f["x"]))
    return formas


def sin_negrita(texto):
    """Quita las marcas de negrita, pero no el operador ** cuando está dentro de código."""
    return "".join(t if i % 2 else t.replace("**", "") for i, t in enumerate(re.split(r"(`[^`]*`)", texto)))


def tabla_md(filas):
    """El importador de apuntes no tiene tablas: cada fila es un punto con sus columnas, que además cabe en el teléfono."""
    cab = [sin_negrita(c) for c in filas[0]]
    salida = []
    for f in filas[1:]:
        f = [sin_negrita(c) for c in f]
        resto = " · ".join(f"{h}: {v}" if h else v for h, v in zip(cab[1:], f[1:]) if v)
        salida.append(f"- **{f[0]}:** {resto}" if resto else f"- **{f[0]}**")
    return "\n".join(salida)


def es_python(c):
    try:
        ast.parse(c)
        return True
    except SyntaxError:
        return False


def bloque_codigo(codigo, salida_diapo, ref, oculto=False):
    if not es_python(codigo):
        return f"```text\n{codigo}\n```"
    if oculto or "input(" in codigo:
        return f"```python norun\n{codigo}\n```"
    if {ast.Break, ast.Continue, ast.Pass} & {type(x) for x in ast.walk(ast.parse(codigo))}:
        return f"```python antipatron\n{codigo}\n```"
    try:
        r = correr(codigo)
    except subprocess.TimeoutExpired:
        return f"```python norun\n{codigo}\n```"  # Bucle infinito a propósito.
    if r.returncode != 0:
        ultimo = r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ""
        tipo = ultimo.split(":")[0]
        if salida_diapo and tipo and tipo in salida_diapo:
            return f"```python error\n{codigo}\n```"
        if tipo in ("NameError", "ModuleNotFoundError") or not salida_diapo:
            avisos.append(f"{ref}: fragmento sin contexto ({ultimo})")
            return f"```python norun\n{codigo}\n```"
        avisos.append(f"{ref}: la diapositiva no anuncia este error: {ultimo}")
        return f"```python norun\n{codigo}\n```"
    if salida_diapo is not None:
        limpio = lambda s: [re.sub(r"\s+", " ", l).strip() for l in s.strip().splitlines() if l.strip()]
        if limpio(r.stdout) != limpio(salida_diapo):
            avisos.append(f"{ref}: la salida real difiere de la diapositiva\n  real: {r.stdout.strip()[:300]!r}\n  diap: {salida_diapo.strip()[:300]!r}")
    return f"```python\n{codigo}\n```"


def texto_forma(f):
    """Una forma de texto como Markdown: la primera línea en negrita hace de título de tarjeta."""
    ps = f["parrafos"]
    lineas = [en_linea(p) for p in ps]
    lineas = [l for l in lineas if l]
    if not lineas:
        return ""
    if len(lineas) == 1:
        return lineas[0]
    titulo = sin_negrita(lineas[0])
    negrita = any(b for t, c, b in ps[0] if t.strip())
    if negrita or (len(titulo) < 40 and not titulo.endswith((".", "?", ":"))):
        titulo = {"Pregunta para la clase": "Piensa"}.get(titulo, titulo)
        return f"**{titulo}:** " + " ".join(lineas[1:]) if not titulo.endswith((":", ".", "?")) else f"**{titulo}** " + " ".join(lineas[1:])
    return "\n\n".join(lineas)


def es_rotulo(t):
    return len(t) < 45 and "\n" not in t and (t.isupper() or not t.endswith((".", "?", ":", "!", ")"))) and not t.startswith(("|", "**"))


def unir_rotulos(partes):
    """Un rótulo suelto y el texto que le corresponde: en dos columnas, los n rótulos van con los n textos siguientes."""
    salida, i = [], 0
    while i < len(partes):
        j = i
        while j < len(partes) and es_rotulo(partes[j]):
            j += 1
        n = j - i
        if n and all(j + k < len(partes) and not es_rotulo(partes[j + k]) and not partes[j + k].startswith(("|", "**")) for k in range(n)):
            for k in range(n):
                r = {"Pregunta para la clase": "Piensa"}.get(partes[i + k], partes[i + k])
                r = r.capitalize() if r.isupper() else r
                salida.append(f"**{r}:** {partes[j + k]}")
            i = j + n
        else:
            for k in range(i, max(j, i + 1)):
                t = partes[k]
                salida.append(f"**{t.capitalize() if t.isupper() else t}**" if es_rotulo(t) else t)
            i = max(j, i + 1)
    return salida


ETIQUETA = re.compile(r"^(Salida|SALIDA ESPERADA|Salida esperada|Consola|Resultado|ENTRADAS DE EJEMPLO|ENTRADA DE EJEMPLO|ARCHIVO \S+)$")
SOBRA = re.compile(r"^(\d{1,2}|No es un servicio oficial de la ESPOL|Ejercicio de clase: no está en la plataforma.*|Resuélvelo en la plataforma.*|Escribe tu respuesta línea por línea.*|Ejercicio de clase|Fácil|Intermedio|Avanzado|Plataforma · .*)$")


def cuerpo_diapositiva(z, n, ref):
    propio = FUENTE / "extras" / f"d-{ref.split()[1]}-{n}.md"
    if propio.exists():
        return propio.read_text(encoding="utf8")
    formas = leer_diapositiva(z, n)
    titulo = next((f for f in formas if f["tipo"] == "texto" and f["y"] < 140 and f["y"] > 60), None)
    kicker = next((f for f in formas if f["tipo"] == "texto" and f["y"] < 60), None)
    nombre = titulo["lineas"][0] if titulo else f"Diapositiva {n}"
    etiqueta = kicker["lineas"][0] if kicker else ""
    resto = [f for f in formas if f is not titulo and f is not kicker]
    id_ = PRACTICAS.get(f"{ref.split()[1]}-{n}")
    if id_:
        e = titulos_banco[id_]
        return f"**Practica:** {e['titulo']} ({e['nivel'].lower()}), en la sección Ejercicios.\n"
    oculto = "RETO DE TRAZA" in etiqueta
    # Primero se separa cada salida: es la forma de código que está justo debajo de su etiqueta.
    salidas = []
    datos = []
    for f in [x for x in resto if x["tipo"] == "texto" and len(x["lineas"]) == 1 and ETIQUETA.match(x["lineas"][0])]:
        debajo = [x for x in resto if x is not f and x["y"] > f["y"] and x["y"] - f["y"] < 90 and abs(x["x"] - f["x"]) < 60 and x["tipo"] in ("codigo", "texto")]
        if debajo:
            if f["lineas"][0].lower().startswith("salida"):
                salidas.append({"x": f["x"], "y": f["y"], "texto": "\n".join(debajo[0]["lineas"])})
            else:
                datos.append((f["lineas"][0].capitalize(), "\n".join(debajo[0]["lineas"])))
            resto.remove(debajo[0])
        resto.remove(f)
    fuentes = [x for x in resto if x["tipo"] == "codigo"]
    # Una forma que repite la salida real del código anterior no es otro programa: es su salida.
    reales = {}
    for x in fuentes:
        texto = "\n".join(x["lineas"])
        if es_python(texto) and "input(" not in texto:
            try:
                r = correr(texto)
                if r.returncode == 0 and r.stdout.strip():
                    reales[id(x)] = r.stdout.strip()
            except subprocess.TimeoutExpired:
                pass
    limpias = []
    for x in fuentes:
        texto = "\n".join(x["lineas"]).strip()
        duena = next((c for c in fuentes if c is not x and reales.get(id(c)) == texto), None)
        if duena:
            duena["salida"] = texto
            resto.remove(x)
        else:
            limpias.append(x)
    fuentes = limpias
    partes = []
    for f in resto:
        if f["tipo"] == "tabla":
            partes.append(tabla_md(f["filas"]))
        elif f["tipo"] == "texto":
            conservar = [(p, l) for p, l in zip(f["parrafos"], f["lineas"]) if not SOBRA.match(l)]
            if conservar:
                partes.append(texto_forma({"parrafos": [p for p, _ in conservar]}))
    partes = unir_rotulos(partes)
    partes += [f"**{k}:**\n\n```text\n{v}\n```" for k, v in datos]
    if not fuentes or "EJERCICIO" in etiqueta:
        partes += [f"**Salida esperada:**\n\n```text\n{x['texto']}\n```" for x in salidas]
        salidas = []
    # Cada salida va con el código de su columna que tenga más cerca por encima.
    for x in salidas:
        cerca = sorted(fuentes, key=lambda c: (abs(c["x"] - x["x"]) > 60, x["y"] - c["y"] if c["y"] < x["y"] else 9999))
        if cerca:
            cerca[0]["salida"] = (cerca[0].get("salida", "") + "\n" + x["texto"]).strip()
    codigos = [("\n".join(f["lineas"]), f.get("salida")) for f in fuentes]
    bloques = [bloque_codigo(c, s, f"{ref} diap. {n}", oculto) for c, s in codigos]
    rotulos = [x for x in partes if re.fullmatch(r"\*\*[^*]+\*\*", x)]
    if rotulos and len(rotulos) == len(bloques):
        partes = [x for x in partes if x not in rotulos]
        bloques = [f"{r}\n\n{b}" for r, b in zip(rotulos, bloques)]
    cabeza = "### " + re.sub(r"^¿Qué imprime este programa\?$", "Reto: ¿qué imprime este programa?", nombre)
    if "EJERCICIO DE CLASE" in etiqueta:
        cabeza = f"### Ejercicio: {nombre}"
    return "\n\n".join([cabeza] + [p for p in partes if p] + bloques) + "\n"


def tarjeta_objetivos(z):
    fs = leer_diapositiva(z, 2)
    titulo = next(f for f in fs if 60 < f["y"] < 140)["lineas"][0]
    lineas = [l for f in fs if f["y"] >= 140 and f["tipo"] != "tabla" for l in f["lineas"] if not re.fullmatch(r"\d{1,2}", l.strip())]
    regla = ""
    objetivos = []
    i = 0
    while i < len(lineas):
        if lineas[i].startswith("Regla de este tema"):
            regla = lineas[i + 1] if i + 1 < len(lineas) else ""
            i += 2
            continue
        objetivos.append(lineas[i])
        i += 1
    return titulo, objetivos, regla


def cierre(z, n, ref):
    fs = leer_diapositiva(z, n)
    lineas = [l for f in fs for l in f["lineas"]]
    sabes = [re.sub(r"^\d+\s+", "", l) for l in lineas if re.match(r"^\d+\s+\S", l)]
    prox = [l for l in lineas if re.match(r"^Tema \d+ · ", l)]
    salida = "## Resumen del tema\n\n" + "\n".join(f"- {s}" for s in sabes) + "\n"
    if prox:
        salida += f"\n**Próximo tema:** {prox[0]}.\n"
    return salida


for vieja in FUENTE.glob("?? Tema *.md"):
    vieja.unlink()
for t in temario["temas"]:
    z = zipfile.ZipFile(ORIGEN / f"{t['archivo']}.pptx")
    total = len([x for x in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", x)])
    ref = f"Tema {t['n']}"
    usadas = {d for a in t["apartados"] for d in a["diapositivas"]}
    falta = set(range(3, total)) - usadas
    if falta:
        avisos.append(f"{ref}: diapositivas sin apartado {sorted(falta)}")
    frase, objetivos, regla = tarjeta_objetivos(z)
    parcial = "Primer parcial" if t["parcial"] == "p1" else "Segundo parcial"
    md = [f"# Tema {t['n']} · {t['titulo']}", "**Objetivo del tema:** " + re.sub(r"^Al terminar podrás ", "", frase).rstrip(".") + ".", f"**Dónde está:** {parcial} · {t['horas']} h de clase.", "**Al terminar, puedes:**", "\n".join(f"- {o}" for o in objetivos)]
    if regla:
        md.append(f"**Regla de este tema:** {regla}")
    md.append("**Apartados:**\n\n" + "\n".join(f"- {a['id']} {a['titulo']}" for a in t["apartados"]))
    profundo = explicaciones(t["n"])
    if set(profundo) - {a["id"] for a in t["apartados"]}:
        avisos.append(f"{ref}: explicaciones sin apartado {sorted(set(profundo) - {a['id'] for a in t['apartados']})}")
    for a in t["apartados"]:
        md.append(f"## {a['id']} {a['titulo']}")
        if a["id"] in profundo:
            md.append(profundo[a["id"]])
        extra = FUENTE / "extras" / f"{a['id']}.md"
        if extra.exists():
            md.append(extra.read_text(encoding="utf8").strip())
        md += [cuerpo_diapositiva(z, d, ref).strip() for d in a["diapositivas"]]
        faltantes = [e for e in a["ejercicios"] if e not in [PRACTICAS.get(f"{t['n']}-{d}") for d in a["diapositivas"]]]
        if faltantes:
            md.append("**Practica también:** " + ", ".join(titulos_banco[e]["titulo"] for e in faltantes) + ", en la sección Ejercicios.")
    md.append(cierre(z, total, ref).strip())
    nombre = f"{t['n']:02d} Tema {t['n']} - {re.sub(r'[:/]', ' -', t['titulo'])}.md"
    (FUENTE / nombre).write_text(("\n\n".join(md) + "\n").replace("Pregunta para la clase:", "Piensa:"), encoding="utf8")
print(f"{len(temario['temas'])} temas convertidos")
print("\n".join(avisos) if avisos else "Sin avisos")
