// Comportamiento de teclado del editor de bloques, reproduciendo el de Notion
// (ANALISIS.md §7.4): dividir, fusionar, anidar, navegar y atajos Markdown.

import type { KeyboardEvent } from "react";
import * as A from "../../core/actions";
import { concat, inlineEquation, plain, rtLength, setMark, slice, toggleMark } from "../../core/richtext";
import { store } from "../../core/store";
import type { Block, BlockType, ID, Mark, RichText } from "../../core/types";
import { requestFocus, selectionAtom, textLigaturesAtom, titleKey, type FocusPos } from "../state";
import { caretX, isCaretOnFirstLine, isCaretOnLastLine, placeCaretAtX } from "./caret";
import type { EditableHandle } from "./Editable";
import { closeInlineMenu, handleInlineMenuKey, inlineMenuAtom } from "./InlineMenu";
import { linkRequest, toggleSelectionMark } from "./FormatToolbar";

const LIST_TYPES: BlockType[] = ["bulleted_list", "numbered_list", "to_do", "toggle"];

/**
 * Ligaduras de texto, de la más larga a la más corta. Cada una se completa con su último
 * carácter; las largas se forman sobre la corta ya convertida («--» → «—» y luego «—>» → «⟶»).
 */
export const LIGATURES: [string, string][] = [
  ["(tm)", "™"],
  ["⟵>", "⟷"], // <-->
  ["⟸>", "⟺"], // <==>
  ["⩵>", "⟹"], // ==>
  ["—>", "⟶"], // -->
  ["-->", "⟶"], // «--» al principio del bloque no se convierte (divisor «---»)
  ["←>", "↔"], // <->
  ["≤>", "⇔"], // <=>
  ["≠=", "≢"], // !==
  ["⩵=", "≡"], // ===
  ["≤=", "⟸"], // <==
  ["←-", "⟵"], // <--
  ["(c)", "©"],
  ["(r)", "®"],
  ["->", "→"],
  ["<-", "←"],
  ["=>", "⇒"],
  ["<=", "≤"],
  [">=", "≥"],
  ["!=", "≠"],
  ["==", "⩵"],
  ["--", "—"],
];
/** Lo que se escribió para cada símbolo: Retroceso justo después lo devuelve tal cual. */
const LIGATURE_SOURCE: Record<string, string> = {
  "→": "->", "←": "<-", "↔": "<->", "⇒": "=>", "⇔": "<=>", "≤": "<=", "≥": ">=", "≠": "!=", "⩵": "==", "≡": "===", "≢": "!==",
  "⟶": "-->", "⟵": "<--", "⟷": "<-->", "⟹": "==>", "⟸": "<==", "⟺": "<==>", "—": "--",
};
/** Última ligadura aplicada: un Retroceso inmediato la deshace. */
let lastLigature: { blockId: ID; pos: number; from: string; to: string } | null = null;

const editableKey = (b: Block) => b.id;

/** Bloques con texto editable en orden visual. */
function editableBlocks(pageId: ID): Block[] {
  return A.visibleBlocks(pageId).filter(A.isTextBlock);
}

export function focusSibling(pageId: ID, blockId: ID, dir: -1 | 1, pos: FocusPos, x?: number | null): boolean {
  const list = editableBlocks(pageId);
  const i = list.findIndex((b) => b.id === blockId);
  const target = list[i + dir];
  if (!target) {
    if (dir === -1) {
      requestFocus(titleKey(pageId), pos);
      return true;
    }
    return false;
  }
  if (x != null) {
    const el = document.querySelector<HTMLElement>(`[data-block-id="${target.id}"] .editable`);
    if (el) {
      el.focus({ preventScroll: true });
      if (placeCaretAtX(el, x, dir === -1 ? "last" : "first")) {
        el.scrollIntoView({ block: "nearest" });
        return true;
      }
    }
  }
  requestFocus(editableKey(target), pos);
  return true;
}

/** Tipo del bloque que crea Enter a partir de `b`. */
function nextType(b: Block): BlockType {
  return LIST_TYPES.includes(b.type) ? b.type : "text";
}

