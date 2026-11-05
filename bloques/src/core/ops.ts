// Operaciones atómicas sobre un registro, con la misma semántica que el
// /saveTransactions de Notion: set | update | listAfter | listBefore | listRemove.
// Aplicarlas es inmutable: cada operación devuelve un registro nuevo, así React
// puede comparar por referencia.

import type { AnyRecord, ID, RecordMap, Table } from "./types";

export type Command = "set" | "update" | "listAfter" | "listBefore" | "listRemove";

export interface Operation {
  table: Table;
  id: ID;
  /** Ruta dentro del registro. [] = el registro entero. */
  path: string[];
  command: Command;
  args: unknown;
}

export interface Transaction {
  id: string;
  time: number;
  operations: Operation[];
}

type Obj = Record<string, unknown>;

export function deepClone<T>(v: T): T {
  return v === undefined ? v : structuredClone(v);
}

function getIn(obj: unknown, path: string[]): unknown {
  let cur = obj as Obj | undefined;
  for (const k of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = cur[k] as Obj | undefined;
  }
  return cur;
}

/** Copia inmutable de `obj` con `fn(valorAnterior)` en `path`. */
function setIn(obj: Obj, path: string[], fn: (old: unknown) => unknown): Obj {
  if (path.length === 0) return fn(obj) as Obj;
  const [k, ...rest] = path;
  const child = obj[k];
  const next = Array.isArray(obj) ? ([...obj] as unknown as Obj) : { ...obj };
  const value = rest.length
    ? setIn((child && typeof child === "object" ? child : {}) as Obj, rest, fn)
    : fn(child);
  if (value === undefined) delete next[k];
  else next[k] = value;
  return next;
}

function asList(v: unknown): ID[] {
  return Array.isArray(v) ? (v as ID[]) : [];
}

function listInsert(list: ID[], id: ID, ref: ID | undefined, after: boolean): ID[] {
  const out = list.filter((x) => x !== id);
  const idx = ref ? out.indexOf(ref) : -1;
  if (idx === -1) {
    if (after) out.push(id);
    else out.unshift(id);
  } else {
    out.splice(after ? idx + 1 : idx, 0, id);
  }
  return out;
}

/** Aplica una operación a un registro. `undefined` = el registro no existe o se eliminó. */
export function applyOperation(record: AnyRecord | undefined, op: Operation): AnyRecord | undefined {
  if (op.command === "set" && op.path.length === 0) {
    return op.args == null ? undefined : (deepClone(op.args) as AnyRecord);
  }
  if (!record) {
    // Operar sobre un registro inexistente es un error de coherencia; el servidor
    // de Notion rechaza la transacción. Aquí se ignora para no corromper el estado.
    console.warn("Operación sobre registro inexistente", op);
    return record;
  }
  const r = record as unknown as Obj;
  let next: Obj;
  switch (op.command) {
    case "set":
      next = setIn(r, op.path, () => deepClone(op.args));
      break;
    case "update":
      next = setIn(r, op.path, (old) => {
        const base = old && typeof old === "object" ? { ...(old as Obj) } : {};
        for (const [k, v] of Object.entries(op.args as Obj)) {
          if (v === undefined) delete base[k];
          else base[k] = deepClone(v);
        }
        return base;
      });
      break;
    case "listAfter": {
      const { id, after } = op.args as { id: ID; after?: ID };
      next = setIn(r, op.path, (old) => listInsert(asList(old), id, after, true));
      break;
    }
    case "listBefore": {
      const { id, before } = op.args as { id: ID; before?: ID };
      next = setIn(r, op.path, (old) => listInsert(asList(old), id, before, false));
      break;
    }
    case "listRemove": {
      const { id } = op.args as { id: ID };
      next = setIn(r, op.path, (old) => asList(old).filter((x) => x !== id));
      break;
    }
  }
  return next as unknown as AnyRecord;
}

/**
 * Operación inversa respecto del estado actual. Se calcula ANTES de aplicar `op`.
 * Las operaciones de lista se invierten restaurando el array completo, que es
 * robusto ante reordenaciones.
 */
export function invertOperation(record: AnyRecord | undefined, op: Operation): Operation {
  const base = { table: op.table, id: op.id };
  if (op.path.length === 0 && op.command === "set") {
    return { ...base, path: [], command: "set", args: record ? deepClone(record) : null };
  }
  const old = getIn(record, op.path);
  if (op.command === "update") {
    const prev: Obj = {};
    for (const k of Object.keys(op.args as Obj)) {
      prev[k] = deepClone((old as Obj | undefined)?.[k]);
    }
    return { ...base, path: op.path, command: "update", args: prev };
  }
  return { ...base, path: op.path, command: "set", args: deepClone(old) };
}

export function getRecord(map: RecordMap, table: Table, id: ID): AnyRecord | undefined {
  return (map[table] as Map<ID, AnyRecord>).get(id);
}

export function putRecord(map: RecordMap, table: Table, id: ID, rec: AnyRecord | undefined) {
  const m = map[table] as Map<ID, AnyRecord>;
  if (rec) m.set(id, rec);
  else m.delete(id);
}
