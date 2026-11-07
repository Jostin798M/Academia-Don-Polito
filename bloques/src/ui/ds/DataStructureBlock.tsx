import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as A from "../../core/actions";
import { useRecord } from "../../core/store";
import type { ID } from "../../core/types";
import { applyDS, elementActions, elementText, globalActions, MARK_OPTIONS, type DSAction } from "../../ds/edit";
import { DEFAULT_OPTS, EXAMPLES, KINDS, emptyDS, kindLabel, parse, type DSData, type DSKind } from "../../ds/model";
import { renderDS } from "../../ds/render";
import { Segmented, Switch } from "../controls";
import { saveBinaryFile, saveTextFile } from "../files";
import { MenuPopover, type Anchor } from "../Popover";
import { useIsDark } from "../sheet/Charts";
import { toast } from "../state";
import { Icon } from "../icons";

const TREE_KINDS: DSKind[] = ["binary", "bst", "heap", "tree"];
const SEQUENCE_KINDS: DSKind[] = ["array", "linked", "stack", "queue", "bst", "heap"];

/** Bloques recién creados desde el menú: al aparecer ponen el foco en «añadir». */
export const openDSEditor = new Set<ID>();

/** Acciones que conservan el elemento seleccionado (el resto cambia la estructura). */
const KEEPS_SELECTION = new Set(["mark:", "mark:hl", "mark:ok", "mark:bad", "left", "right", "pointer", "unpointer", "weight", "toggle-dir", "reverse", "swap"]);

