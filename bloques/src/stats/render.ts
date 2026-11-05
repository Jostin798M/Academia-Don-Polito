// Dibujo de los gráficos estadísticos como SVG (pantalla, PNG/SVG y PDF) más las zonas del
// tooltip. Paleta y reglas de marcas: las de los gráficos de la hoja (paleta validada para
// daltonismo en claro y oscuro, un solo eje de valores, leyenda con dos o más series).

import { compact, niceTicks, type ChartTheme, type Hit } from "../sheet/chart";
import { categories, numericGroups, pairs, type StatData } from "./model";
import { frequencyTable, histogramBins, kde, normalPdf, qqPoints, quantile, regression, sortNum, stemLeaf, summary, type Bins } from "./stats";

export interface StatChart {
  svg: string;
  hits: Hit[];
  width: number;
  height: number;
  /** Mensaje si no hay datos suficientes. */
  empty?: string;
}

const W = 640;
const FONT = "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n: number) => Math.round(n * 10) / 10;
export const fmt = (n: number, d = 2) => (Number.isFinite(n) ? n.toLocaleString("es", { maximumFractionDigits: d }) : "—");
const pct = (n: number) => `${(n * 100).toLocaleString("es", { maximumFractionDigits: 1 })} %`;
const tw = (s: string, size = 11) => [...s].length * size * 0.56;

class Plot {
  parts: string[] = [];
  hits: Hit[] = [];
  constructor(public t: ChartTheme) {}
  add(s: string) {
    this.parts.push(s);
  }
  text(x: number, y: number, s: string, o: { size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number; rotate?: number; mono?: boolean } = {}) {
    const rot = o.rotate ? ` transform="rotate(${o.rotate} ${r1(x)} ${r1(y)})"` : "";
    this.add(
      `<text x="${r1(x)}" y="${r1(y)}" font-size="${o.size ?? 11}" text-anchor="${o.anchor ?? "middle"}" fill="${o.fill ?? this.t.ink2}"${o.weight ? ` font-weight="${o.weight}"` : ""}${o.mono ? ` font-family="'JetBrains Mono', ui-monospace, monospace"` : ""}${rot}>${esc(s)}</text>`,
    );
  }
  line(x1: number, y1: number, x2: number, y2: number, color: string, w = 1, dash?: string) {
    this.add(`<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""} stroke-linecap="round"/>`);
  }
  /** Barra con extremo de datos redondeado (4 px) y base recta. */
  bar(x: number, y: number, w: number, h: number, color: string, dir: "up" | "down" | "right" | "left" = "up", opacity = 1) {
    if (w <= 0 || h <= 0) return;
    const r = Math.max(0, Math.min(4, dir === "up" || dir === "down" ? Math.min(h, w / 2) : Math.min(w, h / 2)));
    const d =
      dir === "up"
        ? `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
        : dir === "down"
          ? `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
          : dir === "right"
            ? `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`
            : `M${x + w},${y}H${x + r}Q${x},${y} ${x},${y + r}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w}Z`;
    this.add(`<path d="${d.replace(/(\d+\.\d{2})\d+/g, "$1")}" fill="${color}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}/>`);
  }
  dot(x: number, y: number, r: number, fill: string, stroke?: string, sw = 1.5) {
    this.add(`<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ""}/>`);
  }
  hit(h: Hit) {
    this.hits.push(h);
  }
  /** Eje de valores vertical con cuadrícula recesiva. */
  yAxis(ticks: number[], y: (v: number) => number, x0: number, x1: number, label?: string, f: (v: number) => string = compact) {
    for (const v of ticks) {
      const yy = y(v);
      this.line(x0, yy, x1, yy, v === 0 ? this.t.axis : this.t.grid, 1);
      this.text(x0 - 6, yy + 3.5, f(v), { anchor: "end", fill: this.t.muted });
    }
    if (label) this.text(12, (y(ticks[0]) + y(ticks[ticks.length - 1])) / 2, label, { rotate: -90, fill: this.t.muted, size: 11 });
  }
  /** Eje de valores horizontal con cuadrícula recesiva. */
  xAxis(ticks: number[], x: (v: number) => number, y0: number, y1: number, label?: string, f: (v: number) => string = compact) {
    for (const v of ticks) {
      const xx = x(v);
      this.line(xx, y0, xx, y1, this.t.grid, 1);
      this.text(xx, y1 + 15, f(v), { fill: this.t.muted });
    }
    if (label) this.text((x(ticks[0]) + x(ticks[ticks.length - 1])) / 2, y1 + 32, label, { fill: this.t.muted });
  }
  legend(items: { name: string; color: string; kind: "rect" | "line" | "dot" | "ring" | "diamond" | "dash" }[], x: number, y: number, maxW = W - 32): number {
    let cx = x;
    let cy = y;
    for (const it of items) {
      const w = 18 + tw(it.name, 11.5) + 16;
      if (cx + w > x + maxW && cx > x) {
        cx = x;
        cy += 18;
      }
      const c = it.color;
      this.add(
        it.kind === "line"
          ? `<line x1="${cx}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`
          : it.kind === "dash"
            ? `<line x1="${cx}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="${c}" stroke-width="1.6" stroke-dasharray="3 2"/>`
            : it.kind === "dot"
              ? `<circle cx="${cx + 5}" cy="${cy}" r="4" fill="${c}"/>`
              : it.kind === "ring"
                ? `<circle cx="${cx + 5}" cy="${cy}" r="3.6" fill="none" stroke="${c}" stroke-width="1.5"/>`
                : it.kind === "diamond"
                  ? `<path d="M${cx + 5},${cy - 4.5}L${cx + 9.5},${cy}L${cx + 5},${cy + 4.5}L${cx + 0.5},${cy}Z" fill="${c}"/>`
                  : `<rect x="${cx}" y="${cy - 5}" width="10" height="10" rx="2" fill="${c}"/>`,
      );
      this.text(cx + 18, cy + 4, it.name, { anchor: "start", size: 11.5, fill: this.t.ink2 });
      cx += w;
    }
    return cy - y + 18;
  }
  done(height: number): StatChart {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.ceil(height)}" width="${W}" height="${Math.ceil(height)}" font-family="${FONT}">${this.parts.join("")}</svg>`;
    return { svg, hits: this.hits, width: W, height: Math.ceil(height) };
  }
}

