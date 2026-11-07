import { useMemo, useRef, useState } from "react";
import * as A from "../../core/actions";
import { aggregate, aggregationsFor, AGG_LABEL, defaultsFromFilter, groupRows, parseDateValue, queryView, toISODate, type DateValue, type Group } from "../../core/query";
import { plain } from "../../core/richtext";
import { store, useRecord, useStoreVersion } from "../../core/store";
import type { Aggregation, Block, Collection, CollectionView, ID } from "../../core/types";
import { Editable } from "../editor/Editable";
import { EmojiPicker } from "../EmojiPicker";
import { Icon, PROPERTY_ICON } from "../icons";
import { MenuPopover, Popover, type Anchor } from "../Popover";
import { navigate, peekAtom, readPref, requestFocus, toast, writePref } from "../state";
import { PropertyValue, StatusTag, Tag } from "./PropertyValue";
import { NewPropertyMenu, PropertyMenu } from "./PropertyMenu";
import { viewProps, ViewBar } from "./ViewBar";
import { coverStyle } from "../cover";

interface Ctx {
  block: Block;
  c: Collection;
  v: CollectionView;
  rows: Block[];
  readOnly?: boolean;
  openRow(id: ID): void;
  newRow(extra?: Record<string, unknown>, open?: boolean): Block;
}

export function InlineDatabase({ blockId, readOnly }: { blockId: ID; readOnly?: boolean }) {
  return <DatabaseView blockId={blockId} inline readOnly={readOnly} />;
}

export function DatabaseView({ blockId, inline, readOnly }: { blockId: ID; inline?: boolean; readOnly?: boolean }) {
  const block = useRecord("block", blockId);
  const c = useRecord("collection", block?.collection_id);
  useStoreVersion();
  const [viewId, setViewIdState] = useState<string | null>(() => readPref(`view:${blockId}`, null));
  const [search, setSearch] = useState("");
  const [iconPick, setIconPick] = useState<DOMRect | null>(null);
  const views = (block?.view_ids ?? []).map((id) => store.get("collection_view", id)).filter((x): x is CollectionView => !!x && x.alive);
  const v = views.find((x) => x.id === viewId) ?? views[0];
  const rows = useMemo(() => (c && v ? queryView(c, v, search) : []), [c, v, search, store.version]);
  if (!block || !c || !v) return <div className="muted pad">Base de datos no disponible.</div>;
  const setViewId = (id: string) => {
    setViewIdState(id);
    writePref(`view:${blockId}`, id);
  };
  const openRow = (id: ID) => (block.format.open_rows_as === "page" ? navigate(id) : peekAtom.set(id));
  const newRow = (extra: Record<string, unknown> = {}, open = false) => {
    const r = A.addRow(c.id, { ...defaultsFromFilter(c, v.query.filter), ...extra });
    if (search) setSearch("");
    if (open) openRow(r.id);
    return r;
  };
  const ctx: Ctx = { block, c, v, rows, readOnly, openRow, newRow };

  return (
    <div className={`database${inline ? " inline" : ""}`} contentEditable={false}>
      {inline && (
        <div className="db-title-row">
          {c.icon && (
            <button className="db-icon" onClick={(e) => !readOnly && setIconPick(e.currentTarget.getBoundingClientRect())}>
              {c.icon}
            </button>
          )}
          <Editable
            value={c.name}
            className="db-title"
            placeholder="Sin título"
            placeholderAlways
            readOnly={readOnly}
            onChange={(name) => A.setCollectionName(c.id, name)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), (e.currentTarget as HTMLElement).blur())}
          />
          <button className="btn ghost xs db-open" onClick={() => navigate(block.id)} title="Abrir como página">
            <Icon.open />
          </button>
          {iconPick && <EmojiPicker anchor={iconPick} onPick={(e) => A.setCollectionIcon(c.id, e)} onRemove={() => A.setCollectionIcon(c.id, undefined)} onClose={() => setIconPick(null)} />}
        </div>
      )}
      <ViewBar block={block} c={c} v={v} views={views} onSelectView={setViewId} search={search} setSearch={setSearch} onNew={() => newRow({}, v.type !== "table")} readOnly={readOnly} />
      <div className="db-body">
        {v.type === "table" && <TableView {...ctx} />}
        {v.type === "board" && <BoardView {...ctx} />}
        {v.type === "list" && <ListView {...ctx} />}
        {v.type === "gallery" && <GalleryView {...ctx} />}
        {v.type === "calendar" && <CalendarView {...ctx} />}
      </div>
    </div>
  );
}

