// Diálogo de exportación a PDF con vista previa en vivo, e indicador de la
// precarga del motor en la barra lateral.

import { useEffect, useRef, useState } from "react";
import * as A from "../core/actions";
import type { ID } from "../core/types";
import { compilePage, engineAtom, preloadPdfEngine } from "../pdf/client";
import type { PreviewDoc } from "../pdf/preview";
import { DEFAULT_PDF_OPTIONS, loadPdfOptions, savePdfOptions, type PdfOptions } from "../pdf/options";
import { safeFileName, saveBinaryFile } from "./files";
import { Icon } from "./icons";
import { Modal } from "./Popover";
import { Segmented, Switch } from "./controls";
import { createAtom, toast, useAtom } from "./state";

export const pdfDialogAtom = createAtom<ID | null>(null);

const SIZES = [0.9, 1, 1.1, 1.2];

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className={`pdf-opt toggle${disabled ? " disabled" : ""}`} onClick={() => !disabled && onChange(!checked)}>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      {/* El clic en la fila ya alterna; el interruptor no debe hacerlo dos veces. */}
      <span onClick={(e) => e.stopPropagation()}>
        {/* Si la opción no se puede usar aquí, se muestra apagada (no "encendida pero gris"). */}
        <Switch checked={checked && !disabled} onChange={onChange} disabled={disabled} label={label} />
      </span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="pdf-field">
      <span className="pdf-field-label">{label}</span>
      {children}
    </div>
  );
}

/** Miniatura de página para orientación y márgenes. */
function PageGlyph({ landscape = false, margin = 3 }: { landscape?: boolean; margin?: number }) {
  const w = landscape ? 20 : 14;
  const h = landscape ? 14 : 20;
  return (
    <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden className="page-glyph">
      <rect x={(22 - w) / 2} y={(22 - h) / 2} width={w} height={h} rx={1.5} className="pg-sheet" />
      <rect x={(22 - w) / 2 + margin} y={(22 - h) / 2 + margin} width={w - 2 * margin} height={h - 2 * margin} rx={0.5} className="pg-area" />
    </svg>
  );
}

function EngineProgress() {
  const s = useAtom(engineAtom);
  if (s.status !== "loading") return null;
  return (
    <div className="pdf-engine">
      <div className="pdf-engine-label">
        <span className="engine-status-row">
          Preparando el motor de maquetación
          <span className="engine-status-pct">{Math.round(s.progress * 100)} %</span>
        </span>
        <small>{s.label} · solo la primera vez; después funciona sin conexión</small>
      </div>
      <div className="progress">
        <div style={{ width: `${Math.round(s.progress * 100)}%` }} />
      </div>
    </div>
  );
}

/** Genera y descarga el PDF de una vez, con las opciones guardadas. */
export async function exportarPdfDirecto(pageId: ID) {
  toast("Generando PDF…", undefined, 2500);
  try {
    // Si el motor no responde, se avisa en vez de esperar para siempre.
    const limite = new Promise<never>((_, rechazar) => setTimeout(() => rechazar(new Error("el motor de PDF no respondió")), 120_000));
    const r = await Promise.race([compilePage(pageId, loadPdfOptions()), limite]);
    if (await saveBinaryFile(`${safeFileName(r.title)}.pdf`, r.pdf, "application/pdf")) toast("PDF descargado");
  } catch (e) {
    toast(`No se pudo exportar: ${(e as Error).message.slice(0, 120)}`);
  }
}

export function PdfExportDialog() {
  const pageId = useAtom(pdfDialogAtom);
  if (!pageId) return null;
  return <Dialog pageId={pageId} onClose={() => pdfDialogAtom.set(null)} />;
}

