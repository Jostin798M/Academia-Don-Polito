# Deja listo un curso local: un módulo por tema con diapositivas, apunte y práctica, tareas por unidad y simulacros por parcial.
# Uso: python preparar-curso.py datos.json curso_id   Conserva estudiantes, parciales, entregas e intentos.
import json, re, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ruta, curso_id = sys.argv[1:3]
RAIZ = Path(__file__).resolve().parents[1]
d = json.load(open(ruta, encoding="utf8"))
datos = d["datos"]
pub = json.loads((RAIZ / "plataforma/publico/ejercicios.json").read_text(encoding="utf8"))
banco = json.loads((RAIZ / "plataforma/profesor/banco.json").read_text(encoding="utf8"))
curso = next(p for p in datos["paralelos"] if p["id"] == curso_id)
ECU = timezone(timedelta(hours=-5))
ahora = datetime.now(ECU)
iso = lambda x: x.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
fin_dia = lambda dias: iso((ahora + timedelta(days=dias)).replace(hour=23, minute=59, second=0, microsecond=0))
PARCIAL = {1: "p1", 2: "p1", 3: "p1", 4: "p2", 5: "p2"}

curso["nombre"], curso["periodo"] = "Paralelo 1", "2026"
curso["parcialUnidades"] = {}
curso["unidades"] = {str(u): iso(ahora) for u in range(1, 6)}
curso["clases"] = [c for c in curso.get("clases", []) if "example.com" not in c.get("url", "")]
curso["anuncios"] = [{"id": "bienvenida", "titulo": "Bienvenidos al curso", "texto": "En Módulos encontrarás cada tema con sus diapositivas, apunte y práctica. Sigue la Ruta para saber qué hacer a continuación. Cada apartado usa solo lo que ya se explicó antes.", "fecha": iso(ahora)}]
# Tareas: una por tema. Conserva las que ya existen por su id.
temario = json.loads((RAIZ / "fuente/temario.json").read_text(encoding="utf8"))
tema_de = lambda e: max(int(x) for x in re.findall(r"(\d+)\.\d+", e["tema"]))
ids_tarea = {}
for pos, t_ in enumerate(temario["temas"]):
    n = t_["n"]
    previa = next((t for t in datos["tareas"] if t["id"] == f"tarea-tema-{n:02d}"), None)
    t = previa or {"id": f"tarea-tema-{n:02d}", "paraleloId": curso_id}
    t.update(titulo=f"Tarea del Tema {n}: {t_['titulo']}", abre=iso(ahora), cierra=fin_dia(7 * (pos + 1)), puntos=20, publicada=True, ejercicios=[e["id"] for u in pub["bancoTareas"] for e in u["ejercicios"] if tema_de(e) == n])
    if not previa: datos["tareas"].append(t)
    ids_tarea[n] = t

# Simulacros de práctica, con preguntas ya verificadas del banco.
tipos_conceptos = ("multiple", "vf", "corta", "numerica", "emparejar")
def grupos(unidades, lectura, conceptos, puntos_codigo):
    q = [p for p in banco if unidades[0] <= p.get("tema", 0) <= unidades[-1]]
    g = lambda i, t, e, pts, ps: {"id": i, "titulo": t, "elegir": min(e, len(ps)), "puntos": pts, "preguntas": ps}
    return [
        g("g1", "Lectura de código", lectura, 10, [p for p in q if p["tipo"] == "opcion"]),
        g("g2", "Conceptos", conceptos, 10, [p for p in q if p["tipo"] in tipos_conceptos]),
        g("g3", "Programación", 1, puntos_codigo, [p for p in q if p["tipo"] == "codigo"]),
    ]
def simulacro(id_, titulo, parcial, unidades, dias):
    previo = next((x for x in datos["examenes"] if x["id"] == id_), None)
    base = next((x for x in datos["examenes"] if x["paraleloId"] == curso_id), {})
    e = {**base, **(previo or {}), "id": id_, "paraleloId": curso_id, "titulo": titulo, "parcial": parcial, "tipo": "practica", "publicado": True,
         "instrucciones": f"Simulacro de práctica de los Temas {unidades[0]} a {unidades[-1]}. No es un examen oficial ni cuenta para la nota: úsalo para medir lo que ya dominas.",
         "abre": iso(ahora), "cierra": fin_dia(dias), "minutos": 45, "intentos": 3, "politica": "mejor", "mezclarOpciones": True, "unaALaVez": False, "sinRetroceder": False,
         "codigoAcceso": "", "compromiso": "Me comprometo a resolver este simulacro de manera honesta, con mis propias habilidades y conocimientos.",
         "resultados": "siempre", "verCorrectas": True, "prorrogas": (previo or {}).get("prorrogas", {}), "grupos": grupos(unidades, 5, 4, 30)}
    if previo: datos["examenes"][datos["examenes"].index(previo)] = e
    else: datos["examenes"].append(e)
    return e