function RowMenu({ anchor, row, ctx, onClose }: { anchor: Anchor; row: Block; ctx: Ctx; onClose: () => void }) {
  return (
    <MenuPopover
      anchor={anchor}
      onClose={onClose}
      items={[
        { label: "Abrir en vista lateral", icon: "peek", onSelect: () => peekAtom.set(row.id) },
        { label: "Abrir como página", icon: "open", onSelect: () => navigate(row.id) },
        { label: "Duplicar", icon: "duplicate", onSelect: () => A.duplicateBlocks([row.id]) },
        {
          label: "Copiar enlace",
          icon: "link",
          onSelect: () => {
            void navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/p/${row.id}`);
            toast("Enlace copiado");
          },
        },
        { divider: true },
        ...(ctx.readOnly
          ? []
          : [
              {
                label: "Eliminar",
                icon: "trash" as const,
                danger: true,
                onSelect: () => {
                  A.deleteBlocks([row.id]);
                  toast("Fila enviada a la papelera", { label: "Deshacer", run: () => store.undo() });
                },
              },
            ]),
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// Tabla
// ---------------------------------------------------------------------------

function TableView(ctx: Ctx) {
  const { c, v, rows, readOnly } = ctx;
  const props = viewProps(c, v).filter((p) => p.visible || p.property === "title");
  // El título siempre va primero en la tabla.
  props.sort((a, b) => (a.property === "title" ? -1 : b.property === "title" ? 1 : 0));
  const [menu, setMenu] = useState<{ prop: string; anchor: Anchor } | null>(null);
  const [addProp, setAddProp] = useState<Anchor | null>(null);
  const [aggMenu, setAggMenu] = useState<{ prop: string; anchor: Anchor } | null>(null);
  const [rowMenu, setRowMenu] = useState<{ row: Block; anchor: Anchor } | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const widths = useRef<Record<string, number>>({});
  const groups = groupRows(rows, c, v.query.group_by);

  const width = (p: string) => v.format.properties?.find((x) => x.property === p)?.width ?? (p === "title" ? 280 : 180);
  const startResize = (e: React.MouseEvent, prop: string) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = width(prop);
    const table = (e.currentTarget as HTMLElement).closest(".db-table") as HTMLElement;
    const move = (ev: MouseEvent) => {
      const w = Math.max(70, startW + ev.clientX - startX);
      widths.current[prop] = w;
      table.style.setProperty(`--w-${prop}`, `${w}px`);
    };
    const up = () => {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
      const w = widths.current[prop];
      if (!w) return;
      const list = viewProps(c, v).map((x) => (x.property === prop ? { ...x, width: w } : x));
      A.updateView(v.id, ["format", "properties"], list);
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  };
  const style = Object.fromEntries(props.map((p) => [`--w-${p.property}`, `${width(p.property)}px`])) as React.CSSProperties;
  const cols = props.map((p) => `var(--w-${p.property})`).join(" ") + " minmax(60px, 1fr)";

  const renderRows = (list: Block[], extra?: Record<string, unknown>) => (
    <>
      {list.map((r) => (
        <div key={r.id} className="db-tr" style={{ gridTemplateColumns: cols }}>
          {props.map((p) => (
            <div key={p.property} className={`db-td${p.property === "title" ? " title" : ""}`}>
              {p.property === "title" ? (
                <div className="title-cell">
                  <span className="row-icon">{r.format.page_icon}</span>
                  <PropertyValue row={r} c={c} propId="title" mode="cell" readOnly={readOnly} />
                  <span className="row-actions">
                    <button className="btn xs" onClick={() => ctx.openRow(r.id)} title="Abrir">
                      <Icon.peek size={12} /> Abrir
                    </button>
                    <button className="btn xs icon-only" onClick={(e) => setRowMenu({ row: r, anchor: e.currentTarget.getBoundingClientRect() })} aria-label="Más">
                      <Icon.dots size={12} />
                    </button>
                  </span>
                </div>
              ) : (
                <PropertyValue row={r} c={c} propId={p.property} mode="cell" readOnly={readOnly} />
              )}
            </div>
          ))}
          <div className="db-td filler" />
        </div>
      ))}
      {!readOnly && (
        <div
          className="db-new-row"
          onClick={() => {
            const r = ctx.newRow(extra);
            requestFocus(`cell:${r.id}:title`, "start");
          }}
        >
          <Icon.plus /> Nuevo
        </div>
      )}
    </>
  );

  const footer = (list: Block[]) => (
    <div className="db-tr db-foot" style={{ gridTemplateColumns: cols }}>
      {props.map((p) => {
        const agg: Aggregation = v.format.aggregations?.[p.property] ?? "none";
        const value = aggregate(list, c, p.property, agg);
        return (
          <div key={p.property} className="db-td foot" onClick={(e) => !readOnly && setAggMenu({ prop: p.property, anchor: e.currentTarget.getBoundingClientRect() })}>
            {agg === "none" ? <span className="foot-hint">Calcular</span> : (
              <>
                <span className="foot-label">{AGG_LABEL[agg]}</span> {value}
              </>
            )}
          </div>
        );
      })}
      <div className="db-td filler" />
    </div>
  );

  return (
    <div className={`db-table${v.format.wrap_cells ? " wrap" : ""}`} style={style}>
      <div className="db-scroll">
        <div className="db-tr db-head" style={{ gridTemplateColumns: cols }}>
          {props.map((p) => {
            const s = c.schema[p.property];
            const I = Icon[PROPERTY_ICON[s.type] ?? "text"];
            return (
              <div key={p.property} className="db-th" onClick={(e) => !readOnly && setMenu({ prop: p.property, anchor: e.currentTarget.getBoundingClientRect() })}>
                <I /> <span className="th-name">{s.name}</span>
                <span className="col-resize" onMouseDown={(e) => startResize(e, p.property)} onClick={(e) => e.stopPropagation()} />
              </div>
            );
          })}
          <div className="db-th add" onClick={(e) => !readOnly && setAddProp(e.currentTarget.getBoundingClientRect())}>
            {!readOnly && <Icon.plus />}
          </div>
        </div>
        {groups ? (
          groups
            .filter((g) => !v.query.hide_empty_groups || g.rows.length)
            .map((g) => (
              <div key={g.key} className="db-group">
                <div className="db-group-head" onClick={() => setCollapsed((x) => ({ ...x, [g.key]: !x[g.key] }))}>
                  <span className={`chev${collapsed[g.key] ? "" : " open"}`}>
                    <Icon.chevronRight size={12} />
                  </span>
                  <GroupLabel g={g} c={c} groupBy={v.query.group_by!} />
                  <span className="muted sm">{g.rows.length}</span>
                </div>
                {!collapsed[g.key] && (
                  <>
                    {renderRows(g.rows, groupValue(c, v.query.group_by!, g))}
                    {footer(g.rows)}
                  </>
                )}
              </div>
            ))
        ) : (
          <>
            {renderRows(rows)}
            {footer(rows)}
          </>
        )}
      </div>
      {menu && <PropertyMenu anchor={menu.anchor} collectionId={c.id} propId={menu.prop} view={v} onClose={() => setMenu(null)} />}
      {addProp && (
        <NewPropertyMenu
          anchor={addProp}
          collectionId={c.id}
          viewId={v.id}
          onClose={() => setAddProp(null)}
          onCreated={(pid, a) => setTimeout(() => setMenu({ prop: pid, anchor: a }))}
        />
      )}
      {aggMenu && (
        <MenuPopover
          anchor={aggMenu.anchor}
          onClose={() => setAggMenu(null)}
          items={aggregationsFor(c.schema[aggMenu.prop].type).map((a) => ({
            label: AGG_LABEL[a],
            checked: (v.format.aggregations?.[aggMenu.prop] ?? "none") === a,
            onSelect: () => A.updateView(v.id, ["format", "aggregations"], { ...(v.format.aggregations ?? {}), [aggMenu.prop]: a }),
          }))}
        />
      )}
      {rowMenu && <RowMenu anchor={rowMenu.anchor} row={rowMenu.row} ctx={ctx} onClose={() => setRowMenu(null)} />}
    </div>
  );
}

function GroupLabel({ g, c, groupBy }: { g: Group; c: Collection; groupBy: string }) {
  const s = c.schema[groupBy];
  if (g.option) return s.type === "status" ? <StatusTag option={g.option} /> : <Tag option={g.option} />;
  if (s.type === "checkbox") return <span className="group-label">{g.key === "true" ? <Icon.checkbox className="ico" /> : <Icon.casilla className="ico" />} {g.label}</span>;
  return <span className="group-label muted">{g.label}</span>;
}

/** Valor que recibe una fila nueva creada dentro de un grupo. */
function groupValue(c: Collection, propId: string, g: Group): Record<string, unknown> {
  const s = c.schema[propId];
  if (!s) return {};
  if (s.type === "checkbox") return { [propId]: g.key === "true" };
  if (!g.key) return {};
  return { [propId]: s.type === "multi_select" ? [g.key] : g.key };
}

// ---------------------------------------------------------------------------
// Tarjetas (tablero y galería)
// ---------------------------------------------------------------------------

function cardPreview(row: Block, mode: CollectionView["format"]["gallery_cover"]): React.ReactNode {
  if (!mode || mode === "none") return null;
  if (mode === "page_cover") {
    return row.format.page_cover ? <div className="card-cover" style={coverStyle(row.format.page_cover, row.format.page_cover_position)} /> : null;
  }
  const blocks = row.content.map((id) => A.getBlock(id)).filter((b): b is Block => !!b && b.alive);
  const img = blocks.find((b) => b.type === "image" && b.format.display_source);
  if (img) return <div className="card-cover" style={{ backgroundImage: `url("${img.format.display_source}")` }} />;
  const lines = blocks.filter((b) => A.isTextBlock(b)).slice(0, 6);
  if (row.format.page_cover) return <div className="card-cover" style={coverStyle(row.format.page_cover, row.format.page_cover_position)} />;
  return (
    <div className="card-cover text">
      {lines.map((b) => (
        <div key={b.id} className={`card-line t-${b.type}`}>
          {plain(b.properties.title)}
        </div>
      ))}
    </div>
  );
}

function Card({ row, ctx, draggable, onDragStart }: { row: Block; ctx: Ctx; draggable?: boolean; onDragStart?: (e: React.DragEvent) => void }) {
  const { c, v } = ctx;
  const props = viewProps(c, v).filter((p) => p.visible && p.property !== "title");
  const [menu, setMenu] = useState<Anchor | null>(null);
  return (
    <div className="card" draggable={draggable} onDragStart={onDragStart} onClick={() => ctx.openRow(row.id)}>
      {cardPreview(row, v.format.gallery_cover ?? (v.type === "gallery" ? "page_content" : "none"))}
      <div className="card-body">
        <div className="card-title">
          {row.format.page_icon && <span className="row-icon">{row.format.page_icon}</span>}
          <span className={A.pageTitle(row) ? "" : "muted"}>{A.pageTitle(row) || "Sin título"}</span>
        </div>
        {props.map((p) => {
          const val = row.properties[p.property];
          const t = c.schema[p.property].type;
          const empty = val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0) || (t === "checkbox" && !val);
          if (empty && !["formula", "created_time", "last_edited_time"].includes(t)) return null;
          return (
            <div key={p.property} className="card-prop" onClick={(e) => e.stopPropagation()}>
              <PropertyValue row={row} c={c} propId={p.property} mode="card" readOnly />
            </div>
          );
        })}
      </div>
      {!ctx.readOnly && (
        <button
          className="card-menu btn xs icon-only"
          onClick={(e) => {
            e.stopPropagation();
            setMenu(e.currentTarget.getBoundingClientRect());
          }}
          aria-label="Más"
        >
          <Icon.dots size={12} />
        </button>
      )}
      {menu && <RowMenu anchor={menu} row={row} ctx={ctx} onClose={() => setMenu(null)} />}
    </div>
  );
}

function BoardView(ctx: Ctx) {
  const { c, v, rows, readOnly } = ctx;
  const groups = groupRows(rows, c, v.query.group_by);
  const [over, setOver] = useState<string | null>(null);
  const dragging = useRef<ID | null>(null);
  if (!groups) return <div className="muted pad">Elige una propiedad de selección, estado o casilla en «Diseño» para agrupar el tablero.</div>;
  const s = c.schema[v.query.group_by!];
  const drop = (g: Group) => {
    const id = dragging.current;
    dragging.current = null;
    setOver(null);
    if (!id) return;
    const row = A.getBlock(id);
    if (!row) return;
    if (s.type === "multi_select") {
      // En selección múltiple se sustituye la opción del grupo de origen.
      const cur = (row.properties[v.query.group_by!] as string[]) ?? [];
      const from = (rows.find((r) => r.id === id) && groups.find((x) => x.rows.some((r) => r.id === id) && x.key !== g.key)?.key) ?? "";
      const next = [...cur.filter((k) => k !== from && k !== g.key), ...(g.key ? [g.key] : [])];
      A.setRowProperty(id, v.query.group_by!, next);
    } else {
      const val = groupValue(c, v.query.group_by!, g)[v.query.group_by!];
      A.setRowProperty(id, v.query.group_by!, val);
    }
  };
  return (
    <div className={`board size-${v.format.card_size ?? "medium"}`}>
      {groups
        .filter((g) => !v.query.hide_empty_groups || g.rows.length)
        .map((g) => (
          <div
            key={g.key}
            className={`board-col${over === g.key ? " over" : ""}`}
            onDragOver={(e) => {
              if (!dragging.current) return;
              e.preventDefault();
              setOver(g.key);
            }}
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
            onDrop={() => drop(g)}
          >
            <div className="board-col-head">
              <GroupLabel g={g} c={c} groupBy={v.query.group_by!} />
              <span className="muted sm">{g.rows.length}</span>
              <span className="spacer" />
              {!readOnly && (
                <button className="btn ghost xs icon-only" onClick={() => ctx.newRow(groupValue(c, v.query.group_by!, g), true)} aria-label="Nueva tarjeta">
                  <Icon.plus />
                </button>
              )}
            </div>
            <div className="board-cards">
              {g.rows.map((r) => (
                <Card
                  key={r.id}
                  row={r}
                  ctx={ctx}
                  draggable={!readOnly}
                  onDragStart={(e) => {
                    dragging.current = r.id;
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", A.pageTitle(r));
                  }}
                />
              ))}
              {!readOnly && (
                <div className="db-new-row card-new" onClick={() => ctx.newRow(groupValue(c, v.query.group_by!, g), true)}>
                  <Icon.plus /> Nuevo
                </div>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}

function ListView(ctx: Ctx) {
  const { c, v, rows, readOnly } = ctx;
  const props = viewProps(c, v).filter((p) => p.visible && p.property !== "title");
  const groups = groupRows(rows, c, v.query.group_by);
  const render = (list: Block[], extra?: Record<string, unknown>) => (
    <>
      {list.map((r) => (
        <div key={r.id} className="list-row" onClick={() => ctx.openRow(r.id)}>
          <span className="row-icon">{r.format.page_icon ?? <Icon.page />}</span>
          <span className={`list-title${A.pageTitle(r) ? "" : " muted"}`}>{A.pageTitle(r) || "Sin título"}</span>
          <span className="list-props">
            {props.map((p) => (
              <span key={p.property} className="list-prop">
                <PropertyValue row={r} c={c} propId={p.property} mode="card" readOnly />
              </span>
            ))}
          </span>
        </div>
      ))}
      {!readOnly && (
        <div className="db-new-row" onClick={() => ctx.newRow(extra, true)}>
          <Icon.plus /> Nuevo
        </div>
      )}
    </>
  );
  if (groups) {
    return (
      <div className="list-view">
        {groups
          .filter((g) => !v.query.hide_empty_groups || g.rows.length)
          .map((g) => (
            <div key={g.key} className="db-group">
              <div className="db-group-head">
                <GroupLabel g={g} c={c} groupBy={v.query.group_by!} /> <span className="muted sm">{g.rows.length}</span>
              </div>
              {render(g.rows, groupValue(c, v.query.group_by!, g))}
            </div>
          ))}
      </div>
    );
  }
  return <div className="list-view">{render(rows)}</div>;
}

function GalleryView(ctx: Ctx) {
  const { v, rows, readOnly } = ctx;
  return (
    <div className={`gallery size-${v.format.card_size ?? "medium"}`}>
      {rows.map((r) => (
        <Card key={r.id} row={r} ctx={ctx} />
      ))}
      {!readOnly && (
        <div className="card card-add" onClick={() => ctx.newRow({}, true)}>
          <Icon.plus /> Nuevo
        </div>
      )}
    </div>
  );
}

const WEEKDAYS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function CalendarView(ctx: Ctx) {
  const { c, v, rows, readOnly } = ctx;
  const prop = v.query.calendar_by;
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [overDay, setOverDay] = useState<string | null>(null);
  const dragging = useRef<ID | null>(null);
  const [pick, setPick] = useState<Anchor | null>(null);
  if (!prop || !c.schema[prop]) return <div className="muted pad">Añade una propiedad de fecha y elígela en «Diseño» para usar el calendario.</div>;
  const type = c.schema[prop].type;
  const editableDate = type === "date";

  const start = new Date(month);
  start.setDate(1 - ((month.getDay() + 6) % 7)); // lunes anterior
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const byDay = new Map<string, Block[]>();
  for (const r of rows) {
    let s: Date | null = null;
    let e: Date | null = null;
    if (type === "date") {
      const d = r.properties[prop] as DateValue | undefined;
      if (!d?.start) continue;
      s = parseDateValue(d.start);
      e = d.end ? parseDateValue(d.end) : s;
    } else {
      s = new Date(type === "created_time" ? r.created_time : r.last_edited_time);
      e = s;
    }
    const cur = new Date(s.getFullYear(), s.getMonth(), s.getDate());
    const end = new Date(e.getFullYear(), e.getMonth(), e.getDate());
    for (let i = 0; i < 62 && cur <= end; i++) {
      const k = toISODate(cur);
      byDay.set(k, [...(byDay.get(k) ?? []), r]);
      cur.setDate(cur.getDate() + 1);
    }
  }
  const today = toISODate(new Date());
  const moveTo = (id: ID, day: string) => {
    const r = A.getBlock(id);
    const d = r?.properties[prop] as DateValue | undefined;
    if (!r) return;
    if (d?.start && d.end) {
      const dur = parseDateValue(d.end).getTime() - parseDateValue(d.start).getTime();
      const ns = parseDateValue(day);
      const time = d.start.includes("T") ? d.start.slice(10) : "";
      A.setRowProperty(id, prop, { start: day + time, end: toISODate(new Date(ns.getTime() + dur)) + (d.end.includes("T") ? d.end.slice(10) : "") });
    } else {
      const time = d?.start?.includes("T") ? d.start.slice(10) : "";
      A.setRowProperty(id, prop, { start: day + time });
    }
  };
  const noDate = editableDate ? rows.filter((r) => !(r.properties[prop] as DateValue | undefined)?.start) : [];

  return (
    <div className="calendar">
      <div className="cal-head">
        <strong className="cal-month">{capitalize(month.toLocaleDateString("es", { month: "long", year: "numeric" }))}</strong>
        <span className="spacer" />
        {noDate.length > 0 && (
          <button className="btn ghost sm" onClick={(e) => setPick(e.currentTarget.getBoundingClientRect())}>
            Sin fecha ({noDate.length})
          </button>
        )}
        <button className="btn ghost sm icon-only" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mes anterior">
          <Icon.chevronLeft />
        </button>
        <button className="btn ghost sm" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
          Hoy
        </button>
        <button className="btn ghost sm icon-only" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mes siguiente">
          <Icon.chevronRight />
        </button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-wd">{w}</div>
        ))}
        {days.map((d) => {
          const k = toISODate(d);
          const items = byDay.get(k) ?? [];
          return (
            <div
              key={k}
              className={`cal-day${d.getMonth() !== month.getMonth() ? " other" : ""}${k === today ? " today" : ""}${overDay === k ? " over" : ""}`}
              onDragOver={(e) => {
                if (!dragging.current || !editableDate) return;
                e.preventDefault();
                setOverDay(k);
              }}
              onDragLeave={() => setOverDay(null)}
              onDrop={() => {
                if (dragging.current) moveTo(dragging.current, k);
                dragging.current = null;
                setOverDay(null);
              }}
            >
              <div className="cal-day-head">
                {!readOnly && editableDate && (
                  <button className="cal-add" onClick={() => ctx.newRow({ [prop]: { start: k } }, true)} aria-label="Nuevo en este día">
                    <Icon.plus size={12} />
                  </button>
                )}
                <span className="cal-num">{d.getDate() === 1 ? d.toLocaleDateString("es", { day: "numeric", month: "short" }) : d.getDate()}</span>
              </div>
              {items.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="cal-item"
                  draggable={!readOnly && editableDate}
                  onDragStart={() => (dragging.current = r.id)}
                  onClick={() => ctx.openRow(r.id)}
                  title={A.pageTitle(r)}
                >
                  {r.format.page_icon} {A.pageTitle(r) || "Sin título"}
                </div>
              ))}
              {items.length > 4 && <div className="cal-more">+{items.length - 4} más</div>}
            </div>
          );
        })}
      </div>
      {pick && (
        <Popover anchor={pick} onClose={() => setPick(null)} width={280} placement="bottom-end">
          <div className="menu">
            <div className="menu-heading">Arrastra al calendario o abre</div>
            {noDate.map((r) => (
              <div key={r.id} className="menu-item" draggable onDragStart={() => (dragging.current = r.id)} onClick={() => ctx.openRow(r.id)}>
                <span className="menu-icon">{r.format.page_icon ?? <Icon.page />}</span>
                <span className="menu-label">{A.pageTitle(r) || "Sin título"}</span>
              </div>
            ))}
          </div>
        </Popover>
      )}
    </div>
  );
}
