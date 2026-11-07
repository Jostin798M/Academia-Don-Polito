// RecordStore: registros en memoria + transacciones + deshacer/rehacer +
// cola de persistencia (equivalente a RecordCache + TransactionQueue de Notion).

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { applyOperation, getRecord, invertOperation, putRecord, type Operation, type Transaction } from "./ops";
import type { AnyRecord, ID, RecordMap, Table, TableRecord } from "./types";
import { uuid } from "./ids";

export interface StoredRecord {
  table: Table;
  id: ID;
  data: AnyRecord | null; // null = borrado definitivo
}

export interface Persistence {
  readonly name: string;
  load(): Promise<StoredRecord[]>;
  save(records: StoredRecord[], transactions: Transaction[]): Promise<void>;
}

interface UndoEntry {
  inverse: Operation[];
  mergeKey?: string;
  time: number;
}

export interface TransactOptions {
  /** false = no entra en el historial de deshacer (p. ej. abrir o cerrar un toggle) */
  undoable?: boolean;
  /** Transacciones seguidas con la misma clave en menos de 1 s se deshacen juntas (escritura) */
  mergeKey?: string;
}

const MERGE_WINDOW_MS = 1000;
const FLUSH_DELAY_MS = 250;
const UNDO_LIMIT = 500;

