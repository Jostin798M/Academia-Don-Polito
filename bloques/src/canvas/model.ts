// Modelo del lienzo (docs/LIENZO.md §1.1): elementos con el mismo esquema que
// Excalidraw y la geometría para seleccionar, transformar y anclar flechas.

import { shortId } from "../core/ids";

export type ElType = "rectangle" | "diamond" | "ellipse" | "arrow" | "line" | "freedraw" | "text" | "image";
export type FillStyle = "hachure" | "cross-hatch" | "solid" | "zigzag";
export type StrokeStyle = "solid" | "dashed" | "dotted";
export type Arrowhead = "arrow" | "triangle" | "bar" | "dot" | "diamond" | null;
export type FontFamily = 1 | 2 | 3; // manuscrita, normal, código (como Excalidraw)
export type Point = [number, number];

export interface Binding {
  elementId: string;
  /** Punto fijo en proporción del ancho y alto de la forma (0–1), sin rotar. */
  fixedPoint: Point;
}

export interface El {
  id: string;
  type: ElType;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  roundness: "sharp" | "round";
  opacity: number;
  seed: number;
  version: number;
  groupIds: string[];
  locked: boolean;
  link?: string | null;
  // Líneas, flechas y trazo libre (relativos a x, y)
  points?: Point[];
  pressures?: number[];
  startArrowhead?: Arrowhead;
  endArrowhead?: Arrowhead;
  startBinding?: Binding | null;
  endBinding?: Binding | null;
  // Texto
  text?: string;
  fontSize?: number;
  fontFamily?: FontFamily;
  textAlign?: "left" | "center" | "right";
  containerId?: string | null;
  // Imagen
  fileId?: string;
}

export interface CanvasData {
  els: Record<string, El>;
  order: string[];
  files?: Record<string, { dataURL: string; mimeType: string }>;
  height?: number;
  grid?: boolean;
}

export const emptyCanvas = (): CanvasData => ({ els: {}, order: [], files: {}, height: 460 });

/** Lee el lienzo guardado. Deshacer el primer trazo puede dejarlo a medias (sin orden o sin elementos): se completa. */
export function leerCanvas(raw: unknown): CanvasData {
  const c = (raw && typeof raw === "object" ? raw : {}) as Partial<CanvasData>;
  const base = emptyCanvas();
  return { ...base, ...c, els: c.els ?? base.els, order: Array.isArray(c.order) ? c.order : Object.keys(c.els ?? {}), files: c.files ?? base.files };
}

/** Estilo actual (lo que hereda el siguiente elemento que se dibuja). */
export interface StyleState {
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  roundness: "sharp" | "round";
  opacity: number;
  fontSize: number;
  fontFamily: FontFamily;
  textAlign: "left" | "center" | "right";
  startArrowhead: Arrowhead;
  endArrowhead: Arrowhead;
}

export const DEFAULT_STYLE: StyleState = {
  strokeColor: "#1e1e1e",
  backgroundColor: "transparent",
  fillStyle: "hachure",
  strokeWidth: 2,
  strokeStyle: "solid",
  roughness: 1,
  roundness: "round",
  opacity: 100,
  fontSize: 20,
  fontFamily: 1,
  textAlign: "left",
  startArrowhead: null,
  endArrowhead: "arrow",
};

// Paleta de Excalidraw (escala «open color»): accesos rápidos y paleta ampliada.
export const STROKE_QUICK = ["#1e1e1e", "#e03131", "#2f9e44", "#1971c2", "#f08c00"];
export const BG_QUICK = ["transparent", "#ffc9c9", "#b2f2bb", "#a5d8ff", "#ffec99"];
export const PALETTE: Record<string, string[]> = {
  gris: ["#f8f9fa", "#e9ecef", "#ced4da", "#868e96", "#343a40"],
  rojo: ["#fff5f5", "#ffc9c9", "#ff8787", "#fa5252", "#e03131"],
  rosa: ["#fff0f6", "#fcc2d7", "#f783ac", "#e64980", "#c2255c"],
  uva: ["#f8f0fc", "#eebefa", "#da77f2", "#be4bdb", "#9c36b5"],
  violeta: ["#f3f0ff", "#d0bfff", "#9775fa", "#7950f2", "#6741d9"],
  azul: ["#e7f5ff", "#a5d8ff", "#4dabf7", "#228be6", "#1971c2"],
  cian: ["#e3fafc", "#99e9f2", "#3bc9db", "#15aabf", "#0c8599"],
  verdeazulado: ["#e6fcf5", "#96f2d7", "#38d9a9", "#12b886", "#099268"],
  verde: ["#ebfbee", "#b2f2bb", "#69db7c", "#40c057", "#2f9e44"],
  amarillo: ["#fff9db", "#ffec99", "#ffd43b", "#fab005", "#f08c00"],
  naranja: ["#fff4e6", "#ffd8a8", "#ffa94d", "#fd7e14", "#e8590c"],
  marrón: ["#f8f1ee", "#eaddd7", "#d2bab0", "#a18072", "#846358"],
};

