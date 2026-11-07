// Barra flotante sobre la selección de texto: formato, enlace, color y "Convertir en".

import { useEffect, useState } from "react";
import * as A from "../../core/actions";
import { getMarkAt, rangeHasMark, setMark, toggleMark } from "../../core/richtext";
import { store } from "../../core/store";
import type { Color, ID, Mark } from "../../core/types";
import { Icon, Glifo } from "../icons";
import { Menu, Popover, type Anchor } from "../Popover";
import { getSelectionOffsets, setSelectionOffsets } from "./caret";
import { BASE_COLORS, TURN_INTO } from "./commands";

interface Target {
  blockId: ID;
  el: HTMLElement;
  start: number;
  end: number;
  rect: DOMRect;
}

function currentTarget(): Target | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const host = (node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement)?.closest<HTMLElement>(".editable[data-rich]");
  if (!host) return null;
  const blockEl = host.closest<HTMLElement>("[data-block-id]");
  if (!blockEl) return null;
  const off = getSelectionOffsets(host);
  if (!off || off.start === off.end) return null;
  return { blockId: blockEl.dataset.blockId!, el: host, start: off.start, end: off.end, rect: range.getBoundingClientRect() };
}

/** Aplica una transformación de marcas a la selección actual del bloque y la conserva. */
export function applyToSelection(fn: (t: Target) => ReturnType<typeof toggleMark> | null): boolean {
  const t = currentTarget();
  if (!t) return false;
  const b = A.getBlock(t.blockId);
  if (!b) return false;
  const next = fn(t);
  if (!next) return false;
  A.setTitle(b.id, next, { mergeKey: undefined });
  store.breakUndoMerge();
  requestAnimationFrame(() => {
    t.el.focus({ preventScroll: true });
    setSelectionOffsets(t.el, t.start, t.end);
  });
  return true;
}

export function toggleSelectionMark(mark: Mark): boolean {
  return applyToSelection((t) => toggleMark(A.getBlock(t.blockId)?.properties.title, t.start, t.end, mark));
}

export const linkRequest = { open: null as null | (() => void) };

