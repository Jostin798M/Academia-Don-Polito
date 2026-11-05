//! Backend de escritorio: persistencia en SQLite (equivalente al RecordCache +
//! TransactionQueue del cliente nativo de Notion, ver docs/ANALISIS.md §5).

use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{Manager, State};

/// Número máximo de transacciones guardadas en el registro (las más antiguas se purgan).
const TX_LOG_LIMIT: i64 = 5000;

struct Db {
    conn: Mutex<Connection>,
    path: PathBuf,
}

#[derive(Serialize)]
struct RecordRow {
    tbl: String,
    id: String,
    data: String,
}

#[derive(Deserialize)]
struct RecordIn {
    tbl: String,
    id: String,
    /// `None` = borrado definitivo.
    data: Option<String>,
}

#[derive(Deserialize)]
struct TransactionIn {
    id: String,
    time: i64,
    ops: String,
}

fn open_db(path: &PathBuf) -> rusqlite::Result<Connection> {
    let conn = Connection::open(path)?;
    // WAL: escrituras rápidas y lecturas concurrentes; NORMAL es seguro con WAL.
    conn.execute_batch(
        "PRAGMA journal_mode = WAL;
         PRAGMA synchronous = NORMAL;
         PRAGMA foreign_keys = ON;
         CREATE TABLE IF NOT EXISTS records (
             tbl  TEXT NOT NULL,
             id   TEXT NOT NULL,
             data TEXT NOT NULL,
             updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
             PRIMARY KEY (tbl, id)
         );
         CREATE TABLE IF NOT EXISTS transactions (
             seq  INTEGER PRIMARY KEY AUTOINCREMENT,
             id   TEXT NOT NULL,
             time INTEGER NOT NULL,
             ops  TEXT NOT NULL
         );
         CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
         INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', '1');",
    )?;
    Ok(conn)
}

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

#[tauri::command]
fn load_records(db: State<'_, Db>) -> Result<Vec<RecordRow>, String> {
    let conn = db.conn.lock().map_err(err)?;
    let mut stmt = conn.prepare("SELECT tbl, id, data FROM records").map_err(err)?;
    let rows = stmt
        .query_map([], |r| Ok(RecordRow { tbl: r.get(0)?, id: r.get(1)?, data: r.get(2)? }))
        .map_err(err)?
        .collect::<Result<Vec<_>, _>>()
        .map_err(err)?;
    Ok(rows)
}

/// Guarda registros y transacciones en una única transacción SQLite (todo o nada).
#[tauri::command]
fn save_records(db: State<'_, Db>, records: Vec<RecordIn>, transactions: Vec<TransactionIn>) -> Result<(), String> {
    let mut conn = db.conn.lock().map_err(err)?;
    let tx = conn.transaction().map_err(err)?;
    {
        let mut upsert = tx
            .prepare_cached(
                "INSERT INTO records (tbl, id, data, updated_at) VALUES (?1, ?2, ?3, unixepoch())
                 ON CONFLICT (tbl, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
            )
            .map_err(err)?;
        let mut delete = tx.prepare_cached("DELETE FROM records WHERE tbl = ?1 AND id = ?2").map_err(err)?;
        for r in &records {
            match &r.data {
                Some(data) => upsert.execute(params![r.tbl, r.id, data]).map_err(err)?,
                None => delete.execute(params![r.tbl, r.id]).map_err(err)?,
            };
        }
        let mut log = tx.prepare_cached("INSERT INTO transactions (id, time, ops) VALUES (?1, ?2, ?3)").map_err(err)?;
        for t in &transactions {
            log.execute(params![t.id, t.time, t.ops]).map_err(err)?;
        }
        tx.execute(
            "DELETE FROM transactions WHERE seq <= (SELECT MAX(seq) FROM transactions) - ?1",
            params![TX_LOG_LIMIT],
        )
        .map_err(err)?;
    }
    tx.commit().map_err(err)
}

#[tauri::command]
fn database_path(db: State<'_, Db>) -> String {
    db.path.display().to_string()
}

/// Escribe un archivo elegido por el usuario en el diálogo nativo de guardado.
#[tauri::command]
fn write_text_file(path: String, contents: String) -> Result<(), String> {
    std::fs::write(&path, contents).map_err(err)
}

/// WebKitGTK con el renderizador DMABUF se cierra al arrancar en algunas
/// combinaciones de Wayland y drivers NVIDIA ("Error 71 (Protocol error)
/// dispatching to Wayland display"). Se desactiva salvo que el usuario ya lo
/// haya configurado. Debe ejecutarse antes de crear cualquier hilo.
#[cfg(target_os = "linux")]
fn linux_webkit_workarounds() {
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
}

/// Decodifica %XX (la ruta llega con encodeURIComponent porque las cabeceras son ASCII).
fn percent_decode(s: &str) -> Result<String, String> {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hex = std::str::from_utf8(&bytes[i + 1..i + 3]).map_err(err)?;
            out.push(u8::from_str_radix(hex, 16).map_err(err)?);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).map_err(err)
}

/// Escribe un archivo binario (PDF) recibido como cuerpo crudo de IPC.
#[tauri::command]
fn write_binary_file(request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("Se esperaba un cuerpo binario".into());
    };
    let path = request
        .headers()
        .get("x-path")
        .and_then(|v| v.to_str().ok())
        .ok_or("Falta la ruta de destino")?;
    std::fs::write(percent_decode(path)?, data).map_err(err)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    linux_webkit_workarounds();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            // BLOQUES_DATA_DIR permite usar otra carpeta (pruebas, instalaciones portables).
            let dir = match std::env::var_os("BLOQUES_DATA_DIR") {
                Some(d) => PathBuf::from(d),
                None => app.path().app_data_dir()?,
            };
            std::fs::create_dir_all(&dir)?;
            let path = dir.join("bloques.db");
            let conn = open_db(&path)?;
            app.manage(Db { conn: Mutex::new(conn), path });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_records, save_records, database_path, write_text_file, write_binary_file])
        .run(tauri::generate_context!())
        .expect("error al iniciar Bloques");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn crea_esquema_y_guarda() {
        let dir = std::env::temp_dir().join(format!("bloques-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("t.db");
        let _ = std::fs::remove_file(&path);
        let conn = open_db(&path).unwrap();
        conn.execute("INSERT INTO records (tbl, id, data) VALUES ('block', 'a', '{}')", []).unwrap();
        let n: i64 = conn.query_row("SELECT COUNT(*) FROM records", [], |r| r.get(0)).unwrap();
        assert_eq!(n, 1);
        // Reabrir no debe fallar ni duplicar el esquema.
        drop(conn);
        let conn = open_db(&path).unwrap();
        let v: String = conn.query_row("SELECT value FROM meta WHERE key = 'schema_version'", [], |r| r.get(0)).unwrap();
        assert_eq!(v, "1");
    }

    #[test]
    fn decodifica_rutas() {
        assert_eq!(percent_decode("%2Fhome%2Fy%2FP%C3%A1gina%20uno.pdf").unwrap(), "/home/y/Página uno.pdf");
        assert_eq!(percent_decode("simple").unwrap(), "simple");
    }
}
