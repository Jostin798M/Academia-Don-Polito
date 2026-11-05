// Bloque «Gráfico estadístico»: los datos son una tabla (cabeceras + filas de texto) y el tipo
// de gráfico decide cómo se leen sus columnas.

import { parseNum } from "./stats";

export type StatKind = "histogram" | "box" | "violin" | "dot" | "stem" | "qq" | "ogive" | "bar" | "pareto" | "pie" | "scatter" | "line";

export interface StatTable {
  cols: string[];
  rows: string[][];
}

export interface StatOpts {
  /** Histograma y ojiva: regla de clases y número de clases (manual). */
  bins?: "sturges" | "sqrt" | "fd" | "scott" | "manual";
  binCount?: number;
  /** Histograma: curva normal ajustada, líneas de media y mediana. */
  normal?: boolean;
  meanLine?: boolean;
  /** Caja y violín: horizontal, mostrar los datos, la media. */
  horizontal?: boolean;
  points?: boolean;
  showMean?: boolean;
  /** Barras: apiladas y ordenadas de mayor a menor. */
  stacked?: boolean;
  sort?: boolean;
  /** Dispersión: recta de regresión. */
  trend?: boolean;
  /** Ojiva: polígono de frecuencias u ojiva (acumulada). */
  mode?: "polygon" | "ogive";
  /** Mostrar el resumen estadístico y la tabla de frecuencias debajo. */
  summary?: boolean;
  freqTable?: boolean;
}

export interface StatData {
  kind: StatKind;
  title?: string;
  table: StatTable;
  opts: StatOpts;
}

export const STAT_KINDS: { kind: StatKind; label: string; group: "Distribución" | "Categorías" | "Relación"; hint: string; aliases: string[] }[] = [
  { kind: "histogram", label: "Histograma", group: "Distribución", hint: "Cómo se reparten los valores, por clases", aliases: ["histograma", "histogram", "frecuencias", "distribución"] },
  { kind: "box", label: "Diagrama de caja", group: "Distribución", hint: "Mediana, cuartiles y datos atípicos (Tukey)", aliases: ["caja", "bigotes", "boxplot", "box plot", "atípicos", "outliers", "cuartiles"] },
  { kind: "violin", label: "Violín", group: "Distribución", hint: "Forma de la distribución (densidad) con su caja", aliases: ["violín", "violin", "densidad", "kde"] },
  { kind: "dot", label: "Puntos", group: "Distribución", hint: "Cada dato como un punto, por grupos", aliases: ["puntos", "dot plot", "strip", "dispersión unidimensional"] },
  { kind: "stem", label: "Tallo y hojas", group: "Distribución", hint: "Los datos ordenados por su cifra más significativa", aliases: ["tallo", "hojas", "stem", "leaf", "tallo y hojas"] },
  { kind: "qq", label: "Q-Q normal", group: "Distribución", hint: "¿Siguen los datos una distribución normal?", aliases: ["qq", "q-q", "cuantil", "normalidad", "normal"] },
  { kind: "ogive", label: "Polígono y ojiva", group: "Distribución", hint: "Frecuencias por clase o acumuladas", aliases: ["ojiva", "polígono", "acumulada", "frecuencia acumulada", "ogive"] },
  { kind: "bar", label: "Barras", group: "Categorías", hint: "Comparar cantidades entre categorías", aliases: ["barras", "columnas", "bar", "column"] },
  { kind: "pareto", label: "Pareto", group: "Categorías", hint: "Qué pocas causas suman la mayoría (80/20)", aliases: ["pareto", "80/20", "causas"] },
  { kind: "pie", label: "Sectores", group: "Categorías", hint: "Parte de un total (hasta 6 categorías)", aliases: ["sectores", "circular", "tarta", "pastel", "pie", "donut", "anillo"] },
  { kind: "scatter", label: "Dispersión", group: "Relación", hint: "Relación entre dos variables, con recta de regresión", aliases: ["dispersión", "scatter", "correlación", "regresión", "nube de puntos"] },
  { kind: "line", label: "Líneas", group: "Relación", hint: "Evolución a lo largo del tiempo", aliases: ["líneas", "line", "evolución", "serie temporal", "tiempo"] },
];

