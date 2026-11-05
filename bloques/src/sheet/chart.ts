// Gráficos vinculados a un rango de la hoja. Un único renderizador produce SVG
// (pantalla y PDF) y zonas de interacción para el tooltip. Reglas de la guía de
// visualización: paleta validada (orden fijo, nunca cíclica), un solo eje, marcas
// finas, 2 px de separación, leyenda con >= 2 series y etiquetas selectivas.

import { parseRange } from "./address";
import { addr } from "./address";
import type { Computed } from "./engine";
import { formatValue } from "./format";
import { isError, type Scalar } from "./values";

export type ChartType = "column" | "bar" | "line" | "area" | "donut" | "scatter" | "histogram";

export interface ChartSpec {
  id: string;
  type: ChartType;
  range: string; // "A1:C7"
  title?: string;
  /** La primera fila (o columna) del rango son nombres de serie. */
  headers: boolean;
  /** Las series están en columnas (true) o en filas. */
  seriesInColumns: boolean;
  stacked?: boolean;
  trendline?: boolean;
}

export interface ChartTheme {
  surface: string;
  ink: string;
  ink2: string;
  muted: string;
  grid: string;
  axis: string;
  series: string[];
}

// Paleta de referencia validada (scripts/validate_palette.js: todo PASA en claro y oscuro).
export const LIGHT: ChartTheme = {
  surface: "#ffffff",
  ink: "#0b0b0b",
  ink2: "#52514e",
  muted: "#898781",
  grid: "#e9e8e2",
  axis: "#c3c2b7",
  series: ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300", "#6250d6", "#e34948"],
};
export const DARK: ChartTheme = {
  surface: "#191919",
  ink: "#f0efec",
  ink2: "#c3c2b7",
  muted: "#898781",
  grid: "#2c2c2a",
  axis: "#383835",
  series: ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#008300", "#9085e9", "#e66767"],
};

export const CHART_LABEL: Record<ChartType, string> = {
  column: "Columnas",
  bar: "Barras",
  line: "Líneas",
  area: "Área",
  donut: "Anillo",
  scatter: "Dispersión",
  histogram: "Histograma",
};

// ---------------------------------------------------------------------------
// Datos
// ---------------------------------------------------------------------------

export interface ChartData {
  categories: string[];
  series: { name: string; values: (number | null)[] }[];
  /** Dispersión: valores numéricos del eje X. */
  xs?: (number | null)[];
  xName?: string;
}

const MAX_SERIES = 8;

export function extractChartData(spec: ChartSpec, computed: Map<string, Computed>, formats: (key: string) => Parameters<typeof formatValue>[1]): ChartData | string {
  const r = parseRange(spec.range);
  if (!r) return "El rango no es válido (ejemplo: A1:C6).";
  const grid: Scalar[][] = [];
  const text: string[][] = [];
  for (let row = r.start.row; row <= r.end.row; row++) {
    const g: Scalar[] = [];
    const t: string[] = [];
    for (let col = r.start.col; col <= r.end.col; col++) {
      const k = addr(row, col);
      const c = computed.get(k);
      g.push(c?.value ?? null);
      t.push(c ? formatValue(c.value, formats(k), c.inferred) : "");
    }
    grid.push(g);
    text.push(t);
  }
  // Orientación: las series en columnas; si están en filas se transpone.
  const G = spec.seriesInColumns ? grid : grid[0].map((_, j) => grid.map((row) => row[j]));
  const T = spec.seriesInColumns ? text : text[0].map((_, j) => text.map((row) => row[j]));
  const body = spec.headers ? G.slice(1) : G;
  const bodyText = spec.headers ? T.slice(1) : T;
  const head = spec.headers ? T[0] : null;
  const num = (v: Scalar) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  // ¿La primera columna son categorías? Sí si no es numérica (o son fechas formateadas).
  const firstIsLabel = body.some((row) => row[0] !== null && typeof row[0] !== "number") || (body.length > 0 && bodyText.some((row) => /\d+\/\d+\/\d+/.test(row[0] ?? "")));
  const width = G[0]?.length ?? 0;

  if (spec.type === "histogram") {
    const values = body.flat().map(num).filter((v): v is number => v !== null);
    return { categories: [], series: [{ name: head?.find(Boolean) ?? "Valores", values }] };
  }
  if (spec.type === "scatter") {
    if (width < 2) return "La dispersión necesita al menos dos columnas: X e Y.";
    const xs = body.map((row) => num(row[0]));
    const series = Array.from({ length: Math.min(width - 1, 3) }, (_, j) => ({
      name: head?.[j + 1] || `Serie ${j + 1}`,
      values: body.map((row) => num(row[j + 1])),
    }));
    return { categories: [], series, xs, xName: head?.[0] || "X" };
  }
  const start = firstIsLabel ? 1 : 0;
  const categories = bodyText.map((row, i) => (firstIsLabel ? row[0] || "(vacío)" : String(i + 1)));
  const series = [];
  for (let j = start; j < width && series.length < MAX_SERIES; j++) {
    series.push({ name: head?.[j] || `Serie ${series.length + 1}`, values: body.map((row) => num(row[j])) });
  }
  if (!series.length) return "El rango no tiene columnas numéricas.";
  return { categories, series };
}

