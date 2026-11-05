// Gráficos de la hoja: tarjeta con tooltip y asistente de creación.

import { useEffect, useMemo, useRef, useState } from "react";
import { shortId } from "../../core/ids";
import type { ID } from "../../core/types";
import { saveChart } from "../../sheet/actions";
import { CHART_LABEL, DARK, extractChartData, LIGHT, renderChart, type ChartSpec, type ChartType, type Hit } from "../../sheet/chart";
import type { Computed, SheetData } from "../../sheet/engine";
import { Icon } from "../icons";
import { MenuPopover, Popover, type Anchor } from "../Popover";
import { themeAtom, useAtom } from "../state";

export function useIsDark(): boolean {
  const pref = useAtom(themeAtom);
  const [sys, setSys] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSys(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return pref === "dark" || (pref === "system" && sys);
}

function useChart(spec: ChartSpec, computed: Map<string, Computed>, data: SheetData, dark: boolean) {
  return useMemo(() => {
    const d = extractChartData(spec, computed, (k) => data.cells[k]?.f);
    if (typeof d === "string") return { error: d } as const;
    return { chart: renderChart(spec, d, dark ? DARK : LIGHT) } as const;
  }, [spec, computed, data, dark]);
}

/** Tooltip: el valor manda, la serie acompaña; el texto entra con textContent (datos del usuario). */
export function Tooltip({ hit, x, y }: { hit: Hit; x: number; y: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.replaceChildren();
    const title = document.createElement("div");
    title.className = "tt-title";
    title.textContent = hit.title;
    el.appendChild(title);
    for (const r of hit.rows) {
      const row = document.createElement("div");
      row.className = "tt-row";
      const key = document.createElement("span");
      key.className = "tt-key";
      key.style.background = r.color;
      const val = document.createElement("strong");
      val.textContent = r.value;
      const name = document.createElement("span");
      name.className = "tt-name";
      name.textContent = r.name;
      row.append(key, val, name);
      el.appendChild(row);
    }
  }, [hit]);
  return <div ref={ref} className="chart-tooltip" style={{ left: x, top: y }} role="tooltip" />;
}

export function ChartCard({ spec, computed, data, readOnly, onEdit, onDelete }: { spec: ChartSpec; computed: Map<string, Computed>; data: SheetData; readOnly?: boolean; onEdit: (a: Anchor) => void; onDelete: () => void }) {
  const dark = useIsDark();
  const r = useChart(spec, computed, data, dark);
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ hit: Hit; x: number; y: number; cross?: number } | null>(null);
  const [menu, setMenu] = useState<Anchor | null>(null);

  const chart = "chart" in r ? r.chart : undefined;
  const onMove = (e: React.PointerEvent) => {
    if (!chart || !box.current) return;
    const rect = box.current.getBoundingClientRect();
    const scale = rect.width / chart.width;
    const px = (e.clientX - rect.left) / scale;
    const py = (e.clientY - rect.top) / scale;
    const hit = chart.hits.find((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h);
    if (!hit) return setHover(null);
    const tx = Math.min(rect.width - 190, e.clientX - rect.left + 14);
    setHover({ hit, x: Math.max(4, tx), y: Math.max(4, e.clientY - rect.top - 10), cross: hit.crossX !== undefined ? hit.crossX * scale : undefined });
  };

  return (
    <figure className="chart-card">
      <figcaption className="chart-head">
        <span className="chart-title">{spec.title || CHART_LABEL[spec.type]}</span>
        <span className="muted sm">{spec.range}</span>
        <span className="spacer" />
        {!readOnly && (
          <button className="btn ghost xs icon-only" onClick={(e) => setMenu(e.currentTarget.getBoundingClientRect())} aria-label="Opciones del gráfico">
            <Icon.dots size={14} />
          </button>
        )}
      </figcaption>
      {"error" in r ? (
        <div className="chart-empty">{r.error}</div>
      ) : (
        <div ref={box} className="chart-box" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {/* SVG generado por nuestro renderizador con todo el texto escapado. */}
          <div className="chart-svg" dangerouslySetInnerHTML={{ __html: r.chart.svg }} />
          {hover?.cross !== undefined && <div className="chart-cross" style={{ left: hover.cross }} />}
          {hover && <Tooltip hit={hover.hit} x={hover.x} y={hover.y} />}
        </div>
      )}
      {menu && (
        <MenuPopover
          anchor={menu}
          onClose={() => setMenu(null)}
          items={[
            { label: "Editar gráfico", icon: "settings", onSelect: () => onEdit(menu) },
            { label: "Eliminar gráfico", icon: "trash", danger: true, onSelect: onDelete },
          ]}
        />
      )}
    </figure>
  );
}

const TYPES: ChartType[] = ["column", "bar", "line", "area", "donut", "scatter", "histogram"];
const TYPE_HINT: Record<ChartType, string> = {
  column: "Comparar categorías",
  bar: "Categorías con nombres largos",
  line: "Evolución en el tiempo",
  area: "Evolución de un total",
  donut: "Parte de un todo (≤ 6)",
  scatter: "Relación entre dos variables",
  histogram: "Distribución de valores",
};

