import { useEffect, useMemo, useRef, useState } from "react";
import * as A from "../core/actions";
import { markdownToOps } from "../core/markdown";
import { mentionedPages, plain } from "../core/richtext";
import { store, useRecord, useStoreVersion } from "../core/store";
import type { Block, ID, ViewType } from "../core/types";
import { RowProperties } from "./database/PropertyValue";
import { DatabaseView } from "./database/Database";
import { Editable } from "./editor/Editable";
import { BlockList } from "./editor/BlockView";
import { Pizarra } from "./pizarra/Pizarra";
import { pasteInto, writeBlocksToEvent } from "./editor/clipboard";
import { moveBlockUpDown } from "./editor/keys";
import { selectionAnchor, selectRange, topLevel } from "./editor/selection";
import { confirmDialog } from "./Dialog";
import { EmojiPicker } from "./EmojiPicker";
import { randomEmoji } from "./emoji-data";
import { COVER_COLORS, coverStyle, GRADIENTS, randomCover } from "./cover";
import { pickFiles, readAsDataURL } from "./files";
import { directImageUrl, hasFiles, imageFiles, imageFileToSrc, insertImageBlocks, insertImageFiles, looksLikeImageUrl } from "./editor/media";
import { Icon } from "./icons";
import { MenuPopover, Popover, type MenuEntry } from "./Popover";
import { navigate, peekAtom, requestFocus, selectionAtom, soloLecturaAtom, titleKey, toast, useAtom } from "./state";

function CoverPicker({ anchor, pageId, onClose }: { anchor: DOMRect; pageId: ID; onClose: () => void }) {
  const [tab, setTab] = useState<"gallery" | "link" | "upload">("gallery");
  const [url, setUrl] = useState("");
  const set = (cover: string | undefined) => A.setFormat(pageId, { page_cover: cover, page_cover_position: 0.5 });
  return (
    <Popover anchor={anchor} onClose={onClose} width={480} placement="bottom-end">
      <div className="cover-picker">
        <div className="tabs">
          <button className={tab === "gallery" ? "on" : ""} onClick={() => setTab("gallery")}>Galería</button>
          <button className={tab === "upload" ? "on" : ""} onClick={() => setTab("upload")}>Subir</button>
          <button className={tab === "link" ? "on" : ""} onClick={() => setTab("link")}>Enlace</button>
          <span className="spacer" />
          <button className="btn ghost sm" onClick={() => { set(undefined); onClose(); }}>Quitar</button>
        </div>
        {tab === "gallery" && (
          <>
            <div className="menu-heading">Degradados</div>
            <div className="cover-grid">
              {GRADIENTS.map((g, i) => (
                <button key={i} className="cover-swatch" style={{ backgroundImage: g }} onClick={() => set(`gradient:${i}`)} aria-label={`Degradado ${i + 1}`} />
              ))}
            </div>
            <div className="menu-heading">Colores</div>
            <div className="cover-grid">
              {COVER_COLORS.map((c) => (
                <button key={c} className="cover-swatch" style={{ backgroundColor: c }} onClick={() => set(`color:${c}`)} aria-label={c} />
              ))}
            </div>
          </>
        )}
        {tab === "upload" && (
          <div className="col gap pad-sm">
            <button
              className="btn primary block"
              onClick={async () => {
                const [f] = await pickFiles("image/*");
                if (!f) return;
                if (f.size > 8 * 1024 * 1024) return toast("La imagen supera 8 MB");
                set(await readAsDataURL(f));
                onClose();
              }}
            >
              Elegir una imagen
            </button>
            <span className="muted sm center">Se recomiendan imágenes de más de 1500 px de ancho.</span>
          </div>
        )}
        {tab === "link" && (
          <form className="col gap pad-sm" onSubmit={(e) => { e.preventDefault(); if (url.trim()) { set(url.trim()); onClose(); } }}>
            <input autoFocus placeholder="Pega el enlace de una imagen…" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button className="btn primary block" type="submit">Usar imagen</button>
          </form>
        )}
      </div>
    </Popover>
  );
}