function Dialog({ pageId, onClose }: { pageId: ID; onClose: () => void }) {
  const [opts, setOpts] = useState<PdfOptions>(loadPdfOptions);
  const [preview, setPreview] = useState<{ pdf: Uint8Array; doc: PreviewDoc; ms: number; title: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const seq = useRef(0);
  const page = A.getBlock(pageId);
  const hasSubpages = !!page && A.childPages(pageId).some((b) => b.type === "page" || b.type === "collection_view_page");

  const set = <K extends keyof PdfOptions>(k: K, v: PdfOptions[K]) => {
    setOpts((o) => {
      const n = { ...o, [k]: v };
      savePdfOptions(n);
      return n;
    });
  };

  // Vista previa: se recompila al cambiar las opciones (con un pequeño retardo).
  useEffect(() => {
    const my = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await compilePage(pageId, opts);
        if (my !== seq.current) return;
        const { openPreview } = await import("../pdf/preview");
        const doc = await openPreview(r.pdf);
        if (my !== seq.current) return doc.destroy();
        setPreview((old) => {
          old?.doc.destroy();
          return { pdf: r.pdf, doc, ms: r.ms, title: r.title };
        });
        setError(null);
      } catch (e) {
        if (my === seq.current) setError((e as Error).message);
      } finally {
        if (my === seq.current) setBusy(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [pageId, opts]);

  useEffect(() => () => preview?.doc.destroy(), [preview]);

  const save = async () => {
    setSaving(true);
    try {
      // La vista previa ya es el PDF final: se guarda tal cual, sin recompilar.
      const r = preview && !busy ? preview : await compilePage(pageId, opts);
      if (await saveBinaryFile(`${safeFileName(r.title)}.pdf`, r.pdf, "application/pdf")) {
        toast("PDF exportado");
        onClose();
      }
    } catch (e) {
      toast(`No se pudo exportar: ${(e as Error).message.slice(0, 120)}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal onClose={onClose} className="pdf-modal">
      <div className="pdf-dialog">
        <aside className="pdf-options">
          <div className="pdf-head">
            <h2>Exportar a PDF</h2>
            <span className="muted sm">{A.pageTitle(page) || "Sin título"}</span>
          </div>
          <div className="pdf-scroll">
            <div className="menu-heading">Papel</div>
            <Field label="Tamaño">
              <Segmented
                label="Tamaño del papel"
                value={opts.paper}
                onChange={(v) => set("paper", v)}
                options={[
                  { value: "a4", label: "A4", title: "210 × 297 mm" },
                  { value: "us-letter", label: "Carta", title: "216 × 279 mm" },
                  { value: "us-legal", label: "Legal", title: "216 × 356 mm" },
                  { value: "a5", label: "A5", title: "148 × 210 mm" },
                ]}
              />
            </Field>
            <Field label="Orientación">
              <Segmented
                label="Orientación"
                className="with-icons"
                value={opts.landscape ? "l" : "p"}
                onChange={(v) => set("landscape", v === "l")}
                options={[
                  { value: "p", label: <><PageGlyph /> Vertical</> },
                  { value: "l", label: <><PageGlyph landscape /> Apaisada</> },
                ]}
              />
            </Field>
            <Field label="Márgenes">
              <Segmented
                label="Márgenes"
                className="with-icons"
                value={opts.margins}
                onChange={(v) => set("margins", v)}
                options={[
                  { value: "narrow", label: <><PageGlyph margin={1.6} /> Estrechos</> },
                  { value: "normal", label: <><PageGlyph margin={3} /> Normales</> },
                  { value: "wide", label: <><PageGlyph margin={4.3} /> Amplios</> },
                ]}
              />
            </Field>
            <div className="menu-heading">Tipografía</div>
            <Field label="Fuente">
              <Segmented
                label="Fuente"
                className="fonts"
                value={opts.font}
                onChange={(v) => set("font", v)}
                options={[
                  { value: "page", label: <><span className="font-sample">Aa</span>Página</>, title: "La fuente elegida en la página" },
                  { value: "sans", label: <><span className="font-sample sans">Aa</span>Sans</>, title: "Inter" },
                  { value: "serif", label: <><span className="font-sample serif">Aa</span>Serif</>, title: "Libertinus Serif" },
                  { value: "mono", label: <><span className="font-sample mono">Aa</span>Mono</>, title: "JetBrains Mono" },
                ]}
              />
            </Field>
            <Field label="Tamaño del texto">
              <Segmented
                label="Tamaño del texto"
                className="sizes"
                value={String(SIZES.reduce((best, x) => (Math.abs(x - opts.scale) < Math.abs(best - opts.scale) ? x : best), 1))}
                onChange={(v) => set("scale", Number(v))}
                options={SIZES.map((x) => ({ value: String(x), label: <span style={{ fontSize: `${10 + (x - 0.85) * 14}px` }}>A</span>, title: `${Math.round(x * 100)} %` }))}
              />
            </Field>
            <Toggle label="Texto justificado" hint="Con guionado en español" checked={opts.justify} onChange={(v) => set("justify", v)} />
            <div className="menu-heading">Contenido</div>
            <Toggle label="Portada e icono" checked={opts.cover} onChange={(v) => set("cover", v)} />
            <Toggle label="Propiedades de la fila" checked={opts.properties} onChange={(v) => set("properties", v)} disabled={!page || !A.isRow(page)} />
            <Toggle label="Índice al principio" hint="Con números de página" checked={opts.toc} onChange={(v) => set("toc", v)} />
            <Toggle label="Expandir desplegables" checked={opts.expandToggles} onChange={(v) => set("expandToggles", v)} />
            <Toggle label="Incluir subpáginas" hint="Cada una como capítulo" checked={opts.subpages} onChange={(v) => set("subpages", v)} disabled={!hasSubpages} />
            <Toggle label="Divisores como salto de página" checked={opts.dividerBreaks} onChange={(v) => set("dividerBreaks", v)} />
            <Toggle label="Tablas anchas en apaisado" hint="Si no caben con letra legible" checked={opts.landscapeWide} onChange={(v) => set("landscapeWide", v)} />
            <div className="menu-heading">Página</div>
            <Toggle label="Encabezado con el título" checked={opts.header} onChange={(v) => set("header", v)} />
            <Toggle label="Número de página" checked={opts.pageNumbers} onChange={(v) => set("pageNumbers", v)} />
            <Toggle label="Fecha de exportación" checked={opts.date} onChange={(v) => set("date", v)} />
            <div className="menu-heading">Estilo</div>
            <Toggle label="Fondos de color" checked={opts.backgrounds} onChange={(v) => set("backgrounds", v)} disabled={opts.inkSaver} />
            <Toggle label="Ahorro de tinta" hint="Sin portada ni fondos intensos" checked={opts.inkSaver} onChange={(v) => set("inkSaver", v)} />
            <button
              className="btn ghost sm"
              onClick={() => {
                setOpts(DEFAULT_PDF_OPTIONS);
                savePdfOptions(DEFAULT_PDF_OPTIONS);
              }}
            >
              <Icon.undo /> Restablecer opciones
            </button>
          </div>
          <div className="pdf-actions">
            <span className="muted sm">{preview ? `${preview.doc.pages} página${preview.doc.pages > 1 ? "s" : ""} · ${Math.round(preview.ms)} ms` : ""}</span>
            <span className="spacer" />
            <button className="btn" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn primary" onClick={save} disabled={saving || (!preview && !error)}>
              <Icon.download /> {saving ? "Generando…" : "Guardar PDF"}
            </button>
          </div>
        </aside>
        <section className="pdf-preview" aria-label="Vista previa">
          <EngineProgress />
          {error && (
            <div className="pdf-error">
              <strong>No se pudo maquetar la página.</strong>
              <code>{error.slice(0, 600)}</code>
            </div>
          )}
          {busy && preview && <div className="pdf-busy">Actualizando…</div>}
          {preview && <PreviewPages doc={preview.doc} stale={busy} />}
        </section>
      </div>
    </Modal>
  );
}

/** Páginas de la vista previa: se dibujan cuando entran en pantalla. */
function PreviewPages({ doc, stale }: { doc: PreviewDoc; stale: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(760, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || !width) return;
    const canvases = [...el.querySelectorAll<HTMLCanvasElement>("canvas")];
    const drawn = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = Number((e.target as HTMLElement).dataset.index);
          if (e.isIntersecting && !drawn.has(i)) {
            drawn.add(i);
            void doc.render(i, e.target as HTMLCanvasElement, width).catch(() => drawn.delete(i));
          }
        }
      },
      { root: el.parentElement, rootMargin: "800px 0px" },
    );
    canvases.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [doc, width]);
  return (
    <div ref={ref} className={`pdf-pages${stale ? " stale" : ""}`}>
      {doc.sizes.map((s, i) => (
        <canvas key={i} data-index={i} className="pdf-page" style={{ width, height: width ? (width / s.w) * s.h : 0 }} aria-label={`Página ${i + 1}`} />
      ))}
    </div>
  );
}

/** Indicador discreto de la precarga del motor (barra lateral). */
export function PdfEngineStatus() {
  const s = useAtom(engineAtom);
  const [showReady, setShowReady] = useState(false);
  const prev = useRef(s.status);
  useEffect(() => {
    if (prev.current === "loading" && s.status === "ready") {
      setShowReady(true);
      const t = setTimeout(() => setShowReady(false), 2500);
      prev.current = s.status;
      return () => clearTimeout(t);
    }
    prev.current = s.status;
  }, [s.status]);
  if (s.status === "loading") {
    return (
      <div className="engine-status" role="progressbar" aria-valuenow={Math.round(s.progress * 100)} aria-valuemin={0} aria-valuemax={100} title="Se descarga una sola vez y queda guardado para usarse sin conexión">
        <span className="engine-status-row">
          Preparando exportación PDF
          <span className="engine-status-pct">{Math.round(s.progress * 100)} %</span>
        </span>
        <div className="progress">
          <div style={{ width: `${Math.round(s.progress * 100)}%` }} />
        </div>
      </div>
    );
  }
  if (s.status === "error") {
    return (
      <button className="engine-status error" onClick={() => void preloadPdfEngine().catch(() => {})} title={s.message}>
        No se pudo preparar el PDF · Reintentar
      </button>
    );
  }
  if (showReady) return <div className="engine-status ready"><Icon.check className="ico" /> Exportación PDF lista</div>;
  return null;
}
