import { memo, useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import * as A from "../../core/actions";
import { concat, rtLength, setMark, slice } from "../../core/richtext";
import { promptDialog } from "../Dialog";
import { store, useRecord, useStoreVersion } from "../../core/store";
import type { Block, Color, ID } from "../../core/types";
import { markdownToOps } from "../../core/markdown";
import { Icon, Glifo } from "../icons";
import { MenuPopover, type MenuEntry } from "../Popover";
import { createAtom, navigate, requestFocus, selectionAtom, toast, useAtom } from "../state";
import { Editable, type EditableHandle } from "./Editable";
import { handleBlockKeyDown, handleInputAfter } from "./keys";
import { BASE_COLORS, TURN_INTO } from "./commands";
import { inlineMenuAtom } from "./InlineMenu";
import { AliasBlock, BookmarkBlock, CalloutIcon, CodeBlock, EquationBlock, ImageBlock, PageLinkBlock, TocBlock, VideoBlock } from "./BlockTypes";
import { InlineDatabase } from "../database/Database";
import { SheetBlock } from "../sheet/SheetBlock";
import { CanvasBlock } from "../canvas/CanvasBlock";
import { ColumnList } from "./Columns";
import { DataStructureBlock } from "../ds/DataStructureBlock";
import { StatChartBlock } from "../stats/StatChartBlock";
import { canDropBeside, dropBeside } from "../../core/columns";
import { directImageUrl, hasFiles, imageFiles, insertImageBlocks, insertImageFiles, looksLikeImageUrl } from "./media";
import { PagePickerPopover } from "../PagePicker";
import { copyBlocksToClipboard, BLOCKS_MIME, pasteInto } from "./clipboard";
import { linkRequest, toggleSelectionMark } from "./FormatToolbar";
import { selectionAnchor, selectRange, toggleInSelection } from "./selection";

export type DropWhere = "before" | "after" | "inside" | "left" | "right";
export const dropAtom = createAtom<{ id: ID; where: DropWhere } | null>(null);
export const draggingAtom = createAtom<ID[] | null>(null);

const PLACEHOLDER: Partial<Record<Block["type"], string>> = {
  header: "Encabezado 1",
  sub_header: "Encabezado 2",
  sub_sub_header: "Encabezado 3",
  bulleted_list: "Lista",
  numbered_list: "Lista",
  to_do: "Tarea",
  toggle: "Desplegable",
  quote: "Cita vacía",
  callout: "Escribe algo…",
  code: "",
};

function listMarker(depth: number, n: number) {
  const style = depth % 3;
  if (style === 1) return toLetters(n) + ".";
  if (style === 2) return toRoman(n) + ".";
  return n + ".";
}
const toLetters = (n: number): string => (n <= 26 ? String.fromCharCode(96 + n) : toLetters(Math.floor((n - 1) / 26)) + toLetters(((n - 1) % 26) + 1));
function toRoman(n: number) {
  const map: [number, string][] = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let s = "";
  for (const [v, r] of map) while (n >= v) {
    s += r;
    n -= v;
  }
  return s;
}
const BULLETS = ["•", "◦", "▪"];

interface Props {
  id: ID;
  pageId: ID;
  depth: number;
  index: number; // posición para listas numeradas
  readOnly?: boolean;
}

export const BlockView = memo(function BlockView({ id, pageId, depth, index, readOnly }: Props) {
  const b = useRecord("block", id);
  const selection = useAtom(selectionAtom);
  const drop = useAtom(dropAtom);
  const handle = useRef<EditableHandle>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState<DOMRect | null>(null);
  // Clic derecho: posición del menú y la selección de texto que había al abrirlo.
  const [ctxMenu, setCtxMenu] = useState<DOMRect | null>(null);
  const ctxRef = useRef<{ range: Range | null; el: HTMLElement | null; text: boolean }>({ range: null, el: null, text: false });
  const [moveTo, setMoveTo] = useState<DOMRect | null>(null);
  const [focused, setFocused] = useState(false);

  if (!b || !b.alive) return null;
  const selected = selection.includes(id);
  const isText = A.isTextBlock(b);
  const color = b.format.block_color && b.format.block_color !== "default" ? b.format.block_color : undefined;
  const toggleable = b.type === "toggle" || A.isToggleHeading(b);
  const open = !!b.format.toggle_open;
  const showChildren = b.content.length > 0 && !A.isPageLike(b) && b.type !== "column_list" && (!toggleable || open);

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    const data = e.clipboardData;
    const own = data.getData(BLOCKS_MIME);
    const text = data.getData("text/plain");
    const h = handle.current;
    const sel = h?.getSelection();
    if (b.type === "code") {
      e.preventDefault();
      document.execCommand("insertText", false, text);
      return;
    }
    const empty0 = rtLength(b.properties.title) === 0 && b.content.length === 0;
    // Imágenes copiadas o capturas de pantalla: un bloque de imagen (en lugar del vacío).
    const files = own ? [] : imageFiles(data);
    if (files.length) {
      e.preventDefault();
      void insertImageFiles(files, { pageId, afterId: b.id, replaceId: empty0 && b.type === "text" ? b.id : undefined });
      return;
    }
    // Un enlace directo a una imagen pegado solo: se inserta la imagen.
    if (!own && (!sel || sel.start === sel.end) && looksLikeImageUrl(text)) {
      e.preventDefault();
      insertImageBlocks([directImageUrl(text)], { pageId, afterId: b.id, replaceId: empty0 && b.type === "text" ? b.id : undefined });
      toast("Enlace pegado como imagen", { label: "Deshacer", run: () => store.undo() });
      return;
    }
    // URL sobre texto seleccionado → enlace.
    if (sel && sel.start !== sel.end && /^https?:\/\/\S+$/.test(text.trim())) {
      e.preventDefault();
      A.setTitle(b.id, setMark(b.properties.title, sel.start, sel.end, "a", ["a", text.trim()]));
      return;
    }
    // Bloques copiados desde Bloques (Markdown con estructura) o texto de varias líneas.
    const md = own || (text.includes("\n") ? text : "");
    if (md) {
      e.preventDefault();
      const parentId = b.parent_table === "block" ? b.parent_id : pageId;
      const { ops, topIds } = markdownToOps(md, parentId);
      if (!topIds.length) return;
      const empty = rtLength(b.properties.title) === 0;
      let after = b.id;
      const listOps = topIds.map((tid) => {
        const o = { table: "block" as const, id: parentId, path: ["content"], command: "listAfter" as const, args: { id: tid, after } };
        after = tid;
        return o;
      });
      store.transact([...ops, ...listOps, ...(empty ? [A.updateOp("block", b.id, [], { alive: false }), { table: "block" as const, id: parentId, path: ["content"], command: "listRemove" as const, args: { id: b.id } }] : [])]);
      requestFocus(topIds[topIds.length - 1], "end");
      return;
    }
    if (text) {
      e.preventDefault();
      document.execCommand("insertText", false, text);
    }
  };

  // ---- arrastrar y soltar ----
  const onDragStart = (e: DragEvent) => {
    const ids = selection.includes(id) ? selection : [id];
    draggingAtom.set(ids);
    e.dataTransfer.setData("application/x-bloques-blocks", JSON.stringify(ids));
    e.dataTransfer.effectAllowed = "move";
    if (rowRef.current) e.dataTransfer.setDragImage(rowRef.current, 0, 10);
  };
  const onDragOver = (e: DragEvent) => {
    // Archivos desde el sistema: se insertan antes o después de este bloque.
    if (!draggingAtom.get() && hasFiles(e.dataTransfer) && !readOnly) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
      const main = rowRef.current?.querySelector(":scope > .block-main")?.getBoundingClientRect() ?? (e.currentTarget as HTMLElement).getBoundingClientRect();
      const where = e.clientY < main.top + main.height / 2 ? "before" : "after";
      const cur = dropAtom.get();
      if (!cur || cur.id !== id || cur.where !== where) dropAtom.set({ id, where });
      return;
    }
    const dragging = draggingAtom.get();
    if (!dragging || dragging.includes(id)) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const main = rowRef.current?.querySelector(":scope > .block-main")?.getBoundingClientRect() ?? rect;
    let where: DropWhere = e.clientY < main.top + main.height / 2 ? "before" : "after";
    // Soltar a la derecha de un bloque que admite hijos lo anida dentro.
    if (where === "after" && e.clientX > main.left + 48 && A.NESTING_TYPES.includes(b.type)) where = "inside";
    // Junto al borde izquierdo o derecho: columnas (como en Notion).
    const side = Math.min(100, main.width * 0.2);
    if ((e.clientX > main.right - side || (e.clientX >= main.left && e.clientX < main.left + 28)) && canDropBeside(dragging, id)) {
      where = e.clientX > main.right - side ? "right" : "left";
    }
    const cur = dropAtom.get();
    if (!cur || cur.id !== id || cur.where !== where) dropAtom.set({ id, where });
  };
  const onDrop = (e: DragEvent) => {
    if (!draggingAtom.get() && hasFiles(e.dataTransfer)) {
      const d = dropAtom.get();
      dropAtom.set(null);
      const files = imageFiles(e.dataTransfer);
      e.preventDefault();
      e.stopPropagation();
      if (!files.length) {
        toast("Solo se pueden soltar imágenes");
        return;
      }
      const before = d?.id === id && d.where === "before";
      void insertImageFiles(files, { pageId, afterId: id, trailing: !before }).then((ids) => {
        if (before) for (const x of ids) A.moveBlock(x, id, "before");
      });
      return;
    }
    const d = dropAtom.get();
    const ids = draggingAtom.get();
    dropAtom.set(null);
    draggingAtom.set(null);
    if (!d || !ids || d.id !== id) return;
    e.preventDefault();
    e.stopPropagation();
    if (d.where === "left" || d.where === "right") {
      dropBeside(ids, id, d.where);
    } else if (d.where === "inside") {
      for (const x of ids) A.moveBlock(x, id, "inside");
      if (b.type === "toggle" && !open) A.setFormat(id, { toggle_open: true }, { undoable: false });
    } else if (d.where === "before") {
      for (const x of ids) A.moveBlock(x, id, "before");
    } else {
      for (const x of [...ids].reverse()) A.moveBlock(x, id, "after");
    }
  };

  const plusClick = () => {
    const n = A.insertAfter(id, "text", { properties: { title: [["/"]] } })!;
    requestFocus(n.id, 1);
    setTimeout(() => {
      const el = document.querySelector(`[data-block-id="${n.id}"] .editable`);
      if (el) inlineMenuAtom.set({ kind: "slash", blockId: n.id, pageId, start: 0, triggerLen: 1, query: "", anchor: el.getBoundingClientRect() });
    }, 30);
  };

  const menuItems = (): MenuEntry[] => {
    const ids = selection.includes(id) ? selection : [id];
    return [
      { heading: ids.length > 1 ? `${ids.length} bloques` : (TURN_INTO.find((t) => t.type === b.type)?.label ?? "Bloque") },
      {
        label: "Eliminar",
        icon: "trash",
        shortcut: "Supr",
        onSelect: () => {
          A.deleteBlocks(ids);
          selectionAtom.set([]);
        },
      },
      {
        label: "Duplicar",
        icon: "duplicate",
        shortcut: "Ctrl+D",
        onSelect: () => selectionAtom.set(A.duplicateBlocks(ids)),
      },
      ...(isText
        ? [
            {
              label: "Convertir en",
              icon: "turn" as const,
              submenu: () => (
                <TurnIntoMenu
                  current={b.type}
                  onPick={(t) => {
                    for (const x of ids) A.turnInto(x, t);
                    if (t === "page") navigate(id);
                  }}
                />
              ),
            },
          ]
        : []),
      {
        label: "Copiar enlace al bloque",
        icon: "link",
        onSelect: () => {
          const url = `${location.origin}${location.pathname}#/p/${pageId}#${id}`;
          void navigator.clipboard?.writeText(url);
          toast("Enlace copiado");
        },
      },
      { label: "Copiar como Markdown", icon: "copy", onSelect: () => copyBlocksToClipboard(ids) },
      { label: "Mover a", icon: "move", shortcut: "", onSelect: () => setMoveTo(rowRef.current?.getBoundingClientRect() ?? null) },
      { divider: true },
      {
        label: "Color",
        icon: "color",
        submenu: () => <ColorMenu current={b.format.block_color} onPick={(c) => ids.forEach((x) => A.setFormat(x, { block_color: c }))} />,
      },
      { divider: true },
      { heading: `Editado: ${new Date(b.last_edited_time).toLocaleString("es")}` },
    ];
  };

  // ---- clic derecho (menú propio, como en Notion) ----
  function onContextMenu(e: React.MouseEvent) {
    const t = e.target as HTMLElement;
    // Los bloques con su propia interfaz (tabla, lienzo, BD, estructura) y los campos de texto
    // conservan su comportamiento; solo responde la fila más interna.
    if (readOnly || t.closest(".sheet, .canvas-block, .database, .ds-block, .stat-block, input, textarea, select, .popover") || t.closest(".block-row") !== rowRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const sel = window.getSelection();
    const ed = rowRef.current?.querySelector<HTMLElement>(":scope > .block-main .editable");
    // Si el bloque es parte de una selección de bloques, el menú es para todos ellos.
    const inside = !selection.includes(id) && !!(sel && sel.rangeCount && ed && sel.anchorNode && ed.contains(sel.anchorNode));
    ctxRef.current = { range: inside ? sel!.getRangeAt(0).cloneRange() : null, el: ed ?? null, text: inside && !sel!.isCollapsed };
    // Sin cursor en el bloque, el clic derecho lo selecciona (o actúa sobre la selección actual).
    if (!inside && !selection.includes(id)) selectionAtom.set([id]);
    setCtxMenu(new DOMRect(e.clientX, e.clientY, 0, 0));
  }
  const restoreRange = () => {
    const { range, el } = ctxRef.current;
    if (!range || !el) return;
    el.focus({ preventScroll: true });
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  };
  const ctxItems = (): MenuEntry[] => {
    const c = ctxRef.current;
    const paste: MenuEntry = {
      label: "Pegar",
      icon: <Icon.paste />,
      shortcut: "Ctrl+V",
      onSelect: () => {
        restoreRange();
        const target = c.el ?? rowRef.current;
        if (!c.range) requestFocus(id, "end");
        void pasteInto(target!).then((ok) => !ok && toast("El navegador no deja leer el portapapeles desde el menú: usa Ctrl+V"));
      },
    };
    const mark = (label: string, m: string, shortcut: string, icon?: React.ReactNode): MenuEntry => ({
      label,
      shortcut,
      icon,
      onSelect: () => {
        restoreRange();
        toggleSelectionMark([m] as never);
      },
    });
    const text: MenuEntry[] = c.text
      ? [
          { heading: "Texto" },
          { label: "Cortar", icon: <Icon.cut />, shortcut: "Ctrl+X", onSelect: () => (restoreRange(), document.execCommand("cut")) },
          { label: "Copiar", icon: "copy", shortcut: "Ctrl+C", onSelect: () => (restoreRange(), document.execCommand("copy")) },
          paste,
          { divider: true },
          mark("Negrita", "b", "Ctrl+B", <Icon.bold />),
          mark("Cursiva", "i", "Ctrl+I", <Icon.italic />),
          mark("Subrayado", "_", "Ctrl+U"),
          mark("Tachado", "s", "Ctrl+Mayús+S"),
          mark("Código", "c", "Ctrl+E"),
          { label: "Enlace…", icon: "link", shortcut: "Ctrl+K", onSelect: () => (restoreRange(), requestAnimationFrame(() => linkRequest.open?.())) },
          { divider: true },
        ]
      : c.range
        ? [paste, { divider: true }]
        : [];
    return [
      ...text,
      ...menuItems(),
      { divider: true },
      { label: "Añadir un bloque debajo", icon: "plus", onSelect: plusClick },
      {
        label: "Seleccionar todos los bloques",
        icon: <Icon.selectAll />,
        shortcut: "Ctrl+A",
        onSelect: () => {
          (document.activeElement as HTMLElement | null)?.blur();
          const vis = A.visibleBlocks(pageId).filter((x) => x.type !== "column");
          if (vis.length) selectRange(pageId, vis[0].id, vis[vis.length - 1].id);
        },
      },
    ];
  };

  const editable = (className: string, placeholder?: string) => (
    <Editable
      ref={handle}
      focusKey={id}
      value={b.properties.title}
      readOnly={readOnly}
      plain={b.type === "code"}
      className={className}
      placeholder={placeholder ?? PLACEHOLDER[b.type] ?? "Escribe «/» para ver comandos…"}
      onChange={(v) => A.setTitle(id, v)}
      onKeyDown={(e) => handle.current && handleBlockKeyDown(e, { block: A.getBlock(id)!, pageId, handle: handle.current, readOnly })}
      onInputAfter={(v, data) => handle.current && handleInputAfter(A.getBlock(id)!, v, data, handle.current, pageId)}
      onPaste={onPaste}
      onFocus={() => {
        setFocused(true);
        if (selectionAtom.get().length) selectionAtom.set([]);
      }}
      onBlur={() => {
        setFocused(false);
        store.breakUndoMerge();
      }}
      spellCheck={b.type !== "code"}
      onInlineEquation={async (offset, expr) => {
        const next = await promptDialog("Ecuación TeX", expr);
        if (next === null) return;
        const cur = A.getBlock(id)!.properties.title;
        A.setTitle(id, next.trim() ? setMark(cur, offset, offset + 1, "e", ["e", next.trim()]) : concat(slice(cur, 0, offset), slice(cur, offset + 1)));
        requestFocus(id, offset + 1);
      }}
    />
  );

  let main: React.ReactNode;
  switch (b.type) {
    case "text":
      main = editable("b-text");
      break;
    case "header":
    case "sub_header":
    case "sub_sub_header": {
      const cls = b.type === "header" ? "b-h1" : b.type === "sub_header" ? "b-h2" : "b-h3";
      main = (
        <div className="b-heading-row">
          {toggleable && <ToggleArrow open={open} id={id} />}
          {editable(cls)}
        </div>
      );
      break;
    }
    case "bulleted_list":
      main = (
        <div className="b-list">
          <span className="b-marker">{BULLETS[depth % 3]}</span>
          {editable("b-text")}
        </div>
      );
      break;
    case "numbered_list":
      main = (
        <div className="b-list">
          <span className="b-marker num">{listMarker(depth, index)}</span>
          {editable("b-text")}
        </div>
      );
      break;
    case "to_do":
      main = (
        <div className={`b-list b-todo${b.properties.checked ? " checked" : ""}`}>
          <span className="b-marker">
            <input type="checkbox" checked={!!b.properties.checked} disabled={readOnly} onChange={() => A.setProperty(id, "checked", !b.properties.checked)} aria-label="Completada" />
          </span>
          {editable("b-text")}
        </div>
      );
      break;
    case "toggle":
      main = (
        <div className="b-list">
          <ToggleArrow open={open} id={id} />
          {editable("b-text")}
        </div>
      );
      break;
    case "quote":
      main = <div className="b-quote">{editable("b-text")}</div>;
      break;
    case "callout":
      main = (
        <div className={`b-callout${color ? "" : " bg-gray_background-default"}`}>
          <CalloutIcon block={b} readOnly={readOnly} />
          <div className="b-callout-body">
            {editable("b-text")}
            {showChildren && <BlockList ids={b.content} pageId={pageId} depth={depth + 1} readOnly={readOnly} />}
          </div>
        </div>
      );
      break;
    case "code":
      main = <CodeBlock block={b} focused={focused}>{editable("b-code-text")}</CodeBlock>;
      break;
    case "divider":
      main = (
        <div className="b-divider" onClick={() => selectionAtom.set([id])}>
          <hr />
        </div>
      );
      break;
    case "equation":
      main = <EquationBlock block={b} readOnly={readOnly} />;
      break;
    case "image":
      main = <ImageBlock block={b} readOnly={readOnly} />;
      break;
    case "bookmark":
      main = <BookmarkBlock block={b} readOnly={readOnly} />;
      break;
    case "video":
      main = <VideoBlock block={b} readOnly={readOnly} />;
      break;
    case "page":
    case "collection_view_page":
      main = <PageLinkBlock block={b} />;
      break;
    case "alias":
      main = <AliasBlock block={b} />;
      break;
    case "table_of_contents":
      main = <TocBlock pageId={pageId} block={b} />;
      break;
    case "collection_view":
      main = <InlineDatabase blockId={id} readOnly={readOnly} />;
      break;
    case "sheet":
      main = <SheetBlock blockId={id} readOnly={readOnly} />;
      break;
    case "canvas":
      main = <CanvasBlock blockId={id} readOnly={readOnly} />;
      break;
    case "stat_chart":
      main = <StatChartBlock blockId={id} readOnly={readOnly} />;
      break;
    case "data_structure":
      main = <DataStructureBlock blockId={id} readOnly={readOnly} />;
      break;
    case "column_list":
      main = <ColumnList block={b} pageId={pageId} depth={depth} readOnly={readOnly} />;
      break;
    default:
      main = <div className="muted">Bloque no compatible: {b.type}</div>;
  }

  const dropClass = drop?.id === id ? ` drop-${drop.where}` : "";
  return (
    <div
      ref={rowRef}
      className={`block-row t-${b.type}${selected ? " selected" : ""}${dropClass}`}
      data-block-id={id}
      onDragOver={onDragOver}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node) && dropAtom.get()?.id === id) dropAtom.set(null);
      }}
      onDrop={onDrop}
      onContextMenu={onContextMenu}
    >
      {!readOnly && b.type !== "column_list" && (
        <div className="block-gutter" contentEditable={false}>
          <button className="gutter-btn" title="Clic para añadir un bloque debajo" onClick={plusClick} tabIndex={-1}>
            <Icon.plus />
          </button>
          <button
            className="gutter-btn grip"
            draggable
            title="Arrastra para mover · Clic para abrir el menú"
            onDragStart={onDragStart}
            onDragEnd={() => {
              dropAtom.set(null);
              draggingAtom.set(null);
            }}
            onClick={(e) => {
              // Ctrl/Cmd+clic añade o quita el bloque de la selección; Mayús+clic, un rango.
              if (e.ctrlKey || e.metaKey) return toggleInSelection(id);
              if (e.shiftKey) {
                const anchor = selectionAnchor();
                if (anchor && anchor !== id) return selectRange(pageId, anchor, id);
              }
              if (!selection.includes(id)) selectionAtom.set([id]);
              setMenu(e.currentTarget.getBoundingClientRect());
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!selection.includes(id)) selectionAtom.set([id]);
              setMenu(e.currentTarget.getBoundingClientRect());
            }}
            tabIndex={-1}
          >
            <Icon.grip />
          </button>
        </div>
      )}
      <div className={`block-main${color ? ` ${color.endsWith("_background") ? "bg-" + color.replace("_background", "") : "c-" + color}` : ""}`}>{main}</div>
      {showChildren && b.type !== "callout" && (
        <div className="block-children">
          <BlockList ids={b.content} pageId={pageId} depth={depth + 1} readOnly={readOnly} />
        </div>
      )}
      {toggleable && open && b.content.length === 0 && !readOnly && (
        <div className="block-children">
          <div
            className="toggle-empty"
            onClick={() => {
              const n = A.insertInside(id, "text");
              requestFocus(n.id, 0);
            }}
          >
            Desplegable vacío. Haz clic o suelta bloques dentro.
          </div>
        </div>
      )}
      {menu && <MenuPopover anchor={menu} items={menuItems()} onClose={() => setMenu(null)} />}
      {ctxMenu && <MenuPopover anchor={ctxMenu} items={ctxItems()} onClose={() => setCtxMenu(null)} />}
      {moveTo && (
        <PagePickerPopover
          anchor={moveTo}
          excludeId={id}
          title="Mover a…"
          onClose={() => setMoveTo(null)}
          onPick={(target) => {
            const ids = selection.includes(id) ? selection : [id];
            for (const x of ids) A.moveBlock(x, target, "inside");
            selectionAtom.set([]);
            toast(`Movido a «${A.pageTitle(A.getBlock(target)) || "Sin título"}»`);
          }}
        />
      )}
    </div>
  );
});

