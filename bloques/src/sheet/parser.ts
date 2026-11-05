// Tokenizador y parser de fórmulas con la precedencia de Excel (HOJA-DE-CALCULO.md §1.2).
// Acepta la convención española (";" separa argumentos, "," decimal) y la inglesa
// ("," separa, "." decimal): si la fórmula tiene ";" fuera de las cadenas, es española.

import { parseCell, type CellRef } from "./address";
import { parseErrorLiteral, type ErrorCode } from "./values";

export type Token =
  | { t: "num"; v: number; s: number; e: number }
  | { t: "str"; v: string; s: number; e: number }
  | { t: "bool"; v: boolean; s: number; e: number }
  | { t: "err"; v: ErrorCode; s: number; e: number }
  | { t: "ref"; v: string; s: number; e: number } // A1, $A$1, A:A, 1:1 (sin ":" interno salvo filas/cols)
  | { t: "name"; v: string; s: number; e: number } // funciones
  | { t: "op"; v: string; s: number; e: number }
  | { t: "sep"; s: number; e: number } // separador de argumentos
  | { t: "rowsep"; s: number; e: number } // ";" dentro de {matrices} (inglés)
  | { t: "paren"; v: "(" | ")"; s: number; e: number }
  | { t: "brace"; v: "{" | "}"; s: number; e: number }
  | { t: "eof"; s: number; e: number };

export class ParseError extends Error {}

export function detectSpanish(src: string): boolean {
  let inStr = false;
  for (const ch of src) {
    if (ch === '"') inStr = !inStr;
    else if (!inStr && ch === ";") return true;
  }
  return false;
}

const NAME_CH = /[A-Za-z0-9_.ÁÉÍÓÚÑáéíóúñÜü]/;

/** Tokeniza el cuerpo de la fórmula (sin el "=" inicial). */
export function tokenize(src: string, spanish = detectSpanish(src)): Token[] {
  const toks: Token[] = [];
  let i = 0;
  let braceDepth = 0;
  const argSep = spanish ? ";" : ",";
  const decSep = spanish ? "," : ".";
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\n" || c === "\t") {
      i++;
      continue;
    }
    const s = i;
    if (c === '"') {
      let str = "";
      i++;
      for (;;) {
        if (i >= src.length) throw new ParseError("Falta cerrar las comillas");
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            str += '"';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        str += src[i++];
      }
      toks.push({ t: "str", v: str, s, e: i });
      continue;
    }
    if (c === "#") {
      const m = /^#[A-Za-z0-9¡¿/!?]+[!?]?(\/0!)?/.exec(src.slice(i));
      const code = m && parseErrorLiteral(m[0]);
      if (!m || !code) throw new ParseError("Error desconocido");
      i += m[0].length;
      toks.push({ t: "err", v: code, s, e: i });
      continue;
    }
    // Números (con el separador decimal de la convención)
    const numRe = spanish ? /^(\d+(,\d*)?|,\d+)(e[-+]?\d+)?/i : /^(\d+(\.\d*)?|\.\d+)(e[-+]?\d+)?/i;
    const nm = numRe.exec(src.slice(i));
    // Un número seguido de ":" es una fila completa (3:5); seguido de letras, una referencia no válida.
    if (nm && !/^\d+:\d+/.test(src.slice(i))) {
      const next = src[i + nm[0].length];
      if (!next || !/[A-Za-z]/.test(next)) {
        toks.push({ t: "num", v: Number(nm[0].replace(decSep, ".")), s, e: i + nm[0].length });
        i += nm[0].length;
        continue;
      }
    }
    // Filas completas 3:5
    const rowRange = /^\$?\d+:\$?\d+/.exec(src.slice(i));
    if (rowRange) {
      toks.push({ t: "ref", v: rowRange[0], s, e: i + rowRange[0].length });
      i += rowRange[0].length;
      continue;
    }
    if (/[A-Za-z_$ÁÉÍÓÚÑáéíóúñ]/.test(c)) {
      // Columnas completas A:C
      const colRange = /^\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}(?![A-Za-z0-9(])/.exec(src.slice(i));
      if (colRange) {
        toks.push({ t: "ref", v: colRange[0], s, e: i + colRange[0].length });
        i += colRange[0].length;
        continue;
      }
      let j = i;
      while (j < src.length && (NAME_CH.test(src[j]) || src[j] === "$")) j++;
      const word = src.slice(i, j);
      i = j;
      const upper = word.toUpperCase();
      if (parseCell(word) && src[i] !== "(") {
        toks.push({ t: "ref", v: word.toUpperCase(), s, e: i });
      } else if (["TRUE", "VERDADERO", "FALSE", "FALSO"].includes(upper) && src[i] !== "(") {
        toks.push({ t: "bool", v: upper === "TRUE" || upper === "VERDADERO", s, e: i });
      } else {
        toks.push({ t: "name", v: upper, s, e: i });
      }
      continue;
    }
    if (c === "(" || c === ")") {
      toks.push({ t: "paren", v: c, s, e: ++i });
      continue;
    }
    if (c === "{" || c === "}") {
      braceDepth += c === "{" ? 1 : -1;
      toks.push({ t: "brace", v: c, s, e: ++i });
      continue;
    }
    if (c === argSep) {
      toks.push({ t: "sep", s, e: ++i });
      continue;
    }
    // Dentro de matrices: inglés usa ";" para filas; español usa "\".
    if (braceDepth > 0 && ((!spanish && c === ";") || (spanish && c === "\\"))) {
      toks.push({ t: "rowsep", s, e: ++i });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === "<=" || two === ">=" || two === "<>") {
      toks.push({ t: "op", v: two, s, e: (i += 2) });
      continue;
    }
    if ("+-*/^&=<>%:".includes(c)) {
      toks.push({ t: "op", v: c, s, e: ++i });
      continue;
    }
    throw new ParseError(`Carácter inesperado «${c}»`);
  }
  toks.push({ t: "eof", s: src.length, e: src.length });
  return toks;
}