export const FONT_CSS: Record<FontFamily, string> = {
  1: "Kalam, 'Comic Sans MS', cursive",
  2: "Inter, system-ui, sans-serif",
  3: "'JetBrains Mono', ui-monospace, monospace",
};
export const FONT_NAME: Record<FontFamily, string> = { 1: "Kalam", 2: "Inter", 3: "JetBrains Mono" };
export const LINE_HEIGHT = 1.25;

const rand = () => Math.floor(Math.random() * 2 ** 31);

export function newElement(type: ElType, x: number, y: number, style: StyleState, extra: Partial<El> = {}): El {
  const linear = type === "arrow" || type === "line" || type === "freedraw";
  return {
    id: shortId() + shortId(),
    type,
    x,
    y,
    width: 0,
    height: 0,
    angle: 0,
    strokeColor: style.strokeColor,
    backgroundColor: type === "freedraw" || type === "text" || type === "arrow" ? "transparent" : style.backgroundColor,
    fillStyle: style.fillStyle,
    strokeWidth: style.strokeWidth,
    strokeStyle: type === "freedraw" ? "solid" : style.strokeStyle,
    roughness: style.roughness,
    roundness: type === "freedraw" ? "round" : style.roundness,
    opacity: style.opacity,
    seed: rand(),
    version: 1,
    groupIds: [],
    locked: false,
    ...(linear ? { points: [[0, 0]] as Point[] } : {}),
    ...(type === "arrow" ? { startArrowhead: style.startArrowhead, endArrowhead: style.endArrowhead, startBinding: null, endBinding: null } : {}),
    ...(type === "line" ? { startArrowhead: null, endArrowhead: null } : {}),
    ...(type === "text" ? { text: "", fontSize: style.fontSize, fontFamily: style.fontFamily, textAlign: style.textAlign, containerId: null } : {}),
    ...extra,
  };
}

/** Copia con versión y semilla nuevas (cada cambio regenera la caché de forma). */
export const bump = (el: El, patch: Partial<El> = {}): El => ({ ...el, ...patch, version: el.version + 1 });

// ---------------------------------------------------------------------------
// Geometría
// ---------------------------------------------------------------------------

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const isLinear = (el: El) => el.type === "arrow" || el.type === "line" || el.type === "freedraw";
export const isBindable = (el: El) => el.type === "rectangle" || el.type === "diamond" || el.type === "ellipse" || el.type === "image" || (el.type === "text" && !el.containerId);
export const isContainer = (el: El) => el.type === "rectangle" || el.type === "diamond" || el.type === "ellipse";

export function rotate(p: Point, c: Point, a: number): Point {
  if (!a) return p;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [c[0] + dx * cos - dy * sin, c[1] + dx * sin + dy * cos];
}

export const center = (el: El): Point => [el.x + el.width / 2, el.y + el.height / 2];

/** Recalcula x, y, ancho y alto a partir de los puntos (los puntos siguen relativos). */
export function normalizeLinear(el: El): El {
  const pts = el.points ?? [[0, 0]];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { ...el, x: el.x + minX, y: el.y + minY, width: Math.max(...xs) - minX, height: Math.max(...ys) - minY, points: pts.map(([x, y]) => [x - minX, y - minY]) };
}

/** Puntos absolutos (con rotación) de una línea, flecha o trazo libre. */
export function absPoints(el: El): Point[] {
  const c = center(el);
  return (el.points ?? []).map(([px, py]) => rotate([el.x + px, el.y + py], c, el.angle));
}

/** Esquinas del rectángulo del elemento (rotadas). */
export function corners(el: El): Point[] {
  const c = center(el);
  return (
    [
      [el.x, el.y],
      [el.x + el.width, el.y],
      [el.x + el.width, el.y + el.height],
      [el.x, el.y + el.height],
    ] as Point[]
  ).map((p) => rotate(p, c, el.angle));
}

