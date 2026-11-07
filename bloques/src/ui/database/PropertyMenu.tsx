import { Selector } from "../Selector";
import { useMemo, useState } from "react";
import * as A from "../../core/actions";
import { shortId } from "../../core/ids";
import { displayValue, formulaValue } from "../../core/query";
import { FORMULA_FUNCTIONS, formatFormulaValue, evaluateFormula } from "../../core/formula";
import { fromPlain, plain } from "../../core/richtext";
import { store, useRecord } from "../../core/store";
import type { Collection, CollectionView, NumberFormat, PropertySchema, PropertyType, SelectOption } from "../../core/types";
import { TEXT_COLORS } from "../../core/types";
import { Icon, PROPERTY_ICON } from "../icons";
import { Popover, type Anchor } from "../Popover";
import type { Operation } from "../../core/ops";
import { Tag } from "./PropertyValue";

export const PROPERTY_TYPES: [PropertyType, string][] = [
  ["text", "Texto"],
  ["number", "Número"],
  ["select", "Selección"],
  ["multi_select", "Selección múltiple"],
  ["status", "Estado"],
  ["date", "Fecha"],
  ["checkbox", "Casilla"],
  ["url", "URL"],
  ["email", "Correo electrónico"],
  ["phone_number", "Teléfono"],
  ["formula", "Fórmula"],
  ["relation", "Relación"],
  ["created_time", "Fecha de creación"],
  ["last_edited_time", "Última edición"],
];
export const TYPE_NAME = Object.fromEntries([["title", "Título"], ...PROPERTY_TYPES]) as Record<PropertyType, string>;

const NUMBER_FORMATS: [NumberFormat, string][] = [
  ["number", "Número"],
  ["number_with_commas", "Número con separadores"],
  ["percent", "Porcentaje"],
  ["dollar", "Dólar"],
  ["euro", "Euro"],
  ["pound", "Libra"],
  ["yen", "Yen"],
  ["peso", "Peso mexicano"],
];

/** Cambia el tipo de una propiedad convirtiendo los valores existentes, como Notion. */
export function convertProperty(c: Collection, propId: string, to: PropertyType) {
  const s = c.schema[propId];
  if (!s || s.type === to || propId === "title") return;
  const rows = A.collectionRows(c.id);
  const ops: Operation[] = [];
  const next: PropertySchema = { ...s, type: to };
  const texts = rows.map((r) => displayValue(r, c, propId));
  if (to === "select" || to === "multi_select" || to === "status") {
    const existing = new Map((s.options ?? []).map((o) => [o.value.toLowerCase(), o]));
    const values = new Set<string>();
    for (const t of texts) for (const v of (s.type === "multi_select" || to === "multi_select" ? t.split(",") : [t])) if (v.trim()) values.add(v.trim());
    const options: SelectOption[] = [...(s.options ?? [])];
    for (const v of values) {
      if (!existing.has(v.toLowerCase())) {
        const o: SelectOption = { id: shortId(), value: v.replace(/,/g, ""), color: TEXT_COLORS[1 + (options.length % 9)] };
        options.push(o);
        existing.set(v.toLowerCase(), o);
      }
    }
    if (to === "status") {
      next.options = options.length ? options.map((o, i) => ({ ...o, group: o.group ?? (i === 0 ? "todo" : i === options.length - 1 ? "complete" : "in_progress") })) : A.STATUS_DEFAULT();
    } else next.options = options;
    rows.forEach((r, i) => {
      const parts = (to === "multi_select" ? texts[i].split(",") : [texts[i]]).map((x) => x.trim()).filter(Boolean);
      const ids = parts.map((p) => existing.get(p.toLowerCase())?.id).filter(Boolean) as string[];
      ops.push(A.setOp("block", r.id, ["properties", propId], to === "multi_select" ? ids : ids[0]));
    });
  } else if (to === "text") {
    rows.forEach((r, i) => ops.push(A.setOp("block", r.id, ["properties", propId], texts[i] ? fromPlain(texts[i]) : undefined)));
  } else if (to === "number") {
    rows.forEach((r, i) => {
      const n = Number(texts[i].replace(/[^\d.,-]/g, "").replace(",", "."));
      ops.push(A.setOp("block", r.id, ["properties", propId], texts[i] && !Number.isNaN(n) ? n : undefined));
    });
  } else if (to === "checkbox") {
    rows.forEach((r, i) => ops.push(A.setOp("block", r.id, ["properties", propId], ["true", "sí", "si", "yes", "1", "x", "✓"].includes(texts[i].toLowerCase()))));
  } else if (to === "url" || to === "email" || to === "phone_number") {
    rows.forEach((r, i) => ops.push(A.setOp("block", r.id, ["properties", propId], texts[i] || undefined)));
  } else if (to === "date") {
    rows.forEach((r) => {
      const v = formulaValue(r, c, propId);
      const d = v instanceof Date ? v : typeof v === "string" && v ? new Date(v) : null;
      ops.push(A.setOp("block", r.id, ["properties", propId], d && !Number.isNaN(d.getTime()) ? { start: d.toISOString().slice(0, 10) } : undefined));
    });
  } else if (to === "formula") {
    next.formula = next.formula ?? "";
  } else if (to === "relation" || to === "created_time" || to === "last_edited_time") {
    rows.forEach((r) => ops.push(A.setOp("block", r.id, ["properties", propId], undefined)));
  }
  ops.unshift(A.setOp("collection", c.id, ["schema", propId], next));
  store.transact(ops);
}

