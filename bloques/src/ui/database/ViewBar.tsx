import { Selector } from "../Selector";
import { useState } from "react";
import * as A from "../../core/actions";
import { FILTER_OP_LABEL, FILTER_OPS, GROUPABLE, opNeedsValue } from "../../core/query";
import type { Block, Collection, CollectionView, Filter, FilterGroup, FilterOp, Sort, ViewType } from "../../core/types";
import { Icon, PROPERTY_ICON, VIEW_ICON } from "../icons";
import { Menu, MenuPopover, Popover, type Anchor } from "../Popover";
import { defaultOp } from "./PropertyMenu";

const VIEW_TYPES: [ViewType, string][] = [
  ["table", "Tabla"],
  ["board", "Tablero"],
  ["list", "Lista"],
  ["gallery", "Galería"],
  ["calendar", "Calendario"],
];
export const VIEW_NAME = Object.fromEntries(VIEW_TYPES) as Record<ViewType, string>;

const isGroup = (f: Filter | FilterGroup): f is FilterGroup => "filters" in f;

function countFilters(g?: FilterGroup): number {
  return g ? g.filters.reduce((n, f) => n + (isGroup(f) ? countFilters(f) : 1), 0) : 0;
}

const DATE_RELATIVE: [string, string][] = [
  ["today", "Hoy"],
  ["tomorrow", "Mañana"],
  ["yesterday", "Ayer"],
  ["one_week_ago", "Hace una semana"],
  ["one_week_from_now", "Dentro de una semana"],
  ["one_month_ago", "Hace un mes"],
  ["one_month_from_now", "Dentro de un mes"],
];

