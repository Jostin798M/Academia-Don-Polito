// Menús que se abren al escribir: "/" (comandos), "@" y "[[" (menciones y enlaces).
// El foco se queda en el editable; las teclas se reenvían con handleInlineMenuKey.

import { useEffect, useMemo, useRef, useState } from "react";
import * as A from "../../core/actions";
import { dateMention, pageMention, plain, slice, concat } from "../../core/richtext";
import { store, useStoreVersion } from "../../core/store";
import { toISODate } from "../../core/query";
import type { Block, ID, RichText } from "../../core/types";
import { Popover, type Anchor } from "../Popover";
import { createAtom, requestFocus, useAtom } from "../state";
import { filterSlash, slashCaret, type SlashItem } from "./commands";
import { Glifo, Icon } from "../icons";

export interface InlineMenuState {
  kind: "slash" | "mention" | "link";
  blockId: ID;
  pageId: ID;
  /** Posición del carácter disparador ("/", "@" o el primer "[") */
  start: number;
  /** Longitud del disparador ("/" = 1, "[[" = 2) */
  triggerLen: number;
  query: string;
  anchor: Anchor;
}

export const inlineMenuAtom = createAtom<InlineMenuState | null>(null);
export const closeInlineMenu = () => inlineMenuAtom.set(null);

let keyHandler: ((e: React.KeyboardEvent) => boolean) | null = null;
/** Devuelve true si el menú consumió la tecla. */
export function handleInlineMenuKey(e: React.KeyboardEvent): boolean {
  return inlineMenuAtom.get() && keyHandler ? keyHandler(e) : false;
}

/** Quita del bloque el disparador y la consulta ("/tab" → ""). */
function stripTrigger(m: InlineMenuState): RichText {
  const b = A.getBlock(m.blockId)!;
  const title = b.properties.title ?? [];
  const end = m.start + m.triggerLen + m.query.length;
  return concat(slice(title, 0, m.start), slice(title, end));
}

function allPages(): Block[] {
  const out: Block[] = [];
  for (const b of store.records.block.values()) {
    if (!b.alive) continue;
    if (A.isPageLike(b) || b.type === "collection_view") out.push(b);
  }
  return out.sort((a, b) => b.last_edited_time - a.last_edited_time);
}

interface Option {
  key: string;
  label: string;
  icon: React.ReactNode;
  hint?: string;
  group: string;
  run(): void;
}