function FormulaEditor({ c, propId, onClose, anchor }: { c: Collection; propId: string; onClose: () => void; anchor: Anchor }) {
  const s = c.schema[propId];
  const [src, setSrc] = useState(s.formula ?? "");
  const rows = A.collectionRows(c.id);
  const sample = rows[0];
  const preview = useMemo(() => {
    if (!src.trim()) return { ok: true, text: "" };
    if (!sample) {
      try {
        evaluateFormula(src, { id: "", prop: () => null });
        return { ok: true, text: "(sin filas para previsualizar)" };
      } catch (e) {
        return { ok: false, text: (e as Error).message };
      }
    }
    try {
      const v = evaluateFormula(src, {
        id: sample.id,
        prop: (name) => {
          const p = Object.entries(c.schema).find(([, x]) => x.name.toLowerCase() === name.toLowerCase());
          if (!p) throw new Error(`No existe la propiedad «${name}»`);
          return p[0] === propId ? null : formulaValue(sample, c, p[0], 1);
        },
      });
      return { ok: true, text: formatFormulaValue(v) };
    } catch (e) {
      return { ok: false, text: (e as Error).message };
    }
  }, [src, sample, c, propId]);
  const [filter, setFilter] = useState("");
  const insert = (t: string) => setSrc((x) => x + t);
  return (
    <Popover anchor={anchor} onClose={onClose} width={560} placement="bottom-start">
      <div className="formula-editor">
        <textarea autoFocus spellCheck={false} value={src} onChange={(e) => setSrc(e.target.value)} placeholder={'Ej.: if(prop("Estado") == "Listo", "✅", "⏳")'} />
        <div className={`formula-preview${preview.ok ? "" : " err"}`}>{preview.ok ? (preview.text ? `= ${preview.text}` : "Escribe una fórmula") : <><Icon.alerta className="ico" /> {preview.text}</>}</div>
        <div className="formula-help">
          <div className="formula-col">
            <div className="menu-heading">Propiedades</div>
            {Object.entries(c.schema)
              .filter(([p]) => p !== propId)
              .map(([p, x]) => (
                <div key={p} className="menu-item" onClick={() => insert(`prop("${x.name}")`)}>
                  <span className="menu-label">{x.name}</span>
                  <span className="menu-hint">{TYPE_NAME[x.type]}</span>
                </div>
              ))}
          </div>
          <div className="formula-col">
            <input className="picker-input" placeholder="Buscar función…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            <div className="formula-fns">
              {FORMULA_FUNCTIONS.filter((f) => f.toLowerCase().includes(filter.toLowerCase())).map((f) => (
                <div key={f} className="menu-item" onClick={() => insert(`${f}(`)}>
                  <span className="menu-label mono">{f}()</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="row gap end">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button
            className="btn primary"
            onClick={() => {
              A.updateProperty(c.id, propId, { formula: src });
              onClose();
            }}
          >
            Guardar
          </button>
        </div>
      </div>
    </Popover>
  );
}

function OptionsList({ c, propId }: { c: Collection; propId: string }) {
  const s = c.schema[propId];
  const [name, setName] = useState("");
  const options = s.options ?? [];
  const move = (i: number, d: -1 | 1) => {
    const arr = [...options];
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    A.updateProperty(c.id, propId, { options: arr });
  };
  return (
    <div className="options-list">
      <div className="menu-heading">Opciones (el orden se usa al ordenar y agrupar)</div>
      {options.map((o, i) => (
        <div key={o.id} className="option-row">
          <Tag option={o} />
          <span className="spacer" />
          <Selector value={o.color} onChange={(e) => A.updateProperty(c.id, propId, { options: options.map((x) => (x.id === o.id ? { ...x, color: e.target.value as SelectOption["color"] } : x)) })} aria-label="Color">
            {TEXT_COLORS.map((col) => (
              <option key={col} value={col}>{col}</option>
            ))}
          </Selector>
          <button className="btn ghost xs" onClick={() => move(i, -1)} aria-label="Subir"><Icon.arrowUp className="ico" /></button>
          <button className="btn ghost xs" onClick={() => move(i, 1)} aria-label="Bajar"><Icon.arrowDown className="ico" /></button>
          <button className="btn ghost xs" onClick={() => A.updateProperty(c.id, propId, { options: options.filter((x) => x.id !== o.id) })} aria-label="Eliminar">
            <Icon.close size={12} />
          </button>
        </div>
      ))}
      <form
        className="row gap"
        onSubmit={(e) => {
          e.preventDefault();
          const v = name.trim().replace(/,/g, "");
          if (!v || options.some((o) => o.value.toLowerCase() === v.toLowerCase())) return;
          A.updateProperty(c.id, propId, { options: [...options, { id: shortId(), value: v, color: TEXT_COLORS[1 + (options.length % 9)], ...(s.type === "status" ? { group: "todo" as const } : {}) }] });
          setName("");
        }}
      >
        <input placeholder="Nueva opción…" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" type="submit">Añadir</button>
      </form>
    </div>
  );
}

export function PropertyMenu({ anchor, collectionId, propId, view, onClose }: { anchor: Anchor; collectionId: string; propId: string; view?: CollectionView; onClose: () => void }) {
  const c = useRecord("collection", collectionId);
  const [name, setName] = useState(c?.schema[propId]?.name ?? "");
  const [sub, setSub] = useState<null | "type" | "formula">(null);
  const [subAnchor, setSubAnchor] = useState<Anchor | null>(null);
  if (!c || !c.schema[propId]) return null;
  const s = c.schema[propId];
  const collections = [...store.records.collection.values()].filter((x) => x.alive && A.getBlock(x.parent_id)?.alive);

  const setViewSort = (direction: "ascending" | "descending") => {
    if (!view) return;
    const others = (view.query.sort ?? []).filter((x) => x.property !== propId);
    A.updateView(view.id, ["query", "sort"], [{ property: propId, direction }, ...others]);
    onClose();
  };
  const hide = () => {
    if (!view) return;
    const props = view.format.properties ?? [];
    const has = props.some((p) => p.property === propId);
    A.updateView(view.id, ["format", "properties"], has ? props.map((p) => (p.property === propId ? { ...p, visible: false } : p)) : [...props, { property: propId, visible: false }]);
    onClose();
  };
  const I = Icon[PROPERTY_ICON[s.type] ?? "text"];
  return (
    <Popover anchor={anchor} onClose={onClose} width={280}>
      <div className="menu prop-menu">
        <div className="pad-sm row gap">
          <span className="prop-type-icon"><I /></span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name !== s.name && A.updateProperty(c.id, propId, { name: name.trim() })}
            onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), onClose())}
            aria-label="Nombre de la propiedad"
          />
        </div>
        {propId !== "title" && (
          <div
            className="menu-item"
            onClick={(e) => {
              setSubAnchor(e.currentTarget.getBoundingClientRect());
              setSub("type");
            }}
          >
            <span className="menu-icon"><Icon.turn /></span>
            <span className="menu-label">Tipo</span>
            <span className="menu-hint">{TYPE_NAME[s.type]}</span>
            <Icon.chevronRight className="menu-sub" />
          </div>
        )}
        {s.type === "number" && (
          <div className="pad-sm">
            <label className="col gap-xs">
              <span className="muted sm">Formato de número</span>
              <Selector value={s.number_format ?? "number"} onChange={(e) => A.updateProperty(c.id, propId, { number_format: e.target.value as NumberFormat })}>
                {NUMBER_FORMATS.map(([f, l]) => (
                  <option key={f} value={f}>{l}</option>
                ))}
              </Selector>
            </label>
          </div>
        )}
        {s.type === "formula" && (
          <div
            className="menu-item"
            onClick={(e) => {
              setSubAnchor(e.currentTarget.getBoundingClientRect());
              setSub("formula");
            }}
          >
            <span className="menu-icon"><Icon.formula /></span>
            <span className="menu-label">Editar fórmula</span>
            <span className="menu-hint mono">{(s.formula ?? "").slice(0, 18)}</span>
          </div>
        )}
        {s.type === "relation" && (
          <div className="pad-sm">
            <label className="col gap-xs">
              <span className="muted sm">Relacionada con</span>
              <Selector value={s.relation_collection ?? ""} onChange={(e) => A.updateProperty(c.id, propId, { relation_collection: e.target.value || undefined })}>
                <option value="">Elige una base de datos…</option>
                {collections.map((x) => (
                  <option key={x.id} value={x.id}>
                    {plain(x.name) || "Sin título"}
                    {x.id === c.id ? " (esta)" : ""}
                  </option>
                ))}
              </Selector>
            </label>
          </div>
        )}
        {(s.type === "select" || s.type === "multi_select" || s.type === "status") && <OptionsList c={c} propId={propId} />}
        <div className="menu-divider" />
        {view && (
          <>
            <div className="menu-item" onClick={() => setViewSort("ascending")}>
              <span className="menu-icon"><Icon.sort /></span>
              <span className="menu-label">Orden ascendente</span>
            </div>
            <div className="menu-item" onClick={() => setViewSort("descending")}>
              <span className="menu-icon"><Icon.sort /></span>
              <span className="menu-label">Orden descendente</span>
            </div>
            <div
              className="menu-item"
              onClick={() => {
                const f = view.query.filter ?? { operator: "and" as const, filters: [] };
                A.updateView(view.id, ["query", "filter"], { ...f, filters: [...f.filters, { property: propId, op: defaultOp(s.type) }] });
                onClose();
              }}
            >
              <span className="menu-icon"><Icon.filter /></span>
              <span className="menu-label">Filtrar</span>
            </div>
            {propId !== "title" && (
              <div className="menu-item" onClick={hide}>
                <span className="menu-icon"><Icon.eyeOff /></span>
                <span className="menu-label">Ocultar en la vista</span>
              </div>
            )}
          </>
        )}
        {propId !== "title" && (
          <>
            <div
              className="menu-item"
              onClick={() => {
                const pid = A.addProperty(c.id, { ...structuredClone(s), name: `${s.name} (copia)` }, view?.id);
                const ops = A.collectionRows(c.id)
                  .filter((r) => r.properties[propId] !== undefined)
                  .map((r) => A.setOp("block", r.id, ["properties", pid], r.properties[propId]));
                store.transact(ops);
                onClose();
              }}
            >
              <span className="menu-icon"><Icon.duplicate /></span>
              <span className="menu-label">Duplicar propiedad</span>
            </div>
            <div
              className="menu-item danger"
              onClick={() => {
                A.deleteProperty(c.id, propId);
                onClose();
              }}
            >
              <span className="menu-icon"><Icon.trash /></span>
              <span className="menu-label">Eliminar propiedad</span>
            </div>
          </>
        )}
      </div>
      {sub === "type" && subAnchor && (
        <Popover anchor={subAnchor} placement="right-start" onClose={() => setSub(null)}>
          <div className="menu">
            {PROPERTY_TYPES.map(([t, label]) => {
              const TI = Icon[PROPERTY_ICON[t] ?? "text"];
              return (
                <div
                  key={t}
                  className="menu-item"
                  onClick={() => {
                    convertProperty(c, propId, t);
                    setSub(null);
                  }}
                >
                  <span className="menu-icon"><TI /></span>
                  <span className="menu-label">{label}</span>
                  {t === s.type && <Icon.check className="menu-check" />}
                </div>
              );
            })}
          </div>
        </Popover>
      )}
      {sub === "formula" && subAnchor && <FormulaEditor c={c} propId={propId} anchor={subAnchor} onClose={() => setSub(null)} />}
    </Popover>
  );
}