export function FormatToolbar() {
  const [t, setT] = useState<Target | null>(null);
  const [panel, setPanel] = useState<null | "link" | "color" | "turn">(null);
  const [panelAnchor, setPanelAnchor] = useState<Anchor | null>(null);
  const [url, setUrl] = useState("");
  const [frozen, setFrozen] = useState<Target | null>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (panel) return;
        // Mientras el botón del ratón está pulsado no se muestra (selección en curso).
        setT(currentTarget());
      });
    };
    document.addEventListener("selectionchange", update);
    window.addEventListener("scroll", update, true);
    return () => {
      document.removeEventListener("selectionchange", update);
      window.removeEventListener("scroll", update, true);
      cancelAnimationFrame(raf);
    };
  }, [panel]);

  const target = frozen ?? t;

  useEffect(() => {
    linkRequest.open = () => {
      const cur = currentTarget();
      if (!cur) return;
      setFrozen(cur);
      const existing = getMarkAt(A.getBlock(cur.blockId)?.properties.title, cur.start, "a");
      setUrl(existing ? (existing as ["a", string])[1] : "");
      setPanelAnchor(cur.rect);
      setPanel("link");
    };
    return () => {
      linkRequest.open = null;
    };
  }, []);

  if (!target) return null;
  const b = A.getBlock(target.blockId);
  if (!b) return null;
  const title = b.properties.title;
  const has = (k: Mark[0]) => rangeHasMark(title, target.start, target.end, k);
  const restore = () => {
    target.el.focus({ preventScroll: true });
    setSelectionOffsets(target.el, target.start, target.end);
  };
  const apply = (next: ReturnType<typeof toggleMark>) => {
    A.setTitle(b.id, next, { mergeKey: undefined });
    store.breakUndoMerge();
    requestAnimationFrame(restore);
  };
  const closePanel = () => {
    setPanel(null);
    setFrozen(null);
  };
  const btn = (k: Mark[0], mark: Mark, label: string, child: React.ReactNode, sc: string) => (
    <button
      className={`tb-btn${has(k) ? " on" : ""}`}
      title={`${label} (${sc})`}
      onMouseDown={(e) => {
        e.preventDefault();
        apply(toggleMark(title, target.start, target.end, mark));
      }}
    >
      {child}
    </button>
  );
  const openPanel = (p: "link" | "color" | "turn", el: HTMLElement) => {
    setFrozen(target);
    setPanelAnchor(el.getBoundingClientRect());
    if (p === "link") {
      const existing = getMarkAt(title, target.start, "a");
      setUrl(existing ? (existing as ["a", string])[1] : "");
    }
    setPanel(p);
  };
  const typeLabel = TURN_INTO.find((x) => x.type === b.type)?.label ?? "Texto";
  const rect = target.rect;

  return (
    <>
      {!panel && (
        <Popover anchor={{ left: rect.left, top: rect.top, bottom: rect.top, width: rect.width }} placement="top-start" onClose={() => setT(null)} offset={8}>
          <div className="format-toolbar" onMouseDown={(e) => e.preventDefault()}>
            {A.isTextBlock(b) && (
              <button className="tb-btn tb-wide" onMouseDown={(e) => { e.preventDefault(); openPanel("turn", e.currentTarget); }}>
                {typeLabel} <Icon.chevronDown size={12} />
              </button>
            )}
            <span className="tb-sep" />
            <button className={`tb-btn${has("a") ? " on" : ""}`} title="Enlace (Ctrl+K)" onMouseDown={(e) => { e.preventDefault(); openPanel("link", e.currentTarget); }}>
              <Icon.link />
            </button>
            <span className="tb-sep" />
            {btn("b", ["b"], "Negrita", <b>B</b>, "Ctrl+B")}
            {btn("i", ["i"], "Cursiva", <i>i</i>, "Ctrl+I")}
            {btn("_", ["_"], "Subrayado", <u>U</u>, "Ctrl+U")}
            {btn("s", ["s"], "Tachado", <s>S</s>, "Ctrl+Shift+S")}
            {btn("c", ["c"], "Código", <code>{"<>"}</code>, "Ctrl+E")}
            <span className="tb-sep" />
            <button className="tb-btn" title="Color" onMouseDown={(e) => { e.preventDefault(); openPanel("color", e.currentTarget); }}>
              <span className="tb-color">A</span> <Icon.chevronDown size={12} />
            </button>
          </div>
        </Popover>
      )}
      {panel === "link" && panelAnchor && (
        <Popover anchor={panelAnchor} onClose={closePanel} width={320}>
          <form
            className="link-panel"
            onSubmit={(e) => {
              e.preventDefault();
              const u = url.trim();
              apply(setMark(title, target.start, target.end, "a", u ? ["a", u] : null));
              closePanel();
            }}
          >
            <input autoFocus placeholder="Pega un enlace o una dirección web…" value={url} onChange={(e) => setUrl(e.target.value)} />
            <div className="row gap">
              <button className="btn primary" type="submit">Aplicar</button>
              {has("a") && (
                <button className="btn" type="button" onClick={() => { apply(setMark(title, target.start, target.end, "a", null)); closePanel(); }}>
                  Quitar enlace
                </button>
              )}
            </div>
          </form>
        </Popover>
      )}
      {panel === "color" && panelAnchor && (
        <Popover anchor={panelAnchor} onClose={closePanel} width={220}>
          <div className="menu color-menu">
            <div className="menu-heading">Color del texto</div>
            {BASE_COLORS.map(([c, label]) => (
              <div key={c} className="menu-item" onMouseDown={(e) => { e.preventDefault(); apply(setMark(title, target.start, target.end, "h", c === "default" ? null : ["h", c])); closePanel(); }}>
                <span className={`color-swatch c-${c}`}>A</span>
                <span className="menu-label">{label}</span>
              </div>
            ))}
            <div className="menu-heading">Color de fondo</div>
            {BASE_COLORS.filter(([c]) => c !== "default").map(([c, label]) => (
              <div key={c} className="menu-item" onMouseDown={(e) => { e.preventDefault(); apply(setMark(title, target.start, target.end, "h", ["h", `${c}_background` as Color])); closePanel(); }}>
                <span className={`color-swatch bg-${c}`}>A</span>
                <span className="menu-label">Fondo {label.toLowerCase()}</span>
              </div>
            ))}
          </div>
        </Popover>
      )}
      {panel === "turn" && panelAnchor && (
        <Popover anchor={panelAnchor} onClose={closePanel} width={240}>
          <Menu
            onClose={closePanel}
            items={TURN_INTO.filter((d) => d.type !== "page").map((d) => ({
              label: d.label,
              icon: <span className="slash-glyph sm"><Glifo texto={d.glyph} /></span>,
              checked: d.type === b.type,
              onSelect: () => {
                A.turnInto(b.id, d.type);
                requestAnimationFrame(restore);
              },
            }))}
          />
        </Popover>
      )}
    </>
  );
}
