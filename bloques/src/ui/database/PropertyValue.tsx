// Visualización y edición de valores de propiedad (celdas, tarjetas y página de fila).

import { useEffect, useMemo, useRef, useState } from "react";
import * as A from "../../core/actions";
import { shortId } from "../../core/ids";
import { displayValue, formatDateValue, formatNumber, formulaError, toISODate, type DateValue } from "../../core/query";
import { formatFormulaValue } from "../../core/formula";
import { formulaValue } from "../../core/query";
import { store, useRecord } from "../../core/store";
import type { BaseColor, Block, Collection, ID, PropertySchema, SelectOption } from "../../core/types";
import { TEXT_COLORS } from "../../core/types";
import { Editable } from "../editor/Editable";
import { openExternal } from "../files";
import { Icon, PROPERTY_ICON as PROP_ICON } from "../icons";
import { Popover, type Anchor } from "../Popover";
import { COLOR_LABEL } from "../editor/commands";
import { peekAtom } from "../state";

export type ValueMode = "cell" | "card" | "page";

export function Tag({ option, onRemove }: { option: SelectOption; onRemove?: () => void }) {
  return (
    <span className={`tag tag-${option.color}`}>
      {option.value}
      {onRemove && (
        <button className="tag-x" onClick={(e) => { e.stopPropagation(); onRemove(); }} aria-label="Quitar">
          <Icon.close size={10} />
        </button>
      )}
    </span>
  );
}

export function StatusTag({ option }: { option: SelectOption }) {
  return (
    <span className={`tag status tag-${option.color}`}>
      <span className="status-dot" />
      {option.value}
    </span>
  );
}

const randomColor = (): BaseColor => TEXT_COLORS[1 + Math.floor(Math.random() * (TEXT_COLORS.length - 1))];

function OptionEditor({ c, propId, option, onClose, anchor }: { c: Collection; propId: string; option: SelectOption; onClose: () => void; anchor: Anchor }) {
  const s = c.schema[propId];
  const [name, setName] = useState(option.value);
  const update = (patch: Partial<SelectOption>) => {
    A.updateProperty(c.id, propId, { options: (s.options ?? []).map((o) => (o.id === option.id ? { ...o, ...patch } : o)) });
  };
  return (
    <Popover anchor={anchor} placement="right-start" onClose={onClose} width={220}>
      <div className="menu">
        <div className="pad-sm">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              const v = name.trim().replace(/,/g, "");
              if (v && v !== option.value && !(s.options ?? []).some((o) => o.id !== option.id && o.value.toLowerCase() === v.toLowerCase())) update({ value: v });
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), onClose())}
          />
        </div>
        <div
          className="menu-item danger"
          onClick={() => {
            A.updateProperty(c.id, propId, { options: (s.options ?? []).filter((o) => o.id !== option.id) });
            onClose();
          }}
        >
          <span className="menu-icon"><Icon.trash /></span>
          <span className="menu-label">Eliminar</span>
        </div>
        <div className="menu-divider" />
        <div className="menu-heading">Colores</div>
        {TEXT_COLORS.map((col) => (
          <div key={col} className="menu-item" onClick={() => update({ color: col })}>
            <span className={`color-dot tag-${col}`} />
            <span className="menu-label">{COLOR_LABEL[col]}</span>
            {option.color === col && <Icon.check className="menu-check" />}
          </div>
        ))}
        {s.type === "status" && (
          <>
            <div className="menu-divider" />
            <div className="menu-heading">Grupo</div>
            {(["todo", "in_progress", "complete"] as const).map((g) => (
              <div key={g} className="menu-item" onClick={() => update({ group: g })}>
                <span className="menu-label">{{ todo: "Por hacer", in_progress: "En curso", complete: "Completado" }[g]}</span>
                {option.group === g && <Icon.check className="menu-check" />}
              </div>
            ))}
          </>
        )}
      </div>
    </Popover>
  );
}