function split(b: Block, h: EditableHandle, pageId: ID) {
  const sel = h.getSelection() ?? { start: rtLength(b.properties.title), end: rtLength(b.properties.title) };
  const title = h.read();
  const before = slice(title, 0, sel.start);
  const after = slice(title, sel.end);
  const len = rtLength(title);

  // Enter en un elemento de lista vacío: sale de la lista (desindenta o pasa a texto).
  if (len === 0 && b.type !== "text") {
    if (LIST_TYPES.includes(b.type) && A.outdent(b.id, pageId)) {
      requestFocus(b.id, 0);
      return;
    }
    A.turnInto(b.id, "text");
    requestFocus(b.id, 0);
    return;
  }
  // Cursor al principio de un bloque con texto: se inserta un bloque vacío encima.
  if (sel.start === 0 && sel.end === 0 && len > 0) {
    const parent = A.getBlock(b.parent_id);
    const prevId = parent?.content[parent.content.indexOf(b.id) - 1];
    const type = b.type === "to_do" || b.type === "bulleted_list" || b.type === "numbered_list" ? b.type : "text";
    if (prevId) A.insertAfter(prevId, type);
    else A.insertInside(b.parent_id, type, {}, { first: true });
    requestFocus(b.id, 0);
    return;
  }
  const isOpenParent = (b.type === "toggle" && b.format.toggle_open) || (A.NESTING_TYPES.includes(b.type) && b.content.length > 0 && b.type !== "toggle");
  const props: Record<string, unknown> = { title: after };
  if (b.type === "to_do") props.checked = false;
  store.breakUndoMerge();
  const ops = [A.setOp("block", b.id, ["properties", "title"], before)];
  let newBlock: Block;
  if (isOpenParent) {
    // En un padre abierto, el bloque nuevo es su primer hijo.
    const type: BlockType = b.type === "toggle" ? "text" : nextType(b);
    newBlock = A.makeBlock(type, b.id, "block", { properties: props });
    ops.push(A.setOp("block", newBlock.id, [], newBlock), { table: "block", id: b.id, path: ["content"], command: "listBefore", args: { id: newBlock.id } });
  } else {
    newBlock = A.makeBlock(nextType(b), b.parent_id, b.parent_table, { properties: props });
    ops.push(A.setOp("block", newBlock.id, [], newBlock), { table: b.parent_table === "space" ? "space" : "block", id: b.parent_table === "space" ? A.SPACE_ID : b.parent_id, path: [b.parent_table === "space" ? "pages" : "content"], command: "listAfter", args: { id: newBlock.id, after: b.id } });
  }
  store.transact(ops);
  requestFocus(newBlock.id, 0);
}

function mergeBackward(b: Block, h: EditableHandle, pageId: ID) {
  // 1) Un tipo distinto de texto vuelve a texto (conservando el contenido).
  if (b.type !== "text") {
    A.turnInto(b.id, "text");
    requestFocus(b.id, 0);
    return;
  }
  // 2) Anidado: se desindenta.
  if (b.parent_id !== pageId && A.outdent(b.id, pageId)) {
    requestFocus(b.id, 0);
    return;
  }
  const vis = A.visibleBlocks(pageId);
  const i = vis.findIndex((x) => x.id === b.id);
  const prev = vis[i - 1];
  const title = h.read();
  if (!prev) {
    // Primer bloque: si está vacío y hay más bloques, se elimina; el foco va al título.
    if (rtLength(title) === 0 && vis.length > 1) A.deleteBlocks([b.id]);
    requestFocus(titleKey(pageId), "end");
    return;
  }
  if (!A.isTextBlock(prev) || prev.type === "code") {
    if (rtLength(title) === 0) {
      A.deleteBlocks([b.id]);
      if (A.isTextBlock(prev)) requestFocus(prev.id, "end");
      else selectionAtom.set([prev.id]);
    } else {
      (document.activeElement as HTMLElement | null)?.blur();
      selectionAtom.set([prev.id]);
    }
    return;
  }
  // 3) Fusiona con el anterior: el texto se une y los hijos pasan al anterior.
  const joinAt = rtLength(prev.properties.title);
  const cont = A.getBlock(b.parent_id);
  const ops = [
    A.setOp("block", prev.id, ["properties", "title"], concat(prev.properties.title, title)),
    ...(cont ? [{ table: "block" as const, id: cont.id, path: ["content"], command: "listRemove" as const, args: { id: b.id } }] : []),
    A.updateOp("block", b.id, [], { alive: false }),
    ...b.content.map((cid) => ({ table: "block" as const, id: prev.id, path: ["content"], command: "listAfter" as const, args: { id: cid } })),
    ...b.content.map((cid) => A.updateOp("block", cid, [], { parent_id: prev.id })),
  ];
  store.breakUndoMerge();
  store.transact(ops);
  requestFocus(prev.id, joinAt);
}

