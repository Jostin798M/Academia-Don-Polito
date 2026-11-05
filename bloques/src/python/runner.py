# Ejecuta el código de una celda o de un ejercicio dentro de Pyodide y comprueba las reglas del curso.
import ast
import builtins
import contextlib
import io
import json
import os
import tempfile
import traceback

_NODOS = {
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


def _infringe(arbol, regla):
    if regla == "anidada":
        return any(isinstance(n, ast.List) and any(isinstance(e, ast.List) for e in n.elts) for n in ast.walk(arbol))
    if regla == "dict_anidado":
        return any(isinstance(n, ast.Dict) and any(isinstance(v, ast.Dict) for v in n.values) for n in ast.walk(arbol))
    if regla == "numpy":
        return any(
            (isinstance(n, ast.Import) and any(a.name.split(".")[0] == "numpy" for a in n.names))
            or (isinstance(n, ast.ImportFrom) and (n.module or "").split(".")[0] == "numpy")
            for n in ast.walk(arbol)
        )
    if regla == "externas":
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
    return any(isinstance(n, _NODOS[regla]) for n in ast.walk(arbol))


def _usa_nombre(arbol, nombre):
    if nombre in _NODOS:
        return any(isinstance(n, _NODOS[nombre]) for n in ast.walk(arbol))
    return any(
        (isinstance(n, ast.Name) and n.id == nombre) or (isinstance(n, ast.Attribute) and n.attr == nombre)
        for n in ast.walk(arbol)
    )


def _revisar(codigo, prohibir, sin_usar, exige):
    """Solo mira el código del estudiante: las llamadas de prueba no cuentan."""
    try:
        arbol = ast.parse(codigo)
    except SyntaxError:
        return [], [], []  # El error se informa al ejecutar.
    return (
        [r for r in prohibir if _infringe(arbol, r)],
        [n for n in sin_usar if _usa_nombre(arbol, n)],
        [n for n in exige if not _usa_nombre(arbol, n)],
    )


def _error_legible(exc):
    linea = None
    if isinstance(exc, SyntaxError):
        linea = exc.lineno
    else:
        for marco in traceback.extract_tb(exc.__traceback__):
            if marco.filename == "<celda>":
                linea = marco.lineno
    texto = traceback.format_exception_only(type(exc), exc)[-1].strip()
    return f"Línea {linea}: {texto}" if linea else texto


def _ejecutar(peticion):
    datos = json.loads(peticion)
    codigo = datos["codigo"]
    extra = datos.get("llamadas") or ""
    prohibidas, usadas, faltan = _revisar(codigo, datos.get("prohibir", []), datos.get("sinUsar", []), datos.get("exige", []))
    entradas = list(datos.get("entradas", []))
    faltan_datos = []

    def entrada(mensaje=""):
        # Muestra lo que se vería en pantalla: el mensaje y lo que escribe el usuario.
        if not entradas:
            faltan_datos.append(True)
            raise EOFError("El programa pidió más datos de los que hay en «Entradas».")
        valor = entradas.pop(0)
        print(f"{mensaje}{valor}")
        return valor

    carpeta_inicial = os.getcwd()
    carpeta = tempfile.mkdtemp()
    os.chdir(carpeta)
    for nombre, contenido in datos.get("archivos", {}).items():
        with open(nombre, "w", encoding="utf8") as f:
            f.write(contenido)

    entrada_original = builtins.input
    builtins.input = entrada
    salida = io.StringIO()
    error = None
    fuente = f"{codigo}\n\n{extra}" if extra else codigo
    try:
        with contextlib.redirect_stdout(salida), contextlib.redirect_stderr(salida):
            exec(compile(fuente, "<celda>", "exec"), {"__name__": "__main__"})
    except SystemExit:
        pass
    except BaseException as exc:  # También KeyboardInterrupt y errores del código del estudiante.
        error = _error_legible(exc)
    finally:
        builtins.input = entrada_original
        os.chdir(carpeta_inicial)
    return json.dumps(
        {
            "salida": salida.getvalue(),
            "error": error,
            "prohibidas": prohibidas,
            "usadas": usadas,
            "faltan": faltan,
            "sobran": entradas,
        },
        ensure_ascii=False,
    )
