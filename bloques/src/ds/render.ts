// Dibujo de estructuras de datos como SVG (el mismo para la pantalla, PNG/SVG y el PDF).

import { layoutGraph, layoutTree } from "./layout";
import { treeStats, type DSData, type Mark, type Parsed, type TNode, type Val } from "./model";

interface Palette {
  node: string;
  stroke: string;
  ink: string;
  muted: string;
  edge: string;
  shadow: string | null;
  accent: string;
  /** Relleno, borde y tinta de cada resaltado (la tinta contrasta con su relleno). */
  marks: Record<Exclude<Mark, "">, { fill: string; stroke: string; ink: string }>;
}

const LIGHT: Palette = {
  node: "#ffffff",
  stroke: "#cfcdc8",
  ink: "#37352f",
  muted: "#787774",
  edge: "#a8a59f",
  shadow: "rgba(15,15,15,0.07)",
  accent: "#2383e2",
  marks: {
    hl: { fill: "#e3f0fb", stroke: "#2383e2", ink: "#17589a" },
    ok: { fill: "#e6f2e8", stroke: "#448361", ink: "#2c5e3f" },
    bad: { fill: "#fbe7e6", stroke: "#d44c47", ink: "#a3302b" },
  },
};

const DARK: Palette = {
  node: "#2b2b2b",
  stroke: "#4f4f4d",
  ink: "#e6e6e4",
  muted: "#8d8c88",
  edge: "#73726e",
  shadow: null,
  accent: "#5aa5e0",
  marks: {
    hl: { fill: "#1d3446", stroke: "#5aa5e0", ink: "#a9d3f5" },
    ok: { fill: "#1d3324", stroke: "#5bb37a", ink: "#a6dfb7" },
    bad: { fill: "#3d2020", stroke: "#e2716c", ink: "#f5b4af" },
  },
};