// ---------------------------------------------------------------------------
// Escalas y formato
// ---------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) {
    if (min === 0) return [0, 1];
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const norm = step0 / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

const compactFmt = new Intl.NumberFormat("es", { notation: "compact", maximumFractionDigits: 1 });
export const compact = (n: number) => (Math.abs(n) >= 1000 ? compactFmt.format(n) : Number(n.toPrecision(6)).toLocaleString("es"));
const full = (n: number) => n.toLocaleString("es", { maximumFractionDigits: 2 });
const textWidth = (s: string, size = 11) => s.length * size * 0.56;

/** Barra con extremo de datos redondeado (4 px) y base recta. */
function barPath(x: number, y: number, w: number, h: number, dir: "up" | "down" | "right" | "left", r = 4): string {
  const rr = Math.max(0, Math.min(r, (dir === "up" || dir === "down" ? h : w) / 2, (dir === "up" || dir === "down" ? w : h) / 2));
  if (h <= 0 || w <= 0) return "";
  switch (dir) {
    case "up":
      return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
    case "down":
      return `M${x},${y}V${y + h - rr}Q${x},${y + h} ${x + rr},${y + h}H${x + w - rr}Q${x + w},${y + h} ${x + w},${y + h - rr}V${y}Z`;
    case "right":
      return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h - rr}Q${x + w},${y + h} ${x + w - rr},${y + h}H${x}Z`;
    case "left":
      return `M${x + w},${y}H${x + rr}Q${x},${y} ${x},${y + rr}V${y + h - rr}Q${x},${y + h} ${x + rr},${y + h}H${x + w}Z`;
  }
}

export interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  rows: { name: string; color: string; value: string }[];
  /** Línea y área: posición X del cursor en cruz. */
  crossX?: number;
}

export interface RenderedChart {
  svg: string;
  hits: Hit[];
  width: number;
  height: number;
}

interface Box {
  l: number;
  r: number;
  t: number;
  b: number;
}

function legend(items: { name: string; color: string; kind: "rect" | "line" | "dot" }[], theme: ChartTheme, x: number, y: number, maxW: number): { svg: string; height: number } {
  let cx = x;
  let cy = y;
  let svg = "";
  for (const it of items) {
    const w = 18 + textWidth(it.name, 11.5) + 16;
    if (cx + w > x + maxW && cx > x) {
      cx = x;
      cy += 18;
    }
    const sw =
      it.kind === "line"
        ? `<line x1="${cx}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="${it.color}" stroke-width="2" stroke-linecap="round"/>`
        : it.kind === "dot"
          ? `<circle cx="${cx + 5}" cy="${cy}" r="4" fill="${it.color}"/>`
          : `<rect x="${cx}" y="${cy - 5}" width="10" height="10" rx="2" fill="${it.color}"/>`;
    svg += `${sw}<text x="${cx + 18}" y="${cy + 4}" font-size="11.5" fill="${theme.ink2}">${esc(it.name)}</text>`;
    cx += w;
  }
  return { svg, height: cy - y + 18 };
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