function Cover({ page, readOnly }: { page: Block; readOnly?: boolean }) {
  const [picker, setPicker] = useState<DOMRect | null>(null);
  const [repositioning, setRepositioning] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cover = page.format.page_cover!;
  const isImage = !cover.startsWith("gradient:") && !cover.startsWith("color:");
  const startDrag = (e: React.MouseEvent) => {
    if (!repositioning) return;
    e.preventDefault();
    const startY = e.clientY;
    const startPos = page.format.page_cover_position ?? 0.5;
    const h = ref.current?.offsetHeight ?? 280;
    let pos = startPos;
    const move = (ev: MouseEvent) => {
      pos = Math.max(0, Math.min(1, startPos - (ev.clientY - startY) / (h * 2)));
      if (ref.current) ref.current.style.backgroundPosition = `center ${Math.round(pos * 100)}%`;
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      A.setFormat(page.id, { page_cover_position: pos });
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };
  return (
    <div ref={ref} className={`page-cover${repositioning ? " repositioning" : ""}`} style={coverStyle(cover, page.format.page_cover_position)} onMouseDown={startDrag}>
      {!readOnly && (
        <div className="cover-actions">
          {repositioning ? (
            <button className="btn sm" onClick={() => setRepositioning(false)}>Guardar posición</button>
          ) : (
            <>
              <button className="btn sm" onClick={(e) => setPicker(e.currentTarget.getBoundingClientRect())}>Cambiar portada</button>
              {isImage && <button className="btn sm" onClick={() => setRepositioning(true)}>Reposicionar</button>}
            </>
          )}
        </div>
      )}
      {repositioning && <div className="cover-hint">Arrastra la imagen para reposicionarla</div>}
      {picker && <CoverPicker anchor={picker} pageId={page.id} onClose={() => setPicker(null)} />}
    </div>
  );
}

function Backlinks({ pageId }: { pageId: ID }) {
  const v = useStoreVersion();
  const [open, setOpen] = useState(false);
  const links = useMemo(() => {
    const out = new Map<ID, Block>();
    for (const b of store.records.block.values()) {
      if (!b.alive) continue;
      const refs = mentionedPages(b.properties.title).includes(pageId) || (b.type === "alias" && b.format.alias_pointer === pageId);
      if (!refs) continue;
      const p = A.pageOf(b.id);
      if (p && p.id !== pageId && p.alive) out.set(p.id, p);
    }
    return [...out.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, v]);
  if (!links.length) return null;
  return (
    <div className="backlinks">
      <button className="btn ghost sm" onClick={() => setOpen(!open)}>
        ↙ {links.length} retroenlace{links.length > 1 ? "s" : ""}
      </button>
      {open && (
        <div className="backlink-list">
          {links.map((p) => (
            <a key={p.id} className="backlink" onClick={() => navigate(p.id)}>
              {A.pageIcon(p) ?? <Icon.page className="ico" />} {A.pageTitle(p) || "Sin título"}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyPage({ page }: { page: Block }) {
  const make = (t: ViewType) => {
    A.createDatabase({ inline: false, viewType: t, convertBlockId: page.id });
  };
  return (
    <div className="empty-page">
      <div className="muted">Pulsa Intro para continuar con una página vacía, o empieza con:</div>
      <div className="empty-actions">
        <button className="btn ghost" onClick={() => { const b = A.insertInside(page.id, "text"); requestFocus(b.id, 0); }}>
          <Icon.page /> Página vacía
        </button>
        <button className="btn ghost" onClick={() => make("table")}><Icon.table /> Tabla</button>
        <button className="btn ghost" onClick={() => make("board")}><Icon.board /> Tablero</button>
        <button className="btn ghost" onClick={() => make("list")}><Icon.list /> Lista</button>
        <button className="btn ghost" onClick={() => make("gallery")}><Icon.gallery /> Galería</button>
        <button className="btn ghost" onClick={() => make("calendar")}><Icon.calendar /> Calendario</button>
        <button
          className="btn ghost"
          onClick={async () => {
            const [f] = await pickFiles(".md,.markdown,.txt,text/markdown,text/plain");
            if (!f) return;
            const text = await f.text();
            const { ops, topIds } = markdownToOps(text.replace(/^#\s+(.+)\n?/, ""), page.id);
            const h1 = /^#\s+(.+)/.exec(text.trimStart());
            store.transact([...ops, A.setOp("block", page.id, ["content"], topIds), ...(h1 && !plain(page.properties.title) ? [A.setOp("block", page.id, ["properties", "title"], [[h1[1].trim()]])] : [])]);
          }}
        >
          <Icon.import /> Importar Markdown
        </button>
      </div>
    </div>
  );
}

/** Teclado y ratón para la selección de bloques (Esc, Supr, flechas, Ctrl+C…). */
export function useBlockSelection(pageId: ID, containerRef: React.RefObject<HTMLDivElement | null>) {
  const rangeAnchor = useRef<ID | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const sel = selectionAtom.get();
      if (!sel.length) return;
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName))) return;
      const vis = A.visibleBlocks(pageId);
      const idx = (id: ID) => vis.findIndex((b) => b.id === id);
      const sorted = [...sel].sort((a, b) => idx(a) - idx(b));
      const first = sorted[0];
      const last = sorted[sorted.length - 1];
      const mod = e.ctrlKey || e.metaKey;
      if (e.key === "Escape") {
        selectionAtom.set([]);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        const prev = vis[idx(first) - 1];
        A.deleteBlocks(sorted);
        selectionAtom.set([]);
        if (prev && A.isTextBlock(prev)) requestFocus(prev.id, "end");
      } else if (e.key === "Enter") {
        e.preventDefault();
        const b = A.getBlock(first);
        if (b && A.isPageLike(b)) navigate(b.id);
        else if (b && A.isTextBlock(b)) requestFocus(b.id, "end");
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const dir = e.key === "ArrowUp" ? -1 : 1;
        if (mod && e.shiftKey) {
          for (const id of dir === -1 ? sorted : [...sorted].reverse()) moveBlockUpDown(id, dir);
          return;
        }
        if (e.shiftKey) {
          const edge = dir === -1 ? vis[idx(first) - 1] : vis[idx(last) + 1];
          if (edge) selectionAtom.set([...sorted, edge.id]);
          return;
        }
        const next = dir === -1 ? vis[idx(first) - 1] : vis[idx(last) + 1];
        if (next) selectionAtom.set([next.id]);
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        selectionAtom.set(A.duplicateBlocks(sorted));
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        selectionAtom.set(vis.map((b) => b.id));
      } else if (e.key === "Tab") {
        e.preventDefault();
        for (const id of sorted) (e.shiftKey ? A.outdent(id, pageId) : A.indent(id));
      }
    };
    const onCopy = (e: ClipboardEvent) => {
      const sel = selectionAtom.get();
      const active = document.activeElement as HTMLElement | null;
      if (!sel.length || active?.isContentEditable) return;
      writeBlocksToEvent(e, sel);
    };
    const onCut = (e: ClipboardEvent) => {
      const sel = selectionAtom.get();
      const active = document.activeElement as HTMLElement | null;
      if (!sel.length || active?.isContentEditable) return;
      writeBlocksToEvent(e, sel);
      A.deleteBlocks(sel);
      selectionAtom.set([]);
    };
    // Pegar imágenes sin un bloque de texto enfocado: tras el bloque seleccionado o al final.
    const onPaste = (e: ClipboardEvent) => {
      if (e.defaultPrevented || A.getBlock(pageId)?.format.page_locked || soloLecturaAtom.get()) return;
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName) || active.closest(".canvas-block, .sheet, .database, .popover, .dialog"))) return;
      const files = imageFiles(e.clipboardData);
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (!files.length && !looksLikeImageUrl(text)) return;
      e.preventDefault();
      const sel = selectionAtom.get();
      const vis = A.visibleBlocks(pageId);
      const after = sel.length ? [...sel].sort((a, b) => vis.findIndex((x) => x.id === a) - vis.findIndex((x) => x.id === b)).pop() : undefined;
      const target = sel.length === 1 ? A.getBlock(sel[0]) : undefined;
      if (target?.type === "image" && !target.format.display_source) {
        // Un hueco de imagen seleccionado se rellena con lo pegado.
        if (files.length) void imageFileToSrc(files[0]).then((src) => src && A.setFormat(target.id, { display_source: src }));
        else A.setFormat(target.id, { display_source: directImageUrl(text) });
        return;
      }
      if (files.length) void insertImageFiles(files, { pageId, afterId: after });
      else insertImageBlocks([directImageUrl(text)], { pageId, afterId: after });
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
    };
  }, [pageId]);

  // Selección por arrastre (rectángulo) empezando fuera del texto.
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const onMouseDown = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    // Botón derecho sobre un bloque seleccionado: no se coloca el cursor (eso deshace la
    // selección); el menú contextual actuará sobre todos los seleccionados.
    if (e.button === 2) {
      const rid = t.closest<HTMLElement>(".block-row[data-block-id]")?.dataset.blockId;
      if (rid && selectionAtom.get().includes(rid)) e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    const container0 = containerRef.current;
    const inWidget = t.closest(".database, .sheet, .canvas-block, .ds-block, .stat-block, .popover, .b-col-resizer, .page-header");
    const row = t.closest<HTMLElement>(".block-row[data-block-id]");
    if (row && container0?.contains(row) && !inWidget) {
      const id = row.dataset.blockId!;
      // Mayús+clic: selecciona todos los bloques desde el de referencia hasta este.
      if (e.shiftKey) {
        const sel = selectionAtom.get();
        const anchor = rangeAnchor.current && sel.includes(rangeAnchor.current) ? rangeAnchor.current : selectionAnchor();
        if (anchor && anchor !== id) {
          e.preventDefault();
          rangeAnchor.current = anchor;
          (document.activeElement as HTMLElement | null)?.blur();
          window.getSelection()?.removeAllRanges();
          selectRange(pageId, anchor, id);
          return;
        }
      }
      // Arrastrar desde un texto hasta otro bloque pasa a seleccionar bloques (como en Notion).
      if (t.closest(".editable")) {
        rangeAnchor.current = id;
        let blockMode = false;
        const move = (ev: MouseEvent) => {
          if (!(ev.buttons & 1)) return up();
          const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>(".block-row[data-block-id]");
          const oid = over && container0.contains(over) ? over.dataset.blockId! : null;
          if (!oid || (!blockMode && oid === id)) return;
          if (!blockMode) {
            blockMode = true;
            container0.classList.add("block-selecting");
            (document.activeElement as HTMLElement | null)?.blur();
          }
          window.getSelection()?.removeAllRanges();
          selectRange(pageId, id, oid);
        };
        const up = () => {
          document.removeEventListener("mousemove", move);
          document.removeEventListener("mouseup", up);
          container0.classList.remove("block-selecting");
        };
        document.addEventListener("mousemove", move);
        document.addEventListener("mouseup", up);
        return;
      }
    }
    if (t.closest(".editable, button, input, select, textarea, a, .database, .sheet, .canvas-block, .ds-block, .stat-block, .b-col-resizer, .popover, .b-image, .b-pagelink, .page-cover, .page-header")) return;
    const container = containerRef.current;
    if (!container) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let started = false;
    const move = (ev: MouseEvent) => {
      const x = Math.min(sx, ev.clientX);
      const y = Math.min(sy, ev.clientY);
      const w = Math.abs(ev.clientX - sx);
      const h = Math.abs(ev.clientY - sy);
      if (!started && w + h < 6) return;
      if (!started) {
        started = true;
        (document.activeElement as HTMLElement | null)?.blur();
        window.getSelection()?.removeAllRanges();
      }
      setRect({ x, y, w, h });
      const ids: ID[] = [];
      container.querySelectorAll<HTMLElement>(".block-row").forEach((row) => {
        const r = row.querySelector(":scope > .block-main")?.getBoundingClientRect();
        if (!r) return;
        if (r.bottom > y && r.top < y + h && r.right > x && r.left < x + w) ids.push(row.dataset.blockId!);
      });
      // Solo los bloques de nivel más alto: si un padre está, sus hijos van con él.
      selectionAtom.set(topLevel(ids));
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      setRect(null);
      if (!started) selectionAtom.set([]);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };
  return { rect, onMouseDown };
}

export function PageView({ pageId, peek }: { pageId: ID; peek?: boolean }) {
  const page = useRecord("block", pageId);
  if (page?.format.pizarra && !peek) return <Pizarra pageId={pageId} />;
  return <PaginaNormal pageId={pageId} peek={peek} />;
}

function PaginaNormal({ pageId, peek }: { pageId: ID; peek?: boolean }) {
  const page = useRecord("block", pageId);
  const collection = useRecord("collection", page?.collection_id);
  const [iconPick, setIconPick] = useState<DOMRect | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { rect, onMouseDown } = useBlockSelection(pageId, containerRef);
  const [pageMenu, setPageMenu] = useState<DOMRect | null>(null);
  const selection = useAtom(selectionAtom);
  const soloLectura = useAtom(soloLecturaAtom);
  useStoreVersion();

  if (!page) return <div className="page-missing">Esta página no existe o se eliminó definitivamente.</div>;
  const isDb = page.type === "collection_view_page" || page.type === "collection_view";
  const row = A.isRow(page);
  const readOnly = !!page.format.page_locked || !page.alive || soloLectura;
  const icon = isDb ? collection?.icon : page.format.page_icon;
  const setIcon = (e: string | undefined) => (isDb && collection ? A.setCollectionIcon(collection.id, e) : A.setFormat(page.id, { page_icon: e }));
  const title = isDb ? collection?.name : page.properties.title;
  const empty = !isDb && page.content.filter((id) => A.getBlock(id)?.alive).length === 0;
  const font = page.format.page_font ?? "default";

  const focusFirst = () => {
    const first = A.visibleBlocks(page.id).find(A.isTextBlock);
    if (first) requestFocus(first.id, "start");
    else {
      const b = A.insertInside(page.id, "text", {}, { first: true });
      requestFocus(b.id, 0);
    }
  };

  const clickBottom = () => {
    if (readOnly || isDb) return;
    const ids = page.content.filter((id) => A.getBlock(id)?.alive);
    const last = A.getBlock(ids[ids.length - 1]);
    if (last && last.type === "text" && !plain(last.properties.title) && last.content.length === 0) requestFocus(last.id, 0);
    else {
      const b = A.insertInside(page.id, "text");
      requestFocus(b.id, 0);
    }
  };

  // Clic derecho en el fondo de la página (fuera de los bloques).
  const onPageContextMenu = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (readOnly || isDb || t.closest(".block-row, input, textarea, select, .popover, .page-header, .page-cover, .editable, .database")) return;
    e.preventDefault();
    setPageMenu(new DOMRect(e.clientX, e.clientY, 0, 0));
  };
  const pageMenuItems = (): MenuEntry[] => {
    const vis = A.visibleBlocks(page.id).filter((x) => x.type !== "column");
    return [
      { label: "Añadir un bloque", icon: "plus", onSelect: clickBottom },
      {
        label: "Pegar al final",
        icon: <Icon.paste />,
        onSelect: () => {
          clickBottom();
          requestAnimationFrame(() => {
            const el = document.activeElement as HTMLElement | null;
            if (el?.isContentEditable) void pasteInto(el).then((ok) => !ok && toast("El navegador no deja leer el portapapeles desde el menú: usa Ctrl+V"));
          });
        },
      },
      ...(vis.length
        ? [{ label: "Seleccionar todos los bloques", icon: <Icon.selectAll />, shortcut: "Ctrl+A", onSelect: () => selectRange(page.id, vis[0].id, vis[vis.length - 1].id) }]
        : []),
      { divider: true },
      { label: "Deshacer", icon: "undo", shortcut: "Ctrl+Z", disabled: !store.canUndo(), onSelect: () => store.undo() },
      { label: "Rehacer", icon: <Icon.redo />, shortcut: "Ctrl+Mayús+Z", disabled: !store.canRedo(), onSelect: () => store.redo() },
    ];
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={onPageContextMenu}
      className={`page font-${font}${page.format.page_small_text ? " small-text" : ""}${page.format.page_full_width || isDb ? " full-width" : ""}${peek ? " in-peek" : ""}${selection.length ? " has-selection" : ""}`}
      onMouseDown={onMouseDown}
    >
      {!page.alive && (
        <div className="trash-banner">
          Esta página está en la papelera.
          <button className="btn sm" onClick={() => A.restorePage(page.id)}>Restaurar</button>
          <button
            className="btn sm danger"
            onClick={async () => {
              if (!(await confirmDialog("¿Eliminar definitivamente esta página? No se puede deshacer.", { danger: true, confirmLabel: "Eliminar" }))) return;
              A.deletePermanently(page.id);
              navigate(A.getSpace().pages[0] ?? "");
            }}
          >
            Eliminar definitivamente
          </button>
        </div>
      )}
      {page.format.page_cover && <Cover page={page} readOnly={readOnly} />}
      <div className="page-inner">
        <div className={`page-header${icon ? " has-icon" : ""}${page.format.page_cover ? " has-cover" : ""}`}>
          {icon && (
            <button className="page-icon" onClick={(e) => !readOnly && setIconPick(e.currentTarget.getBoundingClientRect())} aria-label="Cambiar icono">
              {icon}
            </button>
          )}
          {!readOnly && (
            <div className="page-controls">
              {!icon && (
                <button className="btn ghost sm" onClick={() => setIcon(randomEmoji())}>
                  <Icon.smile /> Añadir icono
                </button>
              )}
              {!page.format.page_cover && !isDb && (
                <button className="btn ghost sm" onClick={() => A.setFormat(page.id, { page_cover: randomCover() })}>
                  <Icon.image /> Añadir portada
                </button>
              )}
              {page.format.page_cover && <span />}
            </div>
          )}
          <Editable
            focusKey={titleKey(page.id)}
            value={title}
            readOnly={readOnly}
            className="page-title"
            placeholder="Sin título"
            placeholderAlways
            ariaLabel="Título de la página"
            onChange={(v) => (isDb && collection ? A.setCollectionName(collection.id, v) : A.setTitle(page.id, v))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (!isDb) focusFirst();
              } else if (e.key === "ArrowDown" && !isDb) {
                e.preventDefault();
                focusFirst();
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\n+/g, " "));
            }}
          />
          <Backlinks pageId={page.id} />
          {row && <RowProperties row={page} readOnly={readOnly} />}
        </div>
        {isDb ? (
          <DatabaseView blockId={page.id} readOnly={readOnly} />
        ) : (
          <div className="page-content">
            {empty && !readOnly && !row ? <EmptyPage page={page} /> : <BlockList ids={page.content} pageId={page.id} depth={0} readOnly={readOnly} />}
            <div
              className="page-bottom"
              onClick={clickBottom}
              onDragOver={(e) => {
                if (!readOnly && hasFiles(e.dataTransfer)) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "copy";
                }
              }}
              onDrop={(e) => {
                if (readOnly || !hasFiles(e.dataTransfer)) return;
                e.preventDefault();
                const files = imageFiles(e.dataTransfer);
                if (files.length) void insertImageFiles(files, { pageId: page.id });
                else toast("Solo se pueden soltar imágenes");
              }}
            />
          </div>
        )}
      </div>
      {iconPick && <EmojiPicker anchor={iconPick} onPick={setIcon} onRemove={() => setIcon(undefined)} onClose={() => setIconPick(null)} />}
      {rect && <div className="drag-select" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />}
      {pageMenu && <MenuPopover anchor={pageMenu} items={pageMenuItems()} onClose={() => setPageMenu(null)} />}
    </div>
  );
}