export function OptionsPopover({ anchor, row, c, propId, onClose }: { anchor: Anchor; row: Block; c: Collection; propId: string; onClose: () => void }) {
  const s = c.schema[propId];
  const multi = s.type === "multi_select";
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState<{ option: SelectOption; anchor: Anchor } | null>(null);
  const live = useRecord("block", row.id) ?? row;
  const liveC = useRecord("collection", c.id) ?? c;
  const options = liveC.schema[propId]?.options ?? [];
  const value = live.properties[propId];
  const selected: string[] = multi ? ((value as string[]) ?? []) : value ? [value as string] : [];
  const query = q.trim().replace(/,/g, "");
  const filtered = options.filter((o) => o.value.toLowerCase().includes(query.toLowerCase()));
  const exact = options.some((o) => o.value.toLowerCase() === query.toLowerCase());
  const canCreate = !!query && !exact && s.type !== "status";

  const toggle = (id: string) => {
    if (multi) A.setRowProperty(row.id, propId, selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
    else {
      A.setRowProperty(row.id, propId, selected[0] === id ? undefined : id);
      onClose();
    }
    setQ("");
  };
  const create = () => {
    const opt: SelectOption = { id: shortId(), value: query, color: randomColor() };
    store.transact([
      A.setOp("collection", c.id, ["schema", propId, "options"], [...options, opt]),
      A.setOp("block", row.id, ["properties", propId], multi ? [...selected, opt.id] : opt.id),
    ]);
    setQ("");
    if (!multi) onClose();
  };
  const items = [...filtered.map((o) => ({ kind: "opt" as const, o })), ...(canCreate ? [{ kind: "new" as const }] : [])];

  return (
    <Popover anchor={anchor} onClose={onClose} width={300}>
      <div className="options-popover">
        <div className="options-input">
          {selected.map((id) => {
            const o = options.find((x) => x.id === id);
            return o ? <Tag key={id} option={o} onRemove={() => toggle(id)} /> : null;
          })}
          <input
            autoFocus
            value={q}
            placeholder={selected.length ? "" : s.type === "status" ? "Buscar estado…" : "Busca o crea una opción"}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(items.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                const it = items[active];
                if (!it) return;
                if (it.kind === "new") create();
                else toggle(it.o.id);
              } else if (e.key === "Backspace" && !q && selected.length) {
                toggle(selected[selected.length - 1]);
              }
            }}
          />
        </div>
        <div className="menu">
          <div className="menu-heading">{s.type === "status" ? "Estados" : canCreate || options.length ? "Selecciona una opción o crea una" : "Escribe para crear una opción"}</div>
          {items.map((it, i) =>
            it.kind === "opt" ? (
              <div key={it.o.id} className={`menu-item${i === active ? " active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => toggle(it.o.id)}>
                <span className="menu-label">{s.type === "status" ? <StatusTag option={it.o} /> : <Tag option={it.o} />}</span>
                {selected.includes(it.o.id) && <Icon.check className="menu-check" />}
                <button
                  className="btn ghost xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing({ option: it.o, anchor: e.currentTarget.getBoundingClientRect() });
                  }}
                  aria-label="Editar opción"
                >
                  <Icon.dots />
                </button>
              </div>
            ) : (
              <div key="new" className={`menu-item${i === active ? " active" : ""}`} onMouseEnter={() => setActive(i)} onClick={create}>
                <span className="menu-label">
                  Crear <span className="tag tag-gray">{query}</span>
                </span>
              </div>
            ),
          )}
        </div>
      </div>
      {editing && <OptionEditor c={liveC} propId={propId} option={editing.option} anchor={editing.anchor} onClose={() => setEditing(null)} />}
    </Popover>
  );
}

export function DatePopover({ anchor, value, onChange, onClose }: { anchor: Anchor; value: DateValue | undefined; onChange: (v: DateValue | undefined) => void; onClose: () => void }) {
  const [v, setV] = useState<DateValue | undefined>(value);
  const hasTime = !!v?.start.includes("T");
  const hasEnd = v?.end !== undefined;
  const set = (next: DateValue | undefined) => {
    setV(next);
    onChange(next);
  };
  const toTime = (s: string, on: boolean) => (on ? (s.includes("T") ? s : `${s}T09:00`) : s.slice(0, 10));
  const today = toISODate(new Date());
  return (
    <Popover anchor={anchor} onClose={onClose} width={280}>
      <div className="date-popover col gap">
        <input
          type={hasTime ? "datetime-local" : "date"}
          value={v?.start ?? ""}
          autoFocus
          onChange={(e) => set(e.target.value ? { ...v, start: e.target.value } : undefined)}
          aria-label="Fecha de inicio"
        />
        {hasEnd && (
          <input type={hasTime ? "datetime-local" : "date"} value={v?.end ?? ""} onChange={(e) => v && set({ ...v, end: e.target.value || v.start })} aria-label="Fecha de fin" />
        )}
        <label className="row gap switch-row">
          <input type="checkbox" checked={hasEnd} onChange={(e) => set(e.target.checked ? { start: v?.start ?? today, end: v?.start ?? today } : v ? { start: v.start } : undefined)} />
          Fecha de fin
        </label>
        <label className="row gap switch-row">
          <input
            type="checkbox"
            checked={hasTime}
            onChange={(e) => {
              const start = v?.start ?? today;
              set({ start: toTime(start, e.target.checked), ...(v?.end ? { end: toTime(v.end, e.target.checked) } : {}) });
            }}
          />
          Incluir hora
        </label>
        <div className="row gap">
          <button className="btn" onClick={() => set({ start: hasTime ? `${today}T${new Date().toTimeString().slice(0, 5)}` : today })}>
            Hoy
          </button>
          <button className="btn" onClick={() => { set(undefined); onClose(); }}>
            Borrar
          </button>
        </div>
      </div>
    </Popover>
  );
}

function RelationPopover({ anchor, row, c, propId, onClose }: { anchor: Anchor; row: Block; c: Collection; propId: string; onClose: () => void }) {
  const target = c.schema[propId].relation_collection;
  const live = useRecord("block", row.id) ?? row;
  const selected = (live.properties[propId] as string[]) ?? [];
  const [q, setQ] = useState("");
  const rows = useMemo(() => (target ? A.collectionRows(target) : []), [target, store.version]);
  const filtered = rows.filter((r) => r.id !== row.id && (A.pageTitle(r) || "sin título").toLowerCase().includes(q.toLowerCase()));
  const toggle = (id: ID) => A.setRowProperty(row.id, propId, selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  if (!target) {
    return (
      <Popover anchor={anchor} onClose={onClose} width={260}>
        <div className="pad muted">Configura la base de datos relacionada en el menú de la propiedad.</div>
      </Popover>
    );
  }
  return (
    <Popover anchor={anchor} onClose={onClose} width={320}>
      <div className="picker">
        <input autoFocus className="picker-input" placeholder="Buscar páginas…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="menu picker-list">
          {filtered.map((r) => (
            <div key={r.id} className="menu-item" onClick={() => toggle(r.id)}>
              <span className="menu-icon">{A.pageIcon(r) ?? <Icon.page />}</span>
              <span className="menu-label">{A.pageTitle(r) || "Sin título"}</span>
              {selected.includes(r.id) && <Icon.check className="menu-check" />}
            </div>
          ))}
          {q.trim() && (
            <div
              className="menu-item"
              onClick={() => {
                const n = A.addRow(target, { title: [[q.trim()]] });
                toggle(n.id);
                setQ("");
              }}
            >
              <span className="menu-icon"><Icon.plus /></span>
              <span className="menu-label">Nueva página «{q.trim()}»</span>
            </div>
          )}
          {!filtered.length && !q.trim() && <div className="menu-empty">La base de datos relacionada está vacía</div>}
        </div>
      </div>
    </Popover>
  );
}

function InlineInput({ value, onCommit, type, placeholder, onDone }: { value: string; onCommit: (v: string) => void; type: string; placeholder?: string; onDone: () => void }) {
  const [v, setV] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  return (
    <input
      ref={ref}
      className="cell-input"
      type={type}
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        onCommit(v);
        onDone();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setV(value);
          onDone();
        }
        e.stopPropagation();
      }}
    />
  );
}

export function PropertyValue({ row, c, propId, mode, readOnly }: { row: Block; c: Collection; propId: string; mode: ValueMode; readOnly?: boolean }) {
  const s: PropertySchema | undefined = c.schema[propId];
  const [pop, setPop] = useState<Anchor | null>(null);
  const [editing, setEditing] = useState(false);
  if (!s) return null;
  const raw = row.properties[propId];
  const editable = !readOnly && mode !== "card";
  const empty = <span className="prop-empty">{mode === "page" ? "Vacío" : ""}</span>;
  const open = (e: React.MouseEvent) => {
    if (!editable) return;
    e.stopPropagation();
    setPop((e.currentTarget as HTMLElement).getBoundingClientRect());
  };

  switch (s.type) {
    case "title":
    case "text": {
      const value = s.type === "title" ? row.properties.title : (raw as Block["properties"]["title"]);
      if (mode === "card") return <span className="prop-text">{displayValue(row, c, propId)}</span>;
      return (
        <Editable
          focusKey={mode === "cell" ? `cell:${row.id}:${propId}` : undefined}
          value={value}
          readOnly={!editable}
          className={`prop-editable${s.type === "title" ? " prop-title" : ""}`}
          placeholder={mode === "page" ? "Vacío" : s.type === "title" ? "Sin título" : ""}
          placeholderAlways={mode === "page"}
          onChange={(v) => (s.type === "title" ? A.setTitle(row.id, v) : A.setRowProperty(row.id, propId, v))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              (e.currentTarget as HTMLElement).blur();
            }
          }}
        />
      );
    }
    case "number":
    case "url":
    case "email":
    case "phone_number": {
      if (editing) {
        return (
          <InlineInput
            type={s.type === "number" ? "text" : s.type === "email" ? "email" : "text"}
            value={raw == null ? "" : String(raw)}
            onDone={() => setEditing(false)}
            onCommit={(v) => {
              if (s.type === "number") {
                const n = v.trim() === "" ? undefined : Number(v.replace(",", "."));
                A.setRowProperty(row.id, propId, n === undefined || Number.isNaN(n) ? undefined : n);
              } else A.setRowProperty(row.id, propId, v.trim() || undefined);
            }}
          />
        );
      }
      const text = s.type === "number" ? (typeof raw === "number" ? formatNumber(raw, s.number_format) : "") : ((raw as string) ?? "");
      const href = s.type === "url" ? (/^https?:/.test(text) ? text : `https://${text}`) : s.type === "email" ? `mailto:${text}` : `tel:${text}`;
      return (
        <div className={`prop-value${s.type === "number" ? " num" : ""}`} onClick={() => editable && setEditing(true)}>
          {text ? (
            s.type === "number" ? (
              text
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer" className="prop-link" onClick={(e) => { e.stopPropagation(); e.preventDefault(); void openExternal(href); }}>
                {text}
              </a>
            )
          ) : (
            empty
          )}
        </div>
      );
    }
    case "checkbox":
      return (
        <div className="prop-value">
          <input
            type="checkbox"
            className="prop-check"
            checked={raw === true}
            disabled={readOnly}
            onClick={(e) => e.stopPropagation()}
            onChange={() => A.setRowProperty(row.id, propId, !(raw === true))}
            aria-label={s.name}
          />
        </div>
      );
    case "select":
    case "status":
    case "multi_select": {
      const ids: string[] = s.type === "multi_select" ? ((raw as string[]) ?? []) : raw ? [raw as string] : [];
      const opts = ids.map((id) => s.options?.find((o) => o.id === id)).filter((o): o is SelectOption => !!o);
      return (
        <>
          <div className="prop-value tags" onClick={open}>
            {opts.length ? opts.map((o) => (s.type === "status" ? <StatusTag key={o.id} option={o} /> : <Tag key={o.id} option={o} />)) : empty}
          </div>
          {pop && <OptionsPopover anchor={pop} row={row} c={c} propId={propId} onClose={() => setPop(null)} />}
        </>
      );
    }
    case "date":
      return (
        <>
          <div className="prop-value" onClick={open}>
            {formatDateValue(raw as DateValue) || empty}
          </div>
          {pop && <DatePopover anchor={pop} value={raw as DateValue} onChange={(v) => A.setRowProperty(row.id, propId, v)} onClose={() => setPop(null)} />}
        </>
      );
    case "relation": {
      const ids = (raw as string[]) ?? [];
      return (
        <>
          <div className="prop-value tags" onClick={open}>
            {ids.length
              ? ids.map((id) => {
                  const r = A.getBlock(id);
                  if (!r || !r.alive) return null;
                  return (
                    <span
                      key={id}
                      className="rel-chip"
                      onClick={(e) => {
                        e.stopPropagation();
                        peekAtom.set(id);
                      }}
                    >
                      <span>{A.pageIcon(r) ?? <Icon.page className="ico" />}</span> {A.pageTitle(r) || "Sin título"}
                    </span>
                  );
                })
              : empty}
          </div>
          {pop && <RelationPopover anchor={pop} row={row} c={c} propId={propId} onClose={() => setPop(null)} />}
        </>
      );
    }
    case "formula": {
      const err = formulaError(row, c, propId);
      const v = formulaValue(row, c, propId);
      return (
        <div className="prop-value formula" title={err ?? undefined}>
          {err ? <span className="formula-err"><Icon.alerta className="ico" /> {err}</span> : typeof v === "boolean" ? <input type="checkbox" checked={v} readOnly className="prop-check" /> : formatFormulaValue(v) || empty}
        </div>
      );
    }
    case "created_time":
    case "last_edited_time":
      return <div className="prop-value muted-text">{displayValue(row, c, propId)}</div>;
  }
}

/** Lista de propiedades en la cabecera de una fila abierta como página. */
export function RowProperties({ row, readOnly }: { row: Block; readOnly?: boolean }) {
  const c = useRecord("collection", row.parent_id);
  const [hidden, setHidden] = useState(false);
  if (!c) return null;
  const props = Object.keys(c.schema).filter((p) => p !== "title");
  return (
    <div className="row-props">
      {!hidden &&
        props.map((p) => {
          const s = c.schema[p];
          const I = Icon[PROP_ICON[s.type] ?? "text"];
          return (
            <div key={p} className="row-prop">
              <div className="row-prop-name">
                <I /> <span>{s.name}</span>
              </div>
              <div className="row-prop-value">
                <PropertyValue row={row} c={c} propId={p} mode="page" readOnly={readOnly} />
              </div>
            </div>
          );
        })}
      <div className="row gap">
        {!readOnly && !hidden && (
          <button className="btn ghost sm" onClick={() => A.addProperty(c.id, { name: "Texto", type: "text" })}>
            <Icon.plus /> Añadir una propiedad
          </button>
        )}
        <button className="btn ghost sm" onClick={() => setHidden(!hidden)}>
          {hidden ? `Mostrar ${props.length} propiedades` : "Ocultar propiedades"}
        </button>
      </div>
    </div>
  );
}

