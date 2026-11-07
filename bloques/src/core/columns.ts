// Columnas de bloques, como en Notion: un bloque `column_list` cuyos hijos son bloques
// `column`, y cada columna contiene bloques normales. El ancho relativo de cada columna
// se guarda en `format.column_ratio` (las fracciones de una fila suman 1).
//
// Reglas que Notion mantiene y que aquí aplica un normalizador del store, dentro de la
// misma transacción (un solo Ctrl+Z):
// - una columna sin bloques desaparece y las demás reparten su ancho;
// - una fila con una sola columna se deshace: sus bloques vuelven a la página;
// - no hay columnas dentro de columnas.

import type { Operation } from "./ops";
import { store } from "./store";
import { containerOf, getBlock, logicalParent, makeBlock, setOp, updateOp } from "./actions";
import type { Block, ID } from "./types";

const listOp = (id: ID, command: "listAfter" | "listBefore" | "listRemove", args: unknown): Operation => ({
  table: "block",
  id,
  path: ["content"],
  command,
  args,
});

const aliveKids = (b: Block) => b.content.map((id) => getBlock(id)).filter((c): c is Block => !!c && c.alive);

/** Fracciones actuales de las columnas vivas de una fila (reparto igual si faltan). */
export function columnRatios(list: Block): number[] {
  const cols = aliveKids(list);
  const raw = cols.map((c) => (c.format.column_ratio && c.format.column_ratio > 0 ? c.format.column_ratio : 1 / cols.length));
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((r) => r / sum);
}

/** ¿Está el bloque dentro de una columna (a cualquier profundidad, sin cruzar una página)? */
export function insideColumn(b: Block | undefined): boolean {
  for (let p = b && logicalParent(b); p; p = logicalParent(p)) {
    if (p.type === "column") return true;
    if (p.type === "page" || p.type === "collection_view_page") return false;
  }
  return false;
}

const hasColumns = (id: ID): boolean => {
  const b = getBlock(id);
  if (!b || !b.alive) return false;
  return b.type === "column_list" || (b.type !== "page" && b.content.some(hasColumns));
};

// ---------------------------------------------------------------------------
// Normalizador
// ---------------------------------------------------------------------------

export function normalizeColumns(ops: Operation[]): Operation[] {
  const cand = new Set<ID>();
  for (const o of ops) {
    if (o.table !== "block") continue;
    cand.add(o.id);
    const b = getBlock(o.id);
    if (b?.parent_table === "block") cand.add(b.parent_id);
  }
  const out: Operation[] = [];
  const done = new Set<ID>();
  for (const id of cand) {
    const b = getBlock(id);
    if (!b || !b.alive || done.has(id)) continue;
    if (b.type === "column") {
      // Una tarjeta de referencia de la pizarra no tiene bloques propios: muestra un apunte o un ejercicio.
      if (aliveKids(b).length > 0 || b.format.ref) continue;
      const list = getBlock(b.parent_id);
      done.add(id);
      if (list) out.push(listOp(list.id, "listRemove", { id }));
      out.push(updateOp("block", id, [], { alive: false }));
    } else if (b.type === "column_list") {
      done.add(id);
      const cols = aliveKids(b).filter((c) => c.type === "column");
      const cont = containerOf(b);
      if (cols.length >= 2) {
        // Tras quitar una columna, las restantes reparten el hueco en proporción.
        const ratios = columnRatios(b);
        cols.forEach((c, i) => {
          if (Math.abs((c.format.column_ratio ?? 0) - ratios[i]) > 1e-6) out.push(setOp("block", c.id, ["format", "column_ratio"], ratios[i]));
        });
        continue;
      }
      // 0 o 1 columna: la fila se deshace y sus bloques quedan en su lugar.
      if (cont && cont.table === "block") {
        let after = b.id;
        for (const col of cols) {
          for (const child of aliveKids(col)) {
            out.push(listOp(cont.id, "listAfter", { id: child.id, after }));
            out.push(updateOp("block", child.id, [], { parent_id: cont.id, parent_table: "block" }));
            after = child.id;
          }
          out.push(updateOp("block", col.id, [], { alive: false, content: [] }));
        }
        out.push(listOp(cont.id, "listRemove", { id: b.id }));
      }
      out.push(updateOp("block", b.id, [], { alive: false, content: [] }));
    }
  }
  return out;
}

store.addNormalizer(normalizeColumns);

// ---------------------------------------------------------------------------
// Acciones
// ---------------------------------------------------------------------------

/** ¿Se pueden soltar `ids` a un lado de `targetId` para formar columnas? */
export function canDropBeside(ids: ID[], targetId: ID): boolean {
  const t = getBlock(targetId);
  if (!t || !t.alive || t.type === "column" || ids.includes(targetId)) return false;
  if (t.parent_table !== "block") return false;
  // Ningún bloque arrastrado puede contener al destino.
  for (let p: Block | undefined = t; p; p = logicalParent(p)) if (ids.includes(p.id)) return false;
  const parent = getBlock(t.parent_id);
  const intoExisting = t.type === "column_list" || parent?.type === "column";
  // Columnas solo en el primer nivel de columnas: dentro de un desplegable que ya está en
  // una columna, o arrastrando una fila de columnas, no.
  if (!intoExisting && insideColumn(t)) return false;
  if (ids.some(hasColumns) && (intoExisting || insideColumn(t))) return false;
  return true;
}

