// Motor de cálculo: evalúa la hoja entera con memoización, detección de referencias
// circulares y desbordamiento de matrices dinámicas (HOJA-DE-CALCULO.md §1.6).

import { addr, colIndex, parseCell } from "./address";
import { findFunction, type FnContext } from "./functions";
import { inferFormat, type CellFormat, type NumberFormat } from "./format";
import { parseFormula, ParseError, type Node } from "./parser";
import {
  compare,
  err,
  isError,
  isMatrix,
  parseDateText,
  parseErrorLiteral,
  parseNumberText,
  scalar,
  SheetError,
  toNumber,
  toText,
  type Matrix,
  type Scalar,
  type Value,
} from "./values";

export interface SheetCell {
  v: string;
  f?: CellFormat;
}

export interface SheetData {
  rows: number;
  cols: number;
  cells: Record<string, SheetCell>;
  colWidths?: Record<string, number>;
  headerRow?: boolean;
  charts?: import("./chart").ChartSpec[];
  /** Reglas de formato condicional, en orden de prioridad. */
  cf?: import("./conditional").CFRule[];
}

export interface Computed {
  value: Scalar;
  formula: boolean;
  /** Formato deducido de lo escrito (porcentaje, fecha…). */
  inferred?: NumberFormat;
  /** Celda desbordada desde un ancla (dirección del ancla). */
  spillFrom?: string;
  /** Tamaño del desbordamiento si esta celda es el ancla. */
  spill?: { rows: number; cols: number };
  error?: string;
}

export const emptySheet = (rows = 5, cols = 4): SheetData => ({ rows, cols, cells: {}, headerRow: true });

/** Valor literal de una entrada que no es fórmula. */
export function literalValue(input: string): Scalar {
  if (input === "") return null;
  if (input.startsWith("'")) return input.slice(1); // forzar texto, como en Excel
  const n = parseNumberText(input.replace(/\s*€$/, ""));
  if (n !== null) return n;
  const d = parseDateText(input);
  if (d !== null) return d;
  const u = input.trim().toUpperCase();
  if (u === "VERDADERO" || u === "TRUE") return true;
  if (u === "FALSO" || u === "FALSE") return false;
  const e = parseErrorLiteral(input.trim());
  if (e) return new SheetError(e);
  return input;
}

const MAX_SPILL = 10000;

export class SheetEngine {
  private memo = new Map<string, Computed>();
  private visiting = new Set<string>();
  /** celda desbordada → ancla */
  private spillOwner = new Map<string, string>();
  private spillValues = new Map<string, Scalar>();

  constructor(private data: SheetData) {}

  /** Calcula todas las celdas. Varias pasadas hasta que el desbordamiento se estabiliza. */
  computeAll(): Map<string, Computed> {
    for (let pass = 0; pass < 4; pass++) {
      const before = JSON.stringify([...this.spillOwner.entries()]);
      this.memo.clear();
      for (const key of Object.keys(this.data.cells)) this.cell(key);
      if (JSON.stringify([...this.spillOwner.entries()]) === before) break;
    }
    const out = new Map(this.memo);
    for (const [k, owner] of this.spillOwner) {
      if (!out.has(k) || out.get(k)!.value === null) out.set(k, { value: this.spillValues.get(k) ?? null, formula: false, spillFrom: owner });
    }
    return out;
  }

  /** Evalúa una fórmula ("=A1>5") como si estuviera en (row, col), sin escribirla en la hoja. */
  evaluateAt(formula: string, row: number, col: number): Value {
    try {
      return this.evalNode(parseFormula(formula.replace(/^=/, "")), row, col);
    } catch {
      return err("#VALUE!");
    }
  }

  /** Valor (escalar) de una celda por dirección "B3". */
  cell(key: string): Computed {
    const m = this.memo.get(key);
    if (m) return m;
    const c = this.data.cells[key];
    if (!c || c.v === "") {
      const owner = this.spillOwner.get(key);
      const r: Computed = owner ? { value: this.spillValues.get(key) ?? null, formula: false, spillFrom: owner } : { value: null, formula: false };
      return r;
    }
    if (!c.v.startsWith("=") || c.v.length === 1) {
      const r: Computed = { value: literalValue(c.v), formula: false, inferred: inferFormat(c.v) };
      this.memo.set(key, r);
      return r;
    }
    if (this.visiting.has(key)) return { value: err("#CIRC!"), formula: true, error: "Referencia circular" };
    this.visiting.add(key);
    const ref = parseCell(key)!;
    let result: Computed;
    try {
      const ast = parseFormula(c.v.slice(1));
      const v = this.evalNode(ast, ref.row, ref.col);
      result = this.place(key, ref.row, ref.col, v);
    } catch (e) {
      const msg = e instanceof ParseError ? e.message : String((e as Error)?.message ?? e);
      result = { value: msg.startsWith("#¿NOMBRE?") ? err("#NAME?") : err("#VALUE!"), formula: true, error: msg };
    }
    this.visiting.delete(key);
    // Un ciclo detectado más abajo se propaga como #¡CIRC! a toda la cadena.
    this.memo.set(key, result);
    return result;
  }

