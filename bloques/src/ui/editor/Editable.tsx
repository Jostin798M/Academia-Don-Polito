// contentEditable controlado por el modelo RichText. Solo reescribe el DOM cuando
// el valor del modelo difiere de lo que ya muestra (así el cursor no salta).

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { fromDOM, plain as plainText, rtEquals, toHTML } from "../../core/richtext";
import type { RichText } from "../../core/types";
import { renderCtx } from "../render-ctx";
import { getBlock, isRow } from "../../core/actions";
import { openExternal } from "../files";
import { navigate, noteUserInput, peekAtom, registerEditable, type FocusPos } from "../state";
import { getSelectionOffsets, setSelectionOffsets, textLength } from "./caret";

export interface EditableHandle {
  el: HTMLDivElement | null;
  getSelection(): { start: number; end: number } | null;
  setSelection(start: number, end?: number): void;
  focus(pos?: FocusPos): void;
  /** Valor actual leído del DOM. */
  read(): RichText;
}

interface Props {
  focusKey?: string;
  value: RichText | undefined;
  onChange(v: RichText): void;
  placeholder?: string;
  /** Mostrar el placeholder aunque no tenga el foco (títulos). */
  placeholderAlways?: boolean;
  className?: string;
  readOnly?: boolean;
  /** Sin formato: el código y las ecuaciones guardan texto plano. */
  plain?: boolean;
  spellCheck?: boolean;
  onKeyDown?(e: KeyboardEvent<HTMLDivElement>): void;
  onFocus?(): void;
  onBlur?(): void;
  onPaste?(e: ClipboardEvent<HTMLDivElement>): void;
  onSelectionChange?(): void;
  /** Tras cada input del usuario (para menús / y atajos Markdown). */
  onInputAfter?(v: RichText, data: string | null): void;
  html?: (v: RichText | undefined) => string;
  /** Clic en una ecuación en línea: posición en el modelo y expresión actual. */
  onInlineEquation?(offset: number, expr: string): void;
  role?: string;
  ariaLabel?: string;
}