export class RecordStore {
  records: RecordMap = {
    block: new Map(),
    collection: new Map(),
    collection_view: new Map(),
    space: new Map(),
  };
  /** Contador global: cambia en cada transacción (para memoizar valores derivados) */
  version = 0;
  private listeners = new Set<() => void>();
  private undoStack: UndoEntry[] = [];
  private redoStack: UndoEntry[] = [];
  private dirty = new Map<string, { table: Table; id: ID }>();
  private pendingTx: Transaction[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private flushing: Promise<void> = Promise.resolve();
  persistence: Persistence | null = null;
  /** Reglas de integridad: reciben las operaciones recién aplicadas y devuelven las que
   *  corrigen el árbol (p. ej. quitar una columna vacía). Van en la misma transacción. */
  private normalizers: ((ops: Operation[]) => Operation[])[] = [];
  onSaveError: ((e: unknown) => void) | null = null;

  async init(persistence: Persistence | null) {
    this.persistence = persistence;
    if (!persistence) return;
    const rows = await persistence.load();
    for (const r of rows) if (r.data) putRecord(this.records, r.table, r.id, r.data);
    this.version++;
    this.emit();
  }

  get<T extends Table>(table: T, id: ID | undefined | null): TableRecord<T> | undefined {
    if (!id) return undefined;
    return getRecord(this.records, table, id) as TableRecord<T> | undefined;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private emit() {
    for (const fn of this.listeners) fn();
  }

  /** Aplica las operaciones sin tocar el historial. Devuelve sus inversas (en orden inverso). */
  private applyAll(ops: Operation[]): Operation[] {
    const inverse: Operation[] = [];
    const touched = new Map<string, { table: Table; id: ID }>();
    const now = Date.now();
    for (const op of ops) {
      const cur = getRecord(this.records, op.table, op.id);
      inverse.push(invertOperation(cur, op));
      putRecord(this.records, op.table, op.id, applyOperation(cur, op));
      touched.set(`${op.table}:${op.id}`, { table: op.table, id: op.id });
    }
    for (const [key, t] of touched) {
      const rec = getRecord(this.records, t.table, t.id);
      if (rec) {
        putRecord(this.records, t.table, t.id, {
          ...rec,
          version: (rec.version ?? 0) + 1,
          last_edited_time: now,
        } as AnyRecord);
      }
      this.dirty.set(key, t);
    }
    return inverse.reverse();
  }

  addNormalizer(fn: (ops: Operation[]) => Operation[]) {
    if (!this.normalizers.includes(fn)) this.normalizers.push(fn);
  }

  transact(ops: Operation[], opts: TransactOptions = {}) {
    if (ops.length === 0) return;
    let inverse = this.applyAll(ops);
    // Las correcciones se aplican hasta que el árbol queda estable (con un tope por seguridad).
    let pending = ops;
    for (let i = 0; i < 8 && this.normalizers.length; i++) {
      const extra = this.normalizers.flatMap((n) => n(pending));
      if (!extra.length) break;
      inverse = [...this.applyAll(extra), ...inverse];
      ops = [...ops, ...extra];
      pending = extra;
    }
    const now = Date.now();
    if (opts.undoable !== false) {
      const last = this.undoStack[this.undoStack.length - 1];
      if (opts.mergeKey && last && last.mergeKey === opts.mergeKey && now - last.time < MERGE_WINDOW_MS) {
        // Las inversas nuevas van primero: deshacen el cambio más reciente antes.
        last.inverse = [...inverse, ...last.inverse];
        last.time = now;
      } else {
        this.undoStack.push({ inverse, mergeKey: opts.mergeKey, time: now });
        if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
      }
      this.redoStack = [];
    }
    this.commit(ops);
  }

  private commit(ops: Operation[]) {
    this.pendingTx.push({ id: uuid(), time: Date.now(), operations: ops });
    this.version++;
    this.scheduleFlush();
    this.emit();
  }

  canUndo() {
    return this.undoStack.length > 0;
  }
  canRedo() {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const entry = this.undoStack.pop();
    if (!entry) return false;
    const redo = this.applyAll(entry.inverse);
    this.redoStack.push({ inverse: redo, time: Date.now() });
    this.commit(entry.inverse);
    return true;
  }

  redo(): boolean {
    const entry = this.redoStack.pop();
    if (!entry) return false;
    const undo = this.applyAll(entry.inverse);
    this.undoStack.push({ inverse: undo, time: Date.now() });
    this.commit(entry.inverse);
    return true;
  }

  /** Cierra el grupo de deshacer actual (p. ej. al cambiar de bloque). */
  breakUndoMerge() {
    const last = this.undoStack[this.undoStack.length - 1];
    if (last) last.mergeKey = undefined;
  }

  private scheduleFlush() {
    if (!this.persistence) return;
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = setTimeout(() => void this.flush(), FLUSH_DELAY_MS);
  }

  /** Escribe en disco los registros modificados. Las llamadas se serializan. */
  flush(): Promise<void> {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    const p = this.persistence;
    if (!p || this.dirty.size === 0) return this.flushing;
    const records: StoredRecord[] = [...this.dirty.values()].map((t) => ({
      table: t.table,
      id: t.id,
      data: getRecord(this.records, t.table, t.id) ?? null,
    }));
    const txs = this.pendingTx;
    this.dirty.clear();
    this.pendingTx = [];
    this.flushing = this.flushing
      .then(() => p.save(records, txs))
      .catch((e) => {
        // Se vuelven a marcar como sucios para reintentar en el siguiente flush.
        for (const r of records) this.dirty.set(`${r.table}:${r.id}`, { table: r.table, id: r.id });
        this.pendingTx = [...txs, ...this.pendingTx];
        this.onSaveError?.(e);
      });
    return this.flushing;
  }

  hasUnsavedChanges() {
    return this.dirty.size > 0;
  }

  /** Registros de solo lectura que no se guardan en este dispositivo. Devuelve cómo quitarlos. */
  cargarEnMemoria(registros: AnyRecord[]): () => void {
    for (const r of registros) putRecord(this.records, r.table, r.id, r);
    this.version++;
    this.emit();
    return () => {
      for (const r of registros) this.records[r.table].delete(r.id);
      this.version++;
      this.emit();
    };
  }

  /** Guarda registros que llegan de otro dispositivo, como si se hubieran creado aquí. */
  importar(registros: AnyRecord[]) {
    for (const r of registros) {
      putRecord(this.records, r.table, r.id, r);
      this.dirty.set(`${r.table}:${r.id}`, { table: r.table, id: r.id });
    }
    this.version++;
    this.emit();
    this.scheduleFlush();
  }

  /** Sustituye todo el contenido (importar copia de seguridad). */
  replaceAll(records: AnyRecord[]) {
    for (const t of Object.keys(this.records) as Table[]) {
      for (const id of this.records[t].keys()) this.dirty.set(`${t}:${id}`, { table: t, id });
      this.records[t].clear();
    }
    for (const r of records) {
      putRecord(this.records, r.table, r.id, r);
      this.dirty.set(`${r.table}:${r.id}`, { table: r.table, id: r.id });
    }
    this.undoStack = [];
    this.redoStack = [];
    this.version++;
    this.scheduleFlush();
    this.emit();
  }
}

export const store = new RecordStore();

// ---- Hooks de React ----

export function useRecord<T extends Table>(table: T, id: ID | undefined | null): TableRecord<T> | undefined {
  const get = useCallback(() => store.get(table, id), [table, id]);
  return useSyncExternalStore(store.subscribe, get, get);
}

/** Se vuelve a renderizar en cada transacción; para vistas derivadas (búsqueda, BD…). */
export function useStoreVersion(): number {
  return useSyncExternalStore(store.subscribe, () => store.version, () => store.version);
}

/** Memoiza un valor derivado del store mientras no cambie su versión. */
export function useDerived<T>(compute: () => T, deps: unknown[]): T {
  const v = useStoreVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(compute, [v, ...deps]);
}