export type Node =
  | { k: "num"; v: number }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "err"; v: ErrorCode }
  | { k: "ref"; ref: CellRef }
  | { k: "range"; a: string; b: string } // extremos en texto (A1 / $A / 3)
  | { k: "call"; name: string; args: Node[] }
  | { k: "un"; op: string; a: Node }
  | { k: "post"; op: "%"; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "array"; rows: Node[][] }
  | { k: "missing" }; // argumento omitido: SI(A1;;2)

// Precedencia de operadores binarios (mayor = se aplica antes).
const PREC: Record<string, number> = { "=": 1, "<>": 1, "<": 1, ">": 1, "<=": 1, ">=": 1, "&": 2, "+": 3, "-": 3, "*": 4, "/": 4, "^": 5 };

class Parser {
  i = 0;
  constructor(private toks: Token[]) {}
  peek() {
    return this.toks[this.i];
  }
  next() {
    return this.toks[this.i++];
  }
  parse(): Node {
    const n = this.expr(0);
    if (this.peek().t !== "eof") throw new ParseError("Sobra algo al final de la fórmula");
    return n;
  }
  expr(minPrec: number): Node {
    let left = this.unary();
    for (;;) {
      const t = this.peek();
      if (t.t !== "op" || PREC[t.v] === undefined || PREC[t.v] < minPrec) break;
      this.next();
      // ^ es asociativo por la izquierda en Excel (2^3^2 = 64).
      const right = this.expr(PREC[t.v] + 1);
      left = { k: "bin", op: t.v, a: left, b: right };
    }
    return left;
  }
  unary(): Node {
    const t = this.peek();
    if (t.t === "op" && (t.v === "-" || t.v === "+")) {
      this.next();
      // La negación se aplica antes que ^ (por eso -2^2 = 4 en Excel).
      const a = this.unary();
      return t.v === "-" ? { k: "un", op: "-", a } : a;
    }
    return this.postfix();
  }
  postfix(): Node {
    let n = this.range();
    while (this.peek().t === "op" && (this.peek() as { v: string }).v === "%") {
      this.next();
      n = { k: "post", op: "%", a: n };
    }
    return n;
  }
  range(): Node {
    const n = this.primary();
    const t = this.peek();
    if (n.k === "ref" && t.t === "op" && t.v === ":") {
      this.next();
      const b = this.next();
      if (b.t !== "ref") throw new ParseError("Rango incompleto");
      return { k: "range", a: (this.toks[this.i - 3] as { v: string }).v, b: b.v };
    }
    return n;
  }
  primary(): Node {
    const t = this.next();
    switch (t.t) {
      case "num":
        return { k: "num", v: t.v };
      case "str":
        return { k: "str", v: t.v };
      case "bool":
        return { k: "bool", v: t.v };
      case "err":
        return { k: "err", v: t.v };
      case "ref": {
        if (t.v.includes(":")) {
          const [a, b] = t.v.split(":");
          return { k: "range", a, b };
        }
        const ref = parseCell(t.v);
        if (!ref) throw new ParseError(`Referencia no válida ${t.v}`);
        return { k: "ref", ref };
      }
      case "name": {
        if (this.peek().t !== "paren" || (this.peek() as { v: string }).v !== "(") {
          throw new ParseError(`#¿NOMBRE? «${t.v}»`);
        }
        this.next();
        const args: Node[] = [];
        if (!(this.peek().t === "paren" && (this.peek() as { v: string }).v === ")")) {
          for (;;) {
            const p = this.peek();
            if (p.t === "sep" || (p.t === "paren" && p.v === ")")) args.push({ k: "missing" });
            else args.push(this.expr(0));
            if (this.peek().t === "sep") {
              this.next();
              continue;
            }
            break;
          }
        }
        const close = this.next();
        if (close.t !== "paren" || close.v !== ")") throw new ParseError("Falta cerrar un paréntesis");
        return { k: "call", name: t.v, args };
      }
      case "paren": {
        if (t.v !== "(") break;
        const n = this.expr(0);
        const close = this.next();
        if (close.t !== "paren" || close.v !== ")") throw new ParseError("Falta cerrar un paréntesis");
        return n;
      }
      case "brace": {
        if (t.v !== "{") break;
        const rows: Node[][] = [[]];
        for (;;) {
          rows[rows.length - 1].push(this.expr(0));
          const sep = this.next();
          if (sep.t === "sep") continue;
          if (sep.t === "rowsep") {
            rows.push([]);
            continue;
          }
          if (sep.t === "brace" && sep.v === "}") break;
          throw new ParseError("Matriz mal formada");
        }
        return { k: "array", rows };
      }
      case "op":
        break;
    }
    throw new ParseError(t.t === "eof" ? "La fórmula está incompleta" : "Símbolo inesperado");
  }
}

