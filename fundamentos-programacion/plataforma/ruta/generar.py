# Genera la ruta del curso desde fuente/temario.json y comprueba el orden: qué enseña cada apartado y qué usa cada ejercicio, según el código real.
# Uso: python generar.py   Escribe plataforma/publico/ruta.json. No incluye soluciones.
import ast, json, re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
temario = json.loads((RAIZ / "fuente/temario.json").read_text(encoding="utf8"))
# Dónde se enseña cada concepto, según las diapositivas.
ENSENA = {
    "type": "1.1", "round": "1.2", "bool": "1.3", "len": "1.3", "conversion": "3.1", "fstring": "3.2", "format": "3.2", "metodos": "4.2", "count": "4.2", "isdigit": "4.2", "capitalize": "4.2",
    "indice": "4.3", "rebanada": "4.3", "input": "5.1", "split": "5.2", "comparacion": "6.1", "logicos": "6.1", "if": "6.2", "in": "6.1", "lista": "5.2", "sum-max-min": "8.1", "join": "8.2", "tupla": "8.3",
    "import": "8.4", "for": "9.1", "while": "9.1", "range": "9.1", "enumerate": "10.3", "comprension": "10.8", "def": "12.1", "dict": "13.1", "zip": "13.4", "archivos": "16.5", "conjunto": "1.1", "abs": "1.2",
}
METODOS = {"append": "lista", "extend": "lista", "insert": "lista", "pop": "lista", "remove": "lista", "sort": "lista", "reverse": "lista", "split": "split", "join": "join",
           "upper": "metodos", "lower": "metodos", "strip": "metodos", "replace": "metodos", "title": "metodos", "count": "count", "isdigit": "isdigit", "capitalize": "capitalize", "format": "format",
           "keys": "dict", "values": "dict", "items": "dict", "get": "dict", "update": "dict", "setdefault": "dict"}
FUNCIONES = {"len": "len", "range": "range", "sum": "sum-max-min", "max": "sum-max-min", "min": "sum-max-min", "sorted": "lista", "list": "lista", "dict": "dict", "set": "conjunto", "tuple": "tupla",
             "enumerate": "enumerate", "zip": "zip", "map": "map-filter", "filter": "map-filter", "open": "archivos", "input": "input", "int": "conversion", "float": "conversion", "str": "conversion", "bool": "bool",
             "round": "round", "abs": "abs", "type": "type", "isinstance": "type"}


def conceptos(codigo):
    s = set()
    for n in ast.walk(ast.parse(codigo)):
        if isinstance(n, ast.List): s.add("lista")
        elif isinstance(n, ast.Dict): s.add("dict")
        elif isinstance(n, ast.Set): s.add("conjunto")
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
    return s


apartados = [a["id"] for t in temario["temas"] for a in t["apartados"]]
pos = {a: i for i, a in enumerate(apartados)}
soluciones = json.loads((RAIZ / "plataforma/profesor/soluciones.json").read_text(encoding="utf8"))
publico = json.loads((RAIZ / "plataforma/publico/ejercicios.json").read_text(encoding="utf8"))
titulos = {e["id"]: e["titulo"] for u in publico["unidades"] + publico["bancoTareas"] for e in u["ejercicios"]}
problemas = []


def revisar(id_, lugar):
    for c in conceptos(soluciones[id_].get("solucion") or "pass"):
        ens = ENSENA.get(c)
        if ens is None or pos[ens] > pos[lugar]:
            problemas.append(f"{id_} {titulos[id_]} (en {lugar}) usa {c}, que se enseña en {ens}")


for t in temario["temas"]:
    for a in t["apartados"]:
        for e in a["ejercicios"]:
            revisar(e, a["id"])
for u in publico["bancoTareas"]:
    for e in u["ejercicios"]:
        revisar(e["id"], max(re.findall(r"\d+\.\d+", e["tema"]), key=lambda x: pos[x]))

ruta = {"unidades": [{"unidad": t["unidad"], "tema": t["n"], "titulo": t["titulo"], "apartados": [{"id": a["id"], "titulo": a["titulo"], "aprendes": a["aprendes"], "ejercicios": a["ejercicios"]} for a in t["apartados"]]} for t in temario["temas"]]}
(RAIZ / "plataforma/publico/ruta.json").write_text(json.dumps(ruta, ensure_ascii=False), encoding="utf8")
print("temas", len(temario["temas"]), "apartados", len(apartados), "ejercicios", sum(len(a["ejercicios"]) for t in temario["temas"] for a in t["apartados"]))
print("problemas de orden", len(problemas))
print("\n".join(problemas))
