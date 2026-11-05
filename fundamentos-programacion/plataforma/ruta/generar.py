# Analiza el orden del curso: qué enseña cada apartado y qué usa cada ejercicio, según el código real.
# Uso: python generar.py   Escribe datos.json. No incluye soluciones: solo los conceptos que usan.
import ast, glob, json, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]

NOMBRES = {
    "type": "type()", "conversion": "int(), float(), str()", "input": "input()", "indice": "Índices [i]", "rebanada": "Rebanadas [a:b]",
    "len": "len()", "metodos": "upper, lower, strip, replace", "count": ".count()", "isdigit": ".isdigit()", "capitalize": ".capitalize()", "format": ".format()",
    "split": ".split()", "join": ".join()", "fstring": "f-strings", "lista": "Listas", "sum-max-min": "sum, max, min", "in": "Operador in", "import": "import",
    "def": "Funciones (def)", "round": "round()", "tupla": "Tuplas", "comparacion": "Comparaciones", "if": "if / elif / else", "logicos": "and, or, not",
    "for": "Bucle for", "range": "range()", "enumerate": "enumerate()", "conjunto": "Conjuntos", "comprension": "Comprensiones", "while": "Bucle while",
    "dict": "Diccionarios", "zip": "zip()", "lambda": "lambda", "try": "try / except", "map-filter": "map, filter", "archivos": "open()", "abs": "abs()",
}
# Dónde se enseña hoy cada concepto: el apartado cuyo tema lo presenta, no la primera vez que aparece de pasada.
ENSENA = {
    "type": "1.1", "conversion": "1.3", "input": "1.3", "fstring": "1.4", "format": "1.4", "indice": "1.5", "rebanada": "1.5", "metodos": "1.5", "len": "1.5", "count": "1.5", "isdigit": "1.5", "capitalize": "1.5",
    "lista": "1.6", "split": "1.6", "join": "1.6", "sum-max-min": "1.6", "in": "1.7", "import": "1.8",
    "comparacion": "2.1", "if": "2.1", "logicos": "2.1", "for": "2.2", "range": "2.2", "enumerate": "2.2", "conjunto": "2.5", "comprension": "2.6", "while": "2.7",
    "def": "3.1", "round": "3.2", "tupla": "3.3", "dict": "4.1", "zip": "4.3", "archivos": "5.7",
}
METODOS = {"append": "lista", "extend": "lista", "insert": "lista", "pop": "lista", "remove": "lista", "sort": "lista", "reverse": "lista", "split": "split", "join": "join",
           "upper": "metodos", "lower": "metodos", "strip": "metodos", "replace": "metodos", "title": "metodos", "count": "count", "isdigit": "isdigit", "capitalize": "capitalize", "format": "format",
           "keys": "dict", "values": "dict", "items": "dict", "get": "dict", "update": "dict", "setdefault": "dict"}
FUNCIONES = {"len": "len", "range": "range", "sum": "sum-max-min", "max": "sum-max-min", "min": "sum-max-min", "sorted": "lista", "list": "lista", "dict": "dict", "set": "conjunto", "tuple": "tupla",
             "enumerate": "enumerate", "zip": "zip", "map": "map-filter", "filter": "map-filter", "open": "archivos", "input": "input", "int": "conversion", "float": "conversion", "str": "conversion", "bool": "conversion",
             "round": "round", "abs": "abs", "type": "type", "isinstance": "type"}


def conceptos(codigo):
    s = set()
    for n in ast.walk(ast.parse(codigo)):
        if isinstance(n, ast.List): s.add("lista")
        elif isinstance(n, ast.Dict): s.add("dict")
        elif isinstance(n, ast.Set): s.add("conjunto")
        elif isinstance(n, ast.Tuple) and isinstance(n.ctx, ast.Load): s.add("tupla")
        elif isinstance(n, ast.Subscript): s.add("rebanada" if isinstance(n.slice, ast.Slice) else "indice")
        elif isinstance(n, (ast.If, ast.IfExp)): s.add("if")
        elif isinstance(n, ast.For): s.add("for")
        elif isinstance(n, ast.While): s.add("while")
        elif isinstance(n, (ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp)): s.add("comprension")
        elif isinstance(n, ast.FunctionDef): s.add("def")
        elif isinstance(n, ast.Lambda): s.add("lambda")
        elif isinstance(n, ast.Try): s.add("try")
        elif isinstance(n, ast.BoolOp) or (isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.Not)): s.add("logicos")
        elif isinstance(n, ast.Compare): s.add("in" if any(isinstance(o, (ast.In, ast.NotIn)) for o in n.ops) else "comparacion")
        elif isinstance(n, ast.JoinedStr): s.add("fstring")
        elif isinstance(n, (ast.Import, ast.ImportFrom)): s.add("import")
        elif isinstance(n, ast.Call):
            if isinstance(n.func, ast.Name) and n.func.id in FUNCIONES: s.add(FUNCIONES[n.func.id])
            if isinstance(n.func, ast.Attribute) and n.func.attr in METODOS: s.add(METODOS[n.func.attr])
    # El resultado de split y lo que recibe join son listas.
    if "split" in s or "join" in s: s.add("lista")
    return s