datos["examenes"] = [x for x in datos["examenes"] if x["paraleloId"] != curso_id or x["id"] in ("demo-e1", "simulacro-p2")]
s1 = simulacro("demo-e1", "Simulacro del primer parcial", "p1", [1, 12], 42)
s2 = simulacro("simulacro-p2", "Simulacro del segundo parcial", "p2", [13, 16], 70)

# Módulos: uno por tema, en orden de clase. La tarea de cada unidad va en su último tema.
titulos = {e["id"]: e["titulo"] for u in pub["unidades"] for e in u["ejercicios"]}
modulos = []
for t in temario["temas"]:
    n, u = t["n"], t["unidad"]
    archivo = next(p["archivo"] for p in pub["pdfs"] if p["archivo"].startswith(f"Diapositivas Tema {n:02d} "))
    objetivo = re.search(r"\*\*Objetivo del tema:\*\* (.+)", next((RAIZ / "fuente").glob(f"{n:02d} Tema *.md")).read_text(encoding="utf8")).group(1)
    items = [{"id": f"t{n}-objetivo", "tipo": "texto", "titulo": "Texto", "texto": f"Objetivo: {objetivo} Empieza por las diapositivas, luego lee el apunte y practica."},
             {"id": f"t{n}-diapositivas", "tipo": "pdf", "titulo": f"Diapositivas del Tema {n}", "archivo": archivo},
             {"id": f"t{n}-apunte", "tipo": "apunte", "titulo": f"Apunte del Tema {n}", "paginaTitulo": f"Tema {n} · {t['titulo']}"}]
    items += [{"id": f"t{n}-{e}", "tipo": "ejercicio", "titulo": titulos[e], "ref": e} for a in t["apartados"] for e in a["ejercicios"]]
    for grupo, sufijo, nombre in (("Guías", "guia", "Guía"), ("Hojas de ejercicios", "hoja", "Hoja de ejercicios")):
        pdf = next((p["archivo"] for p in pub["pdfs"] if p["grupo"] == grupo and p["titulo"].startswith(f"Tema {n:02d} ")), None)
        if pdf: items.insert(3, {"id": f"t{n}-{sufijo}", "tipo": "pdf", "titulo": f"{nombre} del Tema {n}", "archivo": pdf})
    items.append({"id": f"t{n}-tarea", "tipo": "tarea", "titulo": ids_tarea[n]["titulo"], "ref": ids_tarea[n]["id"]})
    modulos.append({"id": f"tema-{n:02d}", "titulo": f"Tema {n}: {t['titulo']}", "publicado": True, "parcial": PARCIAL[u], "items": items})
    if n in (12, 16):
        s = s1 if n == 12 else s2
        nombre = "primer" if n == 12 else "segundo"
        modulos.append({"id": f"cierre-{nombre}", "titulo": f"Cierre del {nombre} parcial", "publicado": True, "parcial": s["parcial"], "items": [
            {"id": f"cierre-{nombre}-texto", "tipo": "texto", "titulo": "Texto", "texto": "Repasa lo que marcó tu Ruta y mide tu avance con este simulacro. Puedes intentarlo hasta tres veces."},
            {"id": f"cierre-{nombre}-examen", "tipo": "examen", "titulo": s["titulo"], "ref": s["id"]}]})
curso["modulos"] = modulos
with open(ruta, "w", encoding="utf8") as f:
    json.dump(d, f, ensure_ascii=False)
print("módulos", len(modulos), "· tareas", len([t for t in datos["tareas"] if t["paraleloId"] == curso_id]), "· simulacros", len([x for x in datos["examenes"] if x["paraleloId"] == curso_id]))
print("preguntas por simulacro", [[(g["titulo"], g["elegir"], len(g["preguntas"])) for g in s["grupos"]] for s in (s1, s2)])
print("cierres de tarea", [t["cierra"][:10] for t in datos["tareas"] if t["paraleloId"] == curso_id])
