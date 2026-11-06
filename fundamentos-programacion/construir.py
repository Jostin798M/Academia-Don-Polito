#!/usr/bin/env python3
"""Genera las páginas para importar en Notion o Bloques a partir de fuente/.

- Ejecuta cada bloque de Python y añade su salida real.
  Marcas de bloque: «python error» (debe fallar), «python norun» (no se ejecuta: input(), retos o bucles infinitos),
  «python adelanto» (usa algo de un tema posterior), «python antipatron» (ejemplo no recomendado).
- Comprueba las reglas del curso en el orden de los temas. Los apuntes salen de plataforma/diapositivas/temas-a-apuntes.py.

Uso: python construir.py  (con numpy y pandas instalados)
"""
import ast, json, re, shutil, subprocess, sys, tempfile, unicodedata, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
FUENTE, SALIDA = RAIZ / "fuente", RAIZ / "paginas"
# La primera unidad de la web (historia e instalación) se quitó a propósito: la Unidad 1 es la 2 de la web.
WEB = json.loads((FUENTE / "units-web.json").read_text(encoding="utf8"))["results"][1:]
# Solo para los enlaces del banco: control va antes que funciones, a diferencia de la web y del sílabo.
WEB = [WEB[0], WEB[2], WEB[1], WEB[3], WEB[4]]
problemas: list[str] = []


def sin_tildes(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


def ejecutar(codigo):
    with tempfile.TemporaryDirectory() as d:
        for csv in (FUENTE / "extras" / "datos").glob("*.csv"):
            shutil.copy(csv, d)
        return subprocess.run([sys.executable, "-c", codigo], cwd=d, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=60, env={"PYTHONIOENCODING": "utf8", "PYTHONHASHSEED": "0", "PATH": ""})


def revisar_reglas(codigo, tema, marca, donde):
    arbol = ast.parse(codigo)
    tipos = {type(n) for n in ast.walk(arbol)}
    if marca != "antipatron" and tipos & {ast.Break, ast.Continue, ast.Pass}:
        problemas.append(f"{donde}: usa break, continue o pass")
    if marca == "adelanto" or not tema:
        return
    # Cada tema solo usa lo que ya se explicó en el orden de las diapositivas.
    if tema <= 5 and tipos & {ast.FunctionDef, ast.If, ast.For, ast.While, ast.ListComp}:
        problemas.append(f"{donde}: usa if, bucles o funciones antes de tiempo")
    elif tema <= 8 and tipos & {ast.FunctionDef, ast.For, ast.While, ast.ListComp}:
        problemas.append(f"{donde}: usa bucles o funciones antes de tiempo")
    elif tema <= 11 and ast.FunctionDef in tipos:
        problemas.append(f"{donde}: usa funciones antes del Tema 12")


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


shutil.rmtree(SALIDA, ignore_errors=True)
SALIDA.mkdir()
TEMARIO = json.loads((FUENTE / "temario.json").read_text(encoding="utf8"))
PUBLICO = RAIZ / "plataforma/publico/ejercicios.json"
_PUB = json.loads(PUBLICO.read_text(encoding="utf8")) if PUBLICO.exists() else {"unidades": [], "bancoTareas": []}
BANCO_PUBLICO = {e["id"]: e for u in _PUB["unidades"] for e in u["ejercicios"]}
TAREAS_POR_TEMA = {}
for _u in _PUB["bancoTareas"]:
    for _e in _u["ejercicios"]:
        TAREAS_POR_TEMA.setdefault(max(int(x) for x in re.findall(r"(\d+)\.\d+", _e["tema"])), []).append(_e)
PARCIAL = {"p1": "Primer parcial", "p2": "Segundo parcial"}


def parcial(t):
    return PARCIAL[TEMARIO["unidades"][str(t["unidad"])]["parcial"]]


def objetivo_de(t):
    texto = next(f for f in FUENTE.glob(f"{t['n']:02d} Tema *.md")).read_text(encoding="utf8")
    return re.search(r"\*\*Objetivo del tema:\*\* (.+)", texto).group(1)


def n_ejercicios(t):
    return sum(len(a["ejercicios"]) for a in t["apartados"])


MAPA = "\n".join(f"{i}. Tema {t['n']} · {t['titulo']} — {parcial(t)}, Unidad {t['unidad']}: {len(t['apartados'])} apartados, {n_ejercicios(t)} ejercicios." for i, t in enumerate(TEMARIO["temas"], 1))
RESUMEN = "\n".join(f"- **Tema {t['n']}. {t['titulo']}:** Unidad {t['unidad']} · {parcial(t)} · {t['horas']} h · {len(t['apartados'])} apartados · {n_ejercicios(t)} ejercicios." for t in TEMARIO["temas"])
PROGRAMA = []
for t in TEMARIO["temas"]:
    PROGRAMA += [f"### Tema {t['n']}. {t['titulo']}", f"**{parcial(t)} · Unidad {t['unidad']} · {t['horas']} h.** Objetivo: {objetivo_de(t)}"]
    PROGRAMA.append("\n".join(f"- **{a['id']} {a['titulo']}:** {', '.join(a['aprendes'])}." + (f" Ejercicios: {', '.join(e.upper() for e in a['ejercicios'])}." if a["ejercicios"] else "") for a in t["apartados"]))
    if t["n"] in TAREAS_POR_TEMA:
        PROGRAMA.append("**Tarea:** " + ", ".join(e["titulo"] for e in TAREAS_POR_TEMA[t["n"]]) + ".")
PROGRAMA = "\n\n".join(PROGRAMA)

total = 0
for f in sorted(FUENTE.glob("*.md")):
    texto = f.read_text(encoding="utf8").replace("{{MAPA}}", MAPA).replace("{{RESUMEN}}", RESUMEN).replace("{{PROGRAMA}}", PROGRAMA)
    m = re.match(r"\d\d Tema (\d+) ", f.name)
    texto, n = procesar_codigo(texto, int(m.group(1)) if m else 0, f.name)
    total += n
    (SALIDA / f.name).write_text(texto, encoding="utf8")

banco = ["# Banco de ejercicios", "Todos los ejercicios de la plataforma, por tema y apartado, con su código."]
for t in TEMARIO["temas"]:
    banco.append(f"## Tema {t['n']} · {t['titulo']}")
    filas = [f"- **{a['id']} · {e.upper()}:** {BANCO_PUBLICO[e]['titulo']} ({BANCO_PUBLICO[e]['nivel'].lower()})" for a in t["apartados"] for e in a["ejercicios"] if e in BANCO_PUBLICO]
    banco.append("\n".join(filas) if filas else "Este tema se practica con los ejercicios de sus diapositivas.")
banco += ["## Enlaces de la web del curso", "Ejercicios originales de programacion.espol.edu.ec. Pendiente: estos cuadernos no se han abierto."]
for n, u in enumerate(WEB, 1):
    banco += [f"### Unidad {n} · {u['title']}", "\n".join(f"- [ ] **{e['difficulty']}:** [{e['title']}]({e['solutionLink']})" for e in u["exercises"])]
(SALIDA / "21 Banco de ejercicios.md").write_text("\n\n".join(banco) + "\n", encoding="utf8")

with zipfile.ZipFile(RAIZ / "Fundamentos de Programación - para importar.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(SALIDA.glob("*.md")):
        z.write(p, p.name)

print(f"{total} bloques de Python · {len(TEMARIO['temas'])} temas · {sum(n_ejercicios(t) for t in TEMARIO['temas'])} ejercicios")
if problemas:
    print("\nPROBLEMAS:\n" + "\n".join(problemas))
    sys.exit(1)
print("Sin problemas")
