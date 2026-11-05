// Biblioteca de funciones (HOJA-DE-CALCULO.md §3). Cada función tiene nombre en inglés y
// en español, firma y descripción (para el autocompletado) e implementación.

import {
  compare,
  dateToSerial,
  err,
  generalNumber,
  isError,
  isMatrix,
  jsDateToSerial,
  parseNumberText,
  scalar,
  serialToDate,
  SheetError,
  toBool,
  toNumber,
  toText,
  type Matrix,
  type Scalar,
  type Value,
} from "./values";
import type { Node } from "./parser";

export interface FnContext {
  /** Evalúa un argumento perezoso. */
  eval(n: Node): Value;
  /** Fila y columna de la celda que se calcula. */
  row: number;
  col: number;
  /** Para FILA()/COLUMNA(): esquina superior izquierda y tamaño de un argumento referencia. */
  refInfo(n: Node): { row: number; col: number; rows: number; cols: number } | null;
}

export interface FnDef {
  en: string;
  es: string;
  sig: string;
  desc: string;
  cat: "Matemáticas" | "Estadística" | "Lógica" | "Texto" | "Búsqueda" | "Fecha" | "Información" | "Finanzas";
  min?: number;
  max?: number;
  /** Recibe los nodos sin evaluar (SI, SI.ERROR, FILA…). */
  lazy?: (args: Node[], ctx: FnContext) => Value;
  fn?: (args: Value[], ctx: FnContext) => Value;
}

// ---------------------------------------------------------------------------
// Ayudantes
// ---------------------------------------------------------------------------

/** Números de los argumentos: directos se convierten, en rangos solo cuentan los números. */
function numbers(args: Value[], opts: { countBools?: boolean } = {}): number[] | SheetError {
  const out: number[] = [];
  for (const a of args) {
    if (isMatrix(a)) {
      for (const row of a)
        for (const v of row) {
          if (isError(v)) return v;
          if (typeof v === "number") out.push(v);
          else if (opts.countBools && typeof v === "boolean") out.push(v ? 1 : 0);
        }
    } else {
      if (a === null) continue;
      const n = toNumber(a);
      if (isError(n)) return n;
      out.push(n);
    }
  }
  return out;
}

const all = (v: Value): Scalar[] => (isMatrix(v) ? v.flat() : [v]);
const num = (v: Value): number | SheetError => toNumber(scalar(v));
const txt = (v: Value): string | SheetError => toText(scalar(v));
const asMatrix = (v: Value): Matrix => (isMatrix(v) ? v : [[v]]);

function withNums(args: Value[], f: (n: number[]) => number | SheetError): Value {
  const n = numbers(args);
  return isError(n) ? n : f(n);
}

function mean(n: number[]) {
  return n.reduce((a, b) => a + b, 0) / n.length;
}

function variance(n: number[], sample: boolean): number | SheetError {
  if (n.length < (sample ? 2 : 1)) return err("#DIV/0!");
  const m = mean(n);
  return n.reduce((s, x) => s + (x - m) ** 2, 0) / (n.length - (sample ? 1 : 0));
}

function percentile(n: number[], k: number): number | SheetError {
  if (!n.length || k < 0 || k > 1) return err("#NUM!");
  const s = [...n].sort((a, b) => a - b);
  const pos = k * (s.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/** Criterio de CONTAR.SI y compañía: ">5", "<>x", "=", "a*", número… */
export function makeCriterion(c: Scalar): (v: Scalar) => boolean {
  if (typeof c === "number" || typeof c === "boolean") return (v) => v === c || (typeof c === "number" && typeof v === "string" && parseNumberText(v) === c);
  if (c === null) return (v) => v === null || v === "";
  if (isError(c)) return (v) => isError(v) && v.code === c.code;
  const m = /^(<=|>=|<>|=|<|>)?(.*)$/s.exec(c)!;
  const op = m[1] ?? "=";
  const rhs = m[2];
  const rnum = parseNumberText(rhs);
  if (rnum !== null && op !== "=" && op !== "<>") {
    return (v) => {
      if (typeof v !== "number") return false;
      return op === "<" ? v < rnum : op === ">" ? v > rnum : op === "<=" ? v <= rnum : v >= rnum;
    };
  }
  if (rnum !== null) {
    const eq = (v: Scalar) => v === rnum || (typeof v === "string" && parseNumberText(v) === rnum);
    return op === "=" ? eq : (v) => !eq(v);
  }
  if (op === "<" || op === ">" || op === "<=" || op === ">=") {
    return (v) => {
      if (typeof v !== "string") return false;
      const r = v.localeCompare(rhs, "es", { sensitivity: "base" });
      return op === "<" ? r < 0 : op === ">" ? r > 0 : op === "<=" ? r <= 0 : r >= 0;
    };
  }
  if (rhs === "") return op === "=" ? (v) => v === null || v === "" : (v) => v !== null && v !== "";
  // Comodines: * cualquier secuencia, ? un carácter, ~ escapa.
  const re = new RegExp(
    "^" +
      rhs.replace(/~([*?~])|([*?])|([.+^${}()|[\]\\])/g, (_, esc, wild, special) => (esc ? "\\" + esc : wild ? (wild === "*" ? ".*" : ".") : "\\" + special)) +
      "$",
    "is",
  );
  const match = (v: Scalar) => v !== null && !isError(v) && re.test(String(toText(v)));
  return op === "=" ? match : (v) => !match(v);
}

/** Pares (rango_criterio, criterio) de las funciones *.SI.CONJUNTO. */
function multiCriteria(pairs: Value[], size: number): boolean[] | SheetError {
  const ok = new Array(size).fill(true);
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    const range = all(pairs[i]);
    if (range.length !== size) return err("#VALUE!", "Los rangos deben tener el mismo tamaño");
    const test = makeCriterion(scalar(pairs[i + 1]));
    range.forEach((v, k) => {
      if (!test(v)) ok[k] = false;
    });
  }
  return ok;
}

function round(n: number, d: number, mode: "round" | "up" | "down") {
  const p = 10 ** d;
  const x = Math.abs(n) * p;
  // Corrección de coma flotante: 2.675 → 2.68 como en Excel.
  const fixed = Number(x.toPrecision(15));
  const r = mode === "round" ? Math.round(fixed) : mode === "up" ? Math.ceil(fixed) : Math.floor(fixed);
  return (Math.sign(n) * r) / p;
}

function lookupIndex(needle: Scalar, hay: Scalar[], approx: boolean): number {
  if (!approx) {
    const test = typeof needle === "string" ? makeCriterion(needle) : (v: Scalar) => compare(v, needle) === 0 && v !== null;
    return hay.findIndex((v) => test(v));
  }
  // Coincidencia aproximada: el mayor valor <= buscado (datos ordenados), como Excel.
  let best = -1;
  for (let i = 0; i < hay.length; i++) {
    const v = hay[i];
    if (v === null || isError(v)) continue;
    if (typeof v !== typeof needle && !(typeof v === "number" && typeof needle === "number")) continue;
    if (compare(v, needle) <= 0) best = i;
    else break;
  }
  return best;
}

const dateParts = (v: Value) => {
  const n = num(v);
  return isError(n) ? n : serialToDate(n);
};

const WEEK_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

function weekday(serial: number): number {
  // 1 = domingo … 7 = sábado (tipo 1 de Excel); el 0-ene-1900 fue "sábado".
  return ((Math.floor(serial) % 7) + 7) % 7 || 7;
}

function npv(rate: number, flows: number[]) {
  return flows.reduce((s, f, i) => s + f / (1 + rate) ** (i + 1), 0);
}

function solve(f: (x: number) => number, guess: number): number | SheetError {
  let x = guess;
  for (let i = 0; i < 100; i++) {
    const y = f(x);
    const d = (f(x + 1e-7) - y) / 1e-7;
    if (!Number.isFinite(d) || d === 0) break;
    const nx = x - y / d;
    if (Math.abs(nx - x) < 1e-10) return nx;
    x = nx;
  }
  return Math.abs(f(x)) < 1e-6 ? x : err("#NUM!");
}

function linreg(ys: number[], xs: number[]) {
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r: sxy / Math.sqrt(sxx * syy), n };
}

/** Pares (y, x) numéricos de dos rangos del mismo tamaño. */
function pairs(a: Value, b: Value): { ys: number[]; xs: number[] } | SheetError {
  const ya = all(a);
  const xa = all(b);
  if (ya.length !== xa.length) return err("#N/A");
  const ys: number[] = [];
  const xs: number[] = [];
  for (let i = 0; i < ya.length; i++) {
    if (isError(ya[i])) return ya[i] as SheetError;
    if (isError(xa[i])) return xa[i] as SheetError;
    if (typeof ya[i] === "number" && typeof xa[i] === "number") {
      ys.push(ya[i] as number);
      xs.push(xa[i] as number);
    }
  }
  return { ys, xs };
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a);
}

