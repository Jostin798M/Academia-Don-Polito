# Cambia las tareas que usaban ejercicios de práctica por enunciados propios de tarea, de la misma unidad.
# Quita las entregas de esas tareas, porque respondían a otro enunciado. Uso: python migrar-tareas.py datos.json
import json, re, sys

ruta = sys.argv[1]
d = json.load(open(ruta, encoding="utf8"))
datos = d["datos"]
POR_UNIDAD = 4
cambiadas = set()
for t in datos["tareas"]:
    if not any(x.startswith("u") for x in t.get("ejercicios", [])):
        continue
    usados, nuevos = {}, []
    for x in t["ejercicios"]:
        m = re.match(r"[ut](\d)-", x)
        if x.startswith("t"):
            nuevos.append(x)
            continue
        n = int(m.group(1))
        usados[n] = usados.get(n, 0) + 1
        if usados[n] <= POR_UNIDAD:
            nuevos.append(f"t{n}-{usados[n]:02d}")
    t["ejercicios"] = nuevos
    cambiadas.add(t["id"])
quitadas = sum(1 for e in datos["entregas"] if e["tareaId"] in cambiadas)
datos["entregas"] = [e for e in datos["entregas"] if e["tareaId"] not in cambiadas]
json.dump(d, open(ruta, "w", encoding="utf8"), ensure_ascii=False)
print("tareas cambiadas", len(cambiadas), "entregas quitadas", quitadas)