export function bounds(el: El): Box {
  const pts = isLinear(el) ? absPoints(el) : corners(el);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function unionBox(els: El[]): Box | null {
  if (!els.length) return null;
  const bs = els.map(bounds);
  const x = Math.min(...bs.map((b) => b.x));
  const y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function distToPolyline(p: Point, pts: Point[], closed = false): number {
  let d = Infinity;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, distToSegment(p, pts[i], pts[i + 1]));
  if (closed && pts.length > 2) d = Math.min(d, distToSegment(p, pts[pts.length - 1], pts[0]));
  if (pts.length === 1) d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]);
  return d;
}

/** ¿El punto toca el elemento? Rellenos: el interior; sin relleno: solo el trazo (como Excalidraw). */
export function hitTest(el: El, p: Point, tol: number): boolean {
  if (isLinear(el)) {
    const pts = absPoints(el);
    return distToPolyline(p, pts) <= tol + el.strokeWidth / 2;
  }
  // Coordenadas locales sin rotar.
  const [lx, ly] = rotate(p, center(el), -el.angle);
  const { x, y, width: w, height: h } = el;
  const filled = el.backgroundColor !== "transparent" || el.type === "text" || el.type === "image";
  if (el.type === "ellipse") {
    const rx = w / 2;
    const ry = h / 2;
    const nx = (lx - (x + rx)) / (rx || 1);
    const ny = (ly - (y + ry)) / (ry || 1);
    const r = Math.hypot(nx, ny);
    const edge = Math.abs(r - 1) * Math.min(rx, ry);
    return (filled && r <= 1) || edge <= tol;
  }
  if (el.type === "diamond") {
    const pts: Point[] = [
      [x + w / 2, y],
      [x + w, y + h / 2],
      [x + w / 2, y + h],
      [x, y + h / 2],
    ];
    const inside = Math.abs(lx - (x + w / 2)) / (w / 2 || 1) + Math.abs(ly - (y + h / 2)) / (h / 2 || 1) <= 1;
    return (filled && inside) || distToPolyline([lx, ly], pts, true) <= tol;
  }
  const inside = lx >= x && lx <= x + w && ly >= y && ly <= y + h;
  if (filled) return lx >= x - tol && lx <= x + w + tol && ly >= y - tol && ly <= y + h + tol;
  return inside
    ? Math.min(lx - x, x + w - lx, ly - y, y + h - ly) <= tol
    : distToPolyline(
        [lx, ly],
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
        true,
      ) <= tol;
}

export function boxIntersects(a: Box, b: Box) {
  return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
}
export function boxContains(outer: Box, inner: Box) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
}

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "rotation";

/** Posición de los tiradores de un rectángulo (rotado) con su ángulo. */
export function handlePositions(box: Box, angle: number, zoom: number): Record<Handle, Point> {
  const c: Point = [box.x + box.w / 2, box.y + box.h / 2];
  const pad = 6 / zoom;
  const { x, y, w, h } = { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 };
  const raw: Record<Handle, Point> = {
    nw: [x, y],
    n: [x + w / 2, y],
    ne: [x + w, y],
    e: [x + w, y + h / 2],
    se: [x + w, y + h],
    s: [x + w / 2, y + h],
    sw: [x, y + h],
    w: [x, y + h / 2],
    rotation: [x + w / 2, y - 24 / zoom],
  };
  return Object.fromEntries(Object.entries(raw).map(([k, p]) => [k, rotate(p, c, angle)])) as Record<Handle, Point>;
}

/** Punto del borde de una forma enlazada a partir de su punto fijo. */
export function bindingPoint(target: El, b: Binding): Point {
  const p: Point = [target.x + b.fixedPoint[0] * target.width, target.y + b.fixedPoint[1] * target.height];
  return rotate(p, center(target), target.angle);
}

/** Forma a la que se anclaría un extremo de flecha en el punto p (la de más arriba). */
export function findBindTarget(els: El[], p: Point, zoom: number, excludeId?: string): El | null {
  const tol = 14 / zoom;
  for (let i = els.length - 1; i >= 0; i--) {
    const el = els[i];
    if (el.id === excludeId || !isBindable(el) || el.locked) continue;
    const b = bounds(el);
    if (p[0] >= b.x - tol && p[0] <= b.x + b.w + tol && p[1] >= b.y - tol && p[1] <= b.y + b.h + tol) {
      if (hitTest({ ...el, backgroundColor: "#fff" }, p, tol)) return el;
    }
  }
  return null;
}