export function InlineMenu() {
  const m = useAtom(inlineMenuAtom);
  useStoreVersion();
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"slash" | "mention" | "link">("slash");

  useEffect(() => {
    if (m) setMode(m.kind);
    setActive(0);
  }, [m?.kind, m?.query, m?.blockId]);

  const options: Option[] = useMemo(() => {
    if (!m) return [];
    const ctx = { blockId: m.blockId, pageId: m.pageId };
    const finish = (fn: () => void) => () => {
      const stripped = stripTrigger(m);
      A.setTitle(m.blockId, stripped, { mergeKey: undefined });
      store.breakUndoMerge();
      slashCaret.set(m.blockId, m.start);
      closeInlineMenu();
      fn();
    };
    if (mode === "slash") {
      // Una pizarra ya es un lienzo: no se pone un lienzo dentro de otro.
      const enPizarra = !!A.getBlock(m.pageId)?.format.pizarra;
      return filterSlash(m.query).filter((it) => !(enPizarra && it.id === "canvas")).map((it: SlashItem) => ({
        key: it.id,
        label: it.label,
        icon: <Glifo texto={it.glyph} />,
        hint: it.shortcut,
        group: it.group,
        run:
          it.id === "alias" || it.id === "mention"
            ? () => {
                // Cambia a selector de página conservando la posición.
                A.setTitle(m.blockId, stripTrigger(m));
                inlineMenuAtom.set({ ...m, kind: it.id === "alias" ? "link" : "mention", triggerLen: 0, query: "" });
                requestFocus(m.blockId, m.start);
              }
            : finish(() => it.run(ctx)),
      }));
    }
    const q = m.query.trim().toLowerCase();
    // Relevancia: el título empieza por la consulta > una palabra empieza por ella > la contiene.
    // A igualdad, las editadas más recientemente primero (allPages ya viene así ordenado).
    const rank = (p: Block) => {
      const t = (A.pageTitle(p) || "sin título").toLowerCase();
      if (!q) return 0;
      if (t.startsWith(q)) return 0;
      if (t.split(/\s+/).some((w) => w.startsWith(q))) return 1;
      return t.includes(q) ? 2 : -1;
    };
    const pages = allPages()
      .filter((p) => p.id !== m.pageId || mode === "mention")
      .map((p) => [p, rank(p)] as const)
      .filter(([, r]) => r >= 0)
      .sort((a, b) => a[1] - b[1])
      .map(([p]) => p)
      .slice(0, 12);
    const crumbs = (p: Block) =>
      A.breadcrumbs(p.id)
        .slice(0, -1)
        .map((b) => A.pageTitle(b) || "Sin título")
        .join(" / ");
    const opts: Option[] = pages.map((p) => ({
      key: p.id,
      label: A.pageTitle(p) || "Sin título",
      icon: A.pageIcon(p) || <Icon.page className="ico" />,
      hint: crumbs(p),
      group: "Páginas",
      run: finish(() => {
        if (mode === "mention") {
          const b = A.getBlock(m.blockId)!;
          A.setTitle(b.id, concat(slice(b.properties.title, 0, m.start), pageMention(p.id), [[" "]], slice(b.properties.title, m.start)));
          requestFocus(b.id, m.start + 2);
        } else {
          insertAlias(m.blockId, p.id);
        }
      }),
    }));
    if (mode === "mention") {
      const today = new Date();
      const day = (n: number) => toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
      const dates: [string, string][] = [
        ["Hoy", day(0)],
        ["Mañana", day(1)],
        ["Ayer", day(-1)],
      ];
      for (const [label, iso] of dates) {
        if (q && !label.toLowerCase().includes(q) && !"fecha".includes(q)) continue;
        opts.push({
          key: `date-${iso}`,
          label,
          icon: <Icon.calendar className="ico" />,
          hint: iso,
          group: "Fecha",
          run: finish(() => {
            const b = A.getBlock(m.blockId)!;
            A.setTitle(b.id, concat(slice(b.properties.title, 0, m.start), dateMention(iso), [[" "]], slice(b.properties.title, m.start)));
            requestFocus(b.id, m.start + 2);
          }),
        });
      }
    }
    if (q) {
      opts.push({
        key: "new",
        label: `Nueva subpágina «${m.query.trim()}»`,
        icon: <Icon.plus className="ico" />,
        group: "Crear",
        run: finish(() => {
          const page = A.createPage({ parentId: m.pageId, title: m.query.trim() });
          if (mode === "mention") {
            const b = A.getBlock(m.blockId)!;
            A.setTitle(b.id, concat(slice(b.properties.title, 0, m.start), pageMention(page.id), [[" "]], slice(b.properties.title, m.start)));
            requestFocus(b.id, m.start + 2);
          } else {
            insertAlias(m.blockId, page.id);
          }
        }),
      });
    }
    return opts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, mode, store.version]);

  keyHandler = (e) => {
    if (!m) return false;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (options.length ? (a + d + options.length) % options.length : 0));
      return true;
    }
    if (e.key === "Enter" || e.key === "Tab") {
      if (!options.length) {
        closeInlineMenu();
        return false;
      }
      e.preventDefault();
      options[Math.min(active, options.length - 1)]?.run();
      return true;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeInlineMenu();
      return true;
    }
    return false;
  };

  useEffect(() => {
    listRef.current?.querySelector(".menu-item.active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Sin resultados durante varios caracteres: se cierra, como Notion.
  useEffect(() => {
    if (m && mode === "slash" && options.length === 0 && m.query.length > 3) closeInlineMenu();
  }, [m, mode, options.length]);

  if (!m) return null;
  let lastGroup = "";
  return (
    <Popover anchor={m.anchor} onClose={closeInlineMenu} width={mode === "slash" ? 320 : 360}>
      <div className="menu inline-menu" ref={listRef}>
        {options.length === 0 && <div className="menu-empty">Sin resultados</div>}
        {options.map((o, i) => {
          const head = o.group !== lastGroup ? <div className="menu-heading">{o.group}</div> : null;
          lastGroup = o.group;
          return (
            <div key={o.key}>
              {head}
              <div
                className={`menu-item${i === active ? " active" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  o.run();
                }}
              >
                <span className={mode === "slash" ? "slash-glyph" : "menu-icon"}>{o.icon}</span>
                <span className="menu-label">{o.label}</span>
                {o.hint && <span className="menu-hint">{o.hint}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </Popover>
  );
}

function insertAlias(blockId: ID, target: ID) {
  const b = A.getBlock(blockId)!;
  const empty = plain(b.properties.title).trim() === "" && b.content.length === 0 && A.isTextBlock(b);
  if (empty) {
    store.transact([A.setOp("block", b.id, ["type"], "alias"), A.updateOp("block", b.id, ["format"], { alias_pointer: target })]);
  } else {
    A.insertAfter(b.id, "alias", { format: { alias_pointer: target } });
  }
}
