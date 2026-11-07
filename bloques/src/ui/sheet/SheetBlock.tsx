// Bloque de hoja de cálculo con experiencia de Excel (HOJA-DE-CALCULO.md §1.8).

import { Selector } from "../Selector";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent } from "react";
import { useRecord } from "../../core/store";
import type { ID } from "../../core/types";
import { addr, colName, parseRange, rangeToString } from "../../sheet/address";
import * as S from "../../sheet/actions";
import { computeSheetWithEngine, emptySheet, type Computed, type SheetData } from "../../sheet/engine";
import { computeConditional } from "../../sheet/conditional";
import { ConditionalManager } from "./Conditional";
import { defaultAlign, formatValue, type CellFormat, type NumberFormat } from "../../sheet/format";
import { FUNCTIONS, findFunction, type FnDef } from "../../sheet/functions";
import { formulaRefs, shiftFormula } from "../../sheet/parser";
import { isError } from "../../sheet/values";
import { Icon } from "../icons";
import { MenuPopover, Popover, type Anchor } from "../Popover";
import { toast } from "../state";
import { ChartBuilder, ChartCard, useIsDark } from "./Charts";
import { BASE_COLORS } from "../editor/commands";

interface Sel {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  ar: number; // celda activa
  ac: number;
}
const norm = (s: Sel) => ({ r0: Math.min(s.r0, s.r1), c0: Math.min(s.c0, s.c1), r1: Math.max(s.r0, s.r1), c1: Math.max(s.c0, s.c1) });
const one = (r: number, c: number): Sel => ({ r0: r, c0: c, r1: r, c1: c, ar: r, ac: c });

const DEFAULT_W = 110;
const ROW_H = 30;
// Colores de las referencias mientras se edita una fórmula (paleta de gráficos, en orden fijo).
const REF_COLORS = ["#2a78d6", "#eb6834", "#1baf7a", "#6250d6", "#e87ba4", "#008300", "#eda100", "#e34948"];
const POINT_CHARS = new Set(["=", "(", ";", ",", "+", "-", "*", "/", "^", "&", "<", ">", ":"]);

interface Editing {
  key: string;
  text: string;
  /** El editor se abrió escribiendo (Intro/flechas confirman y se mueven, como en Excel). */
  typed: boolean;
}