export function defaultOp(t: PropertyType) {
  if (t === "checkbox") return "checked" as const;
  if (t === "number") return "is" as const;
  if (t === "select" || t === "status") return "is" as const;
  if (t === "date" || t === "created_time" || t === "last_edited_time") return "is" as const;
  return "contains" as const;
}

/** Menú "+" para crear una propiedad nueva. */
export function NewPropertyMenu({ anchor, collectionId, viewId, onClose, onCreated }: { anchor: Anchor; collectionId: string; viewId?: string; onClose: () => void; onCreated?: (pid: string, a: Anchor) => void }) {
  const [q, setQ] = useState("");
  const items = PROPERTY_TYPES.filter(([, l]) => l.toLowerCase().includes(q.toLowerCase()));
  return (
    <Popover anchor={anchor} onClose={onClose} width={260} placement="bottom-end">
      <div className="picker">
        <input autoFocus className="picker-input" placeholder="Buscar un tipo de propiedad…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="menu">
          <div className="menu-heading">Tipo</div>
          {items.map(([t, label]) => {
            const TI = Icon[PROPERTY_ICON[t] ?? "text"];
            return (
              <div
                key={t}
                className="menu-item"
                onClick={(e) => {
                  const schema: PropertySchema = { name: label, type: t, ...(t === "status" ? { options: A.STATUS_DEFAULT() } : t === "select" || t === "multi_select" ? { options: [] } : t === "formula" ? { formula: "" } : {}) };
                  const pid = A.addProperty(collectionId, schema, viewId);
                  const a = e.currentTarget.getBoundingClientRect();
                  onClose();
                  onCreated?.(pid, a);
                }}
              >
                <span className="menu-icon"><TI /></span>
                <span className="menu-label">{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Popover>
  );
}