  /** Coloca el resultado: un escalar en la celda o una matriz desbordada. */
  private place(key: string, row: number, col: number, v: Value): Computed {
    if (!isMatrix(v)) return { value: v, formula: true, error: isError(v) ? v.detail : undefined };
    const rows = v.length;
    const cols = Math.max(...v.map((r) => r.length), 0);
    if (rows === 0 || cols === 0) return { value: err("#VALUE!"), formula: true };
    if (rows === 1 && cols === 1) return { value: v[0][0], formula: true };
    if (rows * cols > MAX_SPILL) return { value: err("#SPILL!"), formula: true, error: "Matriz demasiado grande" };
    // Comprobar que el área está libre (salvo las celdas ya desbordadas por este ancla).
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        if (i === 0 && j === 0) continue;
        const k = addr(row + i, col + j);
        const own = this.spillOwner.get(k);
        if ((this.data.cells[k]?.v ?? "") !== "" || (own && own !== key)) {
          this.clearSpill(key);
          return { value: err("#SPILL!"), formula: true, error: `La matriz no cabe: ${k} está ocupada` };
        }
      }
    this.clearSpill(key);
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        if (i === 0 && j === 0) continue;
        const k = addr(row + i, col + j);
        this.spillOwner.set(k, key);
        this.spillValues.set(k, v[i][j] ?? null);
      }
    return { value: v[0][0] ?? null, formula: true, spill: { rows, cols } };
  }

  private clearSpill(owner: string) {
    for (const [k, o] of this.spillOwner) if (o === owner) {
      this.spillOwner.delete(k);
      this.spillValues.delete(k);
    }
  }

  private rangeBounds(a: string, b: string): { r0: number; c0: number; r1: number; c1: number } | null {
    const part = (s: string) => {
      const t = s.replace(/\$/g, "");
      if (/^\d+$/.test(t)) return { row: Number(t) - 1, col: null as number | null };
      if (/^[A-Za-z]+$/.test(t)) return { row: null as number | null, col: colIndex(t) };
      const c = parseCell(t);
      return c ? { row: c.row, col: c.col } : null;
    };
    const p = part(a);
    const q = part(b);
    if (!p || !q) return null;
    const r0 = Math.min(p.row ?? 0, q.row ?? 0);
    const r1 = Math.max(p.row ?? this.data.rows - 1, q.row ?? this.data.rows - 1);
    const c0 = Math.min(p.col ?? 0, q.col ?? 0);
    const c1 = Math.max(p.col ?? this.data.cols - 1, q.col ?? this.data.cols - 1);
    return { r0, c0, r1, c1 };
  }

  private rangeValues(a: string, b: string): Matrix | SheetError {
    const bnd = this.rangeBounds(a, b);
    if (!bnd) return err("#REF!");
    const { r0, c0 } = bnd;
    // Columnas o filas completas se limitan al área usada de la hoja.
    const r1 = Math.min(bnd.r1, Math.max(this.data.rows - 1, r0));
    const c1 = Math.min(bnd.c1, Math.max(this.data.cols - 1, c0));
    const out: Matrix = [];
    for (let r = r0; r <= r1; r++) {
      const row: Scalar[] = [];
      for (let c = c0; c <= c1; c++) row.push(this.cell(addr(r, c)).value);
      out.push(row);
    }
    return out;
  }

  evalNode(n: Node, row: number, col: number): Value {
    switch (n.k) {
      case "num":
        return n.v;
      case "str":
        return n.v;
      case "bool":
        return n.v;
      case "err":
        return err(n.v);
      case "missing":
        return null;
      case "ref": {
        const c = this.cell(addr(n.ref.row, n.ref.col));
        // Una referencia al ancla de una matriz desbordada (A1#) no se admite aún: devuelve su valor.
        return c.value;
      }
      case "range":
        return this.rangeValues(n.a, n.b);
      case "array":
        return n.rows.map((r) => r.map((x) => scalar(this.evalNode(x, row, col))));
      case "un":
        return map1(this.evalNode(n.a, row, col), (v) => {
          const x = toNumber(v);
          return isError(x) ? x : -x;
        });
      case "post":
        return map1(this.evalNode(n.a, row, col), (v) => {
          const x = toNumber(v);
          return isError(x) ? x : x / 100;
        });
      case "bin":
        return map2(this.evalNode(n.a, row, col), this.evalNode(n.b, row, col), (a, b) => binop(n.op, a, b));
      case "call": {
        const f = findFunction(n.name);
        if (!f) return err("#NAME?", `Función desconocida «${n.name}»`);
        if (f.min !== undefined && n.args.length < f.min) return err("#VALUE!", `${f.es} necesita al menos ${f.min} argumento(s)`);
        if (f.max !== undefined && n.args.length > f.max) return err("#VALUE!", `${f.es} admite como mucho ${f.max} argumento(s)`);
        const ctx: FnContext = {
          eval: (x) => this.evalNode(x, row, col),
          row,
          col,
          refInfo: (x) => {
            if (x.k === "ref") return { row: x.ref.row, col: x.ref.col, rows: 1, cols: 1 };
            if (x.k === "range") {
              const b = this.rangeBounds(x.a, x.b);
              return b ? { row: b.r0, col: b.c0, rows: b.r1 - b.r0 + 1, cols: b.c1 - b.c0 + 1 } : null;
            }
            return null;
          },
        };
        if (f.lazy) return f.lazy(n.args, ctx);
        const args = n.args.map((a) => (a.k === "missing" ? null : this.evalNode(a, row, col)));
        return f.fn!(args, ctx);
      }
    }
  }
}

