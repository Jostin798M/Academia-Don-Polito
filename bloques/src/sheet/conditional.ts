// Formato condicional al estilo de Excel: reglas sobre rangos, en orden de prioridad,
// con «detener si es verdadero». Escalas de color secuenciales (un tono) o divergentes
// (dos tonos y gris en el centro) e iconos que se distinguen por forma, no solo por color.

import { addr, parseRange } from "./address";
import { literalValue, type Computed, type SheetEngine } from "./engine";
import { shiftFormula } from "./parser";
import { compare, isError, isMatrix, jsDateToSerial, toBool, type Scalar } from "./values";

export interface CFStyle {
  bg?: string; // nombre de color de Bloques
  color?: string;
  b?: boolean;
  i?: boolean;
  s?: boolean;
}

export type CFCellOp = "gt" | "gte" | "lt" | "lte" | "eq" | "neq" | "between" | "notBetween";
export type CFTextOp = "contains" | "notContains" | "begins" | "ends";
export type CFDatePeriod = "yesterday" | "today" | "tomorrow" | "last7" | "thisWeek" | "lastWeek" | "nextWeek" | "thisMonth" | "lastMonth" | "nextMonth" | "past" | "future";
export type CFScale = "blue" | "green" | "orange" | "diverging";
export type CFIconSet = "arrows" | "signs" | "stars" | "quarters";

export type CFRule = {
  id: string;
  range: string;
  stopIfTrue?: boolean;
  style?: CFStyle;
} & (
  | { type: "cell"; op: CFCellOp; v1: string; v2?: string }
  | { type: "text"; op: CFTextOp; text: string }
  | { type: "date"; period: CFDatePeriod }
  | { type: "dup"; mode: "duplicate" | "unique" }
  | { type: "top"; bottom?: boolean; n: number; percent?: boolean }
  | { type: "average"; mode: "above" | "below" | "aboveEq" | "belowEq" }
  | { type: "blank"; mode: "blank" | "notBlank" | "error" | "noError" }
  | { type: "formula"; formula: string }
  | { type: "bar"; color?: "blue" | "green" | "orange" | "violet" }
  | { type: "scale"; scale: CFScale }
  | { type: "icons"; set: CFIconSet; reverse?: boolean; iconOnly?: boolean }
);

export interface CFIcon {
  glyph: string;
  color: string;
  label: string;
}

export interface CFResult {
  style?: CFStyle;
  /** Barra de datos: inicio y fin en fracción del ancho de la celda. */
  bar?: { start: number; end: number; color: string };
  /** Escala de color: relleno y tinta legible encima. */
  fill?: string;
  ink?: string;
  icon?: CFIcon;
  iconOnly?: boolean;
}

// ---------------------------------------------------------------------------
// Colores (paleta de la guía de visualización; claro y oscuro)
// ---------------------------------------------------------------------------

const BAR = {
  light: { blue: "#86b6ef", green: "#7fd0b0", orange: "#f3a77f", violet: "#a99cf0", negative: "#ef8f8e" },
  dark: { blue: "#256abf", green: "#167a58", orange: "#a8461e", violet: "#5e52b8", negative: "#a83f3e" },
};

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (c: RGB) => "#" + c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");
const lin = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
function mix(a: RGB, b: RGB, t: number): RGB {
  // Interpolación en luz lineal: evita el tramo central apagado de la mezcla en sRGB.
  const f = (x: number, y: number) => {
    const v = lin(x) + (lin(y) - lin(x)) * t;
    return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  };
  return [f(a[0], b[0]), f(a[1], b[1]), f(a[2], b[2])];
}

/** Paradas de cada escala: secuenciales de un tono; divergente rojo–gris–azul. */
const SCALES: Record<"light" | "dark", Record<CFScale, string[]>> = {
  light: {
    blue: ["#e3effd", "#2a78d6"],
    green: ["#e0f5ec", "#13895e"],
    orange: ["#fdebe1", "#c9531f"],
    diverging: ["#d9504f", "#f0efec", "#2a78d6"],
  },
  dark: {
    blue: ["#1d2a3a", "#4b95ea"],
    green: ["#16302a", "#2bb381"],
    orange: ["#3a2419", "#e57440"],
    diverging: ["#c9474a", "#383835", "#3987e5"],
  },
};

export const SCALE_LABEL: Record<CFScale, string> = {
  blue: "Azul (de menor a mayor)",
  green: "Verde (de menor a mayor)",
  orange: "Naranja (de menor a mayor)",
  diverging: "Divergente rojo · gris · azul",
};

