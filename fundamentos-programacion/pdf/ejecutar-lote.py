# Ejecuta los ejemplos del formulario. Recibe JSON [{codigo, previo}] y devuelve la salida real de cada uno; si uno falla, indica cuál.
import contextlib, io, json, random, sys
import numpy as np
import pandas as pd

salidas = []
for e in json.load(sys.stdin):
    b = io.StringIO()
    try:
        with contextlib.redirect_stdout(b):
            exec(e["previo"] + "\n" + e["codigo"], {"random": random, "np": np, "pd": pd})
    except Exception as x:
        sys.exit(f"Falló «{e['codigo']}»: {x}")
    salidas.append(b.getvalue().rstrip())
print(json.dumps(salidas))