function TypeGlyph({ type }: { type: ChartType }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden>
      {type === "column" && <path {...p} d="M5 23V14M12 23V8M19 23V11M26 23V4" strokeWidth={4} />}
      {type === "bar" && <path {...p} d="M3 5H22M3 11H29M3 17H15M3 23H25" strokeWidth={3.4} />}
      {type === "line" && <path {...p} d="M3 20L10 13L17 16L24 7L31 9" />}
      {type === "area" && (
        <>
          <path d="M3 20L10 13L17 16L24 7L31 9V24H3Z" fill="currentColor" opacity="0.18" />
          <path {...p} d="M3 20L10 13L17 16L24 7L31 9" />
        </>
      )}
      {type === "donut" && (
        <>
          <circle cx="17" cy="13" r="9" {...p} strokeWidth={5} opacity="0.35" />
          <path {...p} strokeWidth={5} strokeLinecap="butt" d="M17 4A9 9 0 0 1 25.6 16" />
        </>
      )}
      {type === "scatter" && (
        <>
          {[[6, 20], [10, 16], [13, 18], [17, 12], [21, 11], [25, 7], [28, 8]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2" fill="currentColor" />
          ))}
          <path d="M4 22L30 5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
        </>
      )}
      {type === "histogram" && <path d="M3 24V16H9V24M9 24V8H15V24M15 24V4H21V24M21 24V12H27V24M27 24V19H32V24" {...p} />}
    </svg>
  );
}

export function ChartBuilder({ anchor, blockId, data, computed, initial, defaultRange, onClose }: { anchor: Anchor; blockId: ID; data: SheetData; computed: Map<string, Computed>; initial?: ChartSpec; defaultRange: string; onClose: () => void }) {
  const [spec, setSpec] = useState<ChartSpec>(
    initial ?? { id: shortId(), type: "column", range: defaultRange, headers: true, seriesInColumns: true, title: "" },
  );
  const dark = useIsDark();
  const preview = useMemo(() => {
    const d = extractChartData(spec, computed, (k) => data.cells[k]?.f);
    return typeof d === "string" ? { error: d } : { svg: renderChart(spec, d, dark ? DARK : LIGHT).svg };
  }, [spec, computed, data, dark]);
  const set = <K extends keyof ChartSpec>(k: K, v: ChartSpec[K]) => setSpec((s) => ({ ...s, [k]: v }));
  return (
    <Popover anchor={anchor} onClose={onClose} width={620} placement="bottom-start">
      <div className="chart-builder">
        <div className="cb-types" role="radiogroup" aria-label="Tipo de gráfico">
          {TYPES.map((t) => (
            <button key={t} role="radio" aria-checked={spec.type === t} className={`cb-type${spec.type === t ? " on" : ""}`} onClick={() => set("type", t)} title={TYPE_HINT[t]}>
              <TypeGlyph type={t} />
              <span>{CHART_LABEL[t]}</span>
            </button>
          ))}
        </div>
        <div className="cb-body">
          <div className="cb-options">
            <label className="cb-field">
              <span>Título</span>
              <input value={spec.title ?? ""} placeholder={CHART_LABEL[spec.type]} onChange={(e) => set("title", e.target.value)} />
            </label>
            <label className="cb-field">
              <span>Rango de datos</span>
              <input value={spec.range} onChange={(e) => set("range", e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="A1:C6" spellCheck={false} />
            </label>
            <label className="cb-check">
              <input type="checkbox" checked={spec.headers} onChange={(e) => set("headers", e.target.checked)} /> La primera fila tiene los nombres
            </label>
            {spec.type !== "scatter" && spec.type !== "histogram" && (
              <label className="cb-check">
                <input type="checkbox" checked={!spec.seriesInColumns} onChange={(e) => set("seriesInColumns", !e.target.checked)} /> Series en filas
              </label>
            )}
            {(spec.type === "column" || spec.type === "bar" || spec.type === "area") && (
              <label className="cb-check">
                <input type="checkbox" checked={!!spec.stacked} onChange={(e) => set("stacked", e.target.checked)} /> Apilado
              </label>
            )}
            {spec.type === "scatter" && (
              <label className="cb-check">
                <input type="checkbox" checked={!!spec.trendline} onChange={(e) => set("trendline", e.target.checked)} /> Línea de tendencia y R²
              </label>
            )}
            <p className="muted sm cb-hint">{TYPE_HINT[spec.type]}.</p>
          </div>
          <div className="cb-preview">{"error" in preview ? <div className="chart-empty">{preview.error}</div> : <div className="chart-svg" dangerouslySetInnerHTML={{ __html: preview.svg! }} />}</div>
        </div>
        <div className="row gap end">
          <button className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn primary"
            disabled={"error" in preview}
            onClick={() => {
              saveChart(blockId, spec);
              onClose();
            }}
          >
            {initial ? "Guardar cambios" : "Insertar gráfico"}
          </button>
        </div>
      </div>
    </Popover>
  );
}