export function SheetBlock({ blockId, readOnly }: { blockId: ID; readOnly?: boolean }) {
  const block = useRecord("block", blockId);
  const data: SheetData = (block?.properties.sheet as SheetData | undefined) ?? emptySheet();
  const { computed, engine } = useMemo(() => computeSheetWithEngine(data), [data]);
  const dark = useIsDark();
  const cfMap = useMemo(() => computeConditional(data.cf, computed, engine, dark ? "dark" : "light"), [data.cf, computed, engine, dark]);
  const [sel, setSel] = useState<Sel>(one(0, 0));
  const [editing, setEditing] = useState<Editing | null>(null);
  const [focused, setFocused] = useState(false);
  const [fillTo, setFillTo] = useState<{ r1: number; c1: number } | null>(null);
  const [menu, setMenu] = useState<{ anchor: Anchor; axis: "row" | "col"; index: number } | null>(null);
  const [builder, setBuilder] = useState<{ anchor: Anchor; chartId?: string } | null>(null);
  const [popover, setPopover] = useState<{ kind: "color" | "bg" | "fx" | "cf"; anchor: Anchor } | null>(null);
  const [acIndex, setAcIndex] = useState(0);
  /** Posición del cursor en el editor (la ayuda y el autocompletado dependen de ella). */
  const [caret, setCaret] = useState(0);
  const syncCaret = (e: { currentTarget: HTMLInputElement }) => setCaret(e.currentTarget.selectionStart ?? e.currentTarget.value.length);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const barInput = useRef<HTMLInputElement>(null);
  const dragging = useRef<"select" | "point" | "fill" | null>(null);
  const pointStart = useRef<{ r: number; c: number; pos: number; len: number } | null>(null);

  const n = norm(sel);
  const activeKey = addr(sel.ar, sel.ac);
  const width = (c: number) => data.colWidths?.[String(c)] ?? (c === 0 ? 140 : DEFAULT_W);
  const fmtOf = (k: string): CellFormat | undefined => data.cells[k]?.f;
  const display = (k: string, c?: Computed) => (c ? formatValue(c.value, fmtOf(k), c.inferred) : "");
  const selKeys = () => {
    const out: string[] = [];
    for (let r = n.r0; r <= n.r1; r++) for (let c = n.c0; c <= n.c1; c++) out.push(addr(r, c));
    return out;
  };

  const focusGrid = () => root.current?.focus({ preventScroll: true });
  const scrollToActive = (r: number, c: number) => {
    requestAnimationFrame(() => root.current?.querySelector(`[data-cell="${addr(r, c)}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  };

  // ---- Edición ----
  const focusEditor = useRef(false);
  const startEdit = (text?: string, typed = false) => {
    if (readOnly) return;
    focusEditor.current = true;
    const t = text ?? data.cells[activeKey]?.v ?? "";
    setCaret(t.length);
    setEditing({ key: activeKey, text: t, typed });
    setAcIndex(0);
  };
  // El editor recibe el foco justo tras el render (antes de la siguiente tecla):
  // con un frame de retraso, quien escribe rápido perdería caracteres.
  useLayoutEffect(() => {
    if (!focusEditor.current || !editing) return;
    focusEditor.current = false;
    const el = input.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  });

  /** Columna donde empezó una secuencia de Tab: Intro vuelve a ella, como en Excel. */
  const tabStart = useRef<number | null>(null);
  /** Evita que el blur del editor (al devolver el foco) vuelva a confirmar. */
  const committing = useRef(false);
  const commit = (move: "down" | "up" | "right" | "left" | "none" = "down") => {
    if (!editing || committing.current) return;
    if (move === "right" && tabStart.current === null) tabStart.current = sel.ac;
    const returnCol = move === "down" ? tabStart.current : null;
    if (move !== "right") tabStart.current = null;
    let text = editing.text;
    // Cierra paréntesis olvidados al confirmar, como Excel.
    if (text.startsWith("=")) {
      const open = (text.match(/\(/g) ?? []).length - (text.match(/\)/g) ?? []).length;
      if (open > 0 && !/"[^"]*$/.test(text)) text += ")".repeat(open);
    }
    if (text !== (data.cells[editing.key]?.v ?? "")) S.setInputs(blockId, { [editing.key]: text });
    setEditing(null);
    // El foco vuelve a la cuadrícula ya (no en el siguiente frame): la próxima tecla
    // empieza la siguiente celda sin perder su primer carácter.
    if (move !== "none") {
      committing.current = true;
      focusGrid();
      committing.current = false;
    }
    if (returnCol !== null) {
      const r = sel.ar + 1;
      if (r >= data.rows && !readOnly) S.setSize(blockId, data.rows + 1, data.cols);
      setSel(one(r, returnCol));
      scrollToActive(r, returnCol);
    } else if (move !== "none") moveActive(move, false);
  };

  const cancel = () => {
    committing.current = true;
    setEditing(null);
    focusGrid();
    committing.current = false;
  };

  const moveActive = (dir: "down" | "up" | "right" | "left", extend: boolean, jump = false) => {
    // Se calcula fuera del actualizador de estado: ampliar la hoja escribe en el store,
    // y eso no puede ocurrir durante un render de React.
    const s = sel;
    const dr = dir === "down" ? 1 : dir === "up" ? -1 : 0;
    const dc = dir === "right" ? 1 : dir === "left" ? -1 : 0;
    const baseR = extend ? s.r1 : s.ar;
    const baseC = extend ? s.c1 : s.ac;
    let r = baseR + dr;
    let c = baseC + dc;
    if (jump) {
      // Ctrl+flecha: salta al borde del bloque de datos.
      const has = (rr: number, cc: number) => !!data.cells[addr(rr, cc)]?.v;
      r = baseR;
      c = baseC;
      while (r + dr >= 0 && c + dc >= 0 && r + dr < data.rows && c + dc < data.cols && (has(r + dr, c + dc) || !has(r, c))) {
        r += dr;
        c += dc;
        if (!has(r, c) && has(r - dr, c - dc)) {
          r -= dr;
          c -= dc;
          break;
        }
      }
    }
    // Intro en la última fila añade una fila; Tab en la última columna, una columna.
    const growRow = !extend && dir === "down" && r >= data.rows && !readOnly;
    const growCol = !extend && dir === "right" && c >= data.cols && !readOnly && !jump;
    if (growRow || growCol) S.setSize(blockId, data.rows + (growRow ? 1 : 0), data.cols + (growCol ? 1 : 0));
    r = Math.max(0, Math.min(r, growRow ? data.rows : data.rows - 1));
    c = Math.max(0, Math.min(c, growCol ? data.cols : data.cols - 1));
    scrollToActive(r, c);
    setSel(extend ? { ...s, r1: r, c1: c } : one(r, c));
  };

  // ---- Modo señalar (insertar referencias con el ratón) ----
  const pointable = () => {
    if (!editing || !editing.text.startsWith("=")) return false;
    const pos = Math.min(caret, editing.text.length);
    const before = editing.text.slice(0, pos).trimEnd();
    return POINT_CHARS.has(before[before.length - 1] ?? "");
  };
  const insertRef = (ref: string, replaceLen = 0) => {
    if (!editing) return;
    const el = document.activeElement === barInput.current ? barInput.current : input.current;
    const pos = (el?.selectionStart ?? editing.text.length) - replaceLen;
    const text = editing.text.slice(0, pos) + ref + editing.text.slice(pos + replaceLen);
    setEditing({ ...editing, text });
    setCaret(pos + ref.length);
    requestAnimationFrame(() => {
      const target = el ?? input.current;
      target?.focus();
      target?.setSelectionRange(pos + ref.length, pos + ref.length);
    });
    return { pos, len: ref.length };
  };

  // ---- Ratón ----
  const cellDown = (e: React.MouseEvent, r: number, c: number) => {
    if (e.button !== 0) return;
    if (editing && pointable()) {
      e.preventDefault();
      const ins = insertRef(addr(r, c));
      if (ins) pointStart.current = { r, c, ...ins };
      dragging.current = "point";
      return;
    }
    if (editing) commit("none");
    tabStart.current = null;
    e.preventDefault();
    focusGrid();
    if (e.shiftKey) setSel((s) => ({ ...s, r1: r, c1: c }));
    else setSel(one(r, c));
    dragging.current = "select";
  };
  const cellEnter = (r: number, c: number) => {
    if (dragging.current === "select") setSel((s) => ({ ...s, r1: r, c1: c }));
    else if (dragging.current === "fill") {
      const dr = r - n.r1;
      const dc = c - n.c1;
      setFillTo(dr >= dc ? { r1: Math.max(n.r1, r), c1: n.c1 } : { r1: n.r1, c1: Math.max(n.c1, c) });
    } else if (dragging.current === "point" && pointStart.current && editing) {
      const p = pointStart.current;
      const ref = p.r === r && p.c === c ? addr(r, c) : rangeToString({ start: { row: Math.min(p.r, r), col: Math.min(p.c, c) }, end: { row: Math.max(p.r, r), col: Math.max(p.c, c) } });
      const text = editing.text.slice(0, p.pos) + ref + editing.text.slice(p.pos + p.len);
      pointStart.current = { ...p, len: ref.length };
      setEditing({ ...editing, text });
      setCaret(p.pos + ref.length);
    }
  };
  useEffect(() => {
    const up = () => {
      if (dragging.current === "fill" && fillTo) {
        S.fill(blockId, n, fillTo);
        setSel((s) => ({ ...s, r1: fillTo.r1, c1: fillTo.c1, r0: n.r0, c0: n.c0 }));
      }
      if (dragging.current === "point") requestAnimationFrame(() => input.current?.focus());
      dragging.current = null;
      setFillTo(null);
    };
    document.addEventListener("mouseup", up);
    return () => document.removeEventListener("mouseup", up);
  });

  // ---- Portapapeles (texto con tabulaciones, compatible con Excel y Google Sheets) ----
  useEffect(() => {
    const inside = () => !!root.current && root.current.contains(document.activeElement) && !editing;
    const grid = (formulas: boolean) => {
      const rows: string[][] = [];
      for (let r = n.r0; r <= n.r1; r++) {
        const row: string[] = [];
        for (let c = n.c0; c <= n.c1; c++) {
          const k = addr(r, c);
          row.push(formulas ? (data.cells[k]?.v ?? "") : display(k, computed.get(k)));
        }
        rows.push(row);
      }
      return rows;
    };
    const onCopy = (e: ClipboardEvent) => {
      if (!inside()) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", S.toTSV(grid(false)));
      // Formato propio: conserva las fórmulas al pegar dentro de Bloques.
      e.clipboardData?.setData("application/x-bloques-sheet", JSON.stringify({ origin: [n.r0, n.c0], cells: grid(true) }));
    };
    const onCut = (e: ClipboardEvent) => {
      if (!inside() || readOnly) return;
      onCopy(e);
      S.clearRange(blockId, selKeys());
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!inside() || readOnly) return;
      e.preventDefault();
      const own = e.clipboardData?.getData("application/x-bloques-sheet");
      const inputs: Record<string, string> = {};
      if (own) {
        const { origin, cells } = JSON.parse(own) as { origin: [number, number]; cells: string[][] };
        const dr = n.r0 - origin[0];
        const dc = n.c0 - origin[1];
        cells.forEach((row, i) => row.forEach((v, j) => (inputs[addr(n.r0 + i, n.c0 + j)] = v.startsWith("=") ? shiftLocal(v, dr, dc) : v)));
      } else {
        const text = e.clipboardData?.getData("text/plain") ?? "";
        S.parseTSV(text).forEach((row, i) => row.forEach((v, j) => (inputs[addr(n.r0 + i, n.c0 + j)] = v)));
      }
      S.setInputs(blockId, inputs);
      const rows = Object.keys(inputs).length;
      if (rows > 1) toast(`${rows} celdas pegadas`);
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

  // ---- Teclado de la cuadrícula ----
  const gridKey = (e: RKeyboardEvent) => {
    if (editing) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (k.startsWith("Arrow")) {
      stop();
      moveActive(k === "ArrowDown" ? "down" : k === "ArrowUp" ? "up" : k === "ArrowRight" ? "right" : "left", e.shiftKey, mod);
    } else if (k === "Enter") {
      stop();
      if (e.shiftKey) moveActive("up", false);
      else startEdit();
    } else if (k === "Tab") {
      stop();
      moveActive(e.shiftKey ? "left" : "right", false);
    } else if (k === "F2") {
      stop();
      startEdit();
    } else if (k === "Delete" || k === "Backspace") {
      stop();
      if (!readOnly) S.clearRange(blockId, selKeys());
    } else if (k === "Escape") {
      stop();
      root.current?.blur();
    } else if (mod && k.toLowerCase() === "b") {
      stop();
      toggleFmt("b");
    } else if (mod && k.toLowerCase() === "i") {
      stop();
      toggleFmt("i");
    } else if (mod && k.toLowerCase() === "a") {
      stop();
      setSel({ r0: 0, c0: 0, r1: data.rows - 1, c1: data.cols - 1, ar: sel.ar, ac: sel.ac });
    } else if (mod && e.shiftKey && k === "%") {
      stop();
      setNumberFormat("percent");
    } else if (!mod && !e.altKey && k.length === 1) {
      // Escribir sobre una celda la reemplaza.
      e.preventDefault();
      startEdit(k, true);
    }
  };

  // ---- Autocompletado de funciones ----
  const caretToken = (() => {
    if (!editing?.text.startsWith("=")) return null;
    const pos = Math.min(caret, editing.text.length);
    const m = /([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9.]*)$/.exec(editing.text.slice(0, pos));
    if (!m || /^[A-Za-z]{1,3}\d+$/.test(m[1])) return null;
    return { word: m[1], pos };
  })();
  const suggestions: FnDef[] = useMemo(() => {
    if (!caretToken) return [];
    const w = caretToken.word.toUpperCase();
    const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return FUNCTIONS.filter((f) => strip(f.es).startsWith(strip(w)) || f.en.startsWith(w))
      .sort((a, b) => Number(!strip(a.es).startsWith(strip(w))) - Number(!strip(b.es).startsWith(strip(w))) || a.es.length - b.es.length)
      .slice(0, 8);
  }, [caretToken?.word]);
  const acceptSuggestion = (f: FnDef) => {
    if (!editing || !caretToken) return;
    const start = caretToken.pos - caretToken.word.length;
    const text = editing.text.slice(0, start) + f.es + "(" + editing.text.slice(caretToken.pos);
    setEditing({ ...editing, text });
    const at = start + f.es.length + 1;
    setCaret(at);
    requestAnimationFrame(() => {
      const el = document.activeElement === barInput.current ? barInput.current : input.current;
      el?.setSelectionRange(at, at);
    });
  };
  /** Función en la que está el cursor (para mostrar su sintaxis). */
  const currentFn = (() => {
    if (!editing?.text.startsWith("=")) return null;
    const pos = Math.min(caret, editing.text.length);
    let depth = 0;
    for (let i = pos - 1; i >= 0; i--) {
      const ch = editing.text[i];
      if (ch === ")") depth++;
      else if (ch === "(") {
        if (depth === 0) {
          const m = /([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9.]*)$/.exec(editing.text.slice(0, i));
          return m ? findFunction(m[1]) ?? null : null;
        }
        depth--;
      }
    }
    return null;
  })();

  const editKey = (e: RKeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (suggestions.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setAcIndex((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length);
      return;
    }
    if (suggestions.length && e.key === "Tab") {
      e.preventDefault();
      acceptSuggestion(suggestions[acIndex] ?? suggestions[0]);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      commit(e.shiftKey ? "up" : "down");
    } else if (e.key === "Tab") {
      e.preventDefault();
      commit(e.shiftKey ? "left" : "right");
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    } else if (editing?.typed && !editing.text.startsWith("=") && e.key.startsWith("Arrow")) {
      // Al escribir un valor (no una fórmula), las flechas confirman y se mueven, como Excel.
      e.preventDefault();
      commit(e.key === "ArrowDown" ? "down" : e.key === "ArrowUp" ? "up" : e.key === "ArrowRight" ? "right" : "left");
    }
  };

  // ---- Formato ----
  const toggleFmt = (k: "b" | "i" | "s") => {
    if (readOnly) return;
    const on = !fmtOf(activeKey)?.[k];
    S.setFormat(blockId, selKeys(), { [k]: on });
  };
  const setNumberFormat = (nf: NumberFormat) => !readOnly && S.setFormat(blockId, selKeys(), { nf: nf === "general" ? undefined : nf, dec: undefined });
  const bumpDecimals = (d: number) => {
    if (readOnly) return;
    const cur = fmtOf(activeKey)?.dec ?? (fmtOf(activeKey)?.nf === "percent" ? 0 : 2);
    S.setFormat(blockId, selKeys(), { dec: Math.max(0, Math.min(10, cur + d)), nf: fmtOf(activeKey)?.nf ?? "number" });
  };
  const autosum = () => {
    if (readOnly) return;
    // Σ: suma el bloque de números contiguo encima (o a la izquierda) de la celda activa.
    const isNum = (r: number, c: number) => typeof computed.get(addr(r, c))?.value === "number";
    let r = sel.ar - 1;
    while (r >= 0 && isNum(r, sel.ac)) r--;
    if (r < sel.ar - 1) {
      S.setInputs(blockId, { [activeKey]: `=SUMA(${addr(r + 1, sel.ac)}:${addr(sel.ar - 1, sel.ac)})` });
      return;
    }
    let c = sel.ac - 1;
    while (c >= 0 && isNum(sel.ar, c)) c--;
    if (c < sel.ac - 1) S.setInputs(blockId, { [activeKey]: `=SUMA(${addr(sel.ar, c + 1)}:${addr(sel.ar, sel.ac - 1)})` });
    else startEdit("=SUMA(", true);
  };

  // ---- Redimensionar columnas ----
  const resizeCol = (e: React.MouseEvent, c: number) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = width(c);
    const th = (e.currentTarget as HTMLElement).parentElement as HTMLElement;
    let w = startW;
    const move = (ev: MouseEvent) => {
      w = Math.max(44, Math.min(600, startW + ev.clientX - startX));
      th.style.width = `${w}px`;
      th.style.minWidth = `${w}px`;
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      if (w !== startW) S.setColWidth(blockId, c, w);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };

  // ---- Referencias coloreadas al editar ----
  const refHighlights = useMemo(() => {
    if (!editing?.text.startsWith("=")) return [];
    const seen = new Map<string, number>();
    return formulaRefs(editing.text)
      .map((r) => {
        const range = parseRange(r.text.replace(/\$/g, ""));
        if (!range) return null;
        const key = rangeToString(range);
        if (!seen.has(key)) seen.set(key, seen.size);
        return { range, color: REF_COLORS[seen.get(key)! % REF_COLORS.length], text: r.text };
      })
      .filter((x): x is NonNullable<typeof x> => !!x);
  }, [editing?.text]);
  const refColorOf = (r: number, c: number) => refHighlights.find((h) => r >= h.range.start.row && r <= h.range.end.row && c >= h.range.start.col && c <= h.range.end.col);

  // ---- Barra de estado ----
  const stats = useMemo(() => {
    if (n.r0 === n.r1 && n.c0 === n.c1) return null;
    const nums: number[] = [];
    let count = 0;
    for (let r = n.r0; r <= n.r1; r++)
      for (let c = n.c0; c <= n.c1; c++) {
        const v = computed.get(addr(r, c))?.value;
        if (v !== null && v !== undefined) count++;
        if (typeof v === "number") nums.push(v);
      }
    if (count < 2) return null;
    const sum = nums.reduce((a, b) => a + b, 0);
    const f = (x: number) => x.toLocaleString("es", { maximumFractionDigits: 4 });
    return nums.length
      ? [`Promedio: ${f(sum / nums.length)}`, `Recuento: ${count}`, `Suma: ${f(sum)}`, `Mín.: ${f(Math.min(...nums))}`, `Máx.: ${f(Math.max(...nums))}`]
      : [`Recuento: ${count}`];
  }, [computed, n.r0, n.r1, n.c0, n.c1]);

  const activeComputed = computed.get(activeKey);
  const activeFmt = fmtOf(activeKey);
  const barValue = editing ? editing.text : (data.cells[activeKey]?.v ?? "");
  const fill = fillTo ? { r0: n.r0, c0: n.c0, r1: fillTo.r1, c1: fillTo.c1 } : null;
  const charts = data.charts ?? [];

  return (
    <div className={`sheet${focused ? " focused" : ""}`} contentEditable={false}>
      {!readOnly && (
        <div className="sheet-toolbar" onMouseDown={(e) => e.target instanceof HTMLButtonElement && e.preventDefault()}>
          <button className={`tb-btn${activeFmt?.b ? " on" : ""}`} title="Negrita (Ctrl+B)" onClick={() => toggleFmt("b")}><b>B</b></button>
          <button className={`tb-btn${activeFmt?.i ? " on" : ""}`} title="Cursiva (Ctrl+I)" onClick={() => toggleFmt("i")}><i>i</i></button>
          <button className={`tb-btn${activeFmt?.s ? " on" : ""}`} title="Tachado" onClick={() => toggleFmt("s")}><s>S</s></button>
          <span className="tb-sep" />
          {(["left", "center", "right"] as const).map((a) => (
            <button key={a} className={`tb-btn${activeFmt?.align === a ? " on" : ""}`} title={{ left: "Alinear a la izquierda", center: "Centrar", right: "Alinear a la derecha" }[a]} onClick={() => S.setFormat(blockId, selKeys(), { align: activeFmt?.align === a ? undefined : a })}>
              <AlignIcon kind={a} />
            </button>
          ))}
          <span className="tb-sep" />
          <Selector className="sheet-nf" value={activeFmt?.nf ?? "general"} onChange={(e) => setNumberFormat(e.target.value as NumberFormat)} title="Formato de número">
            <option value="general">General</option>
            <option value="number">Número</option>
            <option value="currency">Moneda (€)</option>
            <option value="percent">Porcentaje</option>
            <option value="date">Fecha</option>
            <option value="datetime">Fecha y hora</option>
            <option value="text">Texto</option>
          </Selector>
          <button className="tb-btn" title="Menos decimales" onClick={() => bumpDecimals(-1)}>,0</button>
          <button className="tb-btn" title="Más decimales" onClick={() => bumpDecimals(1)}>,00</button>
          <span className="tb-sep" />
          <button className="tb-btn" title="Color del texto" onClick={(e) => setPopover({ kind: "color", anchor: e.currentTarget.getBoundingClientRect() })}>
            <span className="tb-color">A</span>
          </button>
          <button className="tb-btn" title="Color de relleno" onClick={(e) => setPopover({ kind: "bg", anchor: e.currentTarget.getBoundingClientRect() })}>
            <span className="fill-icon" />
          </button>
          <span className="tb-sep" />
          <button className="tb-btn" title="Autosuma" onClick={autosum}>Σ</button>
          <button className="tb-btn tb-wide" title="Insertar función" onClick={(e) => setPopover({ kind: "fx", anchor: e.currentTarget.getBoundingClientRect() })}>
            <i>fx</i>
          </button>
          <span className="tb-sep" />
          <button className={`tb-btn tb-wide${data.cf?.length ? " on" : ""}`} title="Formato condicional" onClick={(e) => setPopover({ kind: "cf", anchor: e.currentTarget.getBoundingClientRect() })}>
            <CFIcon /> <span className="tb-label">Condicional</span>
          </button>
          <button className="tb-btn tb-wide" title="Insertar gráfico" onClick={(e) => setBuilder({ anchor: e.currentTarget.getBoundingClientRect() })}>
            <ChartIcon /> <span className="tb-label">Gráfico</span>
          </button>
          <span className="spacer" />
          <button className={`tb-btn${data.headerRow ? " on" : ""}`} title="Primera fila como encabezado" aria-label="Primera fila como encabezado" aria-pressed={!!data.headerRow} onClick={() => S.setSheetFlag(blockId, "headerRow", !data.headerRow)}>
            <HeaderIcon />
          </button>
        </div>
      )}
      <div className="formula-bar">
        <span className="name-box" title="Celda activa">{n.r0 === n.r1 && n.c0 === n.c1 ? activeKey : `${rangeToString({ start: { row: n.r0, col: n.c0 }, end: { row: n.r1, col: n.c1 } })}`}</span>
        <span className="fx-label"><i>fx</i></span>
        <input
          ref={barInput}
          className="fx-input"
          value={barValue}
          readOnly={readOnly}
          spellCheck={false}
          aria-label="Barra de fórmulas"
          onFocus={() => {
            if (!editing && !readOnly) setEditing({ key: activeKey, text: data.cells[activeKey]?.v ?? "", typed: false });
          }}
          onChange={(e) => {
            if (editing) setEditing({ ...editing, text: e.target.value });
            syncCaret(e);
          }}
          onSelect={syncCaret}
          onKeyUp={syncCaret}
          onKeyDown={editKey}
          onBlur={(e) => {
            if (e.relatedTarget && root.current?.contains(e.relatedTarget as Node)) return;
            if (editing && !dragging.current) commit("none");
          }}
        />
      </div>
      {editing && (currentFn || activeComputed?.error) && (
        <div className="fn-hint">
          {currentFn ? (
            <>
              <code>{currentFn.sig}</code> <span className="muted">— {currentFn.desc}</span>
            </>
          ) : (
            <span className="formula-err"><Icon.alerta className="ico" /> {activeComputed?.error}</span>
          )}
        </div>
      )}
      <div
        ref={root}
        className="sheet-grid-wrap"
        tabIndex={0}
        onKeyDown={gridKey}
        onFocus={() => setFocused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocused(false)}
        onDoubleClick={(e) => {
          const cell = (e.target as HTMLElement).closest<HTMLElement>("[data-cell]");
          if (cell) startEdit();
        }}
      >
        <table className="sheet-grid" role="grid" aria-label="Hoja de cálculo">
          <colgroup>
            <col style={{ width: 40 }} />
            {Array.from({ length: data.cols }, (_, c) => (
              <col key={c} style={{ width: width(c) }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th className="corner" onClick={() => setSel({ r0: 0, c0: 0, r1: data.rows - 1, c1: data.cols - 1, ar: 0, ac: 0 })} />
              {Array.from({ length: data.cols }, (_, c) => (
                <th
                  key={c}
                  className={`col-head${c >= n.c0 && c <= n.c1 ? " hl" : ""}`}
                  style={{ width: width(c), minWidth: width(c) }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    focusGrid();
                    setSel({ r0: 0, c0: c, r1: data.rows - 1, c1: c, ar: 0, ac: c });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!readOnly) setMenu({ anchor: e.currentTarget.getBoundingClientRect(), axis: "col", index: c });
                  }}
                >
                  {colName(c)}
                  {!readOnly && (
                    <button className="head-menu" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => setMenu({ anchor: e.currentTarget.getBoundingClientRect(), axis: "col", index: c })} aria-label={`Opciones de la columna ${colName(c)}`}>
                      <Icon.chevronDown size={10} />
                    </button>
                  )}
                  <span className="col-resizer" onMouseDown={(e) => resizeCol(e, c)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: data.rows }, (_, r) => (
              <tr key={r} className={data.headerRow && r === 0 ? "header-row" : ""} style={{ height: ROW_H }}>
                <th
                  className={`row-head${r >= n.r0 && r <= n.r1 ? " hl" : ""}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    focusGrid();
                    setSel({ r0: r, c0: 0, r1: r, c1: data.cols - 1, ar: r, ac: 0 });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!readOnly) setMenu({ anchor: e.currentTarget.getBoundingClientRect(), axis: "row", index: r });
                  }}
                >
                  {r + 1}
                </th>
                {Array.from({ length: data.cols }, (_, c) => {
                  const k = addr(r, c);
                  const comp = computed.get(k);
                  const f = fmtOf(k);
                  const inSel = r >= n.r0 && r <= n.r1 && c >= n.c0 && c <= n.c1;
                  const active = r === sel.ar && c === sel.ac;
                  const inFill = fill && r >= fill.r0 && r <= fill.r1 && c >= fill.c0 && c <= fill.c1 && !inSel;
                  const ref = editing ? refColorOf(r, c) : undefined;
                  const value = comp?.value ?? null;
                  const isEdit = editing?.key === k && !(document.activeElement === barInput.current);
                  const text = display(k, comp);
                  const align = f?.align ?? (f?.nf === "text" ? "left" : defaultAlign(value));
                  // El formato condicional tiene prioridad sobre el manual, como en Excel.
                  const cfr = cfMap.get(k);
                  const st = cfr?.style;
                  const colorName = st?.color ?? f?.color;
                  const bgName = cfr?.fill ? undefined : (st?.bg ?? f?.bg);
                  const cls = [
                    "cell",
                    inSel ? "sel" : "",
                    active ? "active" : "",
                    inFill ? "fill-preview" : "",
                    isError(value) ? "err" : "",
                    comp?.spillFrom ? "spilled" : "",
                    f?.b || st?.b || (data.headerRow && r === 0) ? "bold" : "",
                    f?.i || st?.i ? "italic" : "",
                    f?.s || st?.s ? "strike" : "",
                    colorName && !cfr?.fill ? `c-${colorName}` : "",
                    bgName ? `bg-${bgName}` : "",
                  ].join(" ");
                  return (
                    <td
                      key={c}
                      data-cell={k}
                      className={cls}
                      style={{
                        textAlign: align,
                        ...(cfr?.fill ? { background: cfr.fill, color: cfr.ink } : {}),
                        ...(ref ? { boxShadow: `inset 0 0 0 2px ${ref.color}` } : {}),
                      }}
                      onMouseDown={(e) => cellDown(e, r, c)}
                      onMouseEnter={() => cellEnter(r, c)}
                      title={comp?.error}
                      aria-selected={inSel}
                    >
                      {isEdit ? (
                        <input
                          ref={input}
                          className="cell-editor"
                          value={editing!.text}
                          spellCheck={false}
                          onChange={(e) => {
                            setEditing({ ...editing!, text: e.target.value });
                            syncCaret(e);
                          }}
                          onSelect={syncCaret}
                          onKeyUp={syncCaret}
                          onKeyDown={editKey}
                          onBlur={(e) => {
                            if (dragging.current === "point" || (e.relatedTarget && (e.relatedTarget === barInput.current || (e.relatedTarget as HTMLElement).closest?.(".ac-list")))) return;
                            commit("none");
                          }}
                        />
                      ) : (
                        <>
                          {cfr?.bar && <span className="cf-bar" style={{ left: `${cfr.bar.start * 100}%`, width: `${(cfr.bar.end - cfr.bar.start) * 100}%`, background: cfr.bar.color }} />}
                          {cfr?.icon && (
                            <span className="cf-icon" style={{ color: cfr.icon.color }} title={cfr.icon.label} aria-label={cfr.icon.label}>
                              {cfr.icon.glyph}
                            </span>
                          )}
                          {!cfr?.iconOnly && <span className="cell-text">{text}</span>}
                        </>
                      )}
                      {!readOnly && !editing && r === n.r1 && c === n.c1 && (
                        <span
                          className="fill-handle"
                          title="Arrastra para rellenar"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            dragging.current = "fill";
                            setFillTo({ r1: n.r1, c1: n.c1 });
                          }}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!readOnly && (
          <>
            <button className="sheet-add-row" onClick={() => S.setSize(blockId, data.rows + 1, data.cols)} title="Añadir fila">
              <Icon.plus size={12} /> Fila
            </button>
            <button
              className="sheet-add-col"
              style={{ left: 40 + Array.from({ length: data.cols }, (_, c) => width(c)).reduce((a, b) => a + b, 0) }}
              onClick={() => S.setSize(blockId, data.rows, data.cols + 1)}
              title="Añadir columna"
            >
              <Icon.plus size={12} />
            </button>
          </>
        )}
        {editing && suggestions.length > 0 && (
          <AutocompleteList items={suggestions} active={acIndex} onPick={acceptSuggestion} anchorKey={editing.key} root={root.current} />
        )}
      </div>
      <div className="sheet-status">
        {editing ? (
          <span>{editing.text.startsWith("=") ? (pointable() ? "Señalar: haz clic en una celda para insertar su referencia" : "Editando fórmula") : "Introducir"}</span>
        ) : stats ? (
          stats.map((s) => <span key={s}>{s}</span>)
        ) : (
          <span className="muted">{activeComputed?.formula ? "Fórmula" : ""}</span>
        )}
      </div>
      {charts.length > 0 && (
        <div className="sheet-charts">
          {charts.map((ch) => (
            <ChartCard key={ch.id} spec={ch} computed={computed} data={data} readOnly={readOnly} onEdit={(a) => setBuilder({ anchor: a, chartId: ch.id })} onDelete={() => S.deleteChart(blockId, ch.id)} />
          ))}
        </div>
      )}

      {menu && (
        <MenuPopover
          anchor={menu.anchor}
          onClose={() => setMenu(null)}
          items={
            menu.axis === "col"
              ? [
                  { heading: `Columna ${colName(menu.index)}` },
                  { label: "Insertar columna a la izquierda", icon: "plus", onSelect: () => S.insertLines(blockId, "col", menu.index, 1) },
                  { label: "Insertar columna a la derecha", icon: "plus", onSelect: () => S.insertLines(blockId, "col", menu.index + 1, 1) },
                  { label: "Ordenar A → Z", icon: "sort", onSelect: () => sortBy(menu.index, false) },
                  { label: "Ordenar Z → A", icon: "sort", onSelect: () => sortBy(menu.index, true) },
                  { divider: true },
                  { label: "Eliminar columna", icon: "trash", danger: true, disabled: data.cols <= 1, onSelect: () => S.insertLines(blockId, "col", menu.index, -1) },
                ]
              : [
                  { heading: `Fila ${menu.index + 1}` },
                  { label: "Insertar fila encima", icon: "plus", onSelect: () => S.insertLines(blockId, "row", menu.index, 1) },
                  { label: "Insertar fila debajo", icon: "plus", onSelect: () => S.insertLines(blockId, "row", menu.index + 1, 1) },
                  { divider: true },
                  { label: "Eliminar fila", icon: "trash", danger: true, disabled: data.rows <= 1, onSelect: () => S.insertLines(blockId, "row", menu.index, -1) },
                ]
          }
        />
      )}
      {popover?.kind === "color" || popover?.kind === "bg" ? (
        <Popover anchor={popover.anchor} onClose={() => setPopover(null)} width={210}>
          <div className="menu color-menu">
            <div className="menu-heading">{popover.kind === "color" ? "Color del texto" : "Color de relleno"}</div>
            {BASE_COLORS.map(([col, label]) => (
              <div
                key={col}
                className="menu-item"
                onClick={() => {
                  S.setFormat(blockId, selKeys(), popover.kind === "color" ? { color: col === "default" ? undefined : col } : { bg: col === "default" ? undefined : col });
                  setPopover(null);
                }}
              >
                <span className={`color-swatch ${popover.kind === "color" ? `c-${col}` : col === "default" ? "" : `bg-${col}`}`}>A</span>
                <span className="menu-label">{col === "default" ? "Ninguno" : label}</span>
              </div>
            ))}
          </div>
        </Popover>
      ) : null}
      {popover?.kind === "cf" && (
        <ConditionalManager
          anchor={popover.anchor}
          blockId={blockId}
          rules={data.cf ?? []}
          selection={rangeToString({ start: { row: n.r0, col: n.c0 }, end: { row: n.r1, col: n.c1 } })}
          onClose={() => setPopover(null)}
        />
      )}
      {popover?.kind === "fx" && (
        <FunctionPicker
          anchor={popover.anchor}
          onClose={() => setPopover(null)}
          onPick={(f) => {
            setPopover(null);
            startEdit(`=${f.es}(`, true);
          }}
        />
      )}
      {builder && (
        <ChartBuilder
          anchor={builder.anchor}
          blockId={blockId}
          data={data}
          computed={computed}
          initial={builder.chartId ? charts.find((c) => c.id === builder.chartId) : undefined}
          defaultRange={n.r0 === n.r1 && n.c0 === n.c1 ? guessRange(data) : rangeToString({ start: { row: n.r0, col: n.c0 }, end: { row: n.r1, col: n.c1 } })}
          onClose={() => setBuilder(null)}
        />
      )}
    </div>
  );

  function sortBy(col: number, desc: boolean) {
    // Ordena el bloque de datos (sin la fila de encabezado) por esa columna.
    const r0 = data.headerRow ? 1 : 0;
    let r1 = data.rows - 1;
    while (r1 > r0 && !Array.from({ length: data.cols }, (_, c) => data.cells[addr(r1, c)]?.v).some(Boolean)) r1--;
    S.sortRange(blockId, { r0, c0: 0, r1, c1: data.cols - 1 }, col, (k) => computed.get(k)?.value ?? null, desc);
  }
}

/** Desplaza referencias al pegar fórmulas copiadas dentro de Bloques. */
const shiftLocal = shiftFormula;

/** Rango con datos (para proponerlo al crear un gráfico). */
function guessRange(data: SheetData): string {
  let r1 = -1;
  let c1 = -1;
  for (const k of Object.keys(data.cells)) {
    if (!data.cells[k].v) continue;
    const m = /^([A-Z]+)(\d+)$/.exec(k);
    if (!m) continue;
    const r = Number(m[2]) - 1;
    const c = m[1].split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    r1 = Math.max(r1, r);
    c1 = Math.max(c1, c);
  }
  return r1 < 0 ? "A1:B5" : rangeToString({ start: { row: 0, col: 0 }, end: { row: r1, col: c1 } });
}

function AutocompleteList({ items, active, onPick, anchorKey, root }: { items: FnDef[]; active: number; onPick: (f: FnDef) => void; anchorKey: string; root: HTMLElement | null }) {
  const cell = root?.querySelector<HTMLElement>(`[data-cell="${anchorKey}"]`);
  if (!cell || !root) return null;
  const top = cell.offsetTop + cell.offsetHeight + 2;
  const left = cell.offsetLeft;
  return (
    <div className="ac-list" style={{ top, left }} role="listbox">
      {items.map((f, i) => (
        <div
          key={f.en}
          className={`ac-item${i === active ? " active" : ""}`}
          role="option"
          aria-selected={i === active}
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(f);
          }}
        >
          <span className="ac-name">{f.es}</span>
          {f.en !== f.es && <span className="ac-en">{f.en}</span>}
          <span className="ac-desc">{f.desc}</span>
        </div>
      ))}
      <div className="ac-foot">Tab para insertar · ↑↓ para elegir</div>
    </div>
  );
}

