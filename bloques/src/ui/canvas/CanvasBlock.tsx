// Bloque «Lienzo»: pizarra a mano alzada con las funciones de Excalidraw (docs/LIENZO.md).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { shortId } from "../../core/ids";
import { useRecord } from "../../core/store";
import type { ID } from "../../core/types";
import { commitCanvas, setCanvasFlag, setCanvasHeight } from "../../canvas/actions";
import {
  absPoints,
  bounds,
  boxContains,
  bump,
  center,
  containerTextBox,
  DEFAULT_STYLE,
  leerCanvas,
  findBindTarget,
  FONT_CSS,
  handlePositions,
  hitTest,
  isContainer,
  isLinear,
  makeBinding,
  measureText,
  newElement,
  normalizeLinear,
  outerGroup,
  rotate,
  unionBox,
  updateBoundArrows,
  type Box,
  type CanvasData,
  type El,
  type ElType,
  type Handle,
  type Point,
  type StyleState,
} from "../../canvas/model";
import { drawScene, sceneToSVG, themeColor } from "../../canvas/render";
import { pickFiles, readAsDataURL, safeFileName, saveBinaryFile, saveTextFile } from "../files";
import { readPref, toast, writePref } from "../state";
import { useIsDark } from "../sheet/Charts";
import { CanvasProps } from "./CanvasProps";
import { TOOL_ICON } from "./icons";
import { Icon } from "../icons";

export type Tool = "selection" | "rectangle" | "diamond" | "ellipse" | "arrow" | "line" | "freedraw" | "text" | "image" | "eraser" | "hand" | "laser" | "bloques";

export const TOOLS: { tool: Tool; label: string; key: string; alt?: string }[] = [
  { tool: "hand", label: "Mano (desplazar)", key: "H" },
  { tool: "selection", label: "Selección", key: "V", alt: "1" },
  { tool: "rectangle", label: "Rectángulo", key: "R", alt: "2" },
  { tool: "diamond", label: "Rombo", key: "D", alt: "3" },
  { tool: "ellipse", label: "Elipse", key: "O", alt: "4" },
  { tool: "arrow", label: "Flecha", key: "A", alt: "5" },
  { tool: "line", label: "Línea", key: "L", alt: "6" },
  { tool: "freedraw", label: "Lápiz", key: "P", alt: "7" },
  { tool: "text", label: "Texto", key: "T", alt: "8" },
  { tool: "image", label: "Imagen", key: "9" },
  { tool: "eraser", label: "Borrador", key: "E", alt: "0" },
  { tool: "laser", label: "Puntero láser", key: "K" },
];

const HINT: Partial<Record<Tool, string>> = {
  bloques: "Escribe y mueve las tarjetas · doble clic en un espacio vacío crea una · con otra herramienta dibujas por encima",
  selection: "Clic para seleccionar · arrastra para mover · Alt+arrastrar duplica · doble clic en una forma para escribir",
  rectangle: "Arrastra para dibujar · Mayús: cuadrado · Alt: desde el centro",
  diamond: "Arrastra para dibujar · Mayús: proporcional",
  ellipse: "Arrastra para dibujar · Mayús: círculo",
  arrow: "Arrastra, o clic punto a punto (Intro para terminar) · se ancla a las formas",
  line: "Arrastra, o clic punto a punto (Intro para terminar) · Mayús: ángulos de 15°",
  freedraw: "Dibuja a mano alzada (con lápiz digital, la presión cambia el grosor)",
  text: "Clic para escribir · clic en una forma para escribir dentro",
  eraser: "Arrastra sobre lo que quieras borrar",
  hand: "Arrastra para desplazar el lienzo",
  laser: "Señala sin dibujar (el trazo se desvanece)",
};

export interface View {
  sx: number;
  sy: number;
  zoom: number;
}

/** Lo que le pide una pizarra al lienzo: ocupar todo, dejar ver los bloques debajo y atender lápiz y dedos. */
export interface OpcionesPizarra {
  entrada: "mouse" | "tableta";
  /** Lo que queda detrás de los bloques y del dibujo. */
  fondo?: ReactNode;
  barra?: ReactNode;
  capa: (a: { view: View; setView: (v: View) => void; tool: Tool; toWorld: (x: number, y: number) => Point }) => ReactNode;
  /** Lo que va sobre el dibujo: tarjetas que reciben el puntero con cualquier herramienta. */
  encima?: OpcionesPizarra["capa"];
  /** Lo que ocupan los bloques, para encuadrar la pizarra completa. */
  limites: () => Box[];
}

const NO_DIBUJAN = ["selection", "hand", "eraser", "laser", "image", "bloques"];
const HERRAMIENTA_BLOQUES: (typeof TOOLS)[number] = { tool: "bloques", label: "Bloques: escribir y mover tarjetas", key: "B" };

type Gesture =
  | { kind: "pan"; start: Point; view: View }
  | { kind: "create"; id: string; origin: Point; type: ElType }
  | { kind: "linear"; id: string; origin: Point; moved: boolean }
  | { kind: "freedraw"; id: string }
  | { kind: "move"; start: Point; snap: Record<string, El>; moved: boolean }
  | { kind: "resize"; handle: Handle; start: Point; snap: Record<string, El>; box: Box; single: boolean }
  | { kind: "rotate"; start: Point; snap: Record<string, El>; c: Point; startAngle: number }
  | { kind: "marquee"; start: Point; cur: Point; additive: Set<string> }
  | { kind: "point"; id: string; index: number }
  | { kind: "erase"; path: Point[] }
  | { kind: "laser" };

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 6;

function useFonts(onReady: () => void) {
  useEffect(() => {
    // Las fuentes del lienzo son las mismas que van al PDF.
    const fonts = ["16px Kalam", "16px Inter", "16px 'JetBrains Mono'"];
    void Promise.all(fonts.map((f) => document.fonts?.load(f).catch(() => null))).then(onReady);
  }, [onReady]);
}