const cache = new Map<string, Node>();
export function parseFormula(body: string): Node {
  let n = cache.get(body);
  if (!n) {
    n = new Parser(tokenize(body)).parse();
    if (cache.size > 5000) cache.clear();
    cache.set(body, n);
  }
  return n;
}

// ---------------------------------------------------------------------------
// Reescritura de referencias (copiar/rellenar, insertar/eliminar filas y columnas)
// ---------------------------------------------------------------------------

type RefMapper = (row: number, col: number, absRow: boolean, absCol: boolean) => { row: number; col: number } | null;

/** Reescribe cada referencia de la fórmula con `map`; null → #REF!. Conserva el resto del texto. */
export function rewriteRefs(formula: string, map: RefMapper): string {
  if (!formula.startsWith("=")) return formula;
  const body = formula.slice(1);
  let toks: Token[];
  try {
    toks = tokenize(body);
  } catch {
    return formula;
  }
  let out = "";
  let last = 0;
  const one = (part: string): string | null => {
    const m = /^(\$?)([A-Za-z]{1,3})?(\$?)(\d+)?$/.exec(part);
    if (!m) return part;
    const absCol = m[1] === "$";
    const absRow = m[3] === "$";
    const hasCol = !!m[2];
    const hasRow = !!m[4];
    const col = hasCol ? colIdx(m[2]) : 0;
    const row = hasRow ? Number(m[4]) - 1 : 0;
    const r = map(hasRow ? row : -1, hasCol ? col : -1, absRow, absCol);
    if (!r) return null;
    return `${hasCol ? (absCol ? "$" : "") + colLetters(r.col) : ""}${hasRow ? (absRow ? "$" : "") + (r.row + 1) : ""}`;
  };
  for (const t of toks) {
    if (t.t !== "ref") continue;
    out += body.slice(last, t.s);
    const parts = t.v.split(":").map(one);
    out += parts.some((p) => p === null) ? "#REF!" : parts.join(":");
    last = t.e;
  }
  return "=" + out + body.slice(last);
}

// Copias locales para no crear una dependencia circular con address.ts en tiempo de carga.
function colIdx(name: string) {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
function colLetters(c: number) {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Copiar una fórmula desplazada (dr, dc): las referencias relativas se mueven. */
export function shiftFormula(formula: string, dr: number, dc: number): string {
  return rewriteRefs(formula, (row, col, absRow, absCol) => {
    const nr = row < 0 || absRow ? row : row + dr;
    const nc = col < 0 || absCol ? col : col + dc;
    if ((row >= 0 && nr < 0) || (col >= 0 && nc < 0)) return null;
    return { row: nr, col: nc };
  });
}

/** Insertar (count > 0) o eliminar (count < 0) filas o columnas en `at`. */
export function adjustFormulaForInsert(formula: string, axis: "row" | "col", at: number, count: number): string {
  return rewriteRefs(formula, (row, col) => {
    const v = axis === "row" ? row : col;
    if (v < 0) return { row, col };
    let nv = v;
    if (count > 0 && v >= at) nv = v + count;
    if (count < 0) {
      if (v >= at && v < at - count) return null;
      if (v >= at - count) nv = v + count;
    }
    return axis === "row" ? { row: nv, col } : { row, col: nv };
  });
}

/** Referencias de una fórmula con su posición en el texto (para colorearlas al editar). */
export function formulaRefs(formula: string): { text: string; start: number; end: number }[] {
  if (!formula.startsWith("=")) return [];
  let toks: Token[];
  try {
    toks = tokenize(formula.slice(1));
  } catch {
    return [];
  }
  const out: { text: string; start: number; end: number }[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t !== "ref") continue;
    // "B2", ":", "B4" son tres símbolos pero un solo rango.
    const colon = toks[i + 1];
    const end = toks[i + 2];
    if (colon?.t === "op" && colon.v === ":" && end?.t === "ref") {
      out.push({ text: `${t.v}:${end.v}`, start: t.s + 1, end: end.e + 1 });
      i += 2;
    } else out.push({ text: t.v, start: t.s + 1, end: t.e + 1 });
  }
  return out;
}