function FunctionPicker({ anchor, onClose, onPick }: { anchor: Anchor; onClose: () => void; onPick: (f: FnDef) => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<FnDef["cat"] | "Todas">("Todas");
  const cats = ["Todas", ...Array.from(new Set(FUNCTIONS.map((f) => f.cat)))] as (FnDef["cat"] | "Todas")[];
  const list = FUNCTIONS.filter((f) => (cat === "Todas" || f.cat === cat) && (!q || `${f.es} ${f.en} ${f.desc}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <Popover anchor={anchor} onClose={onClose} width={440}>
      <div className="fn-picker">
        <input autoFocus className="picker-input" placeholder="Buscar función (español o inglés)…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="fn-cats">
          {cats.map((c) => (
            <button key={c} className={`chip${c === cat ? " on" : ""}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="fn-list">
          {list.map((f) => (
            <div key={f.en} className="menu-item fn-item" onClick={() => onPick(f)}>
              <span className="menu-label">
                <span><b>{f.es}</b> <span className="muted sm">{f.en}</span></span>
                <span className="menu-sublabel">{f.sig}</span>
                <span className="menu-sublabel">{f.desc}</span>
              </span>
            </div>
          ))}
          {list.length === 0 && <div className="menu-empty">Sin resultados</div>}
        </div>
        <div className="muted sm pad-sm">{FUNCTIONS.length} funciones · se aceptan nombres en español e inglés y separadores «;» o «,».</div>
      </div>
    </Popover>
  );
}

function AlignIcon({ kind }: { kind: "left" | "center" | "right" }) {
  const lines = kind === "left" ? [[2, 14], [2, 10], [2, 12]] : kind === "right" ? [[2, 14], [6, 14], [4, 14]] : [[2, 14], [4, 12], [3, 13]];
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      {lines.map(([a, b], i) => (
        <path key={i} d={`M${a} ${4 + i * 4}H${b}`} />
      ))}
    </svg>
  );
}

function HeaderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
      <rect x="2" y="2.5" width="12" height="3.5" rx="1.5" fill="currentColor" stroke="none" />
      <path d="M6 6v7.5M10 6v7.5M2 9.7h12" />
    </svg>
  );
}

function CFIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="2" y="2.5" width="12" height="3" rx="1" fill="currentColor" opacity="0.25" />
      <rect x="2" y="2.5" width="8" height="3" rx="1" fill="currentColor" />
      <rect x="2" y="7" width="12" height="3" rx="1" fill="currentColor" opacity="0.25" />
      <rect x="2" y="7" width="4" height="3" rx="1" fill="currentColor" />
      <rect x="2" y="11.5" width="12" height="3" rx="1" fill="currentColor" opacity="0.25" />
      <rect x="2" y="11.5" width="10.5" height="3" rx="1" fill="currentColor" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5" />
    </svg>
  );
}