secciones, sin_analizar = [], []
for f in sorted(glob.glob(str(RAIZ / "paginas" / "0[1-5]*.md"))):
    unidad = int(re.search(r"Unidad (\d)", Path(f).name).group(1))
    for parte in re.split(r"^## ", Path(f).read_text(encoding="utf8"), flags=re.M)[1:]:
        m = re.match(r"(\d\.\d)\s+(.*)", parte.split("\n")[0])
        if not m: continue
        usa = set()
        for bloque in re.findall(r"```python\n(.*?)```", parte, flags=re.S):
            try: usa |= conceptos(bloque)
            except SyntaxError: sin_analizar.append(m.group(1))
        secciones.append({"id": m.group(1), "titulo": m.group(2).strip(), "unidad": unidad, "apunte": sorted(usa)})

publico = json.loads((RAIZ / "plataforma/publico/ejercicios.json").read_text(encoding="utf8"))
soluciones = json.loads((RAIZ / "plataforma/profesor/soluciones.json").read_text(encoding="utf8"))
ejercicios = []
for u in publico["unidades"]:
    for e in u["ejercicios"]:
        codigo = soluciones.get(e["id"], {}).get("solucion") or ""
        try: usa = conceptos(codigo) if codigo else set()
        except SyntaxError: usa, _ = set(), sin_analizar.append(e["id"])
        ejercicios.append({"id": e["id"], "titulo": e["titulo"], "unidad": u["unidad"], "nivel": e.get("nivel"), "tema": e["tema"], "anclas": re.findall(r"\d\.\d", e["tema"]), "usa": sorted(usa)})

# Las tareas también deben respetar el orden, y no repetir un ejercicio de práctica.
tareas = []
for u in publico.get("bancoTareas", []):
    for e in u["ejercicios"]:
        tareas.append({"id": e["id"], "titulo": e["titulo"], "unidad": u["unidad"], "tema": e["tema"], "anclas": re.findall(r"\d\.\d", e["tema"]), "usa": sorted(conceptos(soluciones[e["id"]]["solucion"]))})
ejercicios_y_tareas = ejercicios + tareas
usados = {c for s in secciones for c in s["apunte"]} | {c for e in ejercicios_y_tareas for c in e["usa"]}
datos = {
    "unidades": {str(u["unidad"]): u["titulo"] for u in publico["unidades"]},
    "secciones": secciones,
    "ejercicios": ejercicios,
    "conceptos": {c: {"nombre": NOMBRES.get(c, c), "ensena": ENSENA.get(c)} for c in sorted(usados | set(ENSENA))},
    "sinAnalizar": sorted(set(sin_analizar)),
    "propuesta": {"orden": {}, "concepto": {}, "ejercicio": {}, "apunte": {}, "razones": {}},
}
(Path(__file__).parent / "datos.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1), encoding="utf8")


def lugar(e, posiciones, por_unidad):
    if e["tema"].startswith("Toda"):
        return por_unidad[str(e["unidad"])][-1]
    validas = [a for a in e["anclas"] if a in posiciones]
    return max(validas, key=lambda a: posiciones[a]) if validas else por_unidad[str(e["unidad"])][-1]


def problemas(orden, concepto, anclas_ej, quitar):
    plano = [s for u in sorted(orden) for s in orden[u]]
    pos = {s: i for i, s in enumerate(plano)}
    fin = {u: pos[orden[u][-1]] for u in orden}
    salida = []
    def revisar(quien, usa, p):
        for c in usa:
            ens = concepto.get(c, datos["conceptos"][c]["ensena"])
            if c not in datos["conceptos"] or (ens is None and c not in ("lambda", "try")) or (ens and pos[ens] > p): salida.append((quien, c, ens))
    for s in secciones:
        revisar(s["id"], [c for c in s["apunte"] if c not in quitar.get(s["id"], [])], pos[s["id"]])
    for e in ejercicios_y_tareas:
        a = anclas_ej.get(e["id"])
        p = pos[a] if a else (max(pos[x] for x in e["anclas"] if x in pos) if [x for x in e["anclas"] if x in pos] else fin[str(e["unidad"])])
        if e["tema"].startswith("Toda"): p = fin[str(e["unidad"])]
        revisar(e["id"], e["usa"], p)
    return salida


base = {}
for s in secciones: base.setdefault(str(s["unidad"]), []).append(s["id"])
actual = problemas(base, {}, {}, {})
p = datos["propuesta"]
prop = problemas({**base, **p["orden"]}, p["concepto"], p["ejercicio"], p["apunte"])
pos = {s["id"]: i for i, s in enumerate(secciones)}
ruta = {"unidades": [{"unidad": int(u), "titulo": datos["unidades"][u], "apartados": [{
    "id": s["id"], "titulo": s["titulo"],
    "aprendes": [datos["conceptos"][c]["nombre"] for c in datos["conceptos"] if datos["conceptos"][c]["ensena"] == s["id"]],
    "ejercicios": [e["id"] for e in ejercicios if lugar(e, pos, base) == s["id"]],
} for s in secciones if str(s["unidad"]) == u]} for u in sorted(base)]}
(RAIZ / "plataforma/publico/ruta.json").write_text(json.dumps(ruta, ensure_ascii=False), encoding="utf8")
print("apartados", len(secciones), "ejercicios", len(ejercicios), "tareas", len(tareas), "sin analizar", datos["sinAnalizar"])
print("problemas hoy", len(actual))
for x in actual: print("  ", x)
print("con la propuesta", len(prop))
for x in prop: print("  ", x)
