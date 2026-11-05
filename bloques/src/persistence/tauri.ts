// Persistencia de escritorio: SQLite nativo (rusqlite) mediante comandos de Tauri,
// como hace Notion en su app de escritorio (ANALISIS.md §5).

import { invoke } from "@tauri-apps/api/core";
import type { Transaction } from "../core/ops";
import type { Persistence, StoredRecord } from "../core/store";
import type { AnyRecord, Table } from "../core/types";

interface Row {
  tbl: Table;
  id: string;
  data: string;
}

export class SQLitePersistence implements Persistence {
  readonly name = "SQLite";

  async load(): Promise<StoredRecord[]> {
    const rows = await invoke<Row[]>("load_records");
    return rows.map((r) => ({ table: r.tbl, id: r.id, data: JSON.parse(r.data) as AnyRecord }));
  }

  async save(records: StoredRecord[], transactions: Transaction[]): Promise<void> {
    await invoke("save_records", {
      records: records.map((r) => ({ tbl: r.table, id: r.id, data: r.data ? JSON.stringify(r.data) : null })),
      transactions: transactions.map((t) => ({ id: t.id, time: t.time, ops: JSON.stringify(t.operations) })),
    });
  }
}

export async function databasePath(): Promise<string> {
  return invoke<string>("database_path");
}