/** Suelta bloques a la izquierda o derecha de otro: crea columnas o añade una a la fila. */
export function dropBeside(ids: ID[], targetId: ID, side: "left" | "right"): boolean {
  if (!canDropBeside(ids, targetId)) return false;
  const t = getBlock(targetId)!;
  const moving = ids.map((id) => getBlock(id)).filter((b): b is Block => !!b && b.alive && b.parent_table === "block");
  if (!moving.length) return false;
  const ops: Operation[] = [];
  const moveInto = (colId: ID) => {
    for (const b of moving) {
      const from = containerOf(b);
      if (from) ops.push({ table: from.table, id: from.id, path: from.path, command: "listRemove", args: { id: b.id } });
      ops.push(updateOp("block", b.id, [], { parent_id: colId, parent_table: "block" }));
    }
  };

  const parent = getBlock(t.parent_id)!;
  if (t.type === "column_list" || parent.type === "column") {
    // Nueva columna en una fila existente, junto a la columna del destino.
    const list = t.type === "column_list" ? t : getBlock(parent.parent_id)!;
    const cols = aliveKids(list);
    const ratios = columnRatios(list);
    const n = cols.length + 1;
    const col = makeBlock("column", list.id, "block", { content: moving.map((b) => b.id), format: { column_ratio: 1 / n } });
    ops.push(setOp("block", col.id, [], col));
    cols.forEach((c, i) => ops.push(setOp("block", c.id, ["format", "column_ratio"], (ratios[i] * (n - 1)) / n)));
    if (t.type === "column_list") {
      ops.push(side === "left" ? listOp(list.id, "listBefore", { id: col.id, before: cols[0]?.id }) : listOp(list.id, "listAfter", { id: col.id }));
    } else {
      ops.push(side === "left" ? listOp(list.id, "listBefore", { id: col.id, before: parent.id }) : listOp(list.id, "listAfter", { id: col.id, after: parent.id }));
    }
    moveInto(col.id);
  } else {
    // Dos columnas nuevas: el destino en una y lo arrastrado en la otra.
    const cont = containerOf(t);
    if (!cont || cont.table !== "block") return false;
    const list = makeBlock("column_list", cont.id, "block");
    const a = makeBlock("column", list.id, "block", { content: [t.id], format: { column_ratio: 0.5 } });
    const b = makeBlock("column", list.id, "block", { content: moving.map((m) => m.id), format: { column_ratio: 0.5 } });
    list.content = side === "left" ? [b.id, a.id] : [a.id, b.id];
    ops.push(setOp("block", list.id, [], list), setOp("block", a.id, [], a), setOp("block", b.id, [], b));
    ops.push(listOp(cont.id, "listAfter", { id: list.id, after: t.id }));
    ops.push(listOp(cont.id, "listRemove", { id: t.id }));
    ops.push(updateOp("block", t.id, [], { parent_id: a.id, parent_table: "block" }));
    moveInto(b.id);
  }
  store.transact(ops);
  return true;
}

/**
 * Crea una fila de `n` columnas con un bloque de texto vacío en cada una. Si `replaceId`
 * es un bloque vacío, la fila ocupa su lugar; si no, va justo después de `afterId`.
 * Devuelve el bloque de texto de la primera columna (para darle el foco).
 */
export function createColumns(n: number, afterId: ID, replaceId?: ID): ID | null {
  const ref = getBlock(replaceId ?? afterId);
  if (!ref) return null;
  const cont = containerOf(ref);
  if (!cont || cont.table !== "block" || insideColumn(ref)) return null;
  const list = makeBlock("column_list", cont.id, "block");
  const ops: Operation[] = [setOp("block", list.id, [], list)];
  let first: ID | null = null;
  for (let i = 0; i < n; i++) {
    const col = makeBlock("column", list.id, "block", { format: { column_ratio: 1 / n } });
    const text = makeBlock("text", col.id, "block");
    col.content = [text.id];
    list.content.push(col.id);
    ops.push(setOp("block", col.id, [], col), setOp("block", text.id, [], text));
    first ??= text.id;
  }
  ops.push(listOp(cont.id, "listAfter", { id: list.id, after: ref.id }));
  if (replaceId) ops.push(listOp(cont.id, "listRemove", { id: ref.id }), updateOp("block", ref.id, [], { alive: false }));
  store.transact(ops);
  return first;
}

/** Fija los anchos de las columnas de una fila (fracciones; se normalizan a 1). */
export function setColumnRatios(listId: ID, ratios: number[]) {
  const list = getBlock(listId);
  if (!list) return;
  const cols = aliveKids(list);
  const sum = ratios.reduce((a, b) => a + b, 0) || 1;
  store.transact(cols.map((c, i) => setOp("block", c.id, ["format", "column_ratio"], (ratios[i] ?? 0) / sum)));
}
