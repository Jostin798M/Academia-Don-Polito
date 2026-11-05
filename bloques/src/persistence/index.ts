import type { Persistence } from "../core/store";
import { IndexedDBPersistence } from "./idb";

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function createPersistence(): Promise<Persistence | null> {
  if (isTauri()) {
    const { SQLitePersistence } = await import("./tauri");
    return new SQLitePersistence();
  }
  if (typeof indexedDB !== "undefined") return new IndexedDBPersistence();
  return null;
}