function normCdf(z: number) {
  // Aproximación de Abramowitz-Stegun 7.1.26 (error < 1.5e-7).
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

const F = (d: FnDef) => d;

// ---------------------------------------------------------------------------
// Definiciones
// ---------------------------------------------------------------------------

export const FUNCTIONS: FnDef[] = [
  // ---- Matemáticas ----
  F({ en: "SUM", es: "SUMA", cat: "Matemáticas", sig: "SUMA(número1; [número2]; …)", desc: "Suma todos los números.", fn: (a) => withNums(a, (n) => n.reduce((s, x) => s + x, 0)) }),
  F({
    en: "SUMIF", es: "SUMAR.SI", cat: "Matemáticas", min: 2, max: 3, sig: "SUMAR.SI(rango; criterio; [rango_suma])", desc: "Suma las celdas que cumplen un criterio.",
    fn: ([range, crit, sumRange]) => {
      const r = all(range);
      const s = sumRange === undefined ? r : all(sumRange);
      const test = makeCriterion(scalar(crit));
      let t = 0;
      r.forEach((v, i) => {
        if (test(v) && typeof s[i] === "number") t += s[i] as number;
      });
      return t;
    },
  }),
  F({
    en: "SUMIFS", es: "SUMAR.SI.CONJUNTO", cat: "Matemáticas", min: 3, sig: "SUMAR.SI.CONJUNTO(rango_suma; rango_criterio1; criterio1; …)", desc: "Suma las celdas que cumplen varios criterios.",
    fn: ([sum, ...rest]) => {
      const s = all(sum);
      const ok = multiCriteria(rest, s.length);
      if (isError(ok)) return ok;
      return s.reduce<number>((t, v, i) => t + (ok[i] && typeof v === "number" ? v : 0), 0);
    },
  }),
  F({ en: "PRODUCT", es: "PRODUCTO", cat: "Matemáticas", sig: "PRODUCTO(número1; [número2]; …)", desc: "Multiplica todos los números.", fn: (a) => withNums(a, (n) => (n.length ? n.reduce((s, x) => s * x, 1) : 0)) }),
  F({
    en: "SUMPRODUCT", es: "SUMAPRODUCTO", cat: "Matemáticas", min: 1, sig: "SUMAPRODUCTO(matriz1; [matriz2]; …)", desc: "Suma los productos de los elementos correspondientes.",
    fn: (a) => {
      const arrs = a.map(all);
      const len = arrs[0].length;
      if (arrs.some((x) => x.length !== len)) return err("#VALUE!");
      let t = 0;
      for (let i = 0; i < len; i++) {
        let p = 1;
        for (const x of arrs) {
          const v = x[i];
          if (isError(v)) return v;
          p *= typeof v === "number" ? v : typeof v === "boolean" ? Number(v) : 0;
        }
        t += p;
      }
      return t;
    },
  }),
  F({ en: "ROUND", es: "REDONDEAR", cat: "Matemáticas", min: 1, max: 2, sig: "REDONDEAR(número; [núm_decimales])", desc: "Redondea a un número de decimales.", fn: ([n, d]) => { const x = num(n); const k = d === undefined ? 0 : num(d); return isError(x) ? x : isError(k) ? k : round(x, Math.trunc(k), "round"); } }),
  F({ en: "ROUNDUP", es: "REDONDEAR.MAS", cat: "Matemáticas", min: 1, max: 2, sig: "REDONDEAR.MAS(número; [núm_decimales])", desc: "Redondea alejándose de cero.", fn: ([n, d]) => { const x = num(n); const k = d === undefined ? 0 : num(d); return isError(x) ? x : isError(k) ? k : round(x, Math.trunc(k), "up"); } }),
  F({ en: "ROUNDDOWN", es: "REDONDEAR.MENOS", cat: "Matemáticas", min: 1, max: 2, sig: "REDONDEAR.MENOS(número; [núm_decimales])", desc: "Redondea hacia cero.", fn: ([n, d]) => { const x = num(n); const k = d === undefined ? 0 : num(d); return isError(x) ? x : isError(k) ? k : round(x, Math.trunc(k), "down"); } }),
  F({ en: "INT", es: "ENTERO", cat: "Matemáticas", min: 1, max: 1, sig: "ENTERO(número)", desc: "Redondea hacia abajo al entero más próximo.", fn: ([n]) => { const x = num(n); return isError(x) ? x : Math.floor(x); } }),
  F({ en: "TRUNC", es: "TRUNCAR", cat: "Matemáticas", min: 1, max: 2, sig: "TRUNCAR(número; [núm_decimales])", desc: "Quita la parte decimal.", fn: ([n, d]) => { const x = num(n); const k = d === undefined ? 0 : num(d); return isError(x) ? x : isError(k) ? k : round(x, Math.trunc(k), "down"); } }),
  F({ en: "MOD", es: "RESIDUO", cat: "Matemáticas", min: 2, max: 2, sig: "RESIDUO(número; divisor)", desc: "Resto de la división (con el signo del divisor).", fn: ([a, b]) => { const x = num(a); const y = num(b); if (isError(x)) return x; if (isError(y)) return y; if (y === 0) return err("#DIV/0!"); return x - y * Math.floor(x / y); } }),
  F({ en: "ABS", es: "ABS", cat: "Matemáticas", min: 1, max: 1, sig: "ABS(número)", desc: "Valor absoluto.", fn: ([n]) => { const x = num(n); return isError(x) ? x : Math.abs(x); } }),
  F({ en: "SIGN", es: "SIGNO", cat: "Matemáticas", min: 1, max: 1, sig: "SIGNO(número)", desc: "1, 0 o -1 según el signo.", fn: ([n]) => { const x = num(n); return isError(x) ? x : Math.sign(x); } }),
  F({ en: "POWER", es: "POTENCIA", cat: "Matemáticas", min: 2, max: 2, sig: "POTENCIA(número; potencia)", desc: "Eleva un número a una potencia.", fn: ([a, b]) => { const x = num(a); const y = num(b); if (isError(x)) return x; if (isError(y)) return y; const r = x ** y; return Number.isFinite(r) ? r : err("#NUM!"); } }),
  F({ en: "SQRT", es: "RAIZ", cat: "Matemáticas", min: 1, max: 1, sig: "RAIZ(número)", desc: "Raíz cuadrada.", fn: ([n]) => { const x = num(n); return isError(x) ? x : x < 0 ? err("#NUM!") : Math.sqrt(x); } }),
  F({ en: "EXP", es: "EXP", cat: "Matemáticas", min: 1, max: 1, sig: "EXP(número)", desc: "e elevado a un número.", fn: ([n]) => { const x = num(n); return isError(x) ? x : Math.exp(x); } }),
  F({ en: "LN", es: "LN", cat: "Matemáticas", min: 1, max: 1, sig: "LN(número)", desc: "Logaritmo natural.", fn: ([n]) => { const x = num(n); return isError(x) ? x : x <= 0 ? err("#NUM!") : Math.log(x); } }),
  F({ en: "LOG", es: "LOG", cat: "Matemáticas", min: 1, max: 2, sig: "LOG(número; [base])", desc: "Logaritmo en la base indicada (10 por defecto).", fn: ([n, b]) => { const x = num(n); const k = b === undefined ? 10 : num(b); if (isError(x)) return x; if (isError(k)) return k; return x <= 0 || k <= 0 || k === 1 ? err("#NUM!") : Math.log(x) / Math.log(k); } }),
  F({ en: "LOG10", es: "LOG10", cat: "Matemáticas", min: 1, max: 1, sig: "LOG10(número)", desc: "Logaritmo en base 10.", fn: ([n]) => { const x = num(n); return isError(x) ? x : x <= 0 ? err("#NUM!") : Math.log10(x); } }),
  F({ en: "PI", es: "PI", cat: "Matemáticas", max: 0, sig: "PI()", desc: "El número π.", fn: () => Math.PI }),
  F({ en: "RAND", es: "ALEATORIO", cat: "Matemáticas", max: 0, sig: "ALEATORIO()", desc: "Número aleatorio entre 0 y 1 (se recalcula).", fn: () => Math.random() }),
  F({ en: "RANDBETWEEN", es: "ALEATORIO.ENTRE", cat: "Matemáticas", min: 2, max: 2, sig: "ALEATORIO.ENTRE(inferior; superior)", desc: "Entero aleatorio entre dos valores.", fn: ([a, b]) => { const x = num(a); const y = num(b); if (isError(x)) return x; if (isError(y)) return y; return Math.floor(Math.ceil(x) + Math.random() * (Math.floor(y) - Math.ceil(x) + 1)); } }),
  F({ en: "CEILING", es: "MULTIPLO.SUPERIOR", cat: "Matemáticas", min: 1, max: 2, sig: "MULTIPLO.SUPERIOR(número; [cifra_significativa])", desc: "Redondea hacia arriba al múltiplo más próximo.", fn: ([a, b]) => { const x = num(a); const s = b === undefined ? 1 : num(b); if (isError(x)) return x; if (isError(s)) return s; return s === 0 ? 0 : Math.ceil(x / s) * s; } }),
  F({ en: "FLOOR", es: "MULTIPLO.INFERIOR", cat: "Matemáticas", min: 1, max: 2, sig: "MULTIPLO.INFERIOR(número; [cifra_significativa])", desc: "Redondea hacia abajo al múltiplo más próximo.", fn: ([a, b]) => { const x = num(a); const s = b === undefined ? 1 : num(b); if (isError(x)) return x; if (isError(s)) return s; return s === 0 ? err("#DIV/0!") : Math.floor(x / s) * s; } }),
  F({ en: "FACT", es: "FACT", cat: "Matemáticas", min: 1, max: 1, sig: "FACT(número)", desc: "Factorial.", fn: ([n]) => { const x = num(n); if (isError(x)) return x; if (x < 0) return err("#NUM!"); let r = 1; for (let i = 2; i <= Math.floor(x); i++) r *= i; return r; } }),
  F({ en: "COMBIN", es: "COMBINAT", cat: "Matemáticas", min: 2, max: 2, sig: "COMBINAT(número; tamaño)", desc: "Combinaciones sin repetición.", fn: ([a, b]) => { const n = num(a); const k = num(b); if (isError(n)) return n; if (isError(k)) return k; if (k > n || k < 0) return err("#NUM!"); let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); } }),
  F({ en: "GCD", es: "M.C.D", cat: "Matemáticas", min: 1, sig: "M.C.D(número1; …)", desc: "Máximo común divisor.", fn: (a) => withNums(a, (n) => n.map(Math.trunc).reduce(gcd)) }),
  F({ en: "LCM", es: "M.C.M", cat: "Matemáticas", min: 1, sig: "M.C.M(número1; …)", desc: "Mínimo común múltiplo.", fn: (a) => withNums(a, (n) => n.map(Math.trunc).reduce((x, y) => (x * y) / gcd(x, y))) }),

  // ---- Estadística ----
  F({ en: "AVERAGE", es: "PROMEDIO", cat: "Estadística", min: 1, sig: "PROMEDIO(número1; [número2]; …)", desc: "Media aritmética.", fn: (a) => withNums(a, (n) => (n.length ? mean(n) : err("#DIV/0!"))) }),
  F({
    en: "AVERAGEIF", es: "PROMEDIO.SI", cat: "Estadística", min: 2, max: 3, sig: "PROMEDIO.SI(rango; criterio; [rango_promedio])", desc: "Media de las celdas que cumplen un criterio.",
    fn: ([range, crit, avg]) => {
      const r = all(range);
      const s = avg === undefined ? r : all(avg);
      const test = makeCriterion(scalar(crit));
      const vals = r.flatMap((v, i) => (test(v) && typeof s[i] === "number" ? [s[i] as number] : []));
      return vals.length ? mean(vals) : err("#DIV/0!");
    },
  }),
  F({
    en: "AVERAGEIFS", es: "PROMEDIO.SI.CONJUNTO", cat: "Estadística", min: 3, sig: "PROMEDIO.SI.CONJUNTO(rango_promedio; rango_criterio1; criterio1; …)", desc: "Media de las celdas que cumplen varios criterios.",
    fn: ([avg, ...rest]) => {
      const s = all(avg);
      const ok = multiCriteria(rest, s.length);
      if (isError(ok)) return ok;
      const vals = s.filter((v, i) => ok[i] && typeof v === "number") as number[];
      return vals.length ? mean(vals) : err("#DIV/0!");
    },
  }),
  F({ en: "MEDIAN", es: "MEDIANA", cat: "Estadística", min: 1, sig: "MEDIANA(número1; …)", desc: "Valor central.", fn: (a) => withNums(a, (n) => (n.length ? (percentile(n, 0.5) as number) : err("#NUM!"))) }),
  F({
    en: "MODE", es: "MODA", cat: "Estadística", min: 1, sig: "MODA(número1; …)", desc: "Valor más frecuente.",
    fn: (a) =>
      withNums(a, (n) => {
        const c = new Map<number, number>();
        let best: number | null = null;
        let bc = 1;
        for (const x of n) {
          const k = (c.get(x) ?? 0) + 1;
          c.set(x, k);
          if (k > bc) {
            bc = k;
            best = x;
          }
        }
        return best === null ? err("#N/A") : best;
      }),
  }),
  F({ en: "MIN", es: "MIN", cat: "Estadística", min: 1, sig: "MIN(número1; …)", desc: "Valor mínimo.", fn: (a) => withNums(a, (n) => (n.length ? Math.min(...n) : 0)) }),
  F({ en: "MAX", es: "MAX", cat: "Estadística", min: 1, sig: "MAX(número1; …)", desc: "Valor máximo.", fn: (a) => withNums(a, (n) => (n.length ? Math.max(...n) : 0)) }),
  F({
    en: "MINIFS", es: "MIN.SI.CONJUNTO", cat: "Estadística", min: 3, sig: "MIN.SI.CONJUNTO(rango_min; rango_criterio1; criterio1; …)", desc: "Mínimo de las celdas que cumplen los criterios.",
    fn: ([r, ...rest]) => { const s = all(r); const ok = multiCriteria(rest, s.length); if (isError(ok)) return ok; const v = s.filter((x, i) => ok[i] && typeof x === "number") as number[]; return v.length ? Math.min(...v) : 0; },
  }),
  F({
    en: "MAXIFS", es: "MAX.SI.CONJUNTO", cat: "Estadística", min: 3, sig: "MAX.SI.CONJUNTO(rango_max; rango_criterio1; criterio1; …)", desc: "Máximo de las celdas que cumplen los criterios.",
    fn: ([r, ...rest]) => { const s = all(r); const ok = multiCriteria(rest, s.length); if (isError(ok)) return ok; const v = s.filter((x, i) => ok[i] && typeof x === "number") as number[]; return v.length ? Math.max(...v) : 0; },
  }),
  F({ en: "COUNT", es: "CONTAR", cat: "Estadística", min: 1, sig: "CONTAR(valor1; …)", desc: "Cuenta las celdas con números.", fn: (a) => a.reduce<number>((t, v) => t + all(v).filter((x) => typeof x === "number" || (!isMatrix(v) && x !== null && !isError(toNumber(x)))).length, 0) }),
  F({ en: "COUNTA", es: "CONTARA", cat: "Estadística", min: 1, sig: "CONTARA(valor1; …)", desc: "Cuenta las celdas no vacías.", fn: (a) => a.reduce<number>((t, v) => t + all(v).filter((x) => x !== null).length, 0) }),
  F({ en: "COUNTBLANK", es: "CONTAR.BLANCO", cat: "Estadística", min: 1, max: 1, sig: "CONTAR.BLANCO(rango)", desc: "Cuenta las celdas vacías.", fn: ([r]) => all(r).filter((x) => x === null || x === "").length }),
  F({ en: "COUNTIF", es: "CONTAR.SI", cat: "Estadística", min: 2, max: 2, sig: "CONTAR.SI(rango; criterio)", desc: "Cuenta las celdas que cumplen un criterio (admite >, <>, * y ?).", fn: ([r, c]) => { const test = makeCriterion(scalar(c)); return all(r).filter(test).length; } }),
  F({ en: "COUNTIFS", es: "CONTAR.SI.CONJUNTO", cat: "Estadística", min: 2, sig: "CONTAR.SI.CONJUNTO(rango1; criterio1; …)", desc: "Cuenta las celdas que cumplen varios criterios.", fn: (a) => { const ok = multiCriteria(a, all(a[0]).length); return isError(ok) ? ok : ok.filter(Boolean).length; } }),
  F({ en: "STDEV", es: "DESVEST", cat: "Estadística", min: 1, sig: "DESVEST(número1; …)", desc: "Desviación estándar de una muestra.", fn: (a) => withNums(a, (n) => { const v = variance(n, true); return isError(v) ? v : Math.sqrt(v); }) }),
  F({ en: "STDEV.S", es: "DESVEST.M", cat: "Estadística", min: 1, sig: "DESVEST.M(número1; …)", desc: "Desviación estándar de una muestra.", fn: (a) => withNums(a, (n) => { const v = variance(n, true); return isError(v) ? v : Math.sqrt(v); }) }),
  F({ en: "STDEV.P", es: "DESVEST.P", cat: "Estadística", min: 1, sig: "DESVEST.P(número1; …)", desc: "Desviación estándar de la población.", fn: (a) => withNums(a, (n) => { const v = variance(n, false); return isError(v) ? v : Math.sqrt(v); }) }),
  F({ en: "VAR", es: "VAR", cat: "Estadística", min: 1, sig: "VAR(número1; …)", desc: "Varianza de una muestra.", fn: (a) => withNums(a, (n) => variance(n, true)) }),
  F({ en: "VAR.S", es: "VAR.S", cat: "Estadística", min: 1, sig: "VAR.S(número1; …)", desc: "Varianza de una muestra.", fn: (a) => withNums(a, (n) => variance(n, true)) }),
  F({ en: "VAR.P", es: "VAR.P", cat: "Estadística", min: 1, sig: "VAR.P(número1; …)", desc: "Varianza de la población.", fn: (a) => withNums(a, (n) => variance(n, false)) }),
  F({ en: "LARGE", es: "K.ESIMO.MAYOR", cat: "Estadística", min: 2, max: 2, sig: "K.ESIMO.MAYOR(matriz; k)", desc: "El k-ésimo valor más grande.", fn: ([r, k]) => { const n = numbers([r]); const i = num(k); if (isError(n)) return n; if (isError(i)) return i; const s = [...n].sort((x, y) => y - x); return s[Math.ceil(i) - 1] ?? err("#NUM!"); } }),
  F({ en: "SMALL", es: "K.ESIMO.MENOR", cat: "Estadística", min: 2, max: 2, sig: "K.ESIMO.MENOR(matriz; k)", desc: "El k-ésimo valor más pequeño.", fn: ([r, k]) => { const n = numbers([r]); const i = num(k); if (isError(n)) return n; if (isError(i)) return i; const s = [...n].sort((x, y) => x - y); return s[Math.ceil(i) - 1] ?? err("#NUM!"); } }),
  F({
    en: "RANK", es: "JERARQUIA", cat: "Estadística", min: 2, max: 3, sig: "JERARQUIA(número; referencia; [orden])", desc: "Posición de un número en una lista (0 = descendente).",
    fn: ([x, r, o]) => { const v = num(x); const n = numbers([r]); const asc = o === undefined ? 0 : num(o); if (isError(v)) return v; if (isError(n)) return n; if (isError(asc)) return asc; if (!n.includes(v)) return err("#N/A"); return 1 + n.filter((y) => (asc ? y < v : y > v)).length; },
  }),
  F({ en: "PERCENTILE", es: "PERCENTIL", cat: "Estadística", min: 2, max: 2, sig: "PERCENTIL(matriz; k)", desc: "Percentil k (entre 0 y 1).", fn: ([r, k]) => { const n = numbers([r]); const p = num(k); if (isError(n)) return n; if (isError(p)) return p; return percentile(n, p); } }),
  F({ en: "QUARTILE", es: "CUARTIL", cat: "Estadística", min: 2, max: 2, sig: "CUARTIL(matriz; cuartil)", desc: "Cuartil 0–4.", fn: ([r, q]) => { const n = numbers([r]); const p = num(q); if (isError(n)) return n; if (isError(p)) return p; return p < 0 || p > 4 ? err("#NUM!") : percentile(n, Math.trunc(p) / 4); } }),
  F({ en: "CORREL", es: "COEF.DE.CORREL", cat: "Estadística", min: 2, max: 2, sig: "COEF.DE.CORREL(matriz1; matriz2)", desc: "Coeficiente de correlación de Pearson.", fn: ([a, b]) => { const p = pairs(a, b); if (isError(p)) return p; return p.xs.length < 2 ? err("#DIV/0!") : linreg(p.ys, p.xs).r; } }),
  F({ en: "SLOPE", es: "PENDIENTE", cat: "Estadística", min: 2, max: 2, sig: "PENDIENTE(conocido_y; conocido_x)", desc: "Pendiente de la recta de regresión.", fn: ([a, b]) => { const p = pairs(a, b); if (isError(p)) return p; return p.xs.length < 2 ? err("#DIV/0!") : linreg(p.ys, p.xs).slope; } }),
  F({ en: "INTERCEPT", es: "INTERSECCION.EJE", cat: "Estadística", min: 2, max: 2, sig: "INTERSECCION.EJE(conocido_y; conocido_x)", desc: "Ordenada en el origen de la regresión.", fn: ([a, b]) => { const p = pairs(a, b); if (isError(p)) return p; return p.xs.length < 2 ? err("#DIV/0!") : linreg(p.ys, p.xs).intercept; } }),
  F({ en: "RSQ", es: "COEFICIENTE.R2", cat: "Estadística", min: 2, max: 2, sig: "COEFICIENTE.R2(conocido_y; conocido_x)", desc: "Coeficiente de determinación R².", fn: ([a, b]) => { const p = pairs(a, b); if (isError(p)) return p; return p.xs.length < 2 ? err("#DIV/0!") : linreg(p.ys, p.xs).r ** 2; } }),
  F({
    en: "FORECAST", es: "PRONOSTICO", cat: "Estadística", min: 3, max: 3, sig: "PRONOSTICO(x; conocido_y; conocido_x)", desc: "Predicción lineal para x.",
    fn: ([x, a, b]) => { const v = num(x); const p = pairs(a, b); if (isError(v)) return v; if (isError(p)) return p; if (p.xs.length < 2) return err("#DIV/0!"); const r = linreg(p.ys, p.xs); return r.intercept + r.slope * v; },
  }),
  F({ en: "GEOMEAN", es: "MEDIA.GEOM", cat: "Estadística", min: 1, sig: "MEDIA.GEOM(número1; …)", desc: "Media geométrica.", fn: (a) => withNums(a, (n) => (n.some((x) => x <= 0) ? err("#NUM!") : Math.exp(mean(n.map(Math.log))))) }),
  F({ en: "HARMEAN", es: "MEDIA.ARMO", cat: "Estadística", min: 1, sig: "MEDIA.ARMO(número1; …)", desc: "Media armónica.", fn: (a) => withNums(a, (n) => (n.some((x) => x <= 0) ? err("#NUM!") : n.length / n.reduce((s, x) => s + 1 / x, 0))) }),
  F({
    en: "NORM.DIST", es: "DISTR.NORM.N", cat: "Estadística", min: 4, max: 4, sig: "DISTR.NORM.N(x; media; desv_estándar; acumulado)", desc: "Distribución normal.",
    fn: ([x, m, s, c]) => { const v = num(x); const mu = num(m); const sd = num(s); const cum = toBool(scalar(c)); for (const e of [v, mu, sd, cum]) if (isError(e)) return e; if ((sd as number) <= 0) return err("#NUM!"); const z = ((v as number) - (mu as number)) / (sd as number); return cum ? normCdf(z) : Math.exp(-(z * z) / 2) / ((sd as number) * Math.sqrt(2 * Math.PI)); },
  }),
  F({ en: "STANDARDIZE", es: "NORMALIZACION", cat: "Estadística", min: 3, max: 3, sig: "NORMALIZACION(x; media; desv_estándar)", desc: "Valor tipificado (z).", fn: ([x, m, s]) => { const v = num(x); const mu = num(m); const sd = num(s); for (const e of [v, mu, sd]) if (isError(e)) return e; return (sd as number) <= 0 ? err("#NUM!") : ((v as number) - (mu as number)) / (sd as number); } }),

  // ---- Lógica ----
  F({
    en: "IF", es: "SI", cat: "Lógica", min: 1, max: 3, sig: "SI(prueba_lógica; [valor_si_verdadero]; [valor_si_falso])", desc: "Devuelve un valor u otro según una condición.",
    lazy: ([c, a, b], ctx) => {
      const cond = ctx.eval(c);
      if (isMatrix(cond)) {
        // SI elemento a elemento: =SI(A1:A3>0;"sí";"no") se desborda.
        const av = a ? ctx.eval(a) : true;
        const bv = b ? ctx.eval(b) : false;
        return cond.map((row, i) => row.map((v, j) => { const t = toBool(v); if (isError(t)) return t; const pick = t ? av : bv; return isMatrix(pick) ? (pick[i]?.[j] ?? null) : pick; }));
      }
      const t = toBool(cond);
      if (isError(t)) return t;
      if (t) return a === undefined || a.k === "missing" ? (a ? 0 : true) : ctx.eval(a);
      return b === undefined ? false : b.k === "missing" ? 0 : ctx.eval(b);
    },
  }),
  F({
    en: "IFS", es: "SI.CONJUNTO", cat: "Lógica", min: 2, sig: "SI.CONJUNTO(prueba1; valor1; [prueba2; valor2]; …)", desc: "Devuelve el valor de la primera condición verdadera.",
    lazy: (args, ctx) => {
      for (let i = 0; i + 1 < args.length; i += 2) {
        const t = toBool(scalar(ctx.eval(args[i])));
        if (isError(t)) return t;
        if (t) return ctx.eval(args[i + 1]);
      }
      return err("#N/A");
    },
  }),
  F({ en: "AND", es: "Y", cat: "Lógica", min: 1, sig: "Y(valor_lógico1; …)", desc: "VERDADERO si todos son verdaderos.", fn: (a) => { for (const v of a.flatMap(all)) { if (v === null || typeof v === "string") continue; const t = toBool(v); if (isError(t)) return t; if (!t) return false; } return true; } }),
  F({ en: "OR", es: "O", cat: "Lógica", min: 1, sig: "O(valor_lógico1; …)", desc: "VERDADERO si alguno es verdadero.", fn: (a) => { for (const v of a.flatMap(all)) { if (v === null || typeof v === "string") continue; const t = toBool(v); if (isError(t)) return t; if (t) return true; } return false; } }),
  F({ en: "XOR", es: "XO", cat: "Lógica", min: 1, sig: "XO(valor_lógico1; …)", desc: "VERDADERO si un número impar es verdadero.", fn: (a) => { let n = 0; for (const v of a.flatMap(all)) { if (v === null || typeof v === "string") continue; const t = toBool(v); if (isError(t)) return t; if (t) n++; } return n % 2 === 1; } }),
  F({ en: "NOT", es: "NO", cat: "Lógica", min: 1, max: 1, sig: "NO(valor_lógico)", desc: "Invierte un valor lógico.", fn: ([v]) => { const t = toBool(scalar(v)); return isError(t) ? t : !t; } }),
  F({ en: "IFERROR", es: "SI.ERROR", cat: "Lógica", min: 2, max: 2, sig: "SI.ERROR(valor; valor_si_error)", desc: "Devuelve otro valor si hay un error.", lazy: ([v, alt], ctx) => { const r = ctx.eval(v); return isError(scalar(r)) ? ctx.eval(alt) : r; } }),
  F({ en: "IFNA", es: "SI.ND", cat: "Lógica", min: 2, max: 2, sig: "SI.ND(valor; valor_si_nd)", desc: "Devuelve otro valor si el resultado es #N/D.", lazy: ([v, alt], ctx) => { const r = ctx.eval(v); const s = scalar(r); return isError(s) && s.code === "#N/A" ? ctx.eval(alt) : r; } }),
  F({
    en: "SWITCH", es: "CAMBIAR", cat: "Lógica", min: 3, sig: "CAMBIAR(expresión; valor1; resultado1; …; [predeterminado])", desc: "Compara con una lista de valores.",
    lazy: ([e, ...rest], ctx) => {
      const v = scalar(ctx.eval(e));
      if (isError(v)) return v;
      for (let i = 0; i + 1 < rest.length; i += 2) if (compare(v, scalar(ctx.eval(rest[i]))) === 0) return ctx.eval(rest[i + 1]);
      return rest.length % 2 ? ctx.eval(rest[rest.length - 1]) : err("#N/A");
    },
  }),
  F({ en: "TRUE", es: "VERDADERO", cat: "Lógica", max: 0, sig: "VERDADERO()", desc: "El valor lógico VERDADERO.", fn: () => true }),
  F({ en: "FALSE", es: "FALSO", cat: "Lógica", max: 0, sig: "FALSO()", desc: "El valor lógico FALSO.", fn: () => false }),

  // ---- Texto ----
  F({ en: "CONCAT", es: "CONCAT", cat: "Texto", min: 1, sig: "CONCAT(texto1; …)", desc: "Une textos y rangos.", fn: (a) => { let s = ""; for (const v of a.flatMap(all)) { const t = toText(v); if (isError(t)) return t; s += t; } return s; } }),
  F({ en: "CONCATENATE", es: "CONCATENAR", cat: "Texto", min: 1, sig: "CONCATENAR(texto1; …)", desc: "Une varios textos.", fn: (a) => { let s = ""; for (const v of a) { const t = txt(v); if (isError(t)) return t; s += t; } return s; } }),
  F({
    en: "TEXTJOIN", es: "UNIRCADENAS", cat: "Texto", min: 3, sig: "UNIRCADENAS(delimitador; ignorar_vacías; texto1; …)", desc: "Une textos con un separador.",
    fn: ([d, ign, ...rest]) => { const sep = txt(d); const skip = toBool(scalar(ign)); if (isError(sep)) return sep; if (isError(skip)) return skip; const parts: string[] = []; for (const v of rest.flatMap(all)) { const t = toText(v); if (isError(t)) return t; if (skip && t === "") continue; parts.push(t); } return parts.join(sep); },
  }),
  F({ en: "LEFT", es: "IZQUIERDA", cat: "Texto", min: 1, max: 2, sig: "IZQUIERDA(texto; [núm_caracteres])", desc: "Primeros caracteres.", fn: ([t, n]) => { const s = txt(t); const k = n === undefined ? 1 : num(n); if (isError(s)) return s; if (isError(k)) return k; return k < 0 ? err("#VALUE!") : s.slice(0, k); } }),
  F({ en: "RIGHT", es: "DERECHA", cat: "Texto", min: 1, max: 2, sig: "DERECHA(texto; [núm_caracteres])", desc: "Últimos caracteres.", fn: ([t, n]) => { const s = txt(t); const k = n === undefined ? 1 : num(n); if (isError(s)) return s; if (isError(k)) return k; return k < 0 ? err("#VALUE!") : k === 0 ? "" : s.slice(-k); } }),
  F({ en: "MID", es: "EXTRAE", cat: "Texto", min: 3, max: 3, sig: "EXTRAE(texto; posición_inicial; núm_caracteres)", desc: "Caracteres desde una posición.", fn: ([t, p, n]) => { const s = txt(t); const a = num(p); const k = num(n); if (isError(s)) return s; if (isError(a)) return a; if (isError(k)) return k; return a < 1 || k < 0 ? err("#VALUE!") : s.substr(a - 1, k); } }),
  F({ en: "LEN", es: "LARGO", cat: "Texto", min: 1, max: 1, sig: "LARGO(texto)", desc: "Número de caracteres.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : [...s].length; } }),
  F({ en: "UPPER", es: "MAYUSC", cat: "Texto", min: 1, max: 1, sig: "MAYUSC(texto)", desc: "Convierte a mayúsculas.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s.toLocaleUpperCase("es"); } }),
  F({ en: "LOWER", es: "MINUSC", cat: "Texto", min: 1, max: 1, sig: "MINUSC(texto)", desc: "Convierte a minúsculas.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s.toLocaleLowerCase("es"); } }),
  F({ en: "PROPER", es: "NOMPROPIO", cat: "Texto", min: 1, max: 1, sig: "NOMPROPIO(texto)", desc: "Primera letra de cada palabra en mayúscula.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s.toLocaleLowerCase("es").replace(/(^|[^\p{L}])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("es")); } }),
  F({ en: "TRIM", es: "ESPACIOS", cat: "Texto", min: 1, max: 1, sig: "ESPACIOS(texto)", desc: "Quita espacios sobrantes.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s.trim().replace(/ {2,}/g, " "); } }),
  F({ en: "CLEAN", es: "LIMPIAR", cat: "Texto", min: 1, max: 1, sig: "LIMPIAR(texto)", desc: "Quita caracteres no imprimibles.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s.replace(/[\x00-\x1f]/g, ""); } }),
  F({
    en: "SUBSTITUTE", es: "SUSTITUIR", cat: "Texto", min: 3, max: 4, sig: "SUSTITUIR(texto; texto_original; texto_nuevo; [núm_de_instancia])", desc: "Sustituye un texto por otro.",
    fn: ([t, o, n, k]) => { const s = txt(t); const a = txt(o); const b = txt(n); if (isError(s)) return s; if (isError(a)) return a; if (isError(b)) return b; if (!a) return s; if (k === undefined) return s.split(a).join(b); const which = num(k); if (isError(which)) return which; let idx = -1; for (let i = 0; i < which; i++) { idx = s.indexOf(a, idx + 1); if (idx < 0) return s; } return s.slice(0, idx) + b + s.slice(idx + a.length); },
  }),
  F({ en: "REPLACE", es: "REEMPLAZAR", cat: "Texto", min: 4, max: 4, sig: "REEMPLAZAR(texto_original; núm_inicial; núm_de_caracteres; texto_nuevo)", desc: "Reemplaza parte de un texto.", fn: ([t, p, n, r]) => { const s = txt(t); const a = num(p); const k = num(n); const b = txt(r); for (const e of [s, a, k, b]) if (isError(e)) return e; return (s as string).slice(0, (a as number) - 1) + b + (s as string).slice((a as number) - 1 + (k as number)); } }),
  F({ en: "FIND", es: "ENCONTRAR", cat: "Texto", min: 2, max: 3, sig: "ENCONTRAR(texto_buscado; dentro_del_texto; [núm_inicial])", desc: "Posición de un texto (distingue mayúsculas).", fn: ([f, t, p]) => { const a = txt(f); const s = txt(t); const st = p === undefined ? 1 : num(p); for (const e of [a, s, st]) if (isError(e)) return e; const i = (s as string).indexOf(a as string, (st as number) - 1); return i < 0 ? err("#VALUE!") : i + 1; } }),
  F({ en: "SEARCH", es: "HALLAR", cat: "Texto", min: 2, max: 3, sig: "HALLAR(texto_buscado; dentro_del_texto; [núm_inicial])", desc: "Posición de un texto (sin distinguir mayúsculas; admite * y ?).", fn: ([f, t, p]) => { const a = txt(f); const s = txt(t); const st = p === undefined ? 1 : num(p); for (const e of [a, s, st]) if (isError(e)) return e; const re = new RegExp((a as string).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, "."), "i"); const sub = (s as string).slice((st as number) - 1); const m = re.exec(sub); return m ? m.index + (st as number) : err("#VALUE!"); } }),
  F({ en: "TEXT", es: "TEXTO", cat: "Texto", min: 2, max: 2, sig: 'TEXTO(valor; formato)  p. ej. "0,00" "dd/mm/aaaa" "0%"', desc: "Convierte un número en texto con formato.", fn: ([v, f]) => { const x = scalar(v); const pat = txt(f); if (isError(pat)) return pat; if (isError(x)) return x; return formatWithPattern(x, pat); } }),
  F({ en: "VALUE", es: "VALOR", cat: "Texto", min: 1, max: 1, sig: "VALOR(texto)", desc: "Convierte texto en número.", fn: ([v]) => num(v) }),
  F({ en: "REPT", es: "REPETIR", cat: "Texto", min: 2, max: 2, sig: "REPETIR(texto; núm_de_veces)", desc: "Repite un texto.", fn: ([t, n]) => { const s = txt(t); const k = num(n); if (isError(s)) return s; if (isError(k)) return k; return k < 0 || s.length * k > 32767 ? err("#VALUE!") : s.repeat(Math.trunc(k)); } }),
  F({ en: "EXACT", es: "IGUAL", cat: "Texto", min: 2, max: 2, sig: "IGUAL(texto1; texto2)", desc: "VERDADERO si son idénticos (distingue mayúsculas).", fn: ([a, b]) => { const x = txt(a); const y = txt(b); if (isError(x)) return x; if (isError(y)) return y; return x === y; } }),
  F({ en: "CHAR", es: "CARACTER", cat: "Texto", min: 1, max: 1, sig: "CARACTER(número)", desc: "Carácter con ese código.", fn: ([n]) => { const k = num(n); return isError(k) ? k : String.fromCharCode(k); } }),
  F({ en: "CODE", es: "CODIGO", cat: "Texto", min: 1, max: 1, sig: "CODIGO(texto)", desc: "Código del primer carácter.", fn: ([t]) => { const s = txt(t); return isError(s) ? s : s ? s.charCodeAt(0) : err("#VALUE!"); } }),

  // ---- Búsqueda y matrices ----
  F({
    en: "VLOOKUP", es: "BUSCARV", cat: "Búsqueda", min: 3, max: 4, sig: "BUSCARV(valor_buscado; matriz; indicador_columnas; [aproximado])", desc: "Busca en la primera columna y devuelve otra columna de esa fila.",
    fn: ([v, t, c, ap]) => {
      const needle = scalar(v);
      if (isError(needle)) return needle;
      const m = asMatrix(t);
      const col = num(c);
      if (isError(col)) return col;
      if (col < 1 || col > (m[0]?.length ?? 0)) return err("#REF!");
      const approx = ap === undefined ? true : toBool(scalar(ap));
      if (isError(approx)) return approx;
      const i = lookupIndex(needle, m.map((r) => r[0]), approx);
      return i < 0 ? err("#N/A") : (m[i][col - 1] ?? null);
    },
  }),
  F({
    en: "HLOOKUP", es: "BUSCARH", cat: "Búsqueda", min: 3, max: 4, sig: "BUSCARH(valor_buscado; matriz; indicador_filas; [aproximado])", desc: "Busca en la primera fila y devuelve otra fila de esa columna.",
    fn: ([v, t, r, ap]) => {
      const needle = scalar(v);
      if (isError(needle)) return needle;
      const m = asMatrix(t);
      const row = num(r);
      if (isError(row)) return row;
      if (row < 1 || row > m.length) return err("#REF!");
      const approx = ap === undefined ? true : toBool(scalar(ap));
      if (isError(approx)) return approx;
      const i = lookupIndex(needle, m[0], approx);
      return i < 0 ? err("#N/A") : (m[row - 1][i] ?? null);
    },
  }),
  F({
    en: "XLOOKUP", es: "BUSCARX", cat: "Búsqueda", min: 3, max: 5, sig: "BUSCARX(valor_buscado; matriz_buscada; matriz_devuelta; [si_no_se_encuentra]; [modo])", desc: "Búsqueda flexible en cualquier dirección.",
    fn: ([v, look, ret, nf, mode]) => {
      const needle = scalar(v);
      if (isError(needle)) return needle;
      const hay = all(look);
      const m = mode === undefined ? 0 : num(mode);
      if (isError(m)) return m;
      let i = lookupIndex(needle, hay, false);
      if (i < 0 && (m === -1 || m === 1)) {
        // -1: siguiente menor; 1: siguiente mayor.
        let best = -1;
        hay.forEach((h, k) => {
          if (typeof h !== typeof needle) return;
          const c = compare(h, needle);
          if (m === -1 && c < 0 && (best < 0 || compare(h, hay[best]) > 0)) best = k;
          if (m === 1 && c > 0 && (best < 0 || compare(h, hay[best]) < 0)) best = k;
        });
        i = best;
      }
      if (i < 0) return nf === undefined ? err("#N/A") : nf;
      const r = asMatrix(ret);
      const lookM = asMatrix(look);
      // Devuelve la fila o columna correspondiente.
      if (lookM.length === 1) return r.map((row) => [row[i] ?? null]);
      return [r[i] ?? [null]];
    },
  }),
  F({
    en: "INDEX", es: "INDICE", cat: "Búsqueda", min: 2, max: 3, sig: "INDICE(matriz; núm_fila; [núm_columna])", desc: "Valor en una fila y columna de un rango.",
    fn: ([t, r, c]) => {
      const m = asMatrix(t);
      const row = num(r);
      const col = c === undefined ? (m.length === 1 ? row : 1) : num(c);
      if (isError(row)) return row;
      if (isError(col)) return col;
      const rr = m.length === 1 && c === undefined ? 1 : row;
      if (rr === 0) return m.map((x) => [x[(col as number) - 1] ?? null]);
      if (col === 0) return [m[rr - 1] ?? []];
      return m[rr - 1]?.[(col as number) - 1] ?? err("#REF!");
    },
  }),
  F({
    en: "MATCH", es: "COINCIDIR", cat: "Búsqueda", min: 2, max: 3, sig: "COINCIDIR(valor_buscado; matriz_buscada; [tipo_de_coincidencia])", desc: "Posición de un valor en un rango (0 = exacta).",
    fn: ([v, r, t]) => {
      const needle = scalar(v);
      if (isError(needle)) return needle;
      const hay = all(r);
      const type = t === undefined ? 1 : num(t);
      if (isError(type)) return type;
      let i: number;
      if (type === 0) i = lookupIndex(needle, hay, false);
      else if (type === 1) i = lookupIndex(needle, hay, true);
      else {
        i = -1;
        for (let k = 0; k < hay.length; k++) if (hay[k] !== null && compare(hay[k], needle) >= 0) i = k;
          else break;
      }
      return i < 0 ? err("#N/A") : i + 1;
    },
  }),
  F({ en: "XMATCH", es: "COINCIDIRX", cat: "Búsqueda", min: 2, max: 3, sig: "COINCIDIRX(valor_buscado; matriz_buscada; [modo])", desc: "Posición exacta de un valor.", fn: ([v, r]) => { const needle = scalar(v); if (isError(needle)) return needle; const i = lookupIndex(needle, all(r), false); return i < 0 ? err("#N/A") : i + 1; } }),
  F({ en: "CHOOSE", es: "ELEGIR", cat: "Búsqueda", min: 2, sig: "ELEGIR(núm_índice; valor1; [valor2]; …)", desc: "Elige un valor de una lista por posición.", lazy: ([i, ...vals], ctx) => { const k = num(ctx.eval(i)); if (isError(k)) return k; const n = vals[Math.trunc(k) - 1]; return n ? ctx.eval(n) : err("#VALUE!"); } }),
  F({ en: "ROW", es: "FILA", cat: "Búsqueda", max: 1, sig: "FILA([referencia])", desc: "Número de fila.", lazy: ([r], ctx) => (r ? (ctx.refInfo(r)?.row ?? -1) + 1 || err("#VALUE!") : ctx.row + 1) }),
  F({ en: "COLUMN", es: "COLUMNA", cat: "Búsqueda", max: 1, sig: "COLUMNA([referencia])", desc: "Número de columna.", lazy: ([r], ctx) => (r ? (ctx.refInfo(r)?.col ?? -1) + 1 || err("#VALUE!") : ctx.col + 1) }),
  F({ en: "ROWS", es: "FILAS", cat: "Búsqueda", min: 1, max: 1, sig: "FILAS(matriz)", desc: "Número de filas.", fn: ([m]) => asMatrix(m).length }),
  F({ en: "COLUMNS", es: "COLUMNAS", cat: "Búsqueda", min: 1, max: 1, sig: "COLUMNAS(matriz)", desc: "Número de columnas.", fn: ([m]) => asMatrix(m)[0]?.length ?? 0 }),
  F({ en: "TRANSPOSE", es: "TRANSPONER", cat: "Búsqueda", min: 1, max: 1, sig: "TRANSPONER(matriz)", desc: "Intercambia filas y columnas (se desborda).", fn: ([m]) => { const a = asMatrix(m); return a[0].map((_, j) => a.map((r) => r[j])); } }),
  F({
    en: "SORT", es: "ORDENAR", cat: "Búsqueda", min: 1, max: 3, sig: "ORDENAR(matriz; [índice_orden]; [orden])", desc: "Ordena un rango (se desborda). orden: 1 asc., -1 desc.",
    fn: ([m, idx, ord]) => { const a = asMatrix(m).map((r) => [...r]); const k = idx === undefined ? 1 : num(idx); const o = ord === undefined ? 1 : num(ord); if (isError(k)) return k; if (isError(o)) return o; return a.sort((x, y) => compare(x[k - 1], y[k - 1]) * (o < 0 ? -1 : 1)); },
  }),
  F({
    en: "FILTER", es: "FILTRAR", cat: "Búsqueda", min: 2, max: 3, sig: "FILTRAR(matriz; incluir; [si_vacío])", desc: "Filas que cumplen una condición (se desborda).",
    fn: ([m, inc, empty]) => { const a = asMatrix(m); const flags = all(inc); const out = a.filter((_, i) => { const t = toBool(flags[i] ?? false); return !isError(t) && t; }); return out.length ? out : empty === undefined ? err("#VALUE!", "FILTRAR no encontró filas") : empty; },
  }),
  F({
    en: "UNIQUE", es: "UNICOS", cat: "Búsqueda", min: 1, max: 1, sig: "UNICOS(matriz)", desc: "Valores únicos (se desborda).",
    fn: ([m]) => { const a = asMatrix(m); const seen = new Set<string>(); return a.filter((r) => { const k = JSON.stringify(r.map((v) => (typeof v === "string" ? v.toLowerCase() : v))); if (seen.has(k)) return false; seen.add(k); return true; }); },
  }),
  F({
    en: "SEQUENCE", es: "SECUENCIA", cat: "Búsqueda", min: 1, max: 4, sig: "SECUENCIA(filas; [columnas]; [inicio]; [incremento])", desc: "Matriz de números consecutivos (se desborda).",
    fn: ([r, c, s, st]) => { const rows = num(r); const cols = c === undefined ? 1 : num(c); const start = s === undefined ? 1 : num(s); const step = st === undefined ? 1 : num(st); for (const e of [rows, cols, start, step]) if (isError(e)) return e; if ((rows as number) < 1 || (cols as number) < 1 || (rows as number) * (cols as number) > 10000) return err("#VALUE!"); return Array.from({ length: rows as number }, (_, i) => Array.from({ length: cols as number }, (_, j) => (start as number) + (i * (cols as number) + j) * (step as number))); },
  }),

  // ---- Fecha y hora ----
  F({ en: "TODAY", es: "HOY", cat: "Fecha", max: 0, sig: "HOY()", desc: "Fecha de hoy.", fn: () => Math.floor(jsDateToSerial(new Date())) }),
  F({ en: "NOW", es: "AHORA", cat: "Fecha", max: 0, sig: "AHORA()", desc: "Fecha y hora actuales.", fn: () => jsDateToSerial(new Date()) }),
  F({ en: "DATE", es: "FECHA", cat: "Fecha", min: 3, max: 3, sig: "FECHA(año; mes; día)", desc: "Construye una fecha.", fn: ([y, m, d]) => { const a = num(y); const b = num(m); const c = num(d); for (const e of [a, b, c]) if (isError(e)) return e; let yy = Math.trunc(a as number); if (yy < 1900) yy += 1900; return dateToSerial(yy, Math.trunc(b as number), Math.trunc(c as number)); } }),
  F({ en: "YEAR", es: "AÑO", cat: "Fecha", min: 1, max: 1, sig: "AÑO(fecha)", desc: "Año de una fecha.", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.y; } }),
  F({ en: "MONTH", es: "MES", cat: "Fecha", min: 1, max: 1, sig: "MES(fecha)", desc: "Mes (1–12).", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.m; } }),
  F({ en: "DAY", es: "DIA", cat: "Fecha", min: 1, max: 1, sig: "DIA(fecha)", desc: "Día del mes.", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.d; } }),
  F({ en: "HOUR", es: "HORA", cat: "Fecha", min: 1, max: 1, sig: "HORA(hora)", desc: "Hora (0–23).", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.h; } }),
  F({ en: "MINUTE", es: "MINUTO", cat: "Fecha", min: 1, max: 1, sig: "MINUTO(hora)", desc: "Minuto (0–59).", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.min; } }),
  F({ en: "SECOND", es: "SEGUNDO", cat: "Fecha", min: 1, max: 1, sig: "SEGUNDO(hora)", desc: "Segundo (0–59).", fn: ([d]) => { const p = dateParts(d); return isError(p) ? p : p.s; } }),
  F({
    en: "WEEKDAY", es: "DIASEM", cat: "Fecha", min: 1, max: 2, sig: "DIASEM(fecha; [tipo])", desc: "Día de la semana (tipo 1: domingo = 1; tipo 2: lunes = 1).",
    fn: ([d, t]) => { const n = num(d); const k = t === undefined ? 1 : num(t); if (isError(n)) return n; if (isError(k)) return k; const w = weekday(n); return k === 2 ? ((w + 5) % 7) + 1 : k === 3 ? (w + 5) % 7 : w; },
  }),
  F({ en: "WEEKNUM", es: "NUM.DE.SEMANA", cat: "Fecha", min: 1, max: 2, sig: "NUM.DE.SEMANA(fecha; [tipo])", desc: "Número de semana del año.", fn: ([d]) => { const p = dateParts(d); if (isError(p)) return p; const n = num(d) as number; const jan1 = dateToSerial(p.y, 1, 1); return Math.floor((n - jan1 + weekday(jan1) - 1) / 7) + 1; } }),
  F({
    en: "DATEDIF", es: "SIFECHA", cat: "Fecha", min: 3, max: 3, sig: 'SIFECHA(fecha_inicial; fecha_final; unidad)  unidad: "Y" "M" "D" "YM" "MD" "YD"', desc: "Diferencia entre fechas.",
    fn: ([a, b, u]) => {
      const s = num(a); const e = num(b); const unit = txt(u);
      for (const x of [s, e, unit]) if (isError(x)) return x;
      if ((s as number) > (e as number)) return err("#NUM!");
      const A = serialToDate(s as number); const B = serialToDate(e as number);
      let months = (B.y - A.y) * 12 + (B.m - A.m);
      if (B.d < A.d) months--;
      switch ((unit as string).toUpperCase()) {
        case "Y": return Math.floor(months / 12);
        case "M": return months;
        case "D": return Math.floor(e as number) - Math.floor(s as number);
        case "YM": return months % 12;
        case "MD": return B.d >= A.d ? B.d - A.d : B.d + (new Date(Date.UTC(B.y, B.m - 1, 0)).getUTCDate() - A.d);
        case "YD": { const same = dateToSerial(B.y, A.m, A.d); return Math.floor(e as number) - (same <= (e as number) ? same : dateToSerial(B.y - 1, A.m, A.d)); }
      }
      return err("#NUM!");
    },
  }),
  F({ en: "EDATE", es: "FECHA.MES", cat: "Fecha", min: 2, max: 2, sig: "FECHA.MES(fecha_inicial; meses)", desc: "Fecha desplazada un número de meses.", fn: ([d, m]) => { const p = dateParts(d); const k = num(m); if (isError(p)) return p; if (isError(k)) return k; const last = new Date(Date.UTC(p.y, p.m - 1 + k + 1, 0)).getUTCDate(); return dateToSerial(p.y, p.m + Math.trunc(k), Math.min(p.d, last)); } }),
  F({ en: "EOMONTH", es: "FIN.MES", cat: "Fecha", min: 2, max: 2, sig: "FIN.MES(fecha_inicial; meses)", desc: "Último día del mes desplazado.", fn: ([d, m]) => { const p = dateParts(d); const k = num(m); if (isError(p)) return p; if (isError(k)) return k; return dateToSerial(p.y, p.m + Math.trunc(k) + 1, 0); } }),
  F({ en: "DAYS", es: "DIAS", cat: "Fecha", min: 2, max: 2, sig: "DIAS(fecha_final; fecha_inicial)", desc: "Días entre dos fechas.", fn: ([e, s]) => { const a = num(e); const b = num(s); if (isError(a)) return a; if (isError(b)) return b; return Math.floor(a) - Math.floor(b); } }),
  F({
    en: "NETWORKDAYS", es: "DIAS.LAB", cat: "Fecha", min: 2, max: 3, sig: "DIAS.LAB(fecha_inicial; fecha_final; [festivos])", desc: "Días laborables (lunes a viernes) entre dos fechas.",
    fn: ([s, e, h]) => { const a = num(s); const b = num(e); if (isError(a)) return a; if (isError(b)) return b; const hol = new Set(h === undefined ? [] : all(h).filter((x): x is number => typeof x === "number").map(Math.floor)); const [lo, hi, sign] = a <= b ? [a, b, 1] : [b, a, -1]; let n = 0; for (let d = Math.floor(lo); d <= Math.floor(hi); d++) { const w = weekday(d); if (w !== 1 && w !== 7 && !hol.has(d)) n++; } return n * sign; },
  }),
  F({
    en: "WORKDAY", es: "DIA.LAB", cat: "Fecha", min: 2, max: 3, sig: "DIA.LAB(fecha_inicial; días; [festivos])", desc: "Fecha tras sumar días laborables.",
    fn: ([s, n, h]) => { const a = num(s); const k = num(n); if (isError(a)) return a; if (isError(k)) return k; const hol = new Set(h === undefined ? [] : all(h).filter((x): x is number => typeof x === "number").map(Math.floor)); let d = Math.floor(a); let left = Math.abs(Math.trunc(k)); const step = k >= 0 ? 1 : -1; while (left > 0) { d += step; const w = weekday(d); if (w !== 1 && w !== 7 && !hol.has(d)) left--; } return d; },
  }),

  // ---- Información ----
  F({ en: "ISBLANK", es: "ESBLANCO", cat: "Información", min: 1, max: 1, sig: "ESBLANCO(valor)", desc: "VERDADERO si está vacío.", fn: ([v]) => scalar(v) === null }),
  F({ en: "ISNUMBER", es: "ESNUMERO", cat: "Información", min: 1, max: 1, sig: "ESNUMERO(valor)", desc: "VERDADERO si es un número.", fn: ([v]) => typeof scalar(v) === "number" }),
  F({ en: "ISTEXT", es: "ESTEXTO", cat: "Información", min: 1, max: 1, sig: "ESTEXTO(valor)", desc: "VERDADERO si es texto.", fn: ([v]) => typeof scalar(v) === "string" }),
  F({ en: "ISLOGICAL", es: "ESLOGICO", cat: "Información", min: 1, max: 1, sig: "ESLOGICO(valor)", desc: "VERDADERO si es un valor lógico.", fn: ([v]) => typeof scalar(v) === "boolean" }),
  F({ en: "ISERROR", es: "ESERROR", cat: "Información", min: 1, max: 1, sig: "ESERROR(valor)", desc: "VERDADERO si es un error.", lazy: ([v], ctx) => isError(scalar(ctx.eval(v))) }),
  F({ en: "ISNA", es: "ESNOD", cat: "Información", min: 1, max: 1, sig: "ESNOD(valor)", desc: "VERDADERO si es #N/D.", lazy: ([v], ctx) => { const s = scalar(ctx.eval(v)); return isError(s) && s.code === "#N/A"; } }),
  F({ en: "NA", es: "NOD", cat: "Información", max: 0, sig: "NOD()", desc: "Devuelve el error #N/D.", fn: () => err("#N/A") }),

  // ---- Finanzas ----
  F({
    en: "PMT", es: "PAGO", cat: "Finanzas", min: 3, max: 5, sig: "PAGO(tasa; nper; va; [vf]; [tipo])", desc: "Pago periódico de un préstamo.",
    fn: ([r, n, pv, fv, t]) => { const rate = num(r); const np = num(n); const p = num(pv); const f = fv === undefined ? 0 : num(fv); const type = t === undefined ? 0 : num(t); for (const e of [rate, np, p, f, type]) if (isError(e)) return e; const [R, N, P, FV, T] = [rate, np, p, f, type] as number[]; if (R === 0) return -(P + FV) / N; const q = (1 + R) ** N; return -(R * (P * q + FV)) / ((1 + R * T) * (q - 1)); },
  }),
  F({
    en: "FV", es: "VF", cat: "Finanzas", min: 3, max: 5, sig: "VF(tasa; nper; pago; [va]; [tipo])", desc: "Valor futuro de una inversión.",
    fn: ([r, n, pmt, pv, t]) => { const v = [num(r), num(n), num(pmt), pv === undefined ? 0 : num(pv), t === undefined ? 0 : num(t)]; for (const e of v) if (isError(e)) return e; const [R, N, PMT, PV, T] = v as number[]; if (R === 0) return -(PV + PMT * N); const q = (1 + R) ** N; return -(PV * q + (PMT * (1 + R * T) * (q - 1)) / R); },
  }),
  F({
    en: "PV", es: "VA", cat: "Finanzas", min: 3, max: 5, sig: "VA(tasa; nper; pago; [vf]; [tipo])", desc: "Valor actual de una inversión.",
    fn: ([r, n, pmt, fv, t]) => { const v = [num(r), num(n), num(pmt), fv === undefined ? 0 : num(fv), t === undefined ? 0 : num(t)]; for (const e of v) if (isError(e)) return e; const [R, N, PMT, FV, T] = v as number[]; if (R === 0) return -(FV + PMT * N); const q = (1 + R) ** N; return -(FV + (PMT * (1 + R * T) * (q - 1)) / R) / q; },
  }),
  F({ en: "NPV", es: "VNA", cat: "Finanzas", min: 2, sig: "VNA(tasa; valor1; [valor2]; …)", desc: "Valor neto actual de flujos periódicos.", fn: ([r, ...rest]) => { const rate = num(r); if (isError(rate)) return rate; const n = numbers(rest); return isError(n) ? n : npv(rate, n); } }),
  F({ en: "IRR", es: "TIR", cat: "Finanzas", min: 1, max: 2, sig: "TIR(valores; [estimar])", desc: "Tasa interna de retorno.", fn: ([v, g]) => { const n = numbers([v]); const guess = g === undefined ? 0.1 : num(g); if (isError(n)) return n; if (isError(guess)) return guess; return solve((x) => n.reduce((s, f, i) => s + f / (1 + x) ** i, 0), guess); } }),
  F({
    en: "NPER", es: "NPER", cat: "Finanzas", min: 3, max: 5, sig: "NPER(tasa; pago; va; [vf]; [tipo])", desc: "Número de periodos de una inversión.",
    fn: ([r, pmt, pv, fv, t]) => { const v = [num(r), num(pmt), num(pv), fv === undefined ? 0 : num(fv), t === undefined ? 0 : num(t)]; for (const e of v) if (isError(e)) return e; const [R, PMT, PV, FV, T] = v as number[]; if (R === 0) return -(PV + FV) / PMT; const z = PMT * (1 + R * T); const x = (z - FV * R) / (z + PV * R); return x <= 0 ? err("#NUM!") : Math.log(x) / Math.log(1 + R); },
  }),
  F({
    en: "RATE", es: "TASA", cat: "Finanzas", min: 3, max: 6, sig: "TASA(nper; pago; va; [vf]; [tipo]; [estimar])", desc: "Tasa de interés por periodo.",
    fn: ([n, pmt, pv, fv, t, g]) => { const v = [num(n), num(pmt), num(pv), fv === undefined ? 0 : num(fv), t === undefined ? 0 : num(t), g === undefined ? 0.1 : num(g)]; for (const e of v) if (isError(e)) return e; const [N, PMT, PV, FV, T, G] = v as number[]; return solve((R) => (R === 0 ? PV + PMT * N + FV : PV * (1 + R) ** N + (PMT * (1 + R * T) * ((1 + R) ** N - 1)) / R + FV), G); },
  }),
];

// Índice por nombre (inglés y español; también sin tildes: AÑO = ANO).
const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const FN_INDEX = new Map<string, FnDef>();
for (const f of FUNCTIONS) {
  for (const n of [f.en, f.es, strip(f.es)]) FN_INDEX.set(n.toUpperCase(), f);
}
// Nombres antiguos o alternativos.
for (const [alias, target] of [["STDEVA", "STDEV"], ["MODE.SNGL", "MODE"], ["MODA.UNO", "MODE"], ["RANK.EQ", "RANK"], ["JERARQUIA.EQV", "RANK"], ["PERCENTILE.INC", "PERCENTILE"], ["PERCENTIL.INC", "PERCENTILE"], ["QUARTILE.INC", "QUARTILE"], ["CUARTIL.INC", "QUARTILE"], ["FORECAST.LINEAR", "FORECAST"], ["PRONOSTICO.LINEAL", "FORECAST"], ["CEILING.MATH", "CEILING"], ["FLOOR.MATH", "FLOOR"]] as const) {
  const f = FN_INDEX.get(target);
  if (f) FN_INDEX.set(alias, f);
}

export function findFunction(name: string): FnDef | undefined {
  return FN_INDEX.get(name.toUpperCase()) ?? FN_INDEX.get(strip(name.toUpperCase()));
}

// ---------------------------------------------------------------------------
// TEXTO(valor; formato): subconjunto de los códigos de formato de Excel
// ---------------------------------------------------------------------------

function formatWithPattern(v: Scalar, pattern: string): string {
  if (typeof v !== "number") return String(toText(v));
  const p = pattern.toLowerCase();
  if (/[dmya]/.test(p) && !/0/.test(p)) {
    const d = serialToDate(v);
    return pattern
      .replace(/aaaa|yyyy/gi, String(d.y))
      .replace(/aa|yy/gi, String(d.y).slice(-2))
      .replace(/mmmm/gi, new Date(Date.UTC(2000, d.m - 1, 1)).toLocaleDateString("es", { month: "long", timeZone: "UTC" }))
      .replace(/mmm/gi, new Date(Date.UTC(2000, d.m - 1, 1)).toLocaleDateString("es", { month: "short", timeZone: "UTC" }).replace(".", ""))
      .replace(/mm/gi, String(d.m).padStart(2, "0"))
      .replace(/dddd/gi, WEEK_ES[weekday(v) - 1])
      .replace(/dd/gi, String(d.d).padStart(2, "0"))
      .replace(/hh/gi, String(d.h).padStart(2, "0"));
  }
  const pct = pattern.includes("%");
  const x = pct ? v * 100 : v;
  const decPart = /[.,](0+)/.exec(pattern);
  const decimals = decPart ? decPart[1].length : 0;
  const grouping = /#[.,]##0|0[.,]000/.test(pattern) && pattern.replace(/[.,]0+$/, "").includes(pattern.includes(",") && pattern.includes(".") ? (pattern.indexOf(",") < pattern.indexOf(".") ? "," : ".") : "#,");
  const s = x.toLocaleString("es", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouping });
  const prefix = pattern.match(/^[^0#]*/)?.[0].replace(/["\\]/g, "") ?? "";
  const suffix = pattern.match(/[^0#%.,]*$/)?.[0].replace(/["\\]/g, "") ?? "";
  return prefix + s + (pct ? "%" : "") + suffix;
}

export { generalNumber };
