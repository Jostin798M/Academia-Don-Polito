// Estadística descriptiva para el bloque «Gráfico estadístico».
//
// Convenciones (las de Excel y R por defecto, para que los resultados coincidan con lo que el
// usuario calcula en otras herramientas):
// - Cuantiles: tipo 7 de Hyndman y Fan (interpolación lineal; CUARTIL.INC de Excel, quantile() de R).
// - Varianza y desviación típica muestrales (n − 1); también las poblacionales.
// - Atípicos según Tukey: leves fuera de [Q1 − 1,5·RIC, Q3 + 1,5·RIC], extremos fuera de 3·RIC.
// - Asimetría y curtosis muestrales ajustadas (COEFICIENTE.ASIMETRIA y CURTOSIS de Excel).

export interface Summary {
  n: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  variance: number;
  sd: number;
  varianceP: number;
  sdP: number;
  cv: number;
  se: number;
  skew: number;
  kurt: number;
  lowerFence: number;
  upperFence: number;
  /** Atípicos leves (entre 1,5 y 3 RIC) y extremos (más de 3 RIC). */
  outliers: number[];
  extremes: number[];
  /** Bigotes: el menor y el mayor dato dentro de las vallas. */
  whiskerLo: number;
  whiskerHi: number;
}

export const sortNum = (v: number[]) => [...v].sort((a, b) => a - b);

/** Cuantil tipo 7 sobre datos ya ordenados. */
export function quantile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN;
  const h = (sorted.length - 1) * p;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}