export const statLabel = (k: StatKind) => STAT_KINDS.find((x) => x.kind === k)?.label ?? k;

const col = (cols: string[], rows: (string | number)[][]): StatTable => ({ cols, rows: rows.map((r) => r.map(String)) });

// Datos de ejemplo de cada tipo (con algún atípico donde tiene sentido).
const SCORES_A = [5.1, 6.3, 7.2, 6.8, 5.9, 7.5, 8.1, 6.6, 7.0, 6.2, 5.5, 7.8, 6.9, 7.3, 6.1, 9.8, 6.7, 7.1, 6.4, 2.1];
const SCORES_B = [6.8, 7.4, 8.2, 7.9, 7.1, 8.5, 8.8, 7.6, 8.0, 7.3, 6.9, 8.4, 7.7, 8.1, 7.2, 8.6, 7.5, 7.8, 8.3, 7.0];
const HEIGHTS = [162, 171, 168, 175, 159, 182, 177, 165, 170, 173, 166, 179, 169, 174, 161, 185, 172, 167, 176, 164, 171, 168, 180, 163, 175, 170, 158, 178, 172, 169];
const zip = (...cols: number[][]) => cols[0].map((_, i) => cols.map((c) => (c[i] === undefined ? "" : String(c[i]).replace(".", ","))));

export const STAT_EXAMPLES: Record<StatKind, StatTable> = {
  histogram: col(["Altura (cm)"], zip(HEIGHTS)),
  box: col(["Grupo A", "Grupo B"], zip(SCORES_A, SCORES_B)),
  violin: col(["Grupo A", "Grupo B"], zip(SCORES_A, SCORES_B)),
  dot: col(["Grupo A", "Grupo B"], zip(SCORES_A, SCORES_B)),
  stem: col(["Edad"], zip([23, 25, 31, 34, 34, 38, 41, 42, 45, 47, 47, 49, 52, 55, 58, 61, 63, 67, 72])),
  qq: col(["Altura (cm)"], zip(HEIGHTS)),
  ogive: col(["Altura (cm)"], zip(HEIGHTS)),
  bar: col(["Mes", "2024", "2025"], [["Ene", 42, 48], ["Feb", 38, 45], ["Mar", 51, 57], ["Abr", 47, 60], ["May", 55, 63]]),
  pareto: col(["Causa", "Incidencias"], [["Retraso del proveedor", 48], ["Error de embalaje", 27], ["Dirección incorrecta", 12], ["Daño en transporte", 8], ["Pago rechazado", 5], ["Otros", 3]]),
  pie: col(["Navegador", "Usuarios"], [["Chrome", 64], ["Safari", 19], ["Edge", 5], ["Firefox", 3], ["Otros", 9]]),
  scatter: col(["Horas de estudio", "Nota"], [[1, 4.2], [2, 5.1], [2.5, 5.6], [3, 6.0], [4, 6.4], [4.5, 7.1], [5, 7.0], [6, 7.9], [6.5, 8.3], [7, 8.1], [8, 9.0], [3.5, 4.0]]),
  line: col(["Año", "Ventas", "Costes"], [[2019, 120, 95], [2020, 98, 90], [2021, 135, 102], [2022, 150, 110], [2023, 168, 118], [2024, 181, 125]]),
};

export const DEFAULT_STAT_OPTS: Record<StatKind, StatOpts> = {
  histogram: { bins: "sturges", binCount: 8, normal: true, meanLine: true, summary: true, freqTable: false },
  box: { showMean: true, points: false, horizontal: false, summary: true },
  violin: { showMean: false, horizontal: false, summary: true },
  dot: { showMean: true, summary: true },
  stem: { summary: true },
  qq: { summary: false },
  ogive: { bins: "sturges", binCount: 8, mode: "ogive", freqTable: true },
  bar: { stacked: false, sort: false },
  pareto: {},
  pie: {},
  scatter: { trend: true, summary: true },
  line: {},
};

export function emptyStat(kind: StatKind): StatData {
  return { kind, table: structuredClone(STAT_EXAMPLES[kind]), opts: { ...DEFAULT_STAT_OPTS[kind] } };
}

// ---------------------------------------------------------------------------
// Lectura de la tabla
// ---------------------------------------------------------------------------