const linear = (d0: number, d1: number, r0: number, r1_: number) => (v: number) => (d1 === d0 ? (r0 + r1_) / 2 : r0 + ((v - d0) / (d1 - d0)) * (r1_ - r0));
const labelW = (ticks: number[]) => Math.max(...ticks.map((t) => tw(compact(t)))) + 14;
/** Desplazamiento determinista (−1…1) para separar puntos iguales sin que el dibujo cambie. */
const jitter = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1;

export function renderStat(d: StatData, theme: ChartTheme): StatChart {
  const p = new Plot(theme);
  const empty = (msg: string) => ({ ...p.done(60), empty: msg });
  switch (d.kind) {
    case "histogram":
    case "ogive": {
      const groups = numericGroups(d.table);
      if (!groups.length) return empty("Escribe o pega números en la tabla.");
      const pooled = groups.flatMap((g) => g.values);
      const base = histogramBins(pooled, d.opts.bins ?? "sturges", d.opts.binCount ?? 8);
      const per = groups.map((g) => ({ ...g, bins: { ...base, counts: countInto(g.values, base) } }));
      return d.kind === "histogram" ? histogram(p, per, d) : ogive(p, per, d);
    }
    case "box":
    case "violin":
    case "dot": {
      const groups = numericGroups(d.table).map((g) => ({ ...g, s: summary(g.values)! }));
      if (!groups.length) return empty("Escribe o pega números en la tabla (una columna por grupo).");
      return distribution(p, groups, d);
    }
    case "stem": {
      const g = numericGroups(d.table)[0];
      if (!g) return empty("Escribe o pega números en la tabla.");
      return stem(p, g.values, g.name);
    }
    case "qq": {
      const g = numericGroups(d.table)[0];
      if (!g || g.values.length < 3) return empty("Hacen falta al menos 3 números.");
      return qq(p, g.values, g.name);
    }
    case "bar":
    case "pareto":
    case "pie": {
      const c = categories(d.table);
      if (!c.labels.length) return empty("Escribe categorías y valores en la tabla.");
      return d.kind === "bar" ? bars(p, c, d) : d.kind === "pareto" ? pareto(p, c) : pie(p, c);
    }
    case "scatter": {
      const pr = pairs(d.table);
      if (!pr.groups.some((g) => g.x.length)) return empty("Escribe pares de números (X, Y) en la tabla.");
      return scatter(p, pr, d);
    }
    case "line": {
      const c = categories(d.table);
      if (!c.labels.length || c.counted) return empty("Primera columna: el eje X; las demás, una serie numérica cada una.");
      return lines(p, c);
    }
  }
}

function countInto(values: number[], b: Bins): number[] {
  const counts = new Array(b.counts.length).fill(0);
  for (const v of values) {
    let i = Math.floor((v - b.edges[0]) / b.width);
    if (i >= counts.length) i = counts.length - 1;
    if (i < 0) i = 0;
    counts[i]++;
  }
  return counts;
}

const interval = (lo: number, hi: number, last: boolean) => `[${fmt(lo)}, ${fmt(hi)}${last ? "]" : ")"}`;

// ---------------------------------------------------------------------------
// Distribución
// ---------------------------------------------------------------------------

