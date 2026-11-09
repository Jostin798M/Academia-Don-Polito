#!/usr/bin/env python3
"""Publica la materia Estadística para la plataforma.

Escribe, dentro de fundamentos-programacion/plataforma:
- publico/materias/estadistica/ejercicios.json  ejercicios con sus respuestas (el servidor las quita al estudiante)
- publico/materias/estadistica/ruta.json        la ruta del curso por apartados
- profesor/estadistica/soluciones.json          la solución explicada de cada ejercicio (solo el profesor)
- profesor/estadistica/banco.json               banco de preguntas de examen

Uso: .venv/bin/python generar.py   (con numpy y scipy)
"""
import hashlib
import importlib
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
PLATAFORMA = RAIZ.parent / "fundamentos-programacion" / "plataforma"
PUBLICO = PLATAFORMA / "publico" / "materias" / "estadistica"
PRIVADO = PLATAFORMA / "profesor" / "estadistica"
sys.path.insert(0, str(RAIZ))

TEMAS = [importlib.import_module(f"temas.t{n:02d}").TEMA for n in range(1, 13) if (RAIZ / "temas" / f"t{n:02d}.py").exists()]
problemas = []

ids = set()
for t in TEMAS:
    apartados = {a["id"] for a in t.apartados}
    for e in t.ejercicios + t.tareas:
        if e["id"] in ids:
            problemas.append(f"id repetido: {e['id']}")
        ids.add(e["id"])
        if e["tema"] not in apartados:
            problemas.append(f"{e['id']}: el apartado {e['tema']} no existe en el tema {t.numero}")
        if not e["_solucion"]:
            problemas.append(f"{e['id']}: sin solución explicada")
        for c in e["casos"]:
            if e["tipo"] == "numerica" and not c.get("etiqueta"):
                problemas.append(f"{e['id']}: un caso numérico sin etiqueta")
        # Las fórmulas en línea deben estar cerradas: «$...$» en pares.
        for campo in [e["enunciado"], *(e.get("opciones") or []), *(c.get("etiqueta", "") for c in e["casos"])]:
            if campo.count("$") % 2:
                problemas.append(f"{e['id']}: un «$» sin cerrar en «{campo[:50]}»")
    for a in t.apartados:
        if not a["ejercicios"]:
            problemas.append(f"Tema {t.numero}: el apartado {a['id']} no tiene ejercicios")

if problemas:
    print("\n".join(problemas))
    sys.exit(1)


def publico(e):
    return {k: v for k, v in e.items() if not k.startswith("_")}


# PDF publicados (los genera pdf/generar.mjs); la lista sale de lo que hay en la carpeta.
pdfs = []
carpeta_pdfs = PUBLICO / "pdfs"
for f in sorted(carpeta_pdfs.glob("*.pdf")) if carpeta_pdfs.exists() else []:
    nombre = f.stem
    if nombre.startswith("Formulario"):
        pdfs.append({"titulo": nombre.replace(" - Estadística", ""), "grupo": "Formularios", "archivo": f.name})
    else:
        m = re.match(r"(Hoja de ejercicios|Guía) (Tema \d+ - .+)$", nombre)
        if m:
            pdfs.append({"titulo": m.group(2), "grupo": "Hojas de ejercicios" if m.group(1).startswith("Hoja") else "Guías", "archivo": f.name})

temas = [
    {"tema": t.numero, "titulo": t.titulo, "indicacion": t.indicacion, "referencia": t.referencia, "ejercicios": [publico(e) for e in t.ejercicios]}
    for t in TEMAS
]
banco_tareas = [
    {"tema": t.numero, "titulo": t.titulo, "indicacion": t.indicacion, "referencia": t.referencia, "ejercicios": [publico(e) for e in t.tareas]}
    for t in TEMAS
    if t.tareas
]
contenido = {"temas": temas, "bancoTareas": banco_tareas, "pdfs": pdfs}
version = hashlib.sha256(json.dumps(contenido, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:12]
ruta = {"temas": [{"tema": t.numero, "titulo": t.titulo, "apartados": t.apartados} for t in TEMAS]}

soluciones = {e["id"]: {"solucion": e["_solucion"]} for t in TEMAS for e in t.ejercicios + t.tareas}

banco = []
for t in TEMAS:
    for q in t.banco:
        n = len(banco) + 1
        bid = f"est-banco-{n}"
        p = {"id": bid, "tipo": q["tipo"], "enunciado": q["enunciado"], "tema": q["tema"]}
        if q.get("comentario"):
            p["comentarioIncorrecto"] = q["comentario"]
        if q["tipo"] in ("opcion", "multiple"):
            p["opciones"] = [{"id": f"{bid}-{i}", "texto": o["texto"], "correcta": bool(o.get("correcta"))} for i, o in enumerate(q["opciones"])]
        elif q["tipo"] == "vf":
            p["opciones"] = [{"id": f"{bid}-v", "texto": "Verdadero", "correcta": bool(q["correcta"])}, {"id": f"{bid}-f", "texto": "Falso", "correcta": not q["correcta"]}]
        elif q["tipo"] == "numerica":
            p["numerica"] = {"modo": "exacta", "valor": float(q["valor"]), "margen": float(q.get("margen", 0))}
        elif q["tipo"] == "corta":
            p["aceptadas"] = q["aceptadas"]
        elif q["tipo"] == "emparejar":
            p["pares"] = q["pares"]
            p["distractores"] = q.get("distractores", [])
        banco.append(p)

PUBLICO.mkdir(parents=True, exist_ok=True)
PRIVADO.mkdir(parents=True, exist_ok=True)
(PUBLICO / "ejercicios.json").write_text(json.dumps({"version": version, **contenido}, ensure_ascii=False, indent=1))
(PUBLICO / "ruta.json").write_text(json.dumps(ruta, ensure_ascii=False, indent=1))
(PRIVADO / "soluciones.json").write_text(json.dumps(soluciones, ensure_ascii=False, indent=1))
(PRIVADO / "banco.json").write_text(json.dumps(banco, ensure_ascii=False, indent=1))
n_ej = sum(len(t.ejercicios) for t in TEMAS)
n_ta = sum(len(t.tareas) for t in TEMAS)
print(f"Estadística {version}: {len(TEMAS)} temas, {n_ej} ejercicios, {n_ta} enunciados de tarea, {len(banco)} preguntas de banco, {len(pdfs)} PDF.")
