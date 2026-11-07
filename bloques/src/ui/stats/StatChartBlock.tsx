import { Selector } from "../Selector";
import { useMemo, useRef, useState, type ClipboardEvent } from "react";
import * as A from "../../core/actions";
import { useRecord } from "../../core/store";
import type { ID } from "../../core/types";
import { DARK, LIGHT, type Hit } from "../../sheet/chart";
import { DEFAULT_STAT_OPTS, STAT_EXAMPLES, STAT_KINDS, categories, emptyStat, numericGroups, pairs, parsePasted, statLabel, type StatData, type StatKind, type StatOpts, type StatTable } from "../../stats/model";
import { fmt, renderStat } from "../../stats/render";
import { BIN_RULES, frequencyTable, histogramBins, regression, summary } from "../../stats/stats";
import { SUMMARY_ROWS, describeGroup } from "../../stats/describe";
import { Segmented, Switch } from "../controls";
import { saveBinaryFile, saveTextFile } from "../files";
import { MenuPopover, type Anchor, type MenuEntry } from "../Popover";
import { Tooltip, useIsDark } from "../sheet/Charts";
import { toast } from "../state";
import { Icon } from "../icons";

const DIST: StatKind[] = ["histogram", "box", "violin", "dot", "stem", "qq", "ogive"];
const MAX_ROWS_SHOWN = 400;

/** Bloques recién creados desde el menú: abren la tabla de datos. */
export const openStatData = new Set<ID>();