export function scaleGradient(scale: CFScale, theme: "light" | "dark"): string {
  return `linear-gradient(90deg, ${SCALES[theme][scale].join(", ")})`;
}

const STATUS = { good: "#0ca30c", warning: "#e09a00", critical: "#d03b3b", neutral: "#898781" };

/** Conjuntos de iconos de mayor a menor. Cada nivel tiene una forma distinta. */
export const ICON_SETS: Record<CFIconSet, { label: string; icons: CFIcon[] }> = {
  arrows: {
    label: "Flechas",
    icons: [
      { glyph: "▲", color: STATUS.good, label: "alto" },
      { glyph: "▶", color: STATUS.neutral, label: "medio" },
      { glyph: "▼", color: STATUS.critical, label: "bajo" },
    ],
  },
  signs: {
    label: "Señales",
    icons: [
      { glyph: "●", color: STATUS.good, label: "alto" },
      { glyph: "▲", color: STATUS.warning, label: "medio" },
      { glyph: "◆", color: STATUS.critical, label: "bajo" },
    ],
  },
  stars: {
    label: "Estrellas",
    icons: [
      { glyph: "★★★", color: STATUS.warning, label: "3 de 3" },
      { glyph: "★★☆", color: STATUS.warning, label: "2 de 3" },
      { glyph: "★☆☆", color: STATUS.warning, label: "1 de 3" },
    ],
  },
  quarters: {
    label: "Cuartos",
    icons: [
      { glyph: "●", color: STATUS.neutral, label: "100 %" },
      { glyph: "◕", color: STATUS.neutral, label: "75 %" },
      { glyph: "◑", color: STATUS.neutral, label: "50 %" },
      { glyph: "◔", color: STATUS.neutral, label: "25 %" },
      { glyph: "○", color: STATUS.neutral, label: "0 %" },
    ],
  },
};

export const STYLE_PRESETS: { label: string; style: CFStyle }[] = [
  { label: "Relleno rojo claro con texto rojo oscuro", style: { bg: "red", color: "red" } },
  { label: "Relleno amarillo con texto marrón", style: { bg: "yellow", color: "brown" } },
  { label: "Relleno verde con texto verde oscuro", style: { bg: "green", color: "green" } },
  { label: "Relleno azul claro", style: { bg: "blue" } },
  { label: "Texto rojo", style: { color: "red" } },
  { label: "Negrita", style: { b: true } },
];

// ---------------------------------------------------------------------------
// Evaluación
// ---------------------------------------------------------------------------

function dateMatch(serial: number, period: CFDatePeriod): boolean {
  const today = Math.floor(jsDateToSerial(new Date()));
  const d = Math.floor(serial);
  // Semana de lunes a domingo (convención española).
  const dow = (((today - 2) % 7) + 7) % 7; // 0 = lunes (la serie 2 fue lunes)
  const weekStart = today - dow;
  const now = new Date();
  const monthStart = (offset: number) => Math.floor(jsDateToSerial(new Date(now.getFullYear(), now.getMonth() + offset, 1)));
  switch (period) {
    case "yesterday":
      return d === today - 1;
    case "today":
      return d === today;
    case "tomorrow":
      return d === today + 1;
    case "last7":
      return d > today - 7 && d <= today;
    case "thisWeek":
      return d >= weekStart && d < weekStart + 7;
    case "lastWeek":
      return d >= weekStart - 7 && d < weekStart;
    case "nextWeek":
      return d >= weekStart + 7 && d < weekStart + 14;
    case "thisMonth":
      return d >= monthStart(0) && d < monthStart(1);
    case "lastMonth":
      return d >= monthStart(-1) && d < monthStart(0);
    case "nextMonth":
      return d >= monthStart(1) && d < monthStart(2);
    case "past":
      return d < today;
    case "future":
      return d > today;
  }
}

const norm = (v: Scalar) => (typeof v === "string" ? v.trim().toLocaleLowerCase("es") : v);