function map1(v: Value, f: (x: Scalar) => Scalar): Value {
  return isMatrix(v) ? v.map((r) => r.map(f)) : f(v);
}

/** Operación elemento a elemento con difusión (una fila o columna se extiende). */
function map2(a: Value, b: Value, f: (x: Scalar, y: Scalar) => Scalar): Value {
  if (!isMatrix(a) && !isMatrix(b)) return f(a, b);
  const A = isMatrix(a) ? a : [[a]];
  const B = isMatrix(b) ? b : [[b]];
  const rows = Math.max(A.length, B.length);
  const cols = Math.max(A[0]?.length ?? 0, B[0]?.length ?? 0);
  const at = (M: Matrix, i: number, j: number): Scalar => {
    const r = M.length === 1 ? 0 : i;
    const c = (M[0]?.length ?? 0) === 1 ? 0 : j;
    return M[r]?.[c] ?? err("#N/A");
  };
  return Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => f(at(A, i, j), at(B, i, j))));
}

function binop(op: string, a: Scalar, b: Scalar): Scalar {
  if (isError(a)) return a;
  if (isError(b)) return b;
  switch (op) {
    case "&": {
      const x = toText(a);
      const y = toText(b);
      if (isError(x)) return x;
      if (isError(y)) return y;
      return x + y;
    }
    case "=":
      return compare(a, b) === 0;
    case "<>":
      return compare(a, b) !== 0;
    case "<":
      return compare(a, b) < 0;
    case ">":
      return compare(a, b) > 0;
    case "<=":
      return compare(a, b) <= 0;
    case ">=":
      return compare(a, b) >= 0;
  }
  const x = toNumber(a);
  const y = toNumber(b);
  if (isError(x)) return x;
  if (isError(y)) return y;
  switch (op) {
    case "+":
      return x + y;
    case "-":
      return x - y;
    case "*":
      return x * y;
    case "/":
      return y === 0 ? err("#DIV/0!") : x / y;
    case "^": {
      if (x === 0 && y === 0) return err("#NUM!");
      const r = x ** y;
      return Number.isFinite(r) ? r : err("#NUM!");
    }
  }
  return err("#VALUE!");
}

/** Última fila y columna con contenido (o null si la hoja está vacía). */
export function usedArea(data: SheetData): { r1: number; c1: number } | null {
  let r1 = -1;
  let c1 = -1;
  for (const [k, c] of Object.entries(data.cells)) {
    if (!c.v) continue;
    const ref = parseCell(k);
    if (!ref) continue;
    r1 = Math.max(r1, ref.row);
    c1 = Math.max(c1, ref.col);
  }
  return r1 < 0 ? null : { r1, c1 };
}

export function computeSheet(data: SheetData): Map<string, Computed> {
  return new SheetEngine(data).computeAll();
}

/** Calcula la hoja y devuelve también el motor (para evaluar fórmulas sueltas, p. ej. del formato condicional). */
export function computeSheetWithEngine(data: SheetData): { computed: Map<string, Computed>; engine: SheetEngine } {
  const engine = new SheetEngine(data);
  return { computed: engine.computeAll(), engine };
}