export function CanvasBlock({ blockId, readOnly, pizarra }: { blockId: ID; readOnly?: boolean; pizarra?: OpcionesPizarra }) {
  const herramientas = pizarra ? [HERRAMIENTA_BLOQUES, ...TOOLS] : TOOLS;
  const block = useRecord("block", blockId);
  const persisted: CanvasData = useMemo(() => leerCanvas(block?.properties.canvas), [block?.properties.canvas]);
  const dark = useIsDark();
  const [draft, setDraft] = useState<Record<string, El> | null>(null);
  const [tool, setTool] = useState<Tool>(pizarra ? (readOnly ? "hand" : "bloques") : "selection");
  // En una pizarra el lápiz sigue activo entre trazo y trazo.
  const [locked, setLocked] = useState(!!pizarra);
  const [style, setStyleState] = useState<StyleState>(() => ({ ...DEFAULT_STYLE, ...readPref<Partial<StyleState>>("canvasStyle", {}) }));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [view, setView] = useState<View>(() => readPref(`canvasView:${blockId}`, { sx: 0, sy: 0, zoom: 1 }));
  const [editing, setEditing] = useState<{ id: string; isNew: boolean } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fading, setFading] = useState<Set<string>>(new Set());
  const [bindHint, setBindHint] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  /** Panel de estilos con una herramienta activa y nada seleccionado (en el bloque incrustado, a demanda). */
  const [styleOpen, setStyleOpen] = useState(false);
  /** La ayuda de la herramienta se muestra unos segundos al cambiarla (no tapa el dibujo). */
  const [hintVisible, setHintVisible] = useState(false);
  useEffect(() => {
    setHintVisible(true);
    const t = setTimeout(() => setHintVisible(false), 4000);
    return () => clearTimeout(t);
  }, [tool]);
  const [, setTick] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const laser = useRef<{ p: Point; t: number }[]>([]);
  const spaceDown = useRef(false);
  const size = useRef({ w: 0, h: 0 });
  const multi = useRef<string | null>(null); // línea punto a punto en curso

  // El borrador también vive en una referencia: entre dos renders pueden llegar varios
  // eventos de puntero, y cada uno debe ver el estado más reciente (si no, un trazo
  // rápido con el lápiz perdería puntos o el elemento entero).
  const draftRef = useRef<Record<string, El> | null>(null);
  const persistedRef = useRef(persisted.els);
  persistedRef.current = persisted.els;
  const now = (id: string): El | undefined => draftRef.current?.[id] ?? persistedRef.current[id];
  const els: Record<string, El> = useMemo(() => ({ ...persisted.els, ...(draft ?? {}) }), [persisted.els, draft]);
  const order = useMemo(() => {
    const extra = Object.keys(draft ?? {}).filter((id) => !persisted.els[id]);
    return [...persisted.order.filter((id) => els[id]), ...extra];
  }, [persisted.order, draft, els, persisted.els]);
  const list = useMemo(() => order.map((id) => els[id]).filter(Boolean), [order, els]);
  const scene: CanvasData = useMemo(() => ({ ...persisted, els, order }), [persisted, els, order]);
  const height = persisted.height ?? 460;

  const setStyle = (patch: Partial<StyleState>) =>
    setStyleState((s) => {
      const n = { ...s, ...patch };
      writePref("canvasStyle", n);
      return n;
    });
  useEffect(() => writePref(`canvasView:${blockId}`, view), [view, blockId]);

  // ---- Coordenadas ----
  const toWorld = (cx: number, cy: number): Point => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [(cx - r.left) / view.zoom - view.sx, (cy - r.top) / view.zoom - view.sy];
  };
  const toScreen = (p: Point): Point => [(p[0] + view.sx) * view.zoom, (p[1] + view.sy) * view.zoom];

  // ---- Dibujo ----
  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const { w, h } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // En la pizarra el lienzo es transparente: los bloques y el fondo quedan debajo del dibujo.
    if (pizarra) ctx.clearRect(0, 0, w, h);
    else {
      ctx.fillStyle = dark ? "#121212" : "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
    ctx.setTransform(dpr * view.zoom, 0, 0, dpr * view.zoom, dpr * view.zoom * view.sx, dpr * view.zoom * view.sy);
    // En la pizarra la cuadrícula va bajo las tarjetas (capa propia), no encima tapándolas.
    if (persisted.grid && !pizarra) {
      const step = 20;
      const x0 = Math.floor(-view.sx / step) * step;
      const y0 = Math.floor(-view.sy / step) * step;
      ctx.lineWidth = 1 / view.zoom;
      for (let x = x0; x < -view.sx + w / view.zoom; x += step) {
        ctx.strokeStyle = dark ? (x % 100 === 0 ? "#2a2a2a" : "#1d1d1d") : x % 100 === 0 ? "#e6e6e6" : "#f3f3f3";
        ctx.beginPath();
        ctx.moveTo(x, -view.sy);
        ctx.lineTo(x, -view.sy + h / view.zoom);
        ctx.stroke();
      }
      for (let y = y0; y < -view.sy + h / view.zoom; y += step) {
        ctx.strokeStyle = dark ? (y % 100 === 0 ? "#2a2a2a" : "#1d1d1d") : y % 100 === 0 ? "#e6e6e6" : "#f3f3f3";
        ctx.beginPath();
        ctx.moveTo(-view.sx, y);
        ctx.lineTo(-view.sx + w / view.zoom, y);
        ctx.stroke();
      }
    }
    drawScene(ctx, scene, list, { dark, fading, editingTextId: editing?.id, onImageLoad: () => setTick((t) => t + 1) });
    // ---- Capas de interacción (grosores constantes en pantalla) ----
    const px = 1 / view.zoom;
    const accent = "#6965db"; // el violeta de selección de Excalidraw
    ctx.lineWidth = px;
    ctx.strokeStyle = accent;
    const sel = list.filter((e) => selected.has(e.id));
    for (const el of sel) {
      if (isLinear(el) && sel.length === 1 && el.type !== "freedraw") continue;
      const c = center(el);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.rotate(el.angle);
      ctx.setLineDash(sel.length > 1 ? [4 * px, 3 * px] : []);
      const pad = 4 * px;
      const b = isLinear(el) ? bounds({ ...el, angle: 0 }) : { x: el.x, y: el.y, w: el.width, h: el.height };
      ctx.strokeRect(b.x - c[0] - pad, b.y - c[1] - pad, b.w + pad * 2, b.h + pad * 2);
      ctx.restore();
    }
    ctx.setLineDash([]);
    if (!readOnly && sel.length && !editing && !(gesture.current?.kind === "move")) {
      const single = sel.length === 1 ? sel[0] : null;
      if (single && (single.type === "arrow" || single.type === "line")) {
        for (const p of absPoints(single)) {
          ctx.fillStyle = dark ? "#121212" : "#fff";
          ctx.beginPath();
          ctx.arc(p[0], p[1], 5 * px, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (!sel.some((e) => e.locked)) {
        const box = single && !isLinear(single) ? { x: single.x, y: single.y, w: single.width, h: single.height } : unionBox(sel)!;
        const hp = handlePositions(box, single && !isLinear(single) ? single.angle : 0, view.zoom);
        if (sel.length > 1) {
          ctx.strokeRect(box.x - 6 * px, box.y - 6 * px, box.w + 12 * px, box.h + 12 * px);
        }
        for (const [k, p] of Object.entries(hp)) {
          if (single?.type === "text" && (k === "n" || k === "s" || k === "e" || k === "w")) continue;
          ctx.fillStyle = dark ? "#121212" : "#fff";
          ctx.beginPath();
          if (k === "rotation") ctx.arc(p[0], p[1], 4.5 * px, 0, Math.PI * 2);
          else ctx.roundRect(p[0] - 4 * px, p[1] - 4 * px, 8 * px, 8 * px, 2 * px);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    if (bindHint && els[bindHint]) {
      const t = els[bindHint];
      const c = center(t);
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.rotate(t.angle);
      ctx.strokeStyle = "#6965db";
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 6 * px;
      ctx.strokeRect(-t.width / 2 - 5 * px, -t.height / 2 - 5 * px, t.width + 10 * px, t.height + 10 * px);
      ctx.restore();
    }
    const g = gesture.current;
    if (g?.kind === "marquee") {
      ctx.fillStyle = "rgba(105, 101, 219, 0.08)";
      const x = Math.min(g.start[0], g.cur[0]);
      const y = Math.min(g.start[1], g.cur[1]);
      ctx.fillRect(x, y, Math.abs(g.cur[0] - g.start[0]), Math.abs(g.cur[1] - g.start[1]));
      ctx.strokeRect(x, y, Math.abs(g.cur[0] - g.start[0]), Math.abs(g.cur[1] - g.start[1]));
    }
    if (g?.kind === "erase" && g.path.length > 1) {
      ctx.strokeStyle = dark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.25)";
      ctx.lineWidth = 6 * px;
      ctx.lineCap = "round";
      ctx.beginPath();
      g.path.slice(-12).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
    // Láser: estela roja que se desvanece en ~1 s.
    const now = performance.now();
    laser.current = laser.current.filter((q) => now - q.t < 1000);
    if (laser.current.length > 1) {
      ctx.lineCap = "round";
      for (let i = 1; i < laser.current.length; i++) {
        const a = laser.current[i - 1];
        const b = laser.current[i];
        ctx.strokeStyle = `rgba(255, 60, 60, ${1 - (now - b.t) / 1000})`;
        ctx.lineWidth = 4 * px;
        ctx.beginPath();
        ctx.moveTo(a.p[0], a.p[1]);
        ctx.lineTo(b.p[0], b.p[1]);
        ctx.stroke();
      }
      requestAnimationFrame(() => setTick((t) => t + 1));
    }
  }, [scene, list, view, dark, fading, editing, selected, bindHint, els, readOnly, persisted.grid]);

  // Tamaño del lienzo (alta densidad de píxeles).
  useLayoutEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ro = new ResizeObserver(() => {
      const r = cv.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      size.current = { w: r.width, h: r.height };
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      draw();
    });
    ro.observe(cv);
    return () => ro.disconnect();
  }, [draw, fullscreen]);
  useEffect(() => {
    const id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  });
  useFonts(useCallback(() => setTick((t) => t + 1), []));

  // ---- Utilidades de cambio ----
  const apply = (changed: El[]) => {
    draftRef.current = { ...(draftRef.current ?? {}), ...Object.fromEntries(changed.map((e) => [e.id, e])) };
    setDraft(draftRef.current);
  };
  const clearDraft = () => {
    draftRef.current = null;
    setDraft(null);
  };
  const commit = (extra: { remove?: string[]; order?: string[]; files?: CanvasData["files"] } = {}) => {
    const upsert = Object.values(draftRef.current ?? {});
    if (upsert.length || extra.remove?.length || extra.order || extra.files) commitCanvas(blockId, { upsert, ...extra });
    clearDraft();
  };
  /** Cambia elementos ya guardados en una sola transacción (estilos, orden, acciones). */
  const update = (changed: El[], extra: { remove?: string[]; order?: string[] } = {}) => {
    const moved = new Set(changed.map((e) => e.id));
    const all = { ...els, ...Object.fromEntries(changed.map((e) => [e.id, e])) };
    commitCanvas(blockId, { upsert: [...changed, ...updateBoundArrows(all, moved)], ...extra });
  };

  /** Selecciona el grupo entero del elemento (como Excalidraw). */
  const withGroup = (el: El): string[] => {
    const g = outerGroup(el);
    return g ? list.filter((e) => e.groupIds.includes(g)).map((e) => e.id) : [el.id];
  };

  const hitAt = (p: Point): El | null => {
    const tol = 8 / view.zoom;
    for (let i = list.length - 1; i >= 0; i--) {
      const el = list[i];
      if (el.type === "text" && el.containerId) continue; // se selecciona su contenedor
      if (hitTest(el, p, tol)) return el;
    }
    return null;
  };

  /** Contenedor (rectángulo, rombo o elipse) bajo el punto, aunque no tenga relleno: para escribir dentro. */
  const containerAt = (p: Point): El | null => {
    for (let i = list.length - 1; i >= 0; i--) {
      const el = list[i];
      if (isContainer(el) && !el.locked && hitTest({ ...el, backgroundColor: "#fff" }, p, 4 / view.zoom)) return el;
    }
    return null;
  };

  const handleAt = (p: Point): Handle | null => {
    const sel = list.filter((e) => selected.has(e.id));
    if (!sel.length || sel.some((e) => e.locked)) return null;
    const single = sel.length === 1 ? sel[0] : null;
    if (single && (single.type === "arrow" || single.type === "line")) return null;
    const box = single && !isLinear(single) ? { x: single.x, y: single.y, w: single.width, h: single.height } : unionBox(sel)!;
    const hp = handlePositions(box, single && !isLinear(single) ? single.angle : 0, view.zoom);
    const tol = 8 / view.zoom;
    for (const [k, q] of Object.entries(hp) as [Handle, Point][]) {
      if (single?.type === "text" && (k === "n" || k === "s" || k === "e" || k === "w")) continue;
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= tol) return k;
    }
    return null;
  };

  const pointAt = (p: Point): { id: string; index: number } | null => {
    if (selected.size !== 1) return null;
    const el = els[[...selected][0]];
    if (!el || !(el.type === "arrow" || el.type === "line") || el.locked) return null;
    const pts = absPoints(el);
    const i = pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) <= 8 / view.zoom);
    return i >= 0 ? { id: el.id, index: i } : null;
  };

  // ---- Texto ----
  const startText = (el: El, isNew: boolean) => {
    setEditing({ id: el.id, isNew });
    setSelected(new Set([el.containerId ?? el.id]));
    requestAnimationFrame(() => {
      const t = textRef.current;
      if (!t) return;
      t.focus();
      t.setSelectionRange(t.value.length, t.value.length);
    });
  };
  const finishText = () => {
    if (!editing) return;
    const el = els[editing.id];
    setEditing(null);
    if (!el) return;
    const text = (textRef.current?.value ?? el.text ?? "").replace(/\s+$/, "");
    if (!text) {
      // Texto vacío: se elimina (y su contenedor deja de tenerlo).
      if (persisted.els[el.id]) commitCanvas(blockId, { remove: [el.id] });
      clearDraft();
      return;
    }
    const m = measureText(text, el.fontSize ?? 20, el.fontFamily ?? 1);
    const next = bump(el, { text, width: m.width, height: m.height });
    commitCanvas(blockId, { upsert: [next] });
    clearDraft();
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };

  // ---- Puntero ----
  const onPointerDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (editing) finishText();
    root.current?.focus({ preventScroll: true });
    const p = toWorld(e.clientX, e.clientY);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (e.button === 1 || spaceDown.current || tool === "hand" || (readOnly && tool !== "laser")) {
      gesture.current = { kind: "pan", start: [e.clientX, e.clientY], view };
      return;
    }
    // Línea punto a punto: cada clic añade un vértice.
    if (multi.current && els[multi.current]) {
      const el = now(multi.current)!;
      const pts = [...(el.points ?? [])];
      pts.push([p[0] - el.x, p[1] - el.y]);
      apply([bump(el, { points: pts })]);
      return;
    }
    if (tool === "laser") {
      gesture.current = { kind: "laser" };
      laser.current.push({ p, t: performance.now() });
      return;
    }
    if (tool === "eraser") {
      gesture.current = { kind: "erase", path: [p] };
      const hit = hitAt(p);
      setFading(new Set(hit ? withGroup(hit) : []));
      return;
    }
    if (tool === "text") {
      const hit = hitAt(p);
      if (hit?.type === "text") return startText(hit, false);
      const box = containerAt(p);
      if (box) return editContainerText(box);
      const el = newElement("text", p[0], p[1] - style.fontSize * 0.6, style);
      apply([el]);
      startText(el, true);
      return;
    }
    if (tool === "freedraw") {
      const el = newElement("freedraw", p[0], p[1], style, { pressures: e.pointerType === "pen" ? [e.pressure] : [] });
      apply([el]);
      gesture.current = { kind: "freedraw", id: el.id };
      return;
    }
    if (tool === "arrow" || tool === "line") {
      const target = tool === "arrow" ? findBindTarget(list, p, view.zoom) : null;
      const el = newElement(tool, p[0], p[1], style, { points: [[0, 0], [0, 0]], ...(target ? { startBinding: makeBinding(target, p) } : {}) });
      apply([el]);
      gesture.current = { kind: "linear", id: el.id, origin: p, moved: false };
      return;
    }
    if (tool === "rectangle" || tool === "diamond" || tool === "ellipse") {
      const el = newElement(tool, p[0], p[1], style);
      apply([el]);
      gesture.current = { kind: "create", id: el.id, origin: p, type: tool };
      return;
    }
    // ---- Selección ----
    const pt = pointAt(p);
    if (pt) {
      gesture.current = { kind: "point", ...pt };
      return;
    }
    const handle = handleAt(p);
    if (handle) {
      const sel = list.filter((x) => selected.has(x.id));
      const snap = Object.fromEntries(sel.map((x) => [x.id, x]));
      // Los textos de los contenedores escalan con ellos.
      for (const x of list) if (x.containerId && snap[x.containerId]) snap[x.id] = x;
      const single = sel.length === 1 && !isLinear(sel[0]);
      const box = single ? { x: sel[0].x, y: sel[0].y, w: sel[0].width, h: sel[0].height } : unionBox(sel)!;
      if (handle === "rotation") {
        const c: Point = single ? center(sel[0]) : [box.x + box.w / 2, box.y + box.h / 2];
        gesture.current = { kind: "rotate", start: p, snap, c, startAngle: Math.atan2(p[1] - c[1], p[0] - c[0]) };
      } else gesture.current = { kind: "resize", handle, start: p, snap, box, single };
      return;
    }
    const hit = hitAt(p);
    if (hit) {
      const ids = withGroup(hit);
      let next = new Set(selected);
      if (e.shiftKey) {
        if (next.has(hit.id)) ids.forEach((i) => next.delete(i));
        else ids.forEach((i) => next.add(i));
      } else if (!next.has(hit.id)) next = new Set(ids);
      setSelected(next);
      if (hit.locked) return;
      let movable = list.filter((x) => next.has(x.id) && !x.locked);
      if (e.altKey && !readOnly) {
        // Alt+arrastrar: duplica y arrastra la copia.
        const copies = duplicateEls(movable, 0);
        apply(copies);
        movable = copies;
        setSelected(new Set(copies.map((c) => c.id)));
      }
      const snap = Object.fromEntries(movable.map((x) => [x.id, x]));
      for (const x of list) if (x.containerId && snap[x.containerId]) snap[x.id] = x;
      gesture.current = { kind: "move", start: p, snap, moved: false };
      return;
    }
    if (!e.shiftKey) setSelected(new Set());
    gesture.current = { kind: "marquee", start: p, cur: p, additive: e.shiftKey ? new Set(selected) : new Set() };
  };

  const onPointerMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    const p = toWorld(e.clientX, e.clientY);
    const cv = canvasRef.current!;
    // Cursor
    if (!g) {
      if (multi.current && now(multi.current)) {
        const el = now(multi.current)!;
        const pts = [...(el.points ?? [])];
        pts[pts.length - 1] = snapAngle([p[0] - el.x, p[1] - el.y], pts[pts.length - 2], e.shiftKey);
        apply([bump(el, { points: pts })]);
        return;
      }
      if (tool === "selection" && !readOnly) {
        const h = handleAt(p);
        cv.style.cursor = h === "rotation" ? "grab" : h === "nw" || h === "se" ? "nwse-resize" : h === "ne" || h === "sw" ? "nesw-resize" : h === "n" || h === "s" ? "ns-resize" : h ? "ew-resize" : pointAt(p) ? "pointer" : hitAt(p) ? "move" : "default";
      }
      return;
    }
    switch (g.kind) {
      case "pan":
        setView({ ...g.view, sx: g.view.sx + (e.clientX - g.start[0]) / view.zoom, sy: g.view.sy + (e.clientY - g.start[1]) / view.zoom });
        break;
      case "laser":
        laser.current.push({ p, t: performance.now() });
        setTick((t) => t + 1);
        break;
      case "erase": {
        g.path.push(p);
        const hit = hitAt(p);
        if (hit) setFading((f) => new Set([...f, ...withGroup(hit)]));
        setTick((t) => t + 1);
        break;
      }
      case "freedraw": {
        const el = now(g.id)!;
        const pts = [...(el.points ?? []), [p[0] - el.x, p[1] - el.y] as Point];
        const pressures = e.pointerType === "pen" ? [...(el.pressures ?? []), e.pressure] : el.pressures;
        apply([{ ...el, points: pts, pressures, version: el.version + 1 }]);
        break;
      }
      case "create": {
        let w = p[0] - g.origin[0];
        let h = p[1] - g.origin[1];
        if (e.shiftKey) {
          const s = Math.max(Math.abs(w), Math.abs(h));
          w = Math.sign(w || 1) * s;
          h = Math.sign(h || 1) * s;
        }
        let x = Math.min(g.origin[0], g.origin[0] + w);
        let y = Math.min(g.origin[1], g.origin[1] + h);
        if (e.altKey) {
          x = g.origin[0] - Math.abs(w);
          y = g.origin[1] - Math.abs(h);
          w *= 2;
          h *= 2;
        }
        apply([bump(now(g.id)!, { x, y, width: Math.abs(w), height: Math.abs(h) })]);
        break;
      }
      case "linear": {
        const el = now(g.id)!;
        const local = snapAngle([p[0] - el.x, p[1] - el.y], [0, 0], e.shiftKey);
        g.moved = g.moved || Math.hypot(local[0], local[1]) > 4;
        const target = el.type === "arrow" ? findBindTarget(list, p, view.zoom, el.id) : null;
        setBindHint(target?.id ?? null);
        apply([bump(el, { points: [el.points![0], local] })]);
        break;
      }
      case "point": {
        const el = now(g.id)!;
        const abs = absPoints({ ...el, angle: 0 });
        abs[g.index] = p;
        const isEnd = g.index === 0 || g.index === abs.length - 1;
        const target = el.type === "arrow" && isEnd ? findBindTarget(list, p, view.zoom, el.id) : null;
        setBindHint(target?.id ?? null);
        const n = normalizeLinear({ ...el, x: 0, y: 0, angle: 0, points: abs });
        apply([bump(el, { x: n.x, y: n.y, width: n.width, height: n.height, points: n.points, angle: 0 })]);
        break;
      }
      case "move": {
        const dx = p[0] - g.start[0];
        const dy = p[1] - g.start[1];
        g.moved = g.moved || Math.hypot(dx, dy) * view.zoom > 2;
        if (!g.moved) break;
        const moved = Object.values(g.snap).map((s) => {
          const patch: Partial<El> = { x: s.x + dx, y: s.y + dy };
          // Una flecha que se mueve sola se desancla de formas que no se mueven.
          if (s.type === "arrow") {
            if (s.startBinding && !g.snap[s.startBinding.elementId]) patch.startBinding = null;
            if (s.endBinding && !g.snap[s.endBinding.elementId]) patch.endBinding = null;
          }
          return bump(s, patch);
        });
        const all = { ...els, ...Object.fromEntries(moved.map((m) => [m.id, m])) };
        apply([...moved, ...updateBoundArrows(all, new Set(moved.map((m) => m.id)))]);
        break;
      }
      case "resize":
        apply(resizeEls(g, p, e.shiftKey, e.altKey, els));
        break;
      case "rotate": {
        let da = Math.atan2(p[1] - g.c[1], p[0] - g.c[0]) - g.startAngle;
        const out: El[] = [];
        for (const s of Object.values(g.snap)) {
          if (s.containerId && g.snap[s.containerId]) continue;
          let a = s.angle + da;
          if (e.shiftKey) {
            const step = Math.PI / 12; // 15°
            a = Math.round(a / step) * step;
            da = a - s.angle;
          }
          const c = rotate(center(s), g.c, da);
          out.push(bump(s, { angle: ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), x: c[0] - s.width / 2, y: c[1] - s.height / 2 }));
        }
        const all = { ...els, ...Object.fromEntries(out.map((m) => [m.id, m])) };
        apply([...out, ...updateBoundArrows(all, new Set(out.map((m) => m.id)))]);
        break;
      }
      case "marquee": {
        g.cur = p;
        const box = { x: Math.min(g.start[0], p[0]), y: Math.min(g.start[1], p[1]), w: Math.abs(p[0] - g.start[0]), h: Math.abs(p[1] - g.start[1]) };
        const inside = new Set(g.additive);
        for (const el of list) if (!el.containerId && boxContains(box, bounds(el))) withGroup(el).forEach((i) => inside.add(i));
        setSelected(inside);
        break;
      }
    }
  };

  const onPointerUp = (e: RPointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    gesture.current = null;
    setBindHint(null);
    if (!g) return;
    const p = toWorld(e.clientX, e.clientY);
    switch (g.kind) {
      case "erase": {
        if (fading.size) commitCanvas(blockId, { remove: [...fading, ...list.filter((x) => x.containerId && fading.has(x.containerId)).map((x) => x.id)] });
        setFading(new Set());
        break;
      }
      case "create": {
        const el = now(g.id);
        // Un clic sin arrastrar no crea nada (como Excalidraw).
        if (!el || (el.width < 3 && el.height < 3)) {
          clearDraft();
          break;
        }
        commit();
        setSelected(new Set([el.id]));
        if (!locked) setTool("selection");
        break;
      }
      case "linear": {
        const el = now(g.id)!;
        if (!g.moved) {
          // Clic sin arrastrar: modo punto a punto.
          multi.current = el.id;
          break;
        }
        finishLinear(el, p);
        break;
      }
      case "freedraw": {
        const el = now(g.id);
        if (el) {
          commitCanvas(blockId, { upsert: [normalizeLinear(el)] });
          clearDraft();
        }
        break;
      }
      case "point": {
        const el = now(g.id);
        if (el && el.type === "arrow") {
          const abs = absPoints(el);
          const isStart = g.index === 0;
          const isEnd = g.index === abs.length - 1;
          const target = isStart || isEnd ? findBindTarget(list, abs[g.index], view.zoom, el.id) : null;
          const binding = target ? makeBinding(target, abs[g.index]) : null;
          const patched = bump(el, isStart ? { startBinding: binding } : isEnd ? { endBinding: binding } : {});
          commitCanvas(blockId, { upsert: [patched] });
          clearDraft();
        } else commit();
        break;
      }
      case "move":
        if (g.moved) commit();
        else clearDraft();
        break;
      case "resize":
      case "rotate":
        commit();
        break;
    }
  };

  const finishLinear = (el: El, end?: Point) => {
    multi.current = null;
    let next = el;
    const pts = el.points ?? [];
    if (pts.length < 2 || (pts.length === 2 && Math.hypot(pts[1][0], pts[1][1]) < 4)) {
      clearDraft();
      return;
    }
    if (el.type === "arrow") {
      const abs = absPoints(el);
      const last = end ?? abs[abs.length - 1];
      const target = findBindTarget(list, last, view.zoom, el.id);
      if (target && target.id !== el.startBinding?.elementId) next = { ...next, endBinding: makeBinding(target, last) };
    }
    const n = normalizeLinear(next);
    commitCanvas(blockId, { upsert: [n] });
    clearDraft();
    setSelected(new Set([n.id]));
    if (!locked) setTool("selection");
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    if (readOnly) return;
    // Doble clic sobre una tarjeta: se pasa a editarla.
    if (pizarra && tool === "selection" && !hitAt(toWorld(e.clientX, e.clientY)) && document.elementsFromPoint(e.clientX, e.clientY).some((x) => x.closest(".pz-tarjeta"))) {
      setTool("bloques");
      return;
    }
    if (multi.current && els[multi.current]) {
      // Doble clic termina la línea (el segundo clic añadió un vértice duplicado).
      const el = els[multi.current];
      return finishLinear(bump(el, { points: (el.points ?? []).slice(0, -1) }));
    }
    const p = toWorld(e.clientX, e.clientY);
    const hit = hitAt(p);
    if (hit?.type === "text") return startText(hit, false);
    const box = hit && isContainer(hit) ? hit : containerAt(p);
    if (box) return editContainerText(box);
    if (!hit && tool === "selection") {
      const el = newElement("text", p[0], p[1] - style.fontSize * 0.6, style);
      apply([el]);
      startText(el, true);
    }
  };

  const editContainerText = (container: El) => {
    const existing = list.find((x) => x.containerId === container.id);
    if (existing) return startText(existing, false);
    const el = newElement("text", container.x, container.y, { ...style, textAlign: "center" }, { containerId: container.id, strokeColor: container.strokeColor });
    apply([el]);
    startText(el, true);
  };

  // ---- Rueda: zoom con Ctrl; desplazamiento si el lienzo tiene el foco ----
  useEffect(() => {
    const cv = pizarra ? root.current : canvasRef.current;
    if (!cv) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest?.(".cv-props, .pz-menu, .pz-libre, .pz-selector-fondo")) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const r = cv.getBoundingClientRect();
        const factor = Math.exp(-e.deltaY * 0.0025);
        setView((v) => {
          const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v.zoom * factor));
          const mx = e.clientX - r.left;
          const my = e.clientY - r.top;
          // El punto bajo el cursor se queda fijo.
          return { zoom, sx: v.sx + mx / zoom - mx / v.zoom, sy: v.sy + my / zoom - my / v.zoom };
        });
      } else if (fullscreen || pizarra || root.current?.contains(document.activeElement)) {
        e.preventDefault();
        setView((v) => ({ ...v, sx: v.sx - (e.shiftKey ? e.deltaY : e.deltaX) / v.zoom, sy: v.sy - (e.shiftKey ? 0 : e.deltaY) / v.zoom }));
      }
    };
    const rueda = onWheel as EventListener;
    cv.addEventListener("wheel", rueda, { passive: false });
    return () => cv.removeEventListener("wheel", rueda);
  }, [fullscreen]);

  const zoomTo = (z: number) =>
    setView((v) => {
      const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
      const { w, h } = size.current;
      return { zoom, sx: v.sx + w / 2 / zoom - w / 2 / v.zoom, sy: v.sy + h / 2 / zoom - h / 2 / v.zoom };
    });
  const fitAll = () => {
    const cajas: Box[] = [...(list.length ? [unionBox(list)!] : []), ...(pizarra?.limites() ?? [])];
    if (!cajas.length) return setView({ sx: 0, sy: 0, zoom: 1 });
    const x = Math.min(...cajas.map((c) => c.x));
    const y = Math.min(...cajas.map((c) => c.y));
    const box: Box = { x, y, w: Math.max(...cajas.map((c) => c.x + c.w)) - x, h: Math.max(...cajas.map((c) => c.y + c.h)) - y };
    const { w, h } = size.current;
    const zoom = Math.max(MIN_ZOOM, Math.min(2, Math.min((w - 80) / (box.w || 1), (h - 120) / (box.h || 1))));
    setView({ zoom, sx: w / 2 / zoom - (box.x + box.w / 2), sy: h / 2 / zoom - (box.y + box.h / 2) });
  };

  // ---- Acciones ----
  const selList = list.filter((x) => selected.has(x.id));
  const withTexts = (ids: string[]) => [...ids, ...list.filter((x) => x.containerId && ids.includes(x.containerId)).map((x) => x.id)];

  const duplicateEls = (src: El[], offset: number): El[] => {
    const idMap = new Map<string, string>();
    const groupMap = new Map<string, string>();
    const all = [...src, ...list.filter((x) => x.containerId && src.some((s) => s.id === x.containerId))];
    for (const s of all) idMap.set(s.id, shortId() + shortId());
    return all.map((s) =>
      ({
        ...structuredClone(s),
        id: idMap.get(s.id)!,
        x: s.x + offset,
        y: s.y + offset,
        seed: Math.floor(Math.random() * 2 ** 31),
        version: 1,
        groupIds: s.groupIds.map((g) => groupMap.get(g) ?? (groupMap.set(g, shortId()), groupMap.get(g)!)),
        containerId: s.containerId ? (idMap.get(s.containerId) ?? null) : s.containerId,
        startBinding: s.startBinding && idMap.has(s.startBinding.elementId) ? { ...s.startBinding, elementId: idMap.get(s.startBinding.elementId)! } : s.type === "arrow" ? null : undefined,
        endBinding: s.endBinding && idMap.has(s.endBinding.elementId) ? { ...s.endBinding, elementId: idMap.get(s.endBinding.elementId)! } : s.type === "arrow" ? null : undefined,
      }) as El,
    );
  };

  const deleteSelected = () => {
    if (!selected.size) return;
    const ids = withTexts([...selected].filter((id) => !els[id]?.locked));
    // Las flechas ancladas a lo eliminado se desanclan.
    const unbound = list
      .filter((x) => x.type === "arrow" && !ids.includes(x.id) && ((x.startBinding && ids.includes(x.startBinding.elementId)) || (x.endBinding && ids.includes(x.endBinding.elementId))))
      .map((x) => bump(x, { startBinding: x.startBinding && ids.includes(x.startBinding.elementId) ? null : x.startBinding, endBinding: x.endBinding && ids.includes(x.endBinding.elementId) ? null : x.endBinding }));
    commitCanvas(blockId, { upsert: unbound, remove: ids });
    setSelected(new Set());
  };

  const reorder = (mode: "front" | "back" | "forward" | "backward") => {
    const ids = withTexts([...selected]);
    let o = [...order];
    if (mode === "front") o = [...o.filter((id) => !ids.includes(id)), ...o.filter((id) => ids.includes(id))];
    else if (mode === "back") o = [...o.filter((id) => ids.includes(id)), ...o.filter((id) => !ids.includes(id))];
    else {
      const step = mode === "forward" ? 1 : -1;
      const idx = o.map((id, i) => (ids.includes(id) ? i : -1)).filter((i) => i >= 0);
      for (const i of step > 0 ? idx.reverse() : idx) {
        const j = i + step;
        if (j < 0 || j >= o.length || ids.includes(o[j])) continue;
        [o[i], o[j]] = [o[j], o[i]];
      }
    }
    commitCanvas(blockId, { order: o });
  };

  const group = () => {
    if (selList.length < 2) return;
    const g = shortId();
    update(selList.map((x) => bump(x, { groupIds: [...x.groupIds, g] })));
  };
  const ungroup = () => update(selList.filter((x) => x.groupIds.length).map((x) => bump(x, { groupIds: x.groupIds.slice(0, -1) })));
  const toggleLock = () => {
    const lock = !selList.every((x) => x.locked);
    update(selList.map((x) => bump(x, { locked: lock })));
  };

  const setProp = (patch: Partial<El> & Partial<StyleState>) => {
    setStyle(patch as Partial<StyleState>);
    if (!selList.length) return;
    const targets = [...selList, ...list.filter((x) => x.containerId && selected.has(x.containerId))];
    update(
      targets.map((x) => {
        const p: Partial<El> = { ...patch };
        if (x.type === "text" && (p.fontSize || p.fontFamily)) {
          const m = measureText(x.text ?? "", p.fontSize ?? x.fontSize ?? 20, (p.fontFamily ?? x.fontFamily ?? 1) as 1);
          p.width = m.width;
          p.height = m.height;
        }
        if (x.type !== "arrow") {
          delete p.startArrowhead;
          delete p.endArrowhead;
        }
        return bump(x, p);
      }),
    );
  };

  const insertImage = async () => {
    const [f] = await pickFiles("image/*");
    setTool("selection");
    if (!f) return;
    if (f.size > 6 * 1024 * 1024) return toast("La imagen supera 6 MB");
    addImage(await readAsDataURL(f), f.type || "image/png");
  };
  const addImage = (dataURL: string, mimeType: string, at?: Point) => {
    const img = new Image();
    img.onload = () => {
      const max = 420;
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      const { w: vw, h: vh } = size.current;
      const c = at ?? [vw / 2 / view.zoom - view.sx, vh / 2 / view.zoom - view.sy];
      const fileId = shortId() + shortId();
      const el = newElement("image", c[0] - w / 2, c[1] - h / 2, style, { width: w, height: h, fileId, backgroundColor: "transparent" });
      commitCanvas(blockId, { upsert: [el], files: { [fileId]: { dataURL, mimeType } } });
      setSelected(new Set([el.id]));
    };
    img.src = dataURL;
  };

  // ---- Portapapeles ----
  useEffect(() => {
    // Mientras se escribe en una tarjeta, copiar y pegar son del texto, no del lienzo.
    const inside = () => !!root.current && root.current.contains(document.activeElement) && !editing && !document.activeElement?.closest(".pz-capa, .pz-barra");
    const MIME = "application/x-bloques-canvas";
    const onCopy = (e: ClipboardEvent) => {
      if (!inside() || !selected.size) return;
      e.preventDefault();
      const items = list.filter((x) => selected.has(x.id) || (x.containerId && selected.has(x.containerId)));
      const files = Object.fromEntries(items.filter((x) => x.fileId && persisted.files?.[x.fileId]).map((x) => [x.fileId!, persisted.files![x.fileId!]]));
      e.clipboardData?.setData(MIME, JSON.stringify({ els: items, files }));
      e.clipboardData?.setData("text/plain", items.filter((x) => x.type === "text").map((x) => x.text).join("\n") || `${items.length} elementos del lienzo`);
    };
    const onCut = (e: ClipboardEvent) => {
      if (!inside() || readOnly) return;
      onCopy(e);
      deleteSelected();
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!inside() || readOnly) return;
      const data = e.clipboardData;
      if (!data) return;
      e.preventDefault();
      const own = data.getData(MIME);
      if (own) {
        const { els: src, files } = JSON.parse(own) as { els: El[]; files: CanvasData["files"] };
        const copies = duplicateEls(src.filter((x) => !x.containerId), 16);
        commitCanvas(blockId, { upsert: copies, files });
        setSelected(new Set(copies.filter((c) => !c.containerId).map((c) => c.id)));
        return;
      }
      const file = [...data.files].find((f) => f.type.startsWith("image/"));
      if (file) {
        void readAsDataURL(file).then((url) => addImage(url, file.type));
        return;
      }
      const text = data.getData("text/plain");
      if (text) {
        const { w, h } = size.current;
        const el = newElement("text", w / 2 / view.zoom - view.sx - 60, h / 2 / view.zoom - view.sy, style, { text });
        const m = measureText(text, el.fontSize ?? 20, el.fontFamily ?? 1);
        commitCanvas(blockId, { upsert: [{ ...el, width: m.width, height: m.height }] });
        setSelected(new Set([el.id]));
      }
    };
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
    };
  });

  // ---- Teclado ----
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (editing) return;
    // Lo que se escribe en una tarjeta es de la tarjeta, no un atajo del lienzo.
    if ((e.target as HTMLElement).closest(".pz-capa") || !e.currentTarget.contains(e.target as Node)) return;
    // En campos del panel (color hexadecimal, puntas de flecha) no hay atajos de herramienta.
    const t = e.target as HTMLElement;
    if (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA") return;
    const k = e.key;
    const mod = e.ctrlKey || e.metaKey;
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (k === " " && !spaceDown.current) {
      spaceDown.current = true;
      canvasRef.current!.style.cursor = "grab";
      return stop();
    }
    if (k === "Escape") {
      stop();
      if (multi.current) return finishLinear(bump(els[multi.current], { points: (els[multi.current].points ?? []).slice(0, -1) }));
      if (fullscreen && !selected.size) return setFullscreen(false);
      setSelected(new Set());
      setTool("selection");
      return;
    }
    if (k === "Enter" && multi.current) {
      stop();
      return finishLinear(bump(els[multi.current], { points: (els[multi.current].points ?? []).slice(0, -1) }));
    }
    if (readOnly) return;
    if ((k === "Delete" || k === "Backspace") && selected.size) return stop(), deleteSelected();
    if (k === "Enter" && selList.length === 1) {
      stop();
      const el = selList[0];
      if (el.type === "text") return startText(el, false);
      if (isContainer(el)) return editContainerText(el);
    }
    if (k.startsWith("Arrow") && selected.size && !mod) {
      stop();
      const d = e.shiftKey ? 5 : 1;
      const dx = k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0;
      const dy = k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0;
      return update(list.filter((x) => (selected.has(x.id) || (x.containerId && selected.has(x.containerId))) && !x.locked).map((x) => bump(x, { x: x.x + dx, y: x.y + dy })));
    }
    if (mod) {
      const key = k.toLowerCase();
      if (key === "a") return stop(), setSelected(new Set(list.filter((x) => !x.containerId).map((x) => x.id)));
      if (key === "d" && selected.size) {
        stop();
        const copies = duplicateEls(selList, 12);
        commitCanvas(blockId, { upsert: copies });
        return setSelected(new Set(copies.filter((c) => !c.containerId).map((c) => c.id)));
      }
      if (key === "g") return stop(), e.shiftKey ? ungroup() : group();
      if (k === "]" || k === "}") return stop(), reorder(e.shiftKey ? "front" : "forward");
      if (k === "[" || k === "{") return stop(), reorder(e.shiftKey ? "back" : "backward");
      if (k === "=" || k === "+") return stop(), zoomTo(view.zoom * 1.2);
      if (k === "-") return stop(), zoomTo(view.zoom / 1.2);
      if (k === "0") return stop(), zoomTo(1);
      return;
    }
    if (e.shiftKey && k === "!") return stop(), fitAll();
    const byKey = herramientas.find((t) => t.key.toLowerCase() === k.toLowerCase() || t.alt === k);
    if (byKey || k === "x" || k.toLowerCase() === "q") {
      stop();
      if (k.toLowerCase() === "q") return setLocked((l) => !l);
      const t = k === "x" ? "freedraw" : byKey!.tool;
      if (t === "image") return void insertImage();
      setTool(t);
      if (t !== "selection") setSelected(new Set());
    }
  };
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === " ") {
      spaceDown.current = false;
      canvasRef.current!.style.cursor = "";
    }
  };

  // ---- Exportar ----
  const exportPNG = async () => {
    const res = sceneToSVG(scene, { dark: false, padding: 24 });
    if (!res) return toast("El lienzo está vacío");
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(res.svg);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = res.width * 2;
    c.height = res.height * 2;
    const ctx = c.getContext("2d")!;
    ctx.scale(2, 2);
    // El SVG referencia las fuentes por nombre: se dibuja el lienzo directamente para conservarlas.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, res.width, res.height);
    const box = unionBox(list)!;
    ctx.translate(-box.x + 24, -box.y + 24);
    drawScene(ctx, scene, list, { dark: false });
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    if (blob) await saveBinaryFile(`${safeFileName("lienzo")}.png`, new Uint8Array(await blob.arrayBuffer()), "image/png");
  };
  const exportSVG = async () => {
    const res = sceneToSVG(scene, { dark: false, padding: 24 });
    if (!res) return toast("El lienzo está vacío");
    await saveTextFile("lienzo.svg", res.svg, "image/svg+xml");
  };

  // ---- Editor de texto superpuesto ----
  const editingEl = editing ? els[editing.id] : null;
  const textBox = (() => {
    if (!editingEl) return null;
    const container = editingEl.containerId ? els[editingEl.containerId] : null;
    const size = (editingEl.fontSize ?? 20) * view.zoom;
    if (container) {
      const b = containerTextBox(container);
      const [x, y] = toScreen([b.x, b.y]);
      return { left: x, top: y + (b.h * view.zoom) / 2 - size * 0.7, width: b.w * view.zoom, size, align: "center" as const, angle: container.angle };
    }
    const [x, y] = toScreen([editingEl.x, editingEl.y]);
    return { left: x, top: y, width: undefined, size, align: editingEl.textAlign ?? "left", angle: editingEl.angle };
  })();

  // ---- Pizarra: lápiz y dedos ----
  const dedos = useRef(new Map<number, Point>());
  const pinza = useRef<{ d: number; c: Point; view: View } | null>(null);
  const arrastre = useRef<{ start: Point; view: View } | null>(null);
  const lapizVisto = useRef(readPref("pizarraLapiz", false));
  // Dos dedos siempre hacen zoom y mueven la pizarra; un dedo solo mueve en modo tableta (en modo mouse dibuja).
  const conGestos = !!pizarra;
  const unDedoMueve = !!pizarra && (!!readOnly || pizarra.entrada === "tableta");
  const entreDedos = () => {
    const [a, b] = [...dedos.current.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point };
  };
  const dedoAbajo = (e: RPointerEvent<HTMLDivElement>) => {
    // Un menú abierto desde una tarjeta vive en <body>: tocarlo no es un gesto sobre la pizarra.
    if (!conGestos || !e.currentTarget.contains(e.target as Node)) return;
    // Con lápiz digital, el dedo y la palma ya no dibujan. Sin él, un dedo dibuja: la tableta sigue sirviendo.
    if (e.pointerType === "pen" && !lapizVisto.current) {
      lapizVisto.current = true;
      writePref("pizarraLapiz", true);
    }
    if (e.pointerType !== "touch" || (e.target as HTMLElement).closest(".cv-toolbar, .cv-zoom, .cv-actions, .cv-props, .pz-barra, .pz-asa, .pz-ancho, .pz-libre, .pz-ref-cab, .pz-esquina, .pz-selector-fondo")) return;
    dedos.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.current.size === 2) {
      // El segundo dedo descarta lo que empezó a trazar el primero.
      gesture.current = null;
      clearDraft();
      arrastre.current = null;
      const { d, c } = entreDedos();
      pinza.current = { d, c, view };
      e.stopPropagation();
    } else if (dedos.current.size === 1 && unDedoMueve && lapizVisto.current && tool !== "bloques") {
      arrastre.current = { start: [e.clientX, e.clientY], view };
      e.stopPropagation();
    }
  };
  const dedoMueve = (e: RPointerEvent<HTMLDivElement>) => {
    if (!dedos.current.has(e.pointerId)) return;
    dedos.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinza.current && dedos.current.size >= 2) {
      const { d, c } = entreDedos();
      const r = canvasRef.current!.getBoundingClientRect();
      const v0 = pinza.current.view;
      const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, (v0.zoom * d) / pinza.current.d));
      // El punto que quedó entre los dedos los sigue.
      const mundo: Point = [(pinza.current.c[0] - r.left) / v0.zoom - v0.sx, (pinza.current.c[1] - r.top) / v0.zoom - v0.sy];
      setView({ zoom, sx: (c[0] - r.left) / zoom - mundo[0], sy: (c[1] - r.top) / zoom - mundo[1] });
      e.stopPropagation();
    } else if (arrastre.current) {
      const a = arrastre.current;
      setView({ ...a.view, sx: a.view.sx + (e.clientX - a.start[0]) / a.view.zoom, sy: a.view.sy + (e.clientY - a.start[1]) / a.view.zoom });
      e.stopPropagation();
    }
  };
  const dedoArriba = (e: RPointerEvent<HTMLDivElement>) => {
    if (!dedos.current.delete(e.pointerId)) return;
    const propio = !!pinza.current || !!arrastre.current;
    if (dedos.current.size < 2) pinza.current = null;
    if (dedos.current.size === 0) arrastre.current = null;
    if (propio) e.stopPropagation();
  };
  // Un estudiante abre la pizarra completa a la vista; espera a que se midan las tarjetas.
  useEffect(() => {
    if (!pizarra || !readOnly) return;
    const t = setTimeout(fitAll, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Presentar usa toda la pantalla del equipo; al salir con Esc, el lienzo vuelve a su sitio.
  useEffect(() => {
    if (!pizarra) return;
    const salio = () => !document.fullscreenElement && setFullscreen(false);
    document.addEventListener("fullscreenchange", salio);
    return () => document.removeEventListener("fullscreenchange", salio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const presentar = () => {
    const entrar = !fullscreen;
    setFullscreen(entrar);
    if (entrar) void document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) void document.exitFullscreen();
  };

  const empty = list.length === 0;
  const body = (
    <div
      ref={root}
      className={`canvas-block${fullscreen ? " fullscreen" : ""}${focused ? " focused" : ""}${dark ? " dark" : ""}${pizarra ? ` pizarra entrada-${pizarra.entrada}` : ""}`}
      style={fullscreen || pizarra ? undefined : { height }}
      onPointerDownCapture={dedoAbajo}
      onPointerMoveCapture={dedoMueve}
      onPointerUpCapture={dedoArriba}
      onPointerCancelCapture={dedoArriba}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onFocus={() => setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocused(false)}
      contentEditable={false}
    >
      {pizarra?.fondo}
      {pizarra && persisted.grid && (
        <div
          className="pz-cuadricula"
          aria-hidden="true"
          style={{
            backgroundSize: [100, 100, 20, 20].map((p) => `${p * view.zoom}px ${p * view.zoom}px`).join(", "),
            backgroundPosition: `${view.sx * view.zoom}px ${view.sy * view.zoom}px`,
          }}
        />
      )}
      {pizarra?.capa({ view, setView, tool, toWorld })}
      <canvas
        ref={canvasRef}
        className={`canvas-surface tool-${tool}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        aria-label="Lienzo de dibujo"
        role="img"
      />
      {pizarra?.encima?.({ view, setView, tool, toWorld })}
      {pizarra?.barra}
      {!readOnly && (
        <div className="cv-toolbar" role="toolbar" aria-label="Herramientas del lienzo" onPointerDown={(e) => e.stopPropagation()}>
          <button className={`cv-tool${locked ? " on" : ""}`} title="Mantener la herramienta activa (Q)" aria-pressed={locked} onClick={() => setLocked((l) => !l)}>
            {TOOL_ICON.lock}
          </button>
          <span className="cv-sep" />
          {herramientas.map((t) => (
            <button
              key={t.tool}
              className={`cv-tool${tool === t.tool ? " on" : ""}`}
              title={`${t.label} — ${t.key}${t.alt ? ` o ${t.alt}` : ""}`}
              aria-pressed={tool === t.tool}
              onClick={() => {
                if (t.tool === "image") return void insertImage();
                setTool(t.tool);
                if (t.tool !== "selection") setSelected(new Set());
                root.current?.focus({ preventScroll: true });
              }}
            >
              {TOOL_ICON[t.tool]}
              {t.alt && <span className="cv-key">{t.alt}</span>}
            </button>
          ))}
        </div>
      )}
      {!readOnly && !selList.length && !NO_DIBUJAN.includes(tool) && !fullscreen && !styleOpen && (
        <button className="cv-style-toggle" onPointerDown={(e) => e.stopPropagation()} onClick={() => setStyleOpen(true)} title="Estilo de lo que vas a dibujar">
          <span className="cv-style-dot" style={{ background: themeColor(style.strokeColor, dark) }} />
          Estilo
        </button>
      )}
      {!readOnly && (selList.length > 0 || (!NO_DIBUJAN.includes(tool) && (fullscreen || styleOpen))) && (
        <CanvasProps
          tool={tool}
          selection={selList}
          style={style}
          onChange={setProp}
          onLayer={reorder}
          onDuplicate={() => {
            const copies = duplicateEls(selList, 12);
            commitCanvas(blockId, { upsert: copies });
            setSelected(new Set(copies.filter((c) => !c.containerId).map((c) => c.id)));
          }}
          onDelete={deleteSelected}
          onGroup={group}
          onUngroup={ungroup}
          onLock={toggleLock}
          onClose={!selList.length && !fullscreen ? () => setStyleOpen(false) : undefined}
          dark={dark}
        />
      )}
      <div className="cv-zoom" onPointerDown={(e) => e.stopPropagation()}>
        <button title="Alejar (Ctrl −)" onClick={() => zoomTo(view.zoom / 1.2)}><Icon.minus className="ico" /></button>
        <button title="Restablecer zoom (Ctrl 0)" onClick={() => zoomTo(1)} className="cv-zoom-pct">{Math.round(view.zoom * 100)} %</button>
        <button title="Acercar (Ctrl +)" onClick={() => zoomTo(view.zoom * 1.2)}><Icon.plus className="ico" /></button>
        <button title="Encuadrar todo (Mayús 1)" onClick={fitAll}>{TOOL_ICON.fit}</button>
      </div>
      <div className="cv-actions" onPointerDown={(e) => e.stopPropagation()}>
        {!readOnly && (
          <button className={`cv-act${persisted.grid ? " on" : ""}`} title="Cuadrícula" onClick={() => setCanvasFlag(blockId, "grid", !persisted.grid)}>
            {TOOL_ICON.grid}
          </button>
        )}
        {!pizarra && <button className="cv-act" title="Exportar PNG" onClick={() => void exportPNG()}>PNG</button>}
        {!pizarra && <button className="cv-act" title="Exportar SVG" onClick={() => void exportSVG()}>SVG</button>}
        <button className="cv-act" title={fullscreen ? "Salir de pantalla completa (Esc)" : pizarra ? "Presentar" : "Pantalla completa"} onClick={() => (pizarra ? presentar() : setFullscreen((f) => !f))}>
          {fullscreen ? TOOL_ICON.shrink : TOOL_ICON.expand}
        </button>
      </div>
      {empty && !editing && !pizarra && (
        <div className="cv-empty">
          <div className="cv-empty-title">Lienzo vacío</div>
          <div>Elige una herramienta y dibuja · <kbd>R</kbd> rectángulo · <kbd>A</kbd> flecha · <kbd>P</kbd> lápiz · <kbd>T</kbd> texto</div>
        </div>
      )}
      {!readOnly && HINT[tool] && focused && hintVisible && <div className="cv-hint">{HINT[tool]}</div>}
      {editingEl && textBox && (
        <textarea
          ref={textRef}
          className="cv-text-editor"
          defaultValue={editingEl.text ?? ""}
          spellCheck={false}
          style={{
            left: textBox.left,
            top: textBox.top,
            width: textBox.width,
            fontSize: textBox.size,
            lineHeight: 1.25,
            fontFamily: FONT_CSS[editingEl.fontFamily ?? 1],
            textAlign: textBox.align,
            color: themeColor(editingEl.strokeColor, dark),
            transform: textBox.angle ? `rotate(${textBox.angle}rad)` : undefined,
          }}
          onInput={(e) => {
            const t = e.currentTarget;
            t.style.height = "auto";
            t.style.height = `${t.scrollHeight}px`;
            if (!textBox.width) {
              t.style.width = "auto";
              t.style.width = `${Math.max(20, t.scrollWidth + 4)}px`;
            }
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
              e.preventDefault();
              finishText();
            }
          }}
          onBlur={finishText}
        />
      )}
      {!fullscreen && !readOnly && !pizarra && (
        <div
          className="cv-resize"
          title="Arrastra para cambiar la altura"
          onPointerDown={(e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startH = height;
            const el = root.current!;
            let h = startH;
            const move = (ev: PointerEvent) => {
              h = Math.max(220, Math.min(1400, startH + ev.clientY - startY));
              el.style.height = `${h}px`;
            };
            const up = () => {
              document.removeEventListener("pointermove", move);
              document.removeEventListener("pointerup", up);
              setCanvasHeight(blockId, h);
            };
            document.addEventListener("pointermove", move);
            document.addEventListener("pointerup", up);
          }}
        />
      )}
    </div>
  );
  return fullscreen ? createPortal(body, document.body) : body;
}

/** Mayús: ángulos múltiplos de 15° respecto al punto anterior. */
function snapAngle(p: Point, from: Point | undefined, on: boolean): Point {
  if (!on || !from) return p;
  const dx = p[0] - from[0];
  const dy = p[1] - from[1];
  const len = Math.hypot(dx, dy);
  const step = Math.PI / 12;
  const a = Math.round(Math.atan2(dy, dx) / step) * step;
  return [from[0] + len * Math.cos(a), from[1] + len * Math.sin(a)];
}

/** Redimensionar: un elemento (en su marco rotado) o varios (escala del conjunto). */
function resizeEls(g: Extract<Gesture, { kind: "resize" }>, p: Point, keepRatio: boolean, fromCenter: boolean, els: Record<string, El>): El[] {
  const h = g.handle;
  const items = Object.values(g.snap);
  if (g.single) {
    const s = items.find((x) => !x.containerId)!;
    const c = center(s);
    const q = rotate(p, c, -s.angle);
    let x0 = s.x;
    let y0 = s.y;
    let x1 = s.x + s.width;
    let y1 = s.y + s.height;
    if (h.includes("w")) x0 = q[0];
    if (h.includes("e")) x1 = q[0];
    if (h.includes("n")) y0 = q[1];
    if (h.includes("s")) y1 = q[1];
    if (fromCenter) {
      if (h.includes("w")) x1 = 2 * c[0] - x0;
      if (h.includes("e")) x0 = 2 * c[0] - x1;
      if (h.includes("n")) y1 = 2 * c[1] - y0;
      if (h.includes("s")) y0 = 2 * c[1] - y1;
    }
    let w = x1 - x0;
    let hh = y1 - y0;
    // El texto y las imágenes mantienen la proporción por defecto en las esquinas.
    if ((keepRatio || s.type === "text" || s.type === "image") && h.length === 2 && s.width && s.height) {
      const r = s.width / s.height;
      if (Math.abs(w) / r > Math.abs(hh)) hh = Math.sign(hh || 1) * Math.abs(w) / r;
      else w = Math.sign(w || 1) * Math.abs(hh) * r;
      if (h.includes("w")) x0 = x1 - w;
      else x1 = x0 + w;
      if (h.includes("n")) y0 = y1 - hh;
      else y1 = y0 + hh;
    }
    const nx = Math.min(x0, x1);
    const ny = Math.min(y0, y1);
    const nw = Math.max(1, Math.abs(x1 - x0));
    const nh = Math.max(1, Math.abs(y1 - y0));
    // El centro nuevo se calcula en el marco local y se devuelve al rotado: la esquina opuesta queda fija.
    const localC: Point = [nx + nw / 2, ny + nh / 2];
    const worldC = rotate(localC, c, s.angle);
    const patch: Partial<El> = { x: worldC[0] - nw / 2, y: worldC[1] - nh / 2, width: nw, height: nh };
    if (s.type === "text") patch.fontSize = Math.max(6, (s.fontSize ?? 20) * (nh / (s.height || 1)));
    const out = [bump(s, patch)];
    const all = { ...els, [s.id]: out[0] };
    return [...out, ...updateBoundArrows(all, new Set([s.id]))];
  }
  // Varios elementos: escala del rectángulo común respecto a la esquina opuesta.
  const b = g.box;
  const ax = h.includes("w") ? b.x + b.w : h.includes("e") ? b.x : b.x;
  const ay = h.includes("n") ? b.y + b.h : h.includes("s") ? b.y : b.y;
  let sx = h.includes("e") ? (p[0] - b.x) / (b.w || 1) : h.includes("w") ? (b.x + b.w - p[0]) / (b.w || 1) : 1;
  let sy = h.includes("s") ? (p[1] - b.y) / (b.h || 1) : h.includes("n") ? (b.y + b.h - p[1]) / (b.h || 1) : 1;
  if (keepRatio || h.length === 2) {
    const s = Math.max(sx, sy);
    sx = s;
    sy = s;
  }
  sx = Math.max(0.05, sx);
  sy = Math.max(0.05, sy);
  const out: El[] = [];
  for (const s of items) {
    if (s.containerId && g.snap[s.containerId]) continue;
    const patch: Partial<El> = {
      x: ax + (s.x - ax) * sx,
      y: ay + (s.y - ay) * sy,
      width: s.width * sx,
      height: s.height * sy,
    };
    if (s.points) patch.points = s.points.map(([px, py]) => [px * sx, py * sy]);
    if (s.type === "text") patch.fontSize = Math.max(6, (s.fontSize ?? 20) * Math.min(sx, sy));
    out.push(bump(s, patch));
  }
  for (const t of items.filter((x) => x.containerId && g.snap[x.containerId])) out.push(bump(t, { fontSize: Math.max(6, (t.fontSize ?? 20) * Math.min(sx, sy)) }));
  const all = { ...els, ...Object.fromEntries(out.map((m) => [m.id, m])) };
  return [...out, ...updateBoundArrows(all, new Set(out.map((m) => m.id)))];
}