const FONT = "Inter, 'Segoe UI', system-ui, -apple-system, sans-serif";
const W = 680; // ancho a partir del cual se parten arreglos y listas en varias filas

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Ancho aproximado de un texto en Inter (no hay DOM en el PDF ni en las pruebas). */
export function textWidth(s: string, size = 14, bold = false): number {
  let w = 0;
  for (const ch of s) {
    if (/[ .,:;'!|il1]/.test(ch)) w += 0.3;
    else if (/[mwMW@%]/.test(ch)) w += 0.86;
    else if (/[A-ZÁÉÍÓÚÑ0-9#]/.test(ch)) w += 0.66;
    else if (/[⺀-￿]/.test(ch)) w += 1;
    else w += 0.57;
  }
  return w * size * (bold ? 1.07 : 1);
}

class Svg {
  parts: string[] = [];
  minX = Infinity;
  minY = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;
  constructor(
    public p: Palette,
    /** Con `interactive`, cada elemento va en un <g data-ref> para poder seleccionarlo. */
    public interactive = false,
  ) {}
  open(ref: string) {
    if (this.interactive) this.parts.push(`<g data-ref="${esc(ref)}">`);
  }
  close() {
    if (this.interactive) this.parts.push(`</g>`);
  }
  /** Zona de clic invisible y ancha sobre una arista. */
  hit(d: string) {
    if (this.interactive) this.parts.push(`<path d="${d}" fill="none" stroke="rgba(0,0,0,0)" stroke-width="14" class="ds-hit"/>`);
  }
  grow(x1: number, y1: number, x2: number, y2: number) {
    this.minX = Math.min(this.minX, x1, x2);
    this.minY = Math.min(this.minY, y1, y2);
    this.maxX = Math.max(this.maxX, x1, x2);
    this.maxY = Math.max(this.maxY, y1, y2);
  }
  inkOf(m: Mark) {
    return m ? this.p.marks[m].ink : this.p.ink;
  }
  style(m: Mark) {
    return m ? { fill: this.p.marks[m].fill, stroke: this.p.marks[m].stroke, sw: 1.8 } : { fill: this.p.node, stroke: this.p.stroke, sw: 1.2 };
  }
  rect(x: number, y: number, w: number, h: number, rx: number, m: Mark | { fill: string; stroke: string; sw: number }, shadow = true) {
    const s = typeof m === "string" ? this.style(m) : m;
    if (shadow && this.p.shadow) this.parts.push(`<rect x="${r1(x)}" y="${r1(y + 1.5)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${this.p.shadow}"/>`);
    this.parts.push(`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.sw}"/>`);
    this.grow(x, y, x + w, y + h + 1.5);
  }
  circle(cx: number, cy: number, r: number, m: Mark, shadow = true) {
    const s = this.style(m);
    if (shadow && this.p.shadow) this.parts.push(`<circle cx="${r1(cx)}" cy="${r1(cy + 1.5)}" r="${r}" fill="${this.p.shadow}"/>`);
    this.parts.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.sw}"/>`);
    this.grow(cx - r, cy - r, cx + r, cy + r + 1.5);
  }
  ring(cx: number, cy: number, r: number, color: string, sw = 1.2) {
    this.parts.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}"/>`);
    this.grow(cx - r, cy - r, cx + r, cy + r);
  }
  dot(cx: number, cy: number, r: number, color: string) {
    this.parts.push(`<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r}" fill="${color}"/>`);
  }
  text(x: number, y: number, s: string, o: { size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number } = {}) {
    const size = o.size ?? 14;
    const anchor = o.anchor ?? "middle";
    const w = textWidth(s, size);
    const x1 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    this.grow(x1, y - size * 0.6, x1 + w, y + size * 0.6);
    // y es el centro vertical del texto: se compensa la línea base (0,35 em en Inter).
    this.parts.push(
      `<text x="${r1(x)}" y="${r1(y + size * 0.35)}" font-size="${size}" text-anchor="${anchor}" fill="${o.fill ?? this.p.ink}"${o.weight ? ` font-weight="${o.weight}"` : ""}>${esc(s)}</text>`,
    );
  }
  line(x1: number, y1: number, x2: number, y2: number, color: string, sw = 1.4, dash?: string) {
    this.parts.push(`<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    this.grow(x1, y1, x2, y2);
  }
  path(d: string, color: string, sw = 1.4, fill = "none") {
    this.parts.push(`<path d="${d}" fill="${fill}" stroke="${fill === "none" ? color : "none"}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  /** Punta de flecha en (x, y) apuntando en la dirección (dx, dy). */
  head(x: number, y: number, dx: number, dy: number, color: string, size = 7) {
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const bx = x - ux * size;
    const by = y - uy * size;
    const px = -uy * size * 0.55;
    const py = ux * size * 0.55;
    this.parts.push(`<path d="M${r1(x)} ${r1(y)} L${r1(bx + px)} ${r1(by + py)} L${r1(bx - px)} ${r1(by - py)} Z" fill="${color}"/>`);
    this.grow(x, y, bx, by);
  }
  arrow(x1: number, y1: number, x2: number, y2: number, color: string, sw = 1.4) {
    const d = Math.hypot(x2 - x1, y2 - y1) || 1;
    this.line(x1, y1, x2 - ((x2 - x1) / d) * 5, y2 - ((y2 - y1) / d) * 5, color, sw);
    this.head(x2, y2, x2 - x1, y2 - y1, color);
  }
  /** Flecha por una polilínea con esquinas redondeadas. */
  route(pts: [number, number][], color: string, sw = 1.4, radius = 8) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1];
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      const a = Math.min(radius, Math.hypot(x - px, y - py) / 2);
      const b = Math.min(radius, Math.hypot(nx - x, ny - y) / 2);
      const ax = x - Math.sign(x - px) * a;
      const ay = y - Math.sign(y - py) * a;
      const bx = x + Math.sign(nx - x) * b;
      const by = y + Math.sign(ny - y) * b;
      d += ` L${r1(ax)} ${r1(ay)} Q${r1(x)} ${r1(y)} ${r1(bx)} ${r1(by)}`;
    }
    const [lx, ly] = pts[pts.length - 1];
    const [qx, qy] = pts[pts.length - 2];
    const dd = Math.hypot(lx - qx, ly - qy) || 1;
    d += ` L${r1(lx - ((lx - qx) / dd) * 5)} ${r1(ly - ((ly - qy) / dd) * 5)}`;
    this.path(d, color, sw);
    for (const [x, y] of pts) this.grow(x, y, x, y);
    this.head(lx, ly, lx - qx, ly - qy, color);
  }
  /** Nodo con su texto: círculo si la etiqueta es corta, píldora si no. */
  node(cx: number, cy: number, label: string, m: Mark) {
    const w = nodeWidth(label);
    if (w <= 40) this.circle(cx, cy, 20, m);
    else this.rect(cx - w / 2, cy - 18, w, 36, 18, m);
    this.text(cx, cy, label, { fill: this.inkOf(m), weight: m ? 600 : 500 });
  }
}

export const nodeWidth = (label: string) => {
  const t = textWidth(label, 14);
  return t + 18 <= 40 ? 40 : t + 26;
};

const cellW = (s: string, min = 44, pad = 22) => Math.max(min, textWidth(s, 14) + pad);

// ---------------------------------------------------------------------------

export function renderDS(parsed: Parsed, opts: { dark?: boolean; data?: DSData; interactive?: boolean } = {}): { svg: string; width: number; height: number } {
  const p = opts.dark ? DARK : LIGHT;
  const g = new Svg(p, !!opts.interactive);
  let stats = "";
  switch (parsed.kind) {
    case "array":
      stats = drawArray(g, parsed.values, parsed.pointers, 0);
      break;
    case "matrix":
      stats = drawMatrix(g, parsed.rows);
      break;
    case "linked":
      stats = drawLinked(g, parsed.values, parsed.variant);
      break;
    case "stack":
      stats = drawStack(g, parsed.values);
      break;
    case "queue":
      stats = drawQueue(g, parsed.values);
      break;
    case "binary":
    case "bst":
    case "heap":
    case "tree":
    case "trie":
      stats = drawTree(g, parsed);
      break;
    case "graph":
      stats = drawGraph(g, parsed.nodes, parsed.edges, parsed.directed);
      break;
    case "hash":
      stats = drawHash(g, parsed.buckets, parsed.numeric);
      break;
  }
  if (!isFinite(g.minX)) {
    g.text(0, 0, "Vacío", { fill: p.muted, size: 13 });
  }
  if (stats) g.text(g.minX, g.maxY + 22, stats, { size: 12, fill: p.muted, anchor: "start" });
  const pad = 14;
  const x = g.minX - pad;
  const y = g.minY - pad;
  const w = g.maxX - g.minX + pad * 2;
  const h = g.maxY - g.minY + pad * 2;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(x)} ${r1(y)} ${r1(w)} ${r1(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" font-family="${FONT}">` +
    g.parts.join("") +
    `</svg>`;
  return { svg, width: w, height: h };
}

// ---------------------------------------------------------------------------
// Arreglos y matrices
// ---------------------------------------------------------------------------

function drawArray(g: Svg, vals: Val[], pointers: { name: string; index: number }[], y0: number, caption?: string, refOf: (v: Val, i: number) => string = (_, i) => `v:${i}`): string {
  const h = 44;
  const gap = 6;
  const top = pointers.length ? 38 : 0;
  const rowH = top + h + 30;
  let x = 0;
  let row = 0;
  const pos: { x: number; y: number; w: number }[] = [];
  for (const v of vals) {
    const w = cellW(v.text);
    if (x > 0 && x + w > W) {
      x = 0;
      row++;
    }
    pos.push({ x, y: y0 + (caption ? 22 : 0) + row * rowH + top, w });
    x += w + gap;
  }
  if (caption) g.text(0, y0 + 4, caption, { size: 12, fill: g.p.muted, anchor: "start", weight: 600 });
  vals.forEach((v, i) => {
    const c = pos[i];
    g.open(refOf(v, i));
    g.rect(c.x, c.y, c.w, h, 7, v.mark);
    g.text(c.x + c.w / 2, c.y + h / 2, v.text, { fill: g.inkOf(v.mark), weight: v.mark ? 600 : 500 });
    g.close();
    g.text(c.x + c.w / 2, c.y + h + 13, String(i), { size: 11, fill: g.p.muted });
  });
  const byIndex = new Map<number, string[]>();
  for (const pt of pointers) byIndex.set(pt.index, [...(byIndex.get(pt.index) ?? []), pt.name]);
  for (const [i, names] of byIndex) {
    const c = pos[i];
    const cx = c.x + c.w / 2;
    g.text(cx, c.y - 30, names.join(", "), { size: 12, fill: g.p.accent, weight: 600 });
    g.arrow(cx, c.y - 21, cx, c.y - 4, g.p.accent, 1.6);
  }
  return caption ? "" : `n = ${vals.length}`;
}

function drawMatrix(g: Svg, rows: Val[][]): string {
  const cols = Math.max(0, ...rows.map((r) => r.length));
  const cw = Math.max(40, ...rows.flat().map((v) => textWidth(v.text) + 18));
  const ch = 36;
  const gap = 3;
  for (let j = 0; j < cols; j++) g.text(j * (cw + gap) + cw / 2, -12, String(j), { size: 11, fill: g.p.muted });
  rows.forEach((r, i) => {
    const y = i * (ch + gap);
    g.text(-12, y + ch / 2, String(i), { size: 11, fill: g.p.muted, anchor: "end" });
    for (let j = 0; j < cols; j++) {
      const x = j * (cw + gap);
      const v = r[j];
      if (!v) {
        g.parts.push(`<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="5" fill="none" stroke="${g.p.stroke}" stroke-dasharray="3 3"/>`);
        continue;
      }
      g.open(`c:${i}:${j}`);
      g.rect(x, y, cw, ch, 5, v.mark, false);
      g.text(x + cw / 2, y + ch / 2, v.text, { fill: g.inkOf(v.mark), weight: v.mark ? 600 : 400 });
      g.close();
    }
  });
  return `${rows.length} × ${cols}`;
}

// ---------------------------------------------------------------------------
// Listas, pilas y colas
// ---------------------------------------------------------------------------

function drawLinked(g: Svg, vals: Val[], variant: "simple" | "doble" | "circular"): string {
  const h = 40;
  const ptr = 22;
  const gap = 38;
  const doubly = variant === "doble";
  const rowH = h + 64;
  const nodes: { x: number; y: number; w: number; vw: number }[] = [];
  let x = doubly ? 54 : 0;
  let row = 0;
  for (const v of vals) {
    const vw = Math.max(40, textWidth(v.text) + 20);
    const w = vw + ptr + (doubly ? ptr : 0);
    if (nodes.length && x + w > W) {
      x = 0;
      row++;
    }
    nodes.push({ x, y: 30 + row * rowH, w, vw });
    x += w + gap;
  }
  const c = g.p;
  vals.forEach((v, i) => {
    const n = nodes[i];
    g.open(`v:${i}`);
    g.rect(n.x, n.y, n.w, h, 7, v.mark);
    const vx = n.x + (doubly ? ptr : 0);
    const stroke = v.mark ? c.marks[v.mark].stroke : c.stroke;
    if (doubly) g.line(vx, n.y + 1, vx, n.y + h - 1, stroke, 1);
    g.line(vx + n.vw, n.y + 1, vx + n.vw, n.y + h - 1, stroke, 1);
    g.text(vx + n.vw / 2, n.y + h / 2, v.text, { fill: g.inkOf(v.mark), weight: v.mark ? 600 : 500 });
    g.dot(vx + n.vw + ptr / 2, n.y + h / 2, 3, c.ink);
    if (doubly) g.dot(n.x + ptr / 2, n.y + h / 2, 3, c.ink);
    g.close();
  });
  // Enlaces
  for (let i = 0; i < vals.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const ax = a.x + a.w - ptr / 2;
    const ay = a.y + h / 2;
    if (a.y === b.y) {
      g.arrow(ax, ay - (doubly ? 6 : 0), b.x - 1, b.y + h / 2 - (doubly ? 6 : 0), c.edge);
      if (doubly) g.arrow(b.x + ptr / 2, b.y + h / 2 + 6, a.x + a.w + 1, ay + 6, c.edge);
    } else {
      const midY = a.y + h + (rowH - h) / 2;
      g.route([[ax, ay], [a.x + a.w + 14, ay], [a.x + a.w + 14, midY], [b.x - 18, midY], [b.x - 18, b.y + h / 2], [b.x - 1, b.y + h / 2]], c.edge);
    }
  }
  if (vals.length) {
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    g.text(first.x + first.w / 2, first.y - 24, "cabeza", { size: 12, fill: c.accent, weight: 600 });
    g.arrow(first.x + first.w / 2, first.y - 15, first.x + first.w / 2, first.y - 3, c.accent, 1.6);
    if (doubly && vals.length > 1) {
      g.text(last.x + last.w / 2, last.y - 24, "cola", { size: 12, fill: c.accent, weight: 600 });
      g.arrow(last.x + last.w / 2, last.y - 15, last.x + last.w / 2, last.y - 3, c.accent, 1.6);
    }
    const lx = last.x + last.w - ptr / 2;
    const ly = last.y + h / 2;
    if (variant === "circular") {
      const bottom = last.y + h + 22;
      g.route([[lx, ly], [last.x + last.w + 16, ly], [last.x + last.w + 16, bottom], [first.x - 18, bottom], [first.x - 18, first.y + h / 2], [first.x - 1, first.y + h / 2]], c.accent);
    } else {
      g.arrow(lx, ly - (doubly ? 6 : 0), last.x + last.w + 30, ly - (doubly ? 6 : 0), c.edge);
      g.text(last.x + last.w + 34, ly - (doubly ? 6 : 0), "null", { size: 12, fill: c.muted, anchor: "start" });
      if (doubly) {
        g.arrow(first.x + ptr / 2, first.y + h / 2 + 6, first.x - 30, first.y + h / 2 + 6, c.edge);
        g.text(first.x - 34, first.y + h / 2 + 6, "null", { size: 12, fill: c.muted, anchor: "end" });
      }
    }
  }
  return `n = ${vals.length} · ${variant === "doble" ? "doblemente enlazada" : variant === "circular" ? "circular" : "simplemente enlazada"}`;
}

function drawStack(g: Svg, vals: Val[]): string {
  const w = Math.max(104, ...vals.map((v) => textWidth(v.text) + 40));
  const h = 36;
  const gap = 5;
  const c = g.p;
  const n = vals.length;
  const inner = Math.max(n * (h + gap) - gap, 36);
  const top = 26;
  // Recipiente en forma de U
  g.grow(-10, top - 14, w + 10, top + inner + 10);
  g.parts.push(`<path d="M-10 ${top - 14} L-10 ${top + inner + 10 - 10} Q-10 ${top + inner + 10} 0 ${top + inner + 10} L${w} ${top + inner + 10} Q${w + 10} ${top + inner + 10} ${w + 10} ${top + inner} L${w + 10} ${top - 14}" fill="none" stroke="${c.muted}" stroke-width="1.6" stroke-linecap="round"/>`);
  if (!n) g.text(w / 2, top + inner / 2, "Pila vacía", { size: 13, fill: c.muted });
  vals.forEach((v, i) => {
    const y = top + inner - (i + 1) * (h + gap) + gap;
    g.open(`v:${i}`);
    g.rect(0, y, w, h, 6, v.mark);
    g.text(w / 2, y + h / 2, v.text, { fill: g.inkOf(v.mark), weight: v.mark ? 600 : 500 });
    g.close();
  });
  if (n) {
    const y = top + h / 2;
    g.arrow(w + 62, y, w + 16, y, c.accent, 1.6);
    g.text(w + 68, y, "cima", { size: 12, fill: c.accent, weight: 600, anchor: "start" });
  }
  return n ? `tamaño ${n} · cima: ${vals[n - 1].text}` : "tamaño 0";
}

function drawQueue(g: Svg, vals: Val[]): string {
  const h = 40;
  const gap = 5;
  const c = g.p;
  let x = 0;
  const pos = vals.map((v) => {
    const w = cellW(v.text, 52, 26);
    const p = { x, w };
    x += w + gap;
    return p;
  });
  const end = Math.max(x - gap, 60);
  // Tubo
  g.line(-16, -7, end + 16, -7, c.muted, 1.6);
  g.line(-16, h + 7, end + 16, h + 7, c.muted, 1.6);
  if (!vals.length) g.text(end / 2, h / 2, "Cola vacía", { size: 13, fill: c.muted });
  vals.forEach((v, i) => {
    g.open(`v:${i}`);
    g.rect(pos[i].x, 0, pos[i].w, h, 6, v.mark);
    g.text(pos[i].x + pos[i].w / 2, h / 2, v.text, { fill: g.inkOf(v.mark), weight: v.mark ? 600 : 500 });
    g.close();
  });
  g.arrow(-22, h / 2, -70, h / 2, c.edge, 1.6);
  g.text(-46, h / 2 - 14, "sale", { size: 11, fill: c.muted });
  g.arrow(end + 70, h / 2, end + 22, h / 2, c.edge, 1.6);
  g.text(end + 46, h / 2 - 14, "entra", { size: 11, fill: c.muted });
  if (vals.length) {
    const f = pos[0];
    const l = pos[pos.length - 1];
    g.arrow(f.x + f.w / 2, h + 30, f.x + f.w / 2, h + 10, c.accent, 1.6);
    g.text(f.x + f.w / 2, h + 40, "frente", { size: 12, fill: c.accent, weight: 600 });
    if (vals.length > 1) {
      g.arrow(l.x + l.w / 2, h + 30, l.x + l.w / 2, h + 10, c.accent, 1.6);
      g.text(l.x + l.w / 2, h + 40, "final", { size: 12, fill: c.accent, weight: 600 });
    }
  }
  return vals.length ? `tamaño ${vals.length} · frente: ${vals[0].text}` : "tamaño 0";
}

// ---------------------------------------------------------------------------
// Árboles
// ---------------------------------------------------------------------------

function drawTree(g: Svg, parsed: Extract<Parsed, { root: TNode | null }>): string {
  const c = g.p;
  const root = parsed.root;
  if (!root) {
    g.text(0, 0, "Árbol vacío", { size: 13, fill: c.muted });
    return "";
  }
  const trie = parsed.kind === "trie";
  const virtualRoot = parsed.kind === "tree" && root.label === "" && root.children.length > 1;
  const width = (n: TNode) => (trie && n === root ? 16 : nodeWidth(n.label));
  const placed = layoutTree(root, width, { gap: trie ? 14 : 18, level: trie ? 62 : 72, phantom: 40 });
  const shown = placed.filter((p) => !(virtualRoot && p.node === root));
  // Ruta de cada nodo (índices de hijo desde la raíz, contando los huecos): su referencia.
  const paths = new Map<TNode, string>();
  const walk = (n: TNode, path: string) => {
    paths.set(n, path);
    n.children.forEach((k, i) => k && walk(k, path === "" ? String(i) : `${path}.${i}`));
  };
  walk(root, "");
  const refOf = (n: TNode) => (n.src !== undefined ? `s:${n.src}` : `n:${paths.get(n)}`);
  const yOff = virtualRoot ? -72 : 0;
  // Aristas por debajo de los nodos
  for (const p of shown) {
    if (!p.parent || (virtualRoot && p.parent.node === root)) continue;
    const pr = p.parent.node === root && trie ? 8 : 20;
    const dx = p.x - p.parent.x;
    const dy = p.y - p.parent.y;
    const d = Math.hypot(dx, dy) || 1;
    const hl = p.node.mark && p.parent.node.mark ? c.marks[p.node.mark].stroke : c.edge;
    g.line(p.parent.x + (dx / d) * pr, p.parent.y + yOff + (dy / d) * pr, p.x - (dx / d) * 19, p.y + yOff - (dy / d) * 19, hl, hl === c.edge ? 1.4 : 2.2);
  }
  for (const p of shown) {
    if (trie && p.node === root) {
      g.circle(p.x, p.y + yOff, 8, "", false);
      g.text(p.x, p.y + yOff - 20, "raíz", { size: 11, fill: c.muted });
      continue;
    }
    g.open(refOf(p.node));
    g.node(p.x, p.y + yOff, p.node.label, p.node.mark);
    if (p.node.end) g.ring(p.x, p.y + yOff, 24, p.node.mark ? c.marks[p.node.mark].stroke : c.ink, 1.3);
    g.close();
  }
  let bottom = g.maxY;
  if (parsed.kind === "heap" && parsed.array?.length) {
    const left = g.minX;
    const before = g.parts.length;
    drawArray(g, parsed.array, [], bottom + 26, "Como arreglo (hijos de i: 2i+1 y 2i+2)", (v) => `s:${v.i}`);
    // El arreglo se alinea a la izquierda del árbol.
    if (left !== 0) {
      const shifted = g.parts.splice(before).join("");
      g.parts.push(`<g transform="translate(${r1(left)} 0)">${shifted}</g>`);
      g.grow(left, bottom, left, bottom);
    }
    bottom = g.maxY;
  }
  if (parsed.traversals?.length) {
    let y = bottom + 26;
    for (const t of parsed.traversals) {
      g.text(g.minX, y, t.name, { size: 12, fill: c.muted, anchor: "start", weight: 600 });
      g.text(g.minX + 96, y, t.seq.join(" · ") || "—", { size: 13, fill: c.ink, anchor: "start" });
      y += 22;
    }
  }
  if (trie) {
    const words = shown.filter((p) => p.node.end).length;
    return `${words} palabra${words === 1 ? "" : "s"} · ${shown.length - 1} nodos · ◎ = fin de palabra`;
  }
  const st = treeStats(virtualRoot ? null : root);
  const n = virtualRoot ? shown.length : st.nodes;
  const height = virtualRoot ? Math.max(...shown.map((p) => p.depth)) : st.height;
  return `${n} nodo${n === 1 ? "" : "s"} · altura ${height}${parsed.kind === "heap" ? " · montículo" : ""}`;
}

// ---------------------------------------------------------------------------
// Grafos
// ---------------------------------------------------------------------------

function drawGraph(g: Svg, nodes: Val[], edges: Extract<Parsed, { kind: "graph" }>["edges"], directed: boolean): string {
  const c = g.p;
  const n = nodes.length;
  const size = { w: Math.min(W, 260 + n * 46), h: Math.min(460, 200 + n * 30) };
  const pos = new Map(layoutGraph(nodes, edges, size).map((p) => [p.id, p]));
  const dims = new Map(nodes.map((v) => [v.text, { w: nodeWidth(v.text), h: nodeWidth(v.text) <= 40 ? 40 : 36 }]));
  /** Distancia del centro al borde del nodo en la dirección (dx, dy) (elipse que lo envuelve). */
  const rim = (id: string, dx: number, dy: number) => {
    const d = dims.get(id)!;
    const rx = d.w / 2 + 1;
    const ry = d.h / 2 + 1;
    const len = Math.hypot(dx, dy) || 1;
    return 1 / Math.sqrt((dx / len / rx) ** 2 + (dy / len / ry) ** 2);
  };
  const key = (a: string, b: string) => `${a}\u0000${b}`;
  const both = new Set(edges.map((e) => key(e.from, e.to)));
  edges.forEach((e, ei) => {
    g.open(`e:${ei}`);
    drawEdge(e);
    g.close();
  });
  function drawEdge(e: (typeof edges)[number]) {
    const a = pos.get(e.from)!;
    const b = pos.get(e.to)!;
    const color = e.mark ? c.marks[e.mark].stroke : c.edge;
    const sw = e.mark ? 2.4 : 1.5;
    if (e.from === e.to) {
      const r = dims.get(e.from)!.h / 2;
      const d = `M${r1(a.x - 8)} ${r1(a.y - r)} C${r1(a.x - 26)} ${r1(a.y - r - 34)} ${r1(a.x + 26)} ${r1(a.y - r - 34)} ${r1(a.x + 8)} ${r1(a.y - r - 2)}`;
      g.path(d, color, sw);
      g.hit(d);
      g.grow(a.x - 26, a.y - r - 34, a.x + 26, a.y);
      if (e.directed) g.head(a.x + 8, a.y - r - 1, 6, 10, color);
      if (e.weight) label(a.x, a.y - r - 34, e.weight);
      return;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const curved = e.directed && both.has(key(e.to, e.from));
    if (curved) {
      // Ida y vuelta: dos curvas simétricas.
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (a.x + b.x) / 2 + nx * 22;
      const my = (a.y + b.y) / 2 + ny * 22;
      const sa = rim(e.from, mx - a.x, my - a.y);
      const sb = rim(e.to, mx - b.x, my - b.y);
      const la = Math.hypot(mx - a.x, my - a.y) || 1;
      const lb = Math.hypot(mx - b.x, my - b.y) || 1;
      const x1 = a.x + ((mx - a.x) / la) * sa;
      const y1 = a.y + ((my - a.y) / la) * sa;
      const x2 = b.x + ((mx - b.x) / lb) * (sb + 1);
      const y2 = b.y + ((my - b.y) / lb) * (sb + 1);
      g.path(`M${r1(x1)} ${r1(y1)} Q${r1(mx)} ${r1(my)} ${r1(x2)} ${r1(y2)}`, color, sw);
      g.hit(`M${r1(x1)} ${r1(y1)} Q${r1(mx)} ${r1(my)} ${r1(x2)} ${r1(y2)}`);
      g.grow(x1, y1, x2, y2);
      g.head(x2, y2, x2 - mx, y2 - my, color);
      if (e.weight) label((a.x + b.x) / 2 + nx * 13, (a.y + b.y) / 2 + ny * 13, e.weight);
      return;
    }
    const sa = rim(e.from, dx, dy);
    const sb = rim(e.to, -dx, -dy);
    const x1 = a.x + (dx / len) * sa;
    const y1 = a.y + (dy / len) * sa;
    const x2 = b.x - (dx / len) * (sb + 1);
    const y2 = b.y - (dy / len) * (sb + 1);
    if (e.directed) g.arrow(x1, y1, x2, y2, color, sw);
    else g.line(x1, y1, x2, y2, color, sw);
    g.hit(`M${r1(x1)} ${r1(y1)} L${r1(x2)} ${r1(y2)}`);
    if (e.weight) label((a.x + b.x) / 2, (a.y + b.y) / 2, e.weight);
  }
  function label(x: number, y: number, t: string) {
    const w = textWidth(t, 12) + 12;
    g.rect(x - w / 2, y - 10, w, 20, 10, { fill: c.node, stroke: c.stroke, sw: 1 }, false);
    g.text(x, y, t, { size: 12, fill: c.ink, weight: 600 });
  }
  for (const v of nodes) {
    const p = pos.get(v.text)!;
    g.open(`g:${v.text}`);
    g.node(p.x, p.y, v.text, v.mark);
    g.close();
  }
  const m = edges.length;
  return `${n} vértice${n === 1 ? "" : "s"} · ${m} arista${m === 1 ? "" : "s"}${m ? (directed ? " · dirigido" : " · no dirigido") : ""}`;
}

// ---------------------------------------------------------------------------
// Tabla hash
// ---------------------------------------------------------------------------

function drawHash(g: Svg, buckets: { key: Val; value: string }[][], numeric: boolean): string {
  const c = g.p;
  const rowH = 42;
  const h = 32;
  const n = buckets.length;
  g.text(0, -6, numeric ? `h(k) = k mod ${n}` : `h(k) = (Σ código · 31ⁱ) mod ${n}`, { size: 12, fill: c.muted, anchor: "start" });
  buckets.forEach((chain, i) => {
    const y = 18 + i * rowH;
    g.rect(0, y, 34, h, 6, { fill: c.node, stroke: c.stroke, sw: 1.2 }, false);
    g.text(17, y + h / 2, String(i), { size: 12, fill: c.muted });
    g.rect(34, y, 26, h, 6, { fill: c.node, stroke: c.stroke, sw: 1.2 }, false);
    if (!chain.length) {
      g.line(40, y + h - 7, 54, y + 7, c.muted, 1.2);
      return;
    }
    g.dot(47, y + h / 2, 3, c.ink);
    let x = 90;
    chain.forEach((e, j) => {
      const keyW = textWidth(e.key.text, 13, true) + 1;
      const valW = e.value ? textWidth(`: ${e.value}`, 13) : 0;
      const w = keyW + valW + 24;
      g.arrow(j === 0 ? 47 : x - 26, y + h / 2, x - 1, y + h / 2, c.edge);
      g.open(`k:${e.key.text}`);
      g.rect(x, y, w, h, 7, e.key.mark);
      // Clave y valor en un mismo texto: el espaciado lo resuelve el motor tipográfico.
      g.parts.push(
        `<text x="${r1(x + 12)}" y="${r1(y + h / 2 + 13 * 0.35)}" font-size="13" fill="${g.inkOf(e.key.mark)}" font-weight="600">${esc(e.key.text)}` +
          (e.value ? `<tspan fill="${c.muted}" font-weight="400">: ${esc(e.value)}</tspan>` : "") +
          `</text>`,
      );
      g.close();
      x += w + 26;
    });
  });
  const keys = buckets.reduce((s, b) => s + b.length, 0);
  const lf = (keys / n).toLocaleString("es", { maximumFractionDigits: 2 });
  const longest = Math.max(0, ...buckets.map((b) => b.length));
  return `${keys} clave${keys === 1 ? "" : "s"} · ${n} cubetas · factor de carga ${lf} · cadena más larga ${longest}`;
}
