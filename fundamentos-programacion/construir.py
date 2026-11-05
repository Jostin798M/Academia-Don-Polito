#!/usr/bin/env python3
"""Genera las páginas para importar en Notion o Bloques a partir de fuente/.

- Ejecuta cada bloque de Python y añade su salida real.
  Marcas de bloque: «python error» (debe fallar), «python norun» (usa input()),
  «python adelanto» (usa algo de una unidad posterior), «python antipatron» (ejemplo no recomendado).
- Comprueba las reglas del curso y que estén todos los temas, puntos clave y ejercicios de la web.

Uso: python construir.py  (con numpy y pandas instalados)
"""
import ast, json, re, shutil, subprocess, sys, tempfile, unicodedata, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FUENTE, SALIDA = RAIZ / "fuente", RAIZ / "paginas"
# La primera unidad de la web (historia e instalación) se quitó a propósito: la Unidad 1 es la 2 de la web.
WEB = json.loads((FUENTE / "units-web.json").read_text(encoding="utf8"))["results"][1:]
# Decisión del curso: control va antes que funciones, a diferencia de la web y del sílabo.
WEB = [WEB[0], WEB[2], WEB[1], WEB[3], WEB[4]]
problemas: list[str] = []


def sin_tildes(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def ejecutar(codigo):
    with tempfile.TemporaryDirectory() as d:
        return subprocess.run([sys.executable, "-c", codigo], cwd=d, capture_output=True, text=True, timeout=60, env={"PYTHONIOENCODING": "utf8", "PYTHONHASHSEED": "0", "PATH": ""})


def revisar_reglas(codigo, unidad, marca, donde):
    arbol = ast.parse(codigo)
    tipos = {type(n) for n in ast.walk(arbol)}
    if marca != "antipatron" and tipos & {ast.Break, ast.Continue, ast.Pass}:
        problemas.append(f"{donde}: usa break, continue o pass")
    if marca == "adelanto":
        return
    if unidad <= 1 and tipos & {ast.FunctionDef, ast.If, ast.For, ast.While, ast.ListComp}:
        problemas.append(f"{donde}: usa algo que aún no se ha visto en la unidad {unidad}")
    if unidad == 2 and tipos & {ast.FunctionDef}:
        problemas.append(f"{donde}: usa funciones antes de la Unidad 3")


def procesar_codigo(texto, unidad, archivo):
    bloques = [0]

    def sustituir(m):
        marca, codigo = (m.group(1) or "").strip(), m.group(2)
        bloques[0] += 1
        donde = f"{archivo} bloque {bloques[0]}"
        limpio = f"```python\n{codigo}\n```"
        if marca == "norun":
            ast.parse(codigo)
            return limpio
        r = ejecutar(codigo)
        if marca == "error":
            if r.returncode == 0:
                problemas.append(f"{donde}: debía fallar y no falló")
            return f"{limpio}\n\nError que muestra Python:\n\n```text\n{r.stderr.strip().splitlines()[-1]}\n```"
        if r.returncode != 0:
            problemas.append(f"{donde}: falló\n{r.stderr}")
            return limpio
        revisar_reglas(codigo, unidad, marca, donde)
        return f"{limpio}\n\nSalida:\n\n```text\n{r.stdout.rstrip()}\n```" if r.stdout.strip() else limpio

    return re.sub(r"```python( \w+)?\n(.*?)\n```", sustituir, texto, flags=re.S), bloques[0]


def ejercicios(u):
    lineas = []
    for e in u["exercises"]:
        lineas += [f"### {e['title']}", f"**Dificultad:** {e['difficulty']}", e["description"], f"[Abrir en Colab]({e['solutionLink']})", ""]
    return "\n\n".join(lineas).strip()


def comprobar_cobertura(texto, u):
    norm = sin_tildes(texto)
    for tema in u["theory"]:
        if sin_tildes(tema["title"]) not in norm:
            problemas.append(f"Falta el tema «{tema['title']}»")
        for p in tema["keyPoints"]:
            if sin_tildes(p) not in norm:
                problemas.append(f"Falta el punto clave «{p}» de «{tema['title']}»")
    for e in u["exercises"]:
        if e["solutionLink"] not in texto:
            problemas.append(f"Falta el enlace de «{e['title']}»")


shutil.rmtree(SALIDA, ignore_errors=True)
SALIDA.mkdir()
total = 0
for f in sorted(FUENTE.glob("*.md")):
    texto = f.read_text(encoding="utf8")
    m = re.match(r"0([1-5]) ", f.name)
    unidad = int(m.group(1)) if m else 0
    if unidad:
        u = WEB[unidad - 1]
        texto = texto.replace(f"{{{{EJERCICIOS {unidad}}}}}", ejercicios(u))
    texto, n = procesar_codigo(texto, unidad, f.name)
    total += n
    if unidad:
        comprobar_cobertura(texto, u)
    (SALIDA / f.name).write_text(texto, encoding="utf8")

banco = ["# Banco de ejercicios", "Los 15 ejercicios de la web del curso, por unidad.", "**Pendiente:** los enlaces no se han abierto; ver «Para revisar antes de dictar» en la página de inicio."]
for n, u in enumerate(WEB, 1):
    banco += [f"## Unidad {n} · {u['title']}"]
    banco += [f"- [ ] **{e['difficulty']}:** [{e['title']}]({e['solutionLink']})" for e in u["exercises"]]
(SALIDA / "06 Banco de ejercicios.md").write_text("\n\n".join(banco) + "\n", encoding="utf8")

with zipfile.ZipFile(RAIZ / "Fundamentos de Programación - para importar.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(SALIDA.glob("*.md")):
        z.write(p, p.name)

print(f"{total} bloques de Python · {sum(len(u['theory']) for u in WEB)} temas · {sum(len(u['exercises']) for u in WEB)} ejercicios en la web")
if problemas:
    print("\nPROBLEMAS:\n" + "\n".join(problemas))
    sys.exit(1)
print("Sin problemas")
