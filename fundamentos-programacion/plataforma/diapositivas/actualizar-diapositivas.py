#!/usr/bin/env python3
"""Pone al día las diapositivas de ~/Proyectos/DIapositivas sin tocar su diseño ni las notas del orador:
la etiqueta «Plataforma · …» de cada ejercicio usa su apartado actual y el cierre dice cómo se completa el tema en la Ruta.
Guarda antes una copia en ~/Proyectos/respaldos/. Uso: python -I actualizar-diapositivas.py
"""
import json, re, shutil, time, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ.parent / "DIapositivas"
temario = json.loads((RAIZ / "fuente/temario.json").read_text(encoding="utf8"))
apartado = {e: a["id"] for t in temario["temas"] for a in t["apartados"] for e in a["ejercicios"]}
CIERRE = "Para completar cada apartado en la Ruta: abre estas diapositivas, lee su parte del apunte y resuelve sus ejercicios. Al final, completa el repaso del tema."
respaldo = RAIZ.parent / "respaldos" / f"diapositivas-{time.strftime('%Y%m%d-%H%M%S')}"
respaldo.mkdir(parents=True)
etiquetas = cierres = 0
for t in temario["temas"]:
    ruta = ORIGEN / f"{t['archivo']}.pptx"
    shutil.copy2(ruta, respaldo / ruta.name)
    nuevos = {}
    with zipfile.ZipFile(ruta) as z:
        infos = z.infolist()
        contenido = {i.filename: z.read(i.filename) for i in infos}
    for nombre, datos in contenido.items():
        if not re.fullmatch(r"ppt/slides/slide\d+\.xml", nombre):
            continue
        x = datos.decode("utf8")
        m = re.search(r"\bU(\d)-(\d\d)\b", x)
        if m and "Plataforma · " in x:
            id_ = f"u{m.group(1)}-{m.group(2)}"
            x, k = re.subn(r"<a:t>Plataforma · [^<]*</a:t>", f"<a:t>Plataforma · {m.group(0)} · Apartado {apartado[id_]}</a:t>", x)
            etiquetas += k
        if "SIGUE PRACTICANDO" in x:
            desde = x.index("SIGUE PRACTICANDO")
            forma = re.compile(r"<p:txBody>.*?</p:txBody>", re.S).search(x, desde)
            cuerpo = forma.group(0)
            rpr = next((r for r in re.findall(r"<a:rPr\b[^>]*?(?:/>|>.*?</a:rPr>)", cuerpo, re.S) if "Courier" not in r), None)
            if rpr is None:
                raise SystemExit(f"{ruta.name}: no hay formato de texto en el cierre")
            rpr = re.sub(r'sz="\d+"', 'sz="1400"', rpr)
            cabeza = re.match(r"<p:txBody>.*?(?=<a:p>)", cuerpo, re.S).group(0)
            x = x[: forma.start()] + f"{cabeza}<a:p><a:r>{rpr}<a:t>{CIERRE}</a:t></a:r></a:p></p:txBody>" + x[forma.end() :]
            cierres += 1
        nuevos[nombre] = x.encode("utf8")
    temporal = ruta.with_suffix(".tmp")
    with zipfile.ZipFile(temporal, "w") as z:
        for i in infos:
            z.writestr(i, nuevos.get(i.filename, contenido[i.filename]), compress_type=i.compress_type)
    temporal.replace(ruta)
print(f"{etiquetas} etiquetas y {cierres} cierres actualizados. Copia en {respaldo}")
