# Deja listo el curso: un módulo por unidad con diapositivas, apunte, práctica y tarea, y simulacros por parcial.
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
curso["anuncios"] = [{"id": "bienvenida", "titulo": "Bienvenidos al curso", "texto": "En Módulos encontrarás cada unidad con sus diapositivas, apuntes, práctica y tarea. Sigue la Ruta para saber qué hacer a continuación. Cada apartado usa solo lo que ya se explicó antes.", "fecha": iso(ahora)}]
apuntes_previos = {}
for m in curso.get("modulos", []):
    for i in m["items"]:
        n = re.search(r"Unidad (\d)", i["titulo"])
        if i["tipo"] == "apunte" and n: apuntes_previos[int(n.group(1))] = i

# Tareas: una por unidad, con sus cuatro enunciados. Las existentes conservan su id y sus entregas.
tareas_previas = {}
for t in datos["tareas"]:
    if t["paraleloId"] == curso_id and t.get("ejercicios"):
        tareas_previas[int(t["ejercicios"][0][1])] = t
ids_tarea = {}
for pos, u in enumerate(pub["bancoTareas"]):
    n = u["unidad"]
    t = tareas_previas.get(n) or {"id": f"tarea-u{n}", "paraleloId": curso_id}
    t.update(titulo=f"Tarea de la Unidad {n}: {u['titulo']}", abre=iso(ahora), cierra=fin_dia(14 * (pos + 1)), puntos=20, publicada=True, ejercicios=[e["id"] for e in u["ejercicios"]])
    if t not in datos["tareas"]: datos["tareas"].append(t)
    ids_tarea[n] = t

# Simulacros de práctica, con preguntas ya verificadas del banco.
tipos_conceptos = ("multiple", "vf", "corta", "numerica", "emparejar")
def grupos(unidades, lectura, conceptos, puntos_codigo):
    q = [p for p in banco if p.get("unidad") in unidades]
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
         "instrucciones": f"Simulacro de práctica de las Unidades {unidades[0]} a {unidades[-1]}. No es un examen oficial ni cuenta para la nota: úsalo para medir lo que ya dominas.",
         "abre": iso(ahora), "cierra": fin_dia(dias), "minutos": 45, "intentos": 3, "politica": "mejor", "mezclarOpciones": True, "unaALaVez": False, "sinRetroceder": False,
         "codigoAcceso": "", "compromiso": "Me comprometo a resolver este simulacro de manera honesta, con mis propias habilidades y conocimientos.",
         "resultados": "siempre", "verCorrectas": True, "prorrogas": (previo or {}).get("prorrogas", {}), "grupos": grupos(unidades, 5, 4, 30)}
    if previo: datos["examenes"][datos["examenes"].index(previo)] = e
    else: datos["examenes"].append(e)
    return e
datos["examenes"] = [x for x in datos["examenes"] if x["paraleloId"] != curso_id or x["id"] in ("demo-e1", "simulacro-p2")]
s1 = simulacro("demo-e1", "Simulacro del primer parcial", "p1", [1, 2, 3], 42)
s2 = simulacro("simulacro-p2", "Simulacro del segundo parcial", "p2", [4, 5], 70)

# Módulos.
OBJETIVOS = {}
for f in (RAIZ / "fuente").glob("0[1-5]*.md"):
    m = re.search(r"\*\*Objetivo de la unidad:\*\*\s*(.+)", f.read_text(encoding="utf8"))
    if m: OBJETIVOS[int(f.name[1])] = m.group(1).strip()
modulos = []
previos = {int(re.search(r"Unidad (\d)", m["titulo"]).group(1)): m for m in curso.get("modulos", []) if re.search(r"Unidad (\d)", m["titulo"])}
for u in pub["unidades"]:
    n = u["unidad"]
    archivo = next(p["archivo"] for p in pub["pdfs"] if p["grupo"] == "Diapositivas" and f"Unidad {n} " in p["archivo"])
    objetivo = OBJETIVOS.get(n, "")
    items = [{"id": f"u{n}-objetivo", "tipo": "texto", "titulo": "Texto", "texto": f"Objetivo: {objetivo[0].lower() + objetivo[1:]} Empieza por las diapositivas, luego el apunte, practica y entrega la tarea."},
             {"id": f"u{n}-diapositivas", "tipo": "pdf", "titulo": f"Diapositivas de la Unidad {n}", "archivo": archivo}]
    apunte = apuntes_previos.get(n)
    items.append(apunte if apunte else {"id": f"u{n}-apunte", "tipo": "apunte", "titulo": f"Apunte de la Unidad {n}"})
    for nivel in ("Fácil", "Intermedio", "Avanzado"):
        e = next((x for x in u["ejercicios"] if x["nivel"] == nivel and x["tipo"] == "codigo"), None)
        if e: items.append({"id": f"u{n}-{e['id']}", "tipo": "ejercicio", "titulo": e["titulo"], "ref": e["id"]})
    items.append({"id": f"u{n}-mas", "tipo": "texto", "titulo": "Texto", "texto": f"Hay {len(u['ejercicios'])} ejercicios de esta unidad en la sección Ejercicios."})
    items.append({"id": f"u{n}-tarea", "tipo": "tarea", "titulo": ids_tarea[n]["titulo"], "ref": ids_tarea[n]["id"]})
    modulos.append({"id": previos.get(n, {}).get("id", f"modulo-u{n}"), "titulo": f"Unidad {n}: {u['titulo']}", "publicado": True, "parcial": PARCIAL[n], "items": items})
    if n in (3, 5):
        s = s1 if n == 3 else s2
        nombre = "primer" if n == 3 else "segundo"
        modulos.append({"id": f"cierre-{nombre}", "titulo": f"Cierre del {nombre} parcial", "publicado": True, "parcial": s["parcial"], "items": [
            {"id": f"cierre-{nombre}-texto", "tipo": "texto", "titulo": "Texto", "texto": "Repasa lo que marcó tu Ruta y mide tu avance con este simulacro. Puedes intentarlo hasta tres veces."},
            {"id": f"cierre-{nombre}-examen", "tipo": "examen", "titulo": s["titulo"], "ref": s["id"]}]})
curso["modulos"] = modulos
with open(ruta, "w", encoding="utf8") as f:
    json.dump(d, f, ensure_ascii=False)
print("módulos", len(modulos), "· tareas", len([t for t in datos["tareas"] if t["paraleloId"] == curso_id]), "· simulacros", len([x for x in datos["examenes"] if x["paraleloId"] == curso_id]))
print("preguntas por simulacro", [[(g["titulo"], g["elegir"], len(g["preguntas"])) for g in s["grupos"]] for s in (s1, s2)])
print("cierres de tarea", [t["cierra"][:10] for t in datos["tareas"] if t["paraleloId"] == curso_id])