export const Editable = forwardRef<EditableHandle, Props>(function Editable(props, ref) {
  const el = useRef<HTMLDivElement>(null);
  const composing = useRef(false);
  const lastHtml = useRef<string | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const render = (v: RichText | undefined) => {
    if (props.html) return props.html(v);
    if (props.plain) return escapePlain(plainText(v));
    // Un salto de línea final necesita un <br> de relleno para verse.
    return toHTML(v, renderCtx) + (plainText(v).endsWith("\n") ? "<br>" : "");
  };

  const read = (): RichText => {
    if (!el.current) return [];
    if (props.plain) {
      const t = (el.current.innerText ?? "").replace(/​/g, "");
      // innerText añade un \n final por el <br> de relleno.
      return t ? [[t.endsWith("\n") && !t.endsWith("\n\n") ? t.slice(0, -1) : t]] : [];
    }
    return fromDOM(el.current);
  };

  const focus = (pos: FocusPos = "end") => {
    const node = el.current;
    if (!node) return;
    if (pos === "keep") {
      // Ya hubo escritura desde la petición: solo asegura el foco, sin mover el cursor.
      if (document.activeElement !== node) node.focus({ preventScroll: true });
      return;
    }
    node.focus({ preventScroll: true });
    const len = textLength(node);
    if (pos === "start") setSelectionOffsets(node, 0);
    else if (pos === "end") setSelectionOffsets(node, len);
    else if (typeof pos === "number") setSelectionOffsets(node, pos);
    else setSelectionOffsets(node, pos.start, pos.end);
    // Desplazamiento suave para que el cursor quede visible.
    const r = node.getBoundingClientRect();
    if (r.top < 60 || r.bottom > window.innerHeight - 40) node.scrollIntoView({ block: "nearest" });
  };

  useImperativeHandle(ref, () => ({
    el: el.current,
    getSelection: () => (el.current ? getSelectionOffsets(el.current) : null),
    setSelection: (s, e) => el.current && setSelectionOffsets(el.current, s, e),
    focus,
    read,
  }));

  // Sincroniza el DOM con el modelo.
  useLayoutEffect(() => {
    const node = el.current;
    if (!node || composing.current) return;
    const html = render(props.value);
    if (html === lastHtml.current) return;
    const focused = document.activeElement === node;
    const domMatches = props.plain ? plainText(read()) === plainText(props.value) : rtEquals(read(), props.value);
    if (!domMatches || !focused) {
      const sel = focused ? getSelectionOffsets(node) : null;
      node.innerHTML = html;
      if (sel) setSelectionOffsets(node, sel.start, sel.end);
    }
    lastHtml.current = html;
  });

  useEffect(() => {
    if (!props.focusKey) return;
    return registerEditable(props.focusKey, { focus });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.focusKey]);

  const emit = (data: string | null) => {
    const node = el.current;
    if (!node) return;
    noteUserInput();
    // Deja el nodo realmente vacío para que se vea el placeholder.
    if (node.textContent === "" && !node.querySelector("[contenteditable=false]") && node.innerHTML !== "") node.innerHTML = "";
    const v = read();
    lastHtml.current = render(v);
    propsRef.current.onChange(v);
    propsRef.current.onInputAfter?.(v, data);
    reshapeLigatures(node);
  };

  return (
    <div
      ref={el}
      className={`editable ${props.className ?? ""}${props.placeholderAlways ? " ph-always" : ""}`}
      contentEditable={!props.readOnly}
      suppressContentEditableWarning
      spellCheck={props.spellCheck ?? true}
      data-placeholder={props.placeholder}
      data-rich={props.plain ? undefined : ""}
      role={props.role ?? "textbox"}
      aria-label={props.ariaLabel}
      aria-multiline
      onInput={(e) => {
        if (composing.current) return;
        emit((e.nativeEvent as InputEvent).data ?? null);
      }}
      onCompositionStart={() => (composing.current = true)}
      onCompositionEnd={() => {
        composing.current = false;
        emit(null);
      }}
      onKeyDown={(e) => {
        if (composing.current || e.nativeEvent.isComposing) return;
        props.onKeyDown?.(e);
      }}
      onFocus={props.onFocus}
      onBlur={props.onBlur}
      onPaste={props.onPaste}
      onSelect={props.onSelectionChange}
      onMouseUp={props.onSelectionChange}
      onKeyUp={props.onSelectionChange}
      onClick={(e) => {
        const t = e.target as HTMLElement;
        const mention = t.closest<HTMLElement>(".mention-page");
        if (mention?.dataset.page) {
          e.preventDefault();
          openPageLink(mention.dataset.page);
          return;
        }
        const eq = t.closest<HTMLElement>(".inline-eq");
        if (eq && el.current && props.onInlineEquation) {
          // Desplazamiento del nodo atómico: se coloca el cursor justo detrás y se resta 1.
          const r = document.createRange();
          r.setStartAfter(eq);
          r.collapse(true);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(r);
          const off = getSelectionOffsets(el.current);
          if (off) props.onInlineEquation(off.start - 1, eq.dataset.eq ?? "");
          return;
        }
        const a = t.closest<HTMLAnchorElement>("a[href]");
        // Clic sin arrastrar en un enlace: se abre (como Notion). Para editar el texto, selecciónalo.
        if (a && window.getSelection()?.isCollapsed) {
          e.preventDefault();
          void openExternal(a.getAttribute("href")!);
        }
      }}
      onDrop={(e) => {
        // Soltar bloques del propio editor se gestiona en el contenedor.
        if (e.dataTransfer.types.includes("application/x-bloques-blocks")) e.preventDefault();
      }}
    />
  );
});

function escapePlain(t: string) {
  const html = t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Un \n final necesita un <br> extra para que la línea vacía se vea.
  return html.endsWith("\n") ? html + "<br>" : html;
}

function openPageLink(id: string) {
  const b = getBlock(id);
  if (!b) return;
  if (isRow(b)) peekAtom.set(id);
  else navigate(id);
}

/**
 * Chromium, al escribir, vuelve a dar forma solo al trozo nuevo del texto y las ligaduras
 * contextuales de la fuente de código (-> != >=) quedan a medias. Alternar un ajuste
 * equivalente de la fuente obliga a recomponer el texto entero (una vez por fotograma).
 */
const reshapePending = new WeakSet<HTMLElement>();
function reshapeLigatures(node: HTMLElement) {
  if (reshapePending.has(node) || document.documentElement.classList.contains("no-code-ligatures")) return;
  if (!node.classList.contains("b-code-text") && !node.querySelector("code")) return;
  reshapePending.add(node);
  requestAnimationFrame(() => {
    reshapePending.delete(node);
    node.dataset.reshape = node.dataset.reshape === "1" ? "0" : "1";
  });
}

