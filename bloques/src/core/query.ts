// Motor de consultas de BD: valores de propiedad, filtros (AND/OR anidados),
// ordenación, agrupación y cálculos al pie (ANALISIS.md §7.5).

import { collectionRows, getBlock, pageTitle } from "./actions";
import { evaluateFormula, formatFormulaValue, isEmptyValue, type FPage, type FValue } from "./formula";
import { plain } from "./richtext";
import { store } from "./store";
import type {
  Aggregation,
  Block,
  Collection,
  CollectionView,
  Filter,
  FilterGroup,
  FilterOp,
  NumberFormat,
  PropertySchema,
  PropertyType,
  RichText,
  SelectOption,
  Sort,
} from "./types";

export interface DateValue {
  start: string; // YYYY-MM-DD o YYYY-MM-DDTHH:mm
  end?: string;
}

export function parseDateValue(s: string): Date {
  // "YYYY-MM-DD" se interpreta en hora local (no UTC) para que el día no cambie.
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(s);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  return new Date(s);
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function findByName(c: Collection, name: string): [string, PropertySchema] | undefined {
  const lower = name.toLowerCase();
  return Object.entries(c.schema).find(([, s]) => s.name.toLowerCase() === lower);
}

function pageValue(row: Block, depth: number): FPage {
  return {
    __page: row.id,
    title: pageTitle(row),
    prop: (name) => {
      const c = store.get("collection", row.parent_id);
      const p = c && findByName(c, name);
      if (!c || !p) return null;
      return depth > 3 ? null : formulaValue(row, c, p[0], depth + 1);
    },
  };
}

/** Valor de una propiedad para las fórmulas (tipos de Formulas 2.0). */
export function formulaValue(row: Block, c: Collection, propId: string, depth = 0): FValue {
  const s = c.schema[propId];
  if (!s) return null;
  const raw = row.properties[propId];
  switch (s.type) {
    case "title":
      return plain(row.properties.title);
    case "text":
      return plain(raw as RichText);
    case "number":
      return typeof raw === "number" ? raw : null;
    case "checkbox":
      return raw === true;
    case "select":
    case "status":
      return s.options?.find((o) => o.id === raw)?.value ?? "";
    case "multi_select":
      return ((raw as string[]) ?? []).map((id) => s.options?.find((o) => o.id === id)?.value).filter((x): x is string => !!x);
    case "date": {
      const d = raw as DateValue | undefined;
      if (!d?.start) return null;
      return d.end ? [parseDateValue(d.start), parseDateValue(d.end)] : parseDateValue(d.start);
    }
    case "url":
    case "email":
    case "phone_number":
      return (raw as string) ?? "";
    case "created_time":
      return new Date(row.created_time);
    case "last_edited_time":
      return new Date(row.last_edited_time);
    case "relation":
      return ((raw as string[]) ?? [])
        .map((id) => getBlock(id))
        .filter((b): b is Block => !!b && b.alive)
        .map((b) => pageValue(b, depth));
    case "formula":
      if (depth > 3) return null; // evita ciclos entre fórmulas
      try {
        return evaluateFormula(s.formula ?? "", {
          id: row.id,
          prop: (name) => {
            const p = findByName(c, name);
            if (!p) throw new Error(`No existe la propiedad «${name}»`);
            return formulaValue(row, c, p[0], depth + 1);
          },
        });
      } catch {
        return null;
      }
  }
}

export function formulaError(row: Block, c: Collection, propId: string): string | null {
  const s = c.schema[propId];
  if (s?.type !== "formula") return null;
  try {
    evaluateFormula(s.formula ?? "", {
      id: row.id,
      prop: (name) => {
        const p = findByName(c, name);
        if (!p) throw new Error(`No existe la propiedad «${name}»`);
        return formulaValue(row, c, p[0], 1);
      },
    });
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

const CURRENCY: Partial<Record<NumberFormat, string>> = { dollar: "USD", euro: "EUR", pound: "GBP", yen: "JPY", peso: "MXN" };

export function formatNumber(n: number, f: NumberFormat = "number"): string {
  if (f === "number") return String(n);
  if (f === "number_with_commas") return n.toLocaleString("es");
  if (f === "percent") return `${(n * 100).toLocaleString("es", { maximumFractionDigits: 2 })} %`;
  const cur = CURRENCY[f];
  return cur ? n.toLocaleString("es", { style: "currency", currency: cur }) : String(n);
}

export function formatDateValue(d: DateValue | undefined): string {
  if (!d?.start) return "";
  const fmt = (s: string) => {
    const date = parseDateValue(s);
    const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
    if (s.includes("T")) Object.assign(opts, { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleString("es", opts);
  };
  return d.end ? `${fmt(d.start)} → ${fmt(d.end)}` : fmt(d.start);
}

/** Texto plano del valor (para búsqueda, CSV y vistas compactas). */
export function displayValue(row: Block, c: Collection, propId: string): string {
  const s = c.schema[propId];
  if (!s) return "";
  const raw = row.properties[propId];
  switch (s.type) {
    case "number":
      return typeof raw === "number" ? formatNumber(raw, s.number_format) : "";
    case "date":
      return formatDateValue(raw as DateValue);
    case "checkbox":
      return raw ? "✓" : "";
    case "created_time":
      return new Date(row.created_time).toLocaleString("es");
    case "last_edited_time":
      return new Date(row.last_edited_time).toLocaleString("es");
    case "relation":
      return ((raw as string[]) ?? []).map((id) => pageTitle(getBlock(id)) || "Sin título").join(", ");
    case "formula":
      return formatFormulaValue(formulaValue(row, c, propId));
    default:
      return formatFormulaValue(formulaValue(row, c, propId));
  }
}

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------

export const FILTER_OPS: Record<PropertyType, FilterOp[]> = {
  title: ["contains", "does_not_contain", "is", "is_not", "starts_with", "ends_with", "is_empty", "is_not_empty"],
  text: ["contains", "does_not_contain", "is", "is_not", "starts_with", "ends_with", "is_empty", "is_not_empty"],
  url: ["contains", "does_not_contain", "is", "is_not", "is_empty", "is_not_empty"],
  email: ["contains", "does_not_contain", "is", "is_not", "is_empty", "is_not_empty"],
  phone_number: ["contains", "does_not_contain", "is", "is_not", "is_empty", "is_not_empty"],
  number: ["is", "is_not", "gt", "lt", "gte", "lte", "is_empty", "is_not_empty"],
  select: ["is", "is_not", "is_empty", "is_not_empty"],
  status: ["is", "is_not", "is_empty", "is_not_empty"],
  multi_select: ["contains", "does_not_contain", "is_empty", "is_not_empty"],
  checkbox: ["checked", "unchecked"],
  date: ["is", "before", "after", "on_or_before", "on_or_after", "is_empty", "is_not_empty"],
  created_time: ["is", "before", "after", "on_or_before", "on_or_after"],
  last_edited_time: ["is", "before", "after", "on_or_before", "on_or_after"],
  formula: ["contains", "does_not_contain", "is", "is_not", "gt", "lt", "is_empty", "is_not_empty", "checked", "unchecked"],
  relation: ["contains", "does_not_contain", "is_empty", "is_not_empty"],
};

export const FILTER_OP_LABEL: Record<FilterOp, string> = {
  is: "es",
  is_not: "no es",
  contains: "contiene",
  does_not_contain: "no contiene",
  starts_with: "empieza por",
  ends_with: "termina en",
  is_empty: "está vacío",
  is_not_empty: "no está vacío",
  gt: ">",
  lt: "<",
  gte: "≥",
  lte: "≤",
  before: "es anterior a",
  after: "es posterior a",
  on_or_before: "es igual o anterior a",
  on_or_after: "es igual o posterior a",
  checked: "está marcado",
  unchecked: "no está marcado",
};

export const opNeedsValue = (op: FilterOp) => !["is_empty", "is_not_empty", "checked", "unchecked"].includes(op);

/** Valor relativo de fecha para filtros: "today", "tomorrow", "yesterday", "one_week_ago"… o ISO. */
export function resolveFilterDate(v: unknown): Date | null {
  if (typeof v !== "string" || !v) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const add = (days: number) => new Date(today.getTime() + days * 86_400_000);
  const rel: Record<string, () => Date> = {
    today: () => today,
    tomorrow: () => add(1),
    yesterday: () => add(-1),
    one_week_ago: () => add(-7),
    one_week_from_now: () => add(7),
    one_month_ago: () => new Date(today.getFullYear(), today.getMonth() - 1, today.getDate()),
    one_month_from_now: () => new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()),
  };
  return rel[v]?.() ?? parseDateValue(v);
}

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function matchFilter(row: Block, c: Collection, f: Filter): boolean {
  const s = c.schema[f.property];
  if (!s) return true;
  const v = formulaValue(row, c, f.property);
  const empty = isEmptyValue(v) || (s.type === "checkbox" && v === false);
  if (f.op === "is_empty") return isEmptyValue(v);
  if (f.op === "is_not_empty") return !isEmptyValue(v);
  if (f.op === "checked") return v === true;
  if (f.op === "unchecked") return v !== true;
  // Un filtro sin valor no filtra nada, como en Notion.
  if (f.value === undefined || f.value === "" || f.value === null) return true;

  if (s.type === "select" || s.type === "status") {
    const raw = row.properties[f.property];
    return f.op === "is" ? raw === f.value : raw !== f.value;
  }
  if (s.type === "multi_select" || s.type === "relation") {
    const raw = (row.properties[f.property] as string[]) ?? [];
    const has = raw.includes(f.value as string);
    return f.op === "contains" ? has : !has;
  }
  if (s.type === "date" || s.type === "created_time" || s.type === "last_edited_time") {
    const target = resolveFilterDate(f.value);
    if (!target) return true;
    const d = Array.isArray(v) ? (v[0] as Date) : (v as Date | null);
    if (!d) return false;
    const a = dayStart(d);
    const b = dayStart(target);
    switch (f.op) {
      case "is":
        return a === b;
      case "before":
        return a < b;
      case "after":
        return a > b;
      case "on_or_before":
        return a <= b;
      case "on_or_after":
        return a >= b;
    }
    return true;
  }
  if (s.type === "number" || typeof v === "number") {
    if (empty) return false;
    const n = Number(v);
    const t = Number(f.value);
    switch (f.op) {
      case "is":
        return n === t;
      case "is_not":
        return n !== t;
      case "gt":
        return n > t;
      case "lt":
        return n < t;
      case "gte":
        return n >= t;
      case "lte":
        return n <= t;
    }
  }
  const text = formatFormulaValue(v).toLowerCase();
  const q = String(f.value).toLowerCase();
  switch (f.op) {
    case "is":
      return text === q;
    case "is_not":
      return text !== q;
    case "contains":
      return text.includes(q);
    case "does_not_contain":
      return !text.includes(q);
    case "starts_with":
      return text.startsWith(q);
    case "ends_with":
      return text.endsWith(q);
  }
  return true;
}

const isGroup = (f: Filter | FilterGroup): f is FilterGroup => "filters" in f;

export function matchGroup(row: Block, c: Collection, g: FilterGroup | undefined): boolean {
  if (!g || g.filters.length === 0) return true;
  const results = g.filters.map((f) => (isGroup(f) ? matchGroup(row, c, f) : matchFilter(row, c, f)));
  return g.operator === "and" ? results.every(Boolean) : results.some(Boolean);
}

// ---------------------------------------------------------------------------
// Orden y agrupación
// ---------------------------------------------------------------------------

function sortKey(row: Block, c: Collection, propId: string): number | string | null {
  const s = c.schema[propId];
  if (!s) return null;
  if (s.type === "select" || s.type === "status") {
    // Orden definido por el usuario en la lista de opciones, como en Notion.
    const idx = s.options?.findIndex((o) => o.id === row.properties[propId]) ?? -1;
    return idx === -1 ? null : idx;
  }
  const v = formulaValue(row, c, propId);
  if (isEmptyValue(v)) return null;
  if (v instanceof Date) return v.getTime();
  if (Array.isArray(v)) return v.length ? (v[0] instanceof Date ? (v[0] as Date).getTime() : formatFormulaValue(v)) : null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number") return v;
  return formatFormulaValue(v).toLowerCase();
}

export function sortRows(rows: Block[], c: Collection, sorts: Sort[] | undefined): Block[] {
  if (!sorts?.length) return rows;
  const keyed = rows.map((r) => ({ r, keys: sorts.map((s) => sortKey(r, c, s.property)) }));
  keyed.sort((a, b) => {
    for (let i = 0; i < sorts.length; i++) {
      const x = a.keys[i];
      const y = b.keys[i];
      if (x === y) continue;
      // Los vacíos siempre al final, sea cual sea la dirección.
      if (x === null) return 1;
      if (y === null) return -1;
      const cmp = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es", { numeric: true });
      if (cmp !== 0) return sorts[i].direction === "ascending" ? cmp : -cmp;
    }
    return 0;
  });
  return keyed.map((k) => k.r);
}

export function searchRows(rows: Block[], c: Collection, q: string): Block[] {
  const query = q.trim().toLowerCase();
  if (!query) return rows;
  return rows.filter((r) => Object.keys(c.schema).some((p) => displayValue(r, c, p).toLowerCase().includes(query)));
}

export function queryView(c: Collection, v: CollectionView, search = ""): Block[] {
  const rows = collectionRows(c.id).filter((r) => matchGroup(r, c, v.query.filter));
  return sortRows(searchRows(rows, c, search), c, v.query.sort);
}

export interface Group {
  key: string; // id de opción, "true"/"false" o "" (sin valor)
  label: string;
  color?: SelectOption["color"];
  option?: SelectOption;
  rows: Block[];
}

export const GROUPABLE: PropertyType[] = ["select", "status", "multi_select", "checkbox"];

export function groupRows(rows: Block[], c: Collection, propId: string | undefined): Group[] | null {
  const s = propId ? c.schema[propId] : undefined;
  if (!propId || !s || !GROUPABLE.includes(s.type)) return null;
  if (s.type === "checkbox") {
    return [
      { key: "false", label: "Sin marcar", rows: rows.filter((r) => r.properties[propId] !== true) },
      { key: "true", label: "Marcado", rows: rows.filter((r) => r.properties[propId] === true) },
    ];
  }
  const opts = s.options ?? [];
  const groups: Group[] = [{ key: "", label: `Sin ${s.name.toLowerCase()}`, rows: [] }];
  for (const o of opts) groups.push({ key: o.id, label: o.value, color: o.color, option: o, rows: [] });
  const by = new Map(groups.map((g) => [g.key, g]));
  for (const r of rows) {
    const raw = r.properties[propId];
    const keys = s.type === "multi_select" ? ((raw as string[]) ?? []).filter((k) => by.has(k)) : [by.has(raw as string) ? (raw as string) : ""];
    if (keys.length === 0) keys.push("");
    for (const k of keys) by.get(k)!.rows.push(r);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Cálculos al pie
// ---------------------------------------------------------------------------

export const AGG_LABEL: Record<Aggregation, string> = {
  none: "Ninguno",
  count_all: "Contar todo",
  count_values: "Contar valores",
  count_unique: "Contar únicos",
  count_empty: "Contar vacíos",
  count_not_empty: "Contar no vacíos",
  percent_empty: "% vacíos",
  percent_not_empty: "% no vacíos",
  sum: "Suma",
  average: "Media",
  median: "Mediana",
  min: "Mín.",
  max: "Máx.",
  range: "Rango",
  checked: "Marcados",
  unchecked: "Sin marcar",
  percent_checked: "% marcados",
  earliest: "Más antigua",
  latest: "Más reciente",
};

export function aggregationsFor(t: PropertyType): Aggregation[] {
  const base: Aggregation[] = ["none", "count_all", "count_values", "count_unique", "count_empty", "count_not_empty", "percent_empty", "percent_not_empty"];
  if (t === "number" || t === "formula") return [...base, "sum", "average", "median", "min", "max", "range"];
  if (t === "checkbox") return ["none", "count_all", "checked", "unchecked", "percent_checked"];
  if (t === "date" || t === "created_time" || t === "last_edited_time") return [...base, "earliest", "latest", "range"];
  return base;
}

export function aggregate(rows: Block[], c: Collection, propId: string, agg: Aggregation): string {
  const s = c.schema[propId];
  if (!s || agg === "none") return "";
  const values = rows.map((r) => formulaValue(r, c, propId));
  const nonEmpty = values.filter((v) => !isEmptyValue(v) && v !== false);
  const pct = (n: number) => (rows.length ? `${Math.round((n / rows.length) * 1000) / 10} %` : "0 %");
  const nums = nonEmpty.filter((v): v is number => typeof v === "number");
  const dates = nonEmpty.map((v) => (Array.isArray(v) ? v[0] : v)).filter((v): v is Date => v instanceof Date);
  const fmtN = (n: number) => (s.type === "number" ? formatNumber(Math.round(n * 100) / 100, s.number_format) : String(Math.round(n * 100) / 100));
  switch (agg) {
    case "count_all":
      return String(rows.length);
    case "count_values":
      return String(nonEmpty.reduce<number>((n, v) => n + (Array.isArray(v) ? v.length : 1), 0));
    case "count_unique":
      return String(new Set(nonEmpty.flatMap((v) => (Array.isArray(v) ? v : [v])).map(formatFormulaValue)).size);
    case "count_empty":
      return String(rows.length - nonEmpty.length);
    case "count_not_empty":
      return String(nonEmpty.length);
    case "percent_empty":
      return pct(rows.length - nonEmpty.length);
    case "percent_not_empty":
      return pct(nonEmpty.length);
    case "sum":
      return fmtN(nums.reduce((a, b) => a + b, 0));
    case "average":
      return nums.length ? fmtN(nums.reduce((a, b) => a + b, 0) / nums.length) : "";
    case "median": {
      const n = [...nums].sort((a, b) => a - b);
      if (!n.length) return "";
      const m = Math.floor(n.length / 2);
      return fmtN(n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2);
    }
    case "min":
      return nums.length ? fmtN(Math.min(...nums)) : "";
    case "max":
      return nums.length ? fmtN(Math.max(...nums)) : "";
    case "range":
      if (dates.length) {
        const days = Math.round((Math.max(...dates.map(Number)) - Math.min(...dates.map(Number))) / 86_400_000);
        return `${days} días`;
      }
      return nums.length ? fmtN(Math.max(...nums) - Math.min(...nums)) : "";
    case "checked":
      return String(values.filter((v) => v === true).length);
    case "unchecked":
      return String(values.filter((v) => v !== true).length);
    case "percent_checked":
      return pct(values.filter((v) => v === true).length);
    case "earliest":
      return dates.length ? new Date(Math.min(...dates.map(Number))).toLocaleDateString("es") : "";
    case "latest":
      return dates.length ? new Date(Math.max(...dates.map(Number))).toLocaleDateString("es") : "";
  }
  return "";
}

/** Valores iniciales de una fila nueva según los filtros de la vista (para que no "desaparezca"). */
export function defaultsFromFilter(c: Collection, g: FilterGroup | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!g || g.operator !== "and") return out;
  for (const f of g.filters) {
    if (isGroup(f)) continue;
    const s = c.schema[f.property];
    if (!s) continue;
    if ((s.type === "select" || s.type === "status") && f.op === "is" && f.value) out[f.property] = f.value;
    if (s.type === "multi_select" && f.op === "contains" && f.value) out[f.property] = [f.value];
    if (s.type === "checkbox" && f.op === "checked") out[f.property] = true;
  }
  return out;
}