export function computeConditional(cf: CFRule[] | undefined, computed: Map<string, Computed>, engine: SheetEngine, theme: "light" | "dark"): Map<string, CFResult> {
  const out = new Map<string, CFResult>();
  if (!cf?.length) return out;
  const stopped = new Set<string>();
  const valueOf = (k: string): Scalar => computed.get(k)?.value ?? null;

  for (const rule of cf) {
    const range = parseRange(rule.range);
    if (!range) continue;
    const keys: { k: string; r: number; c: number }[] = [];
    for (let r = range.start.row; r <= range.end.row; r++) for (let c = range.start.col; c <= range.end.col; c++) keys.push({ k: addr(r, c), r, c });
    const nums = keys.map(({ k }) => valueOf(k)).filter((v): v is number => typeof v === "number");
    const min = nums.length ? Math.min(...nums) : 0;
    const max = nums.length ? Math.max(...nums) : 0;

    /** Valor de comparación: literal o fórmula relativa a la celda (como en Excel). */
    const operand = (src: string | undefined, r: number, c: number): Scalar => {
      if (src === undefined || src === "") return null;
      if (src.startsWith("=")) {
        const v = engine.evaluateAt(shiftFormula(src, r - range.start.row, c - range.start.col), r, c);
        return isMatrix(v) ? (v[0]?.[0] ?? null) : v;
      }
      return literalValue(src);
    };

    let test: ((v: Scalar, r: number, c: number) => boolean) | null = null;
    switch (rule.type) {
      case "cell":
        test = (v, r, c) => {
          if (v === null || isError(v)) return false;
          const a = operand(rule.v1, r, c);
          const b = operand(rule.v2, r, c);
          if (isError(a) || isError(b)) return false;
          const ca = compare(norm(v), norm(a));
          switch (rule.op) {
            case "gt":
              return ca > 0;
            case "gte":
              return ca >= 0;
            case "lt":
              return ca < 0;
            case "lte":
              return ca <= 0;
            case "eq":
              return ca === 0;
            case "neq":
              return ca !== 0;
            case "between":
            case "notBetween": {
              const [lo, hi] = compare(a, b) <= 0 ? [a, b] : [b, a];
              const inside = compare(v, lo) >= 0 && compare(v, hi) <= 0;
              return rule.op === "between" ? inside : !inside;
            }
          }
          return false;
        };
        break;
      case "text": {
        const t = rule.text.toLocaleLowerCase("es");
        test = (v) => {
          if (v === null || isError(v)) return rule.op === "notContains";
          const s = String(typeof v === "number" ? v : v).toLocaleLowerCase("es");
          return rule.op === "contains" ? s.includes(t) : rule.op === "notContains" ? !s.includes(t) : rule.op === "begins" ? s.startsWith(t) : s.endsWith(t);
        };
        break;
      }
      case "date":
        test = (v) => typeof v === "number" && dateMatch(v, rule.period);
        break;
      case "dup": {
        const counts = new Map<unknown, number>();
        for (const { k } of keys) {
          const v = norm(valueOf(k));
          if (v === null || v === "") continue;
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        test = (v) => {
          const n = norm(v);
          if (n === null || n === "") return false;
          const c = counts.get(n) ?? 0;
          return rule.mode === "duplicate" ? c > 1 : c === 1;
        };
        break;
      }
      case "top": {
        const sorted = [...nums].sort((a, b) => (rule.bottom ? a - b : b - a));
        const n = rule.percent ? Math.max(1, Math.floor((sorted.length * rule.n) / 100)) : rule.n;
        const cut = sorted[Math.min(sorted.length, Math.max(1, n)) - 1];
        test = (v) => typeof v === "number" && cut !== undefined && (rule.bottom ? v <= cut : v >= cut);
        break;
      }
      case "average": {
        const avg = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
        test = (v) => typeof v === "number" && (rule.mode === "above" ? v > avg : rule.mode === "below" ? v < avg : rule.mode === "aboveEq" ? v >= avg : v <= avg);
        break;
      }
      case "blank":
        test = (v) => (rule.mode === "blank" ? v === null || v === "" : rule.mode === "notBlank" ? v !== null && v !== "" : rule.mode === "error" ? isError(v) : !isError(v));
        break;
      case "formula":
        test = (_v, r, c) => {
          const res = operand(rule.formula.startsWith("=") ? rule.formula : "=" + rule.formula, r, c);
          const b = toBool(res);
          return !isError(b) && b;
        };
        break;
    }

    for (const { k, r, c } of keys) {
      if (stopped.has(k)) continue;
      const v = valueOf(k);
      const cur = out.get(k) ?? {};
      if (test) {
        if (!test(v, r, c)) continue;
        // Varias reglas pueden aplicarse a la vez; si chocan, gana la de mayor prioridad.
        cur.style = { ...(rule.style ?? {}), ...(cur.style ?? {}) };
        out.set(k, cur);
        if (rule.stopIfTrue) stopped.add(k);
        continue;
      }
      if (typeof v !== "number") continue;
      if (rule.type === "bar" && !cur.bar) {
        // Eje en el cero si hay negativos; si todo es positivo, la barra parte del 0.
        const lo = Math.min(0, min);
        const hi = Math.max(0, max);
        const span = hi - lo || 1;
        const axis = (0 - lo) / span;
        const pos = (v - lo) / span;
        const colors = BAR[theme];
        cur.bar = { start: Math.min(axis, pos), end: Math.max(axis, pos), color: v < 0 ? colors.negative : colors[rule.color ?? "blue"] };
      } else if (rule.type === "scale" && !cur.fill) {
        const stops = SCALES[theme][rule.scale].map(hex);
        let t = max === min ? 0.5 : (v - min) / (max - min);
        let color: RGB;
        if (stops.length === 3) {
          // Divergente: el punto medio (gris) es la mediana, como en Excel.
          const s = [...nums].sort((a, b) => a - b);
          const mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
          t = v <= mid ? (mid === min ? 0.5 : (0.5 * (v - min)) / (mid - min)) : max === mid ? 0.5 : 0.5 + (0.5 * (v - mid)) / (max - mid);
          color = t <= 0.5 ? mix(stops[0], stops[1], t * 2) : mix(stops[1], stops[2], (t - 0.5) * 2);
        } else color = mix(stops[0], stops[1], t);
        cur.fill = toHex(color);
        cur.ink = luminance(color) > 0.33 ? "#0b0b0b" : "#f7f7f5";
      } else if (rule.type === "icons" && !cur.icon) {
        const set = ICON_SETS[rule.set].icons;
        const t = max === min ? 1 : (v - min) / (max - min);
        // Umbrales por percentiles del rango (Excel: 67 % / 33 % para tres iconos).
        let level = Math.min(set.length - 1, Math.floor((1 - t) * set.length));
        if (t >= 1) level = 0;
        if (rule.reverse) level = set.length - 1 - level;
        cur.icon = set[level];
        cur.iconOnly = !!rule.iconOnly;
      } else continue;
      out.set(k, cur);
    }
  }
  return out;
}

export const RULE_LABEL: Record<CFRule["type"], string> = {
  cell: "Valor de la celda",
  text: "Texto que contiene",
  date: "Fecha",
  dup: "Duplicados o únicos",
  top: "Superiores o inferiores",
  average: "Respecto al promedio",
  blank: "Vacías o con error",
  formula: "Usar una fórmula",
  bar: "Barras de datos",
  scale: "Escala de color",
  icons: "Conjunto de iconos",
};

export const CELL_OP_LABEL: Record<CFCellOp, string> = {
  gt: "mayor que",
  gte: "mayor o igual que",
  lt: "menor que",
  lte: "menor o igual que",
  eq: "igual a",
  neq: "distinto de",
  between: "entre",
  notBetween: "no está entre",
};

export const DATE_LABEL: Record<CFDatePeriod, string> = {
  yesterday: "ayer",
  today: "hoy",
  tomorrow: "mañana",
  last7: "en los últimos 7 días",
  thisWeek: "esta semana",
  lastWeek: "la semana pasada",
  nextWeek: "la semana que viene",
  thisMonth: "este mes",
  lastMonth: "el mes pasado",
  nextMonth: "el mes que viene",
  past: "en el pasado",
  future: "en el futuro",
};

/** Resumen legible de una regla (para la lista del gestor). */
export function describeRule(r: CFRule): string {
  switch (r.type) {
    case "cell":
      return r.op === "between" || r.op === "notBetween" ? `Valor ${CELL_OP_LABEL[r.op]} ${r.v1} y ${r.v2 ?? ""}` : `Valor ${CELL_OP_LABEL[r.op]} ${r.v1}`;
    case "text":
      return `Texto ${{ contains: "contiene", notContains: "no contiene", begins: "empieza por", ends: "termina en" }[r.op]} «${r.text}»`;
    case "date":
      return `Fecha ${DATE_LABEL[r.period]}`;
    case "dup":
      return r.mode === "duplicate" ? "Valores duplicados" : "Valores únicos";
    case "top":
      return `${r.bottom ? "Inferiores" : "Superiores"} ${r.n}${r.percent ? " %" : ""}`;
    case "average":
      return { above: "Por encima del promedio", below: "Por debajo del promedio", aboveEq: "Igual o por encima del promedio", belowEq: "Igual o por debajo del promedio" }[r.mode];
    case "blank":
      return { blank: "Celdas vacías", notBlank: "Celdas no vacías", error: "Celdas con error", noError: "Celdas sin error" }[r.mode];
    case "formula":
      return `Fórmula ${r.formula}`;
    case "bar":
      return "Barras de datos";
    case "scale":
      return `Escala: ${SCALE_LABEL[r.scale]}`;
    case "icons":
      return `Iconos: ${ICON_SETS[r.set].label}`;
  }
}
