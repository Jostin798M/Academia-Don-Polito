// Render del lienzo. Rough.js genera trazados (sin DOM), así el mismo código dibuja
// en <canvas> y produce el SVG de la exportación y del PDF.

import rough from "roughjs";
import type { Options } from "roughjs/bin/core";
import { getStroke } from "perfect-freehand";
import {
  absPoints,
  center,
  containerTextBox,
  FONT_CSS,
  FONT_NAME,
  LINE_HEIGHT,
  wrapText,
  type CanvasData,
  type El,
  type Point,
} from "./model";

const gen = rough.generator();

interface PathInfo {
  d: string;
  stroke: string;
  strokeWidth: number;
  fill?: string;
}

interface Shape {
  key: string;
  paths: PathInfo[];
  /** Relleno del trazo libre (contorno de perfect-freehand). */
  freedraw?: string;
  dash?: number[];
}

const cache = new Map<string, Shape>();

function dashFor(el: El): number[] | undefined {
  if (el.strokeStyle === "dashed") return [8, 8 + el.strokeWidth];
  if (el.strokeStyle === "dotted") return [1.5, 6 + el.strokeWidth];
  return undefined;
}

function roughOptions(el: El): Options {
  const dash = dashFor(el);
  return {
    seed: el.seed,
    roughness: el.roughness,
    stroke: el.strokeColor,
    strokeWidth: el.strokeWidth,
    fill: el.backgroundColor === "transparent" ? undefined : el.backgroundColor,
    fillStyle: el.fillStyle,
    fillWeight: el.strokeWidth / 2,
    hachureGap: el.strokeWidth * 4,
    bowing: 1,
    // Los trazos discontinuos se dibujan una sola vez (si no, se ven dobles).
    disableMultiStroke: !!dash,
    strokeLineDash: dash,
    preserveVertices: el.roughness < 2,
  };
}

/** Rectángulo redondeado como trazado (radio adaptativo como Excalidraw: 25 % hasta 32 px). */
function roundedRect(w: number, h: number): string {
  const r = Math.min(32, Math.min(w, h) * 0.25);
  return `M ${r} 0 L ${w - r} 0 Q ${w} 0, ${w} ${r} L ${w} ${h - r} Q ${w} ${h}, ${w - r} ${h} L ${r} ${h} Q 0 ${h}, 0 ${h - r} L 0 ${r} Q 0 0, ${r} 0`;
}

function roundedDiamond(w: number, h: number): string {
  const rx = Math.min(w * 0.12, 18);
  const ry = Math.min(h * 0.12, 18);
  const t: Point = [w / 2, 0];
  const r: Point = [w, h / 2];
  const b: Point = [w / 2, h];
  const l: Point = [0, h / 2];
  return `M ${t[0] + rx} ${t[1] + ry} L ${r[0] - rx} ${r[1] - ry} Q ${r[0]} ${r[1]}, ${r[0] - rx} ${r[1] + ry} L ${b[0] + rx} ${b[1] - ry} Q ${b[0]} ${b[1]}, ${b[0] - rx} ${b[1] - ry} L ${l[0] + rx} ${l[1] + ry} Q ${l[0]} ${l[1]}, ${l[0] + rx} ${l[1] - ry} L ${t[0] - rx} ${t[1] + ry} Q ${t[0]} ${t[1]}, ${t[0] + rx} ${t[1] + ry}`;
}

function arrowhead(kind: NonNullable<El["endArrowhead"]>, tip: Point, from: Point, el: El): PathInfo[] {
  const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const segLen = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
  const size = Math.min(segLen * 0.6, 12 + el.strokeWidth * 4);
  const at = (a: number, d: number): Point => [tip[0] - d * Math.cos(ang + a), tip[1] - d * Math.sin(ang + a)];
  const o = { ...roughOptions(el), fill: el.strokeColor, fillStyle: "solid", disableMultiStroke: true, strokeLineDash: undefined };
  switch (kind) {
    case "arrow":
      return [gen.linearPath([at(0.45, size), tip, at(-0.45, size)], { ...o, fill: undefined })].flatMap((d) => gen.toPaths(d));
    case "triangle":
      return gen.toPaths(gen.polygon([tip, at(0.4, size), at(-0.4, size)], o));
    case "bar":
      return gen.toPaths(gen.line(...at(Math.PI / 2, size * 0.5), ...at(-Math.PI / 2, size * 0.5), { ...o, fill: undefined }));
    case "dot": {
      const c = at(0, size * 0.3);
      return gen.toPaths(gen.circle(c[0], c[1], size * 0.6, o));
    }
    case "diamond":
      return gen.toPaths(gen.polygon([tip, at(0.5, size * 0.6), at(0, size * 1.1), at(-0.5, size * 0.6)], o));
  }
}

