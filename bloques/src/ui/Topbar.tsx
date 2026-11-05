import { useState } from "react";
import * as A from "../core/actions";
import { pageToHTML, pageToMarkdown } from "../core/markdown";
import { plain } from "../core/richtext";
import { store, useRecord, useStoreVersion } from "../core/store";
import type { ID } from "../core/types";
import { saveTextFile, safeFileName } from "./files";
import { Icon } from "./icons";
import { MenuPopover, type Anchor, type MenuEntry } from "./Popover";
import { PagePickerPopover } from "./PagePicker";
import { renderCtx } from "./render-ctx";
import { navigate, sidebarOpenAtom, soloLecturaAtom, toast, useAtom } from "./state";
import { exportarPdfDirecto, pdfDialogAtom } from "./PdfExport";
import { materiaAtom } from "./practica/modelo";
import { preloadPdfEngine } from "../pdf/client";

export function relativeTime(t: number): string {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 45) return "justo ahora";
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `hace ${d} día${d > 1 ? "s" : ""}`;
  return new Date(t).toLocaleDateString("es");
}

function wordCount(pageId: ID): number {
  return A.visibleBlocks(pageId)
    .map((b) => plain(b.properties.title))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function Topbar({ pageId }: { pageId: ID | null }) {
  useStoreVersion();
  const sidebarOpen = useAtom(sidebarOpenAtom);
  const soloLectura = useAtom(soloLecturaAtom);
  const materia = useAtom(materiaAtom);
  const page = useRecord("block", pageId);
  const [menu, setMenu] = useState<Anchor | null>(null);
  const [moveTo, setMoveTo] = useState<Anchor | null>(null);
  const crumbs = page ? A.breadcrumbs(page.id) : [];
  const fav = page ? A.getSpace().favorites.includes(page.id) : false;
  const isDb = page?.type === "collection_view_page";

  const items = (): MenuEntry[] => {
    if (!page) return [];
    const f = page.format;
    const fonts: [NonNullable<typeof f.page_font>, string, string][] = [
      ["default", "Predeterminada", "Ag"],
      ["serif", "Serif", "Ag"],
      ["mono", "Mono", "Ag"],
    ];
    return [
      { heading: "Estilo" },
      ...fonts.map(([k, label]) => ({ label: `Fuente: ${label}`, icon: "text" as const, checked: (f.page_font ?? "default") === k, onSelect: () => A.setFormat(page.id, { page_font: k }) })),
      { label: "Texto pequeño", icon: "text", checked: !!f.page_small_text, onSelect: () => A.setFormat(page.id, { page_small_text: !f.page_small_text }) },
      ...(isDb ? [] : [{ label: "Ancho completo", icon: "move" as const, checked: !!f.page_full_width, onSelect: () => A.setFormat(page.id, { page_full_width: !f.page_full_width }) }]),
      { label: "Bloquear página", icon: "lock", checked: !!f.page_locked, onSelect: () => A.setFormat(page.id, { page_locked: !f.page_locked }) },
      { divider: true },
      { label: fav ? "Quitar de favoritos" : "Añadir a favoritos", icon: fav ? "starFilled" : "star", onSelect: () => A.toggleFavorite(page.id) },
      {
        label: "Copiar enlace",
        icon: "link",
        shortcut: "Ctrl+L",
        onSelect: () => {
          void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/p/${page.id}`);
          toast("Enlace copiado");
        },
      },
      {
        label: "Duplicar",
        icon: "duplicate",
        onSelect: () => {
          const [n] = A.duplicateBlocks([page.id]);
          if (n) navigate(n);
        },
      },
      { label: "Mover a", icon: "move", onSelect: () => setMoveTo(menu) },
      { divider: true },
      { label: materia ? "Exportar a PDF" : "Exportar a PDF…", icon: "download", onSelect: () => (materia ? void exportarPdfDirecto(page.id) : pdfDialogAtom.set(page.id)) },
      { label: "Deshacer", icon: "undo", shortcut: "Ctrl+Z", disabled: !store.canUndo(), onSelect: () => store.undo() },
      {
        label: "Exportar",
        icon: "download",
        submenu: () => (
          <div className="menu">
            <div
              className="menu-item"
              onClick={async () => {
                if (await saveTextFile(`${safeFileName(A.pageTitle(page))}.md`, pageToMarkdown(page.id), "text/markdown")) toast("Exportado a Markdown");
              }}
            >
              <span className="menu-label">Markdown (.md)</span>
            </div>
            <div
              className="menu-item"
              onClick={async () => {
                if (await saveTextFile(`${safeFileName(A.pageTitle(page))}.html`, pageToHTML(page.id, renderCtx), "text/html")) toast("Exportado a HTML");
              }}
            >
              <span className="menu-label">HTML (.html)</span>
            </div>
            <div className="menu-item" onClick={() => (materia ? void exportarPdfDirecto(page.id) : pdfDialogAtom.set(page.id))}>
              <span className="menu-label">PDF maquetado…</span>
            </div>
            <div className="menu-item" onClick={() => window.print()}>
              <span className="menu-label">Imprimir con el navegador</span>
            </div>
          </div>
        ),
      },
      { divider: true },
      {
        label: "Mover a la papelera",
        icon: "trash",
        danger: true,
        onSelect: () => {
          const parent = A.logicalParent(page);
          A.deleteBlocks([page.id]);
          toast("Página en la papelera", { label: "Deshacer", run: () => store.undo() });
          navigate(parent?.id ?? A.getSpace().pages.find((p) => p !== page.id) ?? "");
        },
      },
      { divider: true },
      { heading: `${wordCount(page.id)} palabras · Editado ${relativeTime(page.last_edited_time)}` },
      { heading: `Creado ${new Date(page.created_time).toLocaleString("es")}` },
    ];
  };

  return (
    <header className={`topbar${pageId ? "" : " sin-pagina"}`}>
      {!sidebarOpen && (
        <button className="btn ghost sm icon-only barra-abrir" onClick={() => sidebarOpenAtom.set(true)} title="Abrir barra lateral (Ctrl+\)">
          <Icon.sidebar />
        </button>
      )}
      <button className="btn ghost sm icon-only hide-mobile" onClick={() => history.back()} title="Atrás (Ctrl+[)">
        <Icon.chevronLeft />
      </button>
      <button className="btn ghost sm icon-only hide-mobile" onClick={() => history.forward()} title="Adelante (Ctrl+])">
        <Icon.chevronRight />
      </button>
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={c.id} className="crumb-wrap">
            {i > 0 && <span className="crumb-sep">/</span>}
            <button className="crumb" onClick={() => navigate(c.id)}>
              {A.pageIcon(c) && <span className="crumb-icon">{A.pageIcon(c)}</span>}
              <span className="crumb-title">{A.pageTitle(c) || "Sin título"}</span>
            </button>
          </span>
        ))}
        {page?.format.page_locked && (
          <span className="locked-badge" title="Página bloqueada">
            <Icon.lock size={12} /> Bloqueada
          </span>
        )}
      </div>
      <span className="spacer" />
      {page && (
        <>
          <span className="edited muted sm hide-mobile">Editado {relativeTime(page.last_edited_time)}</span>
          <button className="btn ghost sm icon-only" onClick={() => A.toggleFavorite(page.id)} title={fav ? "Quitar de favoritos" : "Añadir a favoritos"}>
            {fav ? <Icon.starFilled className="fav-on" /> : <Icon.star />}
          </button>
          {!soloLectura && (
          <button
            className="btn ghost sm icon-only"
            onClick={(e) => {
              setMenu(e.currentTarget.getBoundingClientRect());
              // Precalienta el motor: si luego se exporta, ya está listo.
              void preloadPdfEngine().catch(() => {});
            }}
            title="Opciones de página"
          >
            <Icon.dots />
          </button>
          )}
        </>
      )}
      {menu && <MenuPopover anchor={menu} items={items()} onClose={() => setMenu(null)} placement="bottom-end" />}
      {moveTo && page && <PagePickerPopover anchor={moveTo} excludeId={page.id} allowRoot title="Mover a…" onClose={() => setMoveTo(null)} onPick={(t) => A.movePageTo(page.id, t || null)} />}
    </header>
  );
}
