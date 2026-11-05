// Persistencia web: IndexedDB con dos almacenes, `records` (RecordCache) y
// `transactions` (registro de transacciones confirmadas, base para la sincronización).

import type { Transaction } from "../core/ops";
import type { Persistence, StoredRecord } from "../core/store";

const DB_NAME = "bloques";
const DB_VERSION = 1;
const TX_LOG_LIMIT = 5000;

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error ?? new Error("Transacción de IndexedDB abortada"));
  });
}

export class IndexedDBPersistence implements Persistence {
  readonly name = "IndexedDB";
  private db: Promise<IDBDatabase>;

  constructor(dbName = DB_NAME) {
    this.db = new Promise((res, rej) => {
      const open = indexedDB.open(dbName, DB_VERSION);
      open.onupgradeneeded = () => {
        const db = open.result;
        if (!db.objectStoreNames.contains("records")) db.createObjectStore("records");
        if (!db.objectStoreNames.contains("transactions")) db.createObjectStore("transactions", { autoIncrement: true });
      };
      open.onsuccess = () => res(open.result);
      open.onerror = () => rej(open.error);
      open.onblocked = () => rej(new Error("IndexedDB bloqueada por otra pestaña"));
    });
  }

  async load(): Promise<StoredRecord[]> {
    const db = await this.db;
    const tx = db.transaction("records", "readonly");
    const values = await req(tx.objectStore("records").getAll());
    return values as StoredRecord[];
  }

  async save(records: StoredRecord[], transactions: Transaction[]): Promise<void> {
    const db = await this.db;
    // Una sola transacción de IndexedDB: o se guarda todo o nada.
    const tx = db.transaction(["records", "transactions"], "readwrite");
    const rs = tx.objectStore("records");
    for (const r of records) {
      const key = `${r.table}:${r.id}`;
      if (r.data) rs.put(r, key);
      else rs.delete(key);
    }
    const ts = tx.objectStore("transactions");
    for (const t of transactions) ts.add(t);
    const count = await req(ts.count());
    if (count > TX_LOG_LIMIT) {
      let toDelete = count - TX_LOG_LIMIT;
      const cur = ts.openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (c && toDelete-- > 0) {
          c.delete();
          c.continue();
        }
      };
    }
    await done(tx);
  }
}