function FilterValue({ c, f, onChange }: { c: Collection; f: Filter; onChange: (v: unknown) => void }) {
  const s = c.schema[f.property];
  if (!s || !opNeedsValue(f.op)) return null;
  if (s.type === "select" || s.type === "status" || s.type === "multi_select") {
    return (
      <Selector value={(f.value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Elige una opción…</option>
        {(s.options ?? []).map((o) => (
          <option key={o.id} value={o.id}>{o.value}</option>
        ))}
      </Selector>
    );
  }
  if (s.type === "relation") {
    const rows = s.relation_collection ? A.collectionRows(s.relation_collection) : [];
    return (
      <Selector value={(f.value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Elige una página…</option>
        {rows.map((r) => (
          <option key={r.id} value={r.id}>{A.pageTitle(r) || "Sin título"}</option>
        ))}
      </Selector>
    );
  }
  if (s.type === "date" || s.type === "created_time" || s.type === "last_edited_time") {
    const v = (f.value as string) ?? "";
    const relative = DATE_RELATIVE.some(([k]) => k === v);
    return (
      <span className="row gap-xs">
        <Selector value={relative ? v : v ? "exact" : ""} onChange={(e) => onChange(e.target.value === "exact" ? new Date().toISOString().slice(0, 10) : e.target.value || undefined)}>
          <option value="">Elige…</option>
          {DATE_RELATIVE.map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
          <option value="exact">Fecha exacta</option>
        </Selector>
        {v && !relative && <input type="date" value={v} onChange={(e) => onChange(e.target.value)} />}
      </span>
    );
  }
  return (
    <input
      className="filter-input"
      type={s.type === "number" ? "number" : "text"}
      placeholder="Valor…"
      value={(f.value as string | number | undefined) ?? ""}
      onChange={(e) => onChange(s.type === "number" ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value)}
    />
  );
}

function FilterGroupEditor({ c, group, depth, onChange, onRemove }: { c: Collection; group: FilterGroup; depth: number; onChange: (g: FilterGroup) => void; onRemove?: () => void }) {
  const props = Object.keys(c.schema);
  const set = (i: number, f: Filter | FilterGroup | null) => {
    const filters = [...group.filters];
    if (f === null) filters.splice(i, 1);
    else filters[i] = f;
    onChange({ ...group, filters });
  };
  return (
    <div className={`filter-group depth-${depth}`}>
      {group.filters.length === 0 && <div className="muted sm pad-sm">Sin filtros. Añade uno para limitar las filas visibles.</div>}
      {group.filters.map((f, i) => (
        <div key={i} className="filter-row">
          <span className="filter-conj">
            {i === 0 ? (
              "Donde"
            ) : i === 1 ? (
              <Selector value={group.operator} onChange={(e) => onChange({ ...group, operator: e.target.value as "and" | "or" })}>
                <option value="and">Y</option>
                <option value="or">O</option>
              </Selector>
            ) : group.operator === "and" ? (
              "Y"
            ) : (
              "O"
            )}
          </span>
          {isGroup(f) ? (
            <FilterGroupEditor c={c} group={f} depth={depth + 1} onChange={(g) => set(i, g)} onRemove={() => set(i, null)} />
          ) : (
            <>
              <Selector
                value={f.property}
                onChange={(e) => {
                  const p = e.target.value;
                  set(i, { property: p, op: defaultOp(c.schema[p].type) });
                }}
              >
                {props.map((p) => (
                  <option key={p} value={p}>{c.schema[p].name}</option>
                ))}
              </Selector>
              <Selector value={f.op} onChange={(e) => set(i, { ...f, op: e.target.value as FilterOp })}>
                {(FILTER_OPS[c.schema[f.property]?.type ?? "text"] ?? []).map((op) => (
                  <option key={op} value={op}>{FILTER_OP_LABEL[op]}</option>
                ))}
              </Selector>
              <FilterValue c={c} f={f} onChange={(v) => set(i, { ...f, value: v })} />
              <button className="btn ghost xs" onClick={() => set(i, null)} aria-label="Quitar filtro">
                <Icon.close size={12} />
              </button>
            </>
          )}
        </div>
      ))}
      <div className="row gap">
        <button className="btn ghost sm" onClick={() => onChange({ ...group, filters: [...group.filters, { property: "title", op: "contains" }] })}>
          <Icon.plus /> Añadir filtro
        </button>
        {depth < 2 && (
          <button className="btn ghost sm" onClick={() => onChange({ ...group, filters: [...group.filters, { operator: group.operator === "and" ? "or" : "and", filters: [{ property: "title", op: "contains" }] }] })}>
            <Icon.plus /> Añadir grupo
          </button>
        )}
        {onRemove && (
          <button className="btn ghost sm danger" onClick={onRemove}>
            Quitar grupo
          </button>
        )}
      </div>
    </div>
  );
}

function SortEditor({ c, sorts, onChange }: { c: Collection; sorts: Sort[]; onChange: (s: Sort[]) => void }) {
  const props = Object.keys(c.schema);
  const [drag, setDrag] = useState<number | null>(null);
  return (
    <div className="sort-editor">
      {sorts.length === 0 && <div className="muted sm pad-sm">Sin ordenación. Las filas se muestran por fecha de creación.</div>}
      {sorts.map((s, i) => (
        <div
          key={i}
          className="filter-row"
          draggable
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            if (drag === null || drag === i) return;
            const arr = [...sorts];
            const [m] = arr.splice(drag, 1);
            arr.splice(i, 0, m);
            onChange(arr);
            setDrag(null);
          }}
        >
          <span className="drag-dots" title="Arrastra para reordenar"><Icon.grip /></span>
          <Selector value={s.property} onChange={(e) => onChange(sorts.map((x, j) => (j === i ? { ...x, property: e.target.value } : x)))}>
            {props.map((p) => (
              <option key={p} value={p}>{c.schema[p].name}</option>
            ))}
          </Selector>
          <Selector value={s.direction} onChange={(e) => onChange(sorts.map((x, j) => (j === i ? { ...x, direction: e.target.value as Sort["direction"] } : x)))}>
            <option value="ascending">Ascendente</option>
            <option value="descending">Descendente</option>
          </Selector>
          <button className="btn ghost xs" onClick={() => onChange(sorts.filter((_, j) => j !== i))} aria-label="Quitar">
            <Icon.close size={12} />
          </button>
        </div>
      ))}
      <button className="btn ghost sm" onClick={() => onChange([...sorts, { property: props.find((p) => !sorts.some((s) => s.property === p)) ?? "title", direction: "ascending" }])}>
        <Icon.plus /> Añadir orden
      </button>
    </div>
  );
}

export function viewProps(c: Collection, v: CollectionView) {
  // Propiedades en el orden de la vista; las nuevas se añaden al final.
  const listed = (v.format.properties ?? []).filter((p) => c.schema[p.property]);
  const missing = Object.keys(c.schema)
    .filter((p) => !listed.some((x) => x.property === p))
    .map((p) => ({ property: p, visible: v.type === "table" || p === "title" }));
  return [...listed, ...missing];
}

function PropertiesPanel({ c, v }: { c: Collection; v: CollectionView }) {
  const list = viewProps(c, v);
  const [drag, setDrag] = useState<number | null>(null);
  const save = (next: typeof list) => A.updateView(v.id, ["format", "properties"], next);
  return (
    <div className="menu props-panel">
      <div className="menu-heading row">
        Propiedades
        <span className="spacer" />
        <button className="btn ghost xs" onClick={() => save(list.map((p) => ({ ...p, visible: p.property === "title" ? true : false })))}>Ocultar todas</button>
        <button className="btn ghost xs" onClick={() => save(list.map((p) => ({ ...p, visible: true })))}>Mostrar todas</button>
      </div>
      {list.map((p, i) => {
        const s = c.schema[p.property];
        const I = Icon[PROPERTY_ICON[s.type] ?? "text"];
        return (
          <div
            key={p.property}
            className="menu-item"
            draggable
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag === null) return;
              const arr = [...list];
              const [m] = arr.splice(drag, 1);
              arr.splice(i, 0, m);
              save(arr);
              setDrag(null);
            }}
          >
            <span className="drag-dots"><Icon.grip /></span>
            <span className="menu-icon"><I /></span>
            <span className="menu-label">{s.name}</span>
            {p.property !== "title" || v.type !== "table" ? (
              <button className="btn ghost xs" onClick={() => save(list.map((x) => (x.property === p.property ? { ...x, visible: !x.visible } : x)))} aria-label={p.visible ? "Ocultar" : "Mostrar"}>
                {p.visible ? <Icon.eye /> : <Icon.eyeOff />}
              </button>
            ) : (
              <span className="muted sm">fija</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function LayoutPanel({ c, v, block }: { c: Collection; v: CollectionView; block: Block }) {
  const groupable = Object.keys(c.schema).filter((p) => GROUPABLE.includes(c.schema[p].type));
  const dates = Object.keys(c.schema).filter((p) => ["date", "created_time", "last_edited_time"].includes(c.schema[p].type));
  return (
    <div className="layout-panel col gap">
      <div className="layout-grid">
        {VIEW_TYPES.map(([t, l]) => {
          const I = Icon[VIEW_ICON[t]];
          return (
            <button
              key={t}
              className={`layout-opt${v.type === t ? " on" : ""}`}
              onClick={() => {
                const patch: Partial<CollectionView["query"]> = {};
                if (t === "board" && !v.query.group_by) patch.group_by = groupable[0];
                if (t === "calendar" && !v.query.calendar_by) patch.calendar_by = dates[0];
                A.transact([A.setOp("collection_view", v.id, ["type"], t), A.updateOp("collection_view", v.id, ["query"], patch)]);
              }}
            >
              <I size={20} />
              <span>{l}</span>
            </button>
          );
        })}
      </div>
      {(v.type === "board" || v.type === "table" || v.type === "list") && (
        <label className="setting-row">
          <span>Agrupar por</span>
          <Selector value={v.query.group_by ?? ""} onChange={(e) => A.updateView(v.id, ["query", "group_by"], e.target.value || undefined)}>
            {v.type !== "board" && <option value="">Ninguno</option>}
            {groupable.map((p) => (
              <option key={p} value={p}>{c.schema[p].name}</option>
            ))}
          </Selector>
        </label>
      )}
      {v.type === "board" && groupable.length === 0 && <div className="muted sm">Añade una propiedad de selección, estado o casilla para agrupar el tablero.</div>}
      {v.query.group_by && (
        <label className="setting-row">
          <span>Ocultar grupos vacíos</span>
          <input type="checkbox" checked={!!v.query.hide_empty_groups} onChange={(e) => A.updateView(v.id, ["query", "hide_empty_groups"], e.target.checked)} />
        </label>
      )}
      {v.type === "calendar" && (
        <label className="setting-row">
          <span>Mostrar según</span>
          <Selector value={v.query.calendar_by ?? ""} onChange={(e) => A.updateView(v.id, ["query", "calendar_by"], e.target.value || undefined)}>
            {dates.length === 0 && <option value="">Sin propiedades de fecha</option>}
            {dates.map((p) => (
              <option key={p} value={p}>{c.schema[p].name}</option>
            ))}
          </Selector>
        </label>
      )}
      {(v.type === "gallery" || v.type === "board") && (
        <>
          <label className="setting-row">
            <span>Vista previa de la tarjeta</span>
            <Selector value={v.format.gallery_cover ?? (v.type === "gallery" ? "page_content" : "none")} onChange={(e) => A.updateView(v.id, ["format", "gallery_cover"], e.target.value)}>
              <option value="none">Ninguna</option>
              <option value="page_cover">Portada de la página</option>
              <option value="page_content">Contenido de la página</option>
            </Selector>
          </label>
          <label className="setting-row">
            <span>Tamaño de tarjeta</span>
            <Selector value={v.format.card_size ?? "medium"} onChange={(e) => A.updateView(v.id, ["format", "card_size"], e.target.value)}>
              <option value="small">Pequeño</option>
              <option value="medium">Mediano</option>
              <option value="large">Grande</option>
            </Selector>
          </label>
        </>
      )}
      {v.type === "table" && (
        <label className="setting-row">
          <span>Ajustar contenido de celdas</span>
          <input type="checkbox" checked={!!v.format.wrap_cells} onChange={(e) => A.updateView(v.id, ["format", "wrap_cells"], e.target.checked)} />
        </label>
      )}
      <label className="setting-row">
        <span>Abrir páginas en</span>
        <Selector value={block.format.open_rows_as ?? "peek"} onChange={(e) => A.setFormat(block.id, { open_rows_as: e.target.value as "peek" | "page" })}>
          <option value="peek">Vista lateral</option>
          <option value="page">Página completa</option>
        </Selector>
      </label>
    </div>
  );
}

export function ViewBar({
  block,
  c,
  v,
  views,
  onSelectView,
  search,
  setSearch,
  onNew,
  readOnly,
}: {
  block: Block;
  c: Collection;
  v: CollectionView;
  views: CollectionView[];
  onSelectView: (id: string) => void;
  search: string;
  setSearch: (s: string) => void;
  onNew: () => void;
  readOnly?: boolean;
}) {
  const [panel, setPanel] = useState<null | { kind: "filter" | "sort" | "props" | "layout" | "addView" | "viewMenu"; anchor: Anchor; viewId?: string }>(null);
  const [rename, setRename] = useState<{ id: string; name: string } | null>(null);
  const [searchOpen, setSearchOpen] = useState(!!search);
  const nFilters = countFilters(v.query.filter);
  const nSorts = v.query.sort?.length ?? 0;
  const open = (kind: NonNullable<typeof panel>["kind"], e: React.MouseEvent, viewId?: string) => setPanel({ kind, anchor: e.currentTarget.getBoundingClientRect(), viewId });
  const close = () => setPanel(null);

  return (
    <div className="viewbar">
      <div className="view-tabs">
        {views.map((x) => {
          const I = Icon[VIEW_ICON[x.type]];
          if (rename?.id === x.id) {
            return (
              <input
                key={x.id}
                className="view-rename"
                autoFocus
                value={rename.name}
                onChange={(e) => setRename({ ...rename, name: e.target.value })}
                onBlur={() => {
                  if (rename.name.trim()) A.updateView(x.id, ["name"], rename.name.trim());
                  setRename(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              />
            );
          }
          return (
            <button
              key={x.id}
              className={`view-tab${x.id === v.id ? " on" : ""}`}
              onClick={(e) => (x.id === v.id && !readOnly ? open("viewMenu", e, x.id) : onSelectView(x.id))}
              onDoubleClick={() => !readOnly && setRename({ id: x.id, name: x.name })}
            >
              <I /> {x.name}
            </button>
          );
        })}
        {!readOnly && (
          <button className="view-tab add" onClick={(e) => open("addView", e)} title="Añadir una vista">
            <Icon.plus />
          </button>
        )}
      </div>
      <div className="view-tools">
        <button className={`btn ghost sm${nFilters ? " accent" : ""}`} onClick={(e) => open("filter", e)}>
          <Icon.filter /> {nFilters ? `${nFilters} filtro${nFilters > 1 ? "s" : ""}` : "Filtrar"}
        </button>
        <button className={`btn ghost sm${nSorts ? " accent" : ""}`} onClick={(e) => open("sort", e)}>
          <Icon.sort /> {nSorts ? `${nSorts} orden${nSorts > 1 ? "es" : ""}` : "Ordenar"}
        </button>
        {searchOpen ? (
          <input className="view-search" autoFocus placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => !search && setSearchOpen(false)} onKeyDown={(e) => e.key === "Escape" && (setSearch(""), setSearchOpen(false))} />
        ) : (
          <button className="btn ghost sm icon-only" onClick={() => setSearchOpen(true)} title="Buscar en la base de datos">
            <Icon.search />
          </button>
        )}
        <button className="btn ghost sm icon-only" onClick={(e) => open("props", e)} title="Propiedades">
          <Icon.eye />
        </button>
        <button className="btn ghost sm icon-only" onClick={(e) => open("layout", e)} title="Diseño de la vista">
          <Icon.settings />
        </button>
        {!readOnly && (
          <button className="btn primary sm" onClick={onNew}>
            Nuevo
          </button>
        )}
      </div>

      {panel?.kind === "filter" && (
        <Popover anchor={panel.anchor} onClose={close} placement="bottom-end" width={560}>
          <div className="pad-sm">
            <FilterGroupEditor c={c} group={v.query.filter ?? { operator: "and", filters: [] }} depth={0} onChange={(g) => A.updateView(v.id, ["query", "filter"], g)} />
          </div>
        </Popover>
      )}
      {panel?.kind === "sort" && (
        <Popover anchor={panel.anchor} onClose={close} placement="bottom-end" width={420}>
          <div className="pad-sm">
            <SortEditor c={c} sorts={v.query.sort ?? []} onChange={(s) => A.updateView(v.id, ["query", "sort"], s)} />
          </div>
        </Popover>
      )}
      {panel?.kind === "props" && (
        <Popover anchor={panel.anchor} onClose={close} placement="bottom-end" width={300}>
          <PropertiesPanel c={c} v={v} />
        </Popover>
      )}
      {panel?.kind === "layout" && (
        <Popover anchor={panel.anchor} onClose={close} placement="bottom-end" width={320}>
          <LayoutPanel c={c} v={v} block={block} />
        </Popover>
      )}
      {panel?.kind === "addView" && (
        <Popover anchor={panel.anchor} onClose={close} width={220}>
          <Menu
            onClose={close}
            items={[
              { heading: "Añadir una vista" },
              ...VIEW_TYPES.map(([t, l]) => ({
                label: l,
                icon: VIEW_ICON[t],
                onSelect: () => {
                  const nv = A.addView(block.id, t);
                  if (nv) onSelectView(nv.id);
                },
              })),
            ]}
          />
        </Popover>
      )}
      {panel?.kind === "viewMenu" && panel.viewId && (
        <MenuPopover
          anchor={panel.anchor}
          onClose={close}
          items={[
            { label: "Renombrar", icon: "text", onSelect: () => setRename({ id: panel.viewId!, name: views.find((x) => x.id === panel.viewId)?.name ?? "" }) },
            { label: "Diseño", icon: "settings", onSelect: () => setTimeout(() => setPanel({ kind: "layout", anchor: panel.anchor })) },
            {
              label: "Duplicar vista",
              icon: "duplicate",
              onSelect: () => {
                const nv = A.duplicateView(block.id, panel.viewId!);
                if (nv) onSelectView(nv.id);
              },
            },
            {
              label: "Eliminar vista",
              icon: "trash",
              danger: true,
              disabled: views.length <= 1,
              onSelect: () => {
                const rest = views.filter((x) => x.id !== panel.viewId);
                A.deleteView(block.id, panel.viewId!);
                if (rest[0]) onSelectView(rest[0].id);
              },
            },
          ]}
        />
      )}
    </div>
  );
}
