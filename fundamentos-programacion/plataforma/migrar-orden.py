# Lleva una copia de los datos al nuevo orden: control es la Unidad 2 y funciones la Unidad 3.
# Uso: python migrar-orden.py origen.json destino.json   No modifica el origen.
import json, re, sys

origen, destino = sys.argv[1:3]
d = json.load(open(origen, encoding="utf8"))
cambiar_id = lambda t: re.sub(r"\bu([23])-(\d\d)\b", lambda m: f"u{5 - int(m.group(1))}-{m.group(2)}", t)
cambiar_unidad = lambda t: re.sub(r"\bUnidad ([23])\b", lambda m: f"Unidad {5 - int(m.group(1))}", t)
datos = d["datos"]
for p in datos["paralelos"]:
    for clave in ("unidades", "parcialUnidades"):
        v = p.get(clave)
        if v:
            p[clave] = {("3" if k == "2" else "2" if k == "3" else k): x for k, x in v.items()}
    for m in p.get("modulos", []):
        m["titulo"] = cambiar_unidad(m["titulo"])
        for i in m["items"]:
            i["titulo"] = cambiar_unidad(i["titulo"])
            if i.get("ref"):
                i["ref"] = cambiar_id(i["ref"])
            if i.get("tipo") == "apunte":
                i.pop("paginaTitulo", None)
for t in datos["tareas"]:
    t["ejercicios"] = [cambiar_id(x) for x in t.get("ejercicios", [])]
for e in datos["entregas"]:
    e["ejercicioId"] = cambiar_id(e["ejercicioId"])
# Las sesiones son de la otra dirección y los apuntes se vuelven a subir con el material nuevo.
d["sesiones"], d["fallos"], d["apuntes"], d["marcasApuntes"] = {}, {}, {}, {}
with open(destino, "w", encoding="utf8") as f:
    json.dump(d, f, ensure_ascii=False)
print("cursos", len(datos["paralelos"]), "tareas", len(datos["tareas"]), "entregas", len(datos["entregas"]), "cuentas", len(d["cuentas"]))