export function DataStructureBlock({ blockId, readOnly }: { blockId: ID; readOnly?: boolean }) {
  const b = useRecord("block", blockId);
  const data = (b?.properties.ds as DSData | undefined) ?? emptyDS("array");
  const dark = useIsDark();
  const [textOpen, setTextOpen] = useState(false);
  const [kindMenu, setKindMenu] = useState<Anchor | null>(null);
  const [exportMenu, setExportMenu] = useState<Anchor | null>(null);
  // Edición visual
  const [sel, setSel] = useState<string | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [ask, setAsk] = useState<{ action: DSAction; value: string } | null>(null);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [addValue, setAddValue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const lastGood = useRef<string | null>(null);

  const result = useMemo(() => parse(data), [data]);
  const svg = useMemo(() => {
    if (!result.data) return lastGood.current;
    const out = renderDS(result.data, { dark, interactive: !readOnly }).svg;
    lastGood.current = out;
    return out;
  }, [result, dark, readOnly]);

  useEffect(() => {
    if (!readOnly && b && (openDSEditor.delete(blockId) || Date.now() - b.created_time < 2000)) addRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (textOpen) textRef.current?.focus();
  }, [textOpen]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);

  // Marca el elemento seleccionado en el SVG y mide su caja para colocar la barra flotante.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return;
    canvas.querySelectorAll("[data-ref].sel, [data-ref].from").forEach((e) => e.classList.remove("sel", "from"));
    if (connectFrom) canvas.querySelector(`[data-ref="${CSS.escape(connectFrom)}"]`)?.classList.add("from");
    if (!sel) {
      if (box) setBox(null);
      return;
    }
    const el = canvas.querySelector(`[data-ref="${CSS.escape(sel)}"]`);
    if (!el) {
      setSel(null);
      setAsk(null);
      return;
    }
    el.classList.add("sel");
    const r = el.getBoundingClientRect();
    const v = view.getBoundingClientRect();
    const next = { x: r.left - v.left + view.scrollLeft, y: r.top - v.top, w: r.width, h: r.height };
    if (!box || Math.abs(box.x - next.x) + Math.abs(box.y - next.y) + Math.abs(box.w - next.w) > 0.5) setBox(next);
  });

  const set = (patch: Partial<DSData>, merge = false) =>
    A.setProperty(blockId, "ds", { ...data, ...patch, opts: { ...data.opts, ...patch.opts } }, merge ? { mergeKey: `ds:${blockId}` } : undefined);

  const run = (ref: string | null, action: string, value?: string) => {
    const r = applyDS(data, ref, action, value);
    if ("error" in r) {
      setMsg(r.error);
      return false;
    }
    setMsg(null);
    A.setProperty(blockId, "ds", { ...data, src: r.src });
    if (!KEEPS_SELECTION.has(action)) setSel(null);
    setAsk(null);
    return true;
  };

  const pick = (ref: string | null) => {
    setAsk(null);
    setMsg(null);
    if (connectFrom) {
      if (ref?.startsWith("g:") && ref !== connectFrom) run(connectFrom, "connect", ref.slice(2));
      setConnectFrom(null);
      setSel(null);
      return;
    }
    setSel(ref);
  };

  const startAction = (a: DSAction) => {
    if (!sel || !result.data) return;
    if (a.id === "connect") {
      setConnectFrom(sel);
      setSel(null);
      return;
    }
    if (a.input) setAsk({ action: a, value: a.id === "edit" || a.id === "weight" ? elementText(data, result.data, sel) : "" });
    else run(sel, a.id);
  };

  const changeKind = (kind: DSKind) => {
    // Entre tipos que son una secuencia de valores (arreglo, lista, pila, cola, ABB, montículo)
    // se conservan los valores escritos; en los demás casos se empieza con el ejemplo.
    const pristine = !data.src.trim() || data.src === EXAMPLES[data.kind] || !SEQUENCE_KINDS.includes(kind) || !SEQUENCE_KINDS.includes(data.kind);
    setSel(null);
    A.setProperty(blockId, "ds", { kind, src: pristine ? EXAMPLES[kind] : data.src, opts: { ...DEFAULT_OPTS[kind] } });
  };

  const exportSVG = async () => {
    if (!result.data) return toast("Corrige el texto antes de exportar");
    await saveTextFile(`${kindLabel(data.kind)}.svg`, renderDS(result.data, { dark: false }).svg, "image/svg+xml");
  };
  const exportPNG = async () => {
    if (!result.data) return toast("Corrige el texto antes de exportar");
    const r = renderDS(result.data, { dark: false });
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(r.svg);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = Math.ceil(r.width * 2);
    c.height = Math.ceil(r.height * 2);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
    if (blob) await saveBinaryFile(`${kindLabel(data.kind)}.png`, new Uint8Array(await blob.arrayBuffer()), "image/png");
  };

  const kindInfo = KINDS.find((k) => k.kind === data.kind)!;
  const globals = readOnly ? [] : globalActions(data, result.data);
  const inputGlobal = globals.find((g) => g.input);
  const elActions = sel && result.data ? elementActions(data, result.data, sel) : [];
  const help = EXAMPLES[data.kind]
    .split("\n")
    .filter((l) => l.startsWith("#"))
    .map((l) => l.replace(/^#\s?/, ""));

  const runGlobal = (g: DSAction) => {
    if (g.input && !addValue.trim()) {
      addRef.current?.focus();
      setMsg(`Escribe primero: ${g.input.toLowerCase()}.`);
      return;
    }
    if (run(null, g.id, addValue)) {
      if (g.input) setAddValue("");
      addRef.current?.focus();
    }
  };

  // Barra flotante: debajo del elemento (o encima si no cabe), centrada y dentro del bloque.
  const viewW = viewRef.current?.clientWidth ?? 600;
  const viewH = viewRef.current?.clientHeight ?? 300;
  const floatStyle = box
    ? (() => {
        const below = box.y + box.h + 8;
        const top = below + 40 > viewH && box.y > 48 ? box.y - 44 : below;
        const left = Math.max(6, Math.min(viewW - 6, box.x + box.w / 2));
        return { top, left };
      })()
    : undefined;

  return (
    <div className={`ds-block${textOpen ? " editing" : ""}`} data-kind={data.kind}>
      <div className="ds-bar" contentEditable={false}>
        <button className="ds-kind" disabled={readOnly} onClick={(e) => setKindMenu(e.currentTarget.getBoundingClientRect())} title="Tipo de estructura" aria-haspopup="menu">
          <span className="ds-glyph">{kindInfo.glyph}</span>
          {kindInfo.label}
          {!readOnly && <Icon.chevronDown className="ico ds-caret" size={12} />}
        </button>
        {!readOnly && data.kind === "linked" && (
          <Segmented
            label="Tipo de lista"
            value={(data.opts?.variant ?? "simple") as "simple" | "doble" | "circular"}
            onChange={(v) => set({ opts: { variant: v } })}
            options={[
              { value: "simple", label: "Simple" },
              { value: "doble", label: "Doble" },
              { value: "circular", label: "Circular" },
            ]}
          />
        )}
        {!readOnly && data.kind === "heap" && (
          <Segmented
            label="Tipo de montículo"
            value={(data.opts?.variant ?? "min") as "min" | "max"}
            onChange={(v) => set({ opts: { variant: v } })}
            options={[
              { value: "min", label: "Mínimo", title: "La raíz es el menor" },
              { value: "max", label: "Máximo", title: "La raíz es el mayor" },
            ]}
          />
        )}
        {!readOnly && data.kind === "hash" && (
          <span className="ds-stepper" aria-label="Número de cubetas">
            <button onClick={() => set({ opts: { buckets: Math.max(1, (data.opts?.buckets ?? 7) - 1) } })} aria-label="Menos cubetas"><Icon.minus className="ico" /></button>
            <span>{data.opts?.buckets ?? 7} cubetas</span>
            <button onClick={() => set({ opts: { buckets: Math.min(31, (data.opts?.buckets ?? 7) + 1) } })} aria-label="Más cubetas"><Icon.plus className="ico" /></button>
          </span>
        )}
        {!readOnly && TREE_KINDS.includes(data.kind) && (
          <label className="ds-switch">
            <Switch label="Mostrar recorridos" checked={!!data.opts?.traversals} onChange={(v) => set({ opts: { traversals: v } })} />
            Recorridos
          </label>
        )}
        <span className="ds-spacer" />
        {!readOnly && (
          <button className={`ds-act${textOpen ? " on" : ""}`} onClick={() => setTextOpen((e) => !e)} title={textOpen ? "Ocultar el texto" : "Ver y editar como texto"}>
            Texto
          </button>
        )}
        <button className="ds-act" onClick={(e) => setExportMenu(e.currentTarget.getBoundingClientRect())} title="Exportar" aria-haspopup="menu">
          Exportar
        </button>
      </div>

      {globals.length > 0 && (
        <form
          className="ds-addbar"
          onSubmit={(e) => {
            e.preventDefault();
            const first = inputGlobal ?? globals[0];
            runGlobal(first);
          }}
        >
          {inputGlobal && (
            <input
              ref={addRef}
              className="ds-add-input"
              value={addValue}
              placeholder={inputGlobal.input}
              aria-label={inputGlobal.input}
              onChange={(e) => setAddValue(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
            />
          )}
          {globals.map((g, i) => (
            <button key={g.id} type={g === inputGlobal ? "submit" : "button"} className={`ds-btn${i === 0 ? " primary" : ""}`} onClick={g === inputGlobal ? undefined : () => runGlobal(g)}>
              {g.label}
            </button>
          ))}
        </form>
      )}

      <div
        ref={viewRef}
        className={`ds-view${readOnly ? "" : " visual"}${connectFrom ? " connecting" : ""}`}
        tabIndex={readOnly ? undefined : 0}
        onKeyDown={(e) => {
          const tag = (e.target as HTMLElement).tagName;
          if (tag === "INPUT" || tag === "TEXTAREA") return;
          if (e.key === "Escape") {
            if (sel || connectFrom) {
              e.stopPropagation();
              setSel(null);
              setConnectFrom(null);
              viewRef.current?.focus({ preventScroll: true });
            }
          } else if ((e.key === "Delete" || e.key === "Backspace") && sel) {
            const del = elActions.find((a) => a.danger);
            if (del) {
              e.preventDefault();
              e.stopPropagation();
              run(sel, del.id);
            }
          }
        }}
      >
        <div
          ref={canvasRef}
          className="ds-canvas"
          role="img"
          aria-label={kindLabel(data.kind)}
          onClick={(e) => {
            if (readOnly) return;
            const el = (e.target as Element).closest("[data-ref]");
            pick(el?.getAttribute("data-ref") ?? null);
            viewRef.current?.focus({ preventScroll: true });
          }}
          onDoubleClick={(e) => {
            if (readOnly) return;
            const ref = (e.target as Element).closest("[data-ref]")?.getAttribute("data-ref");
            const edit = ref && result.data ? elementActions(data, result.data, ref).find((a) => a.id === "edit") : undefined;
            if (ref && edit && result.data) {
              setSel(ref);
              setAsk({ action: edit, value: elementText(data, result.data, ref) });
            }
          }}
          dangerouslySetInnerHTML={{ __html: svg ?? "" }}
        />
        {!readOnly && (
          <div className="ds-hint" aria-live="polite">
            {msg ? (
              <span className="ds-hint-error">{msg}</span>
            ) : connectFrom ? (
              <>
                Elige el vértice de destino para «{connectFrom.slice(2)}» · <kbd>Esc</kbd> cancela
              </>
            ) : sel ? (
              <>
                <kbd>Supr</kbd> elimina · <kbd>Esc</kbd> deselecciona · doble clic para editar
              </>
            ) : (
              "Haz clic en un elemento para editarlo"
            )}
          </div>
        )}
        {sel && floatStyle && !readOnly && (
          <div className="ds-float" style={floatStyle} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
            {ask ? (
              <form
                className="ds-ask"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(sel, ask.action.id, ask.value);
                }}
              >
                <input
                  autoFocus
                  value={ask.value}
                  placeholder={ask.action.input}
                  aria-label={ask.action.input}
                  onChange={(e) => setAsk({ ...ask, value: e.target.value })}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setAsk(null);
                      viewRef.current?.focus({ preventScroll: true });
                    }
                  }}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <button type="submit" className="ds-btn primary">
                  {ask.action.id === "edit" ? "Guardar" : "Añadir"}
                </button>
                <button type="button" className="ds-btn" onClick={() => setAsk(null)} aria-label="Cancelar">
                  <Icon.close className="ico" />
                </button>
              </form>
            ) : (
              <>
                {elActions.map((a) => (
                  <button key={a.id} className={`ds-btn${a.danger ? " danger" : ""}`} title={a.title ?? a.label} onClick={() => startAction(a)}>
                    {a.label}
                  </button>
                ))}
                <span className="ds-sep" />
                {MARK_OPTIONS.map((m) => (
                  <button key={m.mark || "none"} className={`ds-swatch m-${m.mark || "none"}`} title={m.label} aria-label={`Resaltar: ${m.label}`} onClick={() => run(sel, `mark:${m.mark}`)} />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {textOpen && !readOnly && (
        <div className="ds-editor">
          <textarea
            ref={textRef}
            className="ds-src"
            value={data.src}
            spellCheck={false}
            rows={Math.min(14, Math.max(3, data.src.split("\n").length + 1))}
            aria-label={`Texto de ${kindLabel(data.kind).toLowerCase()}`}
            onChange={(e) => set({ src: e.target.value }, true)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") {
                e.preventDefault();
                setTextOpen(false);
              } else if (e.key === "Tab") {
                // Sangría para los árboles (dos espacios), como en un editor de código.
                e.preventDefault();
                const t = e.currentTarget;
                const { selectionStart: a, selectionEnd: z, value } = t;
                const lineStart = value.lastIndexOf("\n", a - 1) + 1;
                if (e.shiftKey) {
                  if (value.slice(lineStart, lineStart + 2) === "  ") {
                    set({ src: value.slice(0, lineStart) + value.slice(lineStart + 2) }, true);
                    requestAnimationFrame(() => t.setSelectionRange(Math.max(lineStart, a - 2), Math.max(lineStart, z - 2)));
                  }
                } else {
                  set({ src: value.slice(0, a) + "  " + value.slice(z) }, true);
                  requestAnimationFrame(() => t.setSelectionRange(a + 2, a + 2));
                }
              }
            }}
          />
          <div className="ds-side">
            {result.error ? (
              <div className="ds-msg error" role="alert">
                {result.error.line ? `Línea ${result.error.line}: ` : ""}
                {result.error.message}
              </div>
            ) : (
              result.warnings.map((w) => (
                <div key={w} className="ds-msg warn">
                  {w}
                </div>
              ))
            )}
            <div className="ds-help">
              {help.map((h) => (
                <div key={h}>{h}</div>
              ))}
              <div>
                <code>*</code> resalta · <code>+</code> verde · <code>!</code> rojo
              </div>
              <button className="ds-link" onClick={() => set({ src: EXAMPLES[data.kind] })}>
                Restaurar el ejemplo
              </button>
            </div>
          </div>
        </div>
      )}

      {kindMenu && (
        <MenuPopover
          anchor={kindMenu}
          onClose={() => setKindMenu(null)}
          items={KINDS.map((k) => ({
            label: k.label,
            icon: <span className="ds-glyph menu">{k.glyph}</span>,
            checked: k.kind === data.kind,
            onSelect: () => changeKind(k.kind),
          }))}
        />
      )}
      {exportMenu && (
        <MenuPopover
          anchor={exportMenu}
          placement="bottom-end"
          onClose={() => setExportMenu(null)}
          items={[
            { label: "Imagen PNG", onSelect: () => void exportPNG() },
            { label: "Imagen SVG (vectorial)", onSelect: () => void exportSVG() },
            { label: "Copiar el texto", onSelect: () => void navigator.clipboard?.writeText(data.src).then(() => toast("Texto copiado")) },
          ]}
        />
      )}
    </div>
  );
}