/** Vista lateral de una fila de base de datos. */
export function PeekPanel() {
  const id = useAtom(peekAtom);
  const page = useRecord("block", id);
  useEffect(() => {
    if (!id) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".popover")) {
        const active = document.activeElement as HTMLElement | null;
        if (active?.isContentEditable) return;
        peekAtom.set(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [id]);
  if (!id || !page) return null;
  return (
    <aside className="peek" aria-label="Vista lateral">
      <div className="peek-bar">
        <button className="btn ghost sm icon-only" onClick={() => peekAtom.set(null)} title="Cerrar (Esc)">
          <Icon.doubleLeft style={{ transform: "rotate(180deg)" }} />
        </button>
        <button className="btn ghost sm" onClick={() => navigate(id)} title="Abrir como página completa">
          <Icon.open /> Abrir como página
        </button>
        <span className="spacer" />
        <button
          className="btn ghost sm icon-only"
          onClick={() => {
            void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/p/${id}`);
            toast("Enlace copiado");
          }}
          title="Copiar enlace"
        >
          <Icon.link />
        </button>
        <button
          className="btn ghost sm icon-only"
          onClick={() => {
            A.deleteBlocks([id]);
            peekAtom.set(null);
            toast("Fila enviada a la papelera", { label: "Deshacer", run: () => store.undo() });
          }}
          title="Eliminar"
        >
          <Icon.trash />
        </button>
      </div>
      <div className="peek-scroll">
        <PageView pageId={id} peek />
      </div>
    </aside>
  );
}