function histogram(p: Plot, groups: { name: string; values: number[]; bins: Bins }[], d: StatData): StatChart {
  const t = p.t;
  const panelH = groups.length > 1 ? 150 : 230;
  const edges = groups[0].bins.edges;
  const xt = niceTicks(edges[0], edges[edges.length - 1], 8).filter((v) => v >= edges[0] - 1e-9 && v <= edges[edges.length - 1] + 1e-9);
  let y0 = 16;
  const allMax = Math.max(...groups.map((g) => Math.max(...g.bins.counts)));
  const yt = niceTicks(0, allMax, 4);
  const L = 16 + labelW(yt);
  const R = W - 18;
  const x = linear(edges[0], edges[edges.length - 1], L, R);
  groups.forEach((g, gi) => {
    const color = t.series[gi % t.series.length];
    const top = y0 + (groups.length > 1 ? 18 : 0);
    const bottom = top + panelH;
    const y = linear(0, yt[yt.length - 1], bottom, top);
    if (groups.length > 1) p.text(L, y0 + 10, g.name, { anchor: "start", fill: t.ink, weight: 600, size: 12 });
    p.yAxis(yt, y, L, R, gi === 0 ? "Frecuencia" : undefined);
    const n = g.values.length;
    g.bins.counts.forEach((c, i) => {
      const xa = x(edges[i]) + 1;
      const xb = x(edges[i + 1]) - 1;
      p.bar(xa, y(c), xb - xa, bottom - y(c), color);
      p.hit({ x: xa - 1, y: top, w: xb - xa + 2, h: bottom - top, title: interval(edges[i], edges[i + 1], i === g.bins.counts.length - 1), rows: [{ name: "Frecuencia", color, value: `${c} (${pct(c / n)})` }] });
    });
    const s = summary(g.values)!;
    if (d.opts.normal && s.sd > 0) {
      // Curva normal con la media y la desviación de los datos, escalada a frecuencias.
      const pts: string[] = [];
      for (let k = 0; k <= 80; k++) {
        const v = edges[0] + ((edges[edges.length - 1] - edges[0]) * k) / 80;
        pts.push(`${r1(x(v))},${r1(y(normalPdf(v, s.mean, s.sd) * n * g.bins.width))}`);
      }
      p.add(`<polyline points="${pts.join(" ")}" fill="none" stroke="${t.ink}" stroke-opacity="0.75" stroke-width="2" stroke-linejoin="round"/>`);
    }
    if (d.opts.meanLine) {
      p.line(x(s.mean), top, x(s.mean), bottom, t.ink, 1.5, "4 3");
      const meanRight = s.mean > s.median;
      p.text(x(s.mean) + (meanRight ? 4 : -4), top + 10, `x̄ = ${fmt(s.mean)}`, { anchor: meanRight ? "start" : "end", fill: t.ink, size: 11, weight: 600 });
      // La mediana se rotula al otro lado de su línea para no pisar la media cuando están cerca.
      const right = s.median >= s.mean;
      p.line(x(s.median), top + 16, x(s.median), bottom, t.ink2, 1.5, "1.5 3");
      p.text(x(s.median) + (right ? 4 : -4), top + 26, `Me = ${fmt(s.median)}`, { anchor: right ? "start" : "end", fill: t.ink2, size: 11 });
    }
    p.line(L, bottom, R, bottom, t.axis, 1);
    y0 = bottom + (gi === groups.length - 1 ? 0 : 22);
  });
  const bottom = y0;
  for (const v of xt) p.text(x(v), bottom + 15, compact(v), { fill: t.muted });
  p.text((L + R) / 2, bottom + 32, groups.length === 1 ? groups[0].name : "Valor", { fill: t.muted });
  let h = bottom + 40;
  const items: Parameters<Plot["legend"]>[0] = [];
  if (groups.length > 1) groups.forEach((g, i) => items.push({ name: g.name, color: t.series[i % t.series.length], kind: "rect" }));
  if (d.opts.normal) items.push({ name: "Normal ajustada", color: t.ink, kind: "line" });
  if (d.opts.meanLine) items.push({ name: "Media", color: t.ink, kind: "dash" });
  if (items.length) h += p.legend(items, L, h + 6);
  return p.done(h + 4);
}