function mergeForward(b: Block, h: EditableHandle, pageId: ID) {
  const vis = A.visibleBlocks(pageId);
  const i = vis.findIndex((x) => x.id === b.id);
  const next = vis[i + 1];
  if (!next || !A.isTextBlock(next) || next.type === "code") return;
  const title = h.read();
  const at = rtLength(title);
  const ops = [
    A.setOp("block", b.id, ["properties", "title"], concat(title, next.properties.title)),
    ...(next.parent_table === "block" ? [{ table: "block" as const, id: next.parent_id, path: ["content"], command: "listRemove" as const, args: { id: next.id } }] : []),
    A.updateOp("block", next.id, [], { alive: false }),
    ...next.content.map((cid) => ({ table: "block" as const, id: b.id, path: ["content"], command: "listAfter" as const, args: { id: cid } })),
    ...next.content.map((cid) => A.updateOp("block", cid, [], { parent_id: b.id })),
  ];
  store.transact(ops);
  requestFocus(b.id, at);
}

const TYPE_SHORTCUTS: Record<string, BlockType> = {
  "0": "text",
  "1": "header",
  "2": "sub_header",
  "3": "sub_sub_header",
  "4": "to_do",
  "5": "bulleted_list",
  "6": "numbered_list",
  "7": "toggle",
  "8": "code",
  "9": "page",
};

export function moveBlockUpDown(id: ID, dir: -1 | 1) {
  const b = A.getBlock(id);
  if (!b) return;
  const parent = b.parent_table === "block" ? A.getBlock(b.parent_id) : undefined;
  const list = parent ? parent.content : b.parent_table === "space" ? A.getSpace().pages : [];
  const idx = list.indexOf(id);
  const target = list[idx + dir];
  if (!target) return;
  A.moveBlock(id, target, dir === -1 ? "before" : "after");
}

export interface KeyCtx {
  block: Block;
  pageId: ID;
  handle: EditableHandle;
  readOnly?: boolean;
}

