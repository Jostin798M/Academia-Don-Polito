// Operaciones sobre el bloque de hoja de cálculo. Cada celda es una ruta propia en el
// registro, así cada edición es una operación pequeña y deshacer es barato.

import { setOp, updateOp } from "../core/actions";
import type { Operation } from "../core/ops";
import { store } from "../core/store";
import type { ID } from "../core/types";
import { addr, parseCell } from "./address";
import type { ChartSpec } from "./chart";
import { emptySheet, literalValue, type SheetCell, type SheetData } from "./engine";
import type { CellFormat } from "./format";
import { adjustFormulaForInsert, shiftFormula } from "./parser";
import { compare } from "./values";

const P = ["properties", "sheet"];

export function getSheet(blockId: ID): SheetData {
  return (store.get("block", blockId)?.properties.sheet as SheetData | undefined) ?? emptySheet();
}

const cellOp = (blockId: ID, key: string, cell: SheetCell | undefined): Operation => setOp("block", blockId, [...P, "cells", key], cell);

/** Escribe entradas (y conserva el formato). Amplía la hoja si hace falta. */
export function setInputs(blockId: ID, inputs: Record<string, string>, opts: { mergeKey?: string } = {}) {
  const s = getSheet(blockId);
  const ops: Operation[] = [];
  let rows = s.rows;
  let cols = s.cols;
  for (const [key, v] of Object.entries(inputs)) {
    const ref = parseCell(key);
    if (!ref) continue;
    rows = Math.max(rows, ref.row + 1);
    cols = Math.max(cols, ref.col + 1);
    const f = s.cells[key]?.f;
    ops.push(cellOp(blockId, key, v === "" && !f ? undefined : { v, ...(f ? { f } : {}) }));
  }
  if (rows !== s.rows || cols !== s.cols) ops.push(updateOp("block", blockId, P, { rows: Math.min(rows, 5000), cols: Math.min(cols, 200) }));
  store.transact(ops, { mergeKey: opts.mergeKey });
}

export function setFormat(blockId: ID, keys: string[], patch: Partial<CellFormat> | null) {
  const s = getSheet(blockId);
  const ops = keys.map((k) => {
    const c = s.cells[k];
    const f = patch === null ? undefined : clean({ ...(c?.f ?? {}), ...patch });
    if (!c?.v && !f) return cellOp(blockId, k, undefined);
    return cellOp(blockId, k, { v: c?.v ?? "", ...(f ? { f } : {}) });
  });
  store.transact(ops);
}

function clean(f: CellFormat): CellFormat | undefined {
  const out = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== false && v !== "")) as CellFormat;
  return Object.keys(out).length ? out : undefined;
}

export function setSize(blockId: ID, rows: number, cols: number) {
  store.transact([updateOp("block", blockId, P, { rows: Math.max(1, Math.min(rows, 5000)), cols: Math.max(1, Math.min(cols, 200)) })]);
}

export function setColWidth(blockId: ID, col: number, width: number) {
  store.transact([setOp("block", blockId, [...P, "colWidths", String(col)], Math.round(width))]);
}

export function setSheetFlag(blockId: ID, key: "headerRow", value: boolean) {
  store.transact([setOp("block", blockId, [...P, key], value)]);
}