function ogive(p: Plot, groups: { name: string; values: number[]; bins: Bins }[], d: StatData): StatChart {
  const t = p.t;
  const acc = d.opts.mode !== "polygon";
  const edges = groups[0].bins.edges;
  const width = groups[0].bins.width;
  const top = 18;
  const bottom = 250;
  // Polígono: frecuencias en las marcas de clase, cerrado con una clase vacía a cada lado.
  // Ojiva: frecuencia relativa acumulada (0–100 %) en el límite superior de cada clase.
  const series = groups.map((g) => {
    const ft = frequencyTable(g.bins);
    return acc
      ? [{ x: edges[0], y: 0, row: null as null | (typeof ft)[number] }, ...ft.map((r) => ({ x: r.hi, y: r.Hi * 100, row: r }))]
      : [{ x: edges[0] - width / 2, y: 0, row: null }, ...ft.map((r) => ({ x: r.mark, y: r.fi, row: r })), { x: edges[edges.length - 1] + width / 2, y: 0, row: null }];
  });
  const maxY = acc ? 100 : Math.max(...series.flat().map((s) => s.y));
  const yt = acc ? [0, 25, 50, 75, 100] : niceTicks(0, maxY, 4);
  const L = 16 + labelW(yt) + (acc ? 8 : 0);
  const R = W - 18;
  const xs = series.flat().map((s) => s.x);
  const xt = niceTicks(Math.min(...xs), Math.max(...xs), 8);
  const x = linear(xt[0], xt[xt.length - 1], L, R);
  const y = linear(0, yt[yt.length - 1], bottom, top);
  p.yAxis(yt, y, L, R, acc ? "Frecuencia acumulada" : "Frecuencia", acc ? (v) => `${v} %` : compact);
  p.xAxis(xt, x, top, bottom, groups.length === 1 ? groups[0].name : "Valor");
  if (acc) {
    p.line(L, y(50), R, y(50), t.muted, 1, "3 3");
    p.text(R, y(50) - 4, "50 % (mediana)", { anchor: "end", fill: t.muted, size: 10.5 });
  }
  series.forEach((pts, gi) => {
    const color = t.series[gi % t.series.length];
    p.add(`<polyline points="${pts.map((s) => `${r1(x(s.x))},${r1(y(s.y))}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
    for (const s of pts) {
      p.dot(x(s.x), y(s.y), 4, color, t.surface, 2);
      if (s.row)
        p.hit({
          x: x(s.x) - 8,
          y: y(s.y) - 8,
          w: 16,
          h: 16,
          title: interval(s.row.lo, s.row.hi, s.row === pts[pts.length - (acc ? 1 : 2)].row),
          rows: acc
            ? [{ name: "Acumulada", color, value: `${s.row.Fi} (${pct(s.row.Hi)})` }]
            : [{ name: "Marca de clase", color, value: fmt(s.row.mark) }, { name: "Frecuencia", color, value: String(s.row.fi) }],
        });
    }
  });
  let h = bottom + 40;
  if (groups.length > 1) h += p.legend(groups.map((g, i) => ({ name: g.name, color: t.series[i % t.series.length], kind: "line" as const })), L, h + 6);
  return p.done(h + 4);
}

type GroupS = { name: string; values: number[]; s: NonNullable<ReturnType<typeof summary>> };

/** Caja, violín y puntos comparten disposición: un eje de valores y una banda por grupo. */
function distribution(p: Plot, groups: GroupS[], d: StatData): StatChart {
  const t = p.t;
  const horiz = !!d.opts.horizontal;
  const all = groups.flatMap((g) => g.values);
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (d.kind === "violin") {
    const dens = groups.map((g) => kde(g.values));
    lo = Math.min(lo, ...dens.flatMap((k) => k.x));
    hi = Math.max(hi, ...dens.flatMap((k) => k.x));
  }
  const vt = niceTicks(lo, hi, 6);
  const n = groups.length;
  // Geometría: banda por grupo en el eje de categorías.
  const catLen = horiz ? Math.max(70 * n, 90) : 0;
  const L = horiz ? 16 + Math.min(150, Math.max(...groups.map((g) => tw(g.name, 11.5))) + 12) : 16 + labelW(vt);
  const R = W - 18;
  const top = 16;
  const bottom = horiz ? top + catLen : 260;
  const band = (horiz ? bottom - top : R - L) / n;
  const v = horiz ? linear(vt[0], vt[vt.length - 1], L, R) : linear(vt[0], vt[vt.length - 1], bottom, top);
  const c0 = (i: number) => (horiz ? top : L) + band * (i + 0.5); // centro de la banda
  /** Punto en coordenadas (posición en la banda, valor) → (x, y). */
  const P = (c: number, val: number): [number, number] => (horiz ? [v(val), c] : [c, v(val)]);
  if (horiz) p.xAxis(vt, v, top, bottom, groups.length === 1 ? groups[0].name : "Valor");
  else p.yAxis(vt, v, L, R, groups.length === 1 ? groups[0].name : "Valor");
  groups.forEach((g, i) => {
    const color = t.series[i % t.series.length];
    const c = c0(i);
    const half = Math.min(36, band * 0.28);
    if (horiz) p.text(L - 8, c + 4, g.name, { anchor: "end", fill: t.ink2, size: 11.5 });
    else p.text(c, bottom + 16, g.name, { fill: t.ink2, size: 11.5 });
    const s = g.s;
    const line = (a: [number, number], b: [number, number], col: string, w: number, dash?: string) => p.line(a[0], a[1], b[0], b[1], col, w, dash);
    const rect = (cA: number, cB: number, vA: number, vB: number) => {
      const [x1, y1] = P(cA, vA);
      const [x2, y2] = P(cB, vB);
      return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
    };
    if (d.kind === "dot" || (d.kind === "box" && d.opts.points)) {
      const sorted = sortNum(g.values);
      sorted.forEach((val, k) => {
        const [x, y] = P(c + jitter(k + i * 997) * half * (d.kind === "dot" ? 0.9 : 0.6), val);
        if (d.kind === "dot") {
          p.dot(x, y, 4, color);
          p.hit({ x: x - 6, y: y - 6, w: 12, h: 12, title: g.name, rows: [{ name: "Valor", color, value: fmt(val) }] });
        } else p.dot(x, y, 2.6, color, undefined);
      });
      if (d.kind === "dot") {
        line(P(c - half, s.mean), P(c + half, s.mean), t.ink, 2.5);
        const [mx, my] = P(c + half + 4, s.mean);
        p.text(mx + (horiz ? 0 : 0), my + (horiz ? -6 : 4), `x̄ ${fmt(s.mean)}`, { anchor: horiz ? "middle" : "start", fill: t.ink, size: 10.5, weight: 600 });
      }
    }
    if (d.kind === "violin") {
      const k = kde(g.values);
      const maxD = Math.max(...k.y) || 1;
      const side = (sign: number) => k.x.map((xv, j) => P(c + sign * (k.y[j] / maxD) * half * 1.25, xv));
      const pts = [...side(1), ...side(-1).reverse()];
      p.add(`<path d="M${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join("L")}Z" fill="${color}" fill-opacity="0.28" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`);
      line(P(c, s.whiskerLo), P(c, s.whiskerHi), t.ink2, 1.5);
      line(P(c, s.q1), P(c, s.q3), t.ink, 5);
      const [mx, my] = P(c, s.median);
      p.dot(mx, my, 3.5, t.surface, t.ink, 1.5);
      const box = rect(c - half, c + half, vt[0], vt[vt.length - 1]);
      p.hit({ ...box, title: g.name, rows: fiveRows(s, color) });
    }
    if (d.kind === "box") {
      // Caja Q1–Q3, mediana, bigotes hasta el último dato dentro de las vallas (1,5·RIC).
      const b = rect(c - half, c + half, s.q1, s.q3);
      p.add(`<rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(Math.max(b.h, 1))}" rx="3" fill="${color}" fill-opacity="0.2" stroke="${color}" stroke-width="2"/>`);
      line(P(c - half, s.median), P(c + half, s.median), t.ink, 2.5);
      line(P(c, s.q3), P(c, s.whiskerHi), color, 1.5);
      line(P(c, s.q1), P(c, s.whiskerLo), color, 1.5);
      line(P(c - half * 0.5, s.whiskerHi), P(c + half * 0.5, s.whiskerHi), color, 1.5);
      line(P(c - half * 0.5, s.whiskerLo), P(c + half * 0.5, s.whiskerLo), color, 1.5);
      if (d.opts.showMean) {
        const [mx, my] = P(c, s.mean);
        p.add(`<path d="M${r1(mx)},${r1(my - 5)}L${r1(mx + 5)},${r1(my)}L${r1(mx)},${r1(my + 5)}L${r1(mx - 5)},${r1(my)}Z" fill="${t.ink}" stroke="${t.surface}" stroke-width="1.5"/>`);
      }
      p.hit({ ...rect(c - half, c + half, s.whiskerLo, s.whiskerHi), title: g.name, rows: fiveRows(s, color) });
      for (const o of s.outliers) {
        const [x, y] = P(c, o);
        p.dot(x, y, 4, t.surface, color, 1.8);
        p.hit({ x: x - 7, y: y - 7, w: 14, h: 14, title: `${g.name}: atípico`, rows: [{ name: "Valor", color, value: fmt(o) }, { name: "Valla", color, value: o > s.q3 ? `> ${fmt(s.upperFence)}` : `< ${fmt(s.lowerFence)}` }] });
      }
      for (const o of s.extremes) {
        const [x, y] = P(c, o);
        p.dot(x, y, 4.5, color, t.surface, 1.5);
        p.hit({ x: x - 7, y: y - 7, w: 14, h: 14, title: `${g.name}: atípico extremo`, rows: [{ name: "Valor", color, value: fmt(o) }, { name: "Más de 3·RIC", color, value: o > s.q3 ? `> ${fmt(s.q3 + 3 * s.iqr)}` : `< ${fmt(s.q1 - 3 * s.iqr)}` }] });
      }
    }
  });
  let h = bottom + (horiz ? 40 : 30);
  const items: Parameters<Plot["legend"]>[0] = [];
  if (d.kind === "box") {
    if (d.opts.showMean) items.push({ name: "Media", color: t.ink, kind: "diamond" });
    if (groups.some((g) => g.s.outliers.length)) items.push({ name: "Atípico (> 1,5·RIC)", color: t.ink2, kind: "ring" });
    if (groups.some((g) => g.s.extremes.length)) items.push({ name: "Atípico extremo (> 3·RIC)", color: t.ink2, kind: "dot" });
  }
  if (items.length) h += p.legend(items, L, h + 4);
  return p.done(h + 4);
}

const fiveRows = (s: GroupS["s"], color: string) => [
  { name: "Máximo (bigote)", color, value: fmt(s.whiskerHi) },
  { name: "Q3", color, value: fmt(s.q3) },
  { name: "Mediana", color, value: fmt(s.median) },
  { name: "Q1", color, value: fmt(s.q1) },
  { name: "Mínimo (bigote)", color, value: fmt(s.whiskerLo) },
  { name: "Media", color, value: fmt(s.mean) },
  { name: "n", color, value: String(s.n) },
];

function stem(p: Plot, values: number[], name: string): StatChart {
  const t = p.t;
  const st = stemLeaf(values);
  const rowH = 22;
  const x0 = 70;
  p.text(x0 - 14, 18, "Tallo", { anchor: "end", fill: t.muted, size: 11 });
  p.text(x0 + 14, 18, `Hojas (${name})`, { anchor: "start", fill: t.muted, size: 11 });
  p.text(W - 18, 18, "n", { anchor: "end", fill: t.muted, size: 11 });
  const top = 30;
  p.line(x0, top - 4, x0, top + st.rows.length * rowH, t.axis, 1.5);
  st.rows.forEach((r, i) => {
    const y = top + i * rowH + 15;
    p.text(x0 - 14, y, String(r.stem), { anchor: "end", fill: t.ink, mono: true, size: 13, weight: 600 });
    p.text(x0 + 14, y, r.leaves.join(" "), { anchor: "start", fill: t.ink, mono: true, size: 13 });
    p.text(W - 18, y, String(r.leaves.length), { anchor: "end", fill: t.muted, size: 11 });
    if (i % 2 === 1) p.parts.splice(0, 0, `<rect x="16" y="${top + i * rowH}" width="${W - 32}" height="${rowH}" fill="${t.grid}" fill-opacity="0.45"/>`);
  });
  const h = top + st.rows.length * rowH + 12;
  p.text(16, h + 8, `Clave: ${st.key}`, { anchor: "start", fill: t.muted, size: 11 });
  return p.done(h + 20);
}

function qq(p: Plot, values: number[], name: string): StatChart {
  const t = p.t;
  const pts = qqPoints(values);
  const zs = pts.map((q) => q.z);
  const vs = pts.map((q) => q.v);
  const zt = niceTicks(Math.min(...zs), Math.max(...zs), 6);
  const vt = niceTicks(Math.min(...vs), Math.max(...vs), 5);
  const L = 16 + labelW(vt) + 8;
  const R = W - 18;
  const top = 16;
  const bottom = 250;
  const x = linear(zt[0], zt[zt.length - 1], L, R);
  const y = linear(vt[0], vt[vt.length - 1], bottom, top);
  p.yAxis(vt, y, L, R, name);
  p.xAxis(zt, x, top, bottom, "Cuantil teórico de la normal (z)");
  // Recta de referencia por los cuartiles (como qqline de R).
  const sorted = sortNum(values);
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const slope = (q3 - q1) / (2 * 0.6744897501960817);
  const mid = (q1 + q3) / 2;
  const za = zt[0];
  const zb = zt[zt.length - 1];
  p.add(`<clipPath id="qqc"><rect x="${L}" y="${top}" width="${R - L}" height="${bottom - top}"/></clipPath>`);
  p.add(`<line clip-path="url(#qqc)" x1="${r1(x(za))}" y1="${r1(y(mid + slope * za))}" x2="${r1(x(zb))}" y2="${r1(y(mid + slope * zb))}" stroke="${t.ink2}" stroke-width="1.5" stroke-dasharray="5 3"/>`);
  const color = t.series[0];
  for (const q of pts) {
    p.dot(x(q.z), y(q.v), 4, color, t.surface, 1);
    p.hit({ x: x(q.z) - 6, y: y(q.v) - 6, w: 12, h: 12, title: fmt(q.v), rows: [{ name: "z teórico", color, value: fmt(q.z) }] });
  }
  const r = regression(zs, vs)?.r ?? NaN;
  p.text(L + 8, top + 14, `r = ${fmt(r, 3)} ${r > 0.98 ? "· compatible con una normal" : r > 0.95 ? "· aproximadamente normal" : "· se aleja de la normal"}`, { anchor: "start", fill: t.ink, size: 11.5, weight: 600 });
  return p.done(bottom + 44);
}

// ---------------------------------------------------------------------------
// Categorías
// ---------------------------------------------------------------------------

type Cats = ReturnType<typeof categories>;

function bars(p: Plot, c: Cats, d: StatData): StatChart {
  const t = p.t;
  let labels = c.labels;
  let series = c.series;
  if (d.opts.sort) {
    const tot = labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
    const idx = labels.map((_, i) => i).sort((a, b) => tot[b] - tot[a]);
    labels = idx.map((i) => labels[i]);
    series = series.map((s) => ({ ...s, values: idx.map((i) => s.values[i]) }));
  }
  const stacked = !!d.opts.stacked && series.length > 1;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + Math.max(0, s.values[i]), 0));
  const minV = Math.min(0, ...series.flatMap((s) => s.values));
  const maxV = stacked ? Math.max(...totals) : Math.max(0, ...series.flatMap((s) => s.values));
  const vt = niceTicks(minV, maxV, 5);
  const R = W - 18;
  const maxLabel = Math.max(...labels.map((l) => tw(l, 11)));
  // Con nombres largos, barras horizontales (se leen sin girar el texto).
  const horiz = maxLabel > (R - 16 - labelW(vt)) / labels.length - 6;
  const top = 16;
  if (horiz) {
    const L = 16 + Math.min(170, maxLabel + 10);
    const rowH = Math.max(22, 14 + 12 * (stacked ? 1 : series.length));
    const bottom = top + rowH * labels.length;
    const x = linear(vt[0], vt[vt.length - 1], L, R);
    p.xAxis(vt, x, top, bottom, c.counted ? "Frecuencia" : series.length === 1 ? series[0].name : undefined);
    labels.forEach((lab, i) => {
      const y0 = top + rowH * i + 4;
      const h = rowH - 8;
      p.text(L - 8, y0 + h / 2 + 4, lab.length > 28 ? lab.slice(0, 27) + "…" : lab, { anchor: "end", fill: t.ink2 });
      let acc = 0;
      const bh = stacked ? h : (h - 2 * (series.length - 1)) / series.length;
      series.forEach((s, si) => {
        const val = s.values[i];
        const color = t.series[si % t.series.length];
        if (stacked) {
          p.bar(x(acc) + (acc ? 1 : 0), y0, x(acc + val) - x(acc) - (acc ? 1 : 0), h, color, si === series.length - 1 ? "right" : "right");
          acc += val;
        } else {
          const yy = y0 + si * (bh + 2);
          if (val >= 0) p.bar(x(0), yy, x(val) - x(0), bh, color, "right");
          else p.bar(x(val), yy, x(0) - x(val), bh, color, "left");
        }
      });
      p.hit({ x: L, y: y0 - 4, w: R - L, h: rowH, title: lab, rows: series.map((s, si) => ({ name: s.name, color: t.series[si % t.series.length], value: fmt(s.values[i]) })) });
    });
    let hh = bottom + 40;
    if (series.length > 1) hh += p.legend(series.map((s, i) => ({ name: s.name, color: t.series[i % t.series.length], kind: "rect" as const })), L, hh + 4);
    return p.done(hh + 4);
  }
  const L = 16 + labelW(vt) + (c.counted || series.length === 1 ? 8 : 0);
  const bottom = 250;
  const y = linear(vt[0], vt[vt.length - 1], bottom, top);
  p.yAxis(vt, y, L, R, c.counted ? "Frecuencia" : series.length === 1 ? series[0].name : undefined);
  const band = (R - L) / labels.length;
  const groupW = Math.min(band * 0.72, 30 * (stacked ? 1 : series.length) + 6);
  labels.forEach((lab, i) => {
    const cx = L + band * (i + 0.5);
    p.text(cx, bottom + 15, lab, { fill: t.ink2 });
    let acc = 0;
    const bw = stacked ? groupW : (groupW - 2 * (series.length - 1)) / series.length;
    series.forEach((s, si) => {
      const val = s.values[i];
      const color = t.series[si % t.series.length];
      if (stacked) {
        // Segmentos apilados separados por 2 px del color de fondo.
        const yTop = y(acc + val);
        p.bar(cx - groupW / 2, yTop, groupW, y(acc) - yTop - (acc ? 2 : 0), color, "up");
        acc += val;
      } else {
        const xx = cx - groupW / 2 + si * (bw + 2);
        if (val >= 0) p.bar(xx, y(val), bw, y(0) - y(val), color, "up");
        else p.bar(xx, y(0), bw, y(val) - y(0), color, "down");
      }
    });
    p.hit({ x: L + band * i, y: top, w: band, h: bottom - top, title: lab, rows: [...series.map((s, si) => ({ name: s.name, color: t.series[si % t.series.length], value: fmt(s.values[i]) })), ...(stacked ? [{ name: "Total", color: t.ink, value: fmt(totals[i]) }] : [])] });
  });
  p.line(L, y(0), R, y(0), t.axis, 1);
  let h = bottom + 34;
  if (series.length > 1) h += p.legend(series.map((s, i) => ({ name: s.name, color: t.series[i % t.series.length], kind: "rect" as const })), L, h + 4);
  return p.done(h + 4);
}