export function renderChart(spec: ChartSpec, data: ChartData, theme: ChartTheme, size = { width: 640, height: 300 }): RenderedChart {
  const W = size.width;
  const H = size.height;
  const hits: Hit[] = [];
  let body = "";
  const font = `font-family="Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"`;
  const color = (i: number) => theme.series[i % theme.series.length];
  const multi = data.series.length > 1;
  const legendKind = spec.type === "line" ? "line" : spec.type === "scatter" ? "dot" : "rect";
  let top = 12;
  if ((multi && spec.type !== "donut" && spec.type !== "histogram") || spec.type === "donut") {
    // La leyenda del anillo se dibuja a la derecha, más abajo.
    if (spec.type !== "donut") {
      const lg = legend(data.series.map((s, i) => ({ name: s.name, color: color(i), kind: legendKind })), theme, 8, 14, W - 16);
      body += lg.svg;
      top = 14 + lg.height;
    }
  }

  const tickText = (v: number) => compact(v);

  if (spec.type === "donut") return donut(spec, data, theme, W, H, font);

  // ---- Dispersión ----
  if (spec.type === "scatter") {
    const xs = data.xs ?? [];
    const pts = data.series.map((s) => s.values.map((y, i) => ({ x: xs[i], y })).filter((p): p is { x: number; y: number } => p.x !== null && p.y !== null));
    const allX = pts.flat().map((p) => p.x);
    const allY = pts.flat().map((p) => p.y);
    if (!allX.length) return empty(W, H, theme, "No hay pares numéricos (X, Y) en el rango.");
    const xt = niceTicks(Math.min(...allX), Math.max(...allX));
    const yt = niceTicks(Math.min(...allY), Math.max(...allY));
    const yLabelW = Math.max(...yt.map((t) => textWidth(tickText(t)))) + 10;
    const box: Box = { l: 8 + yLabelW, r: W - 16, t: top + 6, b: H - 30 };
    const X = (v: number) => box.l + ((v - xt[0]) / (xt[xt.length - 1] - xt[0])) * (box.r - box.l);
    const Y = (v: number) => box.b - ((v - yt[0]) / (yt[yt.length - 1] - yt[0])) * (box.b - box.t);
    body += gridY(yt, Y, box, theme, tickText);
    for (const t of xt) body += `<text x="${X(t)}" y="${box.b + 18}" font-size="11" fill="${theme.muted}" text-anchor="middle" style="font-variant-numeric:tabular-nums">${esc(tickText(t))}</text>`;
    pts.forEach((ps, si) => {
      if (spec.trendline && ps.length >= 2) {
        const n = ps.length;
        const mx = ps.reduce((a, p) => a + p.x, 0) / n;
        const my = ps.reduce((a, p) => a + p.y, 0) / n;
        let sxy = 0, sxx = 0, syy = 0;
        for (const p of ps) {
          sxy += (p.x - mx) * (p.y - my);
          sxx += (p.x - mx) ** 2;
          syy += (p.y - my) ** 2;
        }
        if (sxx > 0) {
          const m = sxy / sxx;
          const b0 = my - m * mx;
          const r2 = syy > 0 ? (sxy * sxy) / (sxx * syy) : 1;
          const x0 = xt[0];
          const x1 = xt[xt.length - 1];
          // Tendencia = proyección: aquí sí corresponde el trazo discontinuo.
          body += `<line x1="${X(x0)}" y1="${Y(m * x0 + b0)}" x2="${X(x1)}" y2="${Y(m * x1 + b0)}" stroke="${color(si)}" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.8"/>`;
          const label = `y = ${full(m)}x ${b0 >= 0 ? "+" : "−"} ${full(Math.abs(b0))}  ·  R² = ${r2.toLocaleString("es", { maximumFractionDigits: 3 })}`;
          body += `<text x="${box.r}" y="${box.t + 4 + si * 15}" font-size="11" fill="${theme.ink2}" text-anchor="end">${esc(multi ? `${data.series[si].name}: ${label}` : label)}</text>`;
        }
      }
      for (const p of ps) {
        body += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="${color(si)}" stroke="${theme.surface}" stroke-width="2"/>`;
        hits.push({ x: X(p.x) - 12, y: Y(p.y) - 12, w: 24, h: 24, title: `${data.xName}: ${full(p.x)}`, rows: [{ name: data.series[si].name, color: color(si), value: full(p.y) }] });
      }
    });
    return wrap(W, H, theme, font, body, hits);
  }

  // ---- Histograma ----
  if (spec.type === "histogram") {
    const vals = data.series[0]?.values.filter((v): v is number => v !== null) ?? [];
    if (vals.length < 2) return empty(W, H, theme, "El histograma necesita al menos dos números.");
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const k = Math.min(30, Math.max(3, Math.ceil(Math.log2(vals.length) + 1))); // regla de Sturges
    const ticks = niceTicks(min, max, k);
    const step = ticks[1] - ticks[0];
    const edges = ticks.length >= 2 ? ticks : [min, max];
    const bins = edges.slice(0, -1).map((e, i) => ({ lo: e, hi: edges[i + 1], n: 0 }));
    for (const v of vals) {
      const i = Math.min(bins.length - 1, Math.max(0, Math.floor((v - edges[0]) / step)));
      bins[i].n++;
    }
    const yt = niceTicks(0, Math.max(...bins.map((b) => b.n)));
    const yLabelW = Math.max(...yt.map((t) => textWidth(String(t)))) + 10;
    const box: Box = { l: 8 + yLabelW, r: W - 12, t: top + 10, b: H - 30 };
    const Y = (v: number) => box.b - (v / yt[yt.length - 1]) * (box.b - box.t);
    body += gridY(yt, Y, box, theme, String);
    const bw = (box.r - box.l) / bins.length;
    bins.forEach((b, i) => {
      const x = box.l + i * bw + 1; // 2 px de separación entre barras contiguas
      const h = box.b - Y(b.n);
      body += `<path d="${barPath(x, Y(b.n), bw - 2, h, "up")}" fill="${color(0)}"/>`;
      hits.push({ x: box.l + i * bw, y: box.t, w: bw, h: box.b - box.t, title: `${compact(b.lo)} – ${compact(b.hi)}`, rows: [{ name: "Frecuencia", color: color(0), value: String(b.n) }] });
    });
    edges.forEach((e, i) => {
      if (bins.length > 12 && i % 2) return;
      body += `<text x="${box.l + i * bw}" y="${box.b + 18}" font-size="11" fill="${theme.muted}" text-anchor="middle">${esc(compact(e))}</text>`;
    });
    body += `<line x1="${box.l}" y1="${box.b}" x2="${box.r}" y2="${box.b}" stroke="${theme.axis}"/>`;
    return wrap(W, H, theme, font, body, hits);
  }

  // ---- Columnas, barras, líneas y área (eje de categorías) ----
  const cats = data.categories;
  const n = cats.length;
  if (!n) return empty(W, H, theme, "El rango no tiene filas de datos.");
  const stacked = !!spec.stacked && (spec.type === "column" || spec.type === "bar" || spec.type === "area") && multi;
  const sums = cats.map((_, i) => data.series.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0));
  const negs = cats.map((_, i) => data.series.reduce((a, s) => a + Math.min(0, s.values[i] ?? 0), 0));
  const allV = stacked ? [...sums, ...negs] : data.series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  if (!allV.length) return empty(W, H, theme, "No hay valores numéricos en el rango.");
  const includeZero = spec.type !== "line";
  const ticks = niceTicks(Math.min(...allV, includeZero ? 0 : Infinity), Math.max(...allV, includeZero ? 0 : -Infinity));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const fmtCell = (v: number | null) => (v === null ? "—" : full(v));

  if (spec.type === "bar") {
    const catW = Math.min(150, Math.max(...cats.map((c) => textWidth(c))) + 12);
    const box: Box = { l: 8 + catW, r: W - 40, t: top + 4, b: H - 26 };
    const X = (v: number) => box.l + ((v - lo) / (hi - lo)) * (box.r - box.l);
    for (const t of ticks) {
      body += `<line x1="${X(t)}" y1="${box.t}" x2="${X(t)}" y2="${box.b}" stroke="${t === 0 ? theme.axis : theme.grid}"/>`;
      body += `<text x="${X(t)}" y="${box.b + 16}" font-size="11" fill="${theme.muted}" text-anchor="middle" style="font-variant-numeric:tabular-nums">${esc(tickText(t))}</text>`;
    }
    const band = (box.b - box.t) / n;
    const groupN = stacked ? 1 : data.series.length;
    const thick = Math.min(24, (band * 0.72 - (groupN - 1) * 2) / groupN);
    let maxV = -Infinity;
    let maxAt: { x: number; y: number; v: number } | null = null;
    cats.forEach((c, i) => {
      const y0 = box.t + i * band + (band - (thick * groupN + (groupN - 1) * 2)) / 2;
      body += `<text x="${box.l - 8}" y="${box.t + i * band + band / 2 + 4}" font-size="11" fill="${theme.ink2}" text-anchor="end">${esc(clip(c, catW))}</text>`;
      let pos = 0;
      let neg = 0;
      data.series.forEach((s, si) => {
        const v = s.values[i];
        if (v === null) return;
        let x0: number, x1: number, y: number;
        if (stacked) {
          const base = v >= 0 ? pos : neg;
          x0 = X(base);
          x1 = X(base + v);
          if (v >= 0) pos += v;
          else neg += v;
          y = y0;
        } else {
          x0 = X(0);
          x1 = X(v);
          y = y0 + si * (thick + 2);
        }
        const isTop = !stacked || si === lastNonNull(data.series, i, v >= 0);
        const [a, b] = x1 >= x0 ? [x0, x1] : [x1, x0];
        const gap = stacked && !isTop ? 2 : 0;
        body += isTop
          ? `<path d="${barPath(a, y, Math.max(0, b - a - gap), thick, v >= 0 ? "right" : "left")}" fill="${color(si)}"/>`
          : `<rect x="${a}" y="${y}" width="${Math.max(0, b - a - gap)}" height="${thick}" fill="${color(si)}"/>`;
        if (!stacked && v > maxV) {
          maxV = v;
          maxAt = { x: x1, y: y + thick / 2, v };
        }
      });
      hits.push({ x: box.l, y: box.t + i * band, w: box.r - box.l, h: band, title: c, rows: data.series.map((s, si) => ({ name: s.name, color: color(si), value: fmtCell(s.values[i]) })) });
    });
    if (maxAt && !multi) {
      const m = maxAt as { x: number; y: number; v: number };
      body += `<text x="${m.x + 6}" y="${m.y + 4}" font-size="11" fill="${theme.ink2}">${esc(compact(m.v))}</text>`;
    }
    return wrap(W, H, theme, font, body, hits);
  }

  const yLabelW = Math.max(...ticks.map((t) => textWidth(tickText(t)))) + 10;
  const endLabels = (spec.type === "line" || spec.type === "area") && data.series.length <= 4;
  const box: Box = { l: 8 + yLabelW, r: W - (endLabels ? 52 : 14), t: top + 8, b: H - 30 };
  const Y = (v: number) => box.b - ((v - lo) / (hi - lo)) * (box.b - box.t);
  body += gridY(ticks, Y, box, theme, tickText);
  const band = (box.r - box.l) / n;
  // Etiquetas de categoría: se saltan si no caben.
  const every = Math.max(1, Math.ceil((Math.max(...cats.map((c) => textWidth(c))) + 10) / band));
  cats.forEach((c, i) => {
    if (i % every) return;
    const x = spec.type === "column" ? box.l + i * band + band / 2 : box.l + (n === 1 ? band / 2 : (i * (box.r - box.l)) / (n - 1));
    body += `<text x="${x}" y="${box.b + 18}" font-size="11" fill="${theme.muted}" text-anchor="middle">${esc(clip(c, band * every - 4))}</text>`;
  });

  if (spec.type === "column") {
    const groupN = stacked ? 1 : data.series.length;
    const thick = Math.min(24, (band * 0.72 - (groupN - 1) * 2) / groupN);
    let maxAt: { x: number; y: number; v: number } | null = null;
    cats.forEach((c, i) => {
      const x0 = box.l + i * band + (band - (thick * groupN + (groupN - 1) * 2)) / 2;
      let pos = 0;
      let neg = 0;
      data.series.forEach((s, si) => {
        const v = s.values[i];
        if (v === null) return;
        let ya: number, yb: number, x: number;
        if (stacked) {
          const base = v >= 0 ? pos : neg;
          ya = Y(base);
          yb = Y(base + v);
          if (v >= 0) pos += v;
          else neg += v;
          x = x0;
        } else {
          ya = Y(0);
          yb = Y(v);
          x = x0 + si * (thick + 2);
        }
        const isTop = !stacked || si === lastNonNull(data.series, i, v >= 0);
        const [top2, bot] = yb <= ya ? [yb, ya] : [ya, yb];
        const gap = stacked && !isTop ? 2 : 0;
        body += isTop
          ? `<path d="${barPath(x, top2, thick, Math.max(0, bot - top2 - gap), v >= 0 ? "up" : "down")}" fill="${color(si)}"/>`
          : `<rect x="${x}" y="${top2 + gap}" width="${thick}" height="${Math.max(0, bot - top2 - gap)}" fill="${color(si)}"/>`;
        if (!stacked && (!maxAt || v > maxAt.v)) maxAt = { x: x + thick / 2, y: yb, v };
      });
      hits.push({ x: box.l + i * band, y: box.t, w: band, h: box.b - box.t, title: c, rows: data.series.map((s, si) => ({ name: s.name, color: color(si), value: fmtCell(s.values[i]) })) });
    });
    if (maxAt && !multi) {
      const m = maxAt as { x: number; y: number; v: number };
      body += `<text x="${m.x}" y="${m.y - 6}" font-size="11" fill="${theme.ink2}" text-anchor="middle">${esc(compact(m.v))}</text>`;
    }
    body += `<line x1="${box.l}" y1="${Y(Math.max(lo, Math.min(0, hi)))}" x2="${box.r}" y2="${Y(Math.max(lo, Math.min(0, hi)))}" stroke="${theme.axis}"/>`;
    return wrap(W, H, theme, font, body, hits);
  }

  // Líneas y área
  const X = (i: number) => box.l + (n === 1 ? (box.r - box.l) / 2 : (i * (box.r - box.l)) / (n - 1));
  const cum = cats.map(() => 0);
  const ends: { y: number; text: string }[] = [];
  data.series.forEach((s, si) => {
    const pts = s.values.map((v, i) => {
      if (v === null) return null;
      const base = stacked ? cum[i] : 0;
      if (stacked) cum[i] += v;
      return { x: X(i), y: Y(base + v), y0: Y(base), v };
    });
    const segs: { x: number; y: number; y0: number; v: number }[][] = [];
    let cur: { x: number; y: number; y0: number; v: number }[] = [];
    for (const p of pts) {
      if (p) cur.push(p);
      else if (cur.length) {
        segs.push(cur);
        cur = [];
      }
    }
    if (cur.length) segs.push(cur);
    for (const seg of segs) {
      const d = seg.map((p, k) => `${k ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("");
      if (spec.type === "area") {
        const back = [...seg].reverse().map((p) => `L${p.x.toFixed(1)},${(stacked ? p.y0 : Y(Math.max(lo, 0))).toFixed(1)}`).join("");
        body += `<path d="${d}${back}Z" fill="${color(si)}" fill-opacity="0.12"/>`;
      }
      body += `<path d="${d}" fill="none" stroke="${color(si)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    const valid = pts.filter((p): p is NonNullable<typeof p> => !!p);
    const dots = valid.length <= 24 ? valid : valid.length ? [valid[valid.length - 1]] : [];
    for (const p of dots) body += `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${color(si)}" stroke="${theme.surface}" stroke-width="2"/>`;
    const last = valid[valid.length - 1];
    if (last && endLabels) ends.push({ y: last.y, text: compact(last.v) });
  });
  // Etiquetas finales solo si no chocan entre sí (si chocan, leyenda y tooltip).
  const sorted = [...ends].sort((a, b) => a.y - b.y);
  const collide = sorted.some((e, i) => i > 0 && e.y - sorted[i - 1].y < 13);
  if (!collide) for (const e of ends) body += `<text x="${box.r + 8}" y="${e.y + 4}" font-size="11" fill="${theme.ink2}">${esc(e.text)}</text>`;
  cats.forEach((c, i) => {
    const x = X(i);
    const half = n === 1 ? (box.r - box.l) / 2 : (box.r - box.l) / (n - 1) / 2;
    hits.push({ x: x - half, y: box.t, w: half * 2, h: box.b - box.t, crossX: x, title: c, rows: data.series.map((s, si) => ({ name: s.name, color: color(si), value: fmtCell(s.values[i]) })) });
  });
  return wrap(W, H, theme, font, body, hits);
}

function lastNonNull(series: ChartData["series"], i: number, positive: boolean): number {
  let last = -1;
  series.forEach((s, si) => {
    const v = s.values[i];
    if (v !== null && v >= 0 === positive) last = si;
  });
  return last;
}

function clip(s: string, maxW: number): string {
  if (textWidth(s) <= maxW) return s;
  const n = Math.max(1, Math.floor(maxW / (11 * 0.56)) - 1);
  return s.slice(0, n) + "…";
}

function gridY(ticks: number[], Y: (v: number) => number, box: Box, theme: ChartTheme, fmt: (v: number) => string): string {
  let s = "";
  for (const t of ticks) {
    s += `<line x1="${box.l}" y1="${Y(t).toFixed(1)}" x2="${box.r}" y2="${Y(t).toFixed(1)}" stroke="${t === 0 ? theme.axis : theme.grid}"/>`;
    s += `<text x="${box.l - 8}" y="${(Y(t) + 4).toFixed(1)}" font-size="11" fill="${theme.muted}" text-anchor="end" style="font-variant-numeric:tabular-nums">${esc(fmt(t))}</text>`;
  }
  return s;
}

function wrap(W: number, H: number, theme: ChartTheme, font: string, body: string, hits: Hit[]): RenderedChart {
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${font}><rect width="${W}" height="${H}" fill="${theme.surface}"/>${body}</svg>`,
    hits,
    width: W,
    height: H,
  };
}

function empty(W: number, H: number, theme: ChartTheme, msg: string): RenderedChart {
  return wrap(W, H, theme, `font-family="Inter, system-ui, sans-serif"`, `<text x="${W / 2}" y="${H / 2}" font-size="13" fill="${theme.muted}" text-anchor="middle">${esc(msg)}</text>`, []);
}

function donut(spec: ChartSpec, data: ChartData, theme: ChartTheme, W: number, H: number, font: string): RenderedChart {
  void spec;
  const s = data.series[0];
  let items = data.categories.map((c, i) => ({ name: c, v: s.values[i] ?? 0 })).filter((x) => x.v > 0);
  if (!items.length) return empty(W, H, theme, "El anillo necesita valores positivos.");
  // Parte de un todo con 6 segmentos como máximo: el resto se agrupa en «Otros».
  if (items.length > 6) {
    const sorted = [...items].sort((a, b) => b.v - a.v);
    items = [...sorted.slice(0, 5), { name: "Otros", v: sorted.slice(5).reduce((a, x) => a + x.v, 0) }];
  }
  const total = items.reduce((a, x) => a + x.v, 0);
  const cx = Math.min(W * 0.32, H / 2 + 20);
  const cy = H / 2;
  const R = Math.min(H / 2 - 16, W * 0.28);
  const r = R * 0.62;
  let a0 = -Math.PI / 2;
  let body = "";
  const hits: Hit[] = [];
  // «Otros» es un resto, no una categoría más: gris neutro en lugar de un tono de serie.
  const segColor = (i: number) => (items[i].name === "Otros" && i === items.length - 1 && items.length === 6 ? theme.muted : theme.series[i]);
  items.forEach((it, i) => {
    const a1 = a0 + (it.v / total) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad: number, a: number) => `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
    const d = items.length === 1
      ? `M${cx - R},${cy}A${R},${R} 0 1 1 ${cx + R},${cy}A${R},${R} 0 1 1 ${cx - R},${cy}M${cx - r},${cy}A${r},${r} 0 1 0 ${cx + r},${cy}A${r},${r} 0 1 0 ${cx - r},${cy}Z`
      : `M${p(R, a0)}A${R},${R} 0 ${large} 1 ${p(R, a1)}L${p(r, a1)}A${r},${r} 0 ${large} 0 ${p(r, a0)}Z`;
    // 2 px de superficie entre segmentos.
    body += `<path d="${d}" fill="${segColor(i)}" stroke="${theme.surface}" stroke-width="2" fill-rule="evenodd"/>`;
    const mid = (a0 + a1) / 2;
    hits.push({ x: cx + ((R + r) / 2) * Math.cos(mid) - 18, y: cy + ((R + r) / 2) * Math.sin(mid) - 18, w: 36, h: 36, title: it.name, rows: [{ name: `${((it.v / total) * 100).toLocaleString("es", { maximumFractionDigits: 1 })} %`, color: segColor(i), value: full(it.v) }] });
    a0 = a1;
  });
  body += `<text x="${cx}" y="${cy - 2}" font-size="20" font-weight="600" fill="${theme.ink}" text-anchor="middle">${esc(compact(total))}</text>`;
  body += `<text x="${cx}" y="${cy + 16}" font-size="11" fill="${theme.muted}" text-anchor="middle">Total</text>`;
  // Leyenda con porcentajes (la identidad nunca depende solo del color).
  const lx = cx + R + 28;
  const ly = cy - (items.length * 22) / 2 + 8;
  items.forEach((it, i) => {
    const y = ly + i * 22;
    body += `<rect x="${lx}" y="${y - 6}" width="10" height="10" rx="2" fill="${segColor(i)}"/>`;
    body += `<text x="${lx + 18}" y="${y + 3}" font-size="12" fill="${theme.ink2}">${esc(clip(it.name, W - lx - 90))}</text>`;
    body += `<text x="${W - 12}" y="${y + 3}" font-size="12" fill="${theme.ink}" text-anchor="end" style="font-variant-numeric:tabular-nums">${esc(`${((it.v / total) * 100).toLocaleString("es", { maximumFractionDigits: 1 })} %`)}</text>`;
  });
  return wrap(W, H, theme, font, body, hits);
}

export function isEmptyValue(v: Scalar) {
  return v === null || isError(v);
}