export function summary(values: number[]): Summary | null {
  const x = sortNum(values.filter(Number.isFinite));
  const n = x.length;
  if (!n) return null;
  const sum = x.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const m2 = x.reduce((a, v) => a + (v - mean) ** 2, 0);
  const variance = n > 1 ? m2 / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  const varianceP = m2 / n;
  const q1 = quantile(x, 0.25);
  const q3 = quantile(x, 0.75);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outliers: number[] = [];
  const extremes: number[] = [];
  for (const v of x) {
    if (v < q1 - 3 * iqr || v > q3 + 3 * iqr) extremes.push(v);
    else if (v < lowerFence || v > upperFence) outliers.push(v);
  }
  const inside = x.filter((v) => v >= lowerFence && v <= upperFence);
  // Moda: los valores más repetidos (ninguna si todos aparecen una vez).
  const counts = new Map<number, number>();
  for (const v of x) counts.set(v, (counts.get(v) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const mode = top > 1 ? [...counts].filter(([, c]) => c === top).map(([v]) => v) : [];
  const skew = n > 2 && sd > 0 ? (n / ((n - 1) * (n - 2))) * x.reduce((a, v) => a + ((v - mean) / sd) ** 3, 0) : NaN;
  const kurt =
    n > 3 && sd > 0
      ? ((n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) * x.reduce((a, v) => a + ((v - mean) / sd) ** 4, 0) - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3))
      : NaN;
  return {
    n,
    sum,
    mean,
    median: quantile(x, 0.5),
    mode,
    min: x[0],
    max: x[n - 1],
    range: x[n - 1] - x[0],
    q1,
    q3,
    iqr,
    variance,
    sd,
    varianceP,
    sdP: Math.sqrt(varianceP),
    cv: mean !== 0 ? sd / Math.abs(mean) : NaN,
    se: n > 0 ? sd / Math.sqrt(n) : NaN,
    skew,
    kurt,
    lowerFence,
    upperFence,
    outliers,
    extremes,
    whiskerLo: inside.length ? inside[0] : x[0],
    whiskerHi: inside.length ? inside[inside.length - 1] : x[n - 1],
  };
}

// ---------------------------------------------------------------------------
// Histograma y tabla de frecuencias
// ---------------------------------------------------------------------------

export type BinRule = "sturges" | "sqrt" | "fd" | "scott" | "manual";

export const BIN_RULES: { rule: BinRule; label: string; hint: string }[] = [
  { rule: "sturges", label: "Sturges", hint: "k = 1 + log₂ n (la más usada en clase)" },
  { rule: "sqrt", label: "Raíz", hint: "k = √n" },
  { rule: "fd", label: "Freedman–Diaconis", hint: "ancho = 2·RIC / ∛n (resiste los atípicos)" },
  { rule: "scott", label: "Scott", hint: "ancho = 3,49·s / ∛n" },
  { rule: "manual", label: "Manual", hint: "número de clases elegido" },
];

/** Redondea un ancho de clase a un número «bonito» (1, 2, 2,5 o 5 por una potencia de 10). */
function niceStep(w: number): number {
  const mag = 10 ** Math.floor(Math.log10(w));
  const n = w / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

export interface Bins {
  edges: number[];
  counts: number[];
  width: number;
}

/** Clases de igual ancho con límites «bonitos»; cada dato cae en [a, b) salvo el último, en [a, b]. */
export function histogramBins(values: number[], rule: BinRule = "sturges", manual = 8): Bins {
  const x = sortNum(values.filter(Number.isFinite));
  const n = x.length;
  if (!n) return { edges: [0, 1], counts: [0], width: 1 };
  const min = x[0];
  const max = x[n - 1];
  if (min === max) return { edges: [min - 0.5, min + 0.5], counts: [n], width: 1 };
  const span = max - min;
  let k: number;
  const s = summary(x)!;
  switch (rule) {
    case "sqrt":
      k = Math.ceil(Math.sqrt(n));
      break;
    case "fd":
      k = s.iqr > 0 ? Math.ceil(span / ((2 * s.iqr) / Math.cbrt(n))) : Math.ceil(1 + Math.log2(n));
      break;
    case "scott":
      k = s.sd > 0 ? Math.ceil(span / ((3.49 * s.sd) / Math.cbrt(n))) : Math.ceil(1 + Math.log2(n));
      break;
    case "manual":
      k = Math.max(1, Math.round(manual));
      break;
    default:
      k = Math.ceil(1 + Math.log2(n));
  }
  k = Math.max(1, Math.min(60, k));
  const width = rule === "manual" ? span / k : niceStep(span / k);
  const start = rule === "manual" ? min : Math.floor(min / width) * width;
  const edges: number[] = [start];
  while (edges[edges.length - 1] < max - 1e-9 * span || edges.length < 2) edges.push(Number((edges[edges.length - 1] + width).toPrecision(12)));
  const counts = new Array(edges.length - 1).fill(0);
  for (const v of x) {
    let i = Math.floor((v - start) / width);
    if (i >= counts.length) i = counts.length - 1;
    if (i < 0) i = 0;
    counts[i]++;
  }
  return { edges, counts, width };
}

export interface FreqRow {
  lo: number;
  hi: number;
  mark: number;
  fi: number;
  Fi: number;
  hi_: number;
  Hi: number;
}

/** Tabla de frecuencias: marca de clase, absoluta (fi), acumulada (Fi), relativa (hi) y relativa acumulada (Hi). */
export function frequencyTable(b: Bins): FreqRow[] {
  const n = b.counts.reduce((a, c) => a + c, 0) || 1;
  let F = 0;
  return b.counts.map((fi, i) => {
    F += fi;
    return { lo: b.edges[i], hi: b.edges[i + 1], mark: (b.edges[i] + b.edges[i + 1]) / 2, fi, Fi: F, hi_: fi / n, Hi: F / n };
  });
}

// ---------------------------------------------------------------------------
// Densidad, normal, Q-Q, regresión, tallo y hojas
// ---------------------------------------------------------------------------

export const normalPdf = (x: number, mu: number, sigma: number) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI));