export function handleBlockKeyDown(e: KeyboardEvent<HTMLDivElement>, ctx: KeyCtx) {
  if (handleInlineMenuKey(e)) return;
  const { block: b, pageId, handle: h } = ctx;
  const mod = e.ctrlKey || e.metaKey;
  const sel = h.getSelection();
  const len = h.el ? rtLength(h.read()) : 0;
  const atStart = !!sel && sel.start === 0 && sel.end === 0;
  const atEnd = !!sel && sel.start === len && sel.end === len;

  // Atajos de formato (sobre el modelo, no execCommand).
  if (mod && !e.altKey) {
    const k = e.key.toLowerCase();
    const marks: Record<string, Mark> = { b: ["b"], i: ["i"], u: ["_"], e: ["c"] };
    if (!e.shiftKey && marks[k] && b.type !== "code") {
      e.preventDefault();
      toggleSelectionMark(marks[k]);
      return;
    }
    if (e.shiftKey && k === "s" && b.type !== "code") {
      e.preventDefault();
      toggleSelectionMark(["s"]);
      return;
    }
    if (!e.shiftKey && k === "k" && sel && sel.start !== sel.end) {
      e.preventDefault();
      linkRequest.open?.();
      return;
    }
    if (!e.shiftKey && k === "d") {
      e.preventDefault();
      const [n] = A.duplicateBlocks([b.id]);
      if (n) requestFocus(n, "end");
      return;
    }
    if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      moveBlockUpDown(b.id, e.key === "ArrowUp" ? -1 : 1);
      requestFocus(b.id, sel ?? "end");
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (b.type === "to_do") A.setProperty(b.id, "checked", !b.properties.checked);
      else if (b.type === "toggle" || A.isToggleHeading(b)) A.setFormat(b.id, { toggle_open: !b.format.toggle_open }, { undoable: false });
      else if (b.type === "code") {
        const n = A.insertAfter(b.id, "text")!;
        requestFocus(n.id, 0);
      }
      return;
    }
  }
  if (mod && (e.shiftKey || e.altKey)) {
    const digit = /^Digit(\d)$/.exec(e.code)?.[1];
    if (digit && TYPE_SHORTCUTS[digit]) {
      e.preventDefault();
      const t = TYPE_SHORTCUTS[digit];
      if (t === "page") {
        A.turnInto(b.id, "page");
      } else {
        A.turnInto(b.id, t);
        requestFocus(b.id, sel ?? "end");
      }
      return;
    }
  }

  // Retroceso justo después de una ligadura: vuelve al texto escrito («→» → «->»).
  const lig = lastLigature;
  lastLigature = null;
  if (e.key === "Backspace" && !mod && lig && lig.blockId === b.id && sel && sel.start === sel.end && sel.start === lig.pos) {
    const value = A.getBlock(b.id)?.properties.title;
    const start = lig.pos - lig.to.length;
    if (plain(value).slice(start, lig.pos) === lig.to) {
      e.preventDefault();
      const marks = slice(value, start, lig.pos)[0]?.[1];
      A.setTitle(b.id, concat(slice(value, 0, start), [[lig.from, ...(marks?.length ? [marks] : [])]] as RichText, slice(value, lig.pos)));
      requestFocus(b.id, start + lig.from.length);
      return;
    }
  }

  switch (e.key) {
    case "Enter": {
      if (e.shiftKey || b.type === "code") {
        e.preventDefault();
        document.execCommand("insertText", false, "\n");
        return;
      }
      e.preventDefault();
      closeInlineMenu();
      split(b, h, pageId);
      return;
    }
    case "Backspace": {
      if (atStart) {
        e.preventDefault();
        closeInlineMenu();
        mergeBackward(b, h, pageId);
      }
      return;
    }
    case "Delete": {
      if (atEnd) {
        e.preventDefault();
        mergeForward(b, h, pageId);
      }
      return;
    }
    case "Tab": {
      e.preventDefault();
      if (b.type === "code" && !e.shiftKey) {
        document.execCommand("insertText", false, "  ");
        return;
      }
      const ok = e.shiftKey ? A.outdent(b.id, pageId) : A.indent(b.id);
      if (ok) requestFocus(b.id, sel ?? "end");
      return;
    }
    case "ArrowUp": {
      if (e.shiftKey) {
        if (atStart || (h.el && isCaretOnFirstLine(h.el) && sel?.start === sel?.end)) {
          e.preventDefault();
          h.el?.blur();
          selectionAtom.set([b.id]);
        }
        return;
      }
      if (h.el && isCaretOnFirstLine(h.el)) {
        e.preventDefault();
        focusSibling(pageId, b.id, -1, "end", caretX());
      }
      return;
    }
    case "ArrowDown": {
      if (e.shiftKey) {
        if (atEnd || (h.el && isCaretOnLastLine(h.el) && sel?.start === sel?.end)) {
          e.preventDefault();
          h.el?.blur();
          selectionAtom.set([b.id]);
        }
        return;
      }
      if (h.el && isCaretOnLastLine(h.el)) {
        e.preventDefault();
        focusSibling(pageId, b.id, 1, "start", caretX());
      }
      return;
    }
    case "ArrowLeft": {
      if (atStart && !e.shiftKey) {
        e.preventDefault();
        focusSibling(pageId, b.id, -1, "end");
      }
      return;
    }
    case "ArrowRight": {
      if (atEnd && !e.shiftKey) {
        if (focusSibling(pageId, b.id, 1, "start")) e.preventDefault();
      }
      return;
    }
    case "Escape": {
      e.preventDefault();
      closeInlineMenu();
      h.el?.blur();
      window.getSelection()?.removeAllRanges();
      selectionAtom.set([b.id]);
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// Atajos Markdown y disparadores de menús (tras cada input)
// ---------------------------------------------------------------------------

const BLOCK_PREFIX: [RegExp, BlockType, Record<string, unknown>?][] = [
  [/^#$/, "header"],
  [/^##$/, "sub_header"],
  [/^###$/, "sub_sub_header"],
  [/^[-*+•]$/, "bulleted_list"],
  [/^(1|a|i)[.)]$/, "numbered_list"],
  [/^\[\s?\]$/, "to_do", { checked: false }],
  [/^\[x\]$/i, "to_do", { checked: true }],
  [/^>$/, "toggle"],
  [/^["“|]$/, "quote"],
  [/^```$/, "code"],
];

const INLINE_RULES: [RegExp, Mark][] = [
  [/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/, ["b"]],
  [/__([^_\s](?:[^_]*[^_\s])?)__$/, ["b"]],
  [/(?<![*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/, ["i"]],
  [/(?<![_\w])_([^_\s](?:[^_]*[^_\s])?)_$/, ["i"]],
  [/`([^`]+)`$/, ["c"]],
  [/~~([^~]+)~~$/, ["s"]],
  [/(?<!~)~([^~\s](?:[^~]*[^~\s])?)~$/, ["s"]],
];

function caretAnchor(): DOMRect | null {
  const s = window.getSelection();
  if (!s || !s.rangeCount) return null;
  const r = s.getRangeAt(0).cloneRange();
  r.collapse(true);
  const rect = r.getClientRects()[0] ?? (r.startContainer as Element).getBoundingClientRect?.();
  return rect ?? null;
}

/**
 * Tras convertir **x** en negrita, el navegador continuaría la negrita al seguir
 * escribiendo. Notion no lo hace: se recuerda el límite y se quita la marca de lo
 * que se escriba justo después.
 */
let markBoundary: { blockId: ID; pos: number; type: Mark[0] } | null = null;

export function handleInputAfter(b: Block, value: RichText, data: string | null, h: EditableHandle, pageId: ID) {
  const sel = h.getSelection();
  if (!sel) return;
  if (markBoundary) {
    const mb = markBoundary;
    markBoundary = null;
    if (mb.blockId === b.id && data && sel.start === mb.pos + data.length) {
      A.setTitle(b.id, setMark(value, mb.pos, sel.start, mb.type, null));
      requestFocus(b.id, sel.start);
      return;
    }
  }
  const text = plain(value);
  const caret = sel.start;
  const beforeCaret = text.slice(0, caret);

  // Menú abierto: actualiza la consulta o lo cierra.
  const menu = inlineMenuAtom.get();
  if (menu && menu.blockId === b.id) {
    const q = text.slice(menu.start + menu.triggerLen, caret);
    const triggerGone = text.slice(menu.start, menu.start + menu.triggerLen) !== (menu.kind === "slash" ? "/" : menu.kind === "mention" ? "@" : "[[").slice(0, menu.triggerLen);
    if (caret < menu.start + menu.triggerLen || triggerGone || q.includes("\n") || (menu.kind === "slash" && /\s\s/.test(q)) || q.length > 40) closeInlineMenu();
    else inlineMenuAtom.set({ ...menu, query: q });
    return;
  }
  if (b.type === "code") return;

  // Disparadores de menú.
  if (data === "/") {
    const prevCh = beforeCaret[caret - 2];
    if (prevCh === undefined || /\s/.test(prevCh)) {
      const a = caretAnchor();
      if (a) inlineMenuAtom.set({ kind: "slash", blockId: b.id, pageId, start: caret - 1, triggerLen: 1, query: "", anchor: a });
    }
    return;
  }
  if (data === "@") {
    const prevCh = beforeCaret[caret - 2];
    if (prevCh === undefined || /\s/.test(prevCh)) {
      const a = caretAnchor();
      if (a) inlineMenuAtom.set({ kind: "mention", blockId: b.id, pageId, start: caret - 1, triggerLen: 1, query: "", anchor: a });
    }
    return;
  }
  if (data === "[" && beforeCaret.endsWith("[[")) {
    const a = caretAnchor();
    if (a) inlineMenuAtom.set({ kind: "link", blockId: b.id, pageId, start: caret - 2, triggerLen: 2, query: "", anchor: a });
    return;
  }

  // Atajos de bloque: "prefijo + espacio" al principio.
  if (data === " " && A.isTextBlock(b)) {
    const prefix = beforeCaret.slice(0, -1);
    if (caret === prefix.length + 1) {
      for (const [re, type, extra] of BLOCK_PREFIX) {
        if (re.test(prefix) && (b.type === "text" || type !== b.type)) {
          const rest = slice(value, caret);
          store.transact([
            A.setOp("block", b.id, ["type"], type),
            A.setOp("block", b.id, ["properties", "title"], rest),
            ...Object.entries(extra ?? {}).map(([k, v]) => A.setOp("block", b.id, ["properties", k], v)),
            ...(type === "code" ? [A.updateOp("block", b.id, ["format"], { code_language: b.format.code_language ?? "plain" })] : []),
          ]);
          requestFocus(b.id, 0);
          return;
        }
      }
    }
  }
  // "---" → divisor.
  if (data === "-" && text === "---" && b.type === "text") {
    store.transact([A.setOp("block", b.id, ["type"], "divider"), A.setOp("block", b.id, ["properties", "title"], [])]);
    const n = A.insertAfter(b.id, "text")!;
    requestFocus(n.id, 0);
    return;
  }

  // Ligaduras al escribir: «->» → «→», «!=» → «≠»… (como en Notion). Retroceso justo
  // después devuelve el texto tal cual.
  if (data && textLigaturesAtom.get()) {
    const lower = beforeCaret.toLowerCase();
    const lig = LIGATURES.find(([from]) => from.endsWith(data.toLowerCase()) && lower.endsWith(from));
    // «--» al principio del bloque no se convierte: es el comienzo del divisor «---».
    if (lig && !(lig[0] === "--" && beforeCaret === "--")) {
      const [, to] = lig;
      const from = beforeCaret.slice(-lig[0].length); // tal como se escribió, p. ej. «(C)»
      const start = caret - from.length;
      const marks = slice(value, start, caret)[0]?.[1];
      if (!marks?.some((m) => m[0] === "c" || m[0] === "e")) {
        A.setTitle(b.id, concat(slice(value, 0, start), [[to, ...(marks?.length ? [marks] : [])]] as RichText, slice(value, caret)));
        requestFocus(b.id, start + to.length);
        lastLigature = { blockId: b.id, pos: start + to.length, from: LIGATURE_SOURCE[to] ?? from, to };
        return;
      }
    }
  }

  // $$x/n$$ → ecuación en línea (como en Notion).
  if (data === "$") {
    const m = /\$\$([^$]+)\$\$$/.exec(beforeCaret);
    if (m && m[1].trim()) {
      const start = caret - m[0].length;
      A.setTitle(b.id, concat(slice(value, 0, start), inlineEquation(m[1].trim()), slice(value, caret)));
      requestFocus(b.id, start + 1);
      return;
    }
  }

  // Formato en línea al cerrar el delimitador.
  if (data && "*_`~".includes(data)) {
    for (const [re, mark] of INLINE_RULES) {
      const m = re.exec(beforeCaret);
      if (!m) continue;
      const full = m[0];
      const inner = m[1];
      const start = caret - full.length;
      const delim = (full.length - inner.length) / 2;
      // Dentro de código no se aplica formato.
      let next = concat(slice(value, 0, start), slice(value, start + delim, caret - delim), slice(value, caret));
      next = toggleMark(next, start, start + inner.length, mark);
      A.setTitle(b.id, next);
      requestFocus(b.id, start + inner.length);
      markBoundary = { blockId: b.id, pos: start + inner.length, type: mark[0] };
      return;
    }
  }
}

export function sameRich(a: RichText | undefined, b: RichText | undefined) {
  return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
}
