// Utilidades de cursor para contentEditable con desplazamientos en "caracteres
// del modelo": un nodo atómico (contenteditable=false) o un <br> cuenta como 1.

const isAtomic = (n: Node) => n.nodeType === Node.ELEMENT_NODE && (n as HTMLElement).contentEditable === "false";

function nodeLength(n: Node): number {
  if (n.nodeType === Node.TEXT_NODE) return (n.textContent ?? "").replace(/​/g, "").length;
  if (isAtomic(n) || (n as HTMLElement).tagName === "BR") return 1;
  let len = 0;
  for (const c of n.childNodes) len += nodeLength(c);
  return len;
}

/** Desplazamiento en el modelo de (container, offset) del DOM dentro de root. */
function toModelOffset(root: Node, container: Node, offset: number): number {
  let total = 0;
  let found = false;
  const walk = (n: Node): void => {
    if (found) return;
    if (n === container) {
      if (n.nodeType === Node.TEXT_NODE) {
        total += (n.textContent ?? "").slice(0, offset).replace(/​/g, "").length;
      } else {
        for (let i = 0; i < offset && i < n.childNodes.length; i++) total += nodeLength(n.childNodes[i]);
      }
      found = true;
      return;
    }
    if (n !== root && (n.nodeType === Node.TEXT_NODE || isAtomic(n) || (n as HTMLElement).tagName === "BR")) {
      // Si el contenedor está dentro de un nodo atómico, cuenta como "después".
      if (isAtomic(n) && n.contains(container)) {
        total += 1;
        found = true;
        return;
      }
      total += nodeLength(n);
      return;
    }
    for (const c of n.childNodes) walk(c);
  };
  walk(root);
  return total;
}

export function getSelectionOffsets(root: HTMLElement): { start: number; end: number } | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  if (!root.contains(r.startContainer) || !root.contains(r.endContainer)) return null;
  const start = toModelOffset(root, r.startContainer, r.startOffset);
  const end = r.collapsed ? start : toModelOffset(root, r.endContainer, r.endOffset);
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

/** Punto del DOM que corresponde a un desplazamiento del modelo. */
function toDomPoint(root: HTMLElement, offset: number): { node: Node; offset: number } {
  let remaining = offset;
  let result: { node: Node; offset: number } | null = null;
  const walk = (n: Node): void => {
    if (result) return;
    for (let i = 0; i < n.childNodes.length; i++) {
      const c = n.childNodes[i];
      if (result) return;
      if (c.nodeType === Node.TEXT_NODE) {
        const len = nodeLength(c);
        if (remaining <= len) {
          // Ajusta por caracteres de ancho cero que no cuentan.
          const text = c.textContent ?? "";
          let real = 0;
          let counted = 0;
          while (real < text.length && counted < remaining) {
            if (text[real] !== "​") counted++;
            real++;
          }
          result = { node: c, offset: real };
          return;
        }
        remaining -= len;
      } else if (isAtomic(c) || (c as HTMLElement).tagName === "BR") {
        if (remaining === 0) {
          result = { node: n, offset: i };
          return;
        }
        remaining -= 1;
        if (remaining === 0 && i === n.childNodes.length - 1) {
          result = { node: n, offset: i + 1 };
          return;
        }
      } else {
        walk(c);
      }
    }
  };
  walk(root);
  return result ?? { node: root, offset: root.childNodes.length };
}

export function setSelectionOffsets(root: HTMLElement, start: number, end = start) {
  const sel = window.getSelection();
  if (!sel) return;
  const total = nodeLength(root);
  const a = toDomPoint(root, Math.max(0, Math.min(start, total)));
  const b = start === end ? a : toDomPoint(root, Math.max(0, Math.min(end, total)));
  const r = document.createRange();
  r.setStart(a.node, a.offset);
  r.setEnd(b.node, b.offset);
  sel.removeAllRanges();
  sel.addRange(r);
}

export function textLength(root: HTMLElement): number {
  return nodeLength(root);
}

function caretRect(): DOMRect | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0).cloneRange();
  r.collapse(true);
  const rects = r.getClientRects();
  if (rects.length) return rects[0];
  // Rango vacío (línea vacía): se inserta un marcador temporal para medir.
  const span = document.createElement("span");
  span.textContent = "​";
  r.insertNode(span);
  const rect = span.getBoundingClientRect();
  const parent = span.parentNode;
  span.remove();
  parent?.normalize();
  return rect;
}

const LINE_TOLERANCE = 6;

export function isCaretOnFirstLine(root: HTMLElement): boolean {
  if (!root.textContent) return true;
  const c = caretRect();
  if (!c) return true;
  const style = getComputedStyle(root);
  const top = root.getBoundingClientRect().top + parseFloat(style.paddingTop || "0");
  const line = parseFloat(style.lineHeight) || 24;
  return c.top - top < line - LINE_TOLERANCE + 4;
}

export function isCaretOnLastLine(root: HTMLElement): boolean {
  if (!root.textContent) return true;
  const c = caretRect();
  if (!c) return true;
  const style = getComputedStyle(root);
  const bottom = root.getBoundingClientRect().bottom - parseFloat(style.paddingBottom || "0");
  const line = parseFloat(style.lineHeight) || 24;
  return bottom - c.bottom < line - LINE_TOLERANCE + 4;
}

/** Coordenada X del cursor (para conservar la columna al cambiar de bloque). */
export function caretX(): number | null {
  return caretRect()?.left ?? null;
}

/** Coloca el cursor en la línea superior o inferior de root lo más cerca posible de x. */
export function placeCaretAtX(root: HTMLElement, x: number, line: "first" | "last") {
  const rect = root.getBoundingClientRect();
  const style = getComputedStyle(root);
  const lh = parseFloat(style.lineHeight) || 24;
  const y = line === "first" ? rect.top + lh / 2 + parseFloat(style.paddingTop || "0") : rect.bottom - lh / 2 - parseFloat(style.paddingBottom || "0");
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  let node: Node | null = null;
  let offset = 0;
  if (doc.caretPositionFromPoint) {
    const p = doc.caretPositionFromPoint(x, y);
    if (p) {
      node = p.offsetNode;
      offset = p.offset;
    }
  } else if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y);
    if (r) {
      node = r.startContainer;
      offset = r.startOffset;
    }
  }
  if (node && root.contains(node)) {
    const sel = window.getSelection()!;
    const r = document.createRange();
    r.setStart(node, offset);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    return true;
  }
  return false;
}
