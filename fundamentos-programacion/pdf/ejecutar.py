# Ejecuta el código de un ejercicio y comprueba las reglas de su unidad.
# Recibe JSON por stdin: {"codigo", "entradas", "prohibir"}. Devuelve JSON: {"salida", "error", "reglas"}.
import ast
import builtins
import contextlib
import io
import json
import sys
import traceback

NODOS = {
    "def": (ast.FunctionDef, ast.Lambda),
    "if": (ast.If, ast.IfExp),
    "for": (ast.For,),
    "while": (ast.While,),
    "comprehension": (ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp),
    "break": (ast.Break,),
    "continue": (ast.Continue,),
    "pass": (ast.Pass,),
    "dict": (ast.Dict, ast.DictComp),
}


def infracciones(arbol, nombre):
    """Reglas del curso que no se reducen a buscar un tipo de nodo."""
    if nombre == "anidada":
        return any(isinstance(n, ast.List) and any(isinstance(e, ast.List) for e in n.elts) for n in ast.walk(arbol))
    if nombre == "dict_anidado":
        return any(isinstance(n, ast.Dict) and any(isinstance(v, ast.Dict) for v in n.values) for n in ast.walk(arbol))
    if nombre == "numpy":
        return any(
            (isinstance(n, ast.Import) and any(a.name.split(".")[0] == "numpy" for a in n.names))
            or (isinstance(n, ast.ImportFrom) and (n.module or "").split(".")[0] == "numpy")
            for n in ast.walk(arbol)
        )
    if nombre == "externas":
        permitidos = set(dir(builtins))
        for n in arbol.body:
            if isinstance(n, ast.FunctionDef):
                permitidos.add(n.name)
            elif isinstance(n, (ast.Import, ast.ImportFrom)):
                permitidos.update((a.asname or a.name).split(".")[0] for a in n.names)
        for f in ast.walk(arbol):
            if isinstance(f, ast.FunctionDef):
                locales = {a.arg for a in f.args.args + f.args.kwonlyargs}
                locales |= {x.id for x in ast.walk(f) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Store)}
                if any(isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load) and x.id not in locales | permitidos for x in ast.walk(f)):
                    return True
        return False
    return any(isinstance(n, NODOS[nombre]) for n in ast.walk(arbol))

datos = json.load(sys.stdin)
codigo, entradas = datos["codigo"], list(datos.get("entradas", []))
reglas = []
try:
    arbol = ast.parse(codigo)
    for nombre in datos.get("prohibir", []):
        if infracciones(arbol, nombre):
            reglas.append(nombre)
except SyntaxError:
    pass  # El error se informa al ejecutar: un código para depurar puede no compilar.


def entrada(mensaje=""):
    # Muestra lo que se vería en pantalla: el mensaje y lo que escribe el usuario.
    valor = entradas.pop(0)
    print(f"{mensaje}{valor}")
    return valor


builtins.input = entrada
salida = io.StringIO()
error = None
try:
    with contextlib.redirect_stdout(salida):
        exec(compile(codigo, "ejercicio", "exec"), {"__name__": "__main__"})
except BaseException:
    error = traceback.format_exc().strip().splitlines()[-1]
print(json.dumps({"salida": salida.getvalue(), "error": error, "reglas": reglas, "sobran": entradas}, ensure_ascii=False))
