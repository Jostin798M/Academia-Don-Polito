// Valores del motor: número, texto, lógico, error y vacío, con las reglas de
// coerción de Excel (docs/HOJA-DE-CALCULO.md §1.3).

export type ErrorCode = "#DIV/0!" | "#N/A" | "#NAME?" | "#REF!" | "#VALUE!" | "#NUM!" | "#SPILL!" | "#CIRC!" | "#NULL!";

export class SheetError {
  constructor(public code: ErrorCode, public detail?: string) {}
}

export type Scalar = number | string | boolean | null | SheetError;
/** Matriz 2D (filas × columnas): resultado de un rango o de una función matricial. */
export type Matrix = Scalar[][];
export type Value = Scalar | Matrix;

export const isMatrix = (v: Value): v is Matrix => Array.isArray(v);
export const isError = (v: unknown): v is SheetError => v instanceof SheetError;
export const err = (code: ErrorCode, detail?: string) => new SheetError(code, detail);

/** Nombres de error tal como los muestra el Excel en español. */
export const ERROR_ES: Record<ErrorCode, string> = {
  "#DIV/0!": "#¡DIV/0!",
  "#N/A": "#N/D",
  "#NAME?": "#¿NOMBRE?",
  "#REF!": "#¡REF!",
  "#VALUE!": "#¡VALOR!",
  "#NUM!": "#¡NUM!",
  "#SPILL!": "#¡DESBORDAMIENTO!",
  "#CIRC!": "#¡CIRC!",
  "#NULL!": "#¡NULO!",
};
const ERROR_ALIASES: Record<string, ErrorCode> = Object.fromEntries(
  (Object.entries(ERROR_ES) as [ErrorCode, string][]).flatMap(([en, es]) => [
    [en, en],
    [es, en],
  ]),
);
export const parseErrorLiteral = (s: string): ErrorCode | null => ERROR_ALIASES[s.toUpperCase()] ?? null;

/** Primer valor de una matriz (intersección implícita simplificada). */
export function scalar(v: Value): Scalar {
  if (!isMatrix(v)) return v;
  return v[0]?.[0] ?? null;
}

/** Texto numérico admitido por Excel: "3", "-1,5", "1.5", "12%", "1e3". */
export function parseNumberText(s: string): number | null {
  const t = s.trim().replace(/\s/g, "");
  if (!t) return null;
  const pct = t.endsWith("%");
  const body = pct ? t.slice(0, -1) : t;
  let norm = body;
  // "1.234,56" (miles con punto) → 1234.56 ; "1,5" → 1.5
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(body)) norm = body.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d+,\d+$/.test(body)) norm = body.replace(",", ".");
  else if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(body)) return null;
  const n = Number(norm);
  if (!Number.isFinite(n)) return null;
  return pct ? n / 100 : n;
}

export function toNumber(v: Scalar): number | SheetError {
  if (isError(v)) return v;
  if (v === null) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = parseNumberText(v);
  if (n !== null) return n;
  const d = parseDateText(v);
  if (d !== null) return d;
  return err("#VALUE!", `«${v}» no es un número`);
}

export function toText(v: Scalar): string | SheetError {
  if (isError(v)) return v;
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "VERDADERO" : "FALSO";
  if (typeof v === "number") return generalNumber(v);
  return v;
}

export function toBool(v: Scalar): boolean | SheetError {
  if (isError(v)) return v;
  if (v === null) return false;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  const u = v.toUpperCase();
  if (u === "VERDADERO" || u === "TRUE") return true;
  if (u === "FALSO" || u === "FALSE") return false;
  return err("#VALUE!");
}

/** Representación "General" de Excel: hasta 11 cifras significativas. */
export function generalNumber(n: number): string {
  if (!Number.isFinite(n)) return "#¡NUM!";
  if (Number.isInteger(n) && Math.abs(n) < 1e11) return String(n);
  const abs = Math.abs(n);
  if (abs !== 0 && (abs >= 1e11 || abs < 1e-9)) return n.toExponential(5).replace(/\.?0+e/, "E").replace("e", "E");
  return String(Number(n.toPrecision(11)));
}

/** Comparación al estilo Excel: textos sin distinguir mayúsculas; número < texto < lógico. */
export function compare(a: Scalar, b: Scalar): number {
  const rank = (v: Scalar) => (typeof v === "number" || v === null ? 0 : typeof v === "string" ? 1 : 2);
  const ea = a === null ? (typeof b === "string" ? "" : 0) : a;
  const eb = b === null ? (typeof a === "string" ? "" : 0) : b;
  const ra = rank(ea as Scalar);
  const rb = rank(eb as Scalar);
  if (ra !== rb) return ra - rb;
  if (typeof ea === "number" && typeof eb === "number") return ea - eb;
  if (typeof ea === "string" && typeof eb === "string") return ea.localeCompare(eb, "es", { sensitivity: "base" });
  return Number(ea) - Number(eb);
}

// ---------------------------------------------------------------------------
// Fechas: sistema 1900 con el 29-feb-1900 ficticio (compatibilidad con Lotus)
// ---------------------------------------------------------------------------

const MS_DAY = 86_400_000;
const EPOCH = Date.UTC(1899, 11, 30); // serie 0 en el cálculo a partir del 1-mar-1900

export function dateToSerial(y: number, m: number, d: number): number {
  // Date.UTC normaliza meses y días fuera de rango, como FECHA() en Excel.
  const t = Date.UTC(y, m - 1, d);
  let serial = Math.round((t - EPOCH) / MS_DAY);
  // Antes del 1-mar-1900 Excel no cuenta el 29-feb inexistente.
  if (serial <= 60) serial -= 1;
  return serial;
}

export function serialToDate(serial: number): { y: number; m: number; d: number; h: number; min: number; s: number } {
  const whole = Math.floor(serial);
  const frac = serial - whole;
  let y: number, m: number, d: number;
  if (whole === 60) {
    [y, m, d] = [1900, 2, 29];
  } else {
    const adj = whole < 60 ? whole + 1 : whole;
    const dt = new Date(EPOCH + adj * MS_DAY);
    [y, m, d] = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()];
  }
  const secs = Math.round(frac * 86400);
  return { y, m, d, h: Math.floor(secs / 3600), min: Math.floor((secs % 3600) / 60), s: secs % 60 };
}

export function jsDateToSerial(dt: Date): number {
  const day = dateToSerial(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
  return day + (dt.getHours() * 3600 + dt.getMinutes() * 60 + dt.getSeconds()) / 86400;
}

/** Fechas escritas: 31/12/2026, 31-12-2026, 2026-12-31 (+ hora opcional). */
export function parseDateText(s: string): number | null {
  const t = s.trim();
  let m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
  let y: number, mo: number, d: number;
  if (m) {
    d = +m[1];
    mo = +m[2];
    y = +m[3];
    if (y < 100) y += y < 30 ? 2000 : 1900;
  } else {
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(t);
    if (!m) return null;
    y = +m[1];
    mo = +m[2];
    d = +m[3];
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const time = m[4] ? (+m[4] * 3600 + +m[5] * 60 + (m[6] ? +m[6] : 0)) / 86400 : 0;
  return dateToSerial(y, mo, d) + time;
}