function pareto(p: Plot, c: Cats): StatChart {
  const t = p.t;
  const vals = c.series[0].values.map((v, i) => ({ label: c.labels[i], v: Math.max(0, v) })).sort((a, b) => b.v - a.v);
  const total = vals.reduce((a, x) => a + x.v, 0) || 1;
  // Un solo eje (0–100 %): barras en % del total y la línea del % acumulado.
  const vt = [0, 20, 40, 60, 80, 100];
  const L = 16 + labelW(vt) + 12;
  const R = W - 18;
  const top = 16;
  const bottom = 250;
  const y = linear(0, 100, bottom, top);
  p.yAxis(vt, y, L, R, "% del total", (v) => `${v} %`);
  const band = (R - L) / vals.length;
  const bw = Math.min(band * 0.72, 56);
  let acc = 0;
  const pts: [number, number, number][] = [];
  const color = t.series[0];
  vals.forEach((x, i) => {
    const share = (x.v / total) * 100;
    const before = acc;
    acc += share;
    const cx = L + band * (i + 0.5);
    // Las causas que llegan hasta el 80 % (las «pocas vitales») en color; el resto, más claras.
    p.bar(cx - bw / 2, y(share), bw, y(0) - y(share), color, "up", before < 80 ? 1 : 0.4);
    const lab = x.label.length > Math.max(4, Math.floor(band / 6.2)) ? x.label.slice(0, Math.max(3, Math.floor(band / 6.2) - 1)) + "…" : x.label;
    p.text(cx, bottom + 15, lab, { fill: t.ink2 });
    pts.push([cx, y(acc), acc]);
    p.hit({ x: L + band * i, y: top, w: band, h: bottom - top, title: x.label, rows: [{ name: "Valor", color, value: fmt(x.v) }, { name: "% del total", color, value: pct(share / 100) }, { name: "% acumulado", color: t.ink, value: pct(acc / 100) }] });
  });
  p.line(L, y(80), R, y(80), t.muted, 1, "3 3");
  p.text(R, y(80) - 4, "80 %", { anchor: "end", fill: t.muted, size: 10.5 });
  p.add(`<polyline points="${pts.map(([x, yy]) => `${r1(x)},${r1(yy)}`).join(" ")}" fill="none" stroke="${t.ink}" stroke-width="2" stroke-linejoin="round"/>`);
  for (const [x, yy] of pts) p.dot(x, yy, 4, t.ink, t.surface, 1.5);
  p.line(L, bottom, R, bottom, t.axis, 1);
  let h = bottom + 34;
  h += p.legend([{ name: "% del total", color, kind: "rect" }, { name: "% acumulado", color: t.ink, kind: "line" }], L, h + 4);
  return p.done(h + 4);
}