export function StatChartBlock({ blockId, readOnly }: { blockId: ID; readOnly?: boolean }) {
  const b = useRecord("block", blockId);
  const data = (b?.properties.stat as StatData | undefined) ?? emptyStat("histogram");
  const dark = useIsDark();
  const [dataOpen, setDataOpen] = useState(() => !readOnly && openStatData.delete(blockId));
  const [kindMenu, setKindMenu] = useState<Anchor | null>(null);
  const [exportMenu, setExportMenu] = useState<Anchor | null>(null);
  const [hover, setHover] = useState<{ hit: Hit; x: number; y: number; cross?: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const chart = useMemo(() => renderStat(data, dark ? DARK : LIGHT), [data, dark]);
  const save = (next: StatData, merge = false) => A.setProperty(blockId, "stat", next, merge ? { mergeKey: `stat:${blockId}` } : undefined);
  const setOpts = (o: Partial<StatOpts>) => save({ ...data, opts: { ...data.opts, ...o } });
  const setTable = (t: StatTable, merge = false) => save({ ...data, table: t }, merge);

  const changeKind = (kind: StatKind) => {
    // Si los datos son el ejemplo del tipo anterior, se usan los del nuevo; si no, se conservan.
    const pristine = JSON.stringify(data.table) === JSON.stringify(STAT_EXAMPLES[data.kind]);
    save({ ...data, kind, table: pristine ? structuredClone(STAT_EXAMPLES[kind]) : data.table, opts: { ...DEFAULT_STAT_OPTS[kind] } });
  };

  const onMove = (e: React.PointerEvent) => {
    if (!box.current) return;
    const rect = box.current.getBoundingClientRect();
    const scale = rect.width / chart.width;
    const px = (e.clientX - rect.left) / scale;
    const py = (e.clientY - rect.top) / scale;
    // La zona más pequeña bajo el cursor (un punto atípico gana a la caja que lo rodea).
    const hit = chart.hits.filter((h) => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (!hit) return setHover(null);
    const tx = Math.min(rect.width - 200, e.clientX - rect.left + 14);
    setHover({ hit, x: Math.max(4, tx), y: Math.max(4, e.clientY - rect.top - 10), cross: hit.crossX !== undefined ? hit.crossX * scale : undefined });
  };

  const exportSVG = async () => {
    if (chart.empty) return toast(chart.empty);
    await saveTextFile(`${data.title || statLabel(data.kind)}.svg`, renderStat(data, LIGHT).svg, "image/svg+xml");
  };
  const exportPNG = async () => {
    if (chart.empty) return toast(chart.empty);
    const r = renderStat(data, LIGHT);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(r.svg);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = r.width * 2;
    c.height = r.height * 2;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
    if (blob) await saveBinaryFile(`${data.title || statLabel(data.kind)}.png`, new Uint8Array(await blob.arrayBuffer()), "image/png");
  };

  const kindItems: MenuEntry[] = (["Distribución", "Categorías", "Relación"] as const).flatMap((g) => [
    { heading: g },
    ...STAT_KINDS.filter((k) => k.group === g).map((k) => ({ label: k.label, hint: k.hint, checked: k.kind === data.kind, onSelect: () => changeKind(k.kind) })),
  ]);
  const o = data.opts;

  return (
    <div className="stat-block" data-kind={data.kind}>
      <div className="ds-bar stat-bar" contentEditable={false}>
        <button className="ds-kind" disabled={readOnly} onClick={(e) => setKindMenu(e.currentTarget.getBoundingClientRect())} title="Tipo de gráfico" aria-haspopup="menu">
          <span className="ds-glyph">▥</span>
          {statLabel(data.kind)}
          {!readOnly && <Icon.chevronDown className="ico ds-caret" size={12} />}
        </button>
        {!readOnly && (data.kind === "histogram" || data.kind === "ogive") && (
          <label className="stat-field" title={BIN_RULES.find((r) => r.rule === (o.bins ?? "sturges"))?.hint}>
            Clases
            <Selector value={o.bins ?? "sturges"} onChange={(e) => setOpts({ bins: e.target.value as StatOpts["bins"] })}>
              {BIN_RULES.map((r) => (
                <option key={r.rule} value={r.rule}>
                  {r.label}
                </option>
              ))}
            </Selector>
            {o.bins === "manual" && <input type="number" min={1} max={60} value={o.binCount ?? 8} onChange={(e) => setOpts({ binCount: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })} aria-label="Número de clases" />}
          </label>
        )}
        {!readOnly && data.kind === "histogram" && (
          <>
            <Toggle label="Normal" checked={!!o.normal} onChange={(v) => setOpts({ normal: v })} />
            <Toggle label="Media y mediana" checked={!!o.meanLine} onChange={(v) => setOpts({ meanLine: v })} />
          </>
        )}
        {!readOnly && data.kind === "ogive" && (
          <Segmented label="Tipo" value={o.mode ?? "ogive"} onChange={(v) => setOpts({ mode: v })} options={[{ value: "polygon", label: "Polígono" }, { value: "ogive", label: "Ojiva" }]} />
        )}
        {!readOnly && (data.kind === "box" || data.kind === "violin" || data.kind === "dot") && (
          <>
            {data.kind !== "dot" && <Toggle label="Horizontal" checked={!!o.horizontal} onChange={(v) => setOpts({ horizontal: v })} />}
            {data.kind === "box" && <Toggle label="Media" checked={!!o.showMean} onChange={(v) => setOpts({ showMean: v })} />}
            {data.kind === "box" && <Toggle label="Datos" checked={!!o.points} onChange={(v) => setOpts({ points: v })} />}
          </>
        )}
        {!readOnly && data.kind === "bar" && (
          <>
            <Toggle label="Apiladas" checked={!!o.stacked} onChange={(v) => setOpts({ stacked: v })} />
            <Toggle label="Ordenar" checked={!!o.sort} onChange={(v) => setOpts({ sort: v })} />
          </>
        )}
        {!readOnly && data.kind === "scatter" && <Toggle label="Recta de regresión" checked={!!o.trend} onChange={(v) => setOpts({ trend: v })} />}
        <span className="ds-spacer" />
        {!readOnly && (
          <button className={`ds-act${dataOpen ? " on" : ""}`} onClick={() => setDataOpen((x) => !x)} title="Ver y editar los datos">
            Datos
          </button>
        )}
        <button className="ds-act" onClick={(e) => setExportMenu(e.currentTarget.getBoundingClientRect())} aria-haspopup="menu">
          Exportar
        </button>
      </div>

      <input
        className="stat-title"
        value={data.title ?? ""}
        placeholder={readOnly ? "" : "Título del gráfico"}
        readOnly={readOnly}
        onChange={(e) => save({ ...data, title: e.target.value }, true)}
        onKeyDown={(e) => e.stopPropagation()}
        aria-label="Título del gráfico"
      />

      {chart.empty ? (
        <div className="chart-empty stat-empty">{chart.empty}</div>
      ) : (
        <div ref={box} className="chart-box stat-chart" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {/* SVG generado por nuestro renderizador con todo el texto escapado. */}
          <div className="chart-svg" role="img" aria-label={`${statLabel(data.kind)}${data.title ? `: ${data.title}` : ""}`} dangerouslySetInnerHTML={{ __html: chart.svg }} />
          {hover?.cross !== undefined && <div className="chart-cross" style={{ left: hover.cross }} />}
          {hover && <Tooltip hit={hover.hit} x={hover.x} y={hover.y} />}
        </div>
      )}

      {(o.summary || !readOnly) && <SummaryPanel data={data} open={!!o.summary} onToggle={readOnly ? undefined : (v) => setOpts({ summary: v })} />}
      {(data.kind === "histogram" || data.kind === "ogive") && (o.freqTable || !readOnly) && <FreqPanel data={data} open={!!o.freqTable} onToggle={readOnly ? undefined : (v) => setOpts({ freqTable: v })} />}

      {dataOpen && !readOnly && <DataGrid table={data.table} kind={data.kind} onChange={setTable} onExample={() => setTable(structuredClone(STAT_EXAMPLES[data.kind]))} />}

      {kindMenu && <MenuPopover anchor={kindMenu} onClose={() => setKindMenu(null)} items={kindItems} />}
      {exportMenu && (
        <MenuPopover
          anchor={exportMenu}
          placement="bottom-end"
          onClose={() => setExportMenu(null)}
          items={[
            { label: "Imagen PNG", onSelect: () => void exportPNG() },
            { label: "Imagen SVG (vectorial)", onSelect: () => void exportSVG() },
            { label: "Copiar los datos (para Excel)", onSelect: () => void navigator.clipboard?.writeText([data.table.cols, ...data.table.rows].map((r) => r.join("\t")).join("\n")).then(() => toast("Datos copiados")) },
          ]}
        />
      )}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ds-switch">
      <Switch label={label} checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}

// ---------------------------------------------------------------------------
// Resumen estadístico y tabla de frecuencias
// ---------------------------------------------------------------------------

function SummaryPanel({ data, open, onToggle }: { data: StatData; open: boolean; onToggle?: (v: boolean) => void }) {
  const content = useMemo(() => {
    if (!open) return null;
    if (DIST.includes(data.kind)) {
      const groups = numericGroups(data.table).map((g) => ({ ...g, s: summary(g.values)! }));
      if (!groups.length) return null;
      return (
        <>
          <div className="stat-table-wrap">
            <table className="stat-table">
              <thead>
                <tr>
                  <th />
                  {groups.map((g) => (
                    <th key={g.name}>{g.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SUMMARY_ROWS.map(([label, f, hint]) => (
                  <tr key={label}>
                    <th title={hint}>{label}</th>
                    {groups.map((g) => (
                      <td key={g.name}>{f(g.s)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="stat-notes">
            {groups.map((g) => (
              <div key={g.name}>{describeGroup(g.name, g.s)}</div>
            ))}
            {groups.some((g) => g.skipped) && <div className="muted">Se ignoraron {groups.reduce((a, g) => a + g.skipped, 0)} celdas que no son números.</div>}
          </div>
        </>
      );
    }
    if (data.kind === "scatter") {
      const pr = pairs(data.table);
      return (
        <div className="stat-notes">
          {pr.groups.map((g) => {
            const r = regression(g.x, g.y);
            if (!r) return null;
            const strength = Math.abs(r.r) > 0.8 ? "fuerte" : Math.abs(r.r) > 0.5 ? "moderada" : Math.abs(r.r) > 0.3 ? "débil" : "muy débil o nula";
            return (
              <div key={g.name}>
                {g.name ? `${g.name}: ` : ""}n = {r.n} · correlación {strength} {r.r >= 0 ? "positiva" : "negativa"} (r = {fmt(r.r, 3)}); la recta explica el {fmt(r.r2 * 100, 1)} % de la variación de «{pr.yName}» (R²). Por cada unidad de «{pr.xName}», «{pr.yName}» cambia {fmt(r.slope, 3)}.
              </div>
            );
          })}
        </div>
      );
    }
    const c = categories(data.table);
    if (!c.labels.length) return null;
    const totals = c.labels.map((_, i) => c.series.reduce((a, s) => a + s.values[i], 0));
    const total = totals.reduce((a, b) => a + b, 0);
    const top = totals.indexOf(Math.max(...totals));
    return (
      <div className="stat-notes">
        Total {fmt(total)} · {c.labels.length} categorías · la mayor es «{c.labels[top]}» ({fmt(totals[top])}, {fmt((totals[top] / (total || 1)) * 100, 1)} %).
      </div>
    );
  }, [data, open]);
  return (
    <details className="stat-panel" open={open} onToggle={(e) => onToggle && (e.currentTarget as HTMLDetailsElement).open !== open && onToggle((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>Resumen estadístico</summary>
      {content}
    </details>
  );
}

function FreqPanel({ data, open, onToggle }: { data: StatData; open: boolean; onToggle?: (v: boolean) => void }) {
  const rows = useMemo(() => {
    if (!open) return [];
    const g = numericGroups(data.table)[0];
    return g ? frequencyTable(histogramBins(numericGroups(data.table).flatMap((x) => x.values), data.opts.bins ?? "sturges", data.opts.binCount ?? 8)) : [];
  }, [data, open]);
  return (
    <details className="stat-panel" open={open} onToggle={(e) => onToggle && (e.currentTarget as HTMLDetailsElement).open !== open && onToggle((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>Tabla de frecuencias</summary>
      {rows.length > 0 && (
        <div className="stat-table-wrap">
          <table className="stat-table freq">
            <thead>
              <tr>
                <th>Clase</th>
                <th title="Punto medio de la clase">Marca</th>
                <th title="Frecuencia absoluta">fᵢ</th>
                <th title="Frecuencia absoluta acumulada">Fᵢ</th>
                <th title="Frecuencia relativa">hᵢ</th>
                <th title="Frecuencia relativa acumulada">Hᵢ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    [{fmt(r.lo)}, {fmt(r.hi)}
                    {i === rows.length - 1 ? "]" : ")"}
                  </td>
                  <td>{fmt(r.mark)}</td>
                  <td>{r.fi}</td>
                  <td>{r.Fi}</td>
                  <td>{fmt(r.hi_ * 100, 1)} %</td>
                  <td>{fmt(r.Hi * 100, 1)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

// ---------------------------------------------------------------------------
// Editor de datos
// ---------------------------------------------------------------------------

const HINT: Record<StatKind, string> = {
  histogram: "Una columna de números (o varias, una por grupo).",
  box: "Una columna por grupo; cada celda, un dato.",
  violin: "Una columna por grupo; cada celda, un dato.",
  dot: "Una columna por grupo; cada celda, un dato.",
  stem: "Una columna de números.",
  qq: "Una columna de números.",
  ogive: "Una columna de números.",
  bar: "Primera columna: la categoría; las demás, una serie cada una. Con una sola columna de texto se cuentan las repeticiones.",
  pareto: "Primera columna: la causa; segunda: cuántas veces (o una sola columna con las causas, que se cuentan).",
  pie: "Primera columna: la categoría; segunda: el valor (o una sola columna con las categorías, que se cuentan).",
  scatter: "Columna X, columna Y y, si quieres, una tercera con el grupo de cada punto.",
  line: "Primera columna: el eje X (años, meses…); las demás, una serie cada una.",
};

function DataGrid({ table, kind, onChange, onExample }: { table: StatTable; kind: StatKind; onChange: (t: StatTable, merge?: boolean) => void; onExample: () => void }) {
  const width = table.cols.length;
  const set = (r: number, c: number, v: string) => {
    const rows = table.rows.map((row) => [...row]);
    while (rows.length <= r) rows.push(Array(width).fill(""));
    rows[r][c] = v;
    onChange({ ...table, rows }, true);
  };
  const setCol = (c: number, v: string) => onChange({ ...table, cols: table.cols.map((x, i) => (i === c ? v : x)) }, true);
  const addRow = () => onChange({ ...table, rows: [...table.rows, Array(width).fill("")] });
  const addCol = () => onChange({ cols: [...table.cols, `Columna ${width + 1}`], rows: table.rows.map((r) => [...r, ""]) });
  const delCol = (c: number) => width > 1 && onChange({ cols: table.cols.filter((_, i) => i !== c), rows: table.rows.map((r) => r.filter((_, i) => i !== c)) });
  const delRow = (r: number) => onChange({ ...table, rows: table.rows.filter((_, i) => i !== r) });
  // Pegar varias celdas (de Excel, Sheets o un CSV) a partir de la celda donde se pega.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>, r: number, c: number, header: boolean) => {
    const text = e.clipboardData.getData("text/plain");
    if (!/[\t\n;]/.test(text.trim())) return;
    e.preventDefault();
    const p = parsePasted(text, header && r === 0);
    if (!p) return;
    if (r === 0 && c === 0 && (header || !table.rows.some((row) => row.some((x) => x.trim())))) {
      onChange(p);
      toast(`Pegadas ${p.rows.length} fila${p.rows.length === 1 ? "" : "s"} y ${p.cols.length} columna${p.cols.length === 1 ? "" : "s"}`);
      return;
    }
    const block = [...(header ? [p.cols] : []), ...p.rows];
    const cols = [...table.cols];
    while (cols.length < c + block[0].length) cols.push(`Columna ${cols.length + 1}`);
    const rows = table.rows.map((row) => [...row, ...Array(cols.length - row.length).fill("")]);
    block.forEach((line, i) => {
      const ri = r + i;
      while (rows.length <= ri) rows.push(Array(cols.length).fill(""));
      line.forEach((v, j) => (rows[ri][c + j] = v));
    });
    onChange({ cols, rows });
    toast(`Pegadas ${block.length} fila${block.length === 1 ? "" : "s"}`);
  };
  const shown = table.rows.slice(0, MAX_ROWS_SHOWN);
  const nav = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    e.stopPropagation();
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const nr = e.key === "ArrowUp" ? r - 1 : r + 1;
      if (nr >= table.rows.length && e.key !== "ArrowUp") addRow();
      requestAnimationFrame(() => (e.currentTarget.closest("table")?.querySelector(`[data-cell="${nr}:${c}"]`) as HTMLInputElement | null)?.focus());
    }
  };
  return (
    <div className="stat-data">
      <div className="stat-data-bar">
        <span className="muted sm">{HINT[kind]} Puedes pegar datos de Excel o Google Sheets.</span>
        <span className="ds-spacer" />
        <button className="ds-btn" onClick={addRow}><Icon.plus className="ico" size={14} /> Fila</button>
        <button className="ds-btn" onClick={addCol}><Icon.plus className="ico" size={14} /> Columna</button>
        <button className="ds-btn" onClick={onExample}>Ejemplo</button>
        <button className="ds-btn" onClick={() => onChange({ cols: table.cols, rows: [Array(width).fill("")] })}>Vaciar</button>
      </div>
      <div className="stat-grid-wrap">
        <table className="stat-grid">
          <thead>
            <tr>
              <th className="rownum" />
              {table.cols.map((c, j) => (
                <th key={j}>
                  <input value={c} onChange={(e) => setCol(j, e.target.value)} onPaste={(e) => onPaste(e, 0, j, true)} onKeyDown={(e) => e.stopPropagation()} aria-label={`Nombre de la columna ${j + 1}`} />
                  {width > 1 && (
                    <button className="stat-del" title="Quitar la columna" onClick={() => delCol(j)}>
                      <Icon.close className="ico" size={12} />
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={i}>
                <td className="rownum">
                  <span>{i + 1}</span>
                  <button className="stat-del" title="Quitar la fila" onClick={() => delRow(i)}>
                    <Icon.close className="ico" size={12} />
                  </button>
                </td>
                {table.cols.map((_, j) => (
                  <td key={j}>
                    <input data-cell={`${i}:${j}`} value={row[j] ?? ""} onChange={(e) => set(i, j, e.target.value)} onPaste={(e) => onPaste(e, i, j, false)} onKeyDown={(e) => nav(e, i, j)} inputMode="decimal" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {table.rows.length > MAX_ROWS_SHOWN && <div className="muted sm pad">… y {table.rows.length - MAX_ROWS_SHOWN} filas más (todas se usan en el gráfico).</div>}
      </div>
    </div>
  );
}
