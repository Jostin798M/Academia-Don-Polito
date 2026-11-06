#!/bin/bash
# Convierte las diapositivas de cada tema a PDF, sin notas del orador. Uso: generar-temas.sh [carpeta-temporal]
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"; RAIZ="$AQUI/../.."; TMP="${1:-$(mktemp -d)}"
python3 - "$RAIZ/fuente/temario.json" <<'P' | while IFS=$'\t' read -r origen destino; do
import json,sys
for t in json.load(open(sys.argv[1],encoding="utf8"))["temas"]:
    limpio=t["titulo"].replace(":"," -")
    print(f'{t["archivo"]}\tDiapositivas Tema {t["n"]:02d} (Unidad {t["unidad"]}) - {limpio}')
P
  python3 "$AQUI/convertir.py" "$RAIZ/../DIapositivas/$origen.pptx" "$TMP/$origen.html"
  node "$AQUI/imprimir.mjs" "$TMP/$origen.html" "$RAIZ/pdfs/$destino.pdf"
  echo "$destino"
done