function pie(p: Plot, c: Cats): StatChart {
  const t = p.t;
  let items = c.labels.map((label, i) => ({ label, v: Math.max(0, c.series[0].values[i]) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  // Más de 6 categorías no se distinguen en un círculo: el resto va a «Otros».
  if (items.length > 6) {
    const rest = items.slice(5).reduce((a, x) => a + x.v, 0);
    items = [...items.slice(0, 5), { label: "Otros", v: rest }];
  }
  // «Otros» siempre al final.
  items = [...items.filter((x) => x.label !== "Otros"), ...items.filter((x) => x.label === "Otros")];
  const total = items.reduce((a, x) => a + x.v, 0) || 1;
  const cx = 170;
  const cy = 150;
  const ro = 118;
  const ri = 70;
  let a0 = -Math.PI / 2;
  items.forEach((it, i) => {
    const color = t.series[i % t.series.length];
    const a1 = a0 + (it.v / total) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const pt = (r: number, a: number) => `${r1(cx + r * Math.cos(a))},${r1(cy + r * Math.sin(a))}`;
    const full = items.length === 1;
    const d = full
      ? `M${cx - ro},${cy}A${ro},${ro} 0 1 1 ${cx + ro},${cy}A${ro},${ro} 0 1 1 ${cx - ro},${cy}M${cx - ri},${cy}A${ri},${ri} 0 1 0 ${cx + ri},${cy}A${ri},${ri} 0 1 0 ${cx - ri},${cy}Z`
      : `M${pt(ro, a0)}A${ro},${ro} 0 ${large} 1 ${pt(ro, a1)}L${pt(ri, a1)}A${ri},${ri} 0 ${large} 0 ${pt(ri, a0)}Z`;
    p.add(`<path d="${d}" fill="${color}" stroke="${t.surface}" stroke-width="2" fill-rule="evenodd"/>`);
    const mid = (a0 + a1) / 2;
    const share = it.v / total;
    if (share >= 0.05) p.text(cx + ((ro + ri) / 2) * Math.cos(mid), cy + ((ro + ri) / 2) * Math.sin(mid) + 4, pct(share), { fill: "#ffffff", size: 11, weight: 600 });
    p.hit({ x: cx + ((ro + ri) / 2) * Math.cos(mid) - 22, y: cy + ((ro + ri) / 2) * Math.sin(mid) - 22, w: 44, h: 44, title: it.label, rows: [{ name: "Valor", color, value: fmt(it.v) }, { name: "%", color, value: pct(share) }] });
    // Leyenda con valor y porcentaje a la derecha (las etiquetas no dependen solo del color).
    const ly = 50 + i * 30;
    p.add(`<rect x="330" y="${ly - 9}" width="12" height="12" rx="3" fill="${color}"/>`);
    p.text(350, ly + 1, it.label, { anchor: "start", fill: t.ink, size: 12.5 });
    p.text(W - 18, ly + 1, `${fmt(it.v)} · ${pct(share)}`, { anchor: "end", fill: t.ink2, size: 12 });
    a0 = a1;
  });
  p.text(cx, cy - 2, fmt(total), { fill: t.ink, size: 20, weight: 700 });
  p.text(cx, cy + 16, "total", { fill: t.muted, size: 11 });
  return p.done(300);
}

// ---------------------------------------------------------------------------
// Relación
// ---------------------------------------------------------------------------

function scatter(p: Plot, pr: ReturnType<typeof pairs>, d: StatData): StatChart {
  const t = p.t;
  const xs = pr.groups.flatMap((g) => g.x);
  const ys = pr.groups.flatMap((g) => g.y);
  const xt = niceTicks(Math.min(...xs), Math.max(...xs), 6);
  const yt = niceTicks(Math.min(...ys), Math.max(...ys), 5);
  const L = 16 + labelW(yt) + 10;
  const R = W - 18;
  const top = 34;
  const bottom = 270;
  const x = linear(xt[0], xt[xt.length - 1], L, R);
  const y = linear(yt[0], yt[yt.length - 1], bottom, top);
  p.yAxis(yt, y, L, R, pr.yName);
  p.xAxis(xt, x, top, bottom, pr.xName);
  const notes: string[] = [];
  pr.groups.forEach((g, gi) => {
    const color = t.series[gi % t.series.length];
    g.x.forEach((xv, i) => {
      p.dot(x(xv), y(g.y[i]), 4, color, t.surface, 1);
      p.hit({ x: x(xv) - 6, y: y(g.y[i]) - 6, w: 12, h: 12, title: g.name || `${pr.xName} ${fmt(xv)}`, rows: [{ name: pr.xName, color, value: fmt(xv) }, { name: pr.yName, color, value: fmt(g.y[i]) }] });
    });
    const reg = d.opts.trend ? regression(g.x, g.y) : null;
    if (reg) {
      const a = xt[0];
      const b = xt[xt.length - 1];
      p.add(`<clipPath id="sc${gi}"><rect x="${L}" y="${top}" width="${R - L}" height="${bottom - top}"/></clipPath>`);
      p.add(`<line clip-path="url(#sc${gi})" x1="${r1(x(a))}" y1="${r1(y(reg.intercept + reg.slope * a))}" x2="${r1(x(b))}" y2="${r1(y(reg.intercept + reg.slope * b))}" stroke="${pr.groups.length > 1 ? color : t.ink}" stroke-width="2" stroke-opacity="0.8"/>`);
      notes.push(`${g.name ? g.name + ": " : ""}y = ${fmt(reg.slope, 3)}x ${reg.intercept < 0 ? "−" : "+"} ${fmt(Math.abs(reg.intercept), 3)} · r = ${fmt(reg.r, 3)} · R² = ${fmt(reg.r2, 3)}`);
    }
  });
  notes.slice(0, 2).forEach((n, i) => p.text(L, 14 + i * 15, n, { anchor: "start", fill: t.ink, size: 11.5, weight: i === 0 ? 600 : 400 }));
  let h = bottom + 40;
  if (pr.groups.length > 1) h += p.legend(pr.groups.map((g, i) => ({ name: g.name, color: t.series[i % t.series.length], kind: "dot" as const })), L, h + 4);
  return p.done(h + 4);
}

function lines(p: Plot, c: Cats): StatChart {
  const t = p.t;
  const all = c.series.flatMap((s) => s.values);
  const vt = niceTicks(Math.min(0, ...all) < 0 ? Math.min(...all) : Math.min(...all) * 0.9, Math.max(...all), 5);
  const L = 16 + labelW(vt) + 8;
  const direct = c.series.length <= 4;
  const R = W - 18 - (direct ? Math.min(110, Math.max(...c.series.map((s) => tw(s.name, 11.5))) + 12) : 0);
  const top = 16;
  const bottom = 250;
  const step = c.labels.length > 1 ? (R - L) / (c.labels.length - 1) : 0;
  const x = (i: number) => (c.labels.length > 1 ? L + step * i : (L + R) / 2);
  const y = linear(vt[0], vt[vt.length - 1], bottom, top);
  p.yAxis(vt, y, L, R, c.series.length === 1 ? c.series[0].name : undefined);
  const every = Math.ceil(c.labels.length / 12);
  c.labels.forEach((lab, i) => i % every === 0 && p.text(x(i), bottom + 15, lab, { fill: t.ink2 }));
  c.series.forEach((s, si) => {
    const color = t.series[si % t.series.length];
    p.add(`<polyline points="${s.values.map((v, i) => `${r1(x(i))},${r1(y(v))}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
    s.values.forEach((v, i) => p.dot(x(i), y(v), 4, color, t.surface, 1.5));
    if (direct && s.values.length) p.text(R + 8, y(s.values[s.values.length - 1]) + 4, s.name, { anchor: "start", fill: t.ink2, size: 11.5 });
  });
  c.labels.forEach((lab, i) => {
    const half = step / 2 || 20;
    p.hit({ x: x(i) - half, y: top, w: half * 2, h: bottom - top, title: lab, crossX: x(i), rows: c.series.map((s, si) => ({ name: s.name, color: t.series[si % t.series.length], value: fmt(s.values[i]) })) });
  });
  let h = bottom + 34;
  if (c.series.length > 1) h += p.legend(c.series.map((s, i) => ({ name: s.name, color: t.series[i % t.series.length], kind: "line" as const })), L, h + 4);
  return p.done(h + 4);
}
