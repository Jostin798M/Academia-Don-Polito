#!/usr/bin/env python3
"""Pone al día las diapositivas de ~/Proyectos/DIapositivas sin tocar su diseño: quita los códigos de unidad, deja el apartado
actual en cada ejercicio y guarda en fuente/extras/practicas.json qué ejercicio va en cada diapositiva. Copia antes en ~/Proyectos/respaldos/.
Uso: python -I actualizar-diapositivas.py
"""
import json, re, shutil, time, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ.parent / "DIapositivas"
temario = json.loads((RAIZ / "fuente/temario.json").read_text(encoding="utf8"))
apartado = {e: a["id"] for t in temario["temas"] for a in t["apartados"] for e in a["ejercicios"]}
pub = json.loads((RAIZ / "plataforma/publico/ejercicios.json").read_text(encoding="utf8"))
claves = list(pub.keys())
titulos = {e["id"]: e["titulo"] for k in ("temas", "unidades") for u in pub.get(k, []) for e in u["ejercicios"]}
respaldo = RAIZ.parent / "respaldos" / f"diapositivas-{time.strftime('%Y%m%d-%H%M%S')}"
respaldo.mkdir(parents=True)
# En las notas del orador, solo se cambia cómo se nombra lo anterior.
NOTAS = {"En la Unidad 1 ": "En el Tema 3 ", "en la Unidad 2 ": "en el Tema 10 "}
practicas, cambios = {}, 0
for t in temario["temas"]:
    ruta = ORIGEN / f"{t['archivo']}.pptx"
    shutil.copy2(ruta, respaldo / ruta.name)
    with zipfile.ZipFile(ruta) as z:
        infos = z.infolist()
        contenido = {i.filename: z.read(i.filename) for i in infos}
    nuevos = {}
    for nombre, datos in contenido.items():
        if not re.fullmatch(r"ppt/(slides/slide|notesSlides/notesSlide)\d+\.xml", nombre):
            continue
        x = antes = datos.decode("utf8")
        if "/slides/" in nombre:
            n = re.search(r"slide(\d+)\.xml", nombre).group(1)
            m = re.search(r"<a:t>([^<]*)\bU(\d)-(\d\d)\b([^<]*)</a:t>", x)
            if m:
                id_ = f"u{m.group(2)}-{m.group(3)}"
                practicas[f"{t['n']}-{n}"] = id_
                x = x.replace(m.group(0), f"<a:t>{m.group(1)}TEMA {t['n']}{m.group(4)}</a:t>")
                x = re.sub(r"<a:t>Plataforma · [^<]*</a:t>", f"<a:t>Plataforma · Apartado {apartado[id_]}</a:t>", x)
        x = re.sub(r"\b[uU]([1-5])-(\d\d)\b", lambda c: f"«{titulos[f'u{c.group(1)}-{c.group(2)}']}»", x)
        for a, b in NOTAS.items():
            x = x.replace(a, b)
        if x != antes:
            cambios += 1
            nuevos[nombre] = x.encode("utf8")
    temporal = ruta.with_suffix(".tmp")
    with zipfile.ZipFile(temporal, "w") as z:
        for i in infos:
            z.writestr(i, nuevos.get(i.filename, contenido[i.filename]), compress_type=i.compress_type)
    temporal.replace(ruta)
(RAIZ / "fuente/extras/practicas.json").write_text(json.dumps(practicas, indent=0, sort_keys=True), encoding="utf8")
print(f"{cambios} diapositivas o notas actualizadas, {len(practicas)} ejercicios enlazados. Copia en {respaldo}")