/**
 * Punto de anclaje: se proyecta al borde de la forma a lo largo de la recta hacia su centro
 * (modo «órbita» de Excalidraw), con un pequeño hueco para que la punta no tape el trazo.
 */
export function makeBinding(target: El, p: Point, gap = 6): Binding {
  const c = center(target);
  const [lx, ly] = rotate(p, c, -target.angle);
  const dx = lx - c[0];
  const dy = ly - c[1];
  const w = target.width / 2 || 1;
  const h = target.height / 2 || 1;
  let t: number;
  if (target.type === "ellipse") t = 1 / Math.hypot(dx / w, dy / h || 1e-9);
  else if (target.type === "diamond") t = 1 / (Math.abs(dx) / w + Math.abs(dy) / h || 1e-9);
  else t = 1 / Math.max(Math.abs(dx) / w, Math.abs(dy) / h, 1e-9);
  const len = Math.hypot(dx, dy) || 1;
  const k = t + gap / len;
  const ex = c[0] + dx * k;
  const ey = c[1] + dy * k;
  return { elementId: target.id, fixedPoint: [(ex - target.x) / (target.width || 1), (ey - target.y) / (target.height || 1)] };
}

/** Actualiza los extremos de las flechas enlazadas a los elementos movidos. */
export function updateBoundArrows(all: Record<string, El>, changedIds: Set<string>): El[] {
  const out: El[] = [];
  for (const el of Object.values(all)) {
    if (el.type !== "arrow" || !el.points || el.points.length < 2) continue;
    const sb = el.startBinding && changedIds.has(el.startBinding.elementId) ? el.startBinding : null;
    const eb = el.endBinding && changedIds.has(el.endBinding.elementId) ? el.endBinding : null;
    if (!sb && !eb) continue;
    const abs = absPoints({ ...el, angle: 0 });
    if (sb && all[sb.elementId]) abs[0] = bindingPoint(all[sb.elementId], sb);
    if (eb && all[eb.elementId]) abs[abs.length - 1] = bindingPoint(all[eb.elementId], eb);
    const moved = normalizeLinear({ ...el, x: 0, y: 0, angle: 0, points: abs });
    out.push(bump(el, { x: moved.x, y: moved.y, width: moved.width, height: moved.height, points: moved.points, angle: 0 }));
  }
  return out;
}

/** Grupo más externo de un elemento (selecciona el grupo entero, como Excalidraw). */
export const outerGroup = (el: El) => el.groupIds[el.groupIds.length - 1];

export function textLines(el: El): string[] {
  return (el.text ?? "").split("\n");
}

/** Mide un texto con el contexto 2D (o una estimación si no hay DOM). */
let measureCtx: CanvasRenderingContext2D | null = null;
export function measureText(text: string, fontSize: number, family: FontFamily): { width: number; height: number } {
  if (!measureCtx && typeof document !== "undefined") measureCtx = document.createElement("canvas").getContext("2d");
  const lines = text.split("\n");
  let width = 0;
  if (measureCtx) {
    measureCtx.font = `${fontSize}px ${FONT_CSS[family]}`;
    for (const l of lines) width = Math.max(width, measureCtx.measureText(l || " ").width);
  } else width = Math.max(...lines.map((l) => l.length)) * fontSize * 0.55;
  return { width: Math.ceil(width), height: Math.ceil(lines.length * fontSize * LINE_HEIGHT) };
}

/** Ajusta líneas largas al ancho de un contenedor (texto dentro de formas). */
export function wrapText(text: string, fontSize: number, family: FontFamily, maxWidth: number): string {
  if (!measureCtx && typeof document !== "undefined") measureCtx = document.createElement("canvas").getContext("2d");
  if (!measureCtx || maxWidth <= 0) return text;
  measureCtx.font = `${fontSize}px ${FONT_CSS[family]}`;
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (measureCtx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else line = test;
    }
    out.push(line);
  }
  return out.join("\n");
}

/** Caja donde se dibuja el texto de un contenedor (centrado, con margen). */
export function containerTextBox(container: El): Box {
  const pad = 10;
  const shrink = container.type === "ellipse" ? 0.71 : container.type === "diamond" ? 0.5 : 1;
  const w = container.width * shrink - pad * 2;
  const h = container.height * shrink - pad * 2;
  return { x: container.x + (container.width - w) / 2, y: container.y + (container.height - h) / 2, w: Math.max(10, w), h: Math.max(10, h) };
}
