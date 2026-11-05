import { Fragment, useRef, useState, type DragEvent, type PointerEvent } from "react";
import * as A from "../../core/actions";
import { columnRatios, setColumnRatios } from "../../core/columns";
import { store, useStoreVersion } from "../../core/store";
import type { Block, ID } from "../../core/types";
import { useAtom } from "../state";
import { BlockList, draggingAtom, dropAtom } from "./BlockView";

/** Ancho mínimo de una columna, en fracción de la fila. */
const MIN = 0.08;

export function ColumnList({ block, pageId, depth, readOnly }: { block: Block; pageId: ID; depth: number; readOnly?: boolean }) {
  // Las columnas son registros propios: sus cambios (anchos, bloques) no tocan la fila.
  useStoreVersion();
  const ref = useRef<HTMLDivElement>(null);
  const drop = useAtom(dropAtom);
  // Mientras se arrastra un separador, los anchos viven aquí; al soltar se guardan en una transacción.
  const [live, setLive] = useState<number[] | null>(null);
  const cols = block.content.map((id) => store.get("block", id)).filter((c): c is Block => !!c && c.alive && c.type === "column");
  const ratios = live ?? columnRatios(block);

  const startResize = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (readOnly || e.button !== 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    // Espacio que se reparte entre las columnas (sin huecos ni rellenos): así la columna sigue
    // exactamente al ratón.
    const width =
      [...(ref.current?.querySelectorAll<HTMLElement>(":scope > .b-column") ?? [])].reduce((sum, c) => sum + c.clientWidth - parseFloat(getComputedStyle(c).paddingLeft), 0) || 1;
    const start = columnRatios(block);
    const x0 = e.clientX;
    let cur = start;
    const move = (ev: globalThis.PointerEvent) => {
      const pair = start[i] + start[i + 1];
      const d = (ev.clientX - x0) / width;
      const left = Math.min(pair - MIN, Math.max(MIN, start[i] + d));
      cur = start.map((r, k) => (k === i ? left : k === i + 1 ? pair - left : r));
      setLive(cur);
    };
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      setLive(null);
      if (cur !== start) setColumnRatios(block.id, cur);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  // Soltar en el hueco bajo el último bloque de una columna lo añade al final de esa columna.
  const overColumn = (col: Block) => (e: DragEvent) => {
    const dragging = draggingAtom.get();
    if (!dragging || dragging.includes(col.id) || dragging.includes(block.id)) return;
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).classList.contains("b-column-tail")) return;
    e.preventDefault();
    e.stopPropagation();
    const cur = dropAtom.get();
    if (!cur || cur.id !== col.id) dropAtom.set({ id: col.id, where: "inside" });
  };
  const dropColumn = (col: Block) => (e: DragEvent) => {
    const d = dropAtom.get();
    const ids = draggingAtom.get();
    if (!d || d.id !== col.id || !ids) return;
    e.preventDefault();
    e.stopPropagation();
    dropAtom.set(null);
    draggingAtom.set(null);
    for (const x of ids) A.moveBlock(x, col.id, "inside");
  };

  return (
    <div className="b-columns" ref={ref}>
      {cols.map((col, i) => (
        <Fragment key={col.id}>
          {i > 0 && (
            <div
              className={`b-col-resizer${live ? " active" : ""}${readOnly ? " ro" : ""}`}
              onPointerDown={startResize(i - 1)}
              onDoubleClick={() => !readOnly && setColumnRatios(block.id, cols.map(() => 1))}
              title={readOnly ? undefined : "Arrastra para cambiar el ancho · Doble clic para igualar"}
              aria-hidden
            />
          )}
          <div
            className={`b-column${drop?.id === col.id ? " drop-inside" : ""}`}
            data-column-id={col.id}
            style={{ flexGrow: ratios[i] ?? 1 }}
            onDragOver={overColumn(col)}
            onDrop={dropColumn(col)}
          >
            <BlockList ids={col.content} pageId={pageId} depth={depth} readOnly={readOnly} />
            <div className="b-column-tail" />
          </div>
        </Fragment>
      ))}
    </div>
  );
}