const nonEmpty = (t: StatTable) => t.rows.filter((r) => r.some((c) => c.trim() !== ""));

/** Grupos numéricos: una columna por grupo; las celdas vacías o no numéricas se ignoran. */
export function numericGroups(t: StatTable): { name: string; values: number[]; skipped: number }[] {
  return t.cols
    .map((name, j) => {
      let skipped = 0;
      const values: number[] = [];
      for (const r of nonEmpty(t)) {
        const c = (r[j] ?? "").trim();
        if (!c) continue;
        const v = parseNum(c);
        if (Number.isFinite(v)) values.push(v);
        else skipped++;
      }
      return { name: name.trim() || `Columna ${j + 1}`, values, skipped };
    })
    .filter((g) => g.values.length > 0);
}

/**
 * Categorías: con una columna de nombres y otras numéricas, cada fila es una categoría y cada
 * columna numérica una serie; con solo una columna de texto, se cuentan las repeticiones.
 */
export function categories(t: StatTable): { labels: string[]; series: { name: string; values: number[] }[]; counted: boolean } {
  const rows = nonEmpty(t);
  const numericCols = t.cols.map((_, j) => j > 0 && rows.some((r) => Number.isFinite(parseNum(r[j] ?? ""))));
  if (!numericCols.some(Boolean)) {
    const counts = new Map<string, number>();
    for (const r of rows) {
      const k = (r[0] ?? "").trim();
      if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return { labels: [...counts.keys()], series: [{ name: "Frecuencia", values: [...counts.values()] }], counted: true };
  }
  const labels = rows.map((r, i) => (r[0] ?? "").trim() || `Fila ${i + 1}`);
  const series = t.cols
    .map((name, j) => ({ name: name.trim() || `Serie ${j}`, j }))
    .filter(({ j }) => numericCols[j])
    .map(({ name, j }) => ({ name, values: rows.map((r) => {
      const v = parseNum(r[j] ?? "");
      return Number.isFinite(v) ? v : 0;
    }) }));
  return { labels, series, counted: false };
}

/** Pares (x, y) y, si hay tercera columna, el grupo de cada punto. */
export function pairs(t: StatTable): { xName: string; yName: string; groups: { name: string; x: number[]; y: number[] }[] } {
  const by = new Map<string, { x: number[]; y: number[] }>();
  for (const r of nonEmpty(t)) {
    const x = parseNum(r[0] ?? "");
    const y = parseNum(r[1] ?? "");
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const g = t.cols.length > 2 ? (r[2] ?? "").trim() || "—" : "";
    if (!by.has(g)) by.set(g, { x: [], y: [] });
    by.get(g)!.x.push(x);
    by.get(g)!.y.push(y);
  }
  return { xName: t.cols[0] || "X", yName: t.cols[1] || "Y", groups: [...by].map(([name, v]) => ({ name, ...v })) };
}

/** Datos pegados desde Excel, Google Sheets o un CSV: tabuladores, punto y coma o comas. */
export function parsePasted(text: string, forceHeader = false): StatTable | null {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim() !== "");
  if (!lines.length) return null;
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : lines.some((l) => l.includes(";")) ? ";" : lines.every((l) => (l.match(/,/g)?.length ?? 0) === (lines[0].match(/,/g)?.length ?? 0) && l.includes(",")) && !/\d,\d/.test(lines[0]) ? "," : null;
  const cells = lines.map((l) => (sep ? l.split(sep) : [l]).map((c) => c.trim()));
  const width = Math.max(...cells.map((r) => r.length));
  const grid = cells.map((r) => [...r, ...Array(width - r.length).fill("")]);
  // Si la primera fila no es numérica y el resto sí (en alguna columna), es la cabecera.
  // Pegado en la fila de cabeceras: la primera línea es siempre la cabecera.
  const firstIsHeader = grid.length > 1 && (forceHeader || grid[0].some((c, j) => c && !Number.isFinite(parseNum(c)) && grid.slice(1).some((r) => Number.isFinite(parseNum(r[j])))));
  const cols = firstIsHeader ? grid[0] : grid[0].map((_, j) => `Columna ${j + 1}`);
  return { cols, rows: firstIsHeader ? grid.slice(1) : grid };
}