function ToggleArrow({ open, id }: { open: boolean; id: ID }) {
  return (
    <button
      className={`b-toggle-arrow${open ? " open" : ""}`}
      contentEditable={false}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => A.setFormat(id, { toggle_open: !open }, { undoable: false })}
      aria-label={open ? "Plegar" : "Desplegar"}
      tabIndex={-1}
    >
      <Icon.chevronRight size={14} />
    </button>
  );
}

export function TurnIntoMenu({ current, onPick }: { current: Block["type"]; onPick: (t: Block["type"]) => void }) {
  return (
    <div className="menu">
      {TURN_INTO.map((d) => (
        <div key={d.type} className="menu-item" onClick={() => onPick(d.type)}>
          <span className="slash-glyph sm"><Glifo texto={d.glyph} /></span>
          <span className="menu-label">{d.label}</span>
          {d.type === current && <Icon.check className="menu-check" />}
        </div>
      ))}
    </div>
  );
}

export function ColorMenu({ current, onPick }: { current?: Color; onPick: (c: Color) => void }) {
  return (
    <div className="menu color-menu">
      <div className="menu-heading">Color</div>
      {BASE_COLORS.map(([c, label]) => (
        <div key={c} className="menu-item" onClick={() => onPick(c)}>
          <span className={`color-swatch c-${c}`}>A</span>
          <span className="menu-label">{label}</span>
          {(current ?? "default") === c && <Icon.check className="menu-check" />}
        </div>
      ))}
      <div className="menu-heading">Fondo</div>
      {BASE_COLORS.filter(([c]) => c !== "default").map(([c, label]) => (
        <div key={c} className="menu-item" onClick={() => onPick(`${c}_background` as Color)}>
          <span className={`color-swatch bg-${c}`}>A</span>
          <span className="menu-label">Fondo {label.toLowerCase()}</span>
          {current === `${c}_background` && <Icon.check className="menu-check" />}
        </div>
      ))}
    </div>
  );
}

export function BlockList({ ids, pageId, depth, readOnly }: { ids: ID[]; pageId: ID; depth: number; readOnly?: boolean }) {
  // Se suscribe a todo el store: la numeración depende del tipo de los hermanos.
  useStoreVersion();
  let n = 0;
  return (
    <>
      {ids.map((cid) => {
        const c = store.get("block", cid);
        n = c?.type === "numbered_list" ? n + 1 : 0;
        return <BlockView key={cid} id={cid} pageId={pageId} depth={depth} index={n} readOnly={readOnly} />;
      })}
    </>
  );
}