/** Insertar (count > 0) o eliminar (count < 0) filas/columnas, reescribiendo fórmulas como Excel. */
export function insertLines(blockId: ID, axis: "row" | "col", at: number, count: number) {
  const s = getSheet(blockId);
  const cells: Record<string, SheetCell> = {};
  for (const [key, c] of Object.entries(s.cells)) {
    const r = parseCell(key)!;
    let { row, col } = r;
    const v = axis === "row" ? row : col;
    if (count < 0 && v >= at && v < at - count) continue; // eliminada
    if (v >= at) {
      if (axis === "row") row += count;
      else col += count;
    }
    cells[addr(row, col)] = { ...c, v: c.v.startsWith("=") ? adjustFormulaForInsert(c.v, axis, at, count) : c.v };
  }
  const charts = (s.charts ?? []).map((ch) => ({ ...ch, range: adjustFormulaForInsert("=" + ch.range, axis, at, count).slice(1) }));
  const cf = (s.cf ?? []).map((r) => ({ ...r, range: adjustFormulaForInsert("=" + r.range, axis, at, count).slice(1) })).filter((r) => !r.range.includes("#REF!"));
  const widths: Record<string, number> = {};
  for (const [k, w] of Object.entries(s.colWidths ?? {})) {
    const c = Number(k);
    if (axis === "col" && count < 0 && c >= at && c < at - count) continue;
    widths[String(axis === "col" && c >= at ? c + count : c)] = w;
  }
  store.transact([
    setOp("block", blockId, [...P, "cells"], cells),
    setOp("block", blockId, [...P, "charts"], charts),
    setOp("block", blockId, [...P, "cf"], cf),
    setOp("block", blockId, [...P, "colWidths"], widths),
    updateOp("block", blockId, P, axis === "row" ? { rows: Math.max(1, s.rows + count) } : { cols: Math.max(1, s.cols + count) }),
  ]);
}

export function clearRange(blockId: ID, keys: string[]) {
  const s = getSheet(blockId);
  store.transact(keys.filter((k) => s.cells[k]?.v).map((k) => cellOp(blockId, k, s.cells[k]?.f ? { v: "", f: s.cells[k].f } : undefined)));
}

/**
 * Controlador de relleno: extiende la selección (r0..r1, c0..c1) hasta (tr, tc).
 * Las fórmulas se copian desplazando referencias relativas; dos o más números en
 * progresión aritmética continúan la serie; lo demás se repite.
 */
export function fill(blockId: ID, sel: { r0: number; c0: number; r1: number; c1: number }, target: { r1: number; c1: number }) {
  const s = getSheet(blockId);
  const inputs: Record<string, string> = {};
  const formats: Record<string, CellFormat | undefined> = {};
  const down = target.r1 > sel.r1;
  const right = target.c1 > sel.c1;
  if (!down && !right) return;
  const lines = down ? sel.c1 - sel.c0 + 1 : sel.r1 - sel.r0 + 1;
  const srcLen = down ? sel.r1 - sel.r0 + 1 : sel.c1 - sel.c0 + 1;
  const extra = down ? target.r1 - sel.r1 : target.c1 - sel.c1;
  for (let l = 0; l < lines; l++) {
    const srcKeys = Array.from({ length: srcLen }, (_, i) => (down ? addr(sel.r0 + i, sel.c0 + l) : addr(sel.r0 + l, sel.c0 + i)));
    const src = srcKeys.map((k) => s.cells[k]);
    const nums = src.map((c) => (c && !c.v.startsWith("=") ? literalValue(c.v) : null));
    const isSeries = srcLen >= 2 && nums.every((n) => typeof n === "number");
    const step = isSeries ? (nums[srcLen - 1] as number) - (nums[srcLen - 2] as number) : 0;
    const arithmetic = isSeries && nums.every((n, i) => i === 0 || Math.abs((n as number) - (nums[i - 1] as number) - step) < 1e-9);
    for (let e = 1; e <= extra; e++) {
      const pos = srcLen - 1 + e;
      const k = down ? addr(sel.r0 + pos, sel.c0 + l) : addr(sel.r0 + l, sel.c0 + pos);
      const from = src[(pos) % srcLen];
      if (arithmetic) {
        inputs[k] = String(Number(((nums[srcLen - 1] as number) + step * e).toPrecision(15))).replace(".", ",");
      } else if (from?.v.startsWith("=")) {
        const offset = pos - (pos % srcLen);
        inputs[k] = shiftFormula(from.v, down ? offset : 0, down ? 0 : offset);
      } else {
        inputs[k] = from?.v ?? "";
      }
      formats[k] = from?.f;
    }
  }
  const ops: Operation[] = Object.entries(inputs).map(([k, v]) => cellOp(blockId, k, v === "" && !formats[k] ? undefined : { v, ...(formats[k] ? { f: formats[k] } : {}) }));
  const rows = Math.max(s.rows, target.r1 + 1);
  const cols = Math.max(s.cols, target.c1 + 1);
  if (rows !== s.rows || cols !== s.cols) ops.push(updateOp("block", blockId, P, { rows, cols }));
  store.transact(ops);
}