/** Inversa de la normal estándar (algoritmo de Acklam, error < 1,2·10⁻⁹). */
export function normalInv(p: number): number {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.928510446969, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -normalInv(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Estimación de densidad con núcleo gaussiano y ancho de banda de Silverman. */
export function kde(values: number[], points = 80): { x: number[]; y: number[]; bw: number } {
  const x = sortNum(values.filter(Number.isFinite));
  const s = summary(x);
  if (!s || s.n < 2) return { x: [], y: [], bw: 0 };
  const sigma = Math.min(s.sd, s.iqr / 1.34 || s.sd) || s.sd || 1;
  const bw = 0.9 * sigma * s.n ** -0.2 || 1;
  const lo = s.min - 3 * bw;
  const hi = s.max + 3 * bw;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = lo + ((hi - lo) * i) / (points - 1);
    xs.push(t);
    ys.push(x.reduce((a, v) => a + normalPdf(t, v, bw), 0) / s.n);
  }
  return { x: xs, y: ys, bw };
}

/** Puntos del gráfico Q-Q normal: cuantil teórico (z) frente al dato, con posiciones de Blom. */
export function qqPoints(values: number[]): { z: number; v: number }[] {
  const x = sortNum(values.filter(Number.isFinite));
  const n = x.length;
  return x.map((v, i) => ({ z: normalInv((i + 1 - 0.375) / (n + 0.25)), v }));
}

export interface Regression {
  n: number;
  slope: number;
  intercept: number;
  r: number;
  r2: number;
}

export function regression(xs: number[], ys: number[]): Regression | null {
  const pts = xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p[0], 0) / n;
  const my = pts.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of pts) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const r = syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
  return { n, slope, intercept: my - slope * mx, r, r2: r * r };
}

/** Correlación de Pearson entre dos listas (para el Q-Q: cuanto más cerca de 1, más normal). */
export const correlation = (a: number[], b: number[]) => regression(a, b)?.r ?? NaN;

export interface StemLeaf {
  /** Cada hoja vale `leafUnit`; `key` lo explica con un ejemplo («4 | 2 = 42»). */
  rows: { stem: number; leaves: number[] }[];
  leafUnit: number;
  key: string;
}

/** Diagrama de tallo y hojas: la hoja es la última cifra significativa a la escala elegida. */
export function stemLeaf(values: number[]): StemLeaf {
  const x = sortNum(values.filter(Number.isFinite));
  if (!x.length) return { rows: [], leafUnit: 1, key: "" };
  const span = x[x.length - 1] - x[0] || Math.abs(x[0]) || 1;
  // Que haya entre ~5 y ~15 tallos.
  let leafUnit = 10 ** Math.floor(Math.log10(span / 10));
  if (span / (leafUnit * 10) > 15) leafUnit *= 10;
  const stems = new Map<number, number[]>();
  for (const v of x) {
    const scaled = Math.round(v / leafUnit);
    const stem = Math.trunc(scaled / 10);
    if (!stems.has(stem)) stems.set(stem, []);
    stems.get(stem)!.push(Math.abs(scaled % 10));
  }
  const keys = [...stems.keys()].sort((a, b) => a - b);
  const rows: { stem: number; leaves: number[] }[] = [];
  for (let s = keys[0]; s <= keys[keys.length - 1]; s++) rows.push({ stem: s, leaves: (stems.get(s) ?? []).sort((a, b) => a - b) });
  const ex = rows.find((r) => r.leaves.length) ?? rows[0];
  const exVal = (ex.stem * 10 + (ex.leaves[0] ?? 0)) * leafUnit;
  return { rows, leafUnit, key: `${ex.stem} | ${ex.leaves[0] ?? 0} = ${Number(exVal.toPrecision(10)).toLocaleString("es")}` };
}

/** Número escrito en español o en inglés: «3,5», «1.234,5», «1,234.5», «-2e3». */
export function parseNum(s: string): number {
  const t = s.trim().replace(/\s| /g, "").replace(/%$/, "");
  if (!t) return NaN;
  let u = t;
  if (/,\d+$/.test(t) && (t.match(/,/g)?.length ?? 0) === 1) u = t.replace(/\./g, "").replace(",", "."); // 1.234,5
  else u = t.replace(/,/g, ""); // 1,234.5
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(u) ? Number(u) : NaN;
}
