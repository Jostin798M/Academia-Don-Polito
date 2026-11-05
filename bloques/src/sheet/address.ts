// Direcciones de celda estilo Excel: A1, $A$1, rangos A1:C5, columnas A:A y filas 3:3.

export interface CellRef {
  row: number; // 0-based
  col: number; // 0-based
  absRow?: boolean;
  absCol?: boolean;
}

export interface RangeRef {
  start: CellRef;
  end: CellRef;
}

export function colName(c: number): string {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export const addr = (row: number, col: number) => `${colName(col)}${row + 1}`;

const CELL_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})$/;

export function parseCell(s: string): CellRef | null {
  const m = CELL_RE.exec(s.trim());
  if (!m) return null;
  const row = Number(m[4]) - 1;
  const col = colIndex(m[2]);
  if (row < 0 || col < 0 || col > 16383) return null;
  return { row, col, absCol: m[1] === "$", absRow: m[3] === "$" };
}

export function refToString(r: CellRef): string {
  return `${r.absCol ? "$" : ""}${colName(r.col)}${r.absRow ? "$" : ""}${r.row + 1}`;
}

/** "A1:C5" (o una sola celda) → rango normalizado (inicio arriba a la izquierda). */
export function parseRange(s: string): RangeRef | null {
  const [a, b] = s.trim().split(":");
  const start = parseCell(a);
  const end = b === undefined ? start : parseCell(b);
  if (!start || !end) return null;
  return normalize({ start, end });
}

export function normalize(r: RangeRef): RangeRef {
  return {
    start: { ...r.start, row: Math.min(r.start.row, r.end.row), col: Math.min(r.start.col, r.end.col) },
    end: { ...r.end, row: Math.max(r.start.row, r.end.row), col: Math.max(r.start.col, r.end.col) },
  };
}

export function rangeToString(r: RangeRef): string {
  const a = addr(r.start.row, r.start.col);
  const b = addr(r.end.row, r.end.col);
  return a === b ? a : `${a}:${b}`;
}

export function inRange(r: RangeRef, row: number, col: number) {
  return row >= r.start.row && row <= r.end.row && col >= r.start.col && col <= r.end.col;
}
