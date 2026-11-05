// Selección de varios bloques: rango entre dos bloques y conmutar uno (Ctrl+clic).

import * as A from "../../core/actions";
import type { ID } from "../../core/types";
import { selectionAtom } from "../state";

/** Deja solo los bloques de nivel más alto: si un padre está seleccionado, sus hijos van con él. */
export function topLevel(ids: ID[]): ID[] {
  const set = new Set(ids);
  return ids.filter((id) => {
    for (let p = A.getBlock(id) && A.logicalParent(A.getBlock(id)!); p; p = A.logicalParent(p)) if (set.has(p.id)) return false;
    return true;
  });
}

/** Bloques que se pueden seleccionar (los que se dibujan como fila; no las columnas en sí). */
const selectable = (pageId: ID) => A.visibleBlocks(pageId).filter((b) => b.type !== "column");

/** Selecciona todos los bloques entre `a` y `b` (en orden de lectura, ambos incluidos). */
export function selectRange(pageId: ID, a: ID, b: ID) {
  const vis = selectable(pageId).map((x) => x.id);
  let i = vis.indexOf(a);
  let j = vis.indexOf(b);
  if (i < 0 || j < 0) return;
  if (i > j) [i, j] = [j, i];
  selectionAtom.set(topLevel(vis.slice(i, j + 1)));
}

export function toggleInSelection(id: ID) {
  const sel = selectionAtom.get();
  selectionAtom.set(sel.includes(id) ? sel.filter((x) => x !== id) : topLevel([...sel, id]));
}

/** Bloque de referencia para Mayús+clic: el bloque con el cursor o el primero seleccionado. */
export function selectionAnchor(): ID | null {
  const active = document.activeElement as HTMLElement | null;
  const row = active?.isContentEditable ? active.closest<HTMLElement>(".block-row[data-block-id]") : null;
  return row?.dataset.blockId ?? selectionAtom.get()[0] ?? null;
}