function freedrawPath(el: El): string {
  const pts = (el.points ?? []).map(([x, y], i) => [x, y, el.pressures?.[i] ?? 0.5]);
  const outline = getStroke(pts, {
    size: el.strokeWidth * 4.25,
    thinning: 0.6,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: !el.pressures?.length,
    last: true,
  });
  if (!outline.length) return "";
  // Curvas cuadráticas por los puntos medios: contorno suave.
  const d = outline.reduce((acc, [x0, y0], i, arr) => {
    const [x1, y1] = arr[(i + 1) % arr.length];
    return `${acc} ${x0.toFixed(2)},${y0.toFixed(2)} ${((x0 + x1) / 2).toFixed(2)},${((y0 + y1) / 2).toFixed(2)}`;
  }, `M ${outline[0][0].toFixed(2)},${outline[0][1].toFixed(2)} Q`);
  return d + " Z";
}

/** Formas en coordenadas locales (origen en x, y; sin rotar). */
export function shapeOf(el: El): Shape {
  const key = `${el.id}:${el.version}:${el.width}:${el.height}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const o = roughOptions(el);
  let paths: PathInfo[] = [];
  let free: string | undefined;
  const w = el.width;
  const h = el.height;
  switch (el.type) {
    case "rectangle":
      paths = gen.toPaths(el.roundness === "round" ? gen.path(roundedRect(w, h), o) : gen.rectangle(0, 0, w, h, o));
      break;
    case "diamond":
      paths = gen.toPaths(
        el.roundness === "round"
          ? gen.path(roundedDiamond(w, h), o)
          : gen.polygon(
              [
                [w / 2, 0],
                [w, h / 2],
                [w / 2, h],
                [0, h / 2],
              ],
              o,
            ),
      );
      break;
    case "ellipse":
      paths = gen.toPaths(gen.ellipse(w / 2, h / 2, w, h, o));
      break;
    case "line":
    case "arrow": {
      const pts = el.points ?? [];
      if (pts.length >= 2) {
        const body = el.roundness === "round" && pts.length > 2 ? gen.curve(pts, { ...o, fill: undefined }) : gen.linearPath(pts, { ...o, fill: undefined });
        paths = gen.toPaths(body);
        if (el.endArrowhead) paths.push(...arrowhead(el.endArrowhead, pts[pts.length - 1], pts[pts.length - 2], el));
        if (el.startArrowhead) paths.push(...arrowhead(el.startArrowhead, pts[0], pts[1], el));
      }
      break;
    }
    case "freedraw":
      free = freedrawPath(el);
      break;
  }
  const shape: Shape = { key, paths, freedraw: free, dash: dashFor(el) };
  if (cache.size > 4000) cache.clear();
  cache.set(key, shape);
  return shape;
}

// ---------------------------------------------------------------------------
// Tema oscuro: inversión de luminosidad conservando el tono (técnica de Excalidraw)
// ---------------------------------------------------------------------------

const darkCache = new Map<string, string>();
export function themeColor(c: string | undefined, dark: boolean): string {
  if (!c || c === "transparent" || c === "none" || !dark) return c ?? "none";
  const hit = darkCache.get(c);
  if (hit) return hit;
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return c;
  const n = parseInt(m[1], 16);
  // Equivalente a CSS invert(93%) hue-rotate(180deg).
  let [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const inv = (v: number) => 0.93 * (1 - v) + 0.07 * v;
  [r, g, b] = [inv(r), inv(g), inv(b)];
  // hue-rotate(180deg) en el espacio de la especificación de filtros CSS.
  const cos = -1;
  const sin = 0;
  const mat = [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
  ];
  const out = [mat[0] * r + mat[1] * g + mat[2] * b, mat[3] * r + mat[4] * g + mat[5] * b, mat[6] * r + mat[7] * g + mat[8] * b];
  const res = "#" + out.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
  darkCache.set(c, res);
  return res;
}

// ---------------------------------------------------------------------------
// Dibujo en <canvas>
// ---------------------------------------------------------------------------

const imageCache = new Map<string, HTMLImageElement>();
export function getImage(fileId: string, dataURL: string, onLoad: () => void): HTMLImageElement | null {
  let img = imageCache.get(fileId);
  if (!img) {
    img = new Image();
    img.onload = onLoad;
    img.src = dataURL;
    imageCache.set(fileId, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

export interface DrawOpts {
  dark: boolean;
  /** Elementos que el borrador va a eliminar: se dibujan tenues. */
  fading?: Set<string>;
  /** Texto que se está editando (no se dibuja: lo muestra el editor). */
  editingTextId?: string | null;
  onImageLoad?: () => void;
}

function textLayout(el: El, all: Record<string, El>): { x: number; y: number; lines: string[]; align: CanvasTextAlign; w: number } {
  const size = el.fontSize ?? 20;
  const family = el.fontFamily ?? 1;
  const container = el.containerId ? all[el.containerId] : undefined;
  if (container) {
    const box = containerTextBox(container);
    const lines = wrapText(el.text ?? "", size, family, box.w).split("\n");
    const h = lines.length * size * LINE_HEIGHT;
    return { x: box.x + box.w / 2, y: box.y + (box.h - h) / 2, lines, align: "center", w: box.w };
  }
  const align = el.textAlign ?? "left";
  const x = align === "center" ? el.x + el.width / 2 : align === "right" ? el.x + el.width : el.x;
  return { x, y: el.y, lines: (el.text ?? "").split("\n"), align, w: el.width };
}

export function drawElement(ctx: CanvasRenderingContext2D, el: El, scene: CanvasData, o: DrawOpts) {
  if (el.type === "text" && el.id === o.editingTextId) return;
  ctx.save();
  ctx.globalAlpha = (el.opacity / 100) * (o.fading?.has(el.id) ? 0.25 : 1);
  // Rotación alrededor del centro (el texto de un contenedor gira con él).
  const owner = el.type === "text" && el.containerId ? scene.els[el.containerId] : el;
  const c = center(owner ?? el);
  const angle = (owner ?? el).angle;
  if (angle) {
    ctx.translate(c[0], c[1]);
    ctx.rotate(angle);
    ctx.translate(-c[0], -c[1]);
  }
  if (el.type === "text") {
    const size = el.fontSize ?? 20;
    const lay = textLayout(el, scene.els);
    ctx.font = `${size}px ${FONT_CSS[el.fontFamily ?? 1]}`;
    ctx.fillStyle = themeColor(el.strokeColor, o.dark);
    ctx.textAlign = lay.align;
    ctx.textBaseline = "top";
    lay.lines.forEach((l, i) => ctx.fillText(l, lay.x, lay.y + i * size * LINE_HEIGHT + size * 0.08));
  } else if (el.type === "image") {
    const f = el.fileId ? scene.files?.[el.fileId] : undefined;
    const img = f ? getImage(el.fileId!, f.dataURL, o.onImageLoad ?? (() => {})) : null;
    if (img) ctx.drawImage(img, el.x, el.y, el.width, el.height);
    else {
      ctx.fillStyle = o.dark ? "#2a2a2a" : "#f1f3f5";
      ctx.fillRect(el.x, el.y, el.width, el.height);
    }
  } else {
    const shape = shapeOf(el);
    ctx.translate(el.x, el.y);
    if (shape.freedraw) {
      ctx.fillStyle = themeColor(el.strokeColor, o.dark);
      ctx.fill(new Path2D(shape.freedraw));
    }
    for (const p of shape.paths) {
      const path = new Path2D(p.d);
      if (p.fill && p.fill !== "none") {
        ctx.fillStyle = themeColor(p.fill, o.dark);
        ctx.fill(path);
      }
      if (p.stroke && p.stroke !== "none") {
        ctx.strokeStyle = themeColor(p.stroke, o.dark);
        ctx.lineWidth = p.strokeWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        // El trazo del relleno (rayado) nunca es discontinuo.
        const isOutline = p.strokeWidth === el.strokeWidth;
        ctx.setLineDash(isOutline && shape.dash ? shape.dash : []);
        ctx.stroke(path);
      }
    }
  }
  ctx.restore();
}

export function drawScene(ctx: CanvasRenderingContext2D, scene: CanvasData, els: El[], o: DrawOpts) {
  for (const el of els) drawElement(ctx, el, scene, o);
}

// ---------------------------------------------------------------------------
// SVG (exportación y PDF)
// ---------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function sceneToSVG(scene: CanvasData, opts: { dark?: boolean; padding?: number; background?: boolean; embedFonts?: boolean } = {}): { svg: string; width: number; height: number } | null {
  const dark = !!opts.dark;
  const els = scene.order.map((id) => scene.els[id]).filter(Boolean);
  if (!els.length) return null;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const el of els) {
    const pts = el.type === "arrow" || el.type === "line" || el.type === "freedraw" ? absPoints(el) : [[el.x, el.y], [el.x + el.width, el.y + el.height]];
    for (const p of pts) {
      xs.push(p[0]);
      ys.push(p[1]);
    }
  }
  const pad = opts.padding ?? 20;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const width = Math.ceil(Math.max(...xs) + pad - minX);
  const height = Math.ceil(Math.max(...ys) + pad - minY);
  let body = "";
  for (const el of els) {
    const owner = el.type === "text" && el.containerId ? scene.els[el.containerId] : el;
    const c = center(owner ?? el);
    const rot = (owner ?? el).angle ? ` transform="rotate(${(((owner ?? el).angle * 180) / Math.PI).toFixed(3)} ${c[0]} ${c[1]})"` : "";
    const op = el.opacity < 100 ? ` opacity="${el.opacity / 100}"` : "";
    if (el.type === "text") {
      const size = el.fontSize ?? 20;
      const lay = textLayout(el, scene.els);
      const anchor = lay.align === "center" ? "middle" : lay.align === "right" ? "end" : "start";
      const tspans = lay.lines.map((l, i) => `<text x="${lay.x}" y="${lay.y + i * size * LINE_HEIGHT + size * 0.85}" text-anchor="${anchor}">${esc(l)}</text>`).join("");
      body += `<g${rot}${op} font-family="${FONT_NAME[el.fontFamily ?? 1]}" font-size="${size}" fill="${themeColor(el.strokeColor, dark)}">${tspans}</g>`;
      continue;
    }
    if (el.type === "image") {
      const f = el.fileId ? scene.files?.[el.fileId] : undefined;
      if (f) body += `<image href="${esc(f.dataURL)}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="none"${rot}${op}/>`;
      continue;
    }
    const shape = shapeOf(el);
    let inner = "";
    if (shape.freedraw) inner += `<path d="${shape.freedraw}" fill="${themeColor(el.strokeColor, dark)}"/>`;
    for (const p of shape.paths) {
      const isOutline = p.strokeWidth === el.strokeWidth;
      const dash = isOutline && shape.dash ? ` stroke-dasharray="${shape.dash.join(" ")}"` : "";
      inner += `<path d="${p.d}" fill="${p.fill && p.fill !== "none" ? themeColor(p.fill, dark) : "none"}" stroke="${p.stroke && p.stroke !== "none" ? themeColor(p.stroke, dark) : "none"}" stroke-width="${p.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
    }
    body += `<g${rot}${op}><g transform="translate(${el.x} ${el.y})">${inner}</g></g>`;
  }
  const bg = opts.background === false ? "" : `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="${dark ? "#121212" : "#ffffff"}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">${bg}${body}</svg>`;
  return { svg, width, height };
}