/** Texto separado por tabulaciones (como lo copian Excel y Google Sheets). */
export function parseTSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let i = 0;
  let quoted = false;
  const t = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  while (i < t.length) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') {
        cell += '"';
        i += 2;
        continue;
      }
      if (ch === '"') {
        quoted = false;
        i++;
        continue;
      }
      cell += ch;
      i++;
      continue;
    }
    if (ch === '"' && cell === "") {
      quoted = true;
      i++;
      continue;
    }
    if (ch === "\t") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
    i++;
  }
  row.push(cell);
  rows.push(row);
  return rows;
}

export function toTSV(grid: string[][]): string {
  return grid.map((r) => r.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join("\t")).join("\n");
}

/** Ordena las filas de un rango por una columna (las fórmulas se mueven con su fila). */
export function sortRange(blockId: ID, range: { r0: number; c0: number; r1: number; c1: number }, byCol: number, values: (key: string) => unknown, desc: boolean) {
  const s = getSheet(blockId);
  const rows = Array.from({ length: range.r1 - range.r0 + 1 }, (_, i) => range.r0 + i);
  const keyed = rows.map((r) => ({ r, v: values(addr(r, byCol)) as never }));
  keyed.sort((a, b) => {
    // Los vacíos siempre al final, como en Excel.
    if (a.v === null) return 1;
    if (b.v === null) return -1;
    return compare(a.v, b.v) * (desc ? -1 : 1);
  });
  const ops: Operation[] = [];
  keyed.forEach(({ r: from }, i) => {
    const to = range.r0 + i;
    for (let c = range.c0; c <= range.c1; c++) {
      const cell = s.cells[addr(from, c)];
      const moved = cell && cell.v.startsWith("=") ? { ...cell, v: shiftFormula(cell.v, to - from, 0) } : cell;
      ops.push(cellOp(blockId, addr(to, c), moved));
    }
  });
  store.transact(ops);
}

export function saveChart(blockId: ID, chart: ChartSpec) {
  const s = getSheet(blockId);
  const charts = s.charts ?? [];
  const exists = charts.some((c) => c.id === chart.id);
  store.transact([setOp("block", blockId, [...P, "charts"], exists ? charts.map((c) => (c.id === chart.id ? chart : c)) : [...charts, chart])]);
}

export function deleteChart(blockId: ID, id: string) {
  const s = getSheet(blockId);
  store.transact([setOp("block", blockId, [...P, "charts"], (s.charts ?? []).filter((c) => c.id !== id))]);
}

// ---- Formato condicional ----

export function saveRule(blockId: ID, rule: import("./conditional").CFRule) {
  const s = getSheet(blockId);
  const rules = s.cf ?? [];
  const exists = rules.some((r) => r.id === rule.id);
  store.transact([setOp("block", blockId, [...P, "cf"], exists ? rules.map((r) => (r.id === rule.id ? rule : r)) : [rule, ...rules])]);
}

export function deleteRule(blockId: ID, id: string) {
  const s = getSheet(blockId);
  store.transact([setOp("block", blockId, [...P, "cf"], (s.cf ?? []).filter((r) => r.id !== id))]);
}

/** Cambia la prioridad (las reglas de arriba se aplican primero). */
export function moveRule(blockId: ID, id: string, dir: -1 | 1) {
  const rules = [...(getSheet(blockId).cf ?? [])];
  const i = rules.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rules.length) return;
  [rules[i], rules[j]] = [rules[j], rules[i]];
  store.transact([setOp("block", blockId, [...P, "cf"], rules)]);
}
